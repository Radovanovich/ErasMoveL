import { ActionCode, CallYear } from "./rules";
import { ProjectPreparationDraft } from "./consistency";

export interface PartnerAnnouncement {
  id: string;
  isDemoData: boolean;
  institutionId: string;
  institutionName: string;
  oid: string;
  accredited: boolean;
  countryIso2: string;
  city: string;
  district?: string;
  coordinates: [number, number]; // [lon, lat]
  actionCode: ActionCode;
  callYear: CallYear;
  announcementType: "partner_search" | "hosting_offer" | "consortium_invite";
  partnerSearchStatus: "open" | "reviewing" | "closed";
  topicTag:
    | "Yeşil Dönüşüm & İklim"
    | "Dijital Dönüşüm & YZ"
    | "Kapsayıcılık & Eşitlik"
    | "STEM & Laboratuvar"
    | "Demokratik Katılım";
  title: string;
  summary: string;
  targetAgeRange: string;
  studentStaffRatio: string;
  languages: string[];
  completedErasmusCount: number;
  seekingPartnersCount: number;
  durationMonths: number;
  contactPerson: string;
  contactRole: string;
  contactEmail: string;
  contactPhone: string;
  addressAndWeb: string;
  publishedLabelTr: string;
  openProposals: {
    title: string;
    meta: string;
    description: string;
  }[];
}

export interface ColleagueConnection {
  id: string;
  name: string;
  countryIso2: string;
  institution: string;
  city: string;
  roleTitle: string;
  availability: "online" | "ready" | "offline";
  relationStatus: "connected" | "pending_incoming" | "pending_outgoing";
}

export interface ConversationThread {
  id: string;
  title: string;
  type: "project_group" | "direct";
  actionBadge?: ActionCode;
  participantsLabel: string;
  unreadCount: number;
  messages: {
    id: string;
    sender: string;
    senderCountry: string;
    timestamp: string;
    text: string;
  }[];
}

export interface NotificationItem {
  id: string;
  category: "partnership" | "comment" | "deadline" | "verification";
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  href: string;
}

export interface InstitutionProfile {
  institutionName: string;
  oid: string;
  countryIso2: string;
  city: string;
  district?: string;
  coordinates: [number, number];
  institutionType: string;
  coordinatorName: string;
  coordinatorTitle: string;
  coordinatorEmail: string;
  targetActions: ActionCode[];
  accredited: boolean;
  onboardingCompleted: boolean;
}

export const INITIAL_USER_PROFILE: InstitutionProfile = {
  institutionName: "Atatürk Anadolu Lisesi",
  oid: "E10248910",
  countryIso2: "TR",
  city: "Ankara",
  coordinates: [32.8597, 39.9334],
  institutionType: "Genel Ortaöğretim (Devlet Lisesi)",
  coordinatorName: "Elif Yılmaz",
  coordinatorTitle: "Erasmus+ Okul Koordinatörü",
  coordinatorEmail: "elif.yilmaz@ataturkal-ankara.meb.k12.tr",
  targetActions: ["KA122-SCH", "KA210-SCH", "KA220-SCH"],
  accredited: false,
  onboardingCompleted: true,
};

/**
 * Örnek / Demo kurum ve ortak arama ilanları.
 * isDemoData: true olarak açıkça etiketlenir; sahte gerçek zamanlı telemetri iddiası taşımaz.
 */
