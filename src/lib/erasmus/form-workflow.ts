import {
  ActionCode,
  CallYear,
  CALL_SOURCES,
  getActionRuleSpec,
} from "./rules";
import {
  extractVerificationPlaceholders,
  ProjectPreparationDraft,
  runConsistencyChecks,
} from "./consistency";

export type FormSectionKey =
  | "call_context"
  | "needs_target_groups"
  | "relevance_eu_value"
  | "summary_smart_objectives"
  | "partnership_tasks"
  | "activities_work_packages"
  | "budget_mobility"
  | "impact_dissemination"
  | "risk_safety_inclusion"
  | "checklist_consolidation";

export type ExampleTargetKey =
  | FormSectionKey
  | "ai_intake"
  | "studio_action"
  | "studio_age"
  | "studio_theme"
  | "studio_participants"
  | "studio_custom_topic";

export const ALL_FORM_SECTION_KEYS: FormSectionKey[] = [
  "call_context",
  "needs_target_groups",
  "relevance_eu_value",
  "summary_smart_objectives",
  "partnership_tasks",
  "activities_work_packages",
  "budget_mobility",
  "impact_dissemination",
  "risk_safety_inclusion",
  "checklist_consolidation",
];

export type DraftNarrativeFieldKey =
  | "title"
  | "titleEn"
  | "acronym"
  | "accreditationCode"
  | "needsAnalysis"
  | "evidenceBaseline"
  | "participantProfile"
  | "barriersAndInclusion"
  | "consultedStakeholders"
  | "priorityAlignment"
  | "europeanAddedValue"
  | "summary"
  | "summaryEn"
  | "objectives"
  | "smartIndicators"
  | "cooperationGovernance"
  | "activitiesAndMethodology"
  | "budgetJustification"
  | "impact_combined"
  | "disseminationPlan"
  | "evaluationRecognition"
  | "sustainabilityPlan"
  | "riskMitigation"
  | "safeguardingAndDataProtection"
  | "greenAndDigitalPractices"
  | "applicantProfileAndExperience"
  | "specialCostsAndInclusionSupport";

export interface FormFieldMeta {
  key: keyof ProjectPreparationDraft;
  labelTr: string;
  portalFieldHintEn: string;
  required: boolean;
  minChars?: number;
  maxCharsHint?: number;
  verificationNoteTr?: string;
}

export interface FormStepSpec {
  stepNumber: number;
  key: FormSectionKey;
  titleTr: string;
  shortTitleTr: string;
  portalSectionEn: string;
  actionApplicabilityTr: string;
  fields: FormFieldMeta[];
}

export interface StepExampleContent {
  stepKey: ExampleTargetKey;
  titleTr: string;
  portalSectionEn: string;
  tanimTr: string;
  iyiOrnekTr: string;
  dikkatTr: string;
  kaynak: {
    guideTitle: string;
    callYear: CallYear;
    sectionRefTr: string;
    links: { label: string; url: string }[];
  };
}

export interface StepCompletenessItem {
  key: FormSectionKey;
  status: "complete" | "partial" | "empty" | "has_error";
  filledRequiredCount: number;
  totalRequiredCount: number;
  missingLabelsTr: string[];
  placeholderCount: number;
}

export const OFFICIAL_VERIFICATION_ITEMS: {
  id: string;
  labelTr: string;
  noteTr: string;
}[] = [
  {
    id: "oid_live_sync",
    labelTr: "Canlı OID & Yasal Temsilci Senkronizasyonu",
    noteTr:
      "ErasMoveL yalnızca OID biçimini (E + 8 rakam) denetler; kurumun yasal durumu ve PIC/OID kaydı EU Organisation Registration System üzerinden doğrulanmalıdır.",
  },
  {
    id: "exact_round_deadline",
    labelTr: "Kesin Çağrı Turu ve Kapanış Saati (CET / TRT)",
    noteTr:
      "Başvuru turunun son kapanış tarih ve saati (12:00 CET / Brüksel saati) seçilen Ulusal Ajansın ve yıllık çağrının resmî duyurusundan kontrol edilmelidir.",
  },
  {
    id: "na_daily_rates",
    labelTr: "Ulusal Ajans Günlük Bireysel Destek Tablosu (KA1)",
    noteTr:
      "KA122-SCH ve KA121-VET günlük bireysel destek tutarları Ulusal Ajans aralığı içinde belirlenir; kesin sözleşme tutarı canlı Webform hesaplayıcısında doğrulanmalıdır.",
  },
  {
    id: "webform_char_limits",
    labelTr: "Resmî Webform Metin Kutusu Karakter Sınırları",
    noteTr:
      "AB Webform alt alanları genellikle 500–3.000 karakter sınırı uygular; kopyalama öncesi canlı form sayacını doğrulayın.",
  },
];

export const ACTION_ANNEX_ITEMS: Record<
  ActionCode,
  { id: string; labelTr: string; required: boolean; noteTr: string }[]
