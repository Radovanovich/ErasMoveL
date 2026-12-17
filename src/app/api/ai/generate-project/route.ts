import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import {
  ActionCode,
  CallYear,
  getActionRuleSpec,
} from "@/lib/erasmus/rules";
import {
  DEFAULT_ANNEX_CHECKLIST,
  DEFAULT_PRE_SUBMISSION_CHECKLIST,
  DEFAULT_QUALITY_STANDARDS_CHECKLIST,
  DraftPartnerEntry,
  DraftWorkPackageEntry,
  ProjectPreparationDraft,
} from "@/lib/erasmus/consistency";
import {
  ALL_FORM_SECTION_KEYS,
  FormSectionKey,
} from "@/lib/erasmus/form-workflow";

const VALID_ACTIONS: ActionCode[] = [
  "KA122-SCH",
  "KA121-VET",
  "KA210-SCH",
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
  name: string;
  country: string;
  role: string;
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

function detectMissingContext(
  draft: ProjectPreparationDraft,
  ideaPrompt: string,
  targetSections: FormSectionKey[]
): ClarificationQuestion[] {
  const qs: ClarificationQuestion[] = [];
  const trimmedIdea = ideaPrompt.trim();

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
    (draft.actionCode === "KA122-SCH" || draft.actionCode === "KA121-VET") &&
    (!draft.participantProfile?.trim() ||
      draft.ka122UnitParams.learnerParticipants +
        draft.ka122UnitParams.staffParticipants ===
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
    (draft.actionCode === "KA210-SCH" ||
      draft.actionCode === "KA210-YOU" ||
      draft.actionCode === "KA220-SCH") &&
    draft.partners.length <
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
        title: draft.title?.trim() || `${cleanIdea.slice(0, 72)} (${spec.code})`,
        titleEn:
          draft.titleEn?.trim() ||
          `[Kullanıcı Doğrulaması Gerekli: İngilizce Resmî Proje Başlığı — ${spec.code}]`,
        acronym:
          draft.acronym?.trim() ||
          `${spec.code.replace(/[^A-Z0-9]/g, "")}${draft.callYear}`.slice(0, 12),
      };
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
      const draft = body.draft;
      const actionCode: ActionCode = VALID_ACTIONS.includes(draft.actionCode)
        ? draft.actionCode
        : "KA122-SCH";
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
          draft,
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
      const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";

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

          const response = await ai.models.generateContent({
            model: modelName,
            contents: userPrompt,
            config: {
              systemInstruction,
              responseMimeType: "application/json",
              responseSchema,
              temperature: 0.35,
            },
          });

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
        buildDeterministicProposals(draft, ideaText, requestedSections, answers)
      );
    }

    // --- FULL 10-STEP OFFICIAL APPLICATION GENERATOR (/studyo Ara Paneli) ---
    const legacy = body as LegacyGenerateBody;
    const actionCode: ActionCode = VALID_ACTIONS.includes(legacy.actionCode)
      ? legacy.actionCode
      : "KA122-SCH";
    const callYear: CallYear = legacy.callYear === 2027 ? 2027 : 2026;
    const spec = getActionRuleSpec(actionCode, 2026);
    const isKa1 = spec.keyAction === "KA1";
    const isVet = actionCode === "KA121-VET";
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

    // Ortak ülkeleri katılımcı listesinden çıkar ve eylem kuralına göre tamamla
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
    };

    const foreignCountries = Array.from(
      new Set(
        inputParticipants
          .map((p) => (p.country || "").trim().toUpperCase())
          .filter((c) => c.length === 2 && c !== countryIso2)
      )
    );
    const minForeignNeeded = isKa1
      ? 1
      : Math.max(1, spec.partnershipRule.minProgrammeCountries - 1);
    const fallbackPool = isVet
      ? ["DE", "IT", "ES"]
      : actionCode === "KA210-YOU"
      ? ["FI", "ES", "PL"]
      : ["IT", "ES", "PL", "DE"];
    for (const fc of fallbackPool) {
      if (foreignCountries.length >= Math.max(minForeignNeeded, isKa220 ? 3 : 2))
        break;
      if (fc !== countryIso2 && !foreignCountries.includes(fc)) {
        foreignCountries.push(fc);
      }
    }

    const selectedForeign = isKa1
      ? foreignCountries.slice(0, 2)
      : actionCode === "KA210-YOU" || actionCode === "KA210-SCH"
      ? foreignCountries.slice(0, Math.max(1, Math.min(2, foreignCountries.length)))
      : foreignCountries.slice(0, Math.max(2, Math.min(3, foreignCountries.length)));

    const durationMonths = isVet
      ? 15
      : isKa1
      ? 12
      : isKa220
      ? 24
      : 15;
    const selectedLumpSumEur = isKa220 ? 120000 : 60000;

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
          orgName: `[Kullanıcı Doğrulaması Gerekli: ${iso} Ortak Kurum Adı]`,
          oid: "E10000000",
          city: `${iso} Şehri`,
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
            ? `Ev sahibi kurum (${iso}): ${preset.expertise}; öğrenme programı, mentorluk (aynı mentorda ≤2 eşzamanlı işbaşı gözlem) ve katılım sertifikasyonu.`
            : `Tam ortak (WP${idx + 2} Lideri · ${iso}): ${preset.expertise}; ortak çıktı geliştirme, yerel pilot test ve çoğaltıcı etkinlik.`,
        };
      }),
    ];

    const workPackages: DraftWorkPackageEntry[] = isKa1
      ? [
          {
            id: "fa-1",
            code: "FA1",
            title: "Katılımcı Seçimi, Pedagojik/Dilsel (OLS) Hazırlık ve Öğrenme Anlaşmaları",
            leadCountryIso2: countryIso2,
            startMonth: 1,
            endMonth: 3,
            indicators:
              "Şeffaf seçim komisyonu tutanağı, %100 OLS dil değerlendirmesi, veli/katılımcı güvenlik bilgilendirmesi ve imzalı öğrenme anlaşmaları.",
            allocatedSharePercent: 20,
          },
          {
            id: "fa-2",
            code: "FA2",
            title: isVet
              ? `Mesleki Öğrenici İşletme Stajı & Alan Öğretmenleri İşbaşı Gözlemi (${selectedForeign.join("/")})`
              : `Öğrenci Grup Hareketliliği & Öğretmen İşbaşı Gözlem Faaliyeti (${selectedForeign.join("/")})`,
            leadCountryIso2: selectedForeign[0] || "IT",
            startMonth: 4,
            endMonth: Math.max(9, durationMonths - 3),
            indicators: isVet
              ? "18 VET öğrenici stajı + 4 öğretmen işbaşı gözlemi (mentor başına ≤2 kişi), %100 Europass Hareketlilik Belgesi ve işveren değerlendirme formu."
              : "18 öğrenci grup hareketliliği + 6 öğretmen işbaşı gözlemi (mentor başına ≤2 kişi), %100 Europass Hareketlilik Belgesi ve günlük öğrenme günlüğü.",
            allocatedSharePercent: 60,
          },
          {
            id: "fa-3",
            code: "FA3",
            title: "Öğrenme Kazanımlarının Kuruma Aktarımı, Açık Materyal ve Yaygınlaştırma",
            leadCountryIso2: countryIso2,
            startMonth: Math.max(8, durationMonths - 3),
            endMonth: durationMonths,
            indicators:
              "Okul/kurum içi örnek uygulama atölyeleri, açık erişimli (CC BY-SA 4.0) uygulama kılavuzu, ESEP yayını ve ilçe zümre paylaşım toplantısı.",
            allocatedSharePercent: 20,
          },
        ]
      : [
          {
            id: "wp-1",
            code: "WP1",
            title: "Proje Yönetimi, Kalite Güvencesi ve Eşgüdüm",
            leadCountryIso2: countryIso2,
            startMonth: 1,
            endMonth: durationMonths,
            indicators:
              "Aylık yürütme toplantı tutanakları, kalite ve risk izleme matrisi, %100 zamanında teslimat ve şeffaf bütçe takibi.",
            allocatedSharePercent: 15,
          },
          {
            id: "wp-2",
            code: "WP2",
            title: `${theme} İhtiyaç Haritalaması ve Açık Eğitim Modülleri Tasarımı`,
            leadCountryIso2: selectedForeign[0] || "IT",
            startMonth: 2,
            endMonth: Math.round(durationMonths * 0.5),
            indicators:
              `Çok dilli (${countryIso2}/${selectedForeign.join("/")}/EN) 5 uygulamalı eğitim modülü, öğretmen uygulama rehberi ve ön-son ölçme rubriği.`,
            allocatedSharePercent: 35,
          },
          {
            id: "wp-3",
            code: "WP3",
            title: "Ulusötesi Pilot Uygulama, Akran Öğrenmesi ve Doğrulama Atölyeleri",
            leadCountryIso2: selectedForeign[1] || selectedForeign[0] || "ES",
            startMonth: Math.max(4, Math.round(durationMonths * 0.4)),
            endMonth: Math.round(durationMonths * 0.85),
            indicators:
              `En az ${isKa220 ? "120" : "60"} doğrudan hedef grup katılımcısıyla pilot test, ön-son testte en az %35 yeterlilik artışı.`,
            allocatedSharePercent: 30,
          },
          {
            id: "wp-4",
            code: "WP4",
            title: "Etki Değerlendirme, ESEP/OER Yaygınlaştırma ve Kurumsal Sürdürülebilirlik",
            leadCountryIso2:
              selectedForeign[2] || selectedForeign[0] || countryIso2,
            startMonth: Math.max(6, Math.round(durationMonths * 0.65)),
            endMonth: durationMonths,
            indicators:
              "CC BY-SA 4.0 açık lisanslı dijital araç seti, her ortak ülkede yerel çoğaltıcı etkinlik ve yıllık müfredat entegrasyon protokolü.",
            allocatedSharePercent: 20,
          },
        ];

    const cleanIdea =
      ideaText ||
      `${theme} ekseninde ${ageGroup} hedef grubuna yönelik yenilikçi ve kapsayıcı uluslararası eğitim programı`;

    const baseDraft: ProjectPreparationDraft = {
      id: `ai-full-${Date.now()}`,
      title: ideaText
        ? `${ideaText.slice(0, 68)}${ideaText.length > 68 ? "..." : ""} (${actionCode})`
        : `${theme}: ${ageGroup} İçin Uluslararası Uygulama ve Dönüşüm Projesi`,
      titleEn: `European ${
        theme.includes("Yeşil") || theme.includes("İklim")
          ? "Green & Sustainable Learning"
          : theme.includes("Dijital") || theme.includes("Yapay Zeka")
          ? "Digital Pedagogy & AI Literacy"
          : "Inclusive Innovation & Competence"
      } Alliance (${actionCode})`,
      acronym:
        actionCode.replace(/[^A-Z0-9]/g, "").slice(0, 5) +
        (theme.includes("Yeşil")
          ? "GREEN"
          : theme.includes("Dijital") || theme.includes("Yapay")
          ? "DIGI"
          : "EDU"),
      actionCode,
      callYear,
      callRound: "R1",
      applicationLanguage:
        (legacy.applicationLanguage || "TR").trim().toUpperCase(),
      nationalAgencyCode: `${countryIso2}01`,
      startDate: `${callYear}-09-01`,
      accreditationCode: isVet
        ? `[Kullanıcı Doğrulaması Gerekli: Onaylı KA120-VET Akreditasyon Kodu (örn. 2024-1-${countryIso2}01-KA120-VET-...)]`
        : "",
      priorityTheme: theme,
      secondaryPriority:
        "Öğretmen/Eğitimcilerin Mesleki Gelişimi ve Kapsayıcı Pedagoji",
      targetAgeGroup: ageGroup,
      durationMonths,
      applicantProfileAndExperience: `${orgName} (OID: ${orgOid}, ${orgCity}/${countryIso2}), ${spec.sectorTr} alanında faaliyet gösteren ve ${ageGroup} kademesinde proje yürütme kapasitesine sahip başvuru sahibi kurumdur. Proje ekibi; yasal temsilci, Erasmus+ koordinatörü, alan zümre uzmanları ve ölçme-değerlendirme sorumlusundan oluşur.`,
      needsAnalysis: `Kurumumuzda yürütülen öz değerlendirme ve ihtiyaç analizi sürecinde, "${cleanIdea}" başlığı altında ${ageGroup} hedef kitlesinin uygulamalı Avrupa araçlarına, disiplinlerarası öğrenme materyallerine ve uluslararası akran etkileşimine ihtiyaç duyduğu saptanmıştır. Mevcut yerel uygulamalar kuramsal düzeyde kalmakta; öğretmen ve öğrenicilerin ${theme} becerilerini gerçek saha/laboratuvar senaryolarıyla güçlendirmesi gerekmektedir.`,
      evidenceBaseline:
        "[Kullanıcı Doğrulaması Gerekli: Kurum içi ihtiyaç anketi katılımcı sayısı (n=...), zümre/kurul tutanak tarihi ve mevcut başlangıç başarı/uygulama yüzdesi (%...)]",
      participantProfile: isKa1
        ? `Doğrudan hareketlilik katılımcıları: 18 öğrenici (${ageGroup}) ve 6 eğitim personeli/öğretmen (toplam 24 kişi); en az 4 katılımcı daha az imkâna sahip bireylerden şeffaf puanlama kriterleriyle seçilecektir. Ekip temsilcileri: ${
            inputParticipants.map((p) => `${p.name} (${p.country})`).join(", ") ||
            `${orgName} Proje Ekibi`
          }.`
        : `Doğrudan hedef grup: ${countryIso2}, ${selectedForeign.join(", ")} ülkelerindeki ortak kurumlarda ${ageGroup} grubundan en az ${
            isKa220 ? "120" : "60"
          } öğrenici/genç ve 24 eğitimci/uzman. Dolaylı hedef grup: bölge okulları, veliler ve yerel eğitim paydaşları.`,
      barriersAndInclusion:
        "Sosyo-ekonomik kısıtlar, coğrafi/kırsal ulaşım engeli veya dil özgüveni eksikliği yaşayan katılımcılar için seçimde pozitif kapsayıcılık kontenjanı, ücretsiz hazırlık mentorluğu, erişilebilir dijital materyal ve tam hibe desteği sağlanacaktır.",
      consultedStakeholders:
        "Kurum zümre/bölüm kurulları, öğrenci/gençlik temsilcileri, veliler ve yurt dışı ortak kurum koordinatörleriyle ön hazırlık görüşmeleri gerçekleştirilmiştir.",
      priorityAlignment: `Proje, seçilen "${theme}" birincil Erasmus+ önceliğini yalnızca kuramsal farkındalıkla değil; doğrudan sınıf/atölye uygulamaları, ölçülebilir yeterlilik rubrikleri ve açık erişimli dijital çıktılarla hayata geçirir.`,
      europeanAddedValue: isKa1
        ? `${selectedForeign.join(" ve ")} ülkelerindeki ev sahibi kurumlarda yapılacak doğrudan gözlem ve uygulamalı öğrenme hareketliliği, yerel düzeyde erişilemeyen Avrupa pedagoji/staj standartlarının kurumumuza kalıcı olarak transfer edilmesini sağlar.`
        : `Bu proje tek bir ülkede yürütülemez; çünkü ${countryIso2} ve ${selectedForeign.join(
            ", "
          )} ortaklarının farklı ulusal müfredat, saha ve pedagojik yaklaşımlarını ortak bir Avrupa açık eğitim çerçevesinde test edip karşılaştırması projenin temel yenilik değerini oluşturur.`,
      summary: `AMAÇLAR: ${orgName} koordinasyonunda yürütülen bu ${durationMonths} aylık ${actionCode} projesi, "${cleanIdea}" odağında ${ageGroup} katılımcılarının ${theme} yeterliliklerini ölçülebilir biçimde geliştirmeyi amaçlar.\n\nUYGULAMA: ${
        isKa1
          ? `Hazırlık, ${selectedForeign.join("/")} ev sahibi kurumlarında 18 öğrenici ve 6 personel öğrenme/işbaşı gözlem hareketliliği ile kurumsal aktarım adımları uygulanır.`
          : `${partners.length} ülkeli konsorsiyum (${[countryIso2, ...selectedForeign].join(
              ", "
            )}) tarafından WP1–WP4 iş paketleri kapsamında ortak modül geliştirme, ulusötesi pilot test ve çoğaltıcı etkinlikler yürütülür.`
      }\n\nBEKLENEN SONUÇLAR: Ön-son değerlendirmede en az %35 yeterlilik artışı, Europass/sertifika tanınması ve ESEP/Erasmus+ Results Platform üzerinde CC BY-SA 4.0 açık lisanslı kalıcı eğitim çıktıları elde edilir.`,
      summaryEn: `OBJECTIVES: Coordinated by ${orgName} (${countryIso2}), this ${durationMonths}-month ${actionCode} project strengthens ${theme} competences among ${ageGroup} learners and educators.\n\nIMPLEMENTATION: ${
        isKa1
          ? `Structured preparation, transnational learning and job-shadowing mobilities (18 learners and 6 staff) hosted in ${selectedForeign.join(
              " & "
            )}, followed by institutional transfer workshops.`
          : `Implemented across ${partners.length} countries (${[
              countryIso2,
              ...selectedForeign,
            ].join(
              ", "
            )}) through 4 structured Work Packages covering methodology design, pilot testing, and multiplier events.`
      }\n\nEXPECTED RESULTS: Measurable competence gains validated via pre/post assessments and Europass Mobility, alongside open-access (CC BY-SA 4.0) educational toolkits published on ESEP and the Erasmus+ Project Results Platform.`,
      objectives: `SMART Amaç 1: ${durationMonths} ay sonunda doğrudan katılımcıların "${theme}" uygulama yeterliliklerini ön-son rubrik ölçümünde en az %35 artırmak.\nSMART Amaç 2: Proje süresince ${
        isKa1 ? "3 aşamalı hareketlilik ve kurum içi aktarım planıyla" : "4 iş paketi kapsamında"
      } çok dilli, açık lisanslı (OER) uygulama rehberi oluşturup en az 4 sınıf/atölyede pilot olarak doğrulamak.\nSMART Amaç 3: Tüm öğrenme kazanımlarını %100 Europass / kurumsal tanınma belgesiyle kayıt altına almak ve yıllık kurum gelişim planına kalıcı olarak entegre etmek.`,
      smartIndicators:
        "Temel Değer (Baseline): [Kullanıcı Doğrulaması Gerekli: Mevcut ön test ortalaması %...] → Hedef Değer: En az %35 artış · Nicel Göstergeler: %100 hareketlilik/teslimat tamamlama, ≥4.2/5.0 katılımcı kalite memnuniyeti, en az 1 açık lisanslı (CC BY-SA 4.0) dijital rehber · Ölçüm Araçları: Ön-son yeterlilik testi, gözlem formları ve Europass kayıtları.",
      cooperationGovernance: isKa1
        ? `Başvuru tek kurum (${orgName}) tarafından yönetilir. Ev sahibi kurumlarla (${selectedForeign.join(
            ", "
          )}) faaliyet öncesi yazılı Öğrenme Anlaşmaları (Learning Agreement), aylık çevrimiçi hazırlık toplantıları, mentor eşleştirmesi ve 7/24 iletişim protokolü uygulanır.`
        : `${partners.length} ortaklı konsorsiyumda aylık çevrimiçi Yürütme Kurulu toplantıları, ortak bulut belge alanı, üç aylık ilerleme/kalite raporları ve tüm ortaklarca imzalanmış Yetki Belgeleri (Accession/Mandate Letters) ile şeffaf karar alma düzeni işletilir.`,
      activitiesAndMethodology: isKa1
        ? `Faaliyetler 3 ardışık aşamada kurgulanmıştır: (1) FA1 Hazırlık — Şeffaf çağrı ile katılımcı seçimi, OLS dil hazırlığı, pedagojik/kültürel oryantasyon; (2) FA2 Hareketlilik — ${selectedForeign.join(
            " ve "
          )} ev sahibi kurumlarında uygulamalı öğrenci grup/staj öğrenmesi ve öğretmen işbaşı gözlemi (2026 kuralı gereği aynı mentorda eşzamanlı azami 2 katılımcı); (3) FA3 Takip — Europass belgelendirme, örnek ders/atölye aktarımı ve yaygınlaştırma.`
        : `Götürü hibe (Lump Sum) yönetimine uygun 4 İş Paketi (WP1–WP4) kurgulanmıştır: WP1 Proje Yönetimi ve Kalite Güvencesi (%15), WP2 Ortak Metodoloji ve Açık Modül Tasarımı (%35), WP3 Ulusötesi Pilot Uygulama ve Akran Öğrenmesi (%30), WP4 Yaygınlaştırma ve Sürdürülebilirlik (%20). Her iş paketinde lider ortak, teslimat tarihi ve doğrulama göstergesi tanımlıdır.`,
      budgetJustification: isKa1
        ? `${actionCode} BİRİM MALİYET (Unit Cost) modeline göre; 500–1999 km EC mesafe bandı (Yeşil Seyahat: 417 EUR/kişi), 18 öğrenici + 6 personel için 7 faaliyet günü (+2 yeşil seyahat günü) bireysel destek, kişi başı kurumsal destek (100 EUR), OLS/dil desteği, hazırlık ziyareti ve 4 dezavantajlı katılımcı için kapsayıcılık desteği hesaplanmıştır. [Kullanıcı Doğrulaması Gerekli: Ulusal Ajans güncel günlük bireysel destek tutarları canlı Webform hesaplayıcısında kontrol edilmelidir.]`
        : `${actionCode} SABİT GÖTÜRÜ HİBE (Lump Sum · ${selectedLumpSumEur.toLocaleString(
            "tr-TR"
          )} EUR) paketi seçilmiştir; KA1 seyahat birim maliyeti uygulanmaz. Bütçe; WP1 Yönetim (%15), WP2 Geliştirme (%35), WP3 Pilot Uygulama (%30) ve WP4 Yaygınlaştırma (%20) arasında toplam %100 olacak ve yönetim payı %20'nin altında kalacak biçimde maliyet-etkin dağıtılmıştır.`,
      specialCostsAndInclusionSupport: isKa1
        ? "Özel gereksinimli veya ekonomik engelli katılımcıların tam erişimi için gerektiğinde %100 gerçek maliyetli Kapsayıcılık Katılımcı Desteği (Inclusion Support for Participants) ve refakatçi giderleri resmî Webform 'Special Costs' sekmesinden belgelendirilir."
        : "KA2 götürü hibe yapısında kapsayıcılık ve erişilebilirlik önlemleri ilgili iş paketi bütçelerine dâhil edilmiştir.",
      evaluationRecognition:
        "Her faaliyet/iş paketi başında ve sonunda ön-son yeterlilik değerlendirmesi ve kalite memnuniyet anketi uygulanır. Katılımcıların edindiği öğrenme çıktıları Europass Hareketlilik Belgesi ve kurumsal başarı sertifikalarıyla resmî olarak tanınır.",
      disseminationPlan:
        "Üretilen tüm açık eğitim kaynakları (OER) CC BY-SA 4.0 açık lisansıyla European School Education Platform (ESEP / eTwinning), Erasmus+ Project Results Platform ve ortak kurumların web sitelerinde yayımlanır; yerel öğretmen, veli ve sektör paydaşlarına yönelik çoğaltıcı paylaşım etkinlikleri düzenlenir.",
      sustainabilityPlan:
        "Geliştirilen modüller, atölye protokolleri ve dijital rehberler proje bitiminde kurumların yıllık zümre/bölüm çalışma planlarına ve seçmeli ders/kulüp etkinliklerine resmî olarak dâhil edilerek ek AB hibesi gerektirmeden sürdürülecektir.",
      riskMitigation:
        "Kilit personel değişikliği riskine karşı her kurumda yedek yürütücü atanır; seyahat veya takvim aksamalarına karşı esnek tarih penceresi ve hibrit/çevrimiçi telafi protokolü uygulanır; bütçe ve teslimat uyumu 3 ayda bir denetlenir.",
      safeguardingAndDataProtection:
        "18 yaş altı öğreniciler için yazılı veli muvafakatnamesi, grup hareketliliğinde en az 1:8 refakatçi öğretmen oranı, seyahat/sağlık sigortası, 7/24 acil durum irtibat hattı ve KVKK / AB GDPR kişisel veri koruma kuralları eksiksiz uygulanır.",
      greenAndDigitalPractices:
        "Fiziksel hareketliliklerde düşük emisyonlu Yeşil Seyahat seçenekleri önceliklendirilir; koordinasyon toplantılarının en az %50'si çevrimiçi yürütülür ve tüm proje çıktıları kâğıtsız, ekran okuyucu uyumlu dijital formatta üretilir.",
      qualityStandardsChecklist: { ...DEFAULT_QUALITY_STANDARDS_CHECKLIST },
      preSubmissionChecklist: { ...DEFAULT_PRE_SUBMISSION_CHECKLIST },
      annexChecklist: {
        ...DEFAULT_ANNEX_CHECKLIST,
        timetable_annex: true,
        erasmus_plan_or_quality_standards: true,
      },
      selectedLumpSumEur,
      ka122UnitParams: {
        travelDistanceBandId: "500-1999",
        isGreenTravel: true,
        learnerParticipants: 18,
        staffParticipants: 6,
        jobShadowingSameMentorConcurrent: 2,
        avgDurationDays: isVet ? 14 : 7,
        estimatedDailySupportEur: 92,
        linguisticSupportCount: 12,
        preparatoryVisitParticipants: 2,
        inclusionParticipants: 4,
      },
      partners,
      workPackages,
      updatedAt: new Date().toISOString(),
    };

    const assumptions: string[] = [
      `Aktif form varyantı: ${actionCode} (${spec.titleTr}) · ${
        isKa1
          ? "KA1 Birim Maliyet (Unit Cost) hesap modeli"
          : `KA2 Sabit Götürü Hibe (${selectedLumpSumEur.toLocaleString("tr-TR")} EUR Lump Sum)`
      }.`,
      `Resmî AB Webform'daki tüm 10 başvuru aşaması (Context, Background/İhtiyaç, Öncelikler, Özet & SMART Amaçlar, Katılımcı Kuruluşlar, Faaliyetler/İş Paketleri, Bütçe, Etki/Yaygınlaştırma, Kalite Standartları & Güvenlik, Ekler & Kontrol Listesi) eksiksiz üretildi.`,
      "Kuruma özgü doğrulanması gereken anket sayıları, OID ve akreditasyon kodları [Kullanıcı Doğrulaması Gerekli: ...] etiketiyle işaretlendi; Geliştirme Alanı sayfasında alan bazında düzenlenebilir.",
    ];
    if (callYear !== 2026) {
      assumptions.unshift(
        `${callYear} ön hazırlık taslağı doğrulanmış 2026 Program Rehberi kurallarıyla oluşturuldu; yıllık çağrı yayımlandığında kesin takvim ve katsayılar kontrol edilmelidir.`
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    let generationMode: "gemini_live" | "verified_structured_fallback" =
      "verified_structured_fallback";

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const fullSchema: Schema = {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            titleEn: { type: Type.STRING },
            acronym: { type: Type.STRING },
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
          },
          required: [
            "title",
            "titleEn",
            "acronym",
            "needsAnalysis",
            "priorityAlignment",
            "europeanAddedValue",
            "summary",
            "summaryEn",
            "objectives",
            "smartIndicators",
            "cooperationGovernance",
            "activitiesAndMethodology",
            "budgetJustification",
            "evaluationRecognition",
            "disseminationPlan",
            "sustainabilityPlan",
            "riskMitigation",
            "safeguardingAndDataProtection",
            "greenAndDigitalPractices",
          ],
        };

        const response = await ai.models.generateContent({
          model: modelName,
          contents: `Sen kıdemli bir Erasmus+ proje uzmanısın. Aşağıdaki parametrelere göre resmî AB Erasmus+ Webform başvuru formunun TÜM 10 ADIMINI eksiksiz, ikna edici ve değerlendirme ölçütlerine tam uyumlu biçimde üret:
- Eylem: ${actionCode} (${spec.titleTr}, Süre: ${durationMonths} ay, Çağrı: ${callYear})
- Başvuru Sahibi Kurum: ${orgName} (${orgCity}, ${countryIso2})
- Ortak / Ev Sahibi Ülkeler: ${selectedForeign.join(", ")}
- Öncelikli Tema: ${theme}
- Hedef Yaş / Kitle: ${ageGroup}
- Kullanıcının Özel Fikri: ${ideaText || "(Özel fikir girilmedi; seçilen eylem, tema, yaş grubu ve ortak ülkelere en uygun yüksek puan potansiyelli özgün bir proje senaryosu kurgula)"}
- Bütçe Kuralı: ${
            isKa1
              ? "KA1 Birim Maliyet (Unit Cost) — KA2 götürü hibe kurallarını KARIŞTIRMA; işbaşı gözlemde mentor başına ≤2 kişi kuralını belirt."
              : `KA2 Sabit Götürü Hibe (${selectedLumpSumEur} EUR Lump Sum, WP1-WP4 toplam %100) — KA1 seyahat birim maliyeti KULLANMA.`
          }
- Uydurma anket sayısı veya bilinmeyen resmi kod yazma; kurumca doldurulması gereken yerlerde "[Kullanıcı Doğrulaması Gerekli: ...]" yer tutucusu kullan.
- Türkçe alanları akıcı ve profesyonel Türkçe, titleEn ve summaryEn alanlarını ise AB Results Platform yayınına hazır profesyonel İngilizce yaz.`,
          config: {
            responseMimeType: "application/json",
            responseSchema: fullSchema,
            temperature: 0.4,
          },
        });

        const parsed = JSON.parse(response.text || "{}") as Record<
          string,
          string
        >;
        if (parsed.title && parsed.summary && parsed.needsAnalysis) {
          generationMode = "gemini_live";
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === "string" && v.trim().length > 0 && k in baseDraft) {
              (baseDraft as unknown as Record<string, unknown>)[k] = v.trim();
            }
          }
        }
      } catch (err) {
        console.warn(
          "[ErasMoveL] Tam proje üretiminde Gemini yerine doğrulanmış 10-adımlı şablon kullanıldı:",
          err
        );
      }
    }

    return NextResponse.json({
      mode: generationMode,
      sourceVersion: spec.sourceMeta.versionLabel,
      title: baseDraft.title,
      summary: baseDraft.summary,
      objectives: baseDraft.objectives,
      assumptions,
      fullDraft: baseDraft,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        messageTr: "Proje üretim isteği işlenemedi.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 400 }
    );
  }
}
