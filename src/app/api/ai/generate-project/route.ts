import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import {
  ActionCode,
  CallYear,
  getActionRuleSpec,
} from "@/lib/erasmus/rules";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";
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

interface LegacyGenerateBody {
  mode?: undefined | "legacy_quick";
  actionCode: ActionCode;
  callYear: CallYear;
  priorityTheme: string;
  targetAgeGroup: string;
  ideaPrompt: string;
  institutionName?: string;
  countryIso2?: string;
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
      const spec = getActionRuleSpec(actionCode, callYear);

      if (spec.sourceMeta.verificationState === "needs_official_verification") {
        return NextResponse.json(
          {
            error: "UNVERIFIED_CALL_YEAR",
            messageTr: `${callYear} çağrı yılı için resmî Program Rehberi ve Ulusal Ajans bütçe katsayıları henüz doğrulanmadı. Güvenlik ve doğruluk ilkesi gereği yapay zekâ yalnızca doğrulanmış çağrı kaynaklarıyla (2026) öneri üretebilir.`,
          },
          { status: 422 }
        );
      }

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
      const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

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
              const liveRes: ProposalWorkflowResponse = {
                status: "proposals_ready",
                mode: "gemini_live",
                sourceVersion: spec.sourceMeta.versionLabel,
                disclaimerTr:
                  "Bu öneriler doğrulanmış 2026 Program Rehberi bağlamında Gemini ile hazırlanmıştır. Mevcut metninizin üzerine otomatik yazılmaz; her bölümü inceleyip kabul edebilir veya düzenleyebilirsiniz.",
                assumptions: Array.isArray(parsed.assumptions)
                  ? parsed.assumptions
                  : [],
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

    // --- LEGACY QUICK-GENERATE MODE (/studyo uyumluluğu korunur) ---
    const legacy = body as LegacyGenerateBody;
    const actionCode: ActionCode = VALID_ACTIONS.includes(legacy.actionCode)
      ? legacy.actionCode
      : "KA122-SCH";
    const callYear: CallYear = legacy.callYear === 2027 ? 2027 : 2026;
    const spec = getActionRuleSpec(actionCode, callYear);

    if (spec.sourceMeta.verificationState === "needs_official_verification") {
      return NextResponse.json(
        {
          error: "UNVERIFIED_CALL_YEAR",
          messageTr: `${callYear} çağrı yılı için resmî Program Rehberi ve Ulusal Ajans bütçe katsayıları henüz doğrulanmadı. Güvenlik ve doğruluk ilkesi gereği yapay zekâ yalnızca doğrulanmış çağrı kaynaklarıyla (2026) proje taslağı üretebilir.`,
        },
        { status: 422 }
      );
    }

    const ideaText = (legacy.ideaPrompt || "").trim();
    if (ideaText.length > 2000) {
      return NextResponse.json(
        {
          error: "INPUT_TOO_LONG",
          messageTr:
            "Proje fikri en fazla 2000 karakter olabilir. Lütfen metni kısaltıp tekrar deneyin.",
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
      legacy.priorityTheme || "Çevre ve İklim Değişikliğiyle Mücadele"
    ).trim();
    const ageGroup = (legacy.targetAgeGroup || "15–18 Yaş").trim();
    const orgName = (legacy.institutionName || "Koordinatör Kurum").trim();
    const countryIso2 = (legacy.countryIso2 || "TR").trim().toUpperCase();

    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
          model: modelName,
          contents: `Erasmus+ ${spec.code} (${callYear}) için kısa taslak üret: Kurum ${orgName} (${countryIso2}), Tema ${theme}, Yaş ${ageGroup}, Fikir ${ideaText}. JSON: { "title": string, "summary": string, "objectives": string }`,
          config: {
            responseMimeType: "application/json",
            temperature: 0.4,
          },
        });
        const parsed = JSON.parse(response.text || "{}") as {
          title?: string;
          summary?: string;
          objectives?: string;
        };
        if (parsed.title && parsed.summary) {
          return NextResponse.json({
            mode: "gemini_live",
            sourceVersion: spec.sourceMeta.versionLabel,
            title: parsed.title,
            summary: parsed.summary,
            objectives: parsed.objectives || "",
          });
        }
      } catch {
        // Fallback below
      }
    }

    const cleanIdea =
      ideaText ||
      `${theme} odağında ${ageGroup} grubuna yönelik uygulamalı Avrupa eğitim iş birliği`;

    return NextResponse.json({
      mode: "verified_structured_fallback",
      sourceVersion: spec.sourceMeta.versionLabel,
      title: `${cleanIdea.slice(0, 68)} (${actionCode} · ${callYear})`,
      summary: `${orgName} (${countryIso2}) öncülüğünde, ${theme} önceliği doğrultusunda ${ageGroup} hedef kitlesi için tasarlanan bu ${actionCode} hazırlık taslağı, "${cleanIdea}" fikrini Avrupa düzeyinde ölçülebilir öğrenme çıktılarına dönüştürmeyi amaçlar.`,
      objectives: `1) ${ageGroup} katılımcıların ${theme} alanındaki temel yeterliliklerini ölçülebilir biçimde geliştirmek; 2) Uluslararası ortak kurumlarla açık erişimli (CC BY-SA) ders/atölye materyalleri üretmek; 3) Katılımcıların kazanımlarını Europass ve kurumsal gelişim planına entegre etmek.`,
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
