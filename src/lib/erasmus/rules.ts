/**
 * ErasMoveL — Sürümlenmiş Erasmus+ Çağrı Kuralları ve Ülke Uygunluk Verisi
 *
 * ÖNEMLİ İLKE:
 * - Ülke uygunluğu genel bir sabit liste olarak kodlanmaz; çağrı yılı ve eylem türüne göre sürümlenir.
 * - AB üyesi ülkeler, Erasmus+ programına ilişkili üçüncü ülkeler ve programa ilişkili olmayan diğer ülkeler
 *   açıkça ayrı kategorilerde tutulur.
 * - Her kural kümesi kaynak URL'si, sürüm etiketi ve doğrulama durumu taşır.
 * - Resmî kaynakla henüz doğrulanmamış (örn. gelecek çağrı yılları 2027+) alanlar kesin bilgi gibi sunulmaz;
 *   "needs_official_verification" olarak işaretlenir.
 */

export type ActionCode =
  | "KA122-SCH"
  | "KA122-ADU"
  | "KA121-VET"
  | "KA210-SCH"
  | "KA210-ADU"
  | "KA210-YOU"
  | "KA220-SCH";
export type CallYear = 2026 | 2027;

export function isKa1MobilityAction(actionCode: ActionCode): boolean {
  return (
    actionCode === "KA122-SCH" ||
    actionCode === "KA122-ADU" ||
    actionCode === "KA121-VET"
  );
}

/**
 * Resmî AB Erasmus+ Webform (af-ui-forms v4.4.1-10) Konu Başlıkları (Topics)
 * "What topics are you going to work on in your project? * (up to three topics)"
 */
export interface ErasmusTopicOption {
  id: string;
  labelEn: string;
  labelTr: string;
}

export const ERASMUS_PROJECT_TOPICS: ErasmusTopicOption[] = [
  { id: "env_climate", labelEn: "Environment and climate change", labelTr: "Çevre ve iklim değişikliği" },
  { id: "green_skills", labelEn: "Green skills", labelTr: "Yeşil beceriler" },
  { id: "digital_skills", labelEn: "Digital skills and competences", labelTr: "Dijital beceriler ve yetkinlikler" },
  { id: "digital_content", labelEn: "Digital content, technologies and pedagogies", labelTr: "Dijital içerik, teknolojiler ve pedagojiler" },
  { id: "inclusion_equality", labelEn: "Inclusion, promoting equality and non-discrimination", labelTr: "Kapsayıcılık, eşitlik ve ayrımcılıkla mücadele" },
  { id: "refugees_migrants", labelEn: "Reception and integration of refugees and migrants", labelTr: "Mülteci ve göçmenlerin kabulü ve entegrasyonu" },
  { id: "basic_skills", labelEn: "Basic skills", labelTr: "Temel beceriler" },
  { id: "key_competences", labelEn: "Key competences development", labelTr: "Anahtar yetkinliklerin geliştirilmesi" },
  { id: "health_wellbeing", labelEn: "Health and wellbeing", labelTr: "Sağlık ve iyi oluş" },
  { id: "foreign_languages", labelEn: "Foreign language teaching and learning", labelTr: "Yabancı dil öğretimi ve öğrenimi" },
  { id: "democratic_participation", labelEn: "Democratic participation", labelTr: "Demokratik katılım" },
  { id: "cultural_heritage", labelEn: "Cultural heritage", labelTr: "Kültürel miras" },
  { id: "entrepreneurship", labelEn: "Entrepreneurial learning - entrepreneurship education", labelTr: "Girişimcilik eğitimi ve öğrenimi" },
  { id: "community_development", labelEn: "Community development", labelTr: "Toplum kalkınması" },
  { id: "media_literacy", labelEn: "Media literacy and tackling disinformation", labelTr: "Medya okuryazarlığı ve dezenformasyonla mücadele" },
  { id: "new_curricula", labelEn: "Creating new, innovative or joint curricula or courses", labelTr: "Yeni, yenilikçi veya ortak müfredat/kurs geliştirme" },
  { id: "active_ageing", labelEn: "Active ageing", labelTr: "Aktif yaşlanma" },
  { id: "bridging_intercultural", labelEn: "Bridging intercultural, intergenerational and social divide", labelTr: "Kültürlerarası, kuşaklararası ve sosyal uçurumun kapatılması" },
  { id: "recognition_validation", labelEn: "Recognition, transparency and certification", labelTr: "Tanınma, şeffaflık ve belgelendirme" },
  { id: "rural_development", labelEn: "Rural development and urbanisation", labelTr: "Kırsal kalkınma ve kentleşme" },
  { id: "gender_equality", labelEn: "Gender equality and equal opportunities", labelTr: "Toplumsal cinsiyet eşitliği ve fırsat eşitliği" },
  { id: "early_school_leaving", labelEn: "Tackling early school leaving and failure in education", labelTr: "Okul terkini ve eğitimde başarısızlığı önleme" },
  { id: "quality_assurance", labelEn: "Quality assurance systems and mechanisms", labelTr: "Kalite güvence sistemleri ve mekanizmaları" },
  { id: "teaching_methods", labelEn: "New learning and teaching methods and approaches", labelTr: "Yeni öğrenme ve öğretme yöntemleri ve yaklaşımları" },
];

/**
 * Resmî AB Erasmus+ KA1 Birim Maliyet Sabitleri (af-ui-forms 2027-ka1-r1 / KA122-ADU-204D7314 PDF p. 14–21)
 */
export const KA1_PREPARATORY_VISIT_UNIT_EUR = 680; // Azami 3 kişi / ziyaret
export const KA1_LINGUISTIC_SUPPORT_UNIT_EUR = 150;
export const KA1_INCLUSION_SUPPORT_ORG_UNIT_EUR = 125;
export const KA1_COURSE_FEE_DAILY_EUR = 80;
export const KA1_COURSE_FEE_MAX_PER_PAX_EUR = 800;

export type Ka1ActivityTypeId =
  | "job_shadowing"
  | "courses_training"
  | "teaching_assignments"
  | "group_mobility_learners"
  | "individual_mobility_learners"
  | "invited_experts"
  | "hosting_teachers_in_training";

export interface Ka1ActivityTypeSpec {
  id: Ka1ActivityTypeId;
  codePrefix: string;
  labelEnByAction: Partial<Record<ActionCode, string>>;
  labelEnDefault: string;
  labelTrByAction: Partial<Record<ActionCode, string>>;
  labelTrDefault: string;
  minDays: number;
  maxDays: number;
  orgSupportEurPerPax: number;
  courseFeePerDayEur: number;
  courseFeeMaxEur: number;
  category: "staff" | "learner" | "incoming";
  eligibleActions: ActionCode[];
  ruleNoteTr: string;
}