> = {
  "KA122-SCH": [
    {
      id: "declaration_on_honour",
      labelTr: "Doğruluk Beyanı (Declaration on Honour · Okul Müdürü İmzalı)",
      required: true,
      noteTr: "Resmî Webform'dan indirilir, imzalanır ve PDF olarak Ekler bölümüne yüklenir.",
    },
    {
      id: "oid_registration_verified",
      labelTr: "Başvuru Sahibi Kurum OID Kaydı & Profil Bilgileri",
      required: true,
      noteTr: "EU Portal Organisation Registration sisteminde güncel olmalıdır.",
    },
    {
      id: "erasmus_plan_or_quality_standards",
      labelTr: "Erasmus Kalite Standartları Taahhüdü",
      required: true,
      noteTr: "Şeffaf seçim, hazırlık ve Europass belgelendirme esasları kabul edilir.",
    },
    {
      id: "timetable_annex",
      labelTr: "Hareketlilik Zaman Çizelgesi & Ev Sahibi Onay Yazışmaları",
      required: false,
      noteTr: "Başvuru formunda faaliyet tablolarıyla uyumlu tutulur.",
    },
  ],
  "KA121-VET": [
    {
      id: "declaration_on_honour",
      labelTr: "Doğruluk Beyanı (Declaration on Honour · Yasal Temsilci İmzalı)",
      required: true,
      noteTr: "Akredite kurumun yasal temsilcisi tarafından imzalanıp PDF yüklenir.",
    },
    {
      id: "erasmus_plan_or_quality_standards",
      labelTr: "Geçerli KA120-VET Akreditasyonu & Onaylı Erasmus Planı Uyumu",
      required: true,
      noteTr: "Yıllık hedefler onaylı Erasmus Planı hedeflerine bağlı olmalıdır.",
    },
    {
      id: "oid_registration_verified",
      labelTr: "Kurum OID Kaydı & Konsorsiyum Üye Yetkileri (Varsa)",
      required: true,
      noteTr: "Konsorsiyum başvurularında üye kuruluş onayları (Accession/Mandate) gerekir.",
    },
    {
      id: "timetable_annex",
      labelTr: "Staj & ErasmusPro İşletme Sözleşmesi Taslak Takvimi",
      required: false,
      noteTr: "Yıl içi hareketlilik takviminin gerçekçiliğini gösterir.",
    },
  ],
  "KA210-SCH": [
    {
      id: "declaration_on_honour",
      labelTr: "Doğruluk Beyanı (Declaration on Honour)",
      required: true,
      noteTr: "Koordinatör kurumun yasal temsilcisi imzalar.",
    },
    {
      id: "partner_mandates",
      labelTr: "Ortaklık Yetki Belgeleri (Accession / Mandate Letters · Tüm Ortaklar)",
      required: true,
      noteTr: "En az 2 farklı Program Ülkesindeki tüm ortaklarca imzalanmalıdır.",
    },
    {
      id: "oid_registration_verified",
      labelTr: "Tüm Ortakların Doğrulanmış OID Numaraları",
      required: true,
      noteTr: "Her ortak EU Login Organisation Registration kaydına sahip olmalıdır.",
    },
    {
      id: "timetable_annex",
      labelTr: "Faaliyet Takvimi & 30.000 / 60.000 EUR Götürü Hibe Gerekçesi",
      required: false,
      noteTr: "Faaliyetlerle sabit hibe tutarının orantısını doğrular.",
    },
  ],
  "KA210-YOU": [
    {
      id: "declaration_on_honour",
      labelTr: "Doğruluk Beyanı (Declaration on Honour)",
      required: true,
      noteTr: "Başvuru sahibi gençlik kuruluşu / grup temsilcisi imzalar.",
    },
    {
      id: "partner_mandates",
      labelTr: "Ortaklık Yetki Belgeleri (Mandates)",
      required: true,
      noteTr: "Tüm ortak kurumlar tarafından imzalanıp eklenir.",
    },
    {
      id: "oid_registration_verified",
      labelTr: "Tüm Ortakların OID Kayıtları",
      required: true,
      noteTr: "Kayıtlı olmayan gençlik grupları için Ulusal Ajans özel kılavuzu doğrulanmalıdır.",
    },
    {
      id: "timetable_annex",
      labelTr: "Gençlik Katılımı & Güvenlik Protokolü Notu",
      required: false,
      noteTr: "18 yaş altı katılımcılar varsa safeguarding kurallarını içerir.",
    },
  ],
  "KA220-SCH": [
    {
      id: "declaration_on_honour",
      labelTr: "Doğruluk Beyanı (Declaration on Honour)",
      required: true,
      noteTr: "Koordinatör yasal temsilcisi imzalar; kuruluş süresi (asgari 2 yıl kuralı) kontrol edilir.",
    },
    {
      id: "partner_mandates",
      labelTr: "Ortaklık Yetki Belgeleri (Mandate Letters · En az 3 Ülke Ortağı)",
      required: true,
      noteTr: "Tüm konsorsiyum ortakları imzalar ve Ekler kısmına yüklenir.",
    },
    {
      id: "oid_registration_verified",
      labelTr: "Konsorsiyum OID & Geçmiş Katılım Matrisi",
      required: true,
      noteTr: "Tüm ortakların OID, yasal durum ve geçmiş hibe bilgileri eşleşmelidir.",
    },
    {
      id: "timetable_annex",
      labelTr: "İş Paketleri Gantt Şeması & Kilit Personel Özgeçmiş Özeti",
      required: false,
      noteTr: "Türkiye Ulusal Ajansı ve AB değerlendirmesinde kalite puanını destekler.",
    },
  ],
};