export const DEMO_PARTNER_ANNOUNCEMENTS: PartnerAnnouncement[] = [
  {
    id: "barcelona",
    isDemoData: true,
    institutionId: "barcelona",
    institutionName: "IES Joan Miró",
    oid: "E10248912",
    accredited: true,
    countryIso2: "ES",
    city: "Barcelona",
    coordinates: [2.1734, 41.3851],
    actionCode: "KA122-SCH",
    callYear: 2026,
    announcementType: "hosting_offer",
    partnerSearchStatus: "open",
    topicTag: "Yeşil Dönüşüm & İklim",
    title: "EcoData Youth: Dijital İklim Günlüğü ve Grup Hareketliliği",
    summary:
      "15–17 yaş grubunda iklim okuryazarlığı atölyeleri ve öğretmen işbaşı gözlemi (job shadowing) için ev sahibi ve karşılıklı değişim ortağı.",
    targetAgeRange: "15–18 Yaş",
    studentStaffRatio: "680 Öğrenci / 54 Öğretmen",
    languages: ["ES", "EN", "FR"],
    completedErasmusCount: 7,
    seekingPartnersCount: 2,
    durationMonths: 12,
    contactPerson: "Elena Puig",
    contactRole: "Uluslararası Projeler Sorumlusu",
    contactEmail: "erasmus.demo@iesjoanmiro.example.edu",
    contactPhone: "+34 934 112 840",
    addressAndWeb: "Carrer d'Entença 214, 08029 Barcelona · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · 2026 Çağrısı",
    openProposals: [
      {
        title: "EcoData Youth: Dijital İklim Günlüğü",
        meta: "12 Ay · 2 Ortak Aranıyor",
        description:
          "15–17 yaş grubu öğrencilerle 5 günlük grup hareketliliği, ortak karbon ayak izi ölçüm atölyeleri ve açık kaynak müfredat paylaşımı.",
      },
      {
        title: "Öğretmen İşbaşı Gözlem (Job Shadowing)",
        meta: "5 Gün · Azami 2 Katılımcı/Mentor",
        description:
          "Fen bilimleri ve bilişim öğretmenleri için 2026 rehber kurallarına uygun sınıf gözlemi ve değerlendirme rubriği paylaşımı.",
      },
    ],
  },
  {
    id: "bologna",
    isDemoData: true,
    institutionId: "bologna",
    institutionName: "Liceo Scientifico Galileo Galilei",
    oid: "E10184320",
    accredited: true,
    countryIso2: "IT",
    city: "Bologna",
    coordinates: [11.3426, 44.4949],
    actionCode: "KA122-SCH",
    callYear: 2026,
    announcementType: "partner_search",
    partnerSearchStatus: "open",
    topicTag: "STEM & Laboratuvar",
    title: "ZeroWaste STEM Kampüs Ağı",
    summary:
      "Okul laboratuvarlarında geri dönüşüm sensörleri geliştirme ve öğrenci takımları arası düşük emisyonlu (yeşil seyahat) hareketlilik.",
    targetAgeRange: "15–18 Yaş",
    studentStaffRatio: "820 Öğrenci / 66 Öğretmen",
    languages: ["IT", "EN", "DE"],
    completedErasmusCount: 9,
    seekingPartnersCount: 2,
    durationMonths: 15,
    contactPerson: "Marco Rossi",
    contactRole: "STEM & Hareketlilik Koordinatörü",
    contactEmail: "mobility.demo@galileibologna.example.edu",
    contactPhone: "+39 051 442 910",
    addressAndWeb: "Via Ciro Menotti 11, 40127 Bologna · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · 2026 Çağrısı",
    openProposals: [
      {
        title: "ZeroWaste STEM Kampüs Ağı",
        meta: "15 Ay · 2 Ortak Aranıyor",
        description:
          "Okul laboratuvarlarında atık ve enerji ölçüm istasyonları kurulumu ve ortak öğrenci çalışma haftası.",
      },
      {
        title: "Yeşil Seyahat & Eko-Hareketlilik Protokolü",
        meta: "KA122-SCH · 2026",
        description:
          "Tren/otobüs tabanlı yeşil seyahat rotalarıyla karbon ayak izi azaltılmış öğrenci grup değişimi.",
      },
    ],
  },
  {
    id: "koln",
    isDemoData: true,
    institutionId: "koln",
    institutionName: "Gymnasium am Stadtpark",
    oid: "E10092741",
    accredited: true,
    countryIso2: "DE",
    city: "Köln",
    coordinates: [6.9603, 50.9375],
    actionCode: "KA220-SCH",
    callYear: 2026,
    announcementType: "consortium_invite",
    partnerSearchStatus: "open",
    topicTag: "Dijital Dönüşüm & YZ",
    title: "AI Literacy & Data Ethics for European Classrooms",
    summary:
      "Etik yapay zekâ kullanımı, eleştirel medya okuryazarlığı ve açık lisanslı (OER) ders modülleri üretecek KA220 konsorsiyum çağrısı.",
    targetAgeRange: "14–18 Yaş & Öğretmenler",
    studentStaffRatio: "940 Öğrenci / 72 Öğretmen",
    languages: ["DE", "EN", "FR"],
    completedErasmusCount: 11,
    seekingPartnersCount: 3,
    durationMonths: 24,
    contactPerson: "Lukas Weber",
    contactRole: "Dijital Projeler Lideri",
    contactEmail: "erasmus.demo@stadtpark-koeln.example.edu",
    contactPhone: "+49 221 883 410",
    addressAndWeb: "Stadtparkweg 18, 50674 Köln · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · 2026 Çağrısı",
    openProposals: [
      {
        title: "AI Literacy for European Classrooms (250.000 EUR Paketi)",
        meta: "24 Ay · WP3 Lideri Aranıyor",
        description:
          "4 iş paketli KA220-SCH projesinde pilot uygulama ve açık eğitim kaynağı doğrulaması yürütecek ortak kurumlar aranıyor.",
      },
    ],
  },
  {
    id: "lyon",
    isDemoData: true,
    institutionId: "lyon",
    institutionName: "Lycée Saint-Exupéry",
    oid: "E10311504",
    accredited: true,
    countryIso2: "FR",
    city: "Lyon",
    coordinates: [4.8357, 45.764],
    actionCode: "KA210-SCH",
    callYear: 2026,
    announcementType: "partner_search",
    partnerSearchStatus: "reviewing",
    topicTag: "Dijital Dönüşüm & YZ",
    title: "Medya Doğrulama ve Çok Dilli Okul Podcast Ağı",
    summary:
      "60.000 EUR sabit hibeli KA210-SCH ortaklığı kapsamında gençler için haber doğrulama rehberi ve kültürlerarası podcast üretimi.",
    targetAgeRange: "15–18 Yaş",
    studentStaffRatio: "760 Öğrenci / 58 Öğretmen",
    languages: ["FR", "EN", "ES"],
    completedErasmusCount: 6,
    seekingPartnersCount: 1,
    durationMonths: 18,
    contactPerson: "Camille Laurent",
    contactRole: "Erasmus+ Koordinatörü",
    contactEmail: "international.demo@lycee-saintex.example.edu",
    contactPhone: "+33 4 72 19 30 45",
    addressAndWeb: "Rue Hénon 82, 69004 Lyon · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · Ön Görüşmede",
    openProposals: [
      {
        title: "EuroMedia Literacy (60.000 EUR Götürü Hibe)",
        meta: "18 Ay · 1 Ortak Aranıyor",
        description:
          "Dezenformasyonla mücadele atölyeleri ve iki ülke arasında öğrenci editör değişimi.",
      },
    ],
  },
  {
    id: "krakow",
    isDemoData: true,
    institutionId: "krakow",
    institutionName: "Zespół Szkół Ekologicznych",
    oid: "E10277418",
    accredited: false,
    countryIso2: "PL",
    city: "Kraków",
    coordinates: [19.945, 50.0647],
    actionCode: "KA122-SCH",
    callYear: 2026,
    announcementType: "partner_search",
    partnerSearchStatus: "open",
    topicTag: "Yeşil Dönüşüm & İklim",
    title: "Circular Campus Europe: Sıfır Atık Okul Denetimleri",
    summary:
      "Kompost, yağmur suyu hasadı ve öğrenci liderliğinde yeşil okul denetimleri için karşılıklı grup hareketliliği ortağı.",
    targetAgeRange: "15–18 Yaş",
    studentStaffRatio: "540 Öğrenci / 44 Öğretmen",
    languages: ["PL", "EN", "DE"],
    completedErasmusCount: 5,
    seekingPartnersCount: 2,
    durationMonths: 12,
    contactPerson: "Piotr Kowalski",
    contactRole: "Ekoloji Projeleri Sorumlusu",
    contactEmail: "kontakt.demo@zse-krakow.example.edu",
    contactPhone: "+48 12 422 89 10",
    addressAndWeb: "ul. Zielona 14, 31-045 Kraków · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · 2026 Çağrısı",
    openProposals: [
      {
        title: "Circular Campus Europe",
        meta: "12 Ay · 2 Ortak Aranıyor",
        description:
          "Öğrenci çevre kulüpleri arasında ortak sıfır atık denetim kontrol listesi geliştirme.",
      },
    ],
  },
  {
    id: "helsinki",
    isDemoData: true,
    institutionId: "helsinki",
    institutionName: "Kallio Nuorisoverkosto & Lukio",
    oid: "E10155290",
    accredited: true,
    countryIso2: "FI",
    city: "Helsinki",
    coordinates: [24.9384, 60.1699],
    actionCode: "KA210-YOU",
    callYear: 2026,
    announcementType: "partner_search",
    partnerSearchStatus: "open",
    topicTag: "Kapsayıcılık & Eşitlik",
    title: "Inclusive Youth Voices: Erişilebilir Gençlik Katılımı",
    summary:
      "Daha az imkâna sahip 16–22 yaş gençlerin yerel karar alma süreçlerine katılımı için 60.000 EUR KA210-YOU küçük ölçekli ortaklığı.",
    targetAgeRange: "16–22 Yaş",
    studentStaffRatio: "610 Katılımcı / 48 Gençlik Çalışanı & Öğretmen",
    languages: ["FI", "EN", "SV"],
    completedErasmusCount: 8,
    seekingPartnersCount: 2,
    durationMonths: 16,
    contactPerson: "Aino Virtanen",
    contactRole: "Uluslararası Gençlik İş Birlikleri",
    contactEmail: "youth.demo@kallio-network.example.org",
    contactPhone: "+358 9 310 8241",
    addressAndWeb: "Porthaninkatu 15, 00530 Helsinki · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · 2026 Çağrısı",
    openProposals: [
      {
        title: "Inclusive Youth Voices (KA210-YOU · 60.000 EUR)",
        meta: "16 Ay · 2 Ortak Aranıyor",
        description:
          "Erişilebilir gençlik meclisleri rehberi ve kapsayıcı akran kolaylaştırıcılığı atölyeleri.",
      },
    ],
  },
  {
    id: "oslo",
    isDemoData: true,
    institutionId: "oslo",
    institutionName: "Nydalen Videregående Skole",
    oid: "E10199314",
    accredited: true,
    countryIso2: "NO",
    city: "Oslo",
    coordinates: [10.7522, 59.9139],
    actionCode: "KA220-SCH",
    callYear: 2026,
    announcementType: "consortium_invite",
    partnerSearchStatus: "open",
    topicTag: "Demokratik Katılım",
    title: "Nordic-Med Democratic School Councils",
    summary:
      "Programa ilişkili üçüncü ülke (Norveç) koordinatörlüğünde okul meclisleri ve aktif vatandaşlık modülleri geliştirecek KA220 ortaklığı.",
    targetAgeRange: "15–19 Yaş",
    studentStaffRatio: "870 Öğrenci / 68 Öğretmen",
    languages: ["NO", "EN"],
    completedErasmusCount: 6,
    seekingPartnersCount: 2,
    durationMonths: 24,
    contactPerson: "Ingrid Solberg",
    contactRole: "Proje Koordinatörü",
    contactEmail: "erasmus.demo@nydalen-vgs.example.no",
    contactPhone: "+47 23 46 53 00",
    addressAndWeb: "Nydalsveien 30C, 0484 Oslo · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · İlişkili Ülke (NO)",
    openProposals: [
      {
        title: "Democratic School Councils (120.000 EUR Paketi)",
        meta: "24 Ay · Güney Avrupa / TR Ortağı Aranıyor",
        description:
          "Öğrenci katılımı öz değerlendirme aracı ve öğretmen kolaylaştırıcı el kitabı.",
      },
    ],
  },
  {
    id: "skopje",
    isDemoData: true,
    institutionId: "skopje",
    institutionName: "SUGS Georgi Dimitrov",
    oid: "E10211408",
    accredited: false,
    countryIso2: "MK",
    city: "Üsküp",
    coordinates: [21.4254, 41.9981],
    actionCode: "KA210-SCH",
    callYear: 2026,
    announcementType: "partner_search",
    partnerSearchStatus: "open",
    topicTag: "Kapsayıcılık & Eşitlik",
    title: "Balkan–Anadolu Kapsayıcı Sınıf Uygulamaları",
    summary:
      "Programa yeni katılan okullar için 30.000 EUR KA210-SCH kapsamında çok kültürlü sınıf içi akran desteği uygulamaları.",
    targetAgeRange: "14–18 Yaş",
    studentStaffRatio: "620 Öğrenci / 49 Öğretmen",
    languages: ["MK", "EN", "TR"],
    completedErasmusCount: 1,
    seekingPartnersCount: 1,
    durationMonths: 12,
    contactPerson: "Aleksandar Trajkovski",
    contactRole: "Okul Proje Ekibi Lideri",
    contactEmail: "erasmus.demo@georgidimitrov.example.mk",
    contactPhone: "+389 2 306 1442",
    addressAndWeb: "Karpoš II, 1000 Skopje · Örnek Demo Profili",
    publishedLabelTr: "Örnek İlan · İlişkili Ülke (MK)",
    openProposals: [
      {
        title: "Inclusive Peer Classrooms (30.000 EUR)",
        meta: "12 Ay · 1 Ortak Aranıyor",
        description:
          "İlk kez KA2 başvurusu yapacak okullar için yalınlaştırılmış öğretmen çalışma ziyaretleri ve ortak etkinlik kitapçığı.",
      },
    ],
  },
];

