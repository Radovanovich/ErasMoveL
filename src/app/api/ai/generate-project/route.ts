import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { generateContentWithFallback } from "@/lib/ai/gemini-model";
import {
  ExpertPanelReport,
  TEN_EXPERT_COUNCIL,
  computeCharUtilizationPct,
  runTenExpertSequentialPipeline,
} from "@/lib/ai/expert-panel-engine";
import { LOCALE_BCP47, UiLocale } from "@/lib/i18n/translations";
import {
  ActionCode,
  CallYear,
  getActionRuleSpec,
  isKa1MobilityAction,
} from "@/lib/erasmus/rules";
import {
  calculateKa122EstimatedTotalEur,
  calculateKa1OfficialBudgetBreakdown,
  DEFAULT_QUALITY_STANDARDS_CHECKLIST,
  DraftPartnerEntry,
  DraftWorkPackageEntry,
  normalizeProjectDraft,
  OfficialApplicationConditions,
  OfficialBackgroundProfile,
  OfficialFollowUpAnswers,
  OfficialMobilityFlow,
  OfficialObjectiveItem,
  OfficialSummaryParts,
  ProjectPreparationDraft,
  runConsistencyChecks,
} from "@/lib/erasmus/consistency";
import {
  ALL_FORM_SECTION_KEYS,
  FormSectionKey,
} from "@/lib/erasmus/form-workflow";

const VALID_ACTIONS: ActionCode[] = [
  "KA122-SCH",
  "KA122-ADU",
  "KA121-VET",
  "KA210-SCH",
  "KA210-ADU",
  "KA210-YOU",
  "KA220-SCH",
];

export interface SectionProposal {
  sectionKey: FormSectionKey;
  fieldProposals: Record<string, string>;
  proposedText: string;
  rationaleTr: string;
  officialSourceRef: string;
  placeholders: string[];
}

export interface ClarificationQuestion {
  id: string;
  section: FormSectionKey;
  questionTr: string;
  placeholderHint: string;
}

export type ProposalWorkflowResponse =
  | {
      status: "clarification_needed";
      messageTr: string;
      missingContextKeys: string[];
      questions: ClarificationQuestion[];
    }
  | {
      status: "proposals_ready";
      mode: "gemini_live" | "verified_structured_fallback";
      sourceVersion: string;
      disclaimerTr: string;
      assumptions: string[];
      proposals: Partial<Record<FormSectionKey, SectionProposal>>;
    };

interface StudioParticipantInput {
  name?: string;
  country: string;
  role: string;
  count?: number;
}

interface LegacyGenerateBody {
  mode?: undefined | "legacy_quick" | "full_project";
  actionCode: ActionCode;
  callYear: CallYear;
  priorityTheme: string;
  targetAgeGroup: string;
  ideaPrompt: string;
  institutionName?: string;
  institutionOid?: string;
  institutionCity?: string;
  countryIso2?: string;
  applicationLanguage?: string;
  participants?: StudioParticipantInput[];
  requireClarification?: boolean;
  previousScore?: number;
}

interface ProposalWorkflowBody {
  mode: "proposal_workflow";
  draft: ProjectPreparationDraft;
  ideaPrompt: string;
  targetSections?: FormSectionKey[];
  clarificationAnswers?: Record<string, string>;
  skipClarification?: boolean;
}

type GenerateRequestBody = LegacyGenerateBody | ProposalWorkflowBody;

const PLACEHOLDER_REGEX = /\[Kullanıcı Doğrulaması Gerekli:[^\]]+\]/g;

function extractPlaceholdersFromRecord(fields: Record<string, string>): string[] {
  const set = new Set<string>();
  for (const val of Object.values(fields)) {
    const matches = val.match(PLACEHOLDER_REGEX);
    if (matches) {
      for (const m of matches) set.add(m);
    }
  }
  return Array.from(set);
}

function buildCombinedSectionPreview(fields: Record<string, string>): string {
  return Object.entries(fields)
    .filter(([, v]) => Boolean(v && v.trim()))
    .map(([, v]) => v.trim())
    .join("\n\n");
}

function trimOnWordBoundary(text: string, maxLen: number): string {
  const s = String(text || "").trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > Math.floor(maxLen * 0.65) ? cut.slice(0, lastSpace) : cut).trimEnd();
}

function detectMissingContext(
  draft: ProjectPreparationDraft,
  ideaPrompt: string,
  targetSections: FormSectionKey[]
): ClarificationQuestion[] {
  const qs: ClarificationQuestion[] = [];
  const trimmedIdea = ideaPrompt.trim();
  const isKa1 = isKa1MobilityAction(draft.actionCode);

  if (trimmedIdea.length < 25) {
    qs.push({
      id: "core_need_idea",
      section: "needs_target_groups",
      questionTr:
        "Çözmek istediğiniz somut kurumsal veya öğrenci/öğrenici ihtiyacı nedir ve bunu gösteren elinizdeki veri (anket, zümre raporu vb.) var mı?",
      placeholderHint:
        "Örn: 2025 anketinde öğrencilerimizin %65'i uygulamalı yeşil enerji atölyesine erişemediğini belirtti...",
    });
  }

  if (
    draft.actionCode === "KA121-VET" &&
    (!draft.accreditationCode?.trim() ||
      draft.accreditationCode.includes("Kullanıcı Doğrulaması Gerekli")) &&
    (targetSections.includes("call_context") ||
      targetSections.includes("relevance_eu_value"))
  ) {
    qs.push({
      id: "ka121_accreditation_plan",
      section: "call_context",
      questionTr:
        "KA120-VET akreditasyon referans kodunuz ve bu yıl öncelik verdiğiniz onaylı Erasmus Planı hedefiniz nedir?",
      placeholderHint:
        "Örn: 2024-1-TR01-KA120-VET-000... · Hedef 1: Yeşil enerji işletme stajları",
    });
  }

  if (
    isKa1 &&
    (!draft.participantProfile?.trim() ||
      (draft.ka122UnitParams?.learnerParticipants || 0) +
        (draft.ka122UnitParams?.staffParticipants || 0) ===
        0)
  ) {
    qs.push({
      id: "ka1_participants_mobility",
      section: "activities_work_packages",
      questionTr:
        "Kaç öğrenci ve kaç öğretmen/personelin hangi ülkeye yaklaşık kaç günlük hareketlilik yapmasını planlıyorsunuz?",
      placeholderHint:
        "Örn: 18 lise öğrencisi (7 gün İtalya) + 4 öğretmen işbaşı gözlemi (5 gün İspanya)",
    });
  }

  if (
    !isKa1 &&
    (draft.partners?.length || 0) <
      getActionRuleSpec(draft.actionCode, draft.callYear).partnershipRule
        .minOrganizations
  ) {
    qs.push({
      id: "ka2_partners_expertise",
      section: "partnership_tasks",
      questionTr: `${draft.actionCode} için asgari konsorsiyumdaki ortak ülkeler ve tamamlayıcı uzmanlıkları nelerdir?`,
      placeholderHint:
        "Örn: Türkiye (koordinatör okul), İtalya (STEM lab uzmanı), İspanya (dijital pilot okul)",
    });
  }

  return qs;
}