export const KA1_ACTIVITY_TYPES: Ka1ActivityTypeSpec[] = [
  {
    id: "job_shadowing",
    codePrefix: "JOBSH",
    labelEnDefault: "Job-shadowing",
    labelEnByAction: { "KA122-ADU": "Job-shadowing", "KA122-SCH": "Job-shadowing", "KA121-VET": "Job-shadowing" },
    labelTrDefault: "İşbaşı Gözlem (Job-shadowing)",
    labelTrByAction: {},
    minDays: 2,
    maxDays: 60,
    orgSupportEurPerPax: 350,
    courseFeePerDayEur: 0,
    courseFeeMaxEur: 0,
    category: "staff",
    eligibleActions: ["KA122-ADU", "KA122-SCH", "KA121-VET"],
    ruleNoteTr: "Kurumsal destek 350 €/katılımcı. Aynı ev sahibi kurumda aynı mentoru eşzamanlı en fazla 2 personel gözlemleyebilir.",
  },
  {
    id: "courses_training",
    codePrefix: "COURS",
    labelEnDefault: "Courses and training",
    labelEnByAction: {},
    labelTrDefault: "Kurs ve Eğitim (Courses and training)",
    labelTrByAction: {},
    minDays: 2,
    maxDays: 30,
    orgSupportEurPerPax: 100,
    courseFeePerDayEur: 80,
    courseFeeMaxEur: 800,
    category: "staff",
    eligibleActions: ["KA122-ADU", "KA122-SCH", "KA121-VET"],
    ruleNoteTr: "Kurumsal destek 100 €/katılımcı. Kurs ücreti desteği 80 €/gün (katılımcı başı azami 800 € / 10 gün).",
  },
  {
    id: "teaching_assignments",
    codePrefix: "TEACH",
    labelEnDefault: "Teaching or training assignments",
    labelEnByAction: {},
    labelTrDefault: "Öğretim veya Eğitim Görevlendirmesi",
    labelTrByAction: {},
    minDays: 2,
    maxDays: 365,
    orgSupportEurPerPax: 350,
    courseFeePerDayEur: 0,
    courseFeeMaxEur: 0,
    category: "staff",
    eligibleActions: ["KA122-ADU", "KA122-SCH", "KA121-VET"],
    ruleNoteTr: "Kurumsal destek 350 €/katılımcı. Ev sahibi kurumda yapılandırılmış öğretim veya eğitim görevi.",
  },
  {
    id: "group_mobility_learners",
    codePrefix: "GRP",
    labelEnDefault: "Group mobility of learners",
    labelEnByAction: {
      "KA122-ADU": "Group mobility of adult learners",
      "KA122-SCH": "Group mobility of school pupils",
    },
    labelTrDefault: "Öğrenici Grup Hareketliliği",
    labelTrByAction: {
      "KA122-ADU": "Yetişkin Öğrenicilerin Grup Hareketliliği",
      "KA122-SCH": "Okul Öğrencilerinin Grup Hareketliliği",
    },
    minDays: 2,
    maxDays: 30,
    orgSupportEurPerPax: 100,
    courseFeePerDayEur: 0,
    courseFeeMaxEur: 0,
    category: "learner",
    eligibleActions: ["KA122-ADU", "KA122-SCH"],
    ruleNoteTr: "Kurumsal destek 100 €/katılımcı. En az 2 öğrenici ve refakatçi personel ile grup programı.",
  },
  {
    id: "individual_mobility_learners",
    codePrefix: "IND",
    labelEnDefault: "Individual learning mobility of learners",
    labelEnByAction: {
      "KA122-ADU": "Individual learning mobility of adult learners",
      "KA122-SCH": "Short-term learning mobility of pupils",
      "KA121-VET": "Short-term learning mobility of VET learners",
    },
    labelTrDefault: "Bireysel Öğrenici Hareketliliği",
    labelTrByAction: {
      "KA122-ADU": "Yetişkin Öğrenicilerin Bireysel Öğrenme Hareketliliği",
      "KA122-SCH": "Öğrencilerin Kısa Dönemli Bireysel Öğrenme Hareketliliği",
      "KA121-VET": "Mesleki Eğitim Öğrenicileri Staj / ErasmusPro Hareketliliği",
    },
    minDays: 10,
    maxDays: 365,
    orgSupportEurPerPax: 350,
    courseFeePerDayEur: 0,
    courseFeeMaxEur: 0,
    category: "learner",
    eligibleActions: ["KA122-ADU", "KA122-SCH", "KA121-VET"],
    ruleNoteTr: "Kurumsal destek 350 €/katılımcı (daha az imkânlı katılımcılar için asgari 2 gün uygulanabilir).",
  },
  {
    id: "invited_experts",
    codePrefix: "EXP",
    labelEnDefault: "Invited experts",
    labelEnByAction: {},
    labelTrDefault: "Davetli Uzmanlar (Invited experts)",
    labelTrByAction: {},
    minDays: 2,
    maxDays: 60,
    orgSupportEurPerPax: 100,
    courseFeePerDayEur: 0,
    courseFeeMaxEur: 0,
    category: "incoming",
    eligibleActions: ["KA122-ADU", "KA122-SCH", "KA121-VET"],
    ruleNoteTr: "Kurumsal destek 100 €/uzman. Yurt dışından gelen eğitmen veya sektör uzmanları.",
  },
  {
    id: "hosting_teachers_in_training",
    codePrefix: "HOST",
    labelEnDefault: "Hosting teachers and educators in training",
    labelEnByAction: {},
    labelTrDefault: "Eğitimdeki Öğretmen / Eğiticilere Ev Sahipliği",
    labelTrByAction: {},
    minDays: 10,
    maxDays: 365,
    orgSupportEurPerPax: 100,
    courseFeePerDayEur: 0,
    courseFeeMaxEur: 0,
    category: "incoming",
    eligibleActions: ["KA122-ADU", "KA122-SCH", "KA121-VET"],
    ruleNoteTr: "Kurumsal destek 100 €/stajyer öğretmen. Ev sahibi kurumda uygulamalı eğitim.",
  },
];

export function getKa1ActivityTypeSpec(
  activityType: Ka1ActivityTypeId
): Ka1ActivityTypeSpec {
  return (
    KA1_ACTIVITY_TYPES.find((t) => t.id === activityType) ||
    KA1_ACTIVITY_TYPES[0]
  );
}

export type CountryEligibilityCategory =
  | "eu_member_state" // AB Üyesi Ülkeler (27 ülke)
  | "third_country_associated" // Erasmus+ Programına İlişkili Üçüncü Ülkeler (TR, NO, IS, LI, MK, RS)
  | "third_country_non_associated_conditional" // İlişkili olmayan üçüncü ülkeler (yalnızca istisnai/koşullu uygunluk veya uygun değil)
  | "not_verified_for_call"; // İlgili çağrı yılı için henüz resmî olarak doğrulanmamış

export type VerificationState = "verified" | "needs_official_verification";

export interface SourceMetadata {
  callYear: CallYear;
  versionLabel: string;
  sourceTitle: string;
  sourceUrl: string;
  nationalAgencyTitle: string;
  nationalAgencyUrl: string;
  verifiedAt: string; // ISO date
  verificationState: VerificationState;
  missingOrPendingNote?: string;
}

export interface ErasmusCountryRecord {
  iso2: string;
  numericId: string; // ISO 3166-1 numeric (world-atlas eşleşmesi için)
  nameTr: string;
  nameEn: string;
  regionTr:
    | "Batı Avrupa"
    | "Güney Avrupa"
    | "Kuzey Avrupa"
    | "Orta ve Doğu Avrupa"
    | "Güneydoğu Avrupa & Anadolu"
    | "Komşu / Diğer Avrupa";
  individualSupportTier?: 1 | 2 | 3; // KA1 bireysel destek ülke grubu (yalnızca program ülkeleri)
  coordinates: [number, number]; // [lon, lat] merkez/başkent referansı
  baseCategory2026: Exclude<CountryEligibilityCategory, "not_verified_for_call">;
  conditionalNoteTr?: string;
}

export interface AwardCriterion {
  id: string;
  titleTr: string;
  titleEn: string;
  maxPoints: number;
  minPassPoints: number;
  checkPromptsTr: string[];
}

export interface ActionRuleSpec {
  code: ActionCode;
  callYear: CallYear;
  keyAction: "KA1" | "KA2";
  sectorTr:
    | "Okul Eğitimi (SCH)"
    | "Yetişkin Eğitimi (ADU)"
    | "Mesleki Eğitim (VET)"
    | "Gençlik (YOU)";
  titleTr: string;
  shortDescTr: string;
  budgetModel: "unit_cost" | "lump_sum";
  lumpSumTiersEur?: number[];
  durationMonths: {
    min: number;
    max: number;
    recommendedNoteTr: string;
  };
  partnershipRule: {
    minOrganizations: number;
    minProgrammeCountries: number;
    isSingleApplicantWithHostingPartners: boolean;
    ruleSummaryTr: string;
    eligibleOrgTypesTr: string[];
  };
  activitiesTr: {
    id: string;
    labelTr: string;
    durationDaysRange: string;
    ruleNoteTr: string;
  }[];
  requiredApplicationSections: {
    id: string;
    titleTr: string;
    descriptionTr: string;
    minCharsRecommended: number;
  }[];
  awardCriteria: AwardCriterion[];
  totalPassThreshold: number;
  unitCostReference?: {
    verificationState: VerificationState;
    noteTr: string;
    travelBands: {
      bandId: string;
      label: string;
      standardEur: number;
      greenEur: number;
    }[];
    individualSupportDailyHintRange: {
      tier1Label: string;
      tier2Label: string;
      tier3Label: string;
      disclaimerTr: string;
    };
    organizationalSupportPerParticipantEur: number;
    preparatoryVisitPerParticipantEur: number;
    linguisticSupportEur: number;
    inclusionOrgSupportEur: number;
  };
  sourceMeta: SourceMetadata;
}