export const INITIAL_PROJECT_DRAFT: ProjectPreparationDraft = {
  id: "draft-greenlab-2026",
  title: "GreenLab Europe: Sıfır Atık Okul Laboratuvarları ve İklim Okuryazarlığı",
  titleEn: "GreenLab Europe: Zero-Waste School Labs and Climate Data Literacy",
  acronym: "GREENLAB",
  actionCode: "KA220-SCH",
  callYear: 2026,
  callRound: "R1",
  applicationLanguage: "TR",
  nationalAgencyCode: "TR01",
  startDate: "2026-09-01",
  accreditationCode: "",
  priorityTheme: "Çevre ve İklim Değişikliğiyle Mücadele (Yatay Öncelik)",
  secondaryPriority: "Dijital Dönüşüm ve Yeşil Pedagoji (Sektörel)",
  targetAgeGroup: "15–18 Yaş (Lise Öğrencileri ve STEM Öğretmenleri)",
  durationMonths: 24,
  ka1ProjectType: "individual_organisation",
  applicantWebsite: "https://ataturkal-ankara.meb.k12.tr",
  hasSupportingOrganisations: false,
  supportingOrganisationsNote: "",
  backgroundProfile: {
    isPublicBody: true,
    isNonProfit: true,
    organisationType: "School/Institute/Educational centre – General education (secondary level)",
    mainActivitiesAndProgrammes:
      "Atatürk Anadolu Lisesi, 9–12. sınıf düzeyinde genel ortaöğretim, STEM laboratuvar çalışmaları ve eTwinning/iklim kulübü programları yürüten bir devlet lisesidir.",
    learnerProfilesAndFewerOpportunities:
      "15–18 yaş grubu 780 öğrenci öğrenim görmektedir. Kırsal mahallelerden taşımalı gelen ve sosyo-ekonomik dezavantajı bulunan öğrencilere cihaz ve etüt desteği sağlanmaktadır.",
    yearsOfExperience: 32,
    numberOfLearners: 780,
    numberOfTeachingStaff: 62,
    numberOfNonTeachingStaff: 8,
    isNewcomer: false,
    isLessExperienced: true,
    isFirstTimeApplicant: false,
    pastParticipationComments:
      "Kurum daha önce ulusal eTwinning kalite etiketleri almış; uluslararası KA220-SCH konsorsiyum koordinasyonu için ilk başvurusunu hazırlamaktadır.",
  },
  objectiveItems: [
    {
      id: "obj-1",
      title: "Dört ortak okulda uygulamalı sıfır atık ve enerji izleme laboratuvarı kurmak",
      explanation:
        "Ön ankette okulların %78'inde uygulamalı ölçüm istasyonunun eksik olduğu görülmüştür. Ortak protokol ile teorik iklim dersleri uygulamalı hâle getirilecektir.",
      measuringSuccess:
        "Proje 18. ayında 4 okulda aktif sensör istasyonu kurulmuş olması ve en az 120 öğrencinin düzenli veri girişi yapması.",
    },
    {
      id: "obj-2",
      title: "Açık lisanslı (CC BY-SA) iklim veri okuryazarlığı dijital modülleri üretmek",
      explanation:
        "Öğretmenlerin yeşil pedagoji materyal eksikliğini gidermek amacıyla TR, IT, ES, PL ve EN dillerinde 6 modüllük ders seti geliştirilecektir.",
      measuringSuccess:
        "ESEP ve Erasmus+ Results Platform'da 6 modülün yayınlanması ve en az 40 öğretmenden ön-son testte %25 yetkinlik artışı ölçülmesi.",
    },
  ],
  selectedTopics: [
    "Environment and climate change",
    "Green skills",
    "Digital skills and competences",
  ],
  mobilityFlows: [],
  exceptionalCosts: [],
  naRequestedFinancialGuarantee: false,
  qualityStandardsReadConfirmed: true,
  qualityStandardsEvaluationAgreed: true,
  followUp: {
    basicPrinciplesContribution:
      "Kapsayıcılık, yeşil seyahat, kâğıtsız dijital paylaşım ve ESEP/eTwinning aktif katılımı tüm iş paketlerinde zorunlu kılınmıştır.",
    projectTeamAndDivisionOfTasks:
      "Kurum Müdürü (Yasal Temsilci ve Genel Gözetim), Erasmus+ Koordinatörü (Yönetim ve Kalite), Fen/Bilişim Zümre Başkanları (İçerik ve Pilotlama), Rehberlik Birimi (Kapsayıcılık ve Katılımcı Desteği).",
    integrationIntoRegularWork:
      "Kurulan sıfır atık istasyonları ve ders modülleri seçmeli iklim/STEM ders planlarına entegre edilecektir.",
    shareWithinOrganisation:
      "Öğretmenler kurulu sunumları, okul web sitesi ve dönem sonu sergi günü ile tüm zümrelere aktarılacaktır.",
    shareWithOtherOrgsAndPublic:
      "ESEP, Erasmus+ Project Results Platform ve ilçe millî eğitim çoğaltıcı çalıştaylarıyla kamuya açılacaktır.",
    publiclyAcknowledgeEuFunding:
      "Tüm dijital modül, sunum ve haber içeriklerinde resmî AB bayrağı ve 'Funded by the European Union' ibaresi yer alacaktır.",
  },
  summaryParts: {
    backgroundTr:
      "Dört ortak okulda iklim değişikliği konuları çoğunlukla teorik işlenmekte ve uygulamalı sıfır atık laboratuvarları eksik kalmaktadır.",
    backgroundEn:
      "Across the four partner schools, climate education remains largely theoretical with limited hands-on zero-waste laboratory infrastructure.",
    objectivesTr:
      "4 okulda sıfır atık ölçüm istasyonu kurmak, 6 modüllük açık lisanslı iklim veri okuryazarlığı seti geliştirmek ve 40 öğretmenin yeşil pedagoji yetkinliğini artırmak.",
    objectivesEn:
      "Establish zero-waste monitoring stations in 4 schools, co-design 6 open-licensed climate data modules, and upskill 40 teachers in green pedagogy.",
    resultsTr:
      "Çalışan 4 okul laboratuvarı, TR/IT/ES/PL/EN dillerinde açık eğitim kaynakları, 120 aktif öğrenci veri seti ve yerel çoğaltıcı çalıştaylar.",
    resultsEn:
      "Four operational school labs, multilingual OER modules, 120 active learner datasets, and local multiplier workshops across four countries.",
  },
  applicationConditions: {
    euValuesAdherence: true,
    euValuesEvaluationAgreed: true,
    noEuSanctions: true,
    noRussianOwnership: true,
    originalContentAuthored: true,
    noExternalPaidDrafting: true,
    dataProtectionAcknowledged: true,
  },
  summary:
    "Türkiye, İtalya, İspanya ve Polonya'dan 4 ortaöğretim kurumunun iş birliğiyle 15–18 yaş grubu öğrenciler için düşük maliyetli sıfır atık okul laboratuvarları kurulacak ve açık lisanslı (CC BY-SA) iklim okuryazarlığı dijital modülleri geliştirilecektir.",
  summaryEn:
    "In cooperation with four secondary schools from Türkiye, Italy, Spain, and Poland, GreenLab Europe establishes low-cost zero-waste school laboratories and open-licensed (CC BY-SA) climate data literacy modules for learners aged 15-18.",
  needsAnalysis:
    "Dört ortak okulda yapılan 2026 ön anketine göre (n=620 öğrenci, 58 öğretmen), iklim değişikliği konuları teorik düzeyde kalmakta; okulların %78'inde uygulamalı atık/enerji ölçüm atölyesi bulunmamaktadır. Ulusötesi veri karşılaştırması için ortak metodolojiye ihtiyaç vardır.",
  evidenceBaseline:
    "Kurum içi 2025–2026 STEM öz değerlendirme raporu (620 öğrenci / 58 öğretmen) ve 4 okulun yıllık enerji-atık gözlem kayıtları temel alınmıştır.",
  participantProfile:
    "15–18 yaş aralığında 120 doğrudan lise öğrencisi, 40 Fen/Bilişim öğretmeni ve 160 yerel çalıştay katılımcısı.",
  barriersAndInclusion:
    "Kırsal bölgeden ulaşım engeli yaşayan ve sosyo-ekonomik açıdan daha az imkâna sahip öğrenciler için cihaz erişimi, çift dilli rehberlik ve kapsayıcılık desteği planlanmıştır.",
  consultedStakeholders:
    "Okul zümre kurulları, öğrenci çevre kulüpleri, ilçe millî eğitim Ar-Ge birimi ve dört ortak okul yönetim kurulu.",
  priorityAlignment:
    "Yatay öncelik olan Çevre ve İklim Değişikliğiyle Mücadele ile Dijital Dönüşüm önceliklerini okul laboratuvarlarında veri odaklı sürdürülebilirlik uygulamalarıyla birleştirir.",
  europeanAddedValue:
    "Tek ülkede üretilen bir müfredat farklı iklim ve belediye atık yönetim sistemlerini yansıtmaz; dört ülkenin gerçek okul verilerini karşılaştırması öğrencilere Avrupa ölçeğinde bilimsel ölçüt kazandırır.",
  objectives:
    "1) 24 ay içinde 4 okulda öğrenci liderliğinde sıfır atık ve enerji izleme laboratuvarı kurmak; 2) TR, IT, ES, PL ve EN dillerinde 6 modüllük açık erişimli iklim veri okuryazarlığı rehberi üretmek; 3) En az 40 öğretmenin yeşil pedagoji uygulama yetkinliğini ölçülebilir biçimde artırmak.",
  smartIndicators:
    "S: 4 okulda çalışan laboratuvar; M: en az 120 öğrenci veri seti & %25 sınıf atığı azaltımı hedefi; A: mevcut mikrodenetleyici kitiyle uygulanabilir; R: okul müfredatıyla uyumlu; T: 24. ay sonu.",
  cooperationGovernance:
    "Her ay çevrimiçi yürütme kurulu toplantısı, ortak kararlarda oy birliği ilkesi, görev ve bütçe paylaşımlarının imzalı Ortaklık Yetki Belgeleri (Mandate) ve üç aylık izleme tablolarıyla denetlenmesi.",
  activitiesAndMethodology:
    "İş paketi tabanlı (Work Package) karma metodoloji uygulanacaktır. Öğrenciler kendi okullarının atık ve enerji verilerini toplayacak, çevrimiçi eTwinning çalışma alanında karşılaştıracak ve pilot uygulama haftalarında ortak protokolü test edecektir.",
  disseminationPlan:
    "Üretilen tüm ders modülleri European School Education Platform (ESEP), Erasmus+ Project Results Platform ve ortak okulların açık web sayfalarında CC BY-SA 4.0 açık lisansıyla yayınlanacak; her ülkede en az 1 yerel çoğaltıcı öğretmen atölyesi düzenlenecektir.",
  evaluationRecognition:
    "Öğrenme kazanımları ön-son yeterlilik testleri ve Europass/kurum içi dijital rozetlerle değerlendirilecek; her iş paketi sonunda kalite güvence raporu hazırlanacaktır.",
  sustainabilityPlan:
    "Kurulan sıfır atık istasyonları ortak okulların yıllık çevre kulübü yönergelerine ve seçmeli iklim/STEM ders planlarına resmî olarak entegre edilecek; ek hibe gerektirmeden proje sonrasında da öğrenci takımlarınca işletilecektir.",
  riskMitigation:
    "Personel değişikliği riskine karşı her kurumda 2 yedek proje öğretmeni görevlendirilecek; seyahat engellerinde hibrit/çevrimiçi protokol devreye alınacak; veri koruma süreçleri KVKK ve GDPR kurallarına uygun yürütülecektir.",
  safeguardingAndDataProtection:
    "18 yaş altı öğrenciler için veli izin formları, seyahatlerde refakatçi öğretmen oranı, acil durum iletişim protokolü ve öğrenci veri anonimleştirme (KVKK/GDPR) uygulanır.",
  greenAndDigitalPractices:
    "Uluslararası toplantıların yarısı çevrimiçi düzenlenir; fiziksel hareketliliklerde yeşil seyahat rotaları teşvik edilir ve tüm materyaller kâğıtsız açık dijital formatta sunulur.",
  budgetJustification:
    "120.000 EUR götürü hibe paketi; proje yönetimi (%15), müfredat ve sensör kiti geliştirme (%35), dört ülkede pilot uygulama ve öğrenme etkinlikleri (%30) ile açık erişimli yaygınlaştırma çalışmalarına (%20) çıktılarla orantılı biçimde dağıtılmıştır.",
  applicantProfileAndExperience:
    "Atatürk Anadolu Lisesi (OID: E10248910), 780 öğrenci ve 62 öğretmeniyle STEM, çevre kulübü ve eTwinning kalite etiketli projelerde deneyimli devlet ortaöğretim kurumudur. Kilit personel: Okul Müdürü (Yasal Temsilci), Erasmus+ Koordinatörü ve Fen/Bilişim Zümre Başkanları.",
  specialCostsAndInclusionSupport:
    "KA2 götürü hibe kapsamında kapsayıcılık ve erişilebilirlik giderleri ilgili iş paketi bütçe paylarına dâhildir; KA1 eylemlerinde ise özel gereksinimli katılımcılar için %100 gerçek maliyetli Kapsayıcılık Desteği (Special Costs) ayrıca talep edilir.",
  qualityStandardsChecklist: {
    basic_principles_inclusion_green_digital: true,
    good_management_and_transparency: true,
    quality_and_participant_support: true,
    sharing_results_and_knowledge: true,
  },
  preSubmissionChecklist: {
    fulfills_eligibility_criteria: true,
    all_relevant_fields_completed: true,
    correct_national_agency_chosen: true,
    correct_field_chosen: true,
    ors_documents_up_to_date: true,
  },
  annexChecklist: {
    declaration_on_honour: false,
    partner_mandates: false,
    timetable_annex: true,
    oid_registration_verified: true,
    erasmus_plan_or_quality_standards: true,
  },
  selectedLumpSumEur: 120000,
  ka122UnitParams: {
    travelDistanceBandId: "500-1999",
    isGreenTravel: true,
    learnerParticipants: 18,
    staffParticipants: 6,
    jobShadowingSameMentorConcurrent: 2,
    avgDurationDays: 7,
    estimatedDailySupportEur: 92,
    linguisticSupportCount: 12,
    preparatoryVisitParticipants: 2,
    inclusionParticipants: 4,
  },
  partners: [
    {
      id: "p-tr",
      orgName: "Atatürk Anadolu Lisesi",
      oid: "E10248910",
      countryIso2: "TR",
      city: "Ankara",
      role: "applicant_coordinator",
      assignedResponsibility:
        "Genel koordinasyon (WP1), kalite güvencesi, bütçe izleme ve açık eğitim modüllerinin Türkçe/İngilizce pedagojik kurgusu.",
    },
    {
      id: "p-it",
      orgName: "Liceo Scientifico Galileo Galilei",
      oid: "E10184320",
      countryIso2: "IT",
      city: "Bologna",
      role: "full_partner",
      assignedResponsibility:
        "WP2 Lideri: Sıfır atık sensör kitleri teknik kılavuzu ve okul laboratuvarı ölçüm metodolojisinin hazırlanması.",
    },
    {
      id: "p-es",
      orgName: "IES Joan Miró",
      oid: "E10248912",
      countryIso2: "ES",
      city: "Barcelona",
      role: "full_partner",
      assignedResponsibility:
        "WP3 Lideri: İklim veri okuryazarlığı dijital ders modülleri ve öğrenci akran öğrenmesi pilot testi.",
    },
    {
      id: "p-pl",
      orgName: "Zespół Szkół Ekologicznych",
      oid: "E10277418",
      countryIso2: "PL",
      city: "Kraków",
      role: "full_partner",
      assignedResponsibility:
        "WP4 Lideri: Döngüsel kampüs denetim kontrol listesi, ESEP/eTwinning yaygınlaştırma ve sürdürülebilirlik rehberi.",
    },
  ],
  workPackages: [
    {
      id: "wp-1",
      code: "WP1",
      title: "Proje Yönetimi, Kalite Güvencesi ve Risk İzleme",
      leadCountryIso2: "TR",
      startMonth: 1,
      endMonth: 24,
      indicators:
        "24 aylık eşgüdüm kaydı, 4 ara kalite değerlendirme raporu, %100 zamanında teslimat oranı.",
      allocatedSharePercent: 15,
    },
    {
      id: "wp-2",
      code: "WP2",
      title: "Sıfır Atık Okul Laboratuvarı Protokolü ve İklim Müfredatı Tasarımı",
      leadCountryIso2: "IT",
      startMonth: 2,
      endMonth: 12,
      indicators:
        "6 modüllük açık lisanslı (OER) müfredat, 4 okulda kurulu ölçüm istasyonu, en az 40 öğretmen geri bildirimi.",
      allocatedSharePercent: 35,
    },
    {
      id: "wp-3",
      code: "WP3",
      title: "Ulusötesi Pilot Uygulama ve Öğrenci Veri Karşılaştırma Atölyeleri",
      leadCountryIso2: "ES",
      startMonth: 10,
      endMonth: 20,
      indicators:
        "En az 120 öğrencinin aktif veri girişi, 4 okul arası karşılaştırmalı karbon/atık azaltım raporu.",
      allocatedSharePercent: 30,
    },
    {
      id: "wp-4",
      code: "WP4",
      title: "Yaygınlaştırma, Açık Erişim Yayın ve Kurumsal Sürdürülebilirlik",
      leadCountryIso2: "PL",
      startMonth: 16,
      endMonth: 24,
      indicators:
        "4 ülkede yerel çoğaltıcı öğretmen çalıştayı (toplam 160 dış katılımcı), ESEP ve Results Platform yayını.",
      allocatedSharePercent: 20,
    },
  ],
  updatedAt: "2026-12-12T01:15:00Z",
};