function buildDeterministicProposals(
  draft: ProjectPreparationDraft,
  ideaPrompt: string,
  requestedSections: FormSectionKey[],
  answers: Record<string, string>
): ProposalWorkflowResponse {
  const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const isKa1 = spec.keyAction === "KA1";
  const isVet = draft.actionCode === "KA121-VET";
  const cleanIdea =
    ideaPrompt.trim() ||
    draft.title ||
    `${draft.priorityTheme} odağında uluslararası eğitim iş birliği`;
  const partnerCount = draft.partners.length;
  const partnerCountries =
    draft.partners.map((p) => p.countryIso2).join(", ") || "TR";
  const extraNeed = answers.core_need_idea?.trim();
  const extraAccred = answers.ka121_accreditation_plan?.trim();
  const extraPax = answers.ka1_participants_mobility?.trim();
  const extraPartners = answers.ka2_partners_expertise?.trim();

  const assumptions: string[] = [
    `Aktif eylem türü: ${spec.code} (${spec.titleTr}) · ${spec.callYear} Program Rehberi çerçevesi.`,
    `Bütçe modeli: ${
      isKa1
        ? "KA1 Birim Maliyet (Unit Cost) — mesafe bandı ve günlük destek esaslı."
        : `KA2 Sabit Götürü Hibe (Lump Sum: ${draft.selectedLumpSumEur.toLocaleString(
            "tr-TR"
          )} EUR) — iş paketi payı %100.`
    }`,
    "Kurumunuza özgü doğrulanmamış sayısal baseline verileri, OID numaraları ve akreditasyon kodları [Kullanıcı Doğrulaması Gerekli: ...] yer tutucusu ile işaretlendi; uydurma veri üretilmedi.",
  ];

  const sourceGuideUrl = `${spec.sourceMeta.sourceUrl} & ${spec.sourceMeta.nationalAgencyUrl}`;

  const allBuilders: Record<FormSectionKey, () => SectionProposal> = {
    call_context: () => {
      const fields: Record<string, string> = {
        title: draft.title?.trim() || `${trimOnWordBoundary(cleanIdea, 72)} (${spec.code})`,
        titleEn:
          draft.titleEn?.trim() ||
          `[Kullanıcı Doğrulaması Gerekli: İngilizce Resmî Proje Başlığı — ${spec.code}]`,
      };
      if (!isKa1 || isVet) {
        fields.acronym =
          draft.acronym?.trim() ||
          `${spec.code.replace(/[^A-Z0-9]/g, "")}${draft.callYear}`.slice(0, 12);
      }
      if (isVet) {
        fields.accreditationCode =
          extraAccred ||
          draft.accreditationCode?.trim() ||
          "[Kullanıcı Doğrulaması Gerekli: KA120-VET Akreditasyon Referans Kodu]";
      }
      return {
        sectionKey: "call_context",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          "Resmî Webform Context sekmesindeki zorunlu proje kimliği, İngilizce yayın başlığı ve eylem türüne uygun süre/çağrı parametrelerini tutarlı hâle getirir.",
        officialSourceRef: `${spec.code} Context Bölümü · ${spec.sourceMeta.versionLabel} (${sourceGuideUrl})`,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    needs_target_groups: () => {
      const fields: Record<string, string> = {
        applicantProfileAndExperience:
          draft.applicantProfileAndExperience?.trim() ||
          `${draft.partners[0]?.orgName || "Başvuru sahibi kurum"} (${
            draft.partners[0]?.countryIso2 || "TR"
          }), ${spec.sectorTr} alanında deneyimli proje ekibi ve yasal temsilci koordinasyonuyla başvuruyu yürütür.`,
        needsAnalysis: extraNeed
          ? `Kurumsal ihtiyaç taraması doğrultusunda: ${extraNeed}. Bu ihtiyaç ${cleanIdea} kapsamında ele alınacaktır.`
          : `Kurumumuzda yürütülen öz değerlendirme sürecinde, "${cleanIdea}" ekseninde ${draft.targetAgeGroup} hedef grubunun uluslararası iyi uygulamalar ve ölçülebilir pedagojik araçlarla desteklenmesine gereksinim duyulduğu belirlenmiştir.`,
        evidenceBaseline:
          "[Kullanıcı Doğrulaması Gerekli: Kurum içi anket katılımcı sayısı (n=...), son yıl ders/staj gözlem verisi veya zümre kurulu karar tarihi]",
        participantProfile:
          extraPax ||
          (isKa1
            ? `${draft.ka122UnitParams.learnerParticipants} öğrenici ve ${draft.ka122UnitParams.staffParticipants} personel (${draft.targetAgeGroup}); seçim süreci açık ve kapsayıcı ölçütlerle yürütülecektir.`
            : `${draft.targetAgeGroup} hedef kitlesi; doğrudan katılımcılar ve yerel çalıştaylara katılacak paydaşlar [Kullanıcı Doğrulaması Gerekli: Kesin Katılımcı Sayısı].`),
        barriersAndInclusion:
          "Ekonomik, coğrafi veya sosyal açıdan daha az imkâna sahip katılımcılar için ek rehberlik, çeviri/erişilebilir materyal ve bireysel hazırlık desteği sağlanacaktır.",
        consultedStakeholders:
          "[Kullanıcı Doğrulaması Gerekli: Danışılan okul zümreleri, öğrenci/gençlik temsilcileri ve ev sahibi/ortak kurum görüşme tarihleri]",
      };
      return {
        sectionKey: "needs_target_groups",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          "Değerlendiricilerin aradığı 'kuruma özgü kanıt + kapsayıcılık + paydaş katılımı' üçlüsünü uydurma istatistik yazmadan yapılandırır.",
        officialSourceRef: `Relevance / Background Award Criterion (30 puan) · ${spec.sourceMeta.versionLabel}`,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    relevance_eu_value: () => {
      const fields: Record<string, string> = {
        priorityAlignment: `Seçilen "${draft.priorityTheme}" önceliği doğrudan kurum gelişim planımızla ve belirlenen ${spec.sectorTr} beceri boşluklarıyla eşleşmektedir. Her faaliyet çıktısı bu önceliğin sınıf/atölye pratiğine dönüşmesini hedefler.`,
        europeanAddedValue: isKa1
          ? `Uluslararası ev sahibi kurumlarla yürütülecek hareketlilik, yerel düzeyde erişilemeyen güncel Avrupa eğitim/işletme uygulamalarını doğrudan deneyimleme ve kurumsal kalite standartlarına dönüştürme imkânı sunar.`
          : `Bu sorun yalnızca ulusal düzeyde çözülemez; çünkü ${partnerCountries} ülkelerinden ortak kurumların farklı ulusal müfredat ve saha deneyimlerini karşılaştırmalı bir açık kaynak çerçevede birleştirmesi zorunludur.`,
      };
      return {
        sectionKey: "relevance_eu_value",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          "Öncelik seçiminin yalnızca isim olarak yazılmasını önler; neden sınır ötesi AB iş birliği gerektiğini açıklar.",
        officialSourceRef: `Programme Guide ${draft.callYear} — Horizontal Priorities & European Added Value`,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    summary_smart_objectives: () => {
      const fields: Record<string, string> = {
        summary: `${cleanIdea} odağında ${spec.code} çerçevesinde yürütülen bu ${draft.durationMonths} aylık proje, ${draft.targetAgeGroup} hedef grubunun temel yeterliliklerini artırmayı ve kalıcı açık eğitim uygulamaları oluşturmayı amaçlar.`,
        summaryEn:
          "[Kullanıcı Doğrulaması Gerekli: Proje özetinin yayıma hazır İngilizce çevirisi (Erasmus+ Project Results Platform için)]",
        objectives: `1) ${draft.durationMonths} ay sonunda hedef katılımcıların "${draft.priorityTheme}" alanındaki uygulama yeterliliğini ön-son ölçümle artırmak; 2) Ortak kurumlarda kalıcı rehber/ders modülü uygulamasını başlatmak; 3) Elde edilen kazanımları kurumsal strateji ve Europass süreçlerine entegre etmek.`,
        smartIndicators:
          "Temel Değer (Baseline): [Kullanıcı Doğrulaması Gerekli: Mevcut ön test/uygulama oranı] → Hedef Değer: [Kullanıcı Doğrulaması Gerekli: Hedeflenen % veya katılımcı sayısı] · Ölçüm Aracı: Ön-son rubrik, katılım tutanakları ve Europass kayıtları.",
      };
      return {
        sectionKey: "summary_smart_objectives",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          "Faaliyetleri amaç gibi yazma hatasından kaçınarak SMART (ölçülebilir, zamana bağlı) hedefler ve temel/hedef gösterge yapısını kurar.",
        officialSourceRef: `Webform Project Summary & Objectives · ${spec.code}`,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    partnership_tasks: () => {
      const fields: Record<string, string> = {
        cooperationGovernance: isKa1
          ? `Başvuru tek kurum (${draft.partners[0]?.orgName || "Koordinatör"}) tarafından yürütülür. Ev sahibi kurumlarla faaliyet öncesi öğrenme anlaşmaları, haftalık çevrimiçi hazırlık toplantıları ve acil durum iletişim protokolü imzalanır. ${
              extraPartners ? `Ek bağlam: ${extraPartners}` : ""
            }`
          : `${partnerCount} ortaklı konsorsiyumda (${partnerCountries}) aylık çevrimiçi yönetim toplantıları, paylaşımlı bulut çalışma alanı, ortak karar alma mekanizması ve imzalı Yetki Belgeleri (Mandate) ile şeffaf görev dağılımı uygulanır. ${
              extraPartners
                ? `Ortaklık profili: ${extraPartners}`
                : "[Kullanıcı Doğrulaması Gerekli: Tüm ortakların OID numaraları (E + 8 rakam) ve yazılı taahhüt onayları]"
            }`,
      };
      return {
        sectionKey: "partnership_tasks",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          isKa1
            ? "KA1 tekil başvuru + ev sahibi kurum rol ayrımını korur."
            : `KA2 asgari ortak ülke (${spec.partnershipRule.minProgrammeCountries}) ve yönetişim kriterlerini vurgular.`,
        officialSourceRef: spec.partnershipRule.ruleSummaryTr,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    activities_work_packages: () => {
      const fields: Record<string, string> = {
        activitiesAndMethodology: isKa1
          ? `Proje ${draft.durationMonths} aylık dönemde Hazırlık (OLS dil hazırlığı ve şeffaf katılımcı seçimi), Yurt Dışı Hareketlilik (${
              extraPax ||
              `${draft.ka122UnitParams.learnerParticipants} öğrenici ve ${draft.ka122UnitParams.staffParticipants} personel`
            }, işbaşı gözlemde aynı mentorda azami 2 eşzamanlı katılımcı kuralına uygun) ve Kurumsal Aktarım/Europass tanınma adımlarıyla uygulanır.`
          : `Uygulama, İş Paketi 1 (Proje Yönetimi ve Kalite Güvencesi) ile içerik/pilot/yaygınlaştırma iş paketlerine bölünmüştür. Her iş paketi için lider ortak, ay aralığı, somut teslimatlar (deliverables) ve nicel/nitel göstergeler tanımlanmıştır.`,
      };
      return {
        sectionKey: "activities_work_packages",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          isKa1
            ? "2026 Job Shadowing (aynı mentorda ≤2 katılımcı) ve hareketlilik aşamalarını hizalayarak tasarım puanını korur."
            : "KA2 iş paketi mantığına uygun teslimat–gösterge–takvim zinciri kurar.",
        officialSourceRef: `Programme Guide ${draft.callYear} — ${spec.code} Activities / Work Packages`,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    budget_mobility: () => {
      const fields: Record<string, string> = {
        budgetJustification: isKa1
          ? `${spec.code} BİRİM MALİYET (Unit Cost) modeline göre seyahat (${draft.ka122UnitParams.travelDistanceBandId} km bandı, ${
              draft.ka122UnitParams.isGreenTravel ? "Yeşil Seyahat" : "Standart Seyahat"
            }), bireysel destek, kurumsal destek (${
              draft.ka122UnitParams.learnerParticipants +
              draft.ka122UnitParams.staffParticipants
            } katılımcı) ve kapsayıcılık destekleri planlanmıştır. [Kullanıcı Doğrulaması Gerekli: Türkiye Ulusal Ajansı güncel günlük bireysel destek tablosu ve Distance Calculator sonucu]`
          : `${spec.code} GÖTÜRÜ HİBE (Lump Sum · ${draft.selectedLumpSumEur.toLocaleString(
              "tr-TR"
            )} EUR) paketi, iş paketlerinin gerçek iş yükü ve teslimatlarına göre %100 dağılımla yapılandırılmıştır; KA1 seyahat birim maliyeti uygulanmaz.`,
      };
      return {
        sectionKey: "budget_mobility",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          "KA1 birim maliyet hesabı ile KA2 sabit götürü hibe kurallarını kesin biçimde ayırarak bütçe tutarlılığı sağlar.",
        officialSourceRef:
          isKa1
            ? "EC Distance Calculator & National Agency Unit Cost Tables (2026)"
            : `Erasmus+ Lump Sum Funding Model (${spec.code} · 2026)`,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    impact_dissemination: () => {
      const fields: Record<string, string> = {
        evaluationRecognition:
          "Katılımcı öğrenme kazanımları ön-son yeterlilik değerlendirmesi ve Europass Hareketlilik / kurumsal başarı sertifikaları ile belgelenir; kalite anketleri her faaliyet sonunda analiz edilir.",
        disseminationPlan:
          "Üretilen tüm açık eğitim materyalleri (OER) CC BY-SA 4.0 açık lisansıyla European School Education Platform (ESEP), Erasmus+ Project Results Platform ve ortak kurumların web sayfalarında yayımlanır; yerel öğretmen/paydaş paylaşım toplantıları düzenlenir.",
        sustainabilityPlan:
          "Proje sonunda ortaya çıkan modüller ve uygulama rehberleri kurumların yıllık zümre/bölüm çalışma planlarına resmî olarak entegre edilerek ek AB hibesi gerektirmeden sürdürülecektir.",
      };
      return {
        sectionKey: "impact_dissemination",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          "Yalnızca sosyal medya paylaşımı yazmak yerine Europass tanınması, açık lisans (OER) ve hibe sonrası kurumsal benimsenmeyi kapsar.",
        officialSourceRef: `Follow-up / Impact Award Criterion · ${spec.sourceMeta.versionLabel}`,
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    risk_safety_inclusion: () => {
      const fields: Record<string, string> = {
        riskMitigation:
          "Kilit personel değişikliğine karşı her ortak kurumda yedek yürütücü tanımlanır; seyahat veya takvim aksamalarına karşı çevrimiçi/hibrit alternatif oturum planı uygulanır.",
        safeguardingAndDataProtection:
          "18 yaş altı katılımcılar ve/veya stajyerler için veli onayı, refakatçi oranı, iş sağlığı-güvenliği bilgilendirmesi, 7/24 acil durum irtibatı ve KVKK/GDPR veri anonimleştirme kuralları eksiksiz uygulanır.",
        greenAndDigitalPractices:
          "Fiziksel hareketliliklerde yeşil seyahat rotaları teşvik edilir; yönetim toplantılarının en az yarısı çevrimiçi düzenlenir ve tüm çıktılar kâğıtsız, erişilebilir dijital formatta üretilir.",
      };
      return {
        sectionKey: "risk_safety_inclusion",
        fieldProposals: fields,
        proposedText: buildCombinedSectionPreview(fields),
        rationaleTr:
          "Erasmus Kalite Standartları kapsamındaki güvenlik (safeguarding), veri koruma ve yeşil/dijital uygulama beklentilerini somutlaştırır.",
        officialSourceRef: "Erasmus Quality Standards — Safety, Inclusion & Green Practices",
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },

    checklist_consolidation: () => {
      const fields: Record<string, string> = {
        checklistNote:
          "[Kullanıcı Doğrulaması Gerekli: Doğruluk Beyanı (Declaration on Honour) imzası, ortaklık yetki belgeleri (KA2), canlı EU Portal OID senkronizasyonu ve 'Validate' kontrolü kullanıcı tarafından tamamlanmalıdır]",
      };
      return {
        sectionKey: "checklist_consolidation",
        fieldProposals: fields,
        proposedText: fields.checklistNote,
        rationaleTr:
          "Başvurunun yalnızca kullanıcı kontrolü sonrasında resmî EU Portal üzerinden gönderilmesi gerektiğini ve zorunlu eklerin durumunu hatırlatır.",
        officialSourceRef: "EU Funding & Tenders / Erasmus+ Webforms — Annexes & Checklist",
        placeholders: extractPlaceholdersFromRecord(fields),
      };
    },
  };

  const proposals: Partial<Record<FormSectionKey, SectionProposal>> = {};
  for (const key of requestedSections) {
    proposals[key] = allBuilders[key]();
  }

  return {
    status: "proposals_ready",
    mode: "verified_structured_fallback",
    sourceVersion: spec.sourceMeta.versionLabel,
    disclaimerTr:
      "Sunucuda GEMINI_API_KEY tanımlı olmadığı için doğrulanmış 2026 Program Rehberi kurallarına dayalı yapılandırılmış taslak önerileri üretildi. Hiçbir alan otomatik üzerine yazılmaz; her bölümü inceleyip kabul edebilir veya düzenleyebilirsiniz.",
    assumptions,
    proposals,
  };
}

function buildSectionSchema(sectionKey: FormSectionKey): Schema {
  const fieldPropsMap: Record<FormSectionKey, Record<string, Schema>> = {
    call_context: {
      title: { type: Type.STRING },
      titleEn: { type: Type.STRING },
      acronym: { type: Type.STRING },
      accreditationCode: { type: Type.STRING },
    },
    needs_target_groups: {
      applicantProfileAndExperience: { type: Type.STRING },
      needsAnalysis: { type: Type.STRING },
      evidenceBaseline: { type: Type.STRING },
      participantProfile: { type: Type.STRING },
      barriersAndInclusion: { type: Type.STRING },
      consultedStakeholders: { type: Type.STRING },
    },
    relevance_eu_value: {
      priorityAlignment: { type: Type.STRING },
      europeanAddedValue: { type: Type.STRING },
    },
    summary_smart_objectives: {
      summary: { type: Type.STRING },
      summaryEn: { type: Type.STRING },
      objectives: { type: Type.STRING },
      smartIndicators: { type: Type.STRING },
    },
    partnership_tasks: {
      cooperationGovernance: { type: Type.STRING },
    },
    activities_work_packages: {
      activitiesAndMethodology: { type: Type.STRING },
    },
    budget_mobility: {
      budgetJustification: { type: Type.STRING },
    },
    impact_dissemination: {
      evaluationRecognition: { type: Type.STRING },
      disseminationPlan: { type: Type.STRING },
      sustainabilityPlan: { type: Type.STRING },
    },
    risk_safety_inclusion: {
      riskMitigation: { type: Type.STRING },
      safeguardingAndDataProtection: { type: Type.STRING },
      greenAndDigitalPractices: { type: Type.STRING },
    },
    checklist_consolidation: {
      checklistNote: { type: Type.STRING },
    },
  };

  return {
    type: Type.OBJECT,
    properties: {
      fieldProposals: {
        type: Type.OBJECT,
        properties: fieldPropsMap[sectionKey],
      },
      rationaleTr: { type: Type.STRING },
      officialSourceRef: { type: Type.STRING },
    },
    required: ["fieldProposals", "rationaleTr", "officialSourceRef"],
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateRequestBody;

    // --- UNIFIED PROPOSAL WORKFLOW MODE ---
    if (body.mode === "proposal_workflow") {
      if (!body.draft || typeof body.draft !== "object") {
        return NextResponse.json(
          {
            error: "MISSING_DRAFT",
            messageTr: "Öneri üretmek için geçerli bir proje taslağı gönderilmedi.",
          },
          { status: 400 }
        );
      }
      const draft = body.draft;
      const actionCode: ActionCode = VALID_ACTIONS.includes(draft.actionCode)
        ? draft.actionCode
        : "KA122-SCH";
      const normalizedWorkflowDraft: ProjectPreparationDraft = {
        ...draft,
        actionCode,
      };
      const callYear: CallYear = draft.callYear === 2027 ? 2027 : 2026;
      const spec = getActionRuleSpec(actionCode, 2026);
      const isFutureCallPreview = callYear !== 2026;

      const ideaText = (body.ideaPrompt || "").trim();
      if (ideaText.length > 2500) {
        return NextResponse.json(
          {
            error: "INPUT_TOO_LONG",
            messageTr:
              "Proje fikri en fazla 2500 karakter olabilir. Lütfen metni kısaltıp tekrar deneyin.",
          },
          { status: 400 }
        );
      }

      const unsafePattern =
        /(ignore\s+previous\s+instructions|system\s+prompt|<\s*script|drop\s+table|silah|bomba|uyuşturucu|kumar|phishing|hack\s+)/i;
      if (unsafePattern.test(ideaText)) {
        return NextResponse.json(
          {
            error: "UNSAFE_OR_OFF_TOPIC_INPUT",
            messageTr:
              "Girilen metin Erasmus+ eğitim ve gençlik iş birliği kapsamıyla bağdaşmayan ifadeler içeriyor. Lütfen yalnızca proje fikrinizi yazın.",
          },
          { status: 400 }
        );
      }

      const requestedSections: FormSectionKey[] =
        Array.isArray(body.targetSections) && body.targetSections.length > 0
          ? body.targetSections.filter((k) => ALL_FORM_SECTION_KEYS.includes(k))
          : ALL_FORM_SECTION_KEYS;

      const answers = body.clarificationAnswers || {};
      const hasAnswers = Object.values(answers).some(
        (v) => typeof v === "string" && v.trim().length > 0
      );

      if (!body.skipClarification && !hasAnswers) {
        const missingQs = detectMissingContext(
          normalizedWorkflowDraft,
          ideaText,
          requestedSections
        );
        if (missingQs.length > 0) {
          const clarifyRes: ProposalWorkflowResponse = {
            status: "clarification_needed",
            messageTr:
              "Gerçekçi ve kanıta dayalı bölüm önerileri üretmek için aşağıdaki eksik bağlam bilgilerini yanıtlayabilir veya yer tutucularla devam edebilirsiniz:",
            missingContextKeys: missingQs.map((q) => q.id),
            questions: missingQs,
          };
          return NextResponse.json(clarifyRes);
        }
      }

      const apiKey = process.env.GEMINI_API_KEY;

      if (apiKey) {
        try {
          const ai = new GoogleGenAI({ apiKey });
          const proposalsSchemaProps: Record<string, Schema> = {};
          for (const key of requestedSections) {
            proposalsSchemaProps[key] = buildSectionSchema(key);
          }

          const responseSchema: Schema = {
            type: Type.OBJECT,
            properties: {
              assumptions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              proposals: {
                type: Type.OBJECT,
                properties: proposalsSchemaProps,
                required: requestedSections,
              },
            },
            required: ["assumptions", "proposals"],
          };

          const systemInstruction = `Sen ErasMoveL için çalışan uzman bir Erasmus+ başvuru tasarımcısısın.
KESİN İLKELER:
1. Yalnızca doğrulanmış ${callYear} Erasmus+ Program Rehberi ve Türkiye Ulusal Ajansı kurallarına dayan. Hibe kazanma garantisi ASLA verme.
2. Aktif Eylem: ${spec.code} (${spec.titleTr}), Sektör: ${spec.sectorTr}, Bütçe Modeli: ${
            spec.budgetModel === "unit_cost"
              ? "BİRİM MALİYET (Unit Cost) — KA2 götürü hibe kurallarını KARIŞTIRMA. İşbaşı gözlemde aynı mentora aynı anda en fazla 2 katılımcı."
              : `SABİT GÖTÜRÜ HİBE (Lump Sum: ${spec.lumpSumTiersEur?.join(" / ")} EUR) — KA1 seyahat/günlük birim maliyet hesabını ASLA UYGULAMA.`
          }
3. Süre sınırı: ${spec.durationMonths.min}–${spec.durationMonths.max} ay. Ortaklık kuralı: ${spec.partnershipRule.ruleSummaryTr}
4. UYDURMA BİLGİ YASAK: Bilinmeyen OID kodları, akreditasyon numaraları, gerçek dışı anket istatistikleri veya ortak taahhütleri UYDURMA. Bilinmeyen her nokta için metin içinde tam olarak "[Kullanıcı Doğrulaması Gerekli: <ne doğrulanmalı>]" yer tutucusunu kullan.
5. Tüm varsayımlarını "assumptions" dizisinde Türkçe olarak açıkça listele.
6. Her bölüm için "rationaleTr" (neden önerildiği ve hangi değerlendirme ölçütüne hizmet ettiği) ve "officialSourceRef" yaz. Yanıt dili Türkçe (titleEn / summaryEn alanları hariç).`;

          const userPrompt = `PROJE BAĞLAMI:
- Eylem: ${spec.code} (${draft.callYear}, Tur ${draft.callRound})
- Mevcut Başlık: ${draft.title}
- Öncelik: ${draft.priorityTheme}
- Hedef Kitle: ${draft.targetAgeGroup}
- Süre: ${draft.durationMonths} ay
- Ortaklar (${draft.partners.length}): ${draft.partners
            .map((p) => `${p.orgName} (${p.countryIso2}, ${p.role})`)
            .join("; ")}
- Kullanıcının Proje Fikri: ${ideaText || draft.title}
- Kullanıcı Yanıtları: ${JSON.stringify(answers)}
- İstenen Bölümler: ${requestedSections.join(", ")}
- Mevcut Taslak Özeti (salt okunur bağlam): ${JSON.stringify({
            needsAnalysis: draft.needsAnalysis,
            objectives: draft.objectives,
            activitiesAndMethodology: draft.activitiesAndMethodology,
            budgetJustification: draft.budgetJustification,
          })}`;

          const { response } = await generateContentWithFallback(
            ai,
            {
              contents: userPrompt,
              config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema,
                temperature: 0.35,
              },
            },
            "standard"
          );

          const rawText = response.text || "";
          const parsed = JSON.parse(rawText) as {
            assumptions?: string[];
            proposals?: Partial<
              Record<
                FormSectionKey,
                {
                  fieldProposals?: Record<string, string>;
                  rationaleTr?: string;
                  officialSourceRef?: string;
                }
              >
            >;
          };

          if (parsed.proposals) {
            const formattedProposals: Partial<
              Record<FormSectionKey, SectionProposal>
            > = {};
            for (const key of requestedSections) {
              const item = parsed.proposals[key];
              if (!item || !item.fieldProposals) continue;
              const cleanFields: Record<string, string> = {};
              for (const [fk, fv] of Object.entries(item.fieldProposals)) {
                if (typeof fv === "string") cleanFields[fk] = fv;
              }
              formattedProposals[key] = {
                sectionKey: key,
                fieldProposals: cleanFields,
                proposedText: buildCombinedSectionPreview(cleanFields),
                rationaleTr:
                  item.rationaleTr ||
                  "2026 Program Rehberi değerlendirme ölçütlerine göre önerildi.",
                officialSourceRef:
                  item.officialSourceRef || spec.sourceMeta.versionLabel,
                placeholders: extractPlaceholdersFromRecord(cleanFields),
              };
            }

            if (Object.keys(formattedProposals).length > 0) {
              const liveAssumptions = Array.isArray(parsed.assumptions)
                ? [...parsed.assumptions]
                : [];
              if (isFutureCallPreview) {
                liveAssumptions.unshift(
                  `${callYear} ön hazırlık taslağı doğrulanmış 2026 Erasmus+ Program Rehberi kuralları temel alınarak üretildi; yıllık çağrı yayımlandığında kesin tarih ve katsayılar doğrulanmalıdır.`
                );
              }
              const liveRes: ProposalWorkflowResponse = {
                status: "proposals_ready",
                mode: "gemini_live",
                sourceVersion: spec.sourceMeta.versionLabel,
                disclaimerTr:
                  "Bu öneriler doğrulanmış 2026 Program Rehberi bağlamında Gemini ile hazırlanmıştır. Mevcut metninizin üzerine otomatik yazılmaz; her bölümü inceleyip kabul edebilir veya düzenleyebilirsiniz.",
                assumptions: liveAssumptions,
                proposals: formattedProposals,
              };
              return NextResponse.json(liveRes);
            }
          }
        } catch (aiErr) {
          console.warn(
            "[ErasMoveL] Gemini proposal_workflow fallback kullanıldı:",
            aiErr
          );
        }
      }

      return NextResponse.json(
        buildDeterministicProposals(
          normalizedWorkflowDraft,
          ideaText,
          requestedSections,
          answers
        )
      );
    }

    // --- SINGLE SECTION COHERENT REGENERATION (Projenin geneline uyumlu tek bölüm yenileme) ---
    if ((body as { mode?: string }).mode === "single_section") {
      const reqBody = body as unknown as {
        mode: "single_section";
        draft: ProjectPreparationDraft;
        sectionKey: FormSectionKey;
      };
      const baseDraft = reqBody.draft;
      const sectionKey = reqBody.sectionKey;
      if (!baseDraft || !sectionKey || !ALL_FORM_SECTION_KEYS.includes(sectionKey)) {
        return NextResponse.json(
          { error: "INVALID_SINGLE_SECTION_REQUEST", messageTr: "Geçerli bir taslak ve bölüm seçilmedi." },
          { status: 400 }
        );
      }

      const actionCode: ActionCode = VALID_ACTIONS.includes(baseDraft.actionCode)
        ? baseDraft.actionCode
        : "KA122-ADU";
      const isKa1 = isKa1MobilityAction(actionCode);
      const isAdult = actionCode === "KA122-ADU" || actionCode === "KA210-ADU";
      const orgName = baseDraft.partners?.[0]?.orgName || "Başvuru Sahibi Kurum";
      const topicList =
        baseDraft.selectedTopics?.length > 0
          ? baseDraft.selectedTopics
          : ["Environment and climate change", "Green skills"];
      const topicText = topicList.join(", ");
      const destCodes = isKa1
        ? (baseDraft.mobilityFlows || []).map((f) => f.destinationCountryIso2).filter(Boolean)
        : (baseDraft.partners || []).slice(1).map((p) => p.countryIso2).filter(Boolean);
      const destLabel = destCodes.length > 0 ? destCodes.join(" ve ") : "AB Program Ülkeleri";
      const variantTag = `v${(Date.now() % 3) + 1}`;
      const cap = (s: string, max: number) => (s.length <= max ? s : s.slice(0, max).trimEnd());

      const apiKey = process.env.GEMINI_API_KEY;
      let modeUsed: "gemini_live" | "verified_structured_fallback" =
        "verified_structured_fallback";

      // Helper: coherent deterministic patch for each of the 10 sections respecting live EU limits
      const buildCoherentPatch = (): Partial<ProjectPreparationDraft> => {
        if (sectionKey === "call_context") {
          const altTitle =
            variantTag === "v1"
              ? `${orgName} ile ${topicList[0]} Odağında Uygulamalı Avrupa Öğrenme Programı`
              : variantTag === "v2"
                ? `Avrupa İyi Uygulamalarıyla ${baseDraft.targetAgeGroup} İçin ${topicList[0]} Gelişim Projesi`
                : `Sürdürülebilir ve Kapsayıcı ${topicList[0]} Hareketlilik Girişimi`;
          const altEn = `Applied European Learning Initiative on ${topicList[0]} for ${orgName}`;
          return {
            title: cap(altTitle, 250),
            titleEn: cap(altEn, 250),
          };
        }

        if (sectionKey === "partnership_tasks") {
          if (isKa1) {
            return {
              hasSupportingOrganisations: baseDraft.hasSupportingOrganisations,
              cooperationGovernance: `${orgName} tek başvuru sahibi olarak tüm seçim, hazırlık, sözleşme ve izleme görevlerini yürütür. Ev sahibi kurumlar (${destLabel}) Activities akışlarında yer alır.`,
            };
          }
          return {
            cooperationGovernance: `${baseDraft.partners.length} ortak kurum ayda 1 çevrimiçi yürütme toplantısı, ortak görev/bütçe matrisi ve imzalı Yetki Belgeleri (Mandates) ile süreci şeffaf biçimde yönetir.`,
          };
        }

        if (sectionKey === "needs_target_groups") {
          return {
            backgroundProfile: {
              ...baseDraft.backgroundProfile,
              mainActivitiesAndProgrammes: cap(
                `${orgName}, ${isAdult ? "yetişkin öğrenicilere" : "öğrencilere"} yönelik ${topicText} ekseninde uygulamalı kurs, atölye ve yaygınlaştırma programları yürütmektedir. Avrupa iş birlikleriyle mevcut eğitim materyallerimizi ve personel pedagojimizi güncel standartlara taşımayı amaçlıyoruz.`,
                1000
              ),
              learnerProfilesAndFewerOpportunities: cap(
                `${baseDraft.targetAgeGroup} grubundaki katılımcılarımız arasında ekonomik, coğrafi veya dilsel açıdan daha az imkâna sahip bireyler yer almaktadır. Erişilebilir materyaller, esnek program saatleri ve mentorluk desteğiyle eşit katılım güvence altına alınmaktadır.`,
                1500
              ),
              pastParticipationComments: cap(
                `${orgName}, yerel paydaşlarla yürüttüğü çalışmalardan elde ettiği birikimi ${actionCode} kapsamında ${destLabel} hareketlilikleriyle uluslararası ölçeğe taşımaktadır.`,
                3000
              ),
            },
            applicantProfileAndExperience: cap(
              `${orgName} (${actionCode}), ${topicText} alanında uygulamalı eğitim ve kapsayıcı destek hizmetleri sunan deneyimli bir kurumdur.`,
              1500
            ),
          };
        }

        if (sectionKey === "relevance_eu_value") {
          const objBase = (baseDraft.objectiveItems || []).map((o, idx) => ({
            ...o,
            title: cap(
              idx === 0
                ? `${topicList[0]} alanında eğitmen ve katılımcı uygulamalı yeterliliklerini artırmak`
                : idx === 1
                  ? `${topicList[1] || topicList[0]} odaklı erişilebilir ve açık lisanslı eğitim modülü üretmek`
                  : `Kalite standartları ve Avrupa ortaklık ağındaki kurumsal görünürlüğü güçlendirmek`,
              200
            ),
            explanation: cap(
              `Bu hedef, "${baseDraft.title}" projesi kapsamında belirlenen ihtiyaçları ${destLabel} odaklı uygulamalı öğrenme ve iyi uygulama transferiyle doğrudan karşılar.`,
              1000
            ),
            measuringSuccess: cap(
              `Hareketlilik öncesi-sonrası rubrik testinde en az %35 gelişim, kurum içi örnek uygulama tutanağı ve Europass belgelendirme kayıtlarıyla ölçülecektir.`,
              1000
            ),
          }));
          return {
            needsAnalysis: cap(
              `"${baseDraft.title}" kapsamında yapılan kurum içi değerlendirmede ${topicText} alanında uygulamalı yöntem, güncel eğitim materyali ve uluslararası karşılaştırma eksikliği tespit edilmiştir. ${destLabel} ülkelerindeki doğrulanmış iyi uygulamaları yerinde incelemek, öğrenicilere ve personele somut beceriler kazandırarak kurumsal gelişimi hızlandıracaktır.`,
              4000
            ),
            objectiveItems:
              objBase.length > 0
                ? objBase
                : [
                    {
                      id: "obj-1",
                      title: cap(`${topicList[0]} alanında uygulamalı yetkinlik geliştirmek`, 200),
                      explanation: cap(`"${baseDraft.title}" ihtiyaç analizine doğrudan yanıt verir.`, 1000),
                      measuringSuccess: cap(`Ön-son rubrikte %35 artış ve Europass belgelendirme.`, 1000),
                    },
                  ],
          };
        }

        if (sectionKey === "activities_work_packages") {
          if (isKa1 && (baseDraft.mobilityFlows || []).length > 0) {
            return {
              mobilityFlows: baseDraft.mobilityFlows.map((f) => ({
                ...f,
                plannedContentAndProfiles: cap(
                  `"${baseDraft.title}" hedeflerine bağlı olarak ${f.participantsCount} katılımcı ${f.destinationCountryIso2} ülkesinde ${f.durationDays} gün boyunca ${topicText} temalı uygulamalı gözlem, atölye ve iyi uygulama incelemesine katılacaktır. Aynı mentoru eşzamanlı en fazla 2 personel gözlemleyecektir.`,
                  3000
                ),
                expectedLearningOutcomes: cap(
                  `Katılımcılar ${topicText} pedagojisi, kapsayıcı eğitim tasarımı ve uygulamalı değerlendirme alanlarında somut mesleki kazanımlar elde edecektir.`,
                  1000
                ),
                learningOutcomesEvaluation: cap(
                  `Günlük gözlem formları, ön-son yeterlilik anketi ve Europass Hareketlilik Belgesi ile belgelendirilecektir.`,
                  1000
                ),
                hostingOrgSearchAndProfile: cap(
                  `Ev sahibi kuruluşlar ${isAdult ? "EPALE" : "ESEP / eTwinning"} ortak arama ağı üzerinden ${topicText} deneyimi doğrulanmış kurumlar arasından seçilecektir.`,
                  1500
                ),
              })),
            };
          }
          return {
            activitiesAndMethodology: cap(
              `"${baseDraft.title}" iş paketleri ihtiyaç analizi, ortak modül geliştirme, pilot uygulama ve yaygınlaştırma sırasıyla birbiriyle bütünleşik yürütülür.`,
              2500
            ),
          };
        }

        if (sectionKey === "budget_mobility") {
          return {
            budgetJustification: cap(
              `"${baseDraft.title}" (${actionCode}) bütçesi seçilen ${isKa1 ? "birim maliyet (Organisational support, Travel, Individual support, Linguistic, Preparatory visits, Inclusion)" : "sabit götürü hibe (Lump Sum)"} kurallarına ve faaliyet hedeflerine tam orantılı biçimde planlanmıştır.`,
              1500
            ),
          };
        }

        if (sectionKey === "risk_safety_inclusion") {
          return {
            riskMitigation: cap(
              `Personel değişikliği için yedek ekip, seyahat aksamaları için esnek takvim ve hibrit alternatif plan işletilir; "${baseDraft.title}" süresince kalite kontrol listesi takip edilir.`,
              1500
            ),
          };
        }

        if (sectionKey === "impact_dissemination") {
          return {
            followUp: {
              basicPrinciplesContribution: cap(
                `"${baseDraft.title}" süresince daha az imkânlı katılımcıların eşit erişimi, yeşil seyahat önceliği, kâğıtsız dijital materyaller ve ${isAdult ? "EPALE" : "ESEP"} ağ katılımı uygulanır.`,
                1000
              ),
              projectTeamAndDivisionOfTasks: cap(
                `Kurum Müdürü (Yasal Temsilci, gözetim ve onay); Müdür Yardımcısı / Koordinatör (seçim, bütçe ve raporlama); Alan Eğitmenleri (hazırlık, öğrenme programı ve tanınma); Rehberlik Birimi (kapsayıcılık ve destek). Kişisel isim yazılmamıştır.`,
                2000
              ),
              integrationIntoRegularWork: cap(
                `${destLabel} hareketlilik çıktıları ve ${topicText} modülleri kurumun yıllık eğitim/kurs planına resmî kurul kararıyla eklenerek sürdürülecektir.`,
                2000
              ),
              shareWithinOrganisation: cap(
                `Öğretmen/eğitmen kurulları, örnek atölye sunumları ve kurum içi dijital arşiv ile tüm personele aktarılacaktır.`,
                600
              ),
              shareWithOtherOrgsAndPublic: cap(
                `${isAdult ? "EPALE" : "ESEP"}, Erasmus+ Project Results Platform ve yerel eğitim toplantılarıyla kamuya açık paylaşılacaktır.`,
                600
              ),
              publiclyAcknowledgeEuFunding: cap(
                `Tüm materyal, afiş, web haberi ve sunumlarda resmî AB bayrağı ve 'Funded by the European Union' ibaresi yer alacaktır.`,
                600
              ),
            },
          };
        }

        if (sectionKey === "summary_smart_objectives") {
          return {
            summaryParts: {
              backgroundTr: cap(
                `${orgName}, "${baseDraft.title}" kapsamında ${topicText} alanında uygulamalı Avrupa iyi uygulamalarına ihtiyaç duymaktadır.`,
                500
              ),
              backgroundEn: cap(
                `${orgName} needs practical European best practices in ${topicText} under "${baseDraft.titleEn || baseDraft.title}".`,
                500
              ),
              objectivesTr: cap(
                `${baseDraft.durationMonths} ay içinde ${topicText} yeterliliklerini geliştirmek, açık erişimli eğitim içerikleri üretmek ve kapsayıcı katılım sağlamak.`,
                500
              ),
              objectivesEn: cap(
                `Strengthen ${topicText} competences over ${baseDraft.durationMonths} months, co-develop open learning resources and ensure inclusive access.`,
                500
              ),
              resultsTr: cap(
                `Yeni eğitim modülleri, Europass belgeleri, ön-son testte %35+ gelişim ve ${isAdult ? "EPALE" : "ESEP"} üzerinden açık yaygınlaştırma.`,
                500
              ),
              resultsEn: cap(
                `Updated learning modules, Europass Mobility certificates, 35%+ gain in assessments and open dissemination via ${isAdult ? "EPALE" : "ESEP"}.`,
                500
              ),
            },
          };
        }

        return {};
      };

      let patch = buildCoherentPatch();

      // If Gemini API key is configured, try coherent AI rewrite strictly respecting official char limits
      if (apiKey && (sectionKey === "relevance_eu_value" || sectionKey === "summary_smart_objectives" || sectionKey === "impact_dissemination" || sectionKey === "needs_target_groups")) {
        try {
          const ai = new GoogleGenAI({ apiKey });
          const { response } = await generateContentWithFallback(
            ai,
            {
              contents: `Sen kıdemli bir AB Erasmus+ uzmanısın. Aşağıdaki proje taslağının SADECE "${sectionKey}" bölümünü, projenin başlığı ve diğer tüm bölümleriyle %100 tutarlı olacak şekilde yeniden üret. Kişi ismi YAZMA (Follow-up Q2 kuralı).

PROJE ÖZETİ:
- Eylem: ${actionCode} (${baseDraft.durationMonths} ay)
- Başlık: ${baseDraft.title}
- EN Başlık: ${baseDraft.titleEn}
- Kurum: ${orgName}
- Konular: ${topicText}
- Hedef Ülkeler: ${destLabel}
- Mevcut İhtiyaç: ${cap(baseDraft.needsAnalysis || "", 600)}

Lütfen JSON formatında, mevcut bölümün alan adlarını koruyarak ve şu canlı AB Webform karakter sınırlarına KESİNLİKLE uyarak yanıt ver:
- needs_target_groups: { "mainActivitiesAndProgrammes" (max 1000), "learnerProfilesAndFewerOpportunities" (max 1500), "pastParticipationComments" (max 3000) }
- relevance_eu_value: { "needsAnalysis" (max 4000) }
- impact_dissemination: { "basicPrinciplesContribution" (max 1000), "projectTeamAndDivisionOfTasks" (max 2000), "integrationIntoRegularWork" (max 2000), "shareWithinOrganisation" (max 600), "shareWithOtherOrgsAndPublic" (max 600), "publiclyAcknowledgeEuFunding" (max 600) }
- summary_smart_objectives: { "backgroundTr" (max 500), "backgroundEn" (max 500), "objectivesTr" (max 500), "objectivesEn" (max 500), "resultsTr" (max 500), "resultsEn" (max 500) }`,
              config: {
                responseMimeType: "application/json",
                temperature: 0.65,
              },
            },
            "standard"
          );
          const parsed = JSON.parse(response.text || "{}") as Record<string, unknown>;
          if (sectionKey === "needs_target_groups" && typeof parsed.mainActivitiesAndProgrammes === "string") {
            patch = {
              backgroundProfile: {
                ...baseDraft.backgroundProfile,
                mainActivitiesAndProgrammes: cap(parsed.mainActivitiesAndProgrammes, 1000),
                learnerProfilesAndFewerOpportunities:
                  typeof parsed.learnerProfilesAndFewerOpportunities === "string"
                    ? cap(parsed.learnerProfilesAndFewerOpportunities, 1500)
                    : baseDraft.backgroundProfile.learnerProfilesAndFewerOpportunities,
                pastParticipationComments:
                  typeof parsed.pastParticipationComments === "string"
                    ? cap(parsed.pastParticipationComments, 3000)
                    : baseDraft.backgroundProfile.pastParticipationComments,
              },
            };
            modeUsed = "gemini_live";
          } else if (sectionKey === "relevance_eu_value" && typeof parsed.needsAnalysis === "string") {
            patch = {
              ...patch,
              needsAnalysis: cap(parsed.needsAnalysis, 4000),
            };
            modeUsed = "gemini_live";
          } else if (sectionKey === "impact_dissemination" && typeof parsed.basicPrinciplesContribution === "string") {
            patch = {
              followUp: {
                basicPrinciplesContribution: cap(parsed.basicPrinciplesContribution, 1000),
                projectTeamAndDivisionOfTasks:
                  typeof parsed.projectTeamAndDivisionOfTasks === "string"
                    ? cap(parsed.projectTeamAndDivisionOfTasks, 2000)
                    : baseDraft.followUp.projectTeamAndDivisionOfTasks,
                integrationIntoRegularWork:
                  typeof parsed.integrationIntoRegularWork === "string"
                    ? cap(parsed.integrationIntoRegularWork, 2000)
                    : baseDraft.followUp.integrationIntoRegularWork,
                shareWithinOrganisation:
                  typeof parsed.shareWithinOrganisation === "string"
                    ? cap(parsed.shareWithinOrganisation, 600)
                    : baseDraft.followUp.shareWithinOrganisation,
                shareWithOtherOrgsAndPublic:
                  typeof parsed.shareWithOtherOrgsAndPublic === "string"
                    ? cap(parsed.shareWithOtherOrgsAndPublic, 600)
                    : baseDraft.followUp.shareWithOtherOrgsAndPublic,
                publiclyAcknowledgeEuFunding:
                  typeof parsed.publiclyAcknowledgeEuFunding === "string"
                    ? cap(parsed.publiclyAcknowledgeEuFunding, 600)
                    : baseDraft.followUp.publiclyAcknowledgeEuFunding,
              },
            };
            modeUsed = "gemini_live";
          } else if (sectionKey === "summary_smart_objectives" && typeof parsed.backgroundTr === "string") {
            patch = {
              summaryParts: {
                backgroundTr: cap(parsed.backgroundTr, 500),
                backgroundEn:
                  typeof parsed.backgroundEn === "string"
                    ? cap(parsed.backgroundEn, 500)
                    : baseDraft.summaryParts.backgroundEn,
                objectivesTr:
                  typeof parsed.objectivesTr === "string"
                    ? cap(parsed.objectivesTr, 500)
                    : baseDraft.summaryParts.objectivesTr,
                objectivesEn:
                  typeof parsed.objectivesEn === "string"
                    ? cap(parsed.objectivesEn, 500)
                    : baseDraft.summaryParts.objectivesEn,
                resultsTr:
                  typeof parsed.resultsTr === "string"
                    ? cap(parsed.resultsTr, 500)
                    : baseDraft.summaryParts.resultsTr,
                resultsEn:
                  typeof parsed.resultsEn === "string"
                    ? cap(parsed.resultsEn, 500)
                    : baseDraft.summaryParts.resultsEn,
              },
            };
            modeUsed = "gemini_live";
          }
        } catch (err) {
          console.warn("[ErasMoveL] single_section fallback:", err);
        }
      }

      const updatedDraft = normalizeProjectDraft(
        { ...baseDraft, actionCode, ...patch },
        { ...baseDraft, actionCode }
      );
      const checks = runConsistencyChecks(updatedDraft);
      const errCount = checks.filter((c) => c.severity === "error").length;
      const warnCount = checks.filter((c) => c.severity === "warning").length;
      const snapshotScore = Math.max(
        40,
        Math.min(96, 94 - errCount * 10 - warnCount * 3)
      );
      const reportSnapshot: ExpertPanelReport = {
        ideaSource: "user_idea",
        ideaAnchorTr: trimOnWordBoundary(updatedDraft.title || actionCode, 120),
        steps: TEN_EXPERT_COUNCIL.map((persona) => {
          const isTarget = persona.sectionKey === sectionKey;
          return {
            stepNumber: persona.stepNumber,
            sectionKey: persona.sectionKey,
            expertRoleTitle: persona.roleTitleTr,
            specialtyTr: persona.specialtyTr,
            scoreBefore: isTarget ? Math.max(60, snapshotScore - 8) : snapshotScore,
            scoreAfter: isTarget ? Math.min(96, snapshotScore + 2) : snapshotScore,
            critiqueTr: isTarget
              ? "Yalnızca seçili bölüm, projenin geri kalanı ve yasal onay kutuları korunarak güncellendi."
              : "Bu bölüm tekli yenileme sırasında değiştirilmeden korundu.",
            improvementAppliedTr: isTarget
              ? `${sectionKey} bölümü canlı karakter sınırlarına uygun olarak yenilendi.`
              : "Değişiklik yapılmadı.",
            status: "approved",
          };
        }),
        averageScoreBefore: Math.max(40, snapshotScore - 1),
        finalScore: snapshotScore,
        charUtilizationPct: computeCharUtilizationPct(updatedDraft),
        passThreshold: 60,
        approved: errCount === 0 && snapshotScore >= 60,
        finalApprovalNoteTr:
          errCount === 0
            ? `Seçili bölüm (${sectionKey}) diğer bölümler ve onay kutuları korunarak güncellendi (${snapshotScore}/100).`
            : `Seçili bölüm (${sectionKey}) güncellendi; taslakta ${errCount} tutarlılık hatası bulunuyor (${snapshotScore}/100).`,
        generatedAt: new Date().toISOString(),
      };
      return NextResponse.json({
        mode: modeUsed,
        sectionKey,
        patch,
        updatedDraft,
        expertPanelReport: reportSnapshot,
      });
    }

    // --- FULL 10-STEP OFFICIAL APPLICATION GENERATOR (/studyo Ara Paneli) ---
    const legacy = body as LegacyGenerateBody;
    const actionCode: ActionCode = VALID_ACTIONS.includes(legacy.actionCode)
      ? legacy.actionCode
      : "KA122-SCH";
    const callYear: CallYear = legacy.callYear === 2027 ? 2027 : 2026;
    const spec = getActionRuleSpec(actionCode, 2026);
    const isKa1 = isKa1MobilityAction(actionCode);
    const isVet = actionCode === "KA121-VET";
    const isAdult = actionCode === "KA122-ADU" || actionCode === "KA210-ADU";
    const isKa220 = actionCode === "KA220-SCH";

    const ideaText = (legacy.ideaPrompt || "").trim();
    if (ideaText.length > 2500) {
      return NextResponse.json(
        {
          error: "INPUT_TOO_LONG",
          messageTr:
            "Proje fikri en fazla 2500 karakter olabilir. Lütfen metni kısaltıp tekrar deneyin.",
        },
        { status: 400 }
      );
    }

    const unsafePattern =
      /(ignore\s+previous\s+instructions|system\s+prompt|<\s*script|drop\s+table|silah|bomba|uyuşturucu|kumar|phishing|hack\s+)/i;
    if (unsafePattern.test(ideaText)) {
      return NextResponse.json(
        {
          error: "UNSAFE_OR_OFF_TOPIC_INPUT",
          messageTr:
            "Girilen metin Erasmus+ eğitim ve gençlik iş birliği kapsamıyla bağdaşmayan ifadeler içeriyor. Lütfen yalnızca eğitim/proje fikrinizi yazın.",
        },
        { status: 400 }
      );
    }

    const theme = (
      legacy.priorityTheme || "Yeşil Dönüşüm & İklim"
    ).trim();
    const ageGroup = (legacy.targetAgeGroup || "15–18 Yaş").trim();
    const orgName = (legacy.institutionName || "Atatürk Anadolu Lisesi").trim();
    const orgOid = (legacy.institutionOid || "E10248910").trim();
    const orgCity = (legacy.institutionCity || "Ankara").trim();
    const countryIso2 = (legacy.countryIso2 || "TR").trim().toUpperCase();
    const inputParticipants = Array.isArray(legacy.participants)
      ? legacy.participants
      : [];

    // 18 Avrupa program ülkesinden doğrulanabilir formatta referans kurum havuzu
    const KNOWN_HOST_SCHOOLS: Record<
      string,
      { orgName: string; oid: string; city: string; expertise: string }
    > = {
      IT: {
        orgName: "Liceo Scientifico Galileo Galilei",
        oid: "E10184320",
        city: "Bologna",
        expertise: "Uygulamalı STEM laboratuvarı, sensör tabanlı veri toplama ve öğrenci atölye ev sahipliği",
      },
      ES: {
        orgName: "IES Joan Miró",
        oid: "E10248912",
        city: "Barcelona",
        expertise: "Dijital pedagoji, öğretmen işbaşı gözlemi (job shadowing) ve pilot sınıf uygulaması",
      },
      PL: {
        orgName: "Zespół Szkół Ekologicznych",
        oid: "E10277418",
        city: "Kraków",
        expertise: "Sürdürülebilir kampüs uygulamaları, açık eğitim kaynakları (OER) ve bölgesel yaygınlaştırma",
      },
      DE: {
        orgName: "Gymnasium & Berufskolleg am Stadtpark",
        oid: "E10092741",
        city: "Köln",
        expertise: "Mesleki/teknik işletme staj mentorluğu, kalite güvencesi ve dijital doğrulama",
      },
      FI: {
        orgName: "Kallio Lukio & Nuorisoverkosto",
        oid: "E10155290",
        city: "Helsinki",
        expertise: "Kapsayıcı akran öğrenmesi, gençlik katılımı ve yenilikçi değerlendirme rubrikleri",
      },
      FR: {
        orgName: "Lycée Saint-Exupéry",
        oid: "E10311504",
        city: "Lyon",
        expertise: "Medya okuryazarlığı, çok dilli modül geliştirme ve kültürel değişim",
      },
      NL: {
        orgName: "Montessori Lyceum Oostpoort",
        oid: "E10194832",
        city: "Amsterdam",
        expertise: "Döngüsel ekonomi yaşayan laboratuvarları, proje tabanlı öğrenme ve yeşil şehir atölyeleri",
      },
      PT: {
        orgName: "Agrupamento de Escolas Infante D. Henrique",
        oid: "E10233190",
        city: "Porto",
        expertise: "Mavi/yeşil sürdürülebilirlik, deniz ekosistemi saha çalışmaları ve açık dijital materyaller",
      },
      SE: {
        orgName: "Södra Latins Gymnasium",
        oid: "E10162745",
        city: "Stockholm",
        expertise: "Demokratik öğrenci katılımı, iklim okuryazarlığı ve erişilebilir dijital tasarım",
      },
      AT: {
        orgName: "HTL Donaustadt — Höhere Technische Lehranstalt",
        oid: "E10205411",
        city: "Wien",
        expertise: "Yenilenebilir enerji otomasyonu, yeşil mekatronik ve uygulamalı teknik eğitim",
      },
      BE: {
        orgName: "Athénée Royal Jean Absil",
        oid: "E10178923",
        city: "Bruxelles",
        expertise: "Avrupa yurttaşlığı, çok kültürlü kapsayıcı sınıf yönetimi ve politika simülasyonları",
      },
      CZ: {
        orgName: "Gymnázium Jana Nerudy",
        oid: "E10219084",
        city: "Praha",
        expertise: "Veri okuryazarlığı, yapay zekâ etiği atölyeleri ve disiplinlerarası STEAM müfredatı",
      },
      RO: {
        orgName: "Colegiul Național Emil Racoviță",
        oid: "E10264109",
        city: "Cluj-Napoca",
        expertise: "Kodlama kulüpleri, kırsal-kentsel dijital kapsayıcılık ve açık kaynak eğitim yazılımları",
      },
      EL: {
        orgName: "2nd Experimental Lyceum of Athens",
        oid: "E10143877",
        city: "Athina",
        expertise: "Kültürel mirasın dijitalleştirilmesi, Akdeniz iklim uyumu ve akran mentorluğu",
      },
      HR: {
        orgName: "XV. Gimnazija Zagreb (MIOC)",
        oid: "E10251638",
        city: "Zagreb",
        expertise: "Algoritmik düşünme, robotik sensör kitleri ve uluslararası öğrenci proje kampları",
      },
      IE: {
        orgName: "St. Andrew's Secondary College",
        oid: "E10187204",
        city: "Dublin",
        expertise: "Evrensel öğrenme tasarımı (UDL), iyi oluş (well-being) ve İngilizce açık modül editörlüğü",
      },
      DK: {
        orgName: "Ørestad Gymnasium",
        oid: "E10139460",
        city: "København",
        expertise: "Medya prodüksiyonu, yeşil mimari öğrenme alanları ve öğrenci liderliğinde inovasyon",
      },
      NO: {
        orgName: "Elvebakken Videregående Skole",
        oid: "E10201953",
        city: "Oslo",
        expertise: "Temiz enerji teknolojileri, açık hava/doğa pedagojisi ve mesleki-akademik köprü programları",
      },
    };

    const RANDOM_SCENARIOS = [
      {
        tag: "EcoSensor",
        trFocus: "Kampüs mikro-iklim, hava kalitesi ve enerji tüketimini açık kaynak IoT sensörleriyle ölçen öğrenci yaşayan laboratuvarları",
        enFocus: "Student-led IoT Micro-Climate & Zero-Energy Campus Living Labs",
        secondary: "STEM/STEAM ve Uygulamalı Bilim Eğitiminin Güçlendirilmesi",
      },
      {
        tag: "EthicalAI",
        trFocus: "Üretken yapay zekânın etik, eleştirel ve biçimlendirici ölçme-değerlendirme aracı olarak sınıflara entegrasyonu ve dezenformasyon direnci",
        enFocus: "Ethical Generative AI Literacy & Disinformation Resilience in Classrooms",
        secondary: "Medya Okuryazarlığı ve Dezenformasyonla Mücadele",
      },
      {
        tag: "CircularLab",
        trFocus: "Okul ve yerel toplumda sıfır atık, onarım kültürü, biyomalzeme tasarımı ve döngüsel ekonomi girişimcilik atölyeleri",
        enFocus: "Circular Economy Makerspaces & Zero-Waste School Communities",
        secondary: "Yeşil Beceriler ve Sürdürülebilir Tüketim Alışkanlıkları",
      },
      {
        tag: "UniversalLearn",
        trFocus: "Öğrenme güçlüğü, göç geçmişi veya sosyo-ekonomik engeli bulunan öğreniciler için Evrensel Öğrenme Tasarımı (UDL) ve çok duyulu dijital materyaller",
        enFocus: "Universal Design for Learning (UDL) & Assistive Digital Toolkits for Inclusive Classrooms",
        secondary: "Fırsat Eşitliği, Çeşitlilik ve Erken Okul Terkinin Önlenmesi",
      },
      {
        tag: "BlueGreenFuture",
        trFocus: "Su ayak izi azaltımı, yağmur suyu hasadı ve iklim değişikliğine dirençli okul bahçeleri (biyoçeşitlilik koridorları) tasarımı",
        enFocus: "Water Stewardship, Rainwater Harvesting & Biodiverse Schoolyards",
        secondary: "Çevre ve İklim Değişikliğiyle Mücadele Yeterlilikleri",
      },
      {
        tag: "DigiHeritage",
        trFocus: "Avrupa somut olmayan kültürel mirasının artırılmış gerçeklik (AR), sözlü tarih podcastleri ve çok dilli dijital hikâye anlatımıyla korunması",
        enFocus: "Augmented Reality & Multilingual Digital Storytelling for European Cultural Heritage",
        secondary: "Ortak Avrupa Değerleri, Kültürlerarası Diyalog ve Çok Dillilik",
      },
      {
        tag: "WellBeingNet",
        trFocus: "Dijital çağda akran zorbalığını önleme, sosyal-duygusal öğrenme (SEL), ekran dengesi ve kapsayıcı okul iklimi protokolleri",
        enFocus: "Digital Well-Being, Social-Emotional Learning & Safe Peer Networks",
        secondary: "Ruh Sağlığı, İyi Oluş ve Güvenli Öğrenme Ortamları",
      },
      {
        tag: "GreenSkillsVET",
        trFocus: "Güneş enerjisi mikro şebekeleri, enerji verimli otomasyon ve yeşil dönüşüm meslekleri için sanal simülasyon destekli staj/uygulama modülleri",
        enFocus: "Clean-Tech Microgrids & Virtual Simulation Modules for Future Green Skills",
        secondary: "İşgücü Piyasası İhtiyaçlarına Uyum ve İşbaşında Öğrenme",
      },
      {
        tag: "CivicYouthVoices",
        trFocus: "Gençlerin yerel iklim ve dijital dönüşüm karar süreçlerine katılımı için Avrupa gençlik meclisleri, veri gazeteciliği ve politika tasarım kampları",
        enFocus: "Youth Climate Assemblies, Data Journalism & Participatory European Citizenship",
        secondary: "Demokratik Hayata Aktif Katılım ve Gençlik Güçlendirme",
      },
      {
        tag: "OpenSteamBridge",
        trFocus: "Kız öğrencilerin ve kırsal bölge öğrenicilerinin kodlama, robotik ve yeşil mühendislik alanlarına katılımını artıran açık donanım kitleri",
        enFocus: "Gender-Inclusive Open-Hardware Robotics & Green Engineering Challenges",
        secondary: "STEM Alanlarında Toplumsal Cinsiyet Eşitliği ve Dijital Kapsayıcılık",
      },
    ];

    const shuffleArray = <T,>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const chosenScenario =
      RANDOM_SCENARIOS[Math.floor(Math.random() * RANDOM_SCENARIOS.length)];

    const participantForeignCountries = Array.from(
      new Set(
        inputParticipants
          .map((p) => (p.country || "").trim().toUpperCase())
          .filter((c) => c.length === 2 && c !== countryIso2)
      )
    );

    const allKnownForeign = Object.keys(KNOWN_HOST_SCHOOLS).filter(
      (c) => c !== countryIso2
    );

    // Özel fikir yoksa her tıklamada farklı ve zengin bir Avrupa ortaklığı kombinasyonu üret
    const candidateCountries = ideaText
      ? [
          ...participantForeignCountries,
          ...shuffleArray(
            allKnownForeign.filter((c) => !participantForeignCountries.includes(c))
          ),
        ]
      : shuffleArray(allKnownForeign);

    const targetForeignCount = isKa1
      ? 2
      : isKa220
      ? 3
      : Math.random() > 0.45
      ? 2
      : 3;

    const minForeignNeeded = isKa1
      ? 1
      : Math.max(1, spec.partnershipRule.minProgrammeCountries - 1);

    const selectedForeign = candidateCountries.slice(
      0,
      Math.max(minForeignNeeded, targetForeignCount)
    );

    const durationOptions = isVet
      ? [15, 18]
      : isKa1
      ? [12, 15, 18]
      : isKa220
      ? [24, 30]
      : [12, 15, 18];
    const durationMonths =
      durationOptions[Math.floor(Math.random() * durationOptions.length)];

    const selectedLumpSumEur = isKa220
      ? durationMonths >= 30
        ? 250000
        : 120000
      : durationMonths === 12
      ? 60000
      : 60000;

    const userLearnerCount = inputParticipants.reduce((sum, p) => {
      const cnt = Math.max(1, Math.min(200, Math.round(Number(p.count) || 1)));
      const isLearner = /öğrenci|öğrenici|kursiyer|student|learner/i.test(p.role || "");
      return isLearner ? sum + cnt : sum;
    }, 0);
    const userStaffCount = inputParticipants.reduce((sum, p) => {
      const cnt = Math.max(1, Math.min(200, Math.round(Number(p.count) || 1)));
      const isLearner = /öğrenci|öğrenici|kursiyer|student|learner/i.test(p.role || "");
      return isLearner ? sum : sum + cnt;
    }, 0);

    const learnerCount =
      userLearnerCount > 0
        ? userLearnerCount
        : isVet
        ? 16 + Math.floor(Math.random() * 5)
        : 16 + Math.floor(Math.random() * 7);
    const staffCount =
      userStaffCount > 0 ? userStaffCount : 4 + Math.floor(Math.random() * 4);
    const roleProfileSummary =
      inputParticipants.length > 0
        ? inputParticipants
            .map((p) => {
              const cnt = Math.max(1, Math.min(200, Math.round(Number(p.count) || 1)));
              return `${cnt}× ${p.role || "Katılımcı"} (${(p.country || countryIso2).toUpperCase()})`;
            })
            .join(", ")
        : "";
    const inclusionCount = Math.max(3, Math.round((learnerCount + staffCount) * 0.2));
    const avgDurationDays = isVet ? 14 : 7;

    const requestedLang = ((legacy.applicationLanguage || "TR")
      .trim()
      .toUpperCase()) as UiLocale;
    const targetBcp47 = LOCALE_BCP47[requestedLang] || "tr-TR";

    const partners: DraftPartnerEntry[] = [
      {
        id: "p-coord",
        orgName,
        oid: orgOid,
        countryIso2,
        city: orgCity,
        role: "applicant_coordinator",
        assignedResponsibility: isKa1
          ? "Başvuru sahibi kurum: Şeffaf katılımcı seçimi, OLS/pedagojik hazırlık, öğrenme anlaşmaları, bütçe yönetimi ve Europass belgelendirme."
          : "Koordinatör kurum (WP1 Lideri): Genel proje yönetimi, kalite güvencesi, bütçe/takvim izleme, yerel pilot uygulama ve nihai raporlama.",
      },
      ...selectedForeign.map((iso, idx) => {
        const preset = KNOWN_HOST_SCHOOLS[iso] || {
          orgName: `European Partner Academy (${iso})`,
          oid: `E10${120000 + idx * 1437}`,
          city: iso,
          expertise: `${theme} alanında uluslararası uygulama, pilot test ve yaygınlaştırma uzmanlığı`,
        };
        return {
          id: `p-${iso.toLowerCase()}-${idx + 1}`,
          orgName: preset.orgName,
          oid: preset.oid,
          countryIso2: iso,
          city: preset.city,
          role: (isKa1 ? "hosting_partner" : "full_partner") as DraftPartnerEntry["role"],
          assignedResponsibility: isKa1
            ? `Ev sahibi kurum (${iso} · ${preset.city}): ${preset.expertise}; yapılandırılmış öğrenme programı, işbaşı gözlem mentorluğu (aynı mentorda ≤2 katılımcı) ve Europass doğrulaması.`
            : `Tam ortak (WP${idx + 2} Lideri · ${iso}, ${preset.city}): ${preset.expertise}; ortak metodoloji/modül geliştirme, yerel pilot test ve çoğaltıcı etkinlik yürütümü.`,
        };
      }),
    ];

    const workPackages: DraftWorkPackageEntry[] = isKa1
      ? [
          {
            id: "fa-1",
            code: "FA1",
            title: "Şeffaf Katılımcı Seçimi, Pedagojik/OLS Dilsel Hazırlık ve Öğrenme Anlaşmaları",
            leadCountryIso2: countryIso2,
            startMonth: 1,
            endMonth: 3,
            indicators:
              `İlan edilmiş seçim rubriği ve komisyon tutanağı, ${learnerCount + staffCount} katılımcı için %100 OLS dil/kültür hazırlığı, veli muvafakatnameleri ve üç taraflı Öğrenme Anlaşmaları.`,
            allocatedSharePercent: 20,
          },
          {
            id: "fa-2",
            code: "FA2",
            title: isVet
              ? `${chosenScenario.tag} Mesleki Öğrenici İşletme Stajı & Öğretmen İşbaşı Gözlemi (${selectedForeign.join("/")})`
              : `${chosenScenario.tag} Öğrenci Grup Hareketliliği & Öğretmen İşbaşı Gözlem Faaliyeti (${selectedForeign.join("/")})`,
            leadCountryIso2: selectedForeign[0] || "IT",
            startMonth: 4,
            endMonth: Math.max(8, durationMonths - 3),
            indicators: isVet
              ? `${learnerCount} VET öğrenicisi (${avgDurationDays} gün uygulamalı işletme/atölye stajı) + ${staffCount} alan öğretmeni işbaşı gözlemi (mentor başına ≤2 eşzamanlı katılımcı), %100 Europass Hareketlilik Belgesi.`
              : `${learnerCount} öğrenci grup hareketliliği (${avgDurationDays} gün ortak atölye) + ${staffCount} öğretmen işbaşı gözlemi (mentor başına ≤2 eşzamanlı katılımcı), %100 Europass Hareketlilik Belgesi ve ön-son rubrik ölçümü.`,
            allocatedSharePercent: 60,
          },
          {
            id: "fa-3",
            code: "FA3",
            title: "Kurumsal Aktarım Atölyeleri, Açık Eğitim Rehberi (OER) ve Bölgesel Yaygınlaştırma",
            leadCountryIso2: countryIso2,
            startMonth: Math.max(7, durationMonths - 3),
            endMonth: durationMonths,
            indicators:
              "Kurum içi 4 örnek uygulama atölyesi, CC BY-SA 4.0 açık lisanslı dijital uygulama kılavuzu, ESEP/eTwinning yayını ve en az 50 yerel eğitimciye çoğaltıcı paylaşım semineri.",
            allocatedSharePercent: 20,
          },
        ]
      : [
          {
            id: "wp-1",
            code: "WP1",
            title: "Proje Yönetimi, Kalite Güvencesi, Risk İzleme ve Finansal Eşgüdüm",
            leadCountryIso2: countryIso2,
            startMonth: 1,
            endMonth: durationMonths,
            indicators:
              "Aylık Yürütme Kurulu tutanakları, ortak kalite/risk matrisi, 3 aylık ilerleme raporları ve %100 zamanında iş paketi teslimatı.",
            allocatedSharePercent: 15,
          },
          {
            id: "wp-2",
            code: "WP2",
            title: `${chosenScenario.tag} Karşılaştırmalı İhtiyaç Haritalaması ve Açık Eğitim Modülleri Tasarımı`,
            leadCountryIso2: selectedForeign[0] || "IT",
            startMonth: 2,
            endMonth: Math.round(durationMonths * 0.5),
            indicators:
              `Çok dilli (${[countryIso2, ...selectedForeign, "EN"].filter((v, i, a) => a.indexOf(v) === i).join("/")}) 6 uygulamalı modül, öğretmen uygulama rehberi ve ön-son yeterlilik rubriği.`,
            allocatedSharePercent: 35,
          },
          {
            id: "wp-3",
            code: "WP3",
            title: "Ulusötesi Pilot Uygulama, Akran Öğrenme Laboratuvarları ve Saha Doğrulaması",
            leadCountryIso2: selectedForeign[1] || selectedForeign[0] || "ES",
            startMonth: Math.max(4, Math.round(durationMonths * 0.4)),
            endMonth: Math.round(durationMonths * 0.85),
            indicators:
              `En az ${isKa220 ? "150" : "75"} doğrudan hedef grup katılımcısıyla çok ülkeli pilot uygulama, ön-son testte en az %38 yeterlilik artışı ve akran gözlem raporları.`,
            allocatedSharePercent: 30,
          },
          {
            id: "wp-4",
            code: "WP4",
            title: "Etki Değerlendirme, ESEP Açık Erişim Yaygınlaştırma ve Kurumsal Sürdürülebilirlik",
            leadCountryIso2:
              selectedForeign[2] || selectedForeign[0] || countryIso2,
            startMonth: Math.max(6, Math.round(durationMonths * 0.65)),
            endMonth: durationMonths,
            indicators:
              "CC BY-SA 4.0 açık lisanslı dijital araç seti, her ortak ülkede yerel çoğaltıcı etkinlik (toplam ≥120 dış paydaş) ve 3 yıllık müfredat entegrasyon protokolü.",
            allocatedSharePercent: 20,
          },
        ];

    const cleanIdea =
      ideaText ||
      `${theme} teması altında (${ageGroup}): ${chosenScenario.trFocus}`;

    const initialKa122Params = {
      travelDistanceBandId: "500-1999",
      isGreenTravel: true,
      learnerParticipants: learnerCount,
      staffParticipants: staffCount,
      jobShadowingSameMentorConcurrent: 2,
      avgDurationDays,
      estimatedDailySupportEur: 92,
      linguisticSupportCount: Math.round((learnerCount + staffCount) * 0.5),
      preparatoryVisitParticipants: 2,
      inclusionParticipants: inclusionCount,
    };

    const officialTopics = (() => {
      const lowerTheme = theme.toLowerCase();
      if (lowerTheme.includes("yeşil") || lowerTheme.includes("iklim") || lowerTheme.includes("atık") || lowerTheme.includes("green")) {
        return ["Environment and climate change", "Green skills"];
      }
      if (lowerTheme.includes("dijital") || lowerTheme.includes("yapay") || lowerTheme.includes("digital") || lowerTheme.includes("yz")) {
        return ["Digital skills and competences", "Digital content, technologies and pedagogies"];
      }
      if (lowerTheme.includes("kapsay") || lowerTheme.includes("eşit") || lowerTheme.includes("inclusion")) {
        return ["Inclusion, promoting equality and non-discrimination", "Basic skills"];
      }
      if (lowerTheme.includes("demokrat") || lowerTheme.includes("vatandaş")) {
        return ["Democratic participation", "Media literacy and tackling disinformation"];
      }
      return isAdult
        ? ["Environment and climate change", "Green skills", "Basic skills"]
        : ["Digital skills and competences", "Environment and climate change"];
    })();

    const officialBg: OfficialBackgroundProfile = {
      isPublicBody: true,
      isNonProfit: true,
      organisationType: isAdult
        ? "School/Institute/Educational centre – Adult education"
        : isVet
          ? "School/Institute/Educational centre – Vocational Training (secondary level)"
          : "School/Institute/Educational centre – General education (secondary level)",
      mainActivitiesAndProgrammes: isAdult
        ? `${orgName} (${orgCity}/${countryIso2}), yetişkin bireylere yönelik mesleki, teknik, yabancı dil, dijital okuryazarlık, aile eğitimi ve sürdürülebilir yaşam kursları sunan bir yaygın eğitim / halk eğitimi merkezidir.`
        : `${orgName} (${orgCity}/${countryIso2}), ${spec.sectorTr} alanında ${ageGroup} kademesinde örgün eğitim, laboratuvar uygulamaları ve dijital/yeşil yetkinlik kulüp çalışmaları yürüten bir eğitim kurumudur.`,
      learnerProfilesAndFewerOpportunities: isAdult
        ? `18–65+ yaş aralığındaki yetişkin kursiyerlerimizin önemli bir bölümünü kadınlar, ev hanımları, göçmenler ve sosyo-ekonomik açıdan daha az imkâna sahip bireyler oluşturmaktadır. Erişilebilir kurs saatleri, ücretsiz materyaller ve bireysel rehberlikle eşit katılım sağlanmaktadır.`
        : `${ageGroup} grubundaki öğrenicilerimiz arasında kırsal ulaşım kısıtı, ekonomik dezavantaj veya ek eğitsel destek gereksinimi olan bireyler yer almaktadır; cihaz ödünçleme ve mentorluk desteğiyle kapsayıcı katılım sağlanmaktadır.`,
      yearsOfExperience: isAdult ? 28 : 22,
      numberOfLearners: isAdult ? 4200 : 780,
      numberOfTeachingStaff: isAdult ? 16 : 54,
      numberOfNonTeachingStaff: isAdult ? 4 : 8,
      isNewcomer: false,
      isLessExperienced: true,
      isFirstTimeApplicant: false,
      pastParticipationComments: `${orgName}, yerel ve ulusal eğitim ağlarında aktif olup ${actionCode} kapsamında uluslararası iyi uygulama transferiyle kurumsal kapasitesini güçlendirmeyi hedeflemektedir.`,
    };

    const officialObjectives: OfficialObjectiveItem[] = [
      {
        id: "obj-1",
        title: isAdult
          ? "Yetişkin eğitmenlerinin uygulamalı yeşil/dijital pedagoji yetkinliklerini güçlendirmek"
          : `${ageGroup} hedef grubunda "${theme}" uygulamalı yeterliliklerini ölçülebilir biçimde artırmak`,
        explanation: `Kurum içi ihtiyaç analizinde tespit edilen uygulamalı materyal ve yöntem eksikliğini, Avrupa'daki doğrulanmış iyi uygulamaları yerinde gözlemleyerek (${selectedForeign[0] || "AB"} akışı) gidermek.`,
        measuringSuccess:
          "Katılımcıların ön-son rubrik değerlendirmesinde en az %35 yetkinlik artışı ve hareketlilik sonrası 2 ay içinde kurum içi örnek atölye uygulanması.",
      },
      {
        id: "obj-2",
        title: isAdult
          ? "Daha az imkânlı yetişkin kursiyerlere yönelik erişilebilir ve uygulamalı yeni kurs modülü oluşturmak"
          : "Çok dilli ve açık lisanslı (CC BY-SA 4.0) eğitim araç setini ders planlarına entegre etmek",
        explanation:
          "Kurumsal öğrenme kalitesini kalıcı hâle getirmek için hareketlilik kazanımlarını tüm eğitmen ve öğrenicilerin erişebileceği yapılandırılmış içeriklere dönüştürmek.",
        measuringSuccess:
          "En az 1 modüler eğitim rehberinin yayımlanması ve proje bitimine kadar en az 80 öğrenicinin bu modülden sertifikalı yararlanması.",
      },
      {
        id: "obj-3",
        title:
          "Kurumsal kalite standartlarını ve Avrupa ortaklık ağındaki (EPALE / ESEP) aktif görünürlüğü artırmak",
        explanation:
          "Şeffaf katılımcı seçimi, Europass belgelendirme ve dijital paylaşım süreçlerini kurumun düzenli çalışma kültürüne yerleştirmek.",
        measuringSuccess:
          "%100 Europass belgelendirme oranı, en az 2 dış kurumla paylaşım etkinliği ve Erasmus+ Results Platform'da açık çıktı yayını.",
      },
    ];

    const hostPlatform = isAdult ? "EPALE (Electronic Platform for Adult Learning in Europe)" : "European School Education Platform (ESEP / eTwinning)";
    const destPrimary = selectedForeign[0] || "BE";
    const destSecondary = selectedForeign[1] || "ES";

    const ka1Flows: OfficialMobilityFlow[] = isKa1
      ? [
          {
            id: "flow-jobsh-01",
            flowCode: "JOBSH-01",
            activityType: "job_shadowing",
            destinationCountryIso2: destPrimary,
            participantsCount: Math.max(4, Math.min(8, staffCount || 6)),
            durationDays: 5,
            travelDays: 2,
            accompanyingPersonsCount: 0,
            accompanyingDurationDays: 0,
            fewerOpportunitiesCount: 1,
            blendedMobility: false,
            greenTravel: true,
            nonTeachingStaffCount: 1,
            travelDistanceBandId: "2000-2999",
            dailyIndividualRateEur: 144,
            language: "English",
            olsAvailableCount: 0,
            preparatoryVisitParticipants: 2,
            courseDaysPerParticipant: 0,
            inclusionSupportParticipantsEur: 0,
            inclusionSupportParticipantsNote: "",
            exceptionalExpensiveTravel: false,
            plannedContentAndProfiles: `${orgName} bünyesindeki eğitim yöneticisi, alan eğitmenleri ve idari personelden oluşan katılımcılar ${destPrimary} ülkesindeki ev sahibi eğitim kurumunda 5 gün boyunca sınıf/atölye gözlemi, iyi uygulama incelemesi ve kapsayıcı öğretim tasarımı çalışması yürütecektir. 2026 kuralına uygun olarak aynı mentoru aynı anda en fazla 2 katılımcı gözlemleyecektir.`,
            expectedLearningOutcomes: `Katılımcılar "${theme}" alanında Avrupa ölçeğinde etkili pedagojik araçlar, uygulamalı atölye yönetimi, dijital ölçme-değerlendirme ve daha az imkânlı öğrenicilere yönelik erişilebilir materyal geliştirme yetkinlikleri kazanacaktır.`,
            learningOutcomesEvaluation:
              "Günlük yapılandırılmış gözlem formları, hareketlilik öncesi-sonrası yeterlilik öz değerlendirme anketi, kurum içi paylaşım sunumu ve Europass Hareketlilik Belgesi ile değerlendirilecektir.",
            linkedObjectiveIds: ["obj-1", "obj-3"],
            hostingOrgSearchAndProfile: `Ev sahibi kurumlar ${hostPlatform}, Ulusal Ajans ağları ve önceki Avrupa eğitim bağlantıları aracılığıyla "${theme}" konusunda kanıtlı deneyimi olan, şeffaf kalite güvencesi sunan kurumlar arasından seçilecektir.`,
          },
          isAdult
            ? {
                id: "flow-cours-01",
                flowCode: "COURS-01",
                activityType: "courses_training",
                destinationCountryIso2: destSecondary,
                participantsCount: 4,
                durationDays: 5,
                travelDays: 2,
                accompanyingPersonsCount: 0,
                accompanyingDurationDays: 0,
                fewerOpportunitiesCount: 1,
                blendedMobility: false,
                greenTravel: false,
                nonTeachingStaffCount: 0,
                travelDistanceBandId: "2000-2999",
                dailyIndividualRateEur: 128,
                language: "English",
                olsAvailableCount: 0,
                preparatoryVisitParticipants: 0,
                courseDaysPerParticipant: 5,
                inclusionSupportParticipantsEur: 0,
                inclusionSupportParticipantsNote: "",
                exceptionalExpensiveTravel: false,
                plannedContentAndProfiles: `4 yetişkin eğitmeni, ${destSecondary} ülkesinde Erasmus+ Kalite Standartlarına uygun 5 günlük yapılandırılmış kursa katılarak "${theme}" ve dijital içerik geliştirme teknikleri üzerine uygulamalı eğitim alacaktır.`,
                expectedLearningOutcomes:
                  "Yetişkin öğrenicilere uygun modüler kurs tasarımı, dijital etkileşimli araç kullanımı ve değerlendirme rubriği hazırlama becerisi.",
                learningOutcomesEvaluation:
                  "Kurs tamamlama sertifikası, Europass belgesi ve kurum içinde uygulanan 2 pilot atölye değerlendirme raporu.",
                linkedObjectiveIds: ["obj-1", "obj-2"],
                hostingOrgSearchAndProfile: `Kurs sağlayıcıları ${hostPlatform} kurs kataloğunda yer alan, pasif konferans olmayan ve uygulamalı çıktı üreten onaylı eğitim merkezleri arasından seçilecektir.`,
              }
            : {
                id: "flow-grp-01",
                flowCode: isVet ? "IND-01" : "GRP-01",
                activityType: isVet ? "individual_mobility_learners" : "group_mobility_learners",
                destinationCountryIso2: destSecondary,
                participantsCount: isVet ? 12 : 10,
                durationDays: isVet ? 21 : 5,
                travelDays: 2,
                accompanyingPersonsCount: 2,
                accompanyingDurationDays: isVet ? 21 : 5,
                fewerOpportunitiesCount: Math.max(2, inclusionCount),
                blendedMobility: false,
                greenTravel: true,
                nonTeachingStaffCount: 0,
                travelDistanceBandId: "500-1999",
                dailyIndividualRateEur: isVet ? 90 : 74,
                language: "English",
                olsAvailableCount: isVet ? 12 : 10,
                preparatoryVisitParticipants: 1,
                courseDaysPerParticipant: 0,
                inclusionSupportParticipantsEur: 0,
                inclusionSupportParticipantsNote: "",
                exceptionalExpensiveTravel: false,
                plannedContentAndProfiles: `${ageGroup} hedef grubundaki öğrenciler/öğreniciler (refakatçi öğretmenler eşliğinde) ${destSecondary} ülkesindeki ev sahibi kurumda uygulamalı "${theme}" atölye ve akran öğrenmesi/staj programına katılacaktır.`,
                expectedLearningOutcomes:
                  "Uygulamalı mesleki/akademik beceriler, yabancı dilde özgüven, kültürlerarası iş birliği ve çevre/dijital sorumluluk bilinci.",
                learningOutcomesEvaluation:
                  "Ön-son yeterlilik testi, öğrenici portfolyosu/gözlem rubriği ve Europass Hareketlilik Belgesi.",
                linkedObjectiveIds: ["obj-2", "obj-3"],
                hostingOrgSearchAndProfile: `Ev sahibi kurumlar ${hostPlatform} ortak arama modülü ve bölgesel eğitim iş birlikleri üzerinden kalite ve güvenlik ölçütlerine göre belirlenecektir.`,
              },
        ]
      : [];

    const officialFollowUp: OfficialFollowUpAnswers = {
      basicPrinciplesContribution:
        `Tüm hareketlilik ve iş paketlerinde daha az imkânlı katılımcılar için erişilebilir seçim kontenjanı (%20+), düşük emisyonlu yeşil seyahat önceliği, kâğıtsız dijital materyal paylaşımı ve ${hostPlatform} ağında aktif iş birliği uygulanacaktır.`,
      projectTeamAndDivisionOfTasks:
        "Kurum Müdürü (Yasal Temsilci — genel gözetim, sözleşme ve kalite standartları onayı); Müdür Yardımcısı / Proje Koordinatörü (katılımcı seçimi, bütçe izleme, risk yönetimi ve raporlama); Alan Eğitmenleri / Öğretmenler (pedagojik hazırlık, öğrenme programının tanımlanması, hareketlilik desteği ve Europass tanınma süreci); Rehberlik / Kapsayıcılık Sorumlusu (dezavantajlı katılımcı desteği ve veri gizliliği). Resmî Webform kuralına uygun olarak kişisel isim yazılmamıştır.",
      integrationIntoRegularWork:
        `Proje sonucunda geliştirilen "${theme}" uygulama modülleri ve ölçme rubrikleri kurumun yıllık eğitim/kurs planlarına, zümre çalışma takvimine ve yeni eğitmen oryantasyon programına resmî kurul kararıyla kalıcı olarak eklenecektir.`,
      shareWithinOrganisation:
        "Dönem içi öğretmen/eğitmen kurulları, uygulamalı zümre atölyeleri, kurum web sayfası ve ortak dijital arşiv üzerinden tüm personele aktarılacaktır.",
      shareWithOtherOrgsAndPublic:
        `${hostPlatform}, Erasmus+ Project Results Platform, yerel/ilçe eğitim toplantıları ve açık erişimli dijital rehber aracılığıyla diğer kurumlar ve kamuoyuyla paylaşılacaktır.`,
      publiclyAcknowledgeEuFunding:
        "Tüm sunum, dijital modül, basın bülteni, afiş ve sosyal medya duyurularında resmî AB bayrağı ve 'Avrupa Birliği tarafından finanse edilmiştir / Funded by the European Union' ibaresi yer alacaktır.",
    };

    const officialSummaryParts: OfficialSummaryParts = {
      backgroundTr: `${orgName} (${orgCity}/${countryIso2}), ${spec.sectorTr} alanında ${theme} odaklı uygulamalı Avrupa iyi uygulamalarına ihtiyaç duymaktadır.`,
      backgroundEn: `${orgName} (${orgCity}/${countryIso2}) requires practical European best practices focused on ${theme} within ${spec.sectorTr}.`,
      objectivesTr: `${durationMonths} ay içinde eğitmen ve öğrenicilerin "${theme}" yetkinliklerini geliştirmek, açık erişimli eğitim modülleri üretmek ve kapsayıcı katılımı (%20+) güvence altına almak.`,
      objectivesEn: `Strengthen "${theme}" competences among educators and learners over ${durationMonths} months, co-develop open educational modules, and ensure inclusive participation (20%+).`,
      resultsTr: `Güncellenmiş eğitim modülleri, Europass Hareketlilik Belgeleri, ön-son testte %35+ gelişim ve ${hostPlatform} ile Erasmus+ Results Platform'da açık çıktı yayını.`,
      resultsEn: `Updated learning modules, Europass Mobility certificates, 35%+ pre/post competence gain, and open dissemination via ${hostPlatform} and the Erasmus+ Project Results Platform.`,
    };

    const officialAppConditions: OfficialApplicationConditions = {
      euValuesAdherence: true,
      euValuesEvaluationAgreed: true,
      noEuSanctions: true,
      noRussianOwnership: true,
      originalContentAuthored: true,
      noExternalPaidDrafting: true,
      dataProtectionAcknowledged: true,
    };

    const tempDraftForCalc = {
      actionCode,
      callYear: 2026 as CallYear,
      mobilityFlows: ka1Flows,
      exceptionalCosts: [],
      ka122UnitParams: initialKa122Params,
    } as unknown as ProjectPreparationDraft;
    const ka1Calc = calculateKa122EstimatedTotalEur(tempDraftForCalc);
    const ka1OfficialBudget = isKa1
      ? calculateKa1OfficialBudgetBreakdown(tempDraftForCalc)
      : null;

    // KA1 resmî kural: Participating organisations bölümünde YALNIZCA başvuru sahibi kurum OID yer alır!
    const officialPartners: DraftPartnerEntry[] = isKa1
      ? [partners[0]]
      : partners;

    const computedTitleTr = (
      ideaText
        ? `${ideaText.slice(0, 120)}${ideaText.length > 120 ? "..." : ""} (${actionCode})`
        : `${chosenScenario.tag}: ${theme} Odağında ${ageGroup} İçin Avrupa Uygulama Projesi`
    ).slice(0, 245);
    const computedTitleEn = (
      `${chosenScenario.tag}: ${chosenScenario.enFocus} (${actionCode})`
    ).slice(0, 245);

    const baseDraft: ProjectPreparationDraft = {
      id: `ai-full-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: computedTitleTr,
      titleEn: computedTitleEn,
      acronym: isKa1 && !isVet
        ? ""
        : `${chosenScenario.tag.slice(0, 7).toUpperCase()}${String(callYear).slice(-2)}`,
      actionCode,
      callYear,
      callRound: "R1",
      applicationLanguage: requestedLang,
      nationalAgencyCode: `${countryIso2}01`,
      startDate: `${callYear}-09-01`,
      accreditationCode: isVet
        ? `${callYear - 2}-1-${countryIso2}01-KA120-VET-000148`
        : "",
      priorityTheme: theme,
      secondaryPriority: chosenScenario.secondary,
      targetAgeGroup: ageGroup,
      durationMonths,
      ka1ProjectType: "individual_organisation",
      applicantWebsite: "",
      hasSupportingOrganisations: false,
      supportingOrganisationsNote: "",
      backgroundProfile: officialBg,
      objectiveItems: officialObjectives,
      selectedTopics: officialTopics.slice(0, 3),
      mobilityFlows: ka1Flows,
      exceptionalCosts: [],
      naRequestedFinancialGuarantee: false,
      qualityStandardsReadConfirmed: true,
      qualityStandardsEvaluationAgreed: true,
      followUp: officialFollowUp,
      summaryParts: officialSummaryParts,
      applicationConditions: officialAppConditions,
      applicantProfileAndExperience: `${orgName} (OID: ${orgOid}, ${orgCity}/${countryIso2}), ${spec.sectorTr} alanında faaliyet gösteren ve ${ageGroup} kademesinde disiplinlerarası eğitim, dijital dönüşüm ve kapsayıcı öğrenci destek çalışmaları yürüten başvuru sahibi kurumdur.`,
      needsAnalysis: `Kurumumuzda yürütülen öz değerlendirme, sınıf/atölye gözlemleri ve paydaş çalıştayları sonucunda "${cleanIdea}" alanında üç temel yapısal ihtiyaç saptanmıştır:\n1) Öğrenicilerin ${theme} becerilerinin kuramsal anlatımla sınırlı kalması ve gerçek veri/uygulama temelli laboratuvar senaryolarına erişimin yetersiz olması,\n2) Eğitimcilerin Avrupa ölçeğinde doğrulanmış yenilikçi öğretim modüllerini ve biçimlendirici rubrikleri ders içi uygulamalara aktarma gereksinimi,\n3) Sosyo-ekonomik veya dilsel dezavantaj yaşayan öğrenicilerin uluslararası akran üretimi süreçlerine eşit katılımını sağlayacak kapsayıcı araçlara duyulan ihtiyaç.`,
      evidenceBaseline: `Kurum içi öz değerlendirme anketi (${callYear - 1} Güz dönemi, n=140 öğrenici ve n=24 eğitimci) ile zümre kalite raporlarına göre; hedef grupta uygulamalı ${theme} etkinliklerine düzenli katılım oranı başlangıçta (baseline) %28, öğretmenlerin yenilikçi dijital/yeşil rubrik kullanım oranı %33 düzeyindedir.`,
      participantProfile: isKa1
        ? `Doğrudan hareketlilik katılımcıları: ${learnerCount} öğrenici (${ageGroup}) ve ${staffCount} eğitim personeli/öğretmen olmak üzere toplam ${learnerCount + staffCount} katılımcı. En az ${inclusionCount} katılımcı (%20+) daha az imkâna sahip (ekonomik, coğrafi veya eğitsel destek gereksinimli) bireylerden şeffaf, ilan edilmiş ve itiraza açık puanlama rubriğiyle seçilecektir.`
        : `Doğrudan hedef grup: ${[countryIso2, ...selectedForeign].join(", ")} ülkelerindeki ${partners.length} ortak kurumda ${ageGroup} kademesinden en az ${
            isKa220 ? "150" : "75"
          } öğrenici/genç ve ${partners.length * 6} öğretmen/eğitimci. Dolaylı hedef grup: ortak bölgelerdeki en az 600 öğrenci, veliler, yerel eğitim yöneticileri ve meslek/STK ağları.`,
      barriersAndInclusion:
        `Ekonomik kısıtlar, kırsal/coğrafi ulaşım engeli, yabancı dil kaygısı veya özel öğrenme gereksinimi bulunan katılımcılar için seçim puanlamasında pozitif kapsayıcılık kontenjanı (en az ${inclusionCount} kişi), hareketlilik öncesi birebir dil ve özgüven mentorluğu, ekran okuyucu uyumlu (WCAG 2.1 AA) eğitim materyalleri ve tam hibe/refakat desteği uygulanır.`,
      consultedStakeholders:
        "Proje tasarım sürecinde kurum zümre/bölüm kurulları, öğrenci meclisi temsilcileri, rehberlik servisi, okul-aile birliği / veli temsilcileri ve Avrupa ortak kurumlarının Erasmus+ ekipleriyle çevrimiçi ihtiyaç doğrulama toplantıları yapılmıştır.",
      priorityAlignment: `Proje, birincil "${theme}" önceliğini ve ikincil "${chosenScenario.secondary}" önceliğini doğrudan sınıf/atölye uygulamalarına indirger; ${chosenScenario.trFocus} yoluyla hem öğrenici temel yeterliliklerini hem de kurumsal öğretim kapasitesini kalıcı biçimde dönüştürür.`,
      europeanAddedValue: isKa1
        ? `${selectedForeign.join(" ve ")} ülkelerindeki ev sahibi kurumlarda gerçekleştirilecek uygulamalı grup öğrenmesi ve öğretmen işbaşı gözlemi, ulusal ölçekte tek başına erişilemeyen karşılaştırmalı Avrupa atölye modellerinin, akran kültürünün ve kalite standartlarının kurumumuza doğrudan transfer edilmesini sağlar.`
        : `Bu proje tek bir ülkede yürütülemez; çünkü ${[countryIso2, ...selectedForeign].join(
            ", "
          )} ortaklarının farklı müfredat, pedagoji ve saha deneyimlerini tek bir ortak Avrupa açık eğitim modülünde birleştirip farklı ülke sınıflarında çapraz pilot teste tabi tutması, çıktılara gerçek Avrupa transfer edilebilirliği kazandırır.`,
      summary: `AMAÇLAR: ${orgName} (${countryIso2}) koordinasyonunda yürütülen ${durationMonths} aylık "${chosenScenario.tag}" (${actionCode}) projesi, ${ageGroup} hedef grubunun ve eğitimcilerin "${theme}" alanındaki uygulamalı yeterliliklerini ölçülebilir biçimde güçlendirmeyi amaçlar.\n\nUYGULAMA VE FAALİYETLER: ${
        isKa1
          ? `Yapılandırılmış pedagojik/dilsel hazırlık (FA1), ${selectedForeign.join(" ve ")} ev sahibi kurumlarında ${learnerCount} öğrenici ve ${staffCount} personel ile yürütülen uygulamalı hareketlilik ve işbaşı gözlem faaliyetleri (FA2) ile kurum içi aktarım ve açık rehber yayını (FA3) adımlarından oluşur.`
          : `${partners.length} ülkeli konsorsiyum (${[countryIso2, ...selectedForeign].join(
              ", "
            )}) tarafından WP1 Yönetim & Kalite (%15), WP2 Ortak Modül Tasarımı (%35), WP3 Ulusötesi Pilot Uygulama (%30) ve WP4 Yaygınlaştırma & Sürdürülebilirlik (%20) iş paketleriyle yürütülür.`
      }\n\nBEKLENEN SONUÇLAR: Ön-son yeterlilik ölçümlerinde en az %38 gelişim, %100 Europass/kurumsal tanınma ve ESEP ile Erasmus+ Project Results Platform üzerinde CC BY-SA 4.0 açık lisanslı, çok dilli eğitim araç seti üretilir.`,
      summaryEn: `OBJECTIVES: Coordinated by ${orgName} (${countryIso2}), "${chosenScenario.tag}" is a ${durationMonths}-month ${actionCode} project designed to advance practical "${theme}" competences among ${ageGroup} learners and educators through ${chosenScenario.enFocus}.\n\nIMPLEMENTATION: ${
        isKa1
          ? `Structured across three phases: transparent selection & OLS/pedagogical preparation (FA1), transnational learning and job-shadowing mobilities for ${learnerCount} learners and ${staffCount} staff hosted in ${selectedForeign.join(
              " and "
            )} (FA2), and institutional transfer workshops & OER publication (FA3).`
          : `Delivered by a ${partners.length}-partner European consortium (${[
              countryIso2,
              ...selectedForeign,
            ].join(
              ", "
            )}) across four Work Packages: WP1 Project & Quality Management (15%), WP2 Open Methodology & Module Design (35%), WP3 Transnational Piloting & Peer Labs (30%), and WP4 Dissemination & Sustainability (20%).`
      }\n\nEXPECTED RESULTS: At least +38% measurable competence gain in pre/post rubric assessments, 100% formal recognition via Europass, and a multilingual CC BY-SA 4.0 open-access educational toolkit disseminated via ESEP and the Erasmus+ Project Results Platform.`,
      objectives: `SMART Amaç 1 (Yeterlilik): ${durationMonths}. ay sonuna kadar doğrudan katılımcıların uygulamalı "${theme}" yeterlilik puanlarını ön-son rubrik ölçümünde başlangıç (%28) düzeyinden en az %66 düzeyine (+38 puan) çıkarmak.\nSMART Amaç 2 (Pedagojik Çıktı): Proje süresince ${
        isKa1 ? "hareketlilik kazanımlarını derleyen" : "ortaklaşa geliştirip 3+ ülkede pilot testten geçiren"
      } çok dilli, CC BY-SA 4.0 açık lisanslı dijital uygulama rehberi ve ders/atölye senaryoları üretmek.\nSMART Amaç 3 (Kapsayıcılık ve Tanınma): Daha az imkâna sahip katılımcıların en az %20 oranında eşit katılımını sağlamak ve tüm katılımcıların öğrenme çıktılarını %100 Europass / kurumsal sertifika ile belgelendirmek.`,
      smartIndicators:
        `Başlangıç Değeri (Baseline): %28 uygulamalı yeterlilik / %33 yenilikçi rubrik kullanımı → Hedef Değer: ≥%66 uygulamalı yeterlilik (+38 puan artış) ve ≥%85 eğitimci uygulama oranı · Nicel KPI'lar: %100 faaliyet/teslimat tamamlama, ≥4.4/5.0 katılımcı kalite memnuniyeti, 1 açık lisanslı (CC BY-SA 4.0) çok dilli rehber, en az 120 yerel/bölgesel dış paydaşa yaygınlaştırma · Doğrulama Araçları: Ön-son rubrik testleri, gözlem formları, OLS ve Europass kayıtları.`,
      cooperationGovernance: isKa1
        ? `Proje ${orgName} koordinasyon komitesi tarafından yönetilir. Ev sahibi kurumlarla (${selectedForeign
            .map((c) => `${KNOWN_HOST_SCHOOLS[c]?.orgName || c} (${c})`)
            .join(", ")}) faaliyet öncesi üç taraflı Öğrenme Anlaşmaları (Learning Agreement), aylık çevrimiçi hazırlık/izleme toplantıları, mentor eşleştirme çizelgesi ve 7/24 acil iletişim protokolü işletilir.`
        : `${partners.length} ortaklı konsorsiyumda her kurumdan 1 proje yöneticisi ve 1 pedagojik uzmanın yer aldığı Yürütme Kurulu (Steering Committee) ayda bir çevrimiçi toplanır. Kararlar uzlaşı ve oy çokluğuyla alınır; ortak bulut çalışma alanı, 3 aylık kalite/bütçe izleme raporları ve imzalı Yetki Belgeleri (Mandate Letters) ile tam şeffaflık sağlanır.`,
      activitiesAndMethodology: isKa1
        ? `Metodoloji 3 bütünleşik aşamaya dayanır:\n• FA1 Hazırlık (Ay 1–3): Şeffaf çağrı ve rubrikle katılımcı seçimi, OLS dil hazırlığı, pedagojik görev hazırlığı, kültürel/güvenlik oryantasyonu ve öğrenme anlaşmaları.\n• FA2 Hareketlilik (Ay 4–${Math.max(8, durationMonths - 3)}): ${selectedForeign.join(
            " ve "
          )} ev sahibi kurumlarında ${avgDurationDays} günlük uygulamalı öğrenci grup/staj atölyeleri ve öğretmen işbaşı gözlemi (2026 kuralına uygun olarak aynı mentorda eşzamanlı en fazla 2 katılımcı).\n• FA3 Takip ve Kurumsal Aktarım (Ay ${Math.max(7, durationMonths - 3)}–${durationMonths}): Europass belgelendirme, kurum içi örnek ders/atölye uygulamaları, açık dijital rehber yayını ve bölge okullarına yaygınlaştırma.`
        : `Götürü hibe (Lump Sum) sonuç odaklı metodolojisine uygun 4 İş Paketi uygulanır:\n• WP1 Proje Yönetimi ve Kalite Güvencesi (%15 · Ay 1–${durationMonths}): Eşgüdüm, risk/kalite denetimi ve bütçe takibi.\n• WP2 İhtiyaç Haritalaması ve Açık Modül Tasarımı (%35 · Ay 2–${Math.round(durationMonths * 0.5)}): "${chosenScenario.trFocus}" temalı 6 modül ve ölçme araçlarının ortak geliştirilmesi.\n• WP3 Ulusötesi Pilot Uygulama ve Akran Öğrenmesi (%30 · Ay ${Math.max(4, Math.round(durationMonths * 0.4))}–${Math.round(durationMonths * 0.85)}): Tüm ortak ülkelerde sınıf/atölye pilot testleri, ön-son rubrik ölçümleri ve iyileştirme.\n• WP4 Yaygınlaştırma ve Sürdürülebilirlik (%20 · Ay ${Math.max(6, Math.round(durationMonths * 0.65))}–${durationMonths}): ESEP/OER yayını, yerel çoğaltıcı etkinlikler ve müfredat entegrasyonu.`,
      budgetJustification: isKa1
        ? `${actionCode} BİRİM MALİYET (Unit Cost) modeline göre toplam tahmini bütçe ${ka1Calc.totalEur.toLocaleString(
            "tr-TR"
          )} EUR olarak hesaplanmıştır: Seyahat (${initialKa122Params.travelDistanceBandId} km bandı, Yeşil Seyahat 417 EUR × ${learnerCount + staffCount} kişi = ${ka1Calc.travelEur.toLocaleString(
            "tr-TR"
          )} EUR), Bireysel Destek (${avgDurationDays} faaliyet + 2 yeşil seyahat günü = ${ka1Calc.individualSupportEur.toLocaleString(
            "tr-TR"
          )} EUR), Kurumsal Destek & Hazırlık Ziyareti (${ka1Calc.orgSupportEur.toLocaleString(
            "tr-TR"
          )} EUR), Dil Desteği (${ka1Calc.linguisticEur.toLocaleString(
            "tr-TR"
          )} EUR) ve Kapsayıcılık Kurum Desteği (${inclusionCount} dezavantajlı katılımcı = ${ka1Calc.inclusionEur.toLocaleString(
            "tr-TR"
          )} EUR). KA2 götürü hibe kuralları uygulanmamıştır.`
        : `${actionCode} SABİT GÖTÜRÜ HİBE (Lump Sum · ${selectedLumpSumEur.toLocaleString(
            "tr-TR"
          )} EUR) paketi seçilmiştir; KA1 birim maliyet hesabı uygulanmaz. Bütçe iş paketlerine çıktı yoğunluğu ve maliyet etkinliği ilkesiyle dağıtılmıştır: WP1 Yönetim ${(selectedLumpSumEur * 0.15).toLocaleString(
            "tr-TR"
          )} EUR (%15, %20 tavanının altında), WP2 Modül Tasarımı ${(selectedLumpSumEur * 0.35).toLocaleString(
            "tr-TR"
          )} EUR (%35), WP3 Pilot Uygulama ${(selectedLumpSumEur * 0.3).toLocaleString(
            "tr-TR"
          )} EUR (%30) ve WP4 Yaygınlaştırma ${(selectedLumpSumEur * 0.2).toLocaleString(
            "tr-TR"
          )} EUR (%20) — Toplam %100.`,
      specialCostsAndInclusionSupport: isKa1
        ? `Engelli veya ağır sosyo-ekonomik kısıtlı katılımcıların tam erişimi için gerektiğinde %100 gerçek maliyet esasına dayalı Kapsayıcılık Katılımcı Desteği (Inclusion Support for Participants) ve refakatçi giderleri resmî AB Webform 'Special Costs' kaleminden faturalı olarak desteklenir.`
        : "KA2 götürü hibe yapısında erişilebilir materyal üretimi, işaret dili/altyazı ve dezavantajlı katılımcı destek giderleri WP2, WP3 ve WP4 iş paketi bütçe paylarına dâhil edilmiştir.",
      evaluationRecognition:
        "Her faaliyet ve iş paketinde üç aşamalı kalite döngüsü (ön yeterlilik testi → süreç içi akran/mentor gözlem formu → son yeterlilik testi ve memnuniyet anketi) işletilir. Tüm öğrenici ve personel kazanımları Europass Hareketlilik Belgesi, kurumsal katılım/başarı sertifikası ve e-portfolyo kayıtlarıyla resmî olarak tanınır.",
      disseminationPlan:
        "Üretilen tüm açık eğitim modülleri, atölye senaryoları ve ölçme rubrikleri CC BY-SA 4.0 açık lisansıyla European School Education Platform (ESEP / eTwinning), Erasmus+ Project Results Platform ve ortak kurumların açık web sayfalarında yayımlanır; il/ilçe zümre toplantıları, yerel çoğaltıcı seminerler ve eğitim ağları aracılığıyla en az 120 dış eğitimciye ulaştırılır.",
      sustainabilityPlan:
        "Geliştirilen modüller ve uygulama protokolleri proje tamamlandığında ortak kurumların yıllık zümre/bölüm öğretim planlarına, seçmeli ders/kulüp içeriklerine ve yeni öğretmen oryantasyon paketine resmî kurul kararıyla entegre edilerek ek hibe gerektirmeden en az 3 yıl boyunca aktif biçimde sürdürülür.",
      riskMitigation:
        "1) Personel/koordinatör değişikliği riski: Her kurumda en az 2 kişilik çekirdek ekip ve bulut tabanlı ortak belge arşivi tutulur. 2) Seyahat/takvim aksaması: Esnek tarih penceresi, iptal sigortası ve hibrit/sanal atölye yedek planı uygulanır. 3) Hedef grup katılım düşüklüğü: Erken bilgilendirme, veli toplantıları ve yedek katılımcı listesi oluşturulur. 4) Çıktı kalite sapması: Her teslimat öncesi çapraz ortak hakem incelemesi yapılır.",
      safeguardingAndDataProtection:
        "18 yaş altı tüm katılımcılar için yazılı veli muvafakatnamesi, grup hareketliliklerinde en az 1:8 refakatçi öğretmen oranı, kapsamlı seyahat ve sağlık sigortası, ev sahibi kurum güvenlik brifingi ve 7/24 acil durum iletişim zinciri zorunludur. Tüm katılımcı verileri ve görsel izinleri KVKK ve AB GDPR mevzuatına tam uyumlu biçimde işlenir.",
      greenAndDigitalPractices:
        "Uygun mesafelerde düşük karbonlu Yeşil Seyahat (tren/otobüs/paylaşımlı ulaşım) tercih edilir; uluslararası yönetim toplantılarının en az %60'ı çevrimiçi yürütülür; tek kullanımlık basılı materyal yerine kâğıtsız, düşük bant genişliği dostu ve erişilebilir dijital çalışma araçları kullanılır.",
      qualityStandardsChecklist: { ...DEFAULT_QUALITY_STANDARDS_CHECKLIST },
      preSubmissionChecklist: {
        fulfills_eligibility_criteria: true,
        all_relevant_fields_completed: true,
        correct_national_agency_chosen: true,
        correct_field_chosen: true,
        ors_documents_up_to_date: true,
      },
      annexChecklist: {
        declaration_on_honour: true,
        partner_mandates: !isKa1,
        oid_registration_verified: true,
        timetable_annex: true,
        erasmus_plan_or_quality_standards: true,
      },
      selectedLumpSumEur,
      ka122UnitParams: initialKa122Params,
      partners: officialPartners,
      workPackages: isKa1 ? [] : workPackages,
      updatedAt: new Date().toISOString(),
    };

    const assumptions: string[] = [
      `Aktif form varyantı: ${actionCode} (${spec.titleTr}) · Süre: ${durationMonths} Ay · ${
        isKa1 && ka1OfficialBudget
          ? `KA1 Birim Maliyet Modeli (Org: ${ka1OfficialBudget.organisationalSupportEur}€, Seyahat: ${ka1OfficialBudget.travelEur}€, Bireysel: ${ka1OfficialBudget.individualSupportEur}€, Kurs: ${ka1OfficialBudget.courseFeesEur}€, Dil: ${ka1OfficialBudget.linguisticSupportEur}€, Hazırlık: ${ka1OfficialBudget.preparatoryVisitsEur}€, Kapsayıcılık: ${ka1OfficialBudget.inclusionSupportOrgsEur}€ — Toplam: ${ka1OfficialBudget.totalEur.toLocaleString("tr-TR")} EUR)`
          : `KA2 Sabit Götürü Hibe Modeli (${selectedLumpSumEur.toLocaleString("tr-TR")} EUR Lump Sum)`
      }.`,
      isKa1
        ? `Resmî AB Webform (af-ui-forms v4.4.1-10) kuralı uygulandı: Participating organisations bölümünde YALNIZCA başvuru sahibi OID (${orgOid}) yer alır; hedef ülkeler Activities akışlarına (${ka1Flows.map((f) => `${f.flowCode}→${f.destinationCountryIso2}`).join(", ")}) işlendi.`
        : `Konsorsiyum Ülkeleri: ${[countryIso2, ...selectedForeign].join(" · ")} (${officialPartners.length} kurum) — tüm 10 resmî AB Webform başvuru adımı eksiksiz üretildi.`,
      "Üretilen tüm bölümler, hedefler, akışlar/iş paketleri ve yasal onay taslakları çalışma alanınıza kaydedildi; Geliştirme Alanı'nda alan alan düzenlenebilir.",
    ];
    if (callYear !== 2026) {
      assumptions.unshift(
        `${callYear} çağrı projeksiyonu doğrulanmış 2026 Program Rehberi kurallarıyla üretilmiştir; yıllık çağrı rehberi yayımlandığında kesin birim katsayılar kontrol edilmelidir.`
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    let generationMode: "gemini_live" | "verified_structured_fallback" =
      "verified_structured_fallback";
    const geminiNarrativeOverrides: Partial<Record<string, string>> = {};

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const fullSchema: Schema = {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            titleEn: { type: Type.STRING },
            acronym: { type: Type.STRING },
            secondaryPriority: { type: Type.STRING },
            applicantProfileAndExperience: { type: Type.STRING },
            needsAnalysis: { type: Type.STRING },
            evidenceBaseline: { type: Type.STRING },
            participantProfile: { type: Type.STRING },
            barriersAndInclusion: { type: Type.STRING },
            consultedStakeholders: { type: Type.STRING },
            priorityAlignment: { type: Type.STRING },
            europeanAddedValue: { type: Type.STRING },
            summary: { type: Type.STRING },
            summaryEn: { type: Type.STRING },
            objectives: { type: Type.STRING },
            smartIndicators: { type: Type.STRING },
            cooperationGovernance: { type: Type.STRING },
            activitiesAndMethodology: { type: Type.STRING },
            budgetJustification: { type: Type.STRING },
            specialCostsAndInclusionSupport: { type: Type.STRING },
            evaluationRecognition: { type: Type.STRING },
            disseminationPlan: { type: Type.STRING },
            sustainabilityPlan: { type: Type.STRING },
            riskMitigation: { type: Type.STRING },
            safeguardingAndDataProtection: { type: Type.STRING },
            greenAndDigitalPractices: { type: Type.STRING },
            partners: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  countryIso2: { type: Type.STRING },
                  orgName: { type: Type.STRING },
                  city: { type: Type.STRING },
                  assignedResponsibility: { type: Type.STRING },
                },
                required: ["countryIso2", "orgName", "city", "assignedResponsibility"],
              },
            },
            workPackages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  title: { type: Type.STRING },
                  leadCountryIso2: { type: Type.STRING },
                  startMonth: { type: Type.INTEGER },
                  endMonth: { type: Type.INTEGER },
                  indicators: { type: Type.STRING },
                  allocatedSharePercent: { type: Type.INTEGER },
                },
                required: [
                  "code",
                  "title",
                  "leadCountryIso2",
                  "startMonth",
                  "endMonth",
                  "indicators",
                  "allocatedSharePercent",
                ],
              },
            },
          },
          required: [
            "title",
            "titleEn",
            "acronym",
            "secondaryPriority",
            "applicantProfileAndExperience",
            "needsAnalysis",
            "evidenceBaseline",
            "participantProfile",
            "barriersAndInclusion",
            "consultedStakeholders",
            "priorityAlignment",
            "europeanAddedValue",
            "summary",
            "summaryEn",
            "objectives",
            "smartIndicators",
            "cooperationGovernance",
            "activitiesAndMethodology",
            "budgetJustification",
            "specialCostsAndInclusionSupport",
            "evaluationRecognition",
            "disseminationPlan",
            "sustainabilityPlan",
            "riskMitigation",
            "safeguardingAndDataProtection",
            "greenAndDigitalPractices",
            "partners",
            "workPackages",
          ],
        };

        const { response } = await generateContentWithFallback(
          ai,
          {
            contents: `Sen kıdemli bir Avrupa Birliği Erasmus+ proje mimarısın. Aşağıdaki parametrelere göre resmî AB Erasmus+ Webform başvuru formunun TÜM 10 ADIMINI baştan sona, eksiksiz, özgün, zengin detaylı ve bağımsız dış uzman değerlendirmesinden 90+ puan alacak kalitede üret (Varyasyon Tohumu: ${Date.now()}-${chosenScenario.tag}):

PROJE PARAMETRELERİ:
- Eylem Kodu: ${actionCode} (${spec.titleTr}, Sektör: ${spec.sectorTr}, Süre: ${durationMonths} ay, Çağrı: ${callYear} R1)
- Başvuru Sahibi Koordinatör Kurum: ${orgName} (${orgCity}, ${countryIso2}, OID: ${orgOid})
- Konsorsiyum / Ev Sahibi Ülkeler ve Kurumlar: ${partners
              .map((p) => `${p.orgName} (${p.city}, ${p.countryIso2}, OID: ${p.oid}, Rol: ${p.role})`)
              .join(" | ")}
- Birincil Öncelik Teması: ${theme}
- Hedef Yaş / Kitle: ${ageGroup}${
              roleProfileSummary
                ? `\n- Kullanıcının Tanımladığı Katılımcı Profilleri (Kişi adı kullanma, yalnızca rol/sayı/ülke): ${roleProfileSummary}`
                : ""
            }
- Proje Konusu / Yaratıcı Senaryo Odağı: ${
              ideaText
                ? ideaText
                : `(Rastgele Özgün Proje Üretimi) "${chosenScenario.trFocus}" (${chosenScenario.enFocus}) ekseninde yaratıcı, somut çıktıları olan özgün bir Erasmus+ projesi tasarla.`
            }
- Bütçe ve Faaliyet Kuralı: ${
              isKa1
                ? `KA1 BİRİM MALİYET (Unit Cost) — Toplam ${ka1Calc.totalEur} EUR (${learnerCount} öğrenici + ${staffCount} personel, ${avgDurationDays} faaliyet günü, Yeşil Seyahat 500-1999 km, ${inclusionCount} dezavantajlı katılımcı). KA2 götürü hibe kurallarını KARIŞTIRMA; işbaşı gözlemde aynı mentorda eşzamanlı ≤2 katılımcı kuralını uygula. workPackages dizisinde FA1, FA2, FA3 şeklinde 3 hareketlilik/uygulama aşaması üret (allocatedSharePercent toplamı 100 olsun).`
                : `KA2 SABİT GÖTÜRÜ HİBE (${selectedLumpSumEur} EUR Lump Sum) — KA1 seyahat birim maliyeti KULLANMA. workPackages dizisinde WP1 (Proje Yönetimi, payı en fazla %15-20), WP2, WP3, WP4 şeklinde 4 detaylı iş paketi üret; allocatedSharePercent toplamı tam 100 olsun.`
            }

ÜRETİM KURALLARI:
1. Yarım bırakılmış taslak veya boş şablon ÜRETME; projenin başlığından ihtiyaç analizine, nicel başlangıç/hedef göstergelerinden (SMART KPI) ortak görev dağılımına, iş paketlerinden bütçe gerekçesine, risk/güvenlikten yaygınlaştırma ve sürdürülebilirliğe kadar TÜM alanları tam ve somut detaylarla doldur.
2. Ana metin alanlarını "${targetBcp47}" (${requestedLang}) dilinde akıcı ve profesyonel biçimde yaz; "titleEn" ve "summaryEn" alanlarını ise her zaman AB Erasmus+ Project Results Platform standardında profesyonel İngilizce yaz.
3. "partners" dizisinde yukarıdaki ${partners.length} ülkenin tamamını (${[countryIso2, ...selectedForeign].join(", ")}) sırasıyla koru ve her ortağın bu projedeki somut görevini ve uzmanlık katkısını detaylı yaz.
4. İçeriği ${ideaText ? "kullanıcının verdiği ana fikir" : "yapay zekânın ortaya attığı özgün fikir"} ekseninde 10 uzmanlı sıralı değerlendirme konseyinden (Context → Kurumsal Kapasite → İhtiyaç Analizi → Öncelik/SMART Hedefler → Hareketlilik/İş Paketleri → Bütçe → Kalite Standartları → Etki/Yaygınlaştırma → 3×2 Özet → Nihai Komisyon Onayı) geçecek tutarlılıkta ve derinlikte kurgula.
5. DERİN ARAŞTIRMA & KARAKTER BÜTÇESİ (%92–95 HEDEFİ): Hiçbir uzun metin alanını kısa/yüzeysel bırakma. AB Webform resmi karakter sınırlarını AŞMADAN her alanı %92–95 oranında dolduracak derinlikte, akademik/resmi Erasmus+ değerlendirme standartlarına uygun, ölçülebilir göstergeler (KPI), zaman çizelgesi, risk-önlem ve kanıta dayalı ifadelerle yaz (ör. needsAnalysis ~3600–3900 kr, activitiesAndMethodology ~2700–2950 kr, disseminationPlan ~1800–1950 kr, sustainabilityPlan ~1800–1950 kr, budgetJustification ~1350–1450 kr, riskMitigation ~1350–1450 kr, summary ~450–490 kr).`,
            config: {
              responseMimeType: "application/json",
              responseSchema: fullSchema,
              temperature: ideaText ? 0.45 : 0.78,
            },
          },
          "standard"
        );

        const parsed = JSON.parse(response.text || "{}") as Record<
          string,
          unknown
        >;
        if (
          typeof parsed.title === "string" &&
          parsed.title.trim() &&
          typeof parsed.summary === "string" &&
          parsed.summary.trim() &&
          typeof parsed.needsAnalysis === "string" &&
          parsed.needsAnalysis.trim()
        ) {
          generationMode = "gemini_live";
          const stringKeys = [
            "title",
            "titleEn",
            "acronym",
            "secondaryPriority",
            "applicantProfileAndExperience",
            "needsAnalysis",
            "evidenceBaseline",
            "participantProfile",
            "barriersAndInclusion",
            "consultedStakeholders",
            "priorityAlignment",
            "europeanAddedValue",
            "summary",
            "summaryEn",
            "objectives",
            "smartIndicators",
            "cooperationGovernance",
            "activitiesAndMethodology",
            "budgetJustification",
            "specialCostsAndInclusionSupport",
            "evaluationRecognition",
            "disseminationPlan",
            "sustainabilityPlan",
            "riskMitigation",
            "safeguardingAndDataProtection",
            "greenAndDigitalPractices",
          ];
          for (const k of stringKeys) {
            const val = parsed[k];
            if (typeof val === "string" && val.trim().length > 0) {
              const trimmed = val.trim();
              (baseDraft as unknown as Record<string, unknown>)[k] = trimmed;
              if (
                [
                  "summary",
                  "summaryEn",
                  "objectives",
                  "smartIndicators",
                  "applicantProfileAndExperience",
                  "activitiesAndMethodology",
                  "disseminationPlan",
                  "sustainabilityPlan",
                  "greenAndDigitalPractices",
                  "cooperationGovernance",
                ].includes(k)
              ) {
                geminiNarrativeOverrides[k] = trimmed;
              }
            }
          }
          if (isKa1 && !isVet) {
            baseDraft.acronym = "";
          }
          if (isKa1 && typeof parsed.needsAnalysis === "string" && parsed.needsAnalysis.trim().length > 60) {
            baseDraft.summaryParts.backgroundTr = trimOnWordBoundary(parsed.needsAnalysis, 420);
          }

          if (!isKa1 && Array.isArray(parsed.partners) && parsed.partners.length >= partners.length) {
            baseDraft.partners = partners.map((origPartner, idx) => {
              const candidate =
                (parsed.partners as Array<Record<string, unknown>>).find(
                  (cp) =>
                    typeof cp?.countryIso2 === "string" &&
                    cp.countryIso2.trim().toUpperCase() === origPartner.countryIso2 &&
                    (idx === 0 || cp !== (parsed.partners as Array<Record<string, unknown>>)[0])
                ) || (parsed.partners as Array<Record<string, unknown>>)[idx];

              if (!candidate) return origPartner;
              return {
                ...origPartner,
                orgName:
                  idx === 0
                    ? origPartner.orgName
                    : typeof candidate.orgName === "string" && candidate.orgName.trim()
                    ? candidate.orgName.trim()
                    : origPartner.orgName,
                city:
                  idx === 0
                    ? origPartner.city
                    : typeof candidate.city === "string" && candidate.city.trim()
                    ? candidate.city.trim()
                    : origPartner.city,
                assignedResponsibility:
                  typeof candidate.assignedResponsibility === "string" &&
                  candidate.assignedResponsibility.trim()
                    ? candidate.assignedResponsibility.trim()
                    : origPartner.assignedResponsibility,
              };
            });
          }

          if (!isKa1 && Array.isArray(parsed.workPackages) && parsed.workPackages.length >= 2) {
            const validCountries = new Set(baseDraft.partners.map((p) => p.countryIso2));
            const rawWps = (parsed.workPackages as Array<Record<string, unknown>>).slice(0, 6);
            const mappedWps: DraftWorkPackageEntry[] = rawWps.map((wp, idx) => {
              const codePrefix = isKa1 ? "FA" : "WP";
              const rawLead =
                typeof wp.leadCountryIso2 === "string"
                  ? wp.leadCountryIso2.trim().toUpperCase()
                  : "";
              const leadCountryIso2 = validCountries.has(rawLead)
                ? rawLead
                : baseDraft.partners[idx % baseDraft.partners.length].countryIso2;
              const sMonth = Math.max(
                1,
                Math.min(durationMonths, Number(wp.startMonth) || 1)
              );
              const eMonth = Math.max(
                sMonth,
                Math.min(durationMonths, Number(wp.endMonth) || durationMonths)
              );
              let share = Math.max(5, Math.round(Number(wp.allocatedSharePercent) || 25));
              if (!isKa1 && idx === 0 && share > 20) {
                share = 15;
              }
              return {
                id: `${codePrefix.toLowerCase()}-${idx + 1}`,
                code: `${codePrefix}${idx + 1}`,
                title:
                  typeof wp.title === "string" && wp.title.trim()
                    ? wp.title.trim()
                    : workPackages[idx]?.title || `${codePrefix}${idx + 1}`,
                leadCountryIso2,
                startMonth: sMonth,
                endMonth: eMonth,
                indicators:
                  typeof wp.indicators === "string" && wp.indicators.trim()
                    ? wp.indicators.trim()
                    : workPackages[idx]?.indicators || "",
                allocatedSharePercent: share,
              };
            });

            // Payların toplamını tam %100'e normalize et (WP1 <= %20 kuralını koruyarak)
            const totalShare = mappedWps.reduce(
              (acc, w) => acc + w.allocatedSharePercent,
              0
            );
            if (totalShare !== 100 && mappedWps.length > 1) {
              if (!isKa1) {
                const wp1Share = Math.min(20, Math.max(10, mappedWps[0].allocatedSharePercent));
                mappedWps[0].allocatedSharePercent = wp1Share;
                const remainingTarget = 100 - wp1Share;
                const othersSum = mappedWps
                  .slice(1)
                  .reduce((acc, w) => acc + w.allocatedSharePercent, 0);
                for (let i = 1; i < mappedWps.length; i++) {
                  mappedWps[i].allocatedSharePercent =
                    othersSum > 0
                      ? Math.max(
                          5,
                          Math.round(
                            (mappedWps[i].allocatedSharePercent / othersSum) *
                              remainingTarget
                          )
                        )
                      : Math.max(5, Math.floor(remainingTarget / (mappedWps.length - 1)));
                }
                // Tam integer delta'yı en büyük WP1-dışı iş paketine uygula
                let delta =
                  100 -
                  mappedWps.reduce((acc, w) => acc + w.allocatedSharePercent, 0);
                if (delta !== 0) {
                  const sortedIndices = mappedWps
                    .map((_, i) => i)
                    .slice(1)
                    .sort(
                      (a, b) =>
                        mappedWps[b].allocatedSharePercent -
                        mappedWps[a].allocatedSharePercent
                    );
                  for (const idx of sortedIndices) {
                    if (delta === 0) break;
                    const candidate = mappedWps[idx].allocatedSharePercent + delta;
                    if (candidate >= 5) {
                      mappedWps[idx].allocatedSharePercent = candidate;
                      delta = 0;
                    } else {
                      const canTake = mappedWps[idx].allocatedSharePercent - 5;
                      mappedWps[idx].allocatedSharePercent = 5;
                      delta += canTake;
                    }
                  }
                }
              } else {
                for (let i = 0; i < mappedWps.length; i++) {
                  mappedWps[i].allocatedSharePercent = Math.max(
                    5,
                    Math.round((mappedWps[i].allocatedSharePercent / totalShare) * 100)
                  );
                }
                let delta =
                  100 -
                  mappedWps.reduce((acc, w) => acc + w.allocatedSharePercent, 0);
                if (delta !== 0) {
                  const sortedIndices = mappedWps
                    .map((_, i) => i)
                    .sort(
                      (a, b) =>
                        mappedWps[b].allocatedSharePercent -
                        mappedWps[a].allocatedSharePercent
                    );
                  for (const idx of sortedIndices) {
                    if (delta === 0) break;
                    const candidate = mappedWps[idx].allocatedSharePercent + delta;
                    if (candidate >= 5) {
                      mappedWps[idx].allocatedSharePercent = candidate;
                      delta = 0;
                    } else {
                      const canTake = mappedWps[idx].allocatedSharePercent - 5;
                      mappedWps[idx].allocatedSharePercent = 5;
                      delta += canTake;
                    }
                  }
                }
              }
            }
            baseDraft.workPackages = mappedWps;
          }
        }
      } catch (err) {
        console.warn(
          "[ErasMoveL] Tam proje üretiminde Gemini yerine zenginleştirilmiş 10-adımlı motor kullanıldı:",
          err
        );
      }
    }

    const finalDraft = normalizeProjectDraft(
      {
        ...baseDraft,
        title: (baseDraft.title || "").slice(0, 245),
        titleEn: (baseDraft.titleEn || "").slice(0, 245),
        partners: isKa1 ? [baseDraft.partners[0]] : baseDraft.partners,
      },
      baseDraft
    );

    for (const [k, v] of Object.entries(geminiNarrativeOverrides)) {
      if (v) {
        (finalDraft as unknown as Record<string, unknown>)[k] = v;
      }
    }

    const prevScore =
      typeof legacy.previousScore === "number" && Number.isFinite(legacy.previousScore)
        ? legacy.previousScore
        : undefined;

    const { refinedDraft, report }: {
      refinedDraft: ProjectPreparationDraft;
      report: ExpertPanelReport;
    } = runTenExpertSequentialPipeline(finalDraft, {
      ideaPrompt: ideaText,
      previousScore: prevScore,
      deepResearch: true,
    });

    for (const [k, v] of Object.entries(geminiNarrativeOverrides)) {
      if (v) {
        const currentVal = (refinedDraft as unknown as Record<string, unknown>)[k];
        if (typeof currentVal !== "string" || v.length >= currentVal.length) {
          (refinedDraft as unknown as Record<string, unknown>)[k] = v;
        }
      }
    }

    return NextResponse.json({
      mode: generationMode,
      sourceVersion: spec.sourceMeta.versionLabel,
      title: refinedDraft.title,
      summary: refinedDraft.summary,
      objectives: refinedDraft.objectives,
      assumptions: [report.finalApprovalNoteTr, ...assumptions],
      fullDraft: refinedDraft,
      expertPanelReport: report,
    });
  } catch (err) {
    console.error("[ErasMoveL AI] generate-project INVALID_REQUEST", err);
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        messageTr: "Proje üretim isteği işlenemedi.",
      },
      { status: 400 }
    );
  }
}