export const CALL_SOURCES: Record<CallYear, SourceMetadata> = {
  2026: {
    callYear: 2026,
    versionLabel: "Erasmus+ Programme Guide 2026 (v1 · Çağrı 2026)",
    sourceTitle: "European Commission — Erasmus+ Programme Guide",
    sourceUrl: "https://erasmus-plus.ec.europa.eu/erasmus-programme-guide",
    nationalAgencyTitle: "Türkiye Ulusal Ajansı (T.C. Dışişleri Bakanlığı AB Başkanlığı) — Teklif Çağrısı ve Rehberler",
    nationalAgencyUrl: "https://www.ua.gov.tr/",
    verifiedAt: "2026-12-12",
    verificationState: "verified",
    missingOrPendingNote:
      "KA122-SCH bireysel destek günlük tutarları Ulusal Ajans bazında izin verilen aralık içinde belirlenir; kesin sözleşme tutarı için Türkiye Ulusal Ajansı 2026 Uygulama El Kitabı tablosu kontrol edilmelidir.",
  },
  2027: {
    callYear: 2027,
    versionLabel: "2027 Ön Hazırlık Şeması (Resmî Rehber Doğrulaması Bekleniyor)",
    sourceTitle: "European Commission — Erasmus+ Programme Guide (2021–2027 Çerçevesi)",
    sourceUrl: "https://erasmus-plus.ec.europa.eu/erasmus-programme-guide",
    nationalAgencyTitle: "Türkiye Ulusal Ajansı — Duyurular",
    nationalAgencyUrl: "https://www.ua.gov.tr/",
    verifiedAt: "2026-12-12",
    verificationState: "needs_official_verification",
    missingOrPendingNote:
      "2027 çağrı yılına ait nihai Ulusal Ajans başvuru takvimi, güncel birim maliyet katsayıları ve olası üçüncü ülke ortaklık güncellemeleri resmî kaynakla doğrulanmalıdır.",
  },
};

/**
 * Avrupa ve çevresi ülke kayıtları (27 AB Üyesi + 6 İlişkili Üçüncü Ülke + Komşu İlişkili Olmayan Ülkeler)
 */
export const ERASMUS_COUNTRIES: ErasmusCountryRecord[] = [
  // --- 27 AB ÜYESİ ÜLKE ---
  { iso2: "AT", numericId: "040", nameTr: "Avusturya", nameEn: "Austria", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [14.55, 47.52], baseCategory2026: "eu_member_state" },
  { iso2: "BE", numericId: "056", nameTr: "Belçika", nameEn: "Belgium", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [4.47, 50.5], baseCategory2026: "eu_member_state" },
  { iso2: "BG", numericId: "100", nameTr: "Bulgaristan", nameEn: "Bulgaria", regionTr: "Orta ve Doğu Avrupa", individualSupportTier: 3, coordinates: [25.48, 42.73], baseCategory2026: "eu_member_state" },
  { iso2: "HR", numericId: "191", nameTr: "Hırvatistan", nameEn: "Croatia", regionTr: "Güney Avrupa", individualSupportTier: 3, coordinates: [15.98, 45.81], baseCategory2026: "eu_member_state" },
  { iso2: "CY", numericId: "196", nameTr: "Güney Kıbrıs Rum Yönetimi", nameEn: "Cyprus", regionTr: "Güney Avrupa", individualSupportTier: 2, coordinates: [33.38, 35.18], baseCategory2026: "eu_member_state" },
  { iso2: "CZ", numericId: "203", nameTr: "Çekya", nameEn: "Czechia", regionTr: "Orta ve Doğu Avrupa", individualSupportTier: 2, coordinates: [14.43, 50.08], baseCategory2026: "eu_member_state" },
  { iso2: "DK", numericId: "208", nameTr: "Danimarka", nameEn: "Denmark", regionTr: "Kuzey Avrupa", individualSupportTier: 1, coordinates: [10.0, 56.0], baseCategory2026: "eu_member_state" },
  { iso2: "EE", numericId: "233", nameTr: "Estonya", nameEn: "Estonia", regionTr: "Kuzey Avrupa", individualSupportTier: 2, coordinates: [25.01, 58.6], baseCategory2026: "eu_member_state" },
  { iso2: "FI", numericId: "246", nameTr: "Finlandiya", nameEn: "Finland", regionTr: "Kuzey Avrupa", individualSupportTier: 1, coordinates: [24.94, 60.17], baseCategory2026: "eu_member_state" },
  { iso2: "FR", numericId: "250", nameTr: "Fransa", nameEn: "France", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [2.35, 47.0], baseCategory2026: "eu_member_state" },
  { iso2: "DE", numericId: "276", nameTr: "Almanya", nameEn: "Germany", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [10.45, 51.16], baseCategory2026: "eu_member_state" },
  { iso2: "GR", numericId: "300", nameTr: "Yunanistan", nameEn: "Greece", regionTr: "Güney Avrupa", individualSupportTier: 2, coordinates: [23.72, 38.0], baseCategory2026: "eu_member_state" },
  { iso2: "HU", numericId: "348", nameTr: "Macaristan", nameEn: "Hungary", regionTr: "Orta ve Doğu Avrupa", individualSupportTier: 3, coordinates: [19.04, 47.5], baseCategory2026: "eu_member_state" },
  { iso2: "IE", numericId: "372", nameTr: "İrlanda", nameEn: "Ireland", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [-8.24, 53.41], baseCategory2026: "eu_member_state" },
  { iso2: "IT", numericId: "380", nameTr: "İtalya", nameEn: "Italy", regionTr: "Güney Avrupa", individualSupportTier: 1, coordinates: [12.5, 42.8], baseCategory2026: "eu_member_state" },
  { iso2: "LV", numericId: "428", nameTr: "Letonya", nameEn: "Latvia", regionTr: "Kuzey Avrupa", individualSupportTier: 2, coordinates: [24.1, 56.95], baseCategory2026: "eu_member_state" },
  { iso2: "LT", numericId: "440", nameTr: "Litvanya", nameEn: "Lithuania", regionTr: "Kuzey Avrupa", individualSupportTier: 3, coordinates: [25.28, 54.69], baseCategory2026: "eu_member_state" },
  { iso2: "LU", numericId: "442", nameTr: "Lüksemburg", nameEn: "Luxembourg", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [6.13, 49.61], baseCategory2026: "eu_member_state" },
  { iso2: "MT", numericId: "470", nameTr: "Malta", nameEn: "Malta", regionTr: "Güney Avrupa", individualSupportTier: 2, coordinates: [14.51, 35.9], baseCategory2026: "eu_member_state" },
  { iso2: "NL", numericId: "528", nameTr: "Hollanda", nameEn: "Netherlands", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [4.9, 52.37], baseCategory2026: "eu_member_state" },
  { iso2: "PL", numericId: "616", nameTr: "Polonya", nameEn: "Poland", regionTr: "Orta ve Doğu Avrupa", individualSupportTier: 3, coordinates: [19.94, 51.9], baseCategory2026: "eu_member_state" },
  { iso2: "PT", numericId: "620", nameTr: "Portekiz", nameEn: "Portugal", regionTr: "Güney Avrupa", individualSupportTier: 2, coordinates: [-9.14, 38.72], baseCategory2026: "eu_member_state" },
  { iso2: "RO", numericId: "642", nameTr: "Romanya", nameEn: "Romania", regionTr: "Orta ve Doğu Avrupa", individualSupportTier: 3, coordinates: [26.1, 44.43], baseCategory2026: "eu_member_state" },
  { iso2: "SK", numericId: "703", nameTr: "Slovakya", nameEn: "Slovakia", regionTr: "Orta ve Doğu Avrupa", individualSupportTier: 2, coordinates: [19.7, 48.67], baseCategory2026: "eu_member_state" },
  { iso2: "SI", numericId: "705", nameTr: "Slovenya", nameEn: "Slovenia", regionTr: "Güney Avrupa", individualSupportTier: 2, coordinates: [14.51, 46.06], baseCategory2026: "eu_member_state" },
  { iso2: "ES", numericId: "724", nameTr: "İspanya", nameEn: "Spain", regionTr: "Güney Avrupa", individualSupportTier: 2, coordinates: [-3.7, 40.42], baseCategory2026: "eu_member_state" },
  { iso2: "SE", numericId: "752", nameTr: "İsveç", nameEn: "Sweden", regionTr: "Kuzey Avrupa", individualSupportTier: 1, coordinates: [18.06, 59.33], baseCategory2026: "eu_member_state" },

  // --- ERASMUS+ PROGRAMINA İLİŞKİLİ ÜÇÜNCÜ ÜLKELER (6 Ülke) ---
  { iso2: "TR", numericId: "792", nameTr: "Türkiye", nameEn: "Türkiye", regionTr: "Güneydoğu Avrupa & Anadolu", individualSupportTier: 3, coordinates: [32.85, 39.93], baseCategory2026: "third_country_associated" },
  { iso2: "NO", numericId: "578", nameTr: "Norveç", nameEn: "Norway", regionTr: "Kuzey Avrupa", individualSupportTier: 1, coordinates: [10.75, 59.91], baseCategory2026: "third_country_associated" },
  { iso2: "IS", numericId: "352", nameTr: "İzlanda", nameEn: "Iceland", regionTr: "Kuzey Avrupa", individualSupportTier: 1, coordinates: [-21.94, 64.15], baseCategory2026: "third_country_associated" },
  { iso2: "LI", numericId: "438", nameTr: "Lihtenştayn", nameEn: "Liechtenstein", regionTr: "Batı Avrupa", individualSupportTier: 1, coordinates: [9.52, 47.14], baseCategory2026: "third_country_associated" },
  { iso2: "MK", numericId: "807", nameTr: "Kuzey Makedonya", nameEn: "North Macedonia", regionTr: "Güneydoğu Avrupa & Anadolu", individualSupportTier: 3, coordinates: [21.43, 41.99], baseCategory2026: "third_country_associated" },
  { iso2: "RS", numericId: "688", nameTr: "Sırbistan", nameEn: "Serbia", regionTr: "Güneydoğu Avrupa & Anadolu", individualSupportTier: 3, coordinates: [20.46, 44.81], baseCategory2026: "third_country_associated" },

  // --- PROGRAMA İLİŞKİLİ OLMAYAN KOMŞU / ÜÇÜNCÜ ÜLKELER (Eylem türüne göre koşullu veya uygun değil) ---
  {
    iso2: "GB",
    numericId: "826",
    nameTr: "Birleşik Krallık",
    nameEn: "United Kingdom",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [-0.12, 51.5],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr:
      "Programa ilişkili ülke değildir (Bölge 14). KA122-SCH ve KA210 kapsamında başvuru sahibi olamaz; KA220'de yalnızca kanıtlanmış yüksek katma değer varsa ortak olarak değerlendirilebilir (resmî rehber koşullarını doğrulayın).",
  },
  {
    iso2: "CH",
    numericId: "756",
    nameTr: "İsviçre",
    nameEn: "Switzerland",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [7.45, 46.95],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr:
      "Programa ilişkili ülke statüsü ilgili çağrı yılının katılım anlaşmasına bağlıdır (Bölge 14). Başvuru sahibi olarak uygun değildir; KA220 katma değer kurallarını çağrı rehberinden doğrulayın.",
  },
  {
    iso2: "AL",
    numericId: "008",
    nameTr: "Arnavutluk",
    nameEn: "Albania",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [19.82, 41.33],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr: "Batı Balkanlar (Bölge 1 — Programa İlişkili Olmayan Üçüncü Ülke). Eylem bazlı özel uygunluk koşullarını kontrol edin.",
  },
  {
    iso2: "BA",
    numericId: "070",
    nameTr: "Bosna-Hersek",
    nameEn: "Bosnia and Herzegovina",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [18.41, 43.86],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr: "Batı Balkanlar (Bölge 1 — Programa İlişkili Olmayan Üçüncü Ülke). Eylem bazlı özel uygunluk koşullarını kontrol edin.",
  },
  {
    iso2: "ME",
    numericId: "499",
    nameTr: "Karadağ",
    nameEn: "Montenegro",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [19.26, 42.44],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr: "Batı Balkanlar (Bölge 1 — Programa İlişkili Olmayan Üçüncü Ülke). Eylem bazlı özel uygunluk koşullarını kontrol edin.",
  },
  {
    iso2: "UA",
    numericId: "804",
    nameTr: "Ukrayna",
    nameEn: "Ukraine",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [30.52, 50.45],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr: "Doğu Ortaklığı (Bölge 2 — Programa İlişkili Olmayan Üçüncü Ülke). KA220 veya özel çağrı istisnalarını resmî rehberden kontrol edin.",
  },
  {
    iso2: "MD",
    numericId: "498",
    nameTr: "Moldova",
    nameEn: "Moldova",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [28.86, 47.01],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr: "Doğu Ortaklığı (Bölge 2 — Programa İlişkili Olmayan Üçüncü Ülke).",
  },
  {
    iso2: "GE",
    numericId: "268",
    nameTr: "Gürcistan",
    nameEn: "Georgia",
    regionTr: "Komşu / Diğer Avrupa",
    coordinates: [44.78, 41.72],
    baseCategory2026: "third_country_non_associated_conditional",
    conditionalNoteTr: "Doğu Ortaklığı (Bölge 2 — Programa İlişkili Olmayan Üçüncü Ülke).",
  },
];

