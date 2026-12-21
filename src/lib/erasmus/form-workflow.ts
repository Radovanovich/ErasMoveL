import {
  ActionCode,
  CallYear,
  CALL_SOURCES,
  getActionRuleSpec,
  isKa1MobilityAction,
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
  "KA122-ADU": [
    {
      id: "declaration_on_honour",
      labelTr: "Doğruluk Beyanı (Declaration on Honour · Kurum Yöneticisi İmzalı)",
      required: true,
      noteTr: "Resmî Webform Annexes bölümünden indirilir, imzalanıp PDF olarak yüklenir.",
    },
    {
      id: "oid_registration_verified",
      labelTr: "Başvuru Sahibi Kurum OID Kaydı & ORS Belgeleri",
      required: true,
      noteTr: "EU Portal Organisation Registration System (ORS) üzerinde güncel olmalıdır.",
    },
    {
      id: "erasmus_plan_or_quality_standards",
      labelTr: "Erasmus Kalite Standartları Taahhüdü (2 Onay Kutusu)",
      required: true,
      noteTr: "Quality standards bölümündeki iki taahhüt kutusu işaretlenmiş olmalıdır.",
    },
    {
      id: "timetable_annex",
      labelTr: "Diğer Belgeler (Other documents · Varsa)",
      required: false,
      noteTr: "Gerekliyse destekleyici kurumsal belgeler eklenir.",
    },
  ],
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
  "KA210-ADU": [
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
  const isKa1 = isKa1MobilityAction(actionCode);
  const isAccreditedVet = actionCode === "KA121-VET";
  const isAdult = actionCode === "KA122-ADU" || actionCode === "KA210-ADU";

  if (isKa1) {
    return [
      {
        stepNumber: 1,
        key: "call_context",
        titleTr: "1. Context — Çağrı, Başlık ve Başvuru Türü",
        shortTitleTr: "Context",
        portalSectionEn: "Context",
        actionApplicabilityTr: isAccreditedVet
          ? "Akredite KA121-VET yıllık hibe talebi: KA120-VET akreditasyon kodu, başlangıç tarihi, süre (15–24 ay), Ulusal Ajans ve dil."
          : `${actionCode} (${isAdult ? "Adult Education" : "School Education"}) Context: Project title (max 250), English title (max 250), start date, duration (${spec.durationMonths.min}–${spec.durationMonths.max} months), National Agency, language ve başvuru türü (Individual vs Consortium). Acronym YOKTUR.`,
        fields: [
          {
            key: "title",
            labelTr: "Project title * (Proje Başlığı)",
            portalFieldHintEn: "Project title (max 250 characters)",
            required: true,
            minChars: 8,
            maxCharsHint: 250,
          },
          {
            key: "titleEn",
            labelTr: "Project title in English * (İngilizce Başlık)",
            portalFieldHintEn: "Project title in English (max 250 characters)",
            required: !isAccreditedVet,
            minChars: 8,
            maxCharsHint: 250,
          },
          {
            key: "nationalAgencyCode",
            labelTr: "National Agency of the applicant organisation *",
            portalFieldHintEn: "National Agency code (e.g. TR01)",
            required: true,
          },
          {
            key: "applicationLanguage",
            labelTr: "Language used to fill in the form *",
            portalFieldHintEn: "Form language",
            required: true,
          },
          {
            key: "durationMonths",
            labelTr: "Project duration (months) *",
            portalFieldHintEn: "Duration (months)",
            required: true,
          },
          ...(isAccreditedVet
            ? [
                {
                  key: "accreditationCode" as const,
                  labelTr: "KA120-VET Akreditasyon Kodu *",
                  portalFieldHintEn: "Accreditation Reference",
                  required: true,
                  minChars: 6,
                },
              ]
            : []),
        ],
      },
      {
        stepNumber: 2,
        key: "partnership_tasks",
        titleTr: "2. Participating Organisations — Başvuru Sahibi OID ve Destekleyici Kuruluş",
        shortTitleTr: "Participating Orgs",
        portalSectionEn: "Participating organisations",
        actionApplicabilityTr:
          "Resmî AB Webformunda KA122 için bu bölüme YALNIZCA başvuru sahibi kurumun OID numarası girilir ve 'supporting organisation' sorusu (No / Yes) yanıtlanır. Ev sahibi (hosting) kurumlar buraya eklenmez.",
        fields: [],
      },
      {
        stepNumber: 3,
        key: "needs_target_groups",
        titleTr: "3. Background — Kurum Profili, Öğrenici/Personel Sayıları ve Geçmiş Katılım",
        shortTitleTr: "Background",
        portalSectionEn: "Background",
        actionApplicabilityTr:
          "Resmî 'Who are you as an organisation?' bölümü: Kamu/kâr amacı gütmeyen statü, kurum türü, ana faaliyet/programlar (i), öğrenici profilleri ve daha az imkânlılar (ii), deneyim yılı (iii), öğrenici/öğretmen/diğer personel sayıları ve geçmiş katılım yorumu.",
        fields: [],
      },
      {
        stepNumber: 4,
        key: "relevance_eu_value",
        titleTr: "4. Project Objectives — İhtiyaçlar, Hedef Listesi (Objective 1..N) ve Konular",
        shortTitleTr: "Project Objectives",
        portalSectionEn: "Project objectives",
        actionApplicabilityTr:
          "1) En önemli ihtiyaç ve zorluklar anlatısı, 2) Dinamik List of objectives (her hedef için Title [250], Explanation, Measuring success), 3) En fazla 3 resmî Topic seçimi.",
        fields: [
          {
            key: "needsAnalysis",
            labelTr:
              "What are the most important needs and challenges your organisation is currently facing? *",
            portalFieldHintEn: "Needs and challenges (up to 5000 chars)",
            required: true,
            minChars: 80,
            maxCharsHint: 5000,
          },
        ],
      },
      {
        stepNumber: 5,
        key: "activities_work_packages",
        titleTr: "5. Activities — Hareketlilik Akışları (Mobility Flows) ve 5 Açıklama Sorusu",
        shortTitleTr: "Activities",
        portalSectionEn: "Activities",
        actionApplicabilityTr:
          "JOBSH-01 / COURS-01 / GRP-01 / IND-01 akış tablosu ve her faaliyet için 5 resmî açıklama sorusu (içerik & profil, öğrenme çıktıları, değerlendirme, Objective 1..N bağlantısı ve ev sahibi bulma yöntemi).",
        fields: [],
      },
      {
        stepNumber: 6,
        key: "budget_mobility",
        titleTr: "6. Budget — 7 Resmî Birim Maliyet ve İstisnai Gider Kalemi",
        shortTitleTr: "Budget",
        portalSectionEn:
          "Budget (Organisational support, Travel, Individual support, Linguistic support, Preparatory visits, Inclusion support, Exceptional costs)",
        actionApplicabilityTr:
          "Resmî 2026/2027 Webform birim maliyet hesaplaması: Organisational support (350 € / 100 €), Travel (mesafe bandı / yeşil seyahat), Individual support, Course fees (80 €/gün, maks 800 €), Linguistic support (150 €, OLS hariç), Preparatory visits (680 €, maks 3 kişi), Inclusion support (125 € kurum + gerçek maliyet) ve Exceptional costs.",
        fields: [
          {
            key: "budgetJustification",
            labelTr: "Bütçe Özeti ve Varsayım Notları",
            portalFieldHintEn: "Budget assumptions & justification",
            required: false,
            maxCharsHint: 2000,
          },
        ],
      },
      {
        stepNumber: 7,
        key: "risk_safety_inclusion",
        titleTr: "7. Quality Standards — Erasmus Kalite Standartları Taahhüdü",
        shortTitleTr: "Quality Standards",
        portalSectionEn: "Quality standards",
        actionApplicabilityTr:
          "4 resmî başlık (I. Basic principles, II. Good management, III. Quality & support to participants, IV. Sharing results) ve 2 zorunlu taahhüt onay kutusu.",
        fields: [],
      },
      {
        stepNumber: 8,
        key: "impact_dissemination",
        titleTr: "8. Follow-up — Kalite İlkeleri, Proje Ekibi, Entegrasyon ve Paylaşım",
        shortTitleTr: "Follow-up",
        portalSectionEn: "Follow-up",
        actionApplicabilityTr:
          "PDF s. 25'teki 6 resmî soru: Temel ilkeler katkısı, proje ekibi ve görev dağılımı (kişi adı yazmadan rol/uzmanlık), kurum içi entegrasyon ve 3 paylaşım/AB görünürlük sorusu.",
        fields: [],
      },
      {
        stepNumber: 9,
        key: "summary_smart_objectives",
        titleTr: "9. Project Summary — Resmî Proje Özeti (TR & İngilizce Çeviri)",
        shortTitleTr: "Project Summary",
        portalSectionEn: "Project summary",
        actionApplicabilityTr:
          "3×2 resmî özet kutusu: i. Background (+ EN), ii. Objectives (+ EN), iii. Results (+ EN). Proje kabul edilirse Erasmus+ Project Results Platform'da yayımlanır.",
        fields: [],
      },
      {
        stepNumber: 10,
        key: "checklist_consolidation",
        titleTr: "10. Annexes, Application Conditions & Pre-submission Checklist",
        shortTitleTr: "Annexes & Conditions",
        portalSectionEn: "Annexes / Application conditions / Pre-submission checklist",
        actionApplicabilityTr:
          "Declaration on Honour eki, 7 yasal Application conditions onay kutusu (EU Values, Sanctions, Russia Ownership, Original Authorship, Data Protection), 5 Pre-submission checklist maddesi ve JSON/MD/TXT dışa aktarım.",
        fields: [],
      },
    ];
  }

  // KA2 (KA210-SCH, KA210-ADU, KA210-YOU, KA220-SCH) official EU Webform order
  const isKa220 = actionCode === "KA220-SCH";
  return [
    {
      stepNumber: 1,
      key: "call_context",
      titleTr: "1. Context — Başlık, Kısaltma (Acronym), Süre ve Götürü Hibe",
      shortTitleTr: "Context",
      portalSectionEn: "Context",
      actionApplicabilityTr: `${actionCode} İşbirliği Ortaklığı Context: Başlık (TR & EN, maks 250), kısaltma (acronym), Ulusal Ajans, süre (${spec.durationMonths.min}–${spec.durationMonths.max} ay) ve sabit götürü hibe paketi.`,
      fields: [
        {
          key: "title",
          labelTr: "Project Title (Başvuru Dili) *",
          portalFieldHintEn: "Project Title (max 250 chars)",
          required: true,
          minChars: 8,
          maxCharsHint: 250,
        },
        {
          key: "titleEn",
          labelTr: "Project Title in English *",
          portalFieldHintEn: "Project Title in English (max 250 chars)",
          required: true,
          minChars: 8,
          maxCharsHint: 250,
        },
        {
          key: "acronym",
          labelTr: "Project Acronym *",
          portalFieldHintEn: "Project Acronym",
          required: isKa220,
          maxCharsHint: 24,
        },
        {
          key: "nationalAgencyCode",
          labelTr: "National Agency *",
          portalFieldHintEn: "National Agency of the Applicant Organisation",
          required: true,
        },
        {
          key: "applicationLanguage",
          labelTr: "Application Language *",
          portalFieldHintEn: "Language used to fill in the form",
          required: true,
        },
        {
          key: "durationMonths",
          labelTr: "Project Duration (months) *",
          portalFieldHintEn: "Project Duration (months)",
          required: true,
        },
      ],
    },
    {
      stepNumber: 2,
      key: "partnership_tasks",
      titleTr: "2. Participating Organisations — Koordinatör ve Tam Ortaklar (OID)",
      shortTitleTr: "Participating Orgs",
      portalSectionEn: "Participating organisations",
      actionApplicabilityTr: `${actionCode} kapsamında en az ${spec.partnershipRule.minProgrammeCountries} Program Ülkesinden ${spec.partnershipRule.minOrganizations} tam ortak kurum, OID ve görev paylaşımı zorunludur.`,
      fields: [
        {
          key: "cooperationGovernance",
          labelTr: "Eşgüdüm, Karar Alma ve İletişim Düzenlemeleri *",
          portalFieldHintEn: "Cooperation arrangements, decision-making & communication",
          required: true,
          minChars: 50,
          maxCharsHint: 2000,
        },
      ],
    },
    {
      stepNumber: 3,
      key: "needs_target_groups",
      titleTr: "3. Relevance — İhtiyaç Analizi ve Hedef Gruplar",
      shortTitleTr: "Relevance & Needs",
      portalSectionEn: "Relevance — Needs Analysis & Target Groups",
      actionApplicabilityTr:
        "Konsorsiyumun tespit ettiği ihtiyaçlar, kanıt/temel veriler, hedef kitleler ve kapsayıcılık engelleri tanımlanır.",
      fields: [
        {
          key: "applicantProfileAndExperience",
          labelTr: "Kurum Profili, Geçmiş Deneyim ve Kilit Personel *",
          portalFieldHintEn: "Background — Organisation profile & experience",
          required: true,
          minChars: 50,
          maxCharsHint: 2500,
        },
        {
          key: "needsAnalysis",
          labelTr: "Tespit Edilen İhtiyaç ve Sorun Alanı *",
          portalFieldHintEn: "Identified needs & challenges",
          required: true,
          minChars: 80,
          maxCharsHint: 3000,
        },
        {
          key: "evidenceBaseline",
          labelTr: "Kanıt / Mevcut Durum Verisi (Baseline) *",
          portalFieldHintEn: "Evidence / internal survey / baseline data",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
        {
          key: "participantProfile",
          labelTr: "Hedef Gruplar ve Katılımcı Profili *",
          portalFieldHintEn: "Target groups & participant numbers",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
        {
          key: "barriersAndInclusion",
          labelTr: "Katılım Engelleri ve Kapsayıcılık İhtiyaçları *",
          portalFieldHintEn: "Fewer opportunities & inclusion barriers",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
        {
          key: "consultedStakeholders",
          labelTr: "İhtiyaç Analizinde Danışılan Paydaşlar",
          portalFieldHintEn: "Consulted stakeholders",
          required: false,
          maxCharsHint: 1000,
        },
      ],
    },
    {
      stepNumber: 4,
      key: "relevance_eu_value",
      titleTr: "4. Relevance — AB Öncelikleri, Konular (Topics) ve Avrupa Katma Değeri",
      shortTitleTr: "Priorities & EU Value",
      portalSectionEn: "Relevance — Priorities, Topics & European Added Value",
      actionApplicabilityTr:
        "Birincil/ikincil Erasmus+ öncelikleri, en fazla 3 resmî Topic ve projenin neden ulusötesi ortaklık gerektirdiği açıklanır.",
      fields: [
        {
          key: "priorityTheme",
          labelTr: "Birincil Erasmus+ Önceliği *",
          portalFieldHintEn: "Horizontal / Sectoral Priority (Most relevant)",
          required: true,
          minChars: 5,
        },
        {
          key: "priorityAlignment",
          labelTr: "İhtiyaç ve Amaçların Önceliklerle Bağlantısı *",
          portalFieldHintEn: "How project addresses selected priorities",
          required: true,
          minChars: 60,
          maxCharsHint: 2500,
        },
        {
          key: "europeanAddedValue",
          labelTr: "Avrupa Katma Değeri (Neden Ulusötesi İş Birliği?) *",
          portalFieldHintEn: "European added value",
          required: true,
          minChars: 60,
          maxCharsHint: 2500,
        },
      ],
    },
    {
      stepNumber: 5,
      key: "risk_safety_inclusion",
      titleTr: "5. Partnership & Cooperation Arrangements — Yönetim, Risk ve Güvenlik",
      shortTitleTr: "Cooperation & Risk",
      portalSectionEn: "Partnership and cooperation arrangements",
      actionApplicabilityTr:
        "Ortaklık yönetimi, risk azaltma, katılımcı güvenliği (safeguarding / KVKK-GDPR) ve yeşil/dijital uygulamalar belgelenir.",
      fields: [
        {
          key: "riskMitigation",
          labelTr: "Risk Matrisi ve Pratik Azaltma Önlemleri *",
          portalFieldHintEn: "Risk management & contingency measures",
          required: true,
          minChars: 60,
          maxCharsHint: 2000,
        },
        {
          key: "safeguardingAndDataProtection",
          labelTr: "Katılımcı Güvenliği (Safeguarding) ve KVKK/GDPR *",
          portalFieldHintEn: "Protection & safety of participants, data privacy",
          required: true,
          minChars: 50,
          maxCharsHint: 1500,
        },
        {
          key: "greenAndDigitalPractices",
          labelTr: "Yeşil Seyahat, Erişilebilirlik ve Dijital Uygulamalar *",
          portalFieldHintEn: "Environmental sustainability & digital inclusion",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
      ],
    },
    {
      stepNumber: 6,
      key: "activities_work_packages",
      titleTr: "6. Work Packages / Activities — İş Paketleri ve Çıktılar",
      shortTitleTr: "Work Packages",
      portalSectionEn: "Work packages / Activities",
      actionApplicabilityTr:
        "WP1 (Yönetim) ve uygulama iş paketlerinin lider ortakları, tarih ayları, teslimatları ve %100 bütçe payları tanımlanır.",
      fields: [
        {
          key: "activitiesAndMethodology",
          labelTr: "İş Paketleri Metodolojisi, Çıktılar ve Kalite Güvencesi *",
          portalFieldHintEn: "Methodology, deliverables & quality checks",
          required: true,
          minChars: 80,
          maxCharsHint: 3000,
        },
      ],
    },
    {
      stepNumber: 7,
      key: "budget_mobility",
      titleTr: "7. Budget Summary — Götürü Hibe (Lump Sum) %100 Dağılımı",
      shortTitleTr: "Budget (Lump Sum)",
      portalSectionEn: "Budget summary (Lump sum)",
      actionApplicabilityTr: `${actionCode} GÖTÜRÜ HİBE (Lump Sum) modelini kullanır: Yalnızca ${spec.lumpSumTiersEur
        ?.map((t) => `${t.toLocaleString("tr-TR")} EUR`)
        .join(" / ")} paketlerinden biri seçilir; KA1 birim maliyeti uygulanmaz.`,
      fields: [
        {
          key: "budgetJustification",
          labelTr: "Bütçe Varsayımları ve Maliyet-Etkinlik Gerekçesi *",
          portalFieldHintEn: "Budget narrative & cost-effectiveness justification",
          required: true,
          minChars: 60,
          maxCharsHint: 2000,
        },
      ],
    },
    {
      stepNumber: 8,
      key: "impact_dissemination",
      titleTr: "8. Impact & Follow-up — Etki, Açık Erişim (OER) ve Sürdürülebilirlik",
      shortTitleTr: "Impact & Follow-up",
      portalSectionEn: "Impact",
      actionApplicabilityTr:
        "Etki ölçüm göstergeleri, açık erişimli çıktılar (OER / CC BY-SA), ESEP / EPALE / Results Platform kanalları ve sürdürülebilirlik planlanır.",
      fields: [
        {
          key: "evaluationRecognition",
          labelTr: "Değerlendirme Ölçütleri ve Tanınma *",
          portalFieldHintEn: "Evaluation measures & recognition",
          required: true,
          minChars: 50,
          maxCharsHint: 2000,
        },
        {
          key: "disseminationPlan",
          labelTr: "Yaygınlaştırma Planı, Açık Çıktılar ve Kanallar *",
          portalFieldHintEn: "Sharing results & open educational resources",
          required: true,
          minChars: 70,
          maxCharsHint: 2500,
        },
        {
          key: "sustainabilityPlan",
          labelTr: "Hibe Sonrası Sürdürülebilirlik *",
          portalFieldHintEn: "Long-term sustainability after EU funding ends",
          required: true,
          minChars: 70,
          maxCharsHint: 2500,
        },
      ],
    },
    {
      stepNumber: 9,
      key: "summary_smart_objectives",
      titleTr: "9. Project Summary — Resmî Proje Özeti (TR & İngilizce Çeviri)",
      shortTitleTr: "Project Summary",
      portalSectionEn: "Project summary",
      actionApplicabilityTr:
        "3×2 resmî özet kutusu: i. Background (+ EN), ii. Objectives (+ EN), iii. Results (+ EN).",
      fields: [
        {
          key: "objectives",
          labelTr: "Proje Amaçları (SMART) *",
          portalFieldHintEn: "Project Objectives",
          required: true,
          minChars: 80,
          maxCharsHint: 3000,
        },
        {
          key: "smartIndicators",
          labelTr: "Temel Değer, Hedef Değer ve Göstergeler *",
          portalFieldHintEn: "Baseline, target values and indicators",
          required: true,
          minChars: 40,
          maxCharsHint: 1500,
        },
      ],
    },
    {
      stepNumber: 10,
      key: "checklist_consolidation",
      titleTr: "10. Annexes, Application Conditions & Pre-submission Checklist",
      shortTitleTr: "Annexes & Conditions",
      portalSectionEn: "Annexes / Application conditions / Pre-submission checklist",
      actionApplicabilityTr:
        "Declaration on Honour, Partner Mandates, 7 yasal Application conditions onay kutusu, 5 Pre-submission checklist maddesi ve JSON/MD/TXT dışa aktarım.",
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

    if (isKa1MobilityAction(draft.actionCode)) {
      if (step.key === "needs_target_groups") {
        stepReq += 3;
        const bp = draft.backgroundProfile;
        if (bp.mainActivitiesAndProgrammes.trim().length >= 30) stepDone += 1;
        else missingLabelsTr.push("i. Ana faaliyetler ve programlar");
        if (bp.learnerProfilesAndFewerOpportunities.trim().length >= 30) stepDone += 1;
        else missingLabelsTr.push("ii. Öğrenici profilleri ve daha az imkânlılar");
        if (bp.numberOfLearners > 0 || bp.numberOfTeachingStaff > 0) stepDone += 1;
        else missingLabelsTr.push("Kurum büyüklüğü sayıları (learners/staff)");
      }
      if (step.key === "relevance_eu_value") {
        stepReq += 2;
        if (
          draft.objectiveItems.length > 0 &&
          draft.objectiveItems.every(
            (o) => o.title.trim() && o.explanation.trim() && o.measuringSuccess.trim()
          )
        ) {
          stepDone += 1;
        } else {
          missingLabelsTr.push("List of objectives (Title, Explanation, Measuring success)");
        }
        if (draft.selectedTopics.length >= 1 && draft.selectedTopics.length <= 3) {
          stepDone += 1;
        } else {
          missingLabelsTr.push("Proje konuları (1–3 Topic seçimi)");
        }
      }
      if (step.key === "activities_work_packages") {
        stepReq += 1;
        if (draft.mobilityFlows.length > 0) stepDone += 1;
        else missingLabelsTr.push("En az 1 hareketlilik akışı (Mobility Flow)");
      }
      if (step.key === "risk_safety_inclusion") {
        stepReq += 2;
        if (draft.qualityStandardsReadConfirmed) stepDone += 1;
        else missingLabelsTr.push("Kalite Standartları okundu onayı");
        if (draft.qualityStandardsEvaluationAgreed) stepDone += 1;
        else missingLabelsTr.push("Değerlendirme kriteri kabul onayı");
      }
      if (step.key === "impact_dissemination") {
        stepReq += 3;
        if (draft.followUp.basicPrinciplesContribution.trim().length >= 25) stepDone += 1;
        else missingLabelsTr.push("1. Temel ilkeler katkısı");
        if (draft.followUp.projectTeamAndDivisionOfTasks.trim().length >= 25) stepDone += 1;
        else missingLabelsTr.push("2. Proje ekibi ve görev dağılımı");
        if (draft.followUp.integrationIntoRegularWork.trim().length >= 25) stepDone += 1;
        else missingLabelsTr.push("3. Olağan çalışmalara entegrasyon");
      }
      if (step.key === "summary_smart_objectives") {
        stepReq += 3;
        if (draft.summaryParts.backgroundTr.trim().length >= 20 && draft.summaryParts.backgroundEn.trim().length >= 20) stepDone += 1;
        else missingLabelsTr.push("i. Background (TR & EN)");
        if (draft.summaryParts.objectivesTr.trim().length >= 20 && draft.summaryParts.objectivesEn.trim().length >= 20) stepDone += 1;
        else missingLabelsTr.push("ii. Objectives (TR & EN)");
        if (draft.summaryParts.resultsTr.trim().length >= 20 && draft.summaryParts.resultsEn.trim().length >= 20) stepDone += 1;
        else missingLabelsTr.push("iii. Results (TR & EN)");
      }
    } else if (step.key === "activities_work_packages") {
      stepReq += 1;
      if (draft.workPackages.length > 0) stepDone += 1;
      else missingLabelsTr.push("En az 1 faaliyet / iş paketi");
    }

    if (step.key === "partnership_tasks") {
      stepReq += 1;
      const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
      const partnerOk =
        draft.partners.length >= spec.partnershipRule.minOrganizations &&
        draft.partners.some((p) => p.role === "applicant_coordinator");
      if (partnerOk) stepDone += 1;
      else missingLabelsTr.push("Ortaklık / Başvuru Sahibi OID");
    }

    if (step.key === "checklist_consolidation") {
      const reqAnnexes = annexList.filter((a) => a.required);
      stepReq += reqAnnexes.length + 1;
      for (const a of reqAnnexes) {
        if (draft.annexChecklist?.[a.id]) {
          stepDone += 1;
        } else {
          missingLabelsTr.push(a.labelTr);
        }
      }
      const ac = draft.applicationConditions;
      const allAcChecked =
        ac.euValuesAdherence &&
        ac.euValuesEvaluationAgreed &&
        ac.noEuSanctions &&
        ac.noRussianOwnership &&
        ac.originalContentAuthored &&
        ac.noExternalPaidDrafting &&
        ac.dataProtectionAcknowledged;
      if (allAcChecked) stepDone += 1;
      else missingLabelsTr.push("Application conditions (7 yasal onay kutusu)");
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

  const isKa1Action = isKa1MobilityAction(actionCode);
  const examplesByStep: Record<FormSectionKey, Omit<StepExampleContent, "kaynak" | "stepKey">> = {
    call_context: {
      titleTr: isKa1Action
        ? "1. Context — Çağrı, Başlık ve Başvuru Türü"
        : "1. Context — Çağrı, Başlık, Kısaltma ve Süre",
      portalSectionEn: "Context",
      tanimTr: isKa1Action
        ? "Resmî AB Webform (webgate.ec.europa.eu/app-forms/) ilk ekranıdır. Field (Adult/School/VET), Project title (en fazla 250 karakter), Project title in English (en fazla 250 karakter), Start date, Duration (6–18 ay), otomatik End date, National Agency (TR01), Language ve 'Individual organisation vs Consortium coordinator' seçimi yer alır. KA122'de Acronym alanı YOKTUR."
        : "Resmî Webform ilk ekranıdır. Proje başlığı (TR/EN, maks 250), Acronym, Ulusal Ajans, başlangıç tarihi, süre ve sabit götürü hibe paketi belirlenir.",
      iyiOrnekTr:
        actionCode === "KA122-ADU"
          ? "Field: Adult Education · Title: 'Yeşil Evlerde Bilinçli Kadınlar: Sıfır Atık ve Elektronik Atık Ayrıştırma Eğitimi' (maks 250 kr) · Start: 01/06/2027 · Duration: 8 months · End: 31/01/2028 · NA: TR01 · Tür: Individual organisation."
          : actionCode === "KA121-VET"
          ? "Başlık: 'Mesleki Eğitimde Yeşil Enerji ve Otomasyon Staj Hareketliliği' · Akreditasyon: 2024-1-TR01-KA120-VET-000XXXXXX · NA: TR01 · Süre: 15 ay."
          : `${actionCode} için net TR/EN başlık (maks 250 kr), doğru Ulusal Ajans (TR01), başlangıç tarihi ve ${spec.durationMonths.min}–${spec.durationMonths.max} ay süre.`,
      dikkatTr:
        "KA122-ADU / KA122-SCH (6–18 ay) ile KA220-SCH (12–36 ay) süre sınırlarını karıştırmayın. Proje başlığı 250 karakteri aşamaz.",
    },
    needs_target_groups: {
      titleTr: isKa1Action
        ? "3. Background — Kurum Profili, Programlar ve Geçmiş Katılım"
        : "3. Relevance — İhtiyaç Analizi ve Hedef Gruplar",
      portalSectionEn: isKa1Action
        ? "Background (Who are you as an organisation?)"
        : "Relevance — Needs Analysis & Target Groups",
      tanimTr: isKa1Action
        ? "Resmî AB Webform 'Background' bölümü: Kamu/kâr amacı gütmeyen statü, kurum türü, i. Ana faaliyet ve programlar, ii. Öğrenici profilleri/yaş grupları ve daha az imkânlı katılımcılar, iii. Deneyim yılı, Number of learners / teaching staff / non-teaching staff ve geçmiş katılım yorumu."
        : "Kurumunuzdaki somut eksikliği, dayanak kanıtı (anket/rapor), hedef kitleyi ve katılım engellerini ister.",
      iyiOrnekTr:
        actionCode === "KA122-ADU"
          ? "Halk Eğitimi Merkezi · Kamu/kâr amacı gütmeyen · 52 yıl deneyim · 6.876 kursiyer, 14 kadrolu öğretmen, 3 diğer personel. Kadın, göçmen ve sosyo-ekonomik açıdan daha az imkânlı yetişkin kursiyerlere mesleki, dijital ve çevre okuryazarlığı kursları."
          : "2026 bahar anketine göre (n=310 öğrenci, 34 öğretmen) öğretmenlerin %71'i iklim verisi okuryazarlığında uygulamalı rehber eksikliği bildirmiştir.",
      dikkatTr:
        "Kurum büyüklüğü sayıları (öğrenici/öğretmen/diğer personel) ile ORS kaydınız tutarlı olmalıdır; uydurma veri yazmayın.",
    },
    relevance_eu_value: {
      titleTr: isKa1Action
        ? "4. Project Objectives — İhtiyaçlar, Hedef Listesi ve Konular"
        : "4. Relevance — Öncelikler, Konular ve Avrupa Katma Değeri",
      portalSectionEn: isKa1Action
        ? "Project objectives (Needs + List of objectives + Topics)"
        : "Relevance — Priorities, Topics & European Added Value",
      tanimTr: isKa1Action
        ? "Resmî 'Project objectives' bölümü 3 parçadan oluşur: 1) En önemli ihtiyaç ve zorluklar anlatısı (somut örneklerle), 2) List of objectives repeater (her Objective için Title [250], Explanation ve Measuring success), 3) En fazla 3 resmî Topic seçimi."
        : "Seçilen yatay/sektörel öncelikler, en fazla 3 Topic ve ulusötesi iş birliğinin neden zorunlu olduğu (Avrupa katma değeri).",
      iyiOrnekTr:
        actionCode === "KA122-ADU"
          ? "Objective 1 Title: 'Eğitmenlerin evsel/elektronik atık ayrıştırma pedagojisini geliştirmek.' · Explanation: 'Anketlerdeki bilgi eksiğini Belçika işbaşı gözlemiyle kapatmak.' · Measuring success: 'Ön-son testte %35 artış ve 60 kursiyere yeni modül.' · Topics: Environment and climate change, Green skills."
          : "Çözüm yalnızca tek ülkede üretilemez; farklı AB ülkelerinin uygulama standartlarını karşılaştırmak bilimsel ve pedagojik geçerlilik sağlar.",
      dikkatTr:
        "En fazla 3 Topic seçilebilir. Her Objective kartı faaliyet değil, ölçülebilir bir kurumsal/eğitsel kazanım ifade etmelidir.",
    },
    summary_smart_objectives: {
      titleTr: "9. Project Summary — Resmî Proje Özeti (TR & EN)",
      portalSectionEn: "Project summary (i. Background, ii. Objectives, iii. Results)",
      tanimTr:
        "Kabul edildiğinde Erasmus+ Project Results Platform'da herkese açık yayımlanan 3×2 resmî özet kutusudur: i. Background (+ English), ii. Objectives (+ English), iii. Results (+ English).",
      iyiOrnekTr:
        "i. Background: Kurumumuzda yetişkin öğrenicilerin atık ayrıştırma pratiği düşüktür... (EN çevirisiyle) · ii. Objectives: 6 eğitmenin işbaşı gözlem yetkinliği... · iii. Results: Yeni kurs modülü ve açık eğitim materyali...",
      dikkatTr:
        "Türkçe ve İngilizce kutuların anlamları birbiriyle birebir uyumlu olmalıdır; kısaltmalar yerine tam cümleler kurun.",
    },
    partnership_tasks: {
      titleTr: isKa1Action
        ? "2. Participating Organisations — Başvuru Sahibi OID ve Destekleyici Kuruluş"
        : "2. Participating Organisations — Koordinatör ve Tam Ortaklar",
      portalSectionEn: "Participating organisations",
      tanimTr: isKa1Action
        ? "ÖNEMLİ RESMÎ KURAL: KA122 Webformunda 'Participating organisations' bölümüne YALNIZCA başvuru sahibi kurum OID'si yazılır ve 'supporting organisation' (idari destek veren ama ev sahipliği yapmayan kurum) sorusu No/Yes olarak yanıtlanır. Ev sahibi kurumlar buraya OID ile EKLENMEZ!"
        : `KA2 ortaklıklarında en az ${spec.partnershipRule.minProgrammeCountries} Program Ülkesinden ${spec.partnershipRule.minOrganizations} kurumun OID, ülke ve görevleri girilir.`,
      iyiOrnekTr:
        actionCode === "KA122-ADU"
          ? "Applicant Organisation: E10055932 — Çerkezköy Halk Eğitimi Merkezi (Türkiye) · Supporting organisations: No. (Hedef ülke Belçika bir sonraki 'Activities' adımında JOBSH-01 akışına girilir.)"
          : "Koordinatör (TR) WP1, teknik ortak (IT) WP2, pilot okul (ES) WP3 ve yaygınlaştırma ortağı (PL) WP4 lideridir.",
      dikkatTr:
        "KA122'de ev sahibi okulları Participating organisations bölümüne eklemeye çalışmayın; portal yalnızca idari destekçi (supporting organisation) kabul eder.",
    },
    activities_work_packages: {
      titleTr: isKa1Action
        ? "5. Activities — Hareketlilik Akışları ve 5 Açıklama Sorusu"
        : "6. Work Packages / Activities",
      portalSectionEn: isKa1Action ? "Activities (Flows & Description i–v)" : "Work packages",
      tanimTr: isKa1Action
        ? "JOBSH-01 / COURS-01 / GRP-01 akış tablosu ile her faaliyet için 5 resmî Description sorusu: i. İçerik & profil, ii. Öğrenme çıktıları, iii. Değerlendirme, iv. Katkı sağlanan Objective'ler, v. Ev sahibi kurumları nasıl bulduğunuz/bulacağınız (EPALE, ESEP, SALTO)."
        : "WP1 Yönetim + uygulama iş paketleri, lider ortaklar, teslimatlar ve %100 bütçe payı.",
      iyiOrnekTr:
        actionCode === "KA122-ADU"
          ? "JOBSH-01 · Job-shadowing · Hedef: Belgium · 6 katılımcı, 5 gün, 1 daha az imkânlı, 3 hazırlık ziyareti · Ev sahibi arama: EPALE ortak arama ilanı ve önceki kurumsal ağlar · Linked Objectives: Objective 1 & 2."
          : "WP1 Yönetim (%15); WP2 Tasarım (%35); WP3 Pilot (%30); WP4 Yaygınlaştırma (%20).",
      dikkatTr:
        "2026/2027 kuralı: Job-shadowing için aynı mentoru eşzamanlı en fazla 2 kişi gözlemleyebilir. Her akış en az 1 Objective ile eşleşmelidir.",
    },
    budget_mobility: {
      titleTr: isKa1Action
        ? "6. Budget — 7 Resmî Birim Maliyet Kalemi"
        : "7. Budget Summary (Lump Sum)",
      portalSectionEn: isKa1Action ? "Budget (7 sub-sections)" : "Budget summary (Lump sum)",
      tanimTr: isKa1Action
        ? "PDF s. 14–21 ile birebir uyumlu 7 alt bölüm: Organisational support (350 € job-shadowing/teaching/ind. learner; 100 € courses/group), Travel (mesafe bandı / yeşil), Individual support, Linguistic support (150 € OLS hariç), Preparatory visits (680 €, maks 3 kişi), Inclusion support (125 € kurum + gerçek maliyet), Exceptional costs (%80/%100)."
        : `KA2 sabit götürü hibe paketlerinden biri (${spec.lumpSumTiersEur?.map((x) => `${x.toLocaleString("tr-TR")} EUR`).join(" / ")}) seçilip iş paketlerine %100 dağıtılır.`,
      iyiOrnekTr:
        actionCode === "KA122-ADU"
          ? "JOBSH-01 (6 kişi, 3 hazırlık ziyareti, 1 daha az imkânlı, 0 OLS): Org Support 6×350 = 2.100 € + Linguistic 6×150 = 900 € + Prep Visit 3×680 = 2.040 € + Inclusion Org 1×125 = 125 € = 5.165 € (+ Travel ve Individual support eklendiğinde nihai hibe hesaplanır)."
          : `${actionCode} ${spec.lumpSumTiersEur?.[0].toLocaleString("tr-TR")} EUR: WP1 (%15), WP2 (%40), WP3 (%25), WP4 (%20).`,
      dikkatTr:
        "KA122'de Organisational support her faaliyet türüne göre farklıdır (350 € vs 100 €). KA1 birim maliyetini KA2'ye asla uygulamayın.",
    },
    impact_dissemination: {
      titleTr: isKa1Action
        ? "8. Follow-up — 6 Resmî Takip ve Paylaşım Sorusu"
        : "8. Impact & Follow-up",
      portalSectionEn: isKa1Action ? "Follow-up" : "Impact",
      tanimTr: isKa1Action
        ? "PDF s. 25'teki 6 resmî soru: 1. Temel ilkelere katkı (kapsayıcılık, yeşil, dijital, Erasmus+ ağı), 2. Proje ekibi ve görev dağılımı (DİKKAT: KİŞİ ADI YAZILMAZ, sadece rol/pozisyon/uzmanlık!), 3. Olağan çalışmalara entegrasyon, 4.i Kurum içi paylaşım, 4.ii Dış paylaşım, 4.iii AB fon görünürlüğü."
        : "Etki ölçüm göstergeleri, açık lisanslı çıktılar (OER / CC BY-SA) ve hibe sonrası sürdürülebilirlik.",
      iyiOrnekTr:
        "Soru 2 (Ekip): 'Kurum Müdürü (Yasal Temsilci, gözetim), Müdür Yardımcısı (seçim ve bütçe koordinasyonu), Alan Öğretmenleri (hazırlık ve öğrenme çıktısı takibi).' — Kişi adı kullanılmamıştır.",
      dikkatTr:
        "Resmî Webform uyarısı: Follow-up Soru 2'de ekip üyelerinin İSİMLERİNİ YAZMAYIN; yalnızca görev, pozisyon ve uzmanlıklarını yazın.",
    },
    risk_safety_inclusion: {
      titleTr: isKa1Action
        ? "7. Quality Standards — Erasmus Kalite Standartları Taahhüdü"
        : "5. Partnership & Cooperation Arrangements — Risk ve Güvenlik",
      portalSectionEn: isKa1Action
        ? "Quality standards"
        : "Partnership arrangements, Risk & Safeguarding",
      tanimTr: isKa1Action
        ? "4 resmî bölüm (I. Basic principles, II. Good management, III. Quality & support to participants, IV. Sharing results) ve 2 zorunlu onay kutusu ('okudum ve anladım' + 'final raporda değerlendirme kriteri olacağını kabul ediyorum')."
        : "Ortaklık risk azaltma, katılımcı güvenliği (18 yaş altı / GDPR-KVKK) ve yeşil/dijital uygulamalar.",
      iyiOrnekTr:
        "Her iki onay kutusu işaretlenir ve Follow-up/Activities bölümlerinde bu standartların (şeffaf seçim, Europass, yeşil seyahat) nasıl uygulanacağı somutlaştırılır.",
      dikkatTr:
        "Kalite Standartları kutularını işaretlemeden AB portalı başvuruyu göndermeye izin vermez.",
    },
    checklist_consolidation: {
      titleTr: "10. Annexes, Application Conditions & Pre-submission Checklist",
      portalSectionEn: "Annexes / Application conditions / Pre-submission checklist",
      tanimTr:
        "Declaration on Honour PDF eki, 7 resmî Application conditions yasal onayı (EU Values, EU Sanctions, Russia Regulation 833/2014, Original Authorship, No Paid External Drafting, Data Protection), 5 Pre-submission checklist maddesi ve Faz 2 tarayıcı eklentisi uyumlu JSON/MD/TXT dışa aktarımı.",
      iyiOrnekTr:
        "Tüm 10 adım dolu, 0 kural hatası, 7/7 Application conditions ve 5/5 Pre-submission checklist işaretli, Declaration on Honour imzalanmaya hazır.",
      dikkatTr:
        "ErasMoveL başvuruyu AB portalına otomatik göndermez. Dışa aktardığınız taslağı kontrol edip canlı Webform'da Validate & Submit yapın.",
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