export function getFormStepsForAction(
  actionCode: ActionCode,
  callYear: CallYear
): FormStepSpec[] {
  const spec = getActionRuleSpec(actionCode, callYear);
  const isKa1 = spec.keyAction === "KA1";
  const isAccreditedVet = actionCode === "KA121-VET";
  const isKa220 = actionCode === "KA220-SCH";

  return [
    {
      stepNumber: 1,
      key: "call_context",
      titleTr: "1. Çağrı ve Proje Bilgileri",
      shortTitleTr: "Çağrı & Kimlik",
      portalSectionEn: "Context",
      actionApplicabilityTr: isAccreditedVet
        ? "Akredite KA121-VET yıllık hibe talebi: KA120-VET akreditasyon kodu, başlangıç tarihi, süre (15–24 ay) ve Ulusal Ajans bilgileri zorunludur."
        : isKa1
        ? "Kısa dönemli KA122-SCH formu: Proje başlığı, Ulusal Ajans (TR01 vb.), başlangıç tarihi ve 6–18 ay süre sınırı denetlenir."
        : `${actionCode} İşbirliği Ortaklığı formu: Başlık (TR & EN), kısaltma (acronym), başlangıç tarihi, süre (${spec.durationMonths.min}–${spec.durationMonths.max} ay) ve çağrı turu tanımlanır.`,
      fields: [
        {
          key: "title",
          labelTr: "Proje Başlığı (Başvuru Dili)",
          portalFieldHintEn: "Project Title",
          required: true,
          minChars: 8,
          maxCharsHint: 250,
        },
        {
          key: "titleEn",
          labelTr: "Proje İngilizce Başlığı",
          portalFieldHintEn: "Project Title in English",
          required: !isAccreditedVet,
          minChars: 8,
          maxCharsHint: 250,
          verificationNoteTr:
            "KA220/KA210 ve KA122 formlarında İngilizce başlık AB yayını için zorunludur.",
        },
        {
          key: "acronym",
          labelTr: "Proje Kısaltması (Acronym)",
          portalFieldHintEn: "Project Acronym",
          required: isKa220,
          maxCharsHint: 24,
        },
        {
          key: "nationalAgencyCode",
          labelTr: "Başvuru Yapılan Ulusal Ajans Kodu",
          portalFieldHintEn: "National Agency of the Applicant Organisation",
          required: true,
        },
        {
          key: "applicationLanguage",
          labelTr: "Başvuru Formu Dili",
          portalFieldHintEn: "Language used to fill in the form",
          required: true,
        },
        {
          key: "durationMonths",
          labelTr: "Proje Süresi (Ay)",
          portalFieldHintEn: "Project Duration (months)",
          required: true,
        },
        ...(isAccreditedVet
          ? [
              {
                key: "accreditationCode" as const,
                labelTr: "KA120-VET Akreditasyon Kodu",
                portalFieldHintEn: "Accreditation Reference",
                required: true,
                minChars: 6,
                verificationNoteTr:
                  "Canlı EU Webforms sisteminde kayıtlı KA120-VET akreditasyon numarasıyla birebir eşleşmelidir.",
              },
            ]
          : []),
      ],
    },
    {
      stepNumber: 2,
      key: "needs_target_groups",
      titleTr: "2. İhtiyaç Analizi ve Hedef Gruplar",
      shortTitleTr: "İhtiyaç & Hedef Grup",
      portalSectionEn: isKa1
        ? "Background / Needs Analysis"
        : "Relevance — Needs Analysis & Target Groups",
      actionApplicabilityTr: isAccreditedVet
        ? "KA121-VET'te yıllık hedeflerin onaylı Erasmus Planındaki kurumsal ve sektörel beceri ihtiyaçlarıyla bağı özetlenir."
        : "Tanımlanan kurumsal/sektörel boşluk, dayanak kanıt (anket/veri), katılımcı profilleri, engeller ve danışılan paydaşlar somutlaştırılır.",
      fields: [
        {
          key: "applicantProfileAndExperience",
          labelTr: "Kurum Profili, Geçmiş Deneyim ve Kilit Personel",
          portalFieldHintEn: "Background — Organisation profile, past experience & key staff",
          required: true,
          minChars: 50,
          maxCharsHint: 2500,
        },
        {
          key: "needsAnalysis",
          labelTr: "Tespit Edilen İhtiyaç ve Sorun Alanı",
          portalFieldHintEn: "Identified needs & organisational challenges",
          required: true,
          minChars: 80,
          maxCharsHint: 3000,
        },
        {
          key: "evidenceBaseline",
          labelTr: "Kanıt / Mevcut Durum Verisi (Baseline)",
          portalFieldHintEn: "Evidence / internal survey / baseline data",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
        {
          key: "participantProfile",
          labelTr: "Hedef Gruplar ve Katılımcı Profili",
          portalFieldHintEn: "Target groups & participant numbers",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
        {
          key: "barriersAndInclusion",
          labelTr: "Katılım Engelleri ve Kapsayıcılık İhtiyaçları",
          portalFieldHintEn: "Fewer opportunities & inclusion barriers",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
        {
          key: "consultedStakeholders",
          labelTr: "İhtiyaç Analizinde Danışılan Paydaşlar",
          portalFieldHintEn: "Who was consulted in needs analysis",
          required: false,
          maxCharsHint: 1000,
        },
      ],
    },
    {
      stepNumber: 3,
      key: "relevance_eu_value",
      titleTr: "3. Uygunluk, Öncelikler ve Avrupa Katma Değeri",
      shortTitleTr: "Öncelik & AB Değeri",
      portalSectionEn: isAccreditedVet
        ? "Erasmus Plan Objectives Alignment"
        : "Relevance — Priorities & European Added Value",
      actionApplicabilityTr: isKa1
        ? "Seçilen yatay/sektörel önceliklerin okul/kurum gelişim planıyla bağlantısı ve yurt dışı öğrenme hareketliliğinin neden gerekli olduğu açıklanır."
        : "Yatay/sektörel Erasmus+ öncelikleriyle uyum ve projenin tek bir ülkede neden yapılamayacağı (ulusötesi katma değer) gerekçelendirilir.",
      fields: [
        {
          key: "priorityTheme",
          labelTr: "Birincil Erasmus+ Önceliği",
          portalFieldHintEn: "Horizontal / Sectoral Priority (Most relevant)",
          required: true,
          minChars: 5,
        },
        {
          key: "priorityAlignment",
          labelTr: "İhtiyaç ve Amaçların Önceliklerle Bağlantısı",
          portalFieldHintEn: "How project addresses selected priorities",
          required: true,
          minChars: 60,
          maxCharsHint: 2500,
        },
        {
          key: "europeanAddedValue",
          labelTr: "Avrupa Katma Değeri (Neden Ulusötesi İş Birliği?)",
          portalFieldHintEn: "European added value / need for transnational cooperation",
          required: true,
          minChars: 60,
          maxCharsHint: 2500,
        },
      ],
    },
    {
      stepNumber: 4,
      key: "summary_smart_objectives",
      titleTr: "4. Proje Özeti ve SMART Amaçlar",
      shortTitleTr: "Özet & SMART Amaç",
      portalSectionEn: "Project Summary & Project Objectives",
      actionApplicabilityTr:
        "Kısa proje özeti (hibe alırsa Erasmus+ Results Platform'da yayımlanır) ve temel değer–hedef değer–gösterge içeren SMART amaçlar yazılır.",
      fields: [
        {
          key: "summary",
          labelTr: "Kısa Proje Özeti (Başvuru Dili)",
          portalFieldHintEn: "Project Summary",
          required: true,
          minChars: 80,
          maxCharsHint: 2000,
        },
        {
          key: "summaryEn",
          labelTr: "Kısa Proje Özeti (İngilizce — Yayın Kopyası)",
          portalFieldHintEn: "Project Summary in English",
          required: !isAccreditedVet,
          maxCharsHint: 2000,
        },
        {
          key: "objectives",
          labelTr: "Proje Amaçları (SMART)",
          portalFieldHintEn: "Project Objectives",
          required: true,
          minChars: 80,
          maxCharsHint: 3000,
        },
        {
          key: "smartIndicators",
          labelTr: "Temel Değer, Hedef Değer ve Başarı Göstergeleri",
          portalFieldHintEn: "Baseline, target values and indicators",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
      ],
    },
    {
      stepNumber: 5,
      key: "partnership_tasks",
      titleTr: "5. Ortaklık ve Görev Dağılımı",
      shortTitleTr: "Ortaklık & Görevler",
      portalSectionEn: "Participating Organisations & Cooperation Arrangements",
      actionApplicabilityTr: isKa1
        ? `${actionCode} başvurusu tek başvuru sahibi kurumca yapılır; en az 1 yurt dışı ev sahibi (hosting) kurumun OID, ülke ve görev profili tanımlanır.`
        : `${actionCode} kapsamında en az ${spec.partnershipRule.minProgrammeCountries} Program Ülkesinden ${spec.partnershipRule.minOrganizations} tam ortak kurum, OID ve tamamlayıcı uzmanlık paylaşımı zorunludur.`,
      fields: [
        {
          key: "cooperationGovernance",
          labelTr: "Eşgüdüm, Karar Alma ve İletişim Düzenlemeleri",
          portalFieldHintEn: "Cooperation arrangements, decision-making & communication",
          required: true,
          minChars: 50,
          maxCharsHint: 2000,
        },
      ],
    },
    {
      stepNumber: 6,
      key: "activities_work_packages",
      titleTr: isKa1 ? "6. Hareketlilik Faaliyetleri (FA)" : "6. İş Paketleri (Work Packages)",
      shortTitleTr: isKa1 ? "Faaliyetler" : "İş Paketleri",
      portalSectionEn: isKa1 ? "Activities" : "Work Packages (Project Design & Implementation)",
      actionApplicabilityTr: isKa1
        ? "Her hareketlilik faaliyetinin sırası, ay aralığı, ev sahibi ülkesi, katılımcı türü, öğrenme çıktısı (Europass) ve kalite kontrolü belirtilir."
        : "WP1 (Yönetim) ve uygulama iş paketlerinin lider ortakları, tarih ayları, teslimatları, kalite kontrolleri ve %100 bütçe payları tanımlanır.",
      fields: [
        {
          key: "activitiesAndMethodology",
          labelTr: isKa1
            ? "Hareketlilik Faaliyetleri Akışı, Öğrenme Çıktıları ve Kalite Kontrolü"
            : "İş Paketleri Metodolojisi, Çıktılar ve Kalite Güvencesi",
          portalFieldHintEn: isKa1
            ? "Activities, learning outcomes & preparation"
            : "Methodology, deliverables & quality checks",
          required: true,
          minChars: 80,
          maxCharsHint: 3000,
        },
      ],
    },
    {
      stepNumber: 7,
      key: "budget_mobility",
      titleTr: "7. Bütçe ve Hareketlilik",
      shortTitleTr: "Bütçe Modeli",
      portalSectionEn: isKa1
        ? "Budget Summary (Unit Cost Calculator)"
        : "Budget Summary (Lump Sum Grant)",
      actionApplicabilityTr: isKa1
        ? `${actionCode} BİRİM MALİYET (Unit Cost) modelini kullanır: mesafe bandı, yeşil seyahat, günlük bireysel destek, dil desteği, kurumsal destek, hazırlık ziyareti ve kapsayıcılık ayrı hesaplanır.`
        : `${actionCode} GÖTÜRÜ HİBE (Lump Sum) modelini kullanır: Yalnızca ${spec.lumpSumTiersEur
            ?.map((t) => `${t.toLocaleString("tr-TR")} EUR`)
            .join(" / ")} paketlerinden biri seçilir; KA1 seyahat birim maliyeti uygulanmaz.`,
      fields: [
        {
          key: "budgetJustification",
          labelTr: "Bütçe Varsayımları ve Maliyet-Etkinlik Gerekçesi",
          portalFieldHintEn: "Budget narrative & cost-effectiveness justification",
          required: true,
          minChars: 60,
          maxCharsHint: 2000,
          verificationNoteTr: isKa1
            ? "Günlük bireysel destek tutarları Ulusal Ajans tablosu ve canlı Webform hesaplayıcısı üzerinden doğrulanmalıdır."
            : "İş paketleri pay toplamı %100 olmalı ve KA220-SCH'de yönetim paketi (WP1) makul (%20 altı önerilir) tutulmalıdır.",
        },
        ...(isKa1
          ? [
              {
                key: "specialCostsAndInclusionSupport" as const,
                labelTr:
                  "Özel Maliyetler: Kapsayıcılık Katılımcı Desteği ve İstisnai Maliyetler",
                portalFieldHintEn:
                  "Special Costs — Inclusion Support for Participants & Exceptional Costs",
                required: false,
                maxCharsHint: 1500,
              },
            ]
          : []),
      ],
    },
    {
      stepNumber: 8,
      key: "impact_dissemination",
      titleTr: "8. Etki, Değerlendirme ve Yaygınlaştırma",
      shortTitleTr: "Etki & Yaygınlaştırma",
      portalSectionEn: isKa1 ? "Follow-up" : "Impact",
      actionApplicabilityTr:
        "Etki ölçüm göstergeleri, hedef kitleler, açık erişimli çıktılar (OER / CC BY-SA), ESEP / Results Platform kanalları ve hibe sonrası sürdürülebilirlik planlanır.",
      fields: [
        {
          key: "evaluationRecognition",
          labelTr: "Değerlendirme Ölçütleri ve Öğrenme Çıktılarının Tanınması",
          portalFieldHintEn: "Evaluation measures & recognition (Europass)",
          required: true,
          minChars: 50,
          maxCharsHint: 2000,
        },
        {
          key: "disseminationPlan",
          labelTr: "Yaygınlaştırma Planı, Açık Çıktılar ve İletişim Kanalları",
          portalFieldHintEn: "Sharing project results & open educational resources",
          required: true,
          minChars: 70,
          maxCharsHint: 2500,
        },
        {
          key: "sustainabilityPlan",
          labelTr: "Hibe Sonrası Sürdürülebilirlik ve Kurumsal Kalıcılık",
          portalFieldHintEn: "Long-term sustainability after EU funding ends",
          required: true,
          minChars: 70,
          maxCharsHint: 2500,
        },
      ],
    },
    {
      stepNumber: 9,
      key: "risk_safety_inclusion",
      titleTr: "9. Risk, Güvenlik ve Kapsayıcılık",
      shortTitleTr: "Risk & Güvenlik",
      portalSectionEn: "Quality Standards, Risk Management & Safeguarding",
      actionApplicabilityTr:
        "Katılımcı güvenliği (18 yaş altı / staj iş güvenliği), KVKK/GDPR veri koruma, pratik risk azaltma, erişilebilirlik ve yeşil/dijital uygulamalar belgelenir.",
      fields: [
        {
          key: "riskMitigation",
          labelTr: "Risk Matrisi ve Pratik Azaltma Önlemleri",
          portalFieldHintEn: "Risk management & contingency measures",
          required: true,
          minChars: 60,
          maxCharsHint: 2000,
        },
        {
          key: "safeguardingAndDataProtection",
          labelTr: "Katılımcı Güvenliği (Safeguarding) ve KVKK/GDPR",
          portalFieldHintEn: "Protection & safety of participants, data privacy",
          required: true,
          minChars: 50,
          maxCharsHint: 1500,
        },
        {
          key: "greenAndDigitalPractices",
          labelTr: "Yeşil Seyahat, Erişilebilirlik ve Dijital Uygulamalar",
          portalFieldHintEn: "Environmental sustainability & digital inclusion",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
      ],
    },
    {
      stepNumber: 10,
      key: "checklist_consolidation",
      titleTr: "10. Kontrol, Birleştirme ve Başvuruya Hazırlık",
      shortTitleTr: "Kontrol & Dışa Aktar",
      portalSectionEn: "Checklist, Annexes & Declaration on Honour",
      actionApplicabilityTr:
        "Tüm tutarlılık denetimleri, açık doğrulama yer tutucuları, zorunlu ekler (Doğruluk Beyanı, Yetki Belgeleri) ve belge dışa aktarımı burada tamamlanır. Resmî gönderim yalnızca EU Portal üzerinden kullanıcı tarafından yapılır.",
      fields: [],
    },
  ];
}

export function evaluateStepCompleteness(draft: ProjectPreparationDraft): {
  steps: StepCompletenessItem[];
  overallPct: number;
  unresolvedPlaceholders: { fieldKey: string; placeholder: string }[];
} {
  const stepSpecs = getFormStepsForAction(draft.actionCode, draft.callYear);
  const consistency = runConsistencyChecks(draft);
  const hasAnyError = consistency.some((c) => c.severity === "error");
  const allPlaceholders = extractVerificationPlaceholders(draft);
  const annexList = ACTION_ANNEX_ITEMS[draft.actionCode];

  let totalReq = 0;
  let totalDone = 0;

  const steps: StepCompletenessItem[] = stepSpecs.map((step) => {
    const missingLabelsTr: string[] = [];
    let stepReq = 0;
    let stepDone = 0;
    let stepPlaceholderCount = 0;

    for (const f of step.fields) {
      const raw = draft[f.key];
      const strVal = typeof raw === "string" ? raw.trim() : String(raw ?? "");
      if (typeof raw === "string") {
        stepPlaceholderCount += allPlaceholders.filter(
          (p) => p.fieldKey === String(f.key)
        ).length;
      }

      if (f.required) {
        stepReq += 1;
        const minLen = f.minChars ?? 1;
        const ok =
          typeof raw === "number"
            ? raw > 0
            : strVal.length >= minLen;
        if (ok) {
          stepDone += 1;
        } else {
          missingLabelsTr.push(f.labelTr);
        }
      }
    }

    if (step.key === "partnership_tasks") {
      stepReq += 1;
      const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
      const partnerOk =
        draft.partners.length >= spec.partnershipRule.minOrganizations &&
        draft.partners.some((p) => p.role === "applicant_coordinator");
      if (partnerOk) stepDone += 1;
      else missingLabelsTr.push("Ortaklık / Ev Sahibi Kurum listesi");
    }

    if (step.key === "activities_work_packages") {
      stepReq += 1;
      if (draft.workPackages.length > 0) stepDone += 1;
      else missingLabelsTr.push("En az 1 faaliyet / iş paketi");
    }

    if (step.key === "checklist_consolidation") {
      const reqAnnexes = annexList.filter((a) => a.required);
      stepReq += reqAnnexes.length;
      for (const a of reqAnnexes) {
        if (draft.annexChecklist?.[a.id]) {
          stepDone += 1;
        } else {
          missingLabelsTr.push(a.labelTr);
        }
      }
    }

    totalReq += stepReq;
    totalDone += stepDone;

    let stepHasError = false;
    if (
      step.key === "call_context" &&
      consistency.some(
        (c) =>
          c.severity === "error" &&
          (c.id === "duration-bounds" || c.id === "ka121-accreditation-missing")
      )
    ) {
      stepHasError = true;
    }
    if (
      step.key === "partnership_tasks" &&
      consistency.some(
        (c) =>
          c.severity === "error" &&
          c.categoryTr === "Ülke & Ortaklık Uygunluğu"
      )
    ) {
      stepHasError = true;
    }
    if (
      step.key === "activities_work_packages" &&
      consistency.some(
        (c) =>
          c.severity === "error" &&
          (c.id === "wp-timeline-mismatch" || c.id === "ka1-job-shadowing-2026")
      )
    ) {
      stepHasError = true;
    }
    if (
      step.key === "budget_mobility" &&
      consistency.some(
        (c) =>
          c.severity === "error" && c.categoryTr === "Bütçe & Hibe Yöntemi"
      )
    ) {
      stepHasError = true;
    }
    if (step.key === "checklist_consolidation" && hasAnyError) {
      stepHasError = true;
    }

    const status: StepCompletenessItem["status"] = stepHasError
      ? "has_error"
      : stepDone === stepReq && stepReq > 0
      ? "complete"
      : stepDone > 0
      ? "partial"
      : "empty";

    return {
      key: step.key,
      status,
      filledRequiredCount: stepDone,
      totalRequiredCount: stepReq,
      missingLabelsTr,
      placeholderCount: stepPlaceholderCount,
    };
  });

  const overallPct = Math.round((totalDone / Math.max(1, totalReq)) * 100);
  return {
    steps,
    overallPct,
    unresolvedPlaceholders: allPlaceholders,
  };
}

export function getStepExampleContent(
  stepKey: ExampleTargetKey,
  actionCode: ActionCode,
  callYear: CallYear
): StepExampleContent {
  const spec = getActionRuleSpec(actionCode, callYear);
  const src = CALL_SOURCES[callYear];
  const links = [
    { label: "Erasmus+ Programme Guide", url: src.sourceUrl },
    { label: "Türkiye Ulusal Ajansı (ua.gov.tr)", url: src.nationalAgencyUrl },
    {
      label: "AB Erasmus+ Webforms Portalı",
      url: "https://webgate.ec.europa.eu/erasmus-esc",
    },
  ];
  const commonSource = {
    guideTitle: src.versionLabel,
    callYear,
    links,
  };

  if (stepKey === "studio_action") {
    return {
      stepKey,
      titleTr: "Aşama 1 · Erasmus+ Eylem Türü (Proje Şekli) Seçimi",
      portalSectionEn: "Opportunities -> Erasmus+ -> Action Type (KA1 / KA2)",
      tanimTr:
        "Resmî AB Başvuru Portalında (webgate.ec.europa.eu/erasmus-esc) formu açmadan önce seçilen ana eylem kodudur. KA122/KA121 bireysel öğrenci ve personel hareketliliğini (birim maliyet bütçeli), KA210/KA220 ise en az 2 veya 3 farklı ülkenin birlikte ortak eğitim çıktısı ürettiği ortaklık projelerini (sabit götürü hibeli) kapsar.",
      iyiOrnekTr:
        "Örnek Senaryo: Okulunuz daha önce akredite değilse ve 15 öğrenci + 4 öğretmeni İtalya/İspanya'daki okullara kısa dönem öğrenme ve işbaşı gözleme götürmek istiyorsa 'KA122-SCH' seçilir. Eğer 3 ülkeden okulla ortak yeni bir dijital/yeşil ders modülü geliştirip tüm Avrupa'ya yaymak istiyorsanız 'KA220-SCH' seçilir.",
      dikkatTr:
        "KA121-VET yalnızca geçerli KA120-VET akreditasyonu olan kurumlar içindir. Yeni başlayan veya küçük bütçeli STK/okul ortaklıkları için KA210 (30.000 veya 60.000 EUR) en uygun başlangıç formudur.",
      kaynak: {
        ...commonSource,
        sectionRefTr: "Erasmus+ Programme Guide — Part B (KA1 vs KA2 Eylem Seçimi)",
      },
    };
  }

  if (stepKey === "studio_age") {
    return {
      stepKey,
      titleTr: "Aşama 2 · Hedef Yaş Grubu ve Katılımcı Profili",
      portalSectionEn: "Target Groups & Participant Profiles",
      tanimTr:
        "Proje faaliyetlerine doğrudan katılacak öğrenici, genç veya eğitim personelinin yaş ve kademe profilini belirler. Bu seçim resmî formdaki refakatçi zorunluluğunu (18 yaş altı safeguarding), pedagojik metodolojiyi ve faaliyet türlerini doğrudan etkiler.",
      iyiOrnekTr:
        "Örnek Senaryo: '15–18 Yaş' seçildiğinde lise kademesi öğrencileri için 5–10 günlük grup hareketliliği, veli muvafakatnamesi ve her öğrenci grubuna refakatçi öğretmen planı otomatik olarak güvenlik ve faaliyet kurgusuna dâhil edilir.",
      dikkatTr:
        "Seçilen yaş grubu ile eylem sektörü uyumlu olmalıdır (örneğin KA210-YOU gençlik projelerinde 13–30 yaş gençler ve gençlik çalışanları; SCH projelerinde okul öğrencileri ve öğretmenler hedeflenir).",
      kaynak: {
        ...commonSource,
        sectionRefTr: `${actionCode} · Katılımcı Uygunluğu ve Safeguarding Kuralları`,
      },
    };
  }

  if (stepKey === "studio_theme") {
    return {
      stepKey,
      titleTr: "Aşama 3 · Öncelikli Tema ve Çağrı Yılı Uyumu",
      portalSectionEn: "Context & Relevance — Horizontal / Sectoral Priorities",
      tanimTr:
        "Her Erasmus+ başvurusu en az bir yatay öncelik (Kapsayıcılık ve Çeşitlilik, Çevre ve İklim Değişikliğiyle Mücadele, Dijital Dönüşüm, Demokratik Katılım) veya sektörel öncelikle ilişkilendirilmek zorundadır. Değerlendirme puanının 30 puanlık 'Uygunluk (Relevance)' bölümü bu eşleşmeye dayanır.",
      iyiOrnekTr:
        "Örnek Senaryo: 'Yeşil Dönüşüm & İklim (2026)' seçildiğinde yalnızca konu çevre olmaz; aynı zamanda fiziksel seyahatlerde tren/otobüs tabanlı 'Yeşil Seyahat' tercihi ve kâğıtsız dijital çıktı üretimi de projenin uygulama adımlarına işlenir.",
      dikkatTr:
        "2027 ve 2028+ ön hazırlık taslaklarında 2026 doğrulanmış Program Rehberi kuralları temel alınır; kesin yıllık çağrı takvimi yayımlandığında Ulusal Ajans duyurusundan kontrol edilmelidir.",
      kaynak: {
        ...commonSource,
        sectionRefTr: `Erasmus+ ${callYear} Yatay ve Sektörel Öncelikler`,
      },
    };
  }

  if (stepKey === "studio_participants") {
    return {
      stepKey,
      titleTr: "Katılımcı Ekip ve Ortak Ülke Dağılımı",
      portalSectionEn: "Participating Organisations & Project Team",
      tanimTr:
        "Projede görev alacak koordinatör, öğretmen, uzman ve yabancı ortak ülke temsilcilerini tanımlar. Eklediğiniz ülke kodları (örn. IT, ES, PL, DE) yapay zekâ tam proje üretirken resmî formun 5. adımındaki 'Katılımcı Kuruluşlar (Participating Organisations)' tablosuna otomatik aktarılır.",
      iyiOrnekTr:
        "Örnek Senaryo: Türkiye koordinatörlüğünde İtalya (IT), İspanya (ES) ve Polonya (PL) ekip üyeleri eklendiğinde; KA220-SCH için 4 ülkeli tam ortaklık konsorsiyumu ve WP1–WP4 liderlik dağılımı otomatik kurulur.",
      dikkatTr:
        "KA210 için en az 2 farklı Program Ülkesi, KA220 için en az 3 farklı Program Ülkesi ortağı zorunludur. KA122/KA121'de ise başvuru tek kurumca yapılır, yabancı kurumlar 'Ev Sahibi (Hosting Organisation)' rolündedir.",
      kaynak: {
        ...commonSource,
        sectionRefTr: `${actionCode} · Participating Organisations Uygunluk Kriterleri`,
      },
    };
  }

  if (stepKey === "studio_custom_topic") {
    return {
      stepKey,
      titleTr: "Özel Proje Konusu ve Kurumsal İhtiyaç Girdisi",
      portalSectionEn: "Project Idea & Institutional Background",
      tanimTr:
        "Kendi proje fikrinizi yazmak istediğinizde bu anahtarı açarak okulunuzun/kurumunuzun somut sorununu, hedefini ve planladığınız çıktıyı belirtebilirsiniz. Kapalı bırakırsanız yapay zekâ seçtiğiniz eylem kodu, yaş grubu, tema ve ortak ülkelere uygun uçtan uca özgün bir proje senaryosu kurgular.",
      iyiOrnekTr:
        "Örnek Senaryo: 'Okulumuzda 9. ve 10. sınıf öğrencilerinde yapay zekâ araçlarını ödevlerde etik ve doğrulamalı kullanma becerisi düşük. 3 ortak okulla açık kaynaklı YZ Etik Rehberi ve öğrenci doğrulama atölyeleri kurmak istiyoruz.'",
      dikkatTr:
        "Üretilen tam proje taslağı önce ara inceleme panelinde tüm 10 resmî başvuru adımıyla gösterilir; düzenleme için ayrı Geliştirme Alanı sayfasına yönlendirilirsiniz.",
      kaynak: {
        ...commonSource,
        sectionRefTr: `${actionCode} · Proje Tasarımı ve İhtiyaç Analizi`,
      },
    };
  }

  if (stepKey === "ai_intake") {
    return {
      stepKey,
      titleTr: "Yapay Zeka Bağlam Toplama ve Taslak Önerisi",
      portalSectionEn: "AI Guided Drafting & Verification",
      tanimTr:
        "Bu adım, yapay zekânın kurumunuza özel olmayan verileri uydurmasını önlemek için önce temel proje bağlamınızı toplar. Üretilen metinler doğrudan formunuza yazılmaz; her bölüm için ayrı bir 'Taslak Önerisi' olarak sunulur ve onayladığınızda aktarılır.",
      iyiOrnekTr:
        actionCode === "KA121-VET"
          ? "İyi girdi: 'Elektrik-Elektronik ve Yenilenebilir Enerji alanı 11. sınıf 18 öğrenci için Almanya ve İspanya işletmelerinde 21 günlük staj; 4 alan öğretmeni için 5 günlük işbaşı gözlem. Onaylı KA120-VET Erasmus Planı Hedef 2 ile uyumlu.'"
          : actionCode === "KA210-YOU"
          ? "İyi girdi: 'Belediye gençlik merkezimiz ve Finlandiya'daki gençlik STK'sı ile 16–22 yaş arası daha az imkânlı 40 gencin yerel karar alma mekanizmalarına katılımı; 15 ay, 60.000 EUR sabit hibe.'"
          : "İyi girdi: 'Lisemizde 15–18 yaş grubunda çevre okuryazarlığını ölçmek için 2025 anketinde %74 uygulama eksiği bulduk. İtalya ve İspanya okullarıyla sıfır atık laboratuvarı ve 48 öğretmen/öğrenci hareketliliği planlıyoruz.'",
      dikkatTr:
        "Tek cümlelik 'Güzel bir yeşil proje yapalım' gibi girdiler genel ve düşük puanlı çıktılar doğurur. Üretilen taslaklardaki [Kullanıcı Doğrulaması Gerekli: ...] etiketlerini kendi kurum verilerinizle değiştirmeden başvuruya geçmeyin.",
      kaynak: {
        ...commonSource,
        sectionRefTr: `${actionCode} · Program Rehberi Genel Hazırlık İlkeleri`,
      },
    };
  }

  const examplesByStep: Record<FormSectionKey, Omit<StepExampleContent, "kaynak" | "stepKey">> = {
    call_context: {
      titleTr: "1. Çağrı ve Proje Bilgileri",
      portalSectionEn: "Context",
      tanimTr:
        "Resmî Webform'un ilk ekranıdır. Projenin hangi sektörde, hangi Ulusal Ajans koduna (örn. TR01), hangi dilde, ne zaman başlayacağını ve eylem türüne göre izin verilen toplam süreyi sabitler.",
      iyiOrnekTr:
        actionCode === "KA121-VET"
          ? "Başlık: 'Mesleki Eğitimde Yeşil Enerji ve Otomasyon Staj Hareketliliği' · Akreditasyon: 2024-1-TR01-KA120-VET-000XXXXXX · Ulusal Ajans: TR01 · Başlangıç: 01.06.2026 · Süre: 15 ay."
          : actionCode === "KA220-SCH"
          ? "Başlık (TR/EN): 'GreenLab Europe: Zero-Waste School Labs and Climate Data Literacy' · Kısaltma: GREENLAB · Ulusal Ajans: TR01 · Dil: TR · Süre: 24 ay (12–36 ay aralığında)."
          : `${actionCode} için net başlık (hem Türkçe hem İngilizce), doğru Ulusal Ajans kodu (TR01), gerçekçi başlangıç tarihi ve ${spec.durationMonths.min}–${spec.durationMonths.max} ay sınırı içinde süre seçimi.`,
      dikkatTr:
        "KA122-SCH (6–18 ay) ile KA220-SCH (12–36 ay) veya KA121-VET (15–24 ay) süre sınırlarını karıştırmayın. Başvuru turunun kesin kapanış saatini (12:00 CET) Ulusal Ajans takviminden doğrulayın.",
    },
    needs_target_groups: {
      titleTr: "2. İhtiyaç Analizi ve Hedef Gruplar",
      portalSectionEn:
        spec.keyAction === "KA1"
          ? "Background / Needs Analysis"
          : "Relevance — Needs Analysis & Target Groups",
      tanimTr:
        "Değerlendiricilerin en yüksek ağırlık verdiği bölümlerden biridir. Kurumunuzdaki somut eksikliği, bu eksikliği gösteren kanıtı (anket, ders başarısı, sektör raporu), hedef kitleyi, katılım engellerini ve danışılan paydaşları ister.",
      iyiOrnekTr:
        actionCode === "KA121-VET"
          ? "2025 yılı mezun izleme raporumuza göre (n=140) yenilenebilir enerji alanı öğrencilerinin %68'i akıllı şebeke bakım ekipmanlarında uygulamalı deneyim eksikliği yaşamaktadır. 18 kısa dönem + 4 ErasmusPro öğrencisinin 6'sı kırsal ulaşım/ekonomik engel taşıyan bireylerden seçilecektir."
          : "Okulumuzda 2026 bahar döneminde yapılan taramada (n=310 öğrenci, 34 öğretmen) öğretmenlerin %71'i dijital ölçüm ve iklim verisi okuryazarlığında uygulamalı rehber materyal eksikliği bildirmiştir. Zümre kurulları ve okul meclisine danışılmıştır.",
      dikkatTr:
        "'Dünyada iklim krizi var, Erasmus da faydalıdır' gibi kurumunuza dayanmayan genel ifadeler zayıf puan alır. Kanıt verisi yoksa uydurmayın; okul anketi veya zümre tutanağı referansı ekleyin.",
    },
    relevance_eu_value: {
      titleTr: "3. Uygunluk, Öncelikler ve Avrupa Katma Değeri",
      portalSectionEn:
        actionCode === "KA121-VET"
          ? "Erasmus Plan Objectives"
          : "Relevance — Priorities & European Added Value",
      tanimTr:
        "Seçilen yatay (Kapsayıcılık, Yeşil Dönüşüm, Dijital Dönüşüm, Demokratik Katılım) veya sektörel Erasmus+ önceliklerinin projenizle nasıl doğrudan ilişkilendiğini ve uluslararası boyutun neden zorunlu olduğunu açıklar.",
      iyiOrnekTr:
        spec.keyAction === "KA1"
          ? "Yurt dışı işbaşı gözlem ve öğrenci hareketliliği sayesinde okulumuz tek başına yerel düzeyde ulaşamayacağı Avrupa yeşil okul laboratuvarı modellerini doğrudan sınıf içi uygulamaya taşıyacaktır."
          : "Çözüm yalnızca Türkiye'de geliştirilemez; çünkü 4 farklı iklim ve atık yönetimi sistemine sahip ortak okulun karşılaştırmalı veri protokolü üretmesi hem pedagojik geçerliliği hem de AB ölçeğinde yaygınlaşabilirliği sağlar.",
      dikkatTr:
        "Seçtiğiniz tüm öncelikleri yalnızca isim olarak sıralamak yetmez; her bir önceliğin hangi faaliyet veya iş paketi çıktısıyla karşılandığını kanıtlayın.",
    },
    summary_smart_objectives: {
      titleTr: "4. Proje Özeti ve SMART Amaçlar",
      portalSectionEn: "Project Summary & Project Objectives",
      tanimTr:
        "Özet alanı, projeniz kabul edilirse Erasmus+ Project Results Platform'da herkese açık yayımlanır. Amaçlar bölümü ise faaliyet listesi değil; somut, ölçülebilir, ulaşılabilir, ilgili ve zamana bağlı (SMART) kurumsal/eğitsel değişim hedefleri ister.",
      iyiOrnekTr:
        "Amaç 1: 18 ay içinde en az 35 öğretmenin yeşil STEM dijital ölçme araçlarını kullanma yeterliliğini ön-son değerlendirmede en az %40 artırmak ve 4 okulda haftalık 2 saat uygulamalı modüle entegre etmek.",
      dikkatTr:
        "Sık yapılan hata: '5 öğretmeni İspanya'ya kursa göndermek' bir AMAÇ değil FAALİYETTİR. Önce hangi yetkinliğin veya kurumsal değişimin hedeflendiğini yazın.",
    },
    partnership_tasks: {
      titleTr: "5. Ortaklık ve Görev Dağılımı",
      portalSectionEn: "Participating Organisations & Cooperation Arrangements",
      tanimTr:
        spec.keyAction === "KA1"
          ? "KA1 başvurularında başvuru sahibi tek kurumdur; ancak yurt dışı ev sahibi kurum(lar)ın profili, OID numarası, uzmanlığı ve karşılıklı öğrenme sözleşmesi düzenlemeleri tanımlanır."
          : `KA2 ortaklıklarında en az ${spec.partnershipRule.minProgrammeCountries} Program Ülkesinden ${spec.partnershipRule.minOrganizations} kurumun neden seçildiği, tamamlayıcı uzmanlıkları, iletişim sıklığı ve ortak karar alma düzeni sorulur.`,
      iyiOrnekTr:
        spec.keyAction === "KA1"
          ? "Başvuru sahibi Atatürk Anadolu Lisesi tüm seçim ve sözleşmeleri yönetir; Bologna Galileo Lisesi laboratuvar ev sahipliği, Barcelona IES Joan Miró ise öğretmen işbaşı gözlemi (mentor başına azami 2 öğretmen) sağlar."
          : "Koordinatör (TR) yönetim ve kalite güvencesini (WP1), teknik uzman ortak (IT) laboratuvar protokolünü (WP2), dijital eğitim ortağı (ES) pilot uygulamayı (WP3) ve ekoloji okulu (PL) yaygınlaştırmayı (WP4) üstlenir; ayda 1 çevrimiçi yönetim toplantısı yapılır.",
      dikkatTr:
        "KA210 (en az 2 Program Ülkesi / 2 kurum) ve KA220 (en az 3 Program Ülkesi / 3 kurum) asgarilerine dikkat edin. Tüm ortakların geçerli OID kodunu (E + 8 rakam) canlı EU Portal üzerinden doğrulayın.",
    },
    activities_work_packages: {
      titleTr:
        spec.keyAction === "KA1"
          ? "6. Hareketlilik Faaliyetleri (FA)"
          : "6. İş Paketleri (Work Packages)",
      portalSectionEn:
        spec.keyAction === "KA1"
          ? "Activities"
          : "Work Packages (Project Design & Implementation)",
      tanimTr:
        spec.keyAction === "KA1"
          ? "Her hareketlilik türünün tarih aralığı, hedef sayısı, süresi, öğrenme çıktıları, katılımcı seçim şeffaflığı ve hazırlık/izleme adımları girilir."
          : "Götürü usul (lump sum) KA2 projelerinde WP1 Yönetim + uygulama iş paketleri oluşturulur; her birinin tarihleri, lider ortağı, somut teslimatları (deliverables), nicel göstergeleri ve bütçe payı tanımlanır.",
      iyiOrnekTr:
        actionCode === "KA122-SCH"
          ? "FA1: Hazırlık ve OLS (Ay 1–3); FA2: 18 öğrenci grup hareketliliği (7 gün, İtalya) + 4 öğretmen işbaşı gözlemi (5 gün, İspanya, mentor başına 2 kişi); FA3: Europass belgelendirme ve okul içi aktarım (Ay 9–12)."
          : actionCode === "KA121-VET"
          ? "FA1: 16 VET öğrenici kısa dönem stajı (21 gün) + 4 ErasmusPro (90 gün) işletme stajı; FA2: 6 teknik öğretmen işbaşı gözlemi ve müfredat güncelleme çalıştayı."
          : "WP1 Yönetim (%15, Ay 1–24); WP2 Sıfır Atık Modül Tasarımı (%35, Ay 2–12, 6 açık lisanslı ders kitabı); WP3 Pilot Test (%30, Ay 10–20, ≥120 öğrenci); WP4 Yaygınlaştırma (%20, Ay 16–24, 4 yerel çalıştay).",
      dikkatTr:
        "2026 KA122/KA121 kuralı: Aynı ev sahibi kurumda aynı mentoru aynı anda en fazla 2 personel işbaşı gözlemde bulunabilir. Her faaliyet mutlaka Adım 4'teki amaçlarla eşleşmelidir.",
    },
    budget_mobility: {
      titleTr: "7. Bütçe ve Hareketlilik",
      portalSectionEn:
        spec.keyAction === "KA1"
          ? "Budget Summary (Unit Cost)"
          : "Budget Summary (Lump Sum)",
      tanimTr:
        spec.keyAction === "KA1"
          ? "KA1 eylemlerinde seyahat (EC Distance Calculator mesafe bandı + yeşil seyahat), günlük bireysel destek, kurumsal destek, hazırlık ziyareti, dil desteği ve kapsayıcılık desteği birim maliyetlerle hesaplanır."
          : `KA2 eylemlerinde seyahat veya günlük birim maliyet hesabı yapılmaz; sabit götürü hibe paketlerinden biri (${spec.lumpSumTiersEur?.map((x) => `${x.toLocaleString("tr-TR")} EUR`).join(" / ")}) seçilir ve iş paketlerine %100 olarak paylaştırılır.`,
      iyiOrnekTr:
        spec.keyAction === "KA1"
          ? "500–1999 km bandında 20 katılımcı için yeşil seyahat (417 EUR) seçilerek karbon ayak izi azaltılır (+2 ek seyahat günü); tüm varsayımlar ve Ulusal Ajans günlük oran kontrol notu bütçe gerekçesine yazılır."
          : `${actionCode} kapsamında ${spec.lumpSumTiersEur?.[0].toLocaleString("tr-TR")} EUR götürü hibe; WP1 Yönetim (%15), WP2 Geliştirme (%40), WP3 Pilot Uygulama (%25) ve WP4 Yaygınlaştırma (%20) arasında somut teslimatlara orantılı bölüştürülür.`,
      dikkatTr:
        "KA1 birim maliyet hesabını KA2 projelerine ASLA uygulamayın. KA220 projelerinde WP1 Yönetim bütçe payının %20'yi aşması değerlendiriciler tarafından olumsuz görülür.",
    },
    impact_dissemination: {
      titleTr: "8. Etki, Değerlendirme ve Yaygınlaştırma",
      portalSectionEn: spec.keyAction === "KA1" ? "Follow-up" : "Impact",
      tanimTr:
        "Projenin katılımcılar, kurumlar ve dış paydaşlar üzerindeki ölçülebilir etkisini, öğrenme çıktılarının değerlendirilmesini (Europass vb.), açık lisanslı paylaşım kanallarını (ESEP / Results Platform) ve hibe bitince sürdürülebilirliği kapsar.",
      iyiOrnekTr:
        "Ön-son testler ve rubriklerle yeterlilik artışı ölçülür; tüm çıktılar CC BY-SA 4.0 açık lisansıyla ESEP, eTwinning ve Erasmus+ Project Results Platform'da yayımlanır; 4 ülkede il/bölge zümre paylaşım toplantıları yapılır ve modüller yıllık seçmeli ders planına eklenir.",
      dikkatTr:
        "Yalnızca 'Sosyal medyada ve okul web sitesinde paylaşacağız' demek zayıf yaygınlaştırmadır. Hangi hedef kitleye, hangi somut kanalla ve hangi sayısal katılımla ulaşacağınızı belirtin.",
    },
    risk_safety_inclusion: {
      titleTr: "9. Risk, Güvenlik ve Kapsayıcılık",
      portalSectionEn: "Quality Standards, Risk Management & Safeguarding",
      tanimTr:
        "Erasmus Kalite Standartları gereği katılımcı güvenliği (18 yaş altı refakat, VET atölye iş güvenliği, acil durum hattı), KVKK/GDPR veri güvenliği, pratik risk azaltma, erişilebilirlik ve yeşil/dijital uygulamaları belgeleyen alandır.",
      iyiOrnekTr:
        "18 yaş altı her 8 öğrenciye 1 refakatçi öğretmen görevlendirilir; veli muvafakatnamesi ve acil sağlık sigortası zorunludur; personel değişimine karşı yedek koordinatör tanımlanır; toplantıların %50'si çevrimiçi yapılır ve tüm dokümanlar erişilebilir dijital biçimde sunulur.",
      dikkatTr:
        "Genel 'Sorun çıkarsa çözeriz' ifadeleri yerine olasılık, etki ve somut önlem B planı yazın. 18 yaş altı veya işletme stajı varsa safeguarding / iş güvenliği maddesini mutlaka somutlaştırın.",
    },
    checklist_consolidation: {
      titleTr: "10. Kontrol, Birleştirme ve Başvuruya Hazırlık",
      portalSectionEn: "Checklist, Annexes & Declaration on Honour",
      tanimTr:
        "Başvuru öncesi tüm zorunlu alanların tutarlılık kontrolü, açık doğrulama yer tutucularının kapatılması, Doğruluk Beyanı ve Ortaklık Yetki Belgelerinin hazırlanıp metnin dışa aktarılmasını sağlar.",
      iyiOrnekTr:
        "Tüm 10 adım %100 dolu, 0 kural hatası, [Kullanıcı Doğrulaması Gerekli] etiketi kalmamış, Doğruluk Beyanı okul müdürü tarafından imzalanmaya hazır ve ortak yetki belgeleri OID bilgileriyle birebir uyumlu.",
      dikkatTr:
        "ErasMoveL başvuruyu AB portalına otomatik göndermez. Dışa aktardığınız taslağı kontrol ettikten sonra https://webgate.ec.europa.eu/erasmus-esc üzerindeki canlı Webform alanlarına yapıştırıp portalın kendi 'Validate' ve 'Submit' adımlarını tamamlayın.",
    },
  };

  return {
    stepKey,
    ...examplesByStep[stepKey],
    kaynak: {
      ...commonSource,
      sectionRefTr: `${actionCode} · ${examplesByStep[stepKey].portalSectionEn} (${callYear} Program Rehberi)`,
    },
  };
}