export interface EvaluatedCountryEligibility {
  country: ErasmusCountryRecord;
  category: CountryEligibilityCategory;
  canBeApplicant: boolean;
  canBeFullPartner: boolean;
  canBeConditionalHostOrPartner: boolean;
  statusLabelTr: string;
  explanationTr: string;
  verificationState: VerificationState;
}

/**
 * Ülke uygunluğunu eylem türü ve çağrı yılına göre dinamik ve sürümlü olarak hesaplar.
 */
export function evaluateCountryEligibility(
  iso2OrNumeric: string,
  actionCode: ActionCode,
  callYear: CallYear
): EvaluatedCountryEligibility | null {
  const country = ERASMUS_COUNTRIES.find(
    (c) => c.iso2 === iso2OrNumeric || c.numericId === iso2OrNumeric
  );
  if (!country) return null;

  const callSource = CALL_SOURCES[callYear];
  const verificationState = callSource.verificationState;

  if (country.baseCategory2026 === "eu_member_state") {
    return {
      country,
      category: "eu_member_state",
      canBeApplicant: true,
      canBeFullPartner: true,
      canBeConditionalHostOrPartner: true,
      statusLabelTr: "AB Üyesi Ülke · Tam Katılımcı",
      explanationTr: `${country.nameTr}, AB Üyesi Ülke statüsünde ${actionCode} (${callYear}) kapsamında başvuru sahibi veya tam ortak olabilir.`,
      verificationState,
    };
  }

  if (country.baseCategory2026 === "third_country_associated") {
    return {
      country,
      category: "third_country_associated",
      canBeApplicant: true,
      canBeFullPartner: true,
      canBeConditionalHostOrPartner: true,
      statusLabelTr: "Programa İlişkili Üçüncü Ülke · Tam Katılımcı",
      explanationTr: `${country.nameTr}, Erasmus+ Programına İlişkili Üçüncü Ülke statüsündedir. ${actionCode} (${callYear}) eyleminde AB üyesi ülkelerle eşit başvuru ve ortaklık hakkına sahiptir.`,
      verificationState,
    };
  }

  // Programa ilişkili olmayan üçüncü ülkeler eylem türüne göre ayrışır:
  if (actionCode === "KA220-SCH") {
    return {
      country,
      category: "third_country_non_associated_conditional",
      canBeApplicant: false,
      canBeFullPartner: false,
      canBeConditionalHostOrPartner: true,
      statusLabelTr: "İlişkili Olmayan Üçüncü Ülke · Yalnızca İstisnai/Koşullu Ortak",
      explanationTr:
        country.conditionalNoteTr ||
        `${country.nameTr}, KA220-SCH kapsamında başvuru sahibi olamaz ve asgari 3 program ülkesi şartına sayılmaz; yalnızca projeye zorunlu Avrupa katma değeri kanıtlanırsa ortak olarak eklenebilir.`,
      verificationState: "needs_official_verification",
    };
  }

  if (actionCode === "KA210-SCH" || actionCode === "KA210-ADU" || actionCode === "KA210-YOU") {
    return {
      country,
      category: "third_country_non_associated_conditional",
      canBeApplicant: false,
      canBeFullPartner: false,
      canBeConditionalHostOrPartner: false,
      statusLabelTr: "İlişkili Olmayan Üçüncü Ülke · KA210 İçin Uygun Değil",
      explanationTr: `${country.nameTr}, Programa İlişkili Olmayan Üçüncü Ülkedir. Küçük Ölçekli Ortaklıklar (${actionCode}) yalnızca AB Üyesi Ülkeler ve Programa İlişkili Üçüncü Ülkeler arasında kurulabilir.`,
      verificationState,
    };
  }

  // KA122-SCH / KA122-ADU / KA121-VET (KA1 Hareketlilik)
  return {
    country,
    category: "third_country_non_associated_conditional",
    canBeApplicant: false,
    canBeFullPartner: false,
    canBeConditionalHostOrPartner: actionCode === "KA121-VET",
    statusLabelTr: "İlişkili Olmayan Üçüncü Ülke · Başvuru Sahibi Olamaz",
    explanationTr:
      actionCode === "KA121-VET"
        ? `${country.nameTr}, KA121-VET kapsamında başvuru sahibi olamaz. Akredite kurumların uluslararası staj/giden hareketlilik koşulları için ${callYear} Program Rehberi KA121-VET kuralları resmî kaynakla doğrulanmalıdır.`
        : `${country.nameTr}, ${actionCode} kapsamında başvuru sahibi olamaz. Giden hareketliliklerin (ev sahibi kurum) uygunluğu için ${callYear} Program Rehberi Bölge 13–14 kuralları resmî kaynakla doğrulanmalıdır.`,
    verificationState: "needs_official_verification",
  };
}