export const INITIAL_COLLEAGUES: ColleagueConnection[] = [
  {
    id: "c-marco",
    name: "Marco Rossi",
    countryIso2: "IT",
    institution: "Liceo Scientifico Galileo Galilei",
    city: "Bologna",
    roleTitle: "STEM & Hareketlilik Koordinatörü",
    availability: "online",
    relationStatus: "connected",
  },
  {
    id: "c-elena",
    name: "Elena Puig",
    countryIso2: "ES",
    institution: "IES Joan Miró",
    city: "Barcelona",
    roleTitle: "Uluslararası Projeler Sorumlusu",
    availability: "online",
    relationStatus: "connected",
  },
  {
    id: "c-piotr",
    name: "Piotr Kowalski",
    countryIso2: "PL",
    institution: "Zespół Szkół Ekologicznych",
    city: "Kraków",
    roleTitle: "Ekoloji Projeleri Sorumlusu",
    availability: "ready",
    relationStatus: "connected",
  },
  {
    id: "c-lukas",
    name: "Lukas Weber",
    countryIso2: "DE",
    institution: "Gymnasium am Stadtpark",
    city: "Köln",
    roleTitle: "Dijital Projeler Lideri",
    availability: "online",
    relationStatus: "pending_incoming",
  },
  {
    id: "c-aino",
    name: "Aino Virtanen",
    countryIso2: "FI",
    institution: "Kallio Nuorisoverkosto & Lukio",
    city: "Helsinki",
    roleTitle: "Uluslararası Gençlik İş Birlikleri",
    availability: "offline",
    relationStatus: "connected",
  },
  {
    id: "c-ingrid",
    name: "Ingrid Solberg",
    countryIso2: "NO",
    institution: "Nydalen Videregående Skole",
    city: "Oslo",
    roleTitle: "Proje Koordinatörü",
    availability: "ready",
    relationStatus: "pending_outgoing",
  },
];