const KA122_UNIT_COST_2026: ActionRuleSpec["unitCostReference"] = {
  verificationState: "verified",
  noteTr:
    "2026/2027 AB Webform (af-ui-forms v4.4.1-10) birim maliyet katsayıları esas alınmıştır: Kurumsal Destek işbaşı gözlem/öğretim/bireysel öğrenici için 350 €/katılımcı, kurs/grup/davetli uzman için 100 €/katılımcı; Hazırlık Ziyareti 680 €/kişi (azami 3 kişi); Dil Desteği 150 €/kişi (OLS hariç); Kapsayıcılık Kurumsal Desteği 125 €/kişi; Kurs Ücreti 80 €/gün (azami 800 €). Kesin sözleşme tutarlarını Ulusal Ajans canlı formundan doğrulayın.",
  travelBands: [
    { bandId: "10-99", label: "10 – 99 km", standardEur: 28, greenEur: 56 },
    { bandId: "100-499", label: "100 – 499 km", standardEur: 211, greenEur: 285 },
    { bandId: "500-1999", label: "500 – 1.999 km", standardEur: 309, greenEur: 417 },
    { bandId: "2000-2999", label: "2.000 – 2.999 km", standardEur: 395, greenEur: 535 },
    { bandId: "3000-3999", label: "3.000 – 3.999 km", standardEur: 580, greenEur: 785 },
    { bandId: "4000-7999", label: "4.000 – 7.999 km", standardEur: 1188, greenEur: 1188 },
    { bandId: "8000+", label: "8.000 km ve üzeri", standardEur: 1735, greenEur: 1735 },
  ],
  individualSupportDailyHintRange: {
    tier1Label: "Grup 1 (DK, FI, SE, IE, LU, NL, AT, BE, FR, DE, IT, NO, IS, LI)",
    tier2Label: "Grup 2 (ES, PT, GR, CY, MT, CZ, EE, LV, SK, SI)",
    tier3Label: "Grup 3 (TR, PL, RO, BG, HU, HR, LT, MK, RS)",
    disclaimerTr:
      "Günlük bireysel destek tutarları personel/öğrenici türüne ve 1–14. gün / 15+ gün kademesine göre Ulusal Ajans uygulama tablosunda belirlenir. Kesin tutarı başvuru formunda doğrulayın.",
  },
  organizationalSupportPerParticipantEur: 350,
  preparatoryVisitPerParticipantEur: 680,
  linguisticSupportEur: 150,
  inclusionOrgSupportEur: 125,
};

export function getActionRuleSpec(
  actionCode: ActionCode,
  callYear: CallYear
): ActionRuleSpec {
  const sourceMeta = CALL_SOURCES[callYear];

  if (actionCode === "KA121-VET") {
    return {
      code: "KA121-VET",
      callYear,
      keyAction: "KA1",
      sectorTr: "Mesleki Eğitim (VET)",
      titleTr:
        "Mesleki Eğitimde Akredite Kurumlar için Öğrenici ve Personel Hareketliliği (KA121-VET)",
      shortDescTr:
        "Geçerli KA120-VET Erasmus Akreditasyonuna sahip kurumların veya hareketlilik konsorsiyumlarının onaylı Erasmus Planı doğrultusunda yıllık hibe talep ettiği birim maliyetli (unit cost) proje türü.",
      budgetModel: "unit_cost",
      durationMonths: {
        min: 15,
        max: 24,
        recommendedNoteTr:
          "Akredite KA121 yıllık hibe sözleşmeleri standart olarak 15 ay süreyle başlar (toplam proje süresi azami 24 aya kadar uzatılabilir; Ulusal Ajans sözleşme koşulları doğrulanmalıdır).",
      },
      partnershipRule: {
        minOrganizations: 1,
        minProgrammeCountries: 1,
        isSingleApplicantWithHostingPartners: true,
        ruleSummaryTr:
          "Başvuru geçerli KA120-VET akreditasyonuna sahip tek kurum veya akredite konsorsiyum koordinatörü tarafından Ulusal Ajansa yapılır. Faaliyetler için yurt dışı ev sahibi mesleki eğitim okulu, işletme veya eğitim merkezi planlanır.",
        eligibleOrgTypesTr: [
          "KA120-VET Erasmus Akreditasyonuna sahip mesleki/teknik eğitim kurumları ve eğitim merkezleri",
          "Akredite Mesleki Eğitim Hareketlilik Konsorsiyumu koordinatörleri",
        ],
      },
      activitiesTr: [
        {
          id: "vet-learner-short",
          labelTr: "Mesleki Eğitim Öğrenicileri Kısa Dönemli Hareketliliği",
          durationDaysRange: "10 – 89 gün",
          ruleNoteTr:
            "Ortak mesleki okul veya işletmede iş temelli mesleki staj/uygulamalı öğrenme (daha az imkânlılar için asgari 2 gün).",
        },
        {
          id: "vet-erasmuspro",
          labelTr: "ErasmusPro Uzun Dönemli Öğrenici Hareketliliği",
          durationDaysRange: "90 – 365 gün",
          ruleNoteTr:
            "İşletmelerde veya mesleki eğitim sağlayıcılarında uzun dönemli uygulamalı staj; kapsayıcılık ve öğrenme çıktısı (ECVET/Europass) planı gerekir.",
        },
        {
          id: "vet-skills-comp",
          labelTr: "Uluslararası Mesleki Beceri Yarışmalarına Katılım",
          durationDaysRange: "1 – 10 gün",
          ruleNoteTr:
            "Öğrenciler ve eşlik eden mentor öğretmenlerle uluslararası sektör yarışmalarına katılım.",
        },
        {
          id: "vet-staff-shadowing",
          labelTr: "Mesleki Eğitim Personeli İşbaşı Gözlem & Öğretim Görevi",
          durationDaysRange: "2 – 60 gün (gözlem) / 2 – 365 gün (öğretim)",
          ruleNoteTr:
            "2026 Rehber Kuralı: Aynı ev sahibi kurumda aynı mentoru aynı anda en fazla 2 personel gözlemleyebilir.",
        },
      ],
      requiredApplicationSections: [
        {
          id: "erasmus_plan_link",
          titleTr: "Onaylı Erasmus Planı Hedefleri ve Yıllık İlerleme",
          descriptionTr:
            "Akredite kurumun onaylı Erasmus Planı hedefleriyle bağlantısı ve yıllık hareketlilik kapsamı (bu form KA122 gibi tam puanlı rekabetçi proje metni değil, yıllık hibe dağıtım talebidir).",
          minCharsRecommended: 120,
        },
        {
          id: "vet_activities_targets",
          titleTr: "Planlanan Mesleki Hareketlilik Faaliyetleri ve Hedef Sayılar",
          descriptionTr:
            "Kısa/uzun dönem (ErasmusPro) öğrenici stajları, personel gözlemi/öğretim hedefleri ve işletme ortaklıkları.",
          minCharsRecommended: 130,
        },
        {
          id: "quality_standards",
          titleTr: "Erasmus Kalite Standartları, Kapsayıcılık ve Güvenlik",
          descriptionTr:
            "İş yeri güvenliği, staj sözleşmeleri, mentorluk, Europass/öğrenme çıktılarının tanınması ve yeşil/dijital uygulamalar.",
          minCharsRecommended: 120,
        },
        {
          id: "budget_unit_cost",
          titleTr: "Birim Maliyet Hibe Talebi ve Katılımcı Dağılımı",
          descriptionTr:
            "Mesafe bandı, yeşil seyahat, günlük bireysel destek, kurumsal destek ve kapsayıcılık destek tutarlarının faaliyet hedefleriyle tutarlılığı.",
          minCharsRecommended: 110,
        },
      ],
      awardCriteria: [
        {
          id: "erasmus_plan_coherence",
          titleTr: "Onaylı Erasmus Planı ile Tutarlılık",
          titleEn: "Coherence with the approved Erasmus Plan",
          maxPoints: 40,
          minPassPoints: 20,
          checkPromptsTr: [
            "Talep edilen yıllık hareketlilik hedefleri onaylı KA120-VET Erasmus Planı hedeflerini destekliyor mu?",
          ],
        },
        {
          id: "targets_absorption",
          titleTr: "Hedeflerin Gerçekçiliği ve Bütçe Emme Kapasitesi",
          titleEn: "Realism of targets and absorption capacity",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Öğrenici/stajyer ve işletme hedefleri kurumun geçmiş uygulama kapasitesiyle orantılı mı?",
          ],
        },
        {
          id: "quality_inclusion",
          titleTr: "Kalite Standartları, Kapsayıcılık ve Yeşil Uygulamalar",
          titleEn: "Quality standards, inclusion and green practices",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Daha az imkânlı VET öğrencileri, iş sağlığı-güvenliği ve öğrenme çıktılarının tanınması güvence altına alınmış mı?",
          ],
        },
      ],
      totalPassThreshold: 60,
      unitCostReference: {
        ...KA122_UNIT_COST_2026!,
        verificationState: sourceMeta.verificationState,
        noteTr:
          "KA121-VET yıllık hibe tutarı Ulusal Ajansın mevcut bütçe zarfı ve kurumun geçmiş performans/puan dağıtım kurallarına göre belirlenir; kesin günlük staj ve personel oranları Türkiye Ulusal Ajansı 2026 VET El Kitabı ve canlı Webform üzerinden doğrulanmalıdır.",
      },
      sourceMeta,
    };
  }

  if (actionCode === "KA122-ADU") {
    return {
      code: "KA122-ADU",
      callYear,
      keyAction: "KA1",
      sectorTr: "Yetişkin Eğitimi (ADU)",
      titleTr:
        "Yetişkin Eğitiminde Öğrenici ve Personel için Kısa Dönemli Hareketlilik Projeleri (KA122-ADU)",
      shortDescTr:
        "Halk eğitimi merkezleri ve yetişkin eğitimi kurumlarının 6–18 ay içinde en fazla 30 öğrenici ve personel hareketliliği gerçekleştirdiği resmî birim maliyetli (unit cost) proje türü.",
      budgetModel: "unit_cost",
      durationMonths: {
        min: 6,
        max: 18,
        recommendedNoteTr:
          "6 ile 18 ay arası seçilir (örn. 8, 12 veya 15 ay). Kısa dönemli KA122-ADU projelerinde en fazla 30 katılımcı hareketliliği desteklenir.",
      },
      partnershipRule: {
        minOrganizations: 1,
        minProgrammeCountries: 1,
        isSingleApplicantWithHostingPartners: true,
        ruleSummaryTr:
          "Resmî AB Webformunda 'Participating organisations' bölümüne YALNIZCA başvuru sahibi kurum OID'si (ve varsa yalnızca idari destek veren 'supporting organisation') yazılır. Ev sahibi kurumlar OID olarak bu bölüme EKLENMEZ; hedef ülkeler 'Activities' akışlarında belirtilir.",
        eligibleOrgTypesTr: [
          "Halk Eğitimi Merkezleri (Adult education centres) ve yaygın eğitim kurumları",
          "Yetişkin eğitimi sunan kamu kurumları, belediyeler, dernek/STK ve enstitüler",
        ],
      },
      activitiesTr: [
        {
          id: "job-shadowing",
          labelTr: "Personel İşbaşı Gözlem (Job-shadowing)",
          durationDaysRange: "2 – 60 gün (seyahat hariç)",
          ruleNoteTr: "Kurumsal destek 350 €/katılımcı. Aynı mentoru aynı anda en fazla 2 katılımcı gözlemleyebilir.",
        },
        {
          id: "courses-training",
          labelTr: "Personel Kurs ve Eğitim (Courses and training)",
          durationDaysRange: "2 – 30 gün (kurs ücreti azami 10 gün / 800 €)",
          ruleNoteTr: "Kurumsal destek 100 €/katılımcı, kurs ücreti 80 €/gün (azami 800 €).",
        },
        {
          id: "group-adult",
          labelTr: "Yetişkin Öğrenicilerin Grup Hareketliliği",
          durationDaysRange: "2 – 30 gün",
          ruleNoteTr: "Kurumsal destek 100 €/katılımcı. En az 2 yetişkin kursiyer ile grup öğrenme hareketliliği.",
        },
        {
          id: "individual-adult",
          labelTr: "Yetişkin Öğrenicilerin Bireysel Öğrenme Hareketliliği",
          durationDaysRange: "10 – 365 gün (daha az imkânlılarda asgari 2 gün)",
          ruleNoteTr: "Kurumsal destek 350 €/katılımcı.",
        },
        {
          id: "teaching-assignments",
          labelTr: "Öğretim veya Eğitim Görevlendirmesi",
          durationDaysRange: "2 – 365 gün",
          ruleNoteTr: "Kurumsal destek 350 €/katılımcı.",
        },
      ],
      requiredApplicationSections: [
        {
          id: "background_needs",
          titleTr: "Background — Kurum Profili, Programlar ve Geçmiş Katılım",
          descriptionTr: "Kurumun kamu/kâr amacı gütmeyen statüsü, ana faaliyetleri, öğrenici profilleri, deneyim yılı, kursiyer/öğretmen/diğer personel sayıları.",
          minCharsRecommended: 140,
        },
        {
          id: "objectives",
          titleTr: "Project Objectives — İhtiyaçlar, Hedef Listesi (Objective 1..N) ve Konular",
          descriptionTr: "Somut ihtiyaç analizi, en az 1–3 ayrı Objective kartı (Title, Explanation, Measuring success) ve en fazla 3 resmî Topic seçimi.",
          minCharsRecommended: 140,
        },
        {
          id: "activities_participants",
          titleTr: "Activities — Hareketlilik Akışları ve 5 Resmî Açıklama Sorusu",
          descriptionTr: "JOBSH-01 / COURS-01 / GRP-01 akış tablosu ile içerik, öğrenme çıktıları, değerlendirme, hedef bağlantısı ve ev sahibi bulma yöntemi (EPALE).",
          minCharsRecommended: 140,
        },
        {
          id: "followup_impact",
          titleTr: "Follow-up — Temel İlkeler, Ekip Görevleri, Entegrasyon ve Paylaşım",
          descriptionTr: "Kapsayıcılık/yeşil/dijital ilkeler, kişisel isim yazmadan ekip rolleri, kurum içi entegrasyon ve AB fon görünürlüğü.",
          minCharsRecommended: 120,
        },
      ],
      awardCriteria: [
        {
          id: "relevance",
          titleTr: "Projenin Uygunluğu (Relevance)",
          titleEn: "Relevance of the project",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Kurumun yetişkin öğrenicilere yönelik somut ihtiyaçları ve Avrupa bağlamı kanıtlı mı?",
            "List of objectives altındaki her hedef ölçülebilir ve ihtiyaçlarla doğrudan eşleşiyor mu?",
          ],
        },
        {
          id: "design",
          titleTr: "Proje Tasarım ve Uygulama Kalitesi",
          titleEn: "Quality of project design and implementation",
          maxPoints: 40,
          minPassPoints: 20,
          checkPromptsTr: [
            "Hareketlilik akışları (süre, katılımcı, destinasyon, bütçe) hedeflere ulaşmaya elverişli mi?",
            "Ev sahibi kurum arama süreci (EPALE vb.) ve kalite standartları net mi?",
          ],
        },
        {
          id: "followup",
          titleTr: "Takip Eylemlerinin Kalitesi",
          titleEn: "Quality of follow-up",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Kazanımların olağan kurs/programlara entegrasyonu ve paylaşım kanalları somut mu?",
          ],
        },
      ],
      totalPassThreshold: 60,
      unitCostReference: {
        ...KA122_UNIT_COST_2026!,
        verificationState: sourceMeta.verificationState,
      },
      sourceMeta,
    };
  }

  if (actionCode === "KA122-SCH") {
    return {
      code: "KA122-SCH",
      callYear,
      keyAction: "KA1",
      sectorTr: "Okul Eğitimi (SCH)",
      titleTr: "Okul Eğitiminde Öğrenci ve Personel için Kısa Dönemli Hareketlilik Projeleri",
      shortDescTr:
        "Akreditasyonu olmayan okulların 6–18 ay içinde sınırlı sayıda öğrenci ve personel öğrenme hareketliliği düzenlemesini sağlayan birim maliyetli (unit cost) proje türü.",
      budgetModel: "unit_cost",
      durationMonths: {
        min: 6,
        max: 18,
        recommendedNoteTr: "6 ile 18 ay arası seçilir. Azami 30 katılımcı hareketliliği sınırı bulunur.",
      },
      partnershipRule: {
        minOrganizations: 1,
        minProgrammeCountries: 1,
        isSingleApplicantWithHostingPartners: true,
        ruleSummaryTr:
          "Başvuru tek bir okul/kurum tarafından kendi Ulusal Ajansına yapılır (konsorsiyum başvurusu yapılamaz). Ancak faaliyetlerin gerçekleşeceği en az 1 yurt dışı ev sahibi kurum planlanmalıdır.",
        eligibleOrgTypesTr: [
          "Okul öncesi, ilkokul, ortaokul ve lise düzeyinde genel/mesleki eğitim veren okullar",
          "Yerel/bölgesel okul eğitimi otoriteleri ve koordinasyon kurumları (Ulusal Ajans uygunluk listesine göre)",
        ],
      },
      activitiesTr: [
        {
          id: "pupil-group",
          labelTr: "Öğrenci Grup Hareketliliği",
          durationDaysRange: "2 – 30 gün (seyahat hariç)",
          ruleNoteTr: "En az 2 öğrenci; refakatçi öğretmen eşliğinde ortak bir okulda akran öğrenmesi.",
        },
        {
          id: "pupil-short",
          labelTr: "Kısa Dönemli Bireysel Öğrenci Hareketliliği",
          durationDaysRange: "10 – 29 gün",
          ruleNoteTr: "Bireysel öğrenme programı gerekir; daha az imkânlı katılımcılar için asgari 2 gün.",
        },
        {
          id: "job-shadowing",
          labelTr: "Personel İşbaşı Gözlem (Job Shadowing)",
          durationDaysRange: "2 – 60 gün",
          ruleNoteTr:
            "2026 Rehber Kuralı: Aynı ev sahibi kurumda aynı mentoru aynı anda en fazla 2 katılımcı gözlemleyebilir.",
        },
        {
          id: "courses-training",
          labelTr: "Personel Kurs ve Eğitim Faaliyeti",
          durationDaysRange: "2 – 10 gün (kurs ücreti desteği azami 10 gün)",
          ruleNoteTr: "Erasmus+ Kalite Standartlarına uygun yapılandırılmış kurs; pasif konferanslar uygun değildir.",
        },
      ],
      requiredApplicationSections: [
        {
          id: "background_needs",
          titleTr: "Kurumsal Arka Plan ve İhtiyaç Analizi",
          descriptionTr: "Okulun mevcut gelişim alanları, öğretmen/öğrenci ihtiyaçları ve bu ihtiyaçların nasıl tespit edildiği.",
          minCharsRecommended: 140,
        },
        {
          id: "objectives",
          titleTr: "Proje Hedefleri (Avrupa Kalkınma Planı Uyumu)",
          descriptionTr: "Somut, ölçülebilir, gerçekçi hedefler ve okulun kurumsal gelişim stratejisiyle bağı.",
          minCharsRecommended: 120,
        },
        {
          id: "activities_participants",
          titleTr: "Hareketlilik Faaliyetleri ve Katılımcı Seçimi",
          descriptionTr: "Faaliyet türleri, katılımcı profili, şeffaf/kapsayıcı seçim ölçütleri ve hazırlık süreci.",
          minCharsRecommended: 140,
        },
        {
          id: "followup_impact",
          titleTr: "Takip, Öğrenme Çıktılarının Tanınması ve Yaygınlaştırma",
          descriptionTr: "Europass / öğrenme çıktılarının değerlendirilmesi, okul içine aktarım ve yerel paylaşım.",
          minCharsRecommended: 120,
        },
      ],
      awardCriteria: [
        {
          id: "relevance",
          titleTr: "Projenin Uygunluğu (Relevance)",
          titleEn: "Relevance of the project",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Okulun somut ihtiyaçları ile seçilen Erasmus+ öncelikleri doğrudan bağlantılı mı?",
            "Hedefler net, ölçülebilir ve gerçekçi biçimde tanımlanmış mı?",
          ],
        },
        {
          id: "design",
          titleTr: "Proje Tasarım ve Uygulama Kalitesi",
          titleEn: "Quality of project design and implementation",
          maxPoints: 40,
          minPassPoints: 20,
          checkPromptsTr: [
            "Planlanan hareketlilik türleri ve süreleri hedeflere ulaşmak için uygun mu?",
            "Katılımcı seçimi şeffaf, adil ve daha az imkânlı bireyleri kapsayıcı mı?",
          ],
        },
        {
          id: "followup",
          titleTr: "Takip Eylemlerinin Kalitesi",
          titleEn: "Quality of follow-up",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Kazanılan yeterliliklerin okulda kalıcı değişime dönüşme planı açık mı?",
            "Sonuçların kurum içi ve dışı yaygınlaştırma adımları somut mu?",
          ],
        },
      ],
      totalPassThreshold: 60,
      unitCostReference: {
        ...KA122_UNIT_COST_2026!,
        verificationState: sourceMeta.verificationState,
      },
      sourceMeta,
    };
  }

  if (actionCode === "KA210-SCH" || actionCode === "KA210-ADU" || actionCode === "KA210-YOU") {
    const isYouth = actionCode === "KA210-YOU";
    const isAdult = actionCode === "KA210-ADU";
    return {
      code: actionCode,
      callYear,
      keyAction: "KA2",
      sectorTr: isYouth
        ? "Gençlik (YOU)"
        : isAdult
          ? "Yetişkin Eğitimi (ADU)"
          : "Okul Eğitimi (SCH)",
      titleTr: isYouth
        ? "Gençlik Alanında Küçük Ölçekli Ortaklıklar (KA210-YOU)"
        : isAdult
          ? "Yetişkin Eğitiminde Küçük Ölçekli Ortaklıklar (KA210-ADU)"
          : "Okul Eğitiminde Küçük Ölçekli Ortaklıklar (KA210-SCH)",
      shortDescTr:
        "Programa yeni katılan, yerel veya daha küçük kapasiteli kurumların sınır ötesi iş birliği kurmasını kolaylaştıran sabit götürü hibeli (30.000 € veya 60.000 €) ortaklık modeli.",
      budgetModel: "lump_sum",
      lumpSumTiersEur: [30000, 60000],
      durationMonths: {
        min: 6,
        max: 24,
        recommendedNoteTr: "Başvuru aşamasında faaliyet kapsamına göre 6 ile 24 ay arasında seçilir.",
      },
      partnershipRule: {
        minOrganizations: 2,
        minProgrammeCountries: 2,
        isSingleApplicantWithHostingPartners: false,
        ruleSummaryTr:
          "En az 2 farklı Program Ülkesinden (AB Üyesi veya Programa İlişkili Üçüncü Ülke) asgari 2 kurum ortaklığı zorunludur.",
        eligibleOrgTypesTr: isYouth
          ? [
              "Gençlik STK'ları, dernekler, belediye gençlik merkezleri",
              "Gençlik çalışması yürüten kamu/özel kurumlar ve kayıtlı olmayan gençlik grupları (rehber koşullarıyla)",
            ]
          : isAdult
            ? [
                "Halk eğitimi merkezleri, yetişkin eğitimi kurumları ve yaygın eğitim merkezleri",
                "Belediyeler, STK'lar, kütüphaneler ve yaşam boyu öğrenme dernekleri",
              ]
            : [
                "Okullar, eğitim müdürlükleri, öğretmen mesleki gelişim kurumları",
                "Okul eğitimi alanında faaliyet gösteren STK'lar, kütüphaneler ve yerel eğitim paydaşları",
              ],
      },
      activitiesTr: [
        {
          id: "transnational-meetings",
          labelTr: "Ulusötesi Proje Yönetimi ve Eşgüdüm Toplantıları",
          durationDaysRange: "Proje süresince",
          ruleNoteTr: "Seçilen götürü hibe (30.000 € / 60.000 €) içindeki faaliyet bütçesinde gerekçelendirilir.",
        },
        {
          id: "joint-workshops",
          labelTr: isYouth
            ? "Gençlik Çalıştayları, Akran Öğrenmesi ve Yerel Katılım Faaliyetleri"
            : "Ortak Öğrenme-Öğretme Atölyeleri ve İyi Uygulama Değişimi",
          durationDaysRange: "Proje takvimine göre",
          ruleNoteTr: "Her faaliyetin maliyeti, katılımcı sayısı ve beklenen çıktısı net biçimde açıklanmalıdır.",
        },
        {
          id: "local-dissemination",
          labelTr: "Yerel Yaygınlaştırma ve Topluluk Paylaşım Etkinlikleri",
          durationDaysRange: "Son çeyrek / süreç boyu",
          ruleNoteTr: "Üretilen materyallerin açık erişimli paylaşımı beklenir.",
        },
      ],
      requiredApplicationSections: [
        {
          id: "relevance_context",
          titleTr: "Bağlam, İhtiyaç Analizi ve Öncelik Uyumu",
          descriptionTr: "En az bir yatay veya sektörel Erasmus+ önceliğiyle uyum ve hedef kitlenin gerçek ihtiyaçları.",
          minCharsRecommended: 140,
        },
        {
          id: "partnership_roles",
          titleTr: "Ortaklık Yapısı ve Görev Dağılımı",
          descriptionTr: "Neden bu ortakların seçildiği, tamamlayıcı uzmanlıklar ve dengeli sorumluluk paylaşımı.",
          minCharsRecommended: 120,
        },
        {
          id: "activities_lumpsum",
          titleTr: "Faaliyet Planı ve Sabit Hibe (Lump Sum) Gerekçesi",
          descriptionTr: "Seçilen 30.000 € veya 60.000 € paketinin faaliyetlere dağılımı ve maliyet-etkinlik açıklaması.",
          minCharsRecommended: 150,
        },
        {
          id: "impact_sustainability",
          titleTr: "Etki, Paylaşım ve Sürdürülebilirlik",
          descriptionTr: "Proje bittikten sonra sonuçların kurumlarda ve yerelde nasıl yaşatılacağı.",
          minCharsRecommended: 120,
        },
      ],
      awardCriteria: [
        {
          id: "relevance",
          titleTr: "Projenin Uygunluğu (Relevance)",
          titleEn: "Relevance of the project",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Proje, ilgili sektör önceliklerine ve küçük ölçekli kapsayıcı erişim amacına hizmet ediyor mu?",
            "Avrupa iş birliğinin tek ülkeyle yapılamayacak katma değeri açıklanmış mı?",
          ],
        },
        {
          id: "design",
          titleTr: "Proje Tasarım ve Uygulama Kalitesi",
          titleEn: "Quality of the project design and implementation",
          maxPoints: 30,
          minPassPoints: 15,
          checkPromptsTr: [
            "Faaliyetler ile seçilen götürü hibe (30.000 € / 60.000 €) tutarlı ve orantılı mı?",
            "Zaman çizelgesi ve kalite/risk takibi gerçekçi mi?",
          ],
        },
        {
          id: "partnership",
          titleTr: "Ortaklık ve İş Birliği Düzenlemelerinin Kalitesi",
          titleEn: "Quality of the partnership and cooperation arrangements",
          maxPoints: 20,
          minPassPoints: 10,
          checkPromptsTr: [
            "Her iki (veya daha fazla) ortağın rolü ve bütçe payı dengeli tanımlanmış mı?",
          ],
        },
        {
          id: "impact",
          titleTr: "Etki (Impact)",
          titleEn: "Impact",
          maxPoints: 20,
          minPassPoints: 10,
          checkPromptsTr: [
            "Sonuçların hedef kitle üzerindeki etkisi ve yaygınlaştırma kanalları somut mu?",
          ],
        },
      ],
      totalPassThreshold: 60,
      sourceMeta,
    };
  }

  // KA220-SCH
  return {
    code: "KA220-SCH",
    callYear,
    keyAction: "KA2",
    sectorTr: "Okul Eğitimi (SCH)",
    titleTr: "Okul Eğitiminde İş Birliği Ortaklıkları (KA220-SCH)",
    shortDescTr:
      "En az 3 farklı Program Ülkesinden kurumların yenilikçi eğitim çıktıları geliştirdiği, aktardığı ve kurumsal etki ürettiği iş paketi tabanlı götürü hibeli (120.000 € / 250.000 € / 400.000 €) stratejik ortaklık.",
    budgetModel: "lump_sum",
    lumpSumTiersEur: [120000, 250000, 400000],
    durationMonths: {
      min: 12,
      max: 36,
      recommendedNoteTr: "12 ile 36 ay arasında seçilir; kapsamlı iş paketleri için genellikle 24–36 ay tercih edilir.",
    },
    partnershipRule: {
      minOrganizations: 3,
      minProgrammeCountries: 3,
      isSingleApplicantWithHostingPartners: false,
      ruleSummaryTr:
        "En az 3 farklı Program Ülkesinden (AB Üyesi veya Programa İlişkili Üçüncü Ülke) asgari 3 kurum zorunludur. İlişkili olmayan üçüncü ülkeler asgari sayıya dahil edilmez; yalnızca yüksek katma değer gerekçesiyle ek ortak olabilir.",
      eligibleOrgTypesTr: [
        "Okullar, üniversiteler, araştırma merkezleri, öğretmen eğitimi kurumları",
        "Eğitim bakanlığı birimleri/müdürlükler, STK'lar, eğitim teknolojisi ve meslek kuruluşları",
      ],
    },
    activitiesTr: [
      {
        id: "wp-management",
        labelTr: "İş Paketi 1 (WP1): Proje Yönetimi, Kalite Güvencesi ve Risk İzleme",
        durationDaysRange: "Tüm proje süresi",
        ruleNoteTr: "Yönetim bütçesi toplam götürü hibenin makul bir oranını (genellikle azami %20 tavsiye edilir) aşmamalıdır.",
      },
      {
        id: "wp-development",
        labelTr: "Uygulama İş Paketleri (WP2–WPn): Müfredat, Araç ve Pilot Uygulamalar",
        durationDaysRange: "Fazlara ayrılmış takvim",
        ruleNoteTr: "Her iş paketinin nicel/nitel göstergeleri, lider kurumu ve bütçe payı ayrı ayrı tanımlanır.",
      },
      {
        id: "ltta-multiplier",
        labelTr: "Öğrenme-Öğretme-Eğitim Faaliyetleri ve Çoğaltıcı Etkinlikler",
        durationDaysRange: "İş paketlerine entegre",
        ruleNoteTr: "Eski ayrı 'Fikri Çıktı / Çoğaltıcı Etkinlik' kalemleri yerine İş Paketi (Work Package) yapısında kurgulanır.",
      },
    ],
    requiredApplicationSections: [
      {
        id: "relevance_innovation",
        titleTr: "İhtiyaç Analizi, Yenilikçilik ve Avrupa Katma Değeri",
        descriptionTr: "Mevcut çalışmalardan farkı, ülkeler arası sinerji ve seçilen önceliklerle stratejik uyum.",
        minCharsRecommended: 180,
      },
      {
        id: "work_packages",
        titleTr: "İş Paketleri (Work Packages), Göstergeler ve Metodoloji",
        descriptionTr: "WP hedefleri, teslimatlar (deliverables), nicel/nitel başarı göstergeleri ve risk azaltma önlemleri.",
        minCharsRecommended: 180,
      },
      {
        id: "consortium_governance",
        titleTr: "Konsorsiyum Yetkinliği ve İş Birliği Yönetişimi",
        descriptionTr: "En az 3 ülke ortağının tamamlayıcı uzmanlığı, karar alma mekanizması ve bütçe dağılımı.",
        minCharsRecommended: 150,
      },
      {
        id: "impact_open_license",
        titleTr: "Etki, Açık Lisanslama, Yaygınlaştırma ve Sürdürülebilirlik",
        descriptionTr: "Üretilen eğitim materyallerinin açık erişim (OER) lisansı, kurumsal benimsenme ve uzun vadeli devamlılık.",
        minCharsRecommended: 160,
      },
    ],
    awardCriteria: [
      {
        id: "relevance",
        titleTr: "Projenin Uygunluğu (Relevance)",
        titleEn: "Relevance of the project",
        maxPoints: 30,
        minPassPoints: 15,
        checkPromptsTr: [
          "Proje yenilikçi mi veya mevcut bir iyi uygulamayı yeni bağlama kanıtlı biçimde uyarlıyor mu?",
          "Ulusötesi ortaklığın zorunluluğu ve Avrupa katma değeri ikna edici mi?",
        ],
      },
      {
        id: "design",
        titleTr: "Proje Tasarım ve Uygulama Kalitesi",
        titleEn: "Quality of the project design and implementation",
        maxPoints: 30,
        minPassPoints: 15,
        checkPromptsTr: [
          "İş paketleri (WP), hedefler, göstergeler ve seçilen götürü hibe (120k/250k/400k €) birbiriyle tutarlı mı?",
          "Kalite kontrol, çevre dostu uygulama ve kapsayıcılık önlemleri somut mu?",
        ],
      },
      {
        id: "partnership",
        titleTr: "Ortaklık ve İş Birliği Düzenlemelerinin Kalitesi",
        titleEn: "Quality of the partnership and cooperation arrangements",
        maxPoints: 20,
        minPassPoints: 10,
        checkPromptsTr: [
          "En az 3 farklı Program Ülkesinden kurumların uzmanlık dağılımı boşluksuz mu?",
        ],
      },
      {
        id: "impact",
        titleTr: "Etki (Impact)",
        titleEn: "Impact",
        maxPoints: 20,
        minPassPoints: 10,
        checkPromptsTr: [
          "Çıktıların açık lisansla paylaşımı, ölçülebilir yaygınlaştırma hedefleri ve finansal/kurumsal sürdürülebilirliği tanımlı mı?",
        ],
      },
    ],
    totalPassThreshold: 60,
    sourceMeta,
  };
}