export const INITIAL_THREADS: ConversationThread[] = [
  {
    id: "th-greenlab",
    title: "GreenLab Europe Konsorsiyum Odası",
    type: "project_group",
    actionBadge: "KA220-SCH",
    participantsLabel: "TR · IT · ES · PL (4 Koordinatör)",
    unreadCount: 2,
    messages: [
      {
        id: "m1",
        sender: "Marco Rossi",
        senderCountry: "IT",
        timestamp: "Dün 16:40",
        text: "WP2 kapsamındaki sensör kiti maliyet kalemlerini 120.000 EUR paketinin %35'lik dilimine uyacak biçimde güncelledim.",
      },
      {
        id: "m2",
        sender: "Elena Puig",
        senderCountry: "ES",
        timestamp: "Bugün 09:15",
        text: "Barcelona pilot uygulama aylarını Ay 10–20 aralığına sabitledik; okul yönetimi OID yetki belgesini (Mandate) onayladı.",
      },
      {
        id: "m3",
        sender: "Elif Yılmaz",
        senderCountry: "TR",
        timestamp: "Bugün 10:05",
        text: "Teşekkürler. Tutarlılık kontrolünde WP1 yönetim oranımız %15 ile güvenli sınırda görünüyor.",
      },
    ],
  },
  {
    id: "th-lukas",
    title: "Lukas Weber · Gymnasium am Stadtpark",
    type: "direct",
    actionBadge: "KA220-SCH",
    participantsLabel: "Köln, Almanya (DE)",
    unreadCount: 1,
    messages: [
      {
        id: "m4",
        sender: "Lukas Weber",
        senderCountry: "DE",
        timestamp: "Bugün 11:20",
        text: "Merhaba Elif, AI Literacy 2026 çağrımız için Türkiye'den STEM ağırlıklı bir ortak lise arıyoruz. Kurum profilinizi inceledik.",
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n-1",
    category: "partnership",
    title: "Yeni Ortaklık Daveti: Gymnasium am Stadtpark (DE)",
    body: "Köln'den Lukas Weber, KA220-SCH 'AI Literacy for European Classrooms' konsorsiyumu için kurumunuza davet gönderdi.",
    timestamp: "35 dk önce",
    read: false,
    href: "/ortaklar?id=koln",
  },
  {
    id: "n-2",
    category: "comment",
    title: "WP3 Zaman Çizelgesi Güncellendi",
    body: "Elena Puig (IES Joan Miró · ES), GreenLab Europe taslağında WP3 pilot uygulama göstergelerine yorum ekledi.",
    timestamp: "2 saat önce",
    read: false,
    href: "/gelistirme",
  },
  {
    id: "n-3",
    category: "verification",
    title: "2026 Çağrı Kuralları ve Mesafe Bantları Yüklendi",
    body: "KA122-SCH birim maliyet mesafe bantları ve 2026 Job Shadowing (aynı anda en fazla 2 katılımcı) kuralı doğrulama motoruna işlendi.",
    timestamp: "1 gün önce",
    read: true,
    href: "/kaynaklar",
  },
];
