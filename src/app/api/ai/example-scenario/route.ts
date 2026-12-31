import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { generateContentWithFallback } from "@/lib/ai/gemini-model";
import {
  ActionCode,
  CallYear,
  getActionRuleSpec,
  isKa1MobilityAction,
} from "@/lib/erasmus/rules";
import {
  ALL_FORM_SECTION_KEYS,
  ExampleTargetKey,
  getStepExampleContent,
} from "@/lib/erasmus/form-workflow";

export const runtime = "nodejs";

const VALID_ACTIONS: ActionCode[] = [
  "KA122-SCH",
  "KA122-ADU",
  "KA121-VET",
  "KA210-SCH",
  "KA210-ADU",
  "KA210-YOU",
  "KA220-SCH",
];

const VALID_STEP_KEYS: ExampleTargetKey[] = [
  ...ALL_FORM_SECTION_KEYS,
  "ai_intake",
  "studio_action",
  "studio_age",
  "studio_theme",
  "studio_participants",
  "studio_custom_topic",
];

interface ScenarioThemeBlueprint {
  id: string;
  themeTitleTr: string;
  acronym: string;
  topicsTr: [string, string];
  priorityTr: string;
  partners: [
    { cityTr: string; countryTr: string; iso2: string; orgTr: string },
    { cityTr: string; countryTr: string; iso2: string; orgTr: string },
    { cityTr: string; countryTr: string; iso2: string; orgTr: string },
  ];
  sectorContext: Record<
    "SCH" | "ADU" | "VET" | "YOU",
    {
      applicantOrgTr: string;
      oid: string;
      titleTr: string;
      titleEn: string;
      learnersCount: number;
      staffCount: number;
      otherStaffCount: number;
      experienceYears: number;
      fewerOppPct: number;
      ageBandTr: string;
      baselineEvidenceTr: string;
      coreGapTr: string;
      methodAndOutputTr: string;
      targetGainTr: string;
    }
  >;
}

const CURATED_THEME_BLUEPRINTS: ScenarioThemeBlueprint[] = [
  {
    id: "green_campus_climate",
    themeTitleTr: "Yeşil Kampüs, Mikro-İklim Verisi ve Döngüsel Atık Laboratuvarı",
    acronym: "GREENPULSE",
    topicsTr: ["Çevre ve iklim değişikliği", "Yeşil beceriler"],
    priorityTr: "Çevre ve İklim Değişikliğiyle Mücadele (Yeşil Dönüşüm)",
    partners: [
      {
        cityTr: "Bologna",
        countryTr: "İtalya",
        iso2: "IT",
        orgTr: "Istituto Tecnico Ambientale Bologna",
      },
      {
        cityTr: "Valencia",
        countryTr: "İspanya",
        iso2: "ES",
        orgTr: "Fundación EcoAula Valencia",
      },
      {
        cityTr: "Ljubljana",
        countryTr: "Slovenya",
        iso2: "SI",
        orgTr: "Zeleni Kampus Center Ljubljana",
      },
    ],
    sectorContext: {
      SCH: {
        applicantOrgTr: "İzmir Karşıyaka Fen ve Anadolu Lisesi",
        oid: "E10284719",
        titleTr: "Okul Bahçesinden İklim Verisine: Öğrenci Odaklı Sıfır Atık ve Biyoçeşitlilik Gözlemi",
        titleEn: "From Schoolyard to Climate Data: Student-Led Zero Waste and Biodiversity Monitoring",
        learnersCount: 640,
        staffCount: 52,
        otherStaffCount: 7,
        experienceYears: 19,
        fewerOppPct: 26,
        ageBandTr: "14–17 yaş (9–11. sınıf)",
        baselineEvidenceTr:
          "2025/2026 güz dönemi çevre okuryazarlığı taramasında (n=312 öğrenci, 38 öğretmen) öğrencilerin %69'u karbon ayak izi ve yağmur suyu hasadı ölçümlerini hiç deneyimlemediğini bildirmiştir",
        coreGapTr:
          "fen ve coğrafya derslerinde iklim değişikliğinin yalnızca teorik anlatılması, sensör tabanlı saha ölçümü ve döngüsel atık ayrıştırma pratiğinin bulunmaması",
        methodAndOutputTr:
          "IoT hava kalitesi/kompost ölçüm istasyonu, 6 modüllük Açık Kaynak Yeşil Kampüs Uygulama Rehberi ve öğrenci ekoloji kulübü akran atölyeleri",
        targetGainTr:
          "okul içi geri kazanılabilir atık ayrıştırma oranını %22'den %68'e çıkarmak ve iklim verisi analiz testinde %40 başarı artışı sağlamak",
      },
      ADU: {
        applicantOrgTr: "Bursa Nilüfer Halk Eğitimi Merkezi",
        oid: "E10193845",
        titleTr: "Mahallede Döngüsel Ekonomi: Yetişkinler İçin Evsel Atık Azaltımı ve Kompost Uygulamaları",
        titleEn: "Circular Economy in the Neighbourhood: Household Waste Reduction and Composting for Adults",
        learnersCount: 4820,
        staffCount: 24,
        otherStaffCount: 5,
        experienceYears: 38,
        fewerOppPct: 44,
        ageBandTr: "25–62 yaş yetişkin kursiyerler",
        baselineEvidenceTr:
          "kurumumuzun 2025 kursiyer ihtiyaç anketinde (n=410 yetişkin) katılımcıların %74'ü elektronik atık, gıda israfı önleme ve ev tipi kompost yöntemlerinde uygulamalı rehber talep etmiştir",
        coreGapTr:
          "yetişkin eğitimi programlarında sürdürülebilir tüketim modüllerinin güncel Avrupa belediye-halk eğitimi iş birliği modellerini içermemesi",
        methodAndOutputTr:
          "uygulamalı Sıfır Atık Ev Atölyesi müfredatı, mahalle bazlı mikro-kompost uygulama seti ve EPALE açık erişimli görsel eğitim kartları",
        targetGainTr:
          "180 yetişkin kursiyerin evsel atık ayrıştırma öz-yeterlik puanını %31'den %76'ya yükseltmek ve 3 yeni yerel kurs modülü açmak",
      },
      VET: {
        applicantOrgTr: "Kocaeli Gebze Yenilenebilir Enerji Mesleki ve Teknik Anadolu Lisesi",
        oid: "E10311492",
        titleTr: "Mesleki Eğitimde Fotovoltaik Bakım ve Enerji Verimliliği Saha Yetkinliği",
        titleEn: "Photovoltaic Maintenance and Energy Efficiency Field Competence in VET",
        learnersCount: 780,
        staffCount: 64,
        otherStaffCount: 9,
        experienceYears: 24,
        fewerOppPct: 32,
        ageBandTr: "16–18 yaş (11–12. sınıf mesleki öğreniciler)",
        baselineEvidenceTr:
          "organize sanayi bölgesi sektör danışma kurulu raporuna (n=28 işletme) ve atölye beceri sınavına göre öğrencilerin %66'sı termal kamera ile güneş paneli arıza tespitinde saha deneyimi eksikliği yaşamaktadır",
        coreGapTr:
          "elektrik-elektronik ve yenilenebilir enerji atölyelerinde Avrupa standartlarında mikro-şebeke arıza teşhis ve yeşil iş güvenliği protokollerinin yetersizliği",
        methodAndOutputTr:
          "ECVET/Europass uyumlu 4 modüllük Fotovoltaik Arıza Teşhis Uygulama Kılavuzu ve işletme tabanlı yeşil enerji simülasyon kontrol listeleri",
        targetGainTr:
          "mezunların yeşil enerji sektöründe ilk 6 ayda istihdam uyum oranını %48'den %78'e taşımak ve 4 atölye şefinin saha ölçüm rubriğini yenilemek",
      },
      YOU: {
        applicantOrgTr: "Eskişehir Genç İklim ve Kentsel Dönüşüm Derneği",
        oid: "E10256108",
        titleTr: "Genç İklim Elçileri: Kentsel Isı Adası Haritalama ve Yerel Politika Diyaloğu",
        titleEn: "Young Climate Ambassadors: Urban Heat Island Mapping and Local Policy Dialogue",
        learnersCount: 210,
        staffCount: 9,
        otherStaffCount: 3,
        experienceYears: 7,
        fewerOppPct: 37,
        ageBandTr: "16–25 yaş gençler ve gençlik çalışanları",
        baselineEvidenceTr:
          "belediye gençlik meclisi ön araştırmasında (n=195 genç) katılımcıların %72'si yerel iklim eylem planlarına veri temelli öneri sunma araçlarını bilmediğini belirtmiştir",
        coreGapTr:
          "gençlik çalışmalarında vatandaş bilimi (citizen science) ve yerel karar alıcılarla yapılandırılmış çevre savunuculuğu mekanizmalarının eksikliği",
        methodAndOutputTr:
          "açık kaynaklı Mahalle İklim Haritalama Araç Seti, 3 dilde Gençlik Politika Öneri Rehberi ve Youthpass yetkinlik doğrulama oturumları",
        targetGainTr:
          "120 gencin yerel çevre izleme faaliyetlerine aktif katılımını sağlamak ve belediye meclislerine 3 somut gençlik politika belgesi sunmak",
      },
    },
  },
  {
    id: "ai_digital_twin",
    themeTitleTr: "Mesleki Dijital İkiz, Üretken Yapay Zekâ Etiği ve Veri Doğrulama",
    acronym: "VERIFAI-ED",
    topicsTr: [
      "Dijital içerik, teknolojiler ve pedagojiler",
      "Medya okuryazarlığı ve dezenformasyonla mücadele",
    ],
    priorityTr: "Dijital Dönüşüme Hazırlık ve Yapay Zekâ Okuryazarlığı",
    partners: [
      {
        cityTr: "Münih",
        countryTr: "Almanya",
        iso2: "DE",
        orgTr: "Berufliches Schulzentrum Digital München",
      },
      {
        cityTr: "Eindhoven",
        countryTr: "Hollanda",
        iso2: "NL",
        orgTr: "Brainport EdTech Lab Eindhoven",
      },
      {
        cityTr: "Tallinn",
        countryTr: "Estonya",
        iso2: "EE",
        orgTr: "Tallinn Digital Pedagogy Institute",
      },
    ],
    sectorContext: {
      SCH: {
        applicantOrgTr: "Ankara Çankaya Bilişim Destekli Anadolu Lisesi",
        oid: "E10249301",
        titleTr: "Sınıfta Sorumlu Yapay Zekâ: Kaynak Doğrulama, Algoritmik Önyargı ve Etik Öğrenme",
        titleEn: "Responsible AI in the Classroom: Source Verification, Algorithmic Bias and Ethical Learning",
        learnersCount: 710,
        staffCount: 58,
        otherStaffCount: 6,
        experienceYears: 22,
        fewerOppPct: 21,
        ageBandTr: "15–18 yaş (10–12. sınıf)",
        baselineEvidenceTr:
          "2025 akademik dürüstlük ve dijital beceri anketimizde (n=340 öğrenci, 42 öğretmen) öğrencilerin %78'i üretken YZ çıktılarındaki halüsinasyon ve kaynak hatalarını doğrulamadan ödevlerinde kullandığını ifade etmiştir",
        coreGapTr:
          "öğretmenlerin üretken yapay zekâyı yasaklamak yerine eleştirel doğrulama ve süreç odaklı ölçme-değerlendirme ile derslere entegre edecek rubriklerinin olmaması",
        methodAndOutputTr:
          "DigComp 2.2 uyumlu Sorumlu YZ Sınıf Protokolü, 12 derslik Kaynak Doğrulama Senaryo Bankası ve öğretmen süreç değerlendirme rubrikleri",
        targetGainTr:
          "öğrencilerin yanlış bilgi/halüsinasyon tespit başarısını ön-son vaka testinde %34'ten %82'ye çıkarmak ve 40 öğretmene yeni ölçme aracı kazandırmak",
      },
      ADU: {
        applicantOrgTr: "İstanbul Kadıköy Sürekli Eğitim ve Dijital Okuryazarlık Merkezi",
        oid: "E10177420",
        titleTr: "Yetişkinler İçin Güvenli Dijital Vatandaşlık: Yapay Zekâ Dolandırıcılığı ve Dezenformasyon Kalkanı",
        titleEn: "Safe Digital Citizenship for Adults: Shield Against AI Scams and Disinformation",
        learnersCount: 5400,
        staffCount: 21,
        otherStaffCount: 4,
        experienceYears: 31,
        fewerOppPct: 39,
        ageBandTr: "35–68 yaş yetişkin öğreniciler",
        baselineEvidenceTr:
          "dijital temel beceri kursları ön testinde (n=290 yetişkin) kursiyerlerin %71'i ses/görüntü taklidi (deepfake) içerikleri ve sahte e-devlet/bankacılık iletilerini ayırt edememiştir",
        coreGapTr:
          "orta ve ileri yaş yetişkinlere yönelik siber hijyen ile yapay zekâ kaynaklı dezenformasyon farkındalığını vaka simülasyonuyla öğreten modül eksikliği",
        methodAndOutputTr:
          "etkileşimli Dijital Güvenlik Vaka Simülatörü, büyük puntolu erişilebilir Doğrulama Kontrol Kartları ve EPALE eğitmen rehberi",
        targetGainTr:
          "220 yetişkin kursiyerin dijital dolandırıcılık ve sahte haber ayırt etme test başarısını %29'dan %79'a yükseltmek",
      },
      VET: {
        applicantOrgTr: "Konya Selçuklu Endüstriyel Otomasyon ve Mekatronik MTAL",
        oid: "E10305814",
        titleTr: "Mekatronik Eğitiminde Dijital İkiz Simülasyonu ve Kestirimci Bakım Uygulamaları",
        titleEn: "Digital Twin Simulation and Predictive Maintenance Applications in Mechatronics VET",
        learnersCount: 920,
        staffCount: 74,
        otherStaffCount: 11,
        experienceYears: 27,
        fewerOppPct: 29,
        ageBandTr: "16–18 yaş mesleki eğitim öğrencileri",
        baselineEvidenceTr:
          "atölye arıza analizi sınavları ve 22 sanayi işletmesi geri bildirimine göre mezun adaylarının %64'ü PLC tabanlı dijital ikiz simülasyonu üzerinden kestirimci bakım okuması yapamamaktadır",
        coreGapTr:
          "fiziksel CNC/PLC setlerinde hata denemelerinin maliyetli olması nedeniyle sanal devreye alma (virtual commissioning) pedagojisinin eksik kalması",
        methodAndOutputTr:
          "açık erişimli 5 endüstriyel senaryolu Dijital İkiz Arıza Simülasyon Paketi, işbaşı staj gözlem rubriği ve teknik terimler sözlüğü",
        targetGainTr:
          "öğrencilerin sanal devreye alma uygulama sınavı ortalamasını 52'den 84 puana çıkarmak ve donanım kaynaklı atölye duruş süresini %45 azaltmak",
      },
      YOU: {
        applicantOrgTr: "Gaziantep Dijital Gençlik ve Medya Okuryazarlığı İnisiyatifi",
        oid: "E10291633",
        titleTr: "Algoritmanın Ötesinde Gençler: Sosyal Medya Kutuplaşması ve Etik İçerik Üretimi",
        titleEn: "Youth Beyond the Algorithm: Social Media Polarisation and Ethical Content Creation",
        learnersCount: 165,
        staffCount: 8,
        otherStaffCount: 2,
        experienceYears: 6,
        fewerOppPct: 45,
        ageBandTr: "17–26 yaş gençler",
        baselineEvidenceTr:
          "yerel gençlik merkezlerinde yürütülen odak grup çalışmasında (n=148 genç) katılımcıların %76'sı algoritmik yankı odaları ve yapay zekâ etiketleme kuralları konusunda pratik doğrulama aracı kullanmadığını belirtmiştir",
        coreGapTr:
          "gençlik çalışanlarının dezenformasyonla mücadeleyi oyunlaştırılmış akran doğrulama laboratuvarlarıyla yürütecek yaygın eğitim materyaline sahip olmaması",
        methodAndOutputTr:
          "akran liderli Fact-Check Kutu Oyunu, 4 dilde Etik Dijital Hikâye Anlatımı Rehberi ve Youthpass öz-değerlendirme matrisi",
        targetGainTr:
          "150 gencin medya doğrulama becerisini ölçülebilir biçimde %45 artırmak ve 12 genç akran kolaylaştırıcı yetiştirmek",
      },
    },
  },
  {
    id: "inclusion_fewer_opportunities",
    themeTitleTr: "Dezavantajlı Öğrenici Kapsayıcılığı, Göçmen Uyum ve Temel Beceriler",
    acronym: "BRIDGE4ALL",
    topicsTr: [
      "Kapsayıcılık, eşitlik ve ayrımcılıkla mücadele",
      "Temel beceriler",
    ],
    priorityTr: "Kapsayıcılık ve Çeşitlilik (Daha Az İmkâna Sahip Öğreniciler)",
    partners: [
      {
        cityTr: "Brüksel",
        countryTr: "Belçika",
        iso2: "BE",
        orgTr: "Centre Bruxellois d'Inclusion Éducative",
      },
      {
        cityTr: "Porto",
        countryTr: "Portekiz",
        iso2: "PT",
        orgTr: "Associação Escola Aberta Porto",
      },
      {
        cityTr: "Selanik",
        countryTr: "Yunanistan",
        iso2: "GR",
        orgTr: "Thessaloniki Intercultural Learning Hub",
      },
    ],
    sectorContext: {
      SCH: {
        applicantOrgTr: "Mersin Akdeniz Çok Kültürlü Anadolu Lisesi",
        oid: "E10218547",
        titleTr: "Çok Dilli Sınıflarda Kapsayıcı Okuma ve Akran Köprüsü ile Akademik Uyum",
        titleEn: "Inclusive Reading and Academic Adaptation through Peer Bridges in Multilingual Classrooms",
        learnersCount: 590,
        staffCount: 46,
        otherStaffCount: 5,
        experienceYears: 18,
        fewerOppPct: 42,
        ageBandTr: "14–17 yaş öğrenciler",
        baselineEvidenceTr:
          "okul rehberlik servisi ve 2025 okuduğunu anlama izleme verilerine (n=590 öğrenci) göre göç geçmişli ve mevsimlik tarım ailesi mensubu %42'lik öğrenci grubunda akademik devamsızlık oranı %19,4 düzeyindedir",
        coreGapTr:
          "branş öğretmenlerinin ikinci dil olarak Türkçe öğrenen ve sosyo-ekonomik engeli bulunan öğrenciler için farklılaştırılmış görsel-iskeleli (scaffolding) ders materyaline sahip olmaması",
        methodAndOutputTr:
          "Evrensel Öğrenme Tasarımı (UDL) temelli Farklılaştırılmış Ders Planı Seti, Akran Kültür Köprüsü Mentorluk Protokolü ve veli iletişim rehberi",
        targetGainTr:
          "dezavantajlı öğrenci grubunda devamsızlığı %19,4'ten %9'un altına indirmek ve temel okuduğunu anlama başarısında %35 artış sağlamak",
      },
      ADU: {
        applicantOrgTr: "Şanlıurfa Haliliye Halk Eğitimi Merkezi",
        oid: "E10164209",
        titleTr: "Kadın ve Kırsal Yetişkin Öğreniciler İçin Finansal Okuryazarlık ve Mikro-Girişimcilik",
        titleEn: "Financial Literacy and Micro-Entrepreneurship for Women and Rural Adult Learners",
        learnersCount: 6150,
        staffCount: 28,
        otherStaffCount: 6,
        experienceYears: 44,
        fewerOppPct: 62,
        ageBandTr: "22–55 yaş kadın ve kırsal yetişkin kursiyerler",
        baselineEvidenceTr:
          "el sanatları ve yöresel gıda kurslarına kayıtlı 380 kadın kursiyerle yapılan ön görüşmede %77'sinin dijital pazarlama, maliyet hesabı ve kooperatif e-ticaret süreçlerinde temel beceri eksiği yaşadığı saptanmıştır",
        coreGapTr:
          "mesleki beceri kurslarının üretimle sınırlı kalması; düşük okuryazarlık düzeyine uyarlanmış görsel finansal/dijital girişimcilik tamamlayıcı modülünün bulunmaması",
        methodAndOutputTr:
          "görsel temelli Mikro-Bütçe ve Dijital Pazar Yeri Eğitim Modülü, kolay okunur (easy-to-read) çalışma yaprakları ve yerel kadın kooperatifi işbaşı uygulama halkaları",
        targetGainTr:
          "160 kadın kursiyerin temel finansal hesaplama ve dijital satış yetkinliğini %80 başarı eşiğine taşımak",
      },
      VET: {
        applicantOrgTr: "Adana Seyhan Hizmet ve Gastronomi Mesleki Eğitim Merkezi",
        oid: "E10274910",
        titleTr: "Mesleki Çıraklıkta Kapsayıcı Usta-Öğretici Mentorluğu ve İşyeri Uyum Desteği",
        titleEn: "Inclusive Master-Trainer Mentoring and Workplace Adaptation Support in VET Apprenticeships",
        learnersCount: 540,
        staffCount: 41,
        otherStaffCount: 6,
        experienceYears: 29,
        fewerOppPct: 51,
        ageBandTr: "15–19 yaş çırak ve kalfa öğreniciler",
        baselineEvidenceTr:
          "2025 yılı işletme izleme kayıtlarına göre sosyo-ekonomik dezavantajlı ve özel öğrenme gereksinimli çıraklarda ilk 4 ayda sözleşme fesih/bırakma oranı %24 olarak ölçülmüştür",
        coreGapTr:
          "işletmelerdeki usta öğreticilerin ve koordinatör öğretmenlerin özel gereksinimli/kırılgan gençlerle yapılandırılmış işbaşı iletişim ve uyarlama araçlarına sahip olmaması",
        methodAndOutputTr:
          "Kapsayıcı İşyeri Mentorluk El Kitabı, görsel iş güvenliği görev kartları ve üçlü (okul-işletme-aile) erken uyarı takip formu",
        targetGainTr:
          "çıraklık erken ayrılma oranını %24'ten %11'e düşürmek ve 35 usta öğretici/koordinatör öğretmeni kapsayıcı mentorlukta sertifikalandırmak",
      },
      YOU: {
        applicantOrgTr: "Hatay Dayanışma ve Kapsayıcı Gençlik Merkezi",
        oid: "E10328415",
        titleTr: "Afet Sonrası Gençlik Dayanıklılığı: Mobil Gençlik Çalışması ve Sosyal Katılım",
        titleEn: "Post-Disaster Youth Resilience: Mobile Youth Work and Social Participation",
        learnersCount: 190,
        staffCount: 10,
        otherStaffCount: 3,
        experienceYears: 5,
        fewerOppPct: 68,
        ageBandTr: "15–24 yaş daha az imkâna sahip gençler",
        baselineEvidenceTr:
          "geçici yerleşim ve kırsal mahallelerdeki 175 gençle yapılan saha taramasında %73'ünün ulaşım ve ekonomik engeller nedeniyle kültür, dil ve istihdam hazırlık atölyelerine erişemediği belirlenmiştir",
        coreGapTr:
          "merkez odaklı faaliyetlerin kırılgan gençlere ulaşamaması ve travma duyarlı mobil gençlik çalışması metodolojisinin kurumsallaşmamış olması",
        methodAndOutputTr:
          "Mobil Gençlik Çalışması Saha Kiti, psikososyal güvenli alan kolaylaştırıcı rehberi ve topluluk mikro-girişim atölyeleri",
        targetGainTr:
          "daha az imkânlı 140 genci düzenli yaygın eğitime katmak ve gençlerin topluluk aidiyeti ölçeğinde %42 iyileşme sağlamak",
      },
    },
  },
  {
    id: "steam_robotics_peer",
    themeTitleTr: "STEAM, Açık Kaynak Robotik ve Kız Öğrenciler İçin Akran Laboratuvarı",
    acronym: "STEAMSPARK",
    topicsTr: [
      "Yeni öğrenme ve öğretme yöntemleri ve yaklaşımları",
      "Toplumsal cinsiyet eşitliği ve fırsat eşitliği",
    ],
    priorityTr: "STEM/STEAM Becerileri ve Eğitimde Yenilikçi Pedagojiler",
    partners: [
      {
        cityTr: "Helsinki",
        countryTr: "Finlandiya",
        iso2: "FI",
        orgTr: "Helsinki Maker Pedagogy Lukio",
      },
      {
        cityTr: "Kraków",
        countryTr: "Polonya",
        iso2: "PL",
        orgTr: "Krakow Open Robotics Foundation",
      },
      {
        cityTr: "Prag",
        countryTr: "Çekya",
        iso2: "CZ",
        orgTr: "Gymnázium Inovace Praha",
      },
    ],
    sectorContext: {
      SCH: {
        applicantOrgTr: "Kayseri Melikgazi Bilim ve Teknoloji Odaklı Anadolu Lisesi",
        oid: "E10237194",
        titleTr: "Düşük Maliyetli Açık Kaynak Robotik ve Kız Öğrenciler İçin STEAM Akran Liderliği",
        titleEn: "Low-Cost Open-Source Robotics and STEAM Peer Leadership for Female Students",
        learnersCount: 520,
        staffCount: 44,
        otherStaffCount: 5,
        experienceYears: 16,
        fewerOppPct: 28,
        ageBandTr: "13–17 yaş öğrenciler",
        baselineEvidenceTr:
          "okul seçmeli ders ve teknoloji kulübü kayıt istatistiklerine (2024–2026) göre kız öğrencilerin kodlama ve robotik çalışmalarına katılımı %27'de kalmakta, pahalı kapalı devre kitler sürdürülebilirliği kısıtlamaktadır",
        coreGapTr:
          "disiplinlerarası (matematik-fizik-tasarım) proje tabanlı STEAM senaryolarının ve düşük maliyetli mikrodenetleyici uygulama modüllerinin müfredata entegre edilmemiş olması",
        methodAndOutputTr:
          "geri dönüştürülmüş malzemeli Açık Kaynak Mikro-Robotik Deney Seti, 10 haftalık STEAM Tasarım Odaklı Düşünme Rehberi ve Kız Öğrenci Akran Mentorluk Halkası",
        targetGainTr:
          "kız öğrencilerin STEAM atölyelerine aktif katılımını %27'den %52'ye yükseltmek ve 8 disiplinlerarası ders senaryosunu kalıcı hale getirmek",
      },
      ADU: {
        applicantOrgTr: "Samsun Atakum Yetişkin Tasarım ve Üretim Becerileri Merkezi",
        oid: "E10188362",
        titleTr: "Yetişkinler İçin 3B Tasarım, Tamir Kültürü ve Yaratıcı Üretim Atölyeleri",
        titleEn: "3D Design, Repair Culture and Creative Maker Workshops for Adult Learners",
        learnersCount: 3190,
        staffCount: 18,
        otherStaffCount: 4,
        experienceYears: 26,
        fewerOppPct: 34,
        ageBandTr: "24–58 yaş iş arayan ve meslek değiştiren yetişkinler",
        baselineEvidenceTr:
          "yerel işgücü piyasası beceri eşleştirme anketinde (n=260 yetişkin kursiyer) katılımcıların %68'i temel CAD/3B baskı prototipleme ve elektronik onarım becerilerinde uygulamalı kurs talep etmiştir",
        coreGapTr:
          "geleneksel el sanatları ve teknik kursların dijital üretim (FabLab / Maker) araçlarıyla birleştirilememesi",
        methodAndOutputTr:
          "Yetişkin Maker & Onarım Kafe Müfredatı, açık kaynaklı 3B yedek parça tasarım kütüphanesi ve uygulamalı portfolyo değerlendirme aracı",
        targetGainTr:
          "120 yetişkin öğreniciye doğrulanmış dijital üretim mikro-belgesi kazandırmak ve kurs tamamlama oranını %64'ten %88'e çıkarmak",
      },
      VET: {
        applicantOrgTr: "Manisa Yunusemre Elektrik-Elektronik ve Robotik Kodlama MTAL",
        oid: "E10299471",
        titleTr: "Gömülü Sistemler ve İşbirlikçi Robot (Cobot) Güvenliğinde Uygulamalı Mesleki Mükemmeliyet",
        titleEn: "Applied Vocational Excellence in Embedded Systems and Collaborative Robot Safety",
        learnersCount: 850,
        staffCount: 68,
        otherStaffCount: 10,
        experienceYears: 30,
        fewerOppPct: 31,
        ageBandTr: "16–18 yaş teknik lise öğrencileri",
        baselineEvidenceTr:
          "bölgedeki 19 otomotiv yan sanayi işletmesiyle yapılan beceri açığı analizinde mezunların %63'ünün ISO işbirlikçi robot güvenliği ve sensör kalibrasyonunda ek işbaşı eğitime ihtiyaç duyduğu raporlanmıştır",
        coreGapTr:
          "okul atölye modüllerinin yeni nesil insan-robot etkileşimi ve açık kaynak ROS (Robot Operating System) temellerini kapsamaması",
        methodAndOutputTr:
          "6 modüllük Cobot Güvenliği ve Gömülü Sensör Uygulama Kitapçığı, Avrupa staj öğrenme çıktıları matrisi ve çift dilli teknik kontrol föyleri",
        targetGainTr:
          "uygulamalı bitirme projesi başarı oranını %54'ten %86'ya çıkarmak ve 5 alan öğretmeninin endüstriyel robotik pedagojisini güncellemek",
      },
      YOU: {
        applicantOrgTr: "Trabzon Karadeniz Genç Üreticiler ve Açık Bilim Topluluğu",
        oid: "E10315204",
        titleTr: "Kırsal Gençler İçin Mobil STEAM Karavanı ve Sosyal İnovasyon Hackathonları",
        titleEn: "Mobile STEAM Caravan and Social Innovation Hackathons for Rural Youth",
        learnersCount: 145,
        staffCount: 7,
        otherStaffCount: 2,
        experienceYears: 6,
        fewerOppPct: 48,
        ageBandTr: "14–22 yaş kırsal ve ilçe gençleri",
        baselineEvidenceTr:
          "dağlık ilçe gençleriyle yürütülen ihtiyaç analizinde (n=162 genç) %79'unun okul dışı tek bir kodlama, tasarım veya sosyal girişim laboratuvarına dahi erişemediği görülmüştür",
        coreGapTr:
          "coğrafi engelli gençlere taşınabilir düşük maliyetli bilim/tasarım ekipmanıyla ulaşan yaygın eğitim modelinin bulunmaması",
        methodAndOutputTr:
          "Taşınabilir Açık Bilim Çantası Rehberi, 48 saatlik Gençlik Sosyal İnovasyon Hackathon Formatı ve akran eğitmen el kitabı",
        targetGainTr:
          "8 kırsal ilçede 160 genci prototip geliştirme sürecine katmak ve 10 yerel gençlik çözüm projesini hayata geçirmek",
      },
    },
  },
  {
    id: "cultural_heritage_democracy",
    themeTitleTr: "Somut Olmayan Kültürel Miras, Dijital Hikâye Anlatımı ve Demokratik Katılım",
    acronym: "HERITAGEVOICE",
    topicsTr: ["Kültürel miras", "Demokratik katılım"],
    priorityTr: "Ortak Değerler, Sivil Katılım ve Kültürel Mirasın Korunması",
    partners: [
      {
        cityTr: "Floransa",
        countryTr: "İtalya",
        iso2: "IT",
        orgTr: "Liceo Artistico e Culturale Firenze",
      },
      {
        cityTr: "Sevilla",
        countryTr: "İspanya",
        iso2: "ES",
        orgTr: "Asociación Patrimonio Vivo Sevilla",
      },
      {
        cityTr: "Zagreb",
        countryTr: "Hırvatistan",
        iso2: "HR",
        orgTr: "Centar za Kulturnu Baštinu Zagreb",
      },
    ],
    sectorContext: {
      SCH: {
        applicantOrgTr: "Mardin Artuklu Kültür ve Sosyal Bilimler Anadolu Lisesi",
        oid: "E10261830",
        titleTr: "Yaşayan Miras, Ortak Avrupa Belleği: Sözlü Tarih ve Dijital Müze Küratörlüğü",
        titleEn: "Living Heritage, Shared European Memory: Oral History and Digital Museum Curation",
        learnersCount: 430,
        staffCount: 37,
        otherStaffCount: 4,
        experienceYears: 14,
        fewerOppPct: 36,
        ageBandTr: "14–18 yaş öğrenciler",
        baselineEvidenceTr:
          "tarih ve yabancı dil zümrelerinin 2025 değerlendirmesinde (n=245 öğrenci) öğrencilerin %71'i yerel kültürel mirası İngilizce dijital hikâye anlatımıyla belgeleme ve kültürlerarası karşılaştırma deneyimine sahip değildir",
        coreGapTr:
          "sosyal bilimler derslerinin ezber odaklı kalması; kuşaklararası sözlü tarih, dijital arşivleme ve aktif vatandaşlık tartışma kulüplerinin eksikliği",
        methodAndOutputTr:
          "üç dilli Sanal Okul Müzesi Arşivi, Sözlü Tarih Görüşme ve Podcast Rehberi ile Avrupa Gençlik Münazara Modülü",
        targetGainTr:
          "öğrencilerin yabancı dilde kültürel sunum ve sivil katılım öz-güven puanını %38 artırmak ve 60 yerel sözlü tarih kaydını açık erişime açmak",
      },
      ADU: {
        applicantOrgTr: "Çanakkale Merkez Halk Eğitimi ve Geleneksel Zanaatlar Merkezi",
        oid: "E10152983",
        titleTr: "Kuşaklararası Zanaat Köprüsü: Geleneksel Dokuma ve Seramiğin Dijital Tasarımla Buluşması",
        titleEn: "Intergenerational Craft Bridge: Traditional Weaving and Ceramics Meet Digital Design",
        learnersCount: 3740,
        staffCount: 22,
        otherStaffCount: 4,
        experienceYears: 41,
        fewerOppPct: 40,
        ageBandTr: "25–70 yaş kuşaklararası yetişkin öğreniciler",
        baselineEvidenceTr:
          "geleneksel el sanatları usta ve kursiyer taramasında (n=190 kişi) kaybolmaya yüz tutmuş yerel motiflerin %82'sinin dijital vektörel arşivinin ve çağdaş tasarım uyarlamasının bulunmadığı tespit edilmiştir",
        coreGapTr:
          "deneyimli zanaat ustaları ile genç yetişkinler arasında yapılandırılmış kuşaklararası aktarım ve Avrupa kültür rotaları bağlantısının kurulmamış olması",
        methodAndOutputTr:
          "Açık Erişimli Dijital Motif Kütüphanesi (CC BY-SA), Kuşaklararası Usta-Çırak Atölye Modeli ve sürdürülebilir kültür turizmi rehberi",
        targetGainTr:
          "90 yetişkin kursiyeri dijital kültür arşivlemede yetkinleştirmek ve 60 geleneksel motifi açık lisansla kayıt altına almak",
      },
      VET: {
        applicantOrgTr: "Kütahya Seramik, Grafik Tasarım ve Dijital Arşivleme MTAL",
        oid: "E10283655",
        titleTr: "Kültürel Miras Restorasyonu ve Seramik Tasarımında 3B Fotogrametri Uygulamaları",
        titleEn: "3D Photogrammetry Applications in Cultural Heritage Restoration and Ceramic Design",
        learnersCount: 610,
        staffCount: 49,
        otherStaffCount: 7,
        experienceYears: 33,
        fewerOppPct: 30,
        ageBandTr: "16–18 yaş seramik ve grafik alanı öğrencileri",
        baselineEvidenceTr:
          "müze ve çini atölyeleri paydaş toplantısında (n=16 kurum) öğrencilerin %67'sinin kırılgan kültürel eserleri temassız 3B fotogrametri ile belgeleme becerisine sahip olmadığı raporlanmıştır",
        coreGapTr:
          "geleneksel seramik ve grafik müfredatında dijital belgeleme, renk kalibrasyonu ve Avrupa koruma etiği standartlarının eksikliği",
        methodAndOutputTr:
          "Mesleki 3B Fotogrametri ve Dijital Restorasyon Uygulama Kılavuzu, örnek eser tarama veri seti ve işbaşı gözlem değerlendirme föyleri",
        targetGainTr:
          "öğrencilerin dijital belgeleme portfolyo yeterliliğini %41'den %83'e yükseltmek ve yerel müzelerle kalıcı staj protokolü imzalamak",
      },
      YOU: {
        applicantOrgTr: "Diyarbakır Gençlik, Kültür ve Kent Belleği Meclisi Derneği",
        oid: "E10309742",
        titleTr: "Genç Sözü, Yaşayan Kent: Demokratik Katılım ve Kültürel Çeşitlilik Podcast Atölyeleri",
        titleEn: "Youth Voice, Living City: Democratic Participation and Cultural Diversity Podcast Labs",
        learnersCount: 180,
        staffCount: 8,
        otherStaffCount: 2,
        experienceYears: 8,
        fewerOppPct: 52,
        ageBandTr: "16–27 yaş gençler",
        baselineEvidenceTr:
          "yerel gençlik katılım anketimizde (n=204 genç) gençlerin %75'i kent kültürü ve gençlik politikaları karar süreçlerinde seslerinin duyulmadığını, yapılandırılmış diyalog araçlarını tanımadığını belirtmiştir",
        coreGapTr:
          "dezavantajlı mahalle gençlerini belediye ve kültür kurumlarıyla eşit masada buluşturan AB Gençlik Diyaloğu kolaylaştırıcılığının yetersizliği",
        methodAndOutputTr:
          "Kültürlerarası Gençlik Diyaloğu Kolaylaştırıcı Rehberi, 12 bölümlük Çok Dilli Kent Belleği Podcast Serisi ve yerel karar alıcı yuvarlak masa formatı",
        targetGainTr:
          "130 genci demokratik karar alma simülasyonlarına dahil etmek ve yerel kültür politikasına 4 gençlik önerisini kabul ettirmek",
      },
    },
  },
  {
    id: "wellbeing_anti_dropout",
    themeTitleTr: "Dijital İyi Oluş, Akran Zorbalığını Önleme ve Okul Terkiyle Mücadele",
    acronym: "WELLSCHOOL",
    topicsTr: [
      "Sağlık ve iyi oluş",
      "Okul terkini ve eğitimde başarısızlığı önleme",
    ],
    priorityTr: "Öğrenici İyi Oluşu, Kapsayıcı Eğitim Ortamı ve Erken Terki Önleme",
    partners: [
      {
        cityTr: "Dublin",
        countryTr: "İrlanda",
        iso2: "IE",
        orgTr: "Dublin Whole-School Wellbeing Network",
      },
      {
        cityTr: "Kopenhag",
        countryTr: "Danimarka",
        iso2: "DK",
        orgTr: "Copenhagen Youth Resilience Center",
      },
      {
        cityTr: "Viyana",
        countryTr: "Avusturya",
        iso2: "AT",
        orgTr: "Wiener Institut für Schulklima",
      },
    ],
    sectorContext: {
      SCH: {
        applicantOrgTr: "Antalya Kepez Rehberlik Odaklı Anadolu Lisesi",
        oid: "E10244812",
        titleTr: "Güvenli İklim, Güçlü Öğrenci: Siber Zorbalığı Önleme ve Akran Arabuluculuğu",
        titleEn: "Safe Climate, Resilient Student: Preventing Cyberbullying and Peer Mediation",
        learnersCount: 810,
        staffCount: 63,
        otherStaffCount: 7,
        experienceYears: 21,
        fewerOppPct: 33,
        ageBandTr: "14–18 yaş öğrenciler",
        baselineEvidenceTr:
          "2025 okul iklimi ve dijital iyi oluş envanterinde (n=480 öğrenci, 51 öğretmen) öğrencilerin %39'u çevrim içi dışlanma/siber zorbalık yaşadığını, %18'lik risk grubunun ise kronik devamsızlık eğilimi gösterdiğini bildirmiştir",
        coreGapTr:
          "disiplin odaklı reaktif müdahaleler yerine onarıcı adalet (restorative practices), akran arabuluculuğu ve ekran bağımlılığı öz-düzenleme programının bulunmaması",
        methodAndOutputTr:
          "Bütüncül Okul İyi Oluş Protokolü, 24 kişilik Öğrenci Akran Arabuluculuk Eğitim Modülü ve erken devamsızlık risk takip matrisi",
        targetGainTr:
          "siber zorbalık vakalarını 12 ay içinde %45 azaltmak ve risk grubundaki öğrencilerde devamsızlık gün ortalamasını %35 düşürmek",
      },
      ADU: {
        applicantOrgTr: "Denizli Pamukkale Halk Eğitimi ve Aile Okulu Merkezi",
        oid: "E10170539",
        titleTr: "Dijital Çağda Ebeveynlik ve Yetişkin Ruhsal Dayanıklılık Öğrenme Halkaları",
        titleEn: "Parenting in the Digital Age and Adult Mental Resilience Learning Circles",
        learnersCount: 4120,
        staffCount: 20,
        otherStaffCount: 4,
        experienceYears: 35,
        fewerOppPct: 38,
        ageBandTr: "28–60 yaş ebeveynler ve yetişkin öğreniciler",
        baselineEvidenceTr:
          "aile eğitimi kursiyerleriyle yapılan ihtiyaç taramasında (n=325 veli) katılımcıların %73'ü ergen çocuklarıyla sağlıklı ekran sınırı ve kriz iletişimi kurmada somut araçlara ihtiyaç duyduğunu ifade etmiştir",
        coreGapTr:
          "yetişkin aile eğitimi modüllerinin tek yönlü seminer formatında kalması, vaka temelli duygusal dayanıklılık ve dijital ebeveynlik atölyelerini içermemesi",
        methodAndOutputTr:
          "8 oturumluk Etkileşimli Dijital Ebeveynlik Rehberi, yetişkin stres öz-düzenleme çalışma kartları ve mahalle akran destek halkası modeli",
        targetGainTr:
          "200 yetişkin kursiyerin aile içi dijital iletişim yetkinlik ölçeğinde %40 artış sağlamak ve kurs devam oranını %85'e çıkarmak",
      },
      VET: {
        applicantOrgTr: "Sakarya Adapazarı Bilişim ve Sağlık Hizmetleri MTAL",
        oid: "E10290186",
        titleTr: "Stajyer Öğrencilerde Tükenmişliği Önleme, İşyeri Ergonomisi ve Psikososyal Destek",
        titleEn: "Preventing Trainee Burnout, Workplace Ergonomics and Psychosocial Support in VET",
        learnersCount: 730,
        staffCount: 57,
        otherStaffCount: 8,
        experienceYears: 25,
        fewerOppPct: 35,
        ageBandTr: "16–18 yaş sağlık ve bilişim alanı stajyerleri",
        baselineEvidenceTr:
          "12. sınıf işletmede beceri eğitimi geri bildirim anketinde (n=230 stajyer) öğrencilerin %58'i yoğun staj temposunda iletişim stresi ve ergonomi kaynaklı motivasyon kaybı yaşadığını belirtmiştir",
        coreGapTr:
          "staj hazırlık süreçlerinin yalnızca teknik beceriye odaklanması; işyeri iyi oluşu, sınır koyma ve kriz anında destek isteme modüllerinin bulunmaması",
        methodAndOutputTr:
          "Mesleki Stajda Psikososyal Dayanıklılık ve Ergonomi El Kitabı, koordinatör öğretmen haftalık iyi oluş kontrol formu ve mikro-video serisi",
        targetGainTr:
          "staj memnuniyet ve güvenli çalışma puanını %51'den %84'e çıkarmak ve staj yeri değişikliği taleplerini %40 azaltmak",
      },
      YOU: {
        applicantOrgTr: "Balıkesir Genç İyi Oluş ve Sporla Sosyal Uyum Derneği",
        oid: "E10321947",
        titleTr: "Ekran Bağımlılığından Açık Hava Dayanıklılığına: Gençlik İyi Oluş Kampları",
        titleEn: "From Screen Addiction to Outdoor Resilience: Youth Wellbeing Labs",
        learnersCount: 155,
        staffCount: 7,
        otherStaffCount: 2,
        experienceYears: 6,
        fewerOppPct: 43,
        ageBandTr: "15–23 yaş NEET riski taşıyan gençler",
        baselineEvidenceTr:
          "derneğimizin gençlik iyi oluş taramasında (n=152 genç) katılımcıların günlük ortalama serbest ekran süresi 6,4 saat ölçülmüş; %64'ü sosyal izolasyon ve gelecek kaygısı bildirmiştir",
        coreGapTr:
          "gençlik çalışanlarının doğa temelli deneyimsel öğrenme (outdoor experiential learning) ile dijital detoks ve duygusal öz-düzenlemeyi birleştiren yapılandırılmış araçlara sahip olmaması",
        methodAndOutputTr:
          "Açık Hava Deneyimsel İyi Oluş Kolaylaştırıcı Kılavuzu, 21 Günlük Dijital Denge Günlüğü ve akran destek koçluğu protokolü",
        targetGainTr:
          "110 gencin WHO-5 iyi oluş indeksinde %35 iyileşme sağlamak ve NEET riskindeki 30 genci yerel gönüllülük/eğitim ağlarına bağlamak",
      },
    },
  },
];

function resolveSectorKey(actionCode: ActionCode): "SCH" | "ADU" | "VET" | "YOU" {
  if (actionCode === "KA122-ADU" || actionCode === "KA210-ADU") return "ADU";
  if (actionCode === "KA121-VET") return "VET";
  if (actionCode === "KA210-YOU") return "YOU";
  return "SCH";
}

function stripMarkdownFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json|text|markdown)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function cleanScenarioText(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function selectBlueprint(
  stepKey: ExampleTargetKey,
  actionCode: ActionCode,
  variantIndex: number
): ScenarioThemeBlueprint {
  const stepIdx = Math.max(0, VALID_STEP_KEYS.indexOf(stepKey));
  const actionIdx = Math.max(0, VALID_ACTIONS.indexOf(actionCode));
  const safeVariant = Math.max(0, Math.floor(variantIndex));
  const idx =
    (safeVariant + stepIdx + actionIdx) % CURATED_THEME_BLUEPRINTS.length;
  return CURATED_THEME_BLUEPRINTS[idx];
}

function buildCuratedVariantScenario(params: {
  stepKey: ExampleTargetKey;
  actionCode: ActionCode;
  callYear: CallYear;
  projectTitle?: string;
  customFocus?: string;
  variantIndex: number;
}): { scenarioTr: string; themeTitleTr: string } {
  const {
    stepKey,
    actionCode,
    callYear,
    projectTitle,
    customFocus,
    variantIndex,
  } = params;
  const spec = getActionRuleSpec(actionCode, callYear);
  const isKa1 = isKa1MobilityAction(actionCode);
  const sectorKey = resolveSectorKey(actionCode);
  const blueprint = selectBlueprint(stepKey, actionCode, variantIndex);
  const ctx = blueprint.sectorContext[sectorKey];
  const [p1, p2, p3] = blueprint.partners;

  const trimmedFocus = (customFocus || "").trim();
  const trimmedTitle = (projectTitle || "").trim();
  const effectiveTitleTr =
    trimmedTitle.length >= 6 ? trimmedTitle : ctx.titleTr;
  const focusClause = trimmedFocus
    ? ` (${trimmedFocus} odağına uyarlanmış kurgu)`
    : "";
  const focusDetail = trimmedFocus
    ? ` Özel kurumsal odak olarak "${trimmedFocus}" boyutu doğrudan saha uygulamasına ve ölçme göstergelerine entegre edilmiştir.`
    : "";
  const themeTitleTr = trimmedFocus
    ? `${blueprint.themeTitleTr} · ${trimmedFocus.slice(0, 48)}`
    : blueprint.themeTitleTr;

  const ka1Duration =
    actionCode === "KA121-VET" ? 15 : sectorKey === "ADU" ? 12 : 14;
  const ka2Duration = actionCode === "KA220-SCH" ? 24 : 18;
  const lumpSumEur = actionCode === "KA220-SCH" ? "250.000 EUR" : "60.000 EUR";

  let scenarioTr = "";

  switch (stepKey) {
    case "call_context": {
      if (actionCode === "KA121-VET") {
        scenarioTr =
          `Kurum: ${ctx.applicantOrgTr}${focusClause} · Resmî Başlık (TR): "${effectiveTitleTr}" · İngilizce Başlık: "${ctx.titleEn}" (250 karakter sınırına tam uyumlu). ` +
          `Onaylı Akreditasyon Kodu: ${callYear - 2}-1-TR01-KA120-VET-000148920 · Ulusal Ajans: TR01 (Türkiye Ulusal Ajansı) · Form Dili: Türkçe · Başlangıç: 01/09/${callYear} · Süre: ${ka1Duration} ay (15–24 ay kuralına uygun) · Başvuru Türü: Individual organisation. ` +
          `Yıllık hibe talebi, kurumun onaylı Erasmus Planındaki dijital/yeşil mesleki beceri hedefleriyle doğrudan eşleştirilmiştir.${focusDetail}`;
      } else if (isKa1) {
        scenarioTr =
          `Başvuru Sahibi: ${ctx.applicantOrgTr}${focusClause} · Alan: ${spec.sectorTr} · Proje Başlığı (TR): "${effectiveTitleTr}" · İngilizce Başlık: "${ctx.titleEn}" (her ikisi de 250 karakter altında, KA122 kuralı gereği Acronym alanı kullanılmaz). ` +
          `Başlangıç Tarihi: 01/09/${callYear} · Süre: ${ka1Duration} ay (${spec.durationMonths.min}–${spec.durationMonths.max} ay sınırları içinde; hazırlık, hareketlilik ve yaygınlaştırma takvimine orantılı) · Ulusal Ajans: TR01 · Başvuru Şekli: Individual organisation.${focusDetail}`;
      } else {
        const partnerList =
          actionCode === "KA220-SCH"
            ? `TR (Koordinatör), ${p1.iso2} (${p1.cityTr}), ${p2.iso2} (${p2.cityTr}) ve ${p3.iso2} (${p3.cityTr})`
            : `TR (Koordinatör), ${p1.iso2} (${p1.cityTr}) ve ${p2.iso2} (${p2.cityTr})`;
        scenarioTr =
          `Koordinatör: ${ctx.applicantOrgTr}${focusClause} · Proje Başlığı (TR): "${effectiveTitleTr}" · İngilizce Başlık: "${ctx.titleEn}" · Kısaltma (Acronym): ${blueprint.acronym}. ` +
          `Ulusal Ajans: TR01 · Çağrı Yılı: ${callYear} · Süre: ${ka2Duration} ay (${spec.durationMonths.min}–${spec.durationMonths.max} ay aralığında) · Sabit Götürü Hibe Paketi: ${lumpSumEur}. ` +
          `Konsorsiyum Yapısı: ${partnerList} olmak üzere ortak ürün geliştirme, pilot uygulama ve açık erişimli yayılım takvimine göre kurgulanmıştır.${focusDetail}`;
      }
      break;
    }

    case "partnership_tasks": {
      if (isKa1) {
        scenarioTr =
          `Applicant Organisation: ${ctx.oid} — ${ctx.applicantOrgTr} (Türkiye, kamu/kâr amacı gütmeyen statü, ORS belgeleri güncel). "Are you applying with any supporting organisations?" sorusu: No. ` +
          `Resmî KA1 Webform kuralına uygun olarak ${p1.cityTr} (${p1.orgTr}) ve ${p2.cityTr} (${p2.orgTr}) ev sahibi kurumlarının OID numaraları bu ekrana EKLENMEMİŞ; ev sahibi eşleşmeleri niyet mektuplarıyla doğrulanarak 5. Adım (Activities) akış tablosunda tanımlanmıştır. ` +
          `Kurum içi koordinasyon; yasal temsilci gözetiminde seçim, pedagojik hazırlık ve mali takip rolleriyle yapılandırılmıştır.${focusDetail}`;
      } else {
        const thirdPartnerNote =
          actionCode === "KA220-SCH"
            ? `, 4) ${p3.orgTr} (${p3.countryTr}, OID: E10267411 — WP4 açık eğitim kaynağı doğrulama ve yaygınlaştırma lideri)`
            : "";
        scenarioTr =
          `Konsorsiyum Dağılımı${focusClause}: 1) Koordinatör ${ctx.applicantOrgTr} (TR, OID: ${ctx.oid} — WP1 genel yönetim, mali uyum ve yerel pilot lideri), ` +
          `2) ${p1.orgTr} (${p1.countryTr}, OID: E10219384 — WP2 metodoloji ve müfredat tasarımı lideri), ` +
          `3) ${p2.orgTr} (${p2.countryTr}, OID: E10194726 — WP3 saha testi, ölçme rubriği ve akran değerlendirme lideri)${thirdPartnerNote}. ` +
          `Karar alma mekanizması iki haftada bir çevrim içi Yürütme Kurulu toplantısı, ortak bulut belge arşivi ve oybirliği/nitelikli çoğunluk uzlaşı protokolüyle yürütülür.${focusDetail}`;
      }
      break;
    }

    case "needs_target_groups": {
      if (isKa1) {
        scenarioTr =
          `Kurum Profili (${ctx.applicantOrgTr}${focusClause}): ${ctx.experienceYears} yıllık deneyime sahip kamu/kâr amacı gütmeyen kurumdur; ORS kaydıyla tutarlı olarak ${ctx.learnersCount} aktif öğrenici, ${ctx.staffCount} eğitim personeli ve ${ctx.otherStaffCount} idari/destek personeli görev yapmaktadır. ` +
          `Öğrenicilerin %${ctx.fewerOppPct}'i ekonomik, coğrafi veya kültürel açıdan daha az imkâna sahip gruptadır (${ctx.ageBandTr}). ` +
          `Temel Kurumsal Zorluk: ${ctx.baselineEvidenceTr}; bu durum ${ctx.coreGapTr} sorununu ortaya koymaktadır.${focusDetail}`;
      } else {
        scenarioTr =
          `Kanıta Dayalı İhtiyaç Analizi (${ctx.applicantOrgTr} & ${p1.iso2}/${p2.iso2} Ortaklığı${focusClause}): ${ctx.baselineEvidenceTr}. Ortak ülkelerde yürütülen eşzamanlı ön taramada da benzer biçimde ${ctx.coreGapTr} tespit edilmiştir. ` +
          `Doğrudan Hedef Grup: ${ctx.ageBandTr} grubundan toplam 180 öğrenici (%${ctx.fewerOppPct} daha az imkânlı kontenjanı) ve 36 eğitimci/uzman; dolaylı hedef grup ise 950+ veli, yerel paydaş ve bölge kurumudur. ` +
          `Ekonomik ve dilsel katılım engellerini aşmak için ücretsiz materyal, görsel-iskeleli (scaffolding) rehber ve tam erişilebilir atölye desteği sağlanır.${focusDetail}`;
      }
      break;
    }

    case "relevance_eu_value": {
      if (isKa1) {
        scenarioTr =
          `İhtiyaç Özeti${focusClause}: ${ctx.baselineEvidenceTr}. ` +
          `Objective 1 — Başlık: "Personelin uygulamalı pedagoji ve ölçme yetkinliğini güçlendirmek." Açıklama: ${p1.cityTr} (${p1.orgTr}) işbaşı gözlem ve yapılandırılmış kurslarıyla ${ctx.coreGapTr} açığını kapatmak. Başarı Ölçümü: Ön-son yeterlik rubriğinde en az %38 artış ve kurum içi 4 yeni uygulama modülü. ` +
          `Objective 2 — Başlık: "Öğrenicilerin kapsayıcı Avrupa öğrenme deneyimini artırmak." Başarı Ölçümü: ${ctx.targetGainTr}. ` +
          `Seçilen Resmî Konular (Topics): 1) ${blueprint.topicsTr[0]}, 2) ${blueprint.topicsTr[1]}.${focusDetail}`;
      } else {
        scenarioTr =
          `Birincil Öncelik: "${blueprint.priorityTr}" · Resmî Konular (Topics): ${blueprint.topicsTr[0]} ve ${blueprint.topicsTr[1]}${focusClause}. ` +
          `Öncelik Bağlantısı: Proje, ${ctx.coreGapTr} sorununa doğrudan yanıt vererek ${ctx.methodAndOutputTr} çıktılarını üretir ve ${ctx.targetGainTr} hedefini gerçekleştirir. ` +
          `Avrupa Katma Değeri: Bu çıktı tek bir ülkede üretilemez; Türkiye'deki yüksek hedef kitle çeşitliliği ile ${p1.cityTr} (${p1.countryTr}) ve ${p2.cityTr} (${p2.countryTr}) ortaklarının saha metodolojileri çapraz pilotlamayla test edilerek tüm Avrupa'da uyarlanabilir ortak bir açık standart oluşturulur.${focusDetail}`;
      }
      break;
    }

    case "activities_work_packages": {
      if (actionCode === "KA121-VET") {
        scenarioTr =
          `Akış 1 (IND-01 · Kısa Dönem Mesleki Öğrenici Stajı${focusClause}): ${p1.cityTr} (${p1.countryTr}) işletmelerinde 14 öğrenci (%35 daha az imkânlı) + 2 refakatçi öğretmen, 14 gün; ECVET/Europass Öğrenme Anlaşması ile ${ctx.methodAndOutputTr} uygulaması. ` +
          `Akış 2 (JOBSH-01 · Personel İşbaşı Gözlem): ${p2.cityTr} (${p2.orgTr}) merkezinde 4 alan öğretmeni, 5 gün (2026/2027 kuralı gereği aynı mentoru eşzamanlı en fazla 2 personel gözlemler). ` +
          `Ev sahibi kurumlar ESEP/sektörel ağlar ve 1 hazırlık ziyaretiyle doğrulanmış; her iki akış onaylı Erasmus Planı Hedef 1–2 ile eşleştirilmiştir.${focusDetail}`;
      } else if (isKa1) {
        const flow2 =
          sectorKey === "ADU"
            ? `Akış 2 (GRP-01 · Yetişkin Öğrenici Grup Hareketliliği): ${p2.cityTr} (${p2.orgTr}) ev sahipliğinde 10 yetişkin öğrenici (%50 daha az imkânlı) + 2 kolaylaştırıcı eğitmen, 5 gün uygulamalı atölye.`
            : `Akış 2 (GRP-01 · Öğrenci Grup Hareketliliği): ${p2.cityTr} (${p2.orgTr}) okulunda 12 öğrenci (%33 daha az imkânlı) + 2 refakatçi öğretmen, 6 gün akran laboratuvarı.`;
        scenarioTr =
          `Akış 1 (JOBSH-01 · İşbaşı Gözlem${focusClause}): ${p1.cityTr} (${p1.orgTr}, ${p1.countryTr}) kurumunda 6 personel, 5 gün (aynı mentoru eşzamanlı en fazla 2 personel gözlemler kuralına tam uyumlu; Objective 1 ile bağlantılı). ` +
          `${flow2} ` +
          `Ev Sahibi Bulma ve Değerlendirme: Ortaklar ESEP/EPALE üzerinden doğrulanmış, öğrenme çıktıları günlük gözlem föyü, ön-son beceri rubriği ve Europass Hareketlilik Belgesi ile kayıt altına alınmıştır.${focusDetail}`;
      } else {
        scenarioTr =
          `İş Paketi Kurgusu (${lumpSumEur} · ${ka2Duration} Ay${focusClause}): ` +
          `WP1 Proje Yönetimi ve Kalite Güvencesi (%15 bütçe, Lider: ${ctx.applicantOrgTr} — risk izleme, mali raporlama, etik/KVKK uyumu); ` +
          `WP2 Ortak Metodoloji ve İçerik Tasarımı (%35 bütçe, Lider: ${p1.orgTr} — ${ctx.methodAndOutputTr} geliştirilmesi); ` +
          `WP3 Ulusötesi Pilot Uygulama ve Akran Doğrulama (%30 bütçe, Lider: ${p2.orgTr} — 3 ülkede 180 öğreniciyle saha testi ve ön-son etki ölçümü); ` +
          `WP4 Yaygınlaştırma ve Sürdürülebilirlik (%20 bütçe — açık erişim yayını ve yerel çoğaltıcı çalıştaylar).${focusDetail}`;
      }
      break;
    }

    case "budget_mobility": {
      if (isKa1) {
        scenarioTr =
          `Birim Maliyet Hesap Kurgusu (${actionCode} · ${callYear}${focusClause}): ` +
          `1) Organisational Support: JOBSH-01 (6 personel × 350 € = 2.100 €) + GRP-01 (12 öğrenici × 100 € = 1.200 €) = 3.300 €. ` +
          `2) Travel: 500–1.999 km bandında tren/otobüs destekli Yeşil Seyahat tercihi ve standart uçuş mesafe hesaplayıcısı doğrulaması. ` +
          `3) Individual Support: Ev sahibi ülkeler (${p1.countryTr} ve ${p2.countryTr}) Ulusal Ajans günlük hibe tablosu üzerinden faaliyet+seyahat gününe göre hesaplanır. ` +
          `4) Preparatory Visit: 2 personel × 680 € = 1.360 € (azami 3 kişi sınırına uygun). 5) Inclusion & Linguistic Support: 5 daha az imkânlı katılımcı için 5 × 125 € = 625 € kurumsal destek + OLS dışı dil desteği.${focusDetail}`;
      } else {
        const tiersNote =
          actionCode === "KA220-SCH"
            ? "250.000 EUR paketi; WP1 Yönetim 37.500 € (%15), WP2 Müfredat/Araç Tasarımı 87.500 € (%35), WP3 4 Ülkeli Saha Pilotu 75.000 € (%30), WP4 OER ve Çoğaltıcı Etkinlikler 50.000 € (%20)"
            : "60.000 EUR paketi; WP1 Yönetim 9.000 € (%15), WP2 Ortak Rehber ve Modül Tasarımı 21.000 € (%35), WP3 3 Ülkeli Pilot Uygulama 18.000 € (%30), WP4 Açık Erişim ve Paylaşım 12.000 € (%20)";
        scenarioTr =
          `Götürü Hibe (Lump Sum) %100 Dağılım Gerekçesi (${actionCode}${focusClause}): KA1 birim maliyetleri karıştırılmadan sabit ${tiersNote} olarak dağıtılmıştır. ` +
          `Ortak ülke bütçe payları görev yüküyle orantılıdır (Koordinatör TR %38, ${p1.iso2} %32, ${p2.iso2} %30${actionCode === "KA220-SCH" ? " — 4 ortak dengeli revize" : ""}). ` +
          `Maliyet-etkinlik ilkesi gereği rutin toplantılar çevrim içi yürütülür; fiziksel bütçe yalnızca somut ürün doğrulama, kapsayıcı öğrenici atölyeleri ve çok dilli açık kaynak çıktılara tahsis edilir.${focusDetail}`;
      }
      break;
    }

    case "risk_safety_inclusion": {
      if (isKa1) {
        scenarioTr =
          `Erasmus Kalite Standartları Uygulama Taahhüdü (${ctx.applicantOrgTr}${focusClause}): Webformdaki iki zorunlu taahhüt kutusu onaylanmış ve 4 temel ilke somutlaştırılmıştır: ` +
          `I) Şeffaf Seçim & Kapsayıcılık: İlanlar okul/kurum panosu ve web sitesinde 15 gün açık kalır; değerlendirme komisyonu nesnel puanlama rubriği kullanır ve daha az imkânlı adaylara (+15) ek kapsayıcılık puanı tanır. ` +
          `II) Güvenlik & Hazırlık: 18 yaş altı katılımcılar için noter/veli muvafakatnamesi, 1:6 refakatçi oranı, AB Sağlık Sigortası/seyahat sigortası, KVKK-GDPR veri koruma onayı ve 20 saatlik pedagojik-kültürel hazırlık zorunludur.${focusDetail}`;
      } else {
        scenarioTr =
          `Ortaklık Risk, Güvenlik ve Yeşil/Dijital Uygulama Planı${focusClause}: ` +
          `1) Risk Matrisi: Ortak kurum personel değişikliği riskine karşı her ortakta yedek uzman atanır; katılımcı çekilmesi durumunda %25 yedek aday listesi devreye girer; takvim sapmaları aylık Gantt kontrolüyle 10 gün içinde telafi edilir. ` +
          `2) Safeguarding & KVKK/GDPR: Yaş grubu (${ctx.ageBandTr}) için açık rıza protokolü, anonimleştirilmiş anket verisi ve çocuk/genç koruma davranış kuralları tüm ortaklarca imzalanır. ` +
          `3) Yeşil & Dijital: Kısa mesafelerde yeşil seyahat, sıfır basılı kâğıt politikası ve WCAG 2.1 AA erişilebilir dijital çıktılar standarttır.${focusDetail}`;
      }
      break;
    }

    case "impact_dissemination": {
      if (isKa1) {
        scenarioTr =
          `Follow-up (Takip ve Paylaşım) Kurgusu${focusClause}: ` +
          `Proje Ekibi ve Görev Dağılımı (Resmî Webform kuralı gereği KİŞİ ADI YAZILMADAN yalnızca rol/uzmanlık belirtilmiştir): 1) Kurum Müdürü / Yasal Temsilci (idari denetim ve kalite standartları uyumu), 2) Erasmus+ Koordinasyon Sorumlusu (ev sahibi iletişimi, bütçe ve sözleşme takibi), 3) Ölçme ve Pedagojik Entegrasyon Uzmanı (ön-son test analizi ve Europass belgelendirme), 4) Kapsayıcılık ve Rehberlik Mentoru (dezavantajlı katılımcı desteği). ` +
          `Üretilen ${ctx.methodAndOutputTr} kurumun yıllık çalışma planına entegre edilir; ilçe zümre çalıştayı, ESEP/EPALE paylaşımı ve AB amblemli görünürlük panolarıyla yaygınlaştırılır.${focusDetail}`;
      } else {
        scenarioTr =
          `Etki, Açık Erişim (OER) ve Sürdürülebilirlik Planı${focusClause}: ` +
          `Ölçülebilir Etki: ${ctx.targetGainTr}; ayrıca ortak kurumlarda 36 eğitimcinin metodolojik yeterliliğinde ön-son ölçekle doğrulanmış en az %40 gelişim sağlanır. ` +
          `Yaygınlaştırma Kanalları: Üretilen ${ctx.methodAndOutputTr} Creative Commons (CC BY-SA 4.0) açık lisansıyla Erasmus+ Project Results Platform, ESEP/EPALE ve ortakların kurumsal sitelerinde ücretsiz yayımlanır; 3 ülkede toplam 140 dış paydaşlı çoğaltıcı etkinlik düzenlenir. ` +
          `Hibe Sonrası Sürdürülebilirlik: Çıktılar ortak kurumların seçmeli ders/kurs yıllık planlarına resmî zümre kararıyla en az 3 yıl süreyle dahil edilir.${focusDetail}`;
      }
      break;
    }

    case "summary_smart_objectives": {
      scenarioTr =
        `Resmî Proje Özeti (TR/EN Birebir Uyumlu Taslak${focusClause}): ` +
        `i. Background: ${ctx.applicantOrgTr} bünyesinde ${ctx.baselineEvidenceTr}; bu tablo ${ctx.coreGapTr} ihtiyacını doğrulamıştır. ` +
        `ii. Objectives (SMART): ${isKa1 ? ka1Duration : ka2Duration} aylık proje süresince ${p1.countryTr} ve ${p2.countryTr} iş birliğiyle ${ctx.targetGainTr}. ` +
        `iii. Results: Uygulama sonunda ${ctx.methodAndOutputTr} geliştirilecek, katılımcı kazanımları Europass/Youthpass ile belgelenecek ve tüm açık eğitim materyalleri Erasmus+ Project Results Platform üzerinden Avrupa genelinde kullanıma sunulacaktır.${focusDetail}`;
      break;
    }

    case "checklist_consolidation": {
      const annexSpecific =
        actionCode === "KA121-VET"
          ? "onaylı KA120-VET akreditasyon referans doğrulaması ve yasal temsilci imzalı Declaration on Honour PDF eki"
          : isKa1
          ? "kurum yöneticisi imzalı Declaration on Honour PDF eki, güncel ORS/OID belgeleri ve 2/2 Erasmus Kalite Standartları onayı"
          : `koordinatör imzalı Declaration on Honour PDF eki, tüm ortakların (${p1.iso2}, ${p2.iso2}${actionCode === "KA220-SCH" ? `, ${p3.iso2}` : ""}) imzalı Mandate (Yetki) mektupları ve %100 tutarlı ${lumpSumEur} iş paketi dağılımı`;
      scenarioTr =
        `Teslim Öncesi Tam Doğrulama Senaryosu (${ctx.applicantOrgTr} · ${actionCode}${focusClause}): ` +
        `1) Belgeler ve Ekler: ${annexSpecific} eksiksiz yüklenmeye hazırdır. ` +
        `2) Yasal Beyanlar: 7/7 Application Conditions (AB Temel Değerleri, Yaptırım/Rusya Mülkiyet Beyanı, Özgün Yazarlık ve Ücretli Dış Yazım Yasağı, KVKK/GDPR) ve 5/5 Pre-submission Checklist maddesi doğrulanmıştır. ` +
        `3) Metin Kalite Kontrolü: 10 adımın tamamında [Kullanıcı Doğrulaması Gerekli] yer tutucusu 0'a indirilmiş, TR-EN özet kutuları ve Webform karakter sınırları Brüksel kapanış saatinden (12:00 CET) en az 48 saat önce kilitlenmiştir.${focusDetail}`;
      break;
    }

    case "ai_intake": {
      scenarioTr =
        `Yüksek Puanlı YZ Bağlam Girdisi Örneği (${actionCode} · ${callYear}${focusClause}): ` +
        `"Kurumumuz ${ctx.applicantOrgTr} (${ctx.learnersCount} öğrenici, ${ctx.staffCount} eğitim personeli, %${ctx.fewerOppPct} daha az imkânlı profil). ${ctx.baselineEvidenceTr}. ` +
        `${p1.cityTr} (${p1.countryTr}) ve ${p2.cityTr} (${p2.countryTr}) ortaklarıyla ${isKa1 ? `${ka1Duration} aylık hareketlilik projesinde işbaşı gözlem ve öğrenici grup hareketliliği` : `${ka2Duration} aylık ve ${lumpSumEur} bütçeli ortaklık projesinde ${ctx.methodAndOutputTr}`} yürüterek ${ctx.targetGainTr} istiyoruz."${focusDetail}`;
      break;
    }

    case "studio_action": {
      scenarioTr =
        `Eylem Seçimi Karar Senaryosu (${actionCode} · ${spec.sectorTr}${focusClause}): ${ctx.applicantOrgTr}, "${ctx.coreGapTr}" sorununu çözmek için ${actionCode} eylem türünü seçmiştir. ` +
        (isKa1
          ? `Kurumun önceliği kendi personelini ve öğrenicilerini ${p1.cityTr} ile ${p2.cityTr}'deki deneyimli kurumlara işbaşı gözlem/öğrenme hareketliliğine gönderip birim maliyetli hibeyle kurumsal kapasiteyi hızla dönüştürmektir.`
          : `Kurumun amacı yalnızca seyahat değil; ${p1.countryTr} ve ${p2.countryTr} ortaklarıyla birlikte ${lumpSumEur} sabit götürü hibe kullanarak ortak "${ctx.methodAndOutputTr}" çıktısını sıfırdan üretip tüm Avrupa'ya açık lisansla yaymaktır.`) +
        focusDetail;
      break;
    }

    case "studio_age": {
      scenarioTr =
        `Hedef Yaş ve Katılımcı Profili Kurgusu (${ctx.ageBandTr} · ${actionCode}${focusClause}): ${ctx.applicantOrgTr} projesinde faaliyetler doğrudan ${ctx.ageBandTr} grubunun bilişsel ve sosyal düzeyine göre yapılandırılmıştır. ` +
        `Katılımcıların %${ctx.fewerOppPct}'i ekonomik veya coğrafi engelli öğrenicilerden seçilir; ${sectorKey === "SCH" || sectorKey === "VET" ? "18 yaş altı katılımcılar için refakatçi öğretmen eşliği, veli muvafakatnamesi ve çocuk koruma (safeguarding) protokolü" : "yetişkin/genç katılımcılar için esnek atölye saatleri, erişilebilir materyal ve güvenli öğrenme ortamı protokolü"} bütçe ve faaliyet tasarımına doğrudan bağlanmıştır.${focusDetail}`;
      break;
    }

    case "studio_theme": {
      scenarioTr =
        `Öncelikli Tema Eşleştirme Senaryosu (${blueprint.priorityTr} · ${callYear}${focusClause}): "${effectiveTitleTr}" projesinde seçilen tema yalnızca kapak başlığında bırakılmamış; ` +
        `1) İhtiyaç analizinde (${ctx.baselineEvidenceTr}), 2) Uygulama çıktısında (${ctx.methodAndOutputTr}), 3) Operasyonel süreçte ise yeşil seyahat teşviki, kâğıtsız dijital doğrulama ve kapsayıcı erişilebilirlik standartlarında somut puan kriterine dönüştürülmüştür.${focusDetail}`;
      break;
    }

    case "studio_participants": {
      scenarioTr =
        `Proje Ekibi ve Ülke Dağılımı Senaryosu (${actionCode}${focusClause}): Türkiye'den ${ctx.applicantOrgTr} liderliğinde yürütülen kurguda ${p1.countryTr} (${p1.cityTr} — metodoloji ve teknik içerik uzmanlığı) ve ${p2.countryTr} (${p2.cityTr} — saha pilotu ve ölçme-değerlendirme deneyimi)${actionCode === "KA220-SCH" ? ` ile ${p3.countryTr} (${p3.cityTr} — açık kaynak yaygınlaştırma ağı)` : ""} yer alır. ` +
        (isKa1
          ? `KA1 kuralına uygun olarak başvuru TR kurumunca tekil yapılır; yabancı kurumlar 5. adımdaki hareketlilik akışlarında nitelikli Ev Sahibi (Hosting Partner) rolünü üstlenir.`
          : `KA2 kuralına uygun olarak her ülke ortağı doğrulanmış OID numarasıyla tam ortak (Full Partner) statüsünde iş paketi sorumluluğu taşır.`) +
        focusDetail;
      break;
    }

    case "studio_custom_topic":
    default: {
      scenarioTr =
        `Özgün Kurumsal Proje Kurgusu (${ctx.applicantOrgTr} · ${actionCode}${focusClause}): "${ctx.baselineEvidenceTr}. ` +
        `Bu somut veriden hareketle ${p1.countryTr} ve ${p2.countryTr} ortaklarıyla ${ctx.methodAndOutputTr} geliştirmeyi ve proje sonunda ${ctx.targetGainTr} hedefini gerçekleştirmeyi planlıyoruz." ` +
        `Bu netlikteki bir özel konu girdisi, değerlendiricinin aradığı 'sorun -> kanıt -> Avrupa ortaklığı -> ölçülebilir çıktı' zincirini tek seferde kurar.${focusDetail}`;
      break;
    }
  }

  return {
    scenarioTr: cleanScenarioText(scenarioTr),
    themeTitleTr,
  };
}

export async function POST(req: NextRequest) {
  let body: {
    stepKey?: unknown;
    actionCode?: unknown;
    callYear?: unknown;
    projectTitle?: unknown;
    customFocus?: unknown;
    variantIndex?: unknown;
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Geçersiz JSON istek gövdesi." },
      { status: 400 }
    );
  }

  const rawStepKey = typeof body.stepKey === "string" ? body.stepKey : "";
  if (!VALID_STEP_KEYS.includes(rawStepKey as ExampleTargetKey)) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz veya eksik stepKey parametresi." },
      { status: 400 }
    );
  }
  const stepKey = rawStepKey as ExampleTargetKey;

  const rawAction = typeof body.actionCode === "string" ? body.actionCode : "";
  const actionCode: ActionCode = VALID_ACTIONS.includes(rawAction as ActionCode)
    ? (rawAction as ActionCode)
    : "KA122-SCH";

  const callYear: CallYear = body.callYear === 2027 ? 2027 : 2026;
  const projectTitle =
    typeof body.projectTitle === "string"
      ? body.projectTitle.trim().slice(0, 250)
      : "";
  const customFocus =
    typeof body.customFocus === "string"
      ? body.customFocus.trim().slice(0, 300)
      : "";
  const variantIndex =
    Number.isFinite(Number(body.variantIndex)) && Number(body.variantIndex) >= 0
      ? Math.floor(Number(body.variantIndex))
      : 0;

  const content = getStepExampleContent(stepKey, actionCode, callYear);
  const spec = getActionRuleSpec(actionCode, callYear);
  const isKa1 = isKa1MobilityAction(actionCode);
  const suggestedBlueprint = selectBlueprint(stepKey, actionCode, variantIndex);

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const thematicDirective = customFocus
        ? `Kullanıcının özel odak talebi: "${customFocus}". Senaryoyu doğrudan bu kurum/konu odağı etrafında kurgula.`
        : `Varyant #${variantIndex + 1} için önerilen tematik eksen: "${suggestedBlueprint.themeTitleTr}" (Örnek Avrupa ortak/ev sahibi şehirleri: ${suggestedBlueprint.partners.map((p) => `${p.cityTr}/${p.countryTr}`).join(", ")}). Önceki genel örneklerden farklı, taze ve özgün bir kurumsal vaka kurgula.`;

      const titleDirective = projectTitle
        ? `Mevcut aktif proje başlığı bağlamı: "${projectTitle}".`
        : "";

      const strictActionRule = isKa1
        ? `KA1 (${actionCode}) KESİN KURALLARI: Bütçe birim maliyetlidir (götürü lump sum ASLA yazma); süre ${spec.durationMonths.min}–${spec.durationMonths.max} aydır; KA122'de Acronym yoktur; Participating Organisations adımında yalnızca başvuru sahibi kurum OID'si yer alır (ev sahibi OID'leri eklenmez); Follow-up proje ekibi sorusunda KİŞİ ADI YAZILMAZ (yalnızca rol/uzmanlık yazılır); Job-shadowing'de aynı mentoru eşzamanlı en fazla 2 personel gözlemler.`
        : `KA2 (${actionCode}) KESİN KURALLARI: Bütçe sabit GÖTÜRÜ HİBE (Lump Sum: ${spec.lumpSumTiersEur?.map((t) => `${t.toLocaleString("tr-TR")} EUR`).join(" / ")}) modelidir (KA1 birim maliyetlerini ASLA karıştırma); süre ${spec.durationMonths.min}–${spec.durationMonths.max} aydır; en az ${spec.partnershipRule.minProgrammeCountries} Program Ülkesinden ${spec.partnershipRule.minOrganizations} tam ortak kurum (OID + WP liderliği) bulunur.`;

      const prompt = [
        `Sen kıdemli bir Erasmus+ (${callYear} Program Rehberi ve Türkiye Ulusal Ajansı TR01 kalite kriterleri) bağımsız proje değerlendiricisisin.`,
        `GÖREV: Aşağıdaki spesifik başvuru aşaması için YÜKSEK PUAN ALACAK, gerçekçi, somut verili TEK BİR örnek senaryo üret.`,
        `Eylem Kodu: ${actionCode} (${spec.sectorTr}) · Çağrı Yılı: ${callYear}`,
        `Hedef Aşama: ${content.titleTr}`,
        `Bu Aşamanın Tanımı: ${content.tanimTr}`,
        `Değerlendirici Uyarı Kuralı (İhlal Etme!): ${content.dikkatTr}`,
        strictActionRule,
        titleDirective,
        thematicDirective,
        `YAZIM KURALLARI:`,
        `1. Uzunluk 650 ile 1050 karakter arasında olsun; tek veya iki akıcı paragraf halinde, yoğun bilgi içeren net Türkçe kullan.`,
        `2. "Günümüz dünyasında", "Bilindiği üzere", "Bu bağlamda", "Yenilikçi bir yaklaşımla", "Sürdürülebilir bir gelecek için" gibi yapay zekâ klişe dolgu cümlelerini KESİNLİKLE KULLANMA. Doğrudan somut kurum profili, sayısal kanıt (anket n=..., % oran, katılımcı/gün/bütçe/WP rakamı), yöntem ve Avrupa ortak/ev sahibi dinamiği ile başla.`,
        `3. Markdown kalınlık (**), başlık (##) veya madde yıldızı kullanma; doğrudan okunaklı düz Türkçe metin üret.`,
        `4. Yanıtı YALNIZCA geçerli JSON nesnesi olarak döndür: {"themeTitleTr": "Kısa tematik başlık (en fazla 75 karakter)", "scenarioTr": "650-1050 karakterlik somut örnek senaryo metni"}`,
      ]
        .filter(Boolean)
        .join("\n");

      const { response } = await generateContentWithFallback(
        ai,
        {
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.85,
          },
        },
        "standard"
      );

      const rawText = stripMarkdownFences(response.text || "");
      const parsed = JSON.parse(rawText) as {
        themeTitleTr?: unknown;
        scenarioTr?: unknown;
      };

      const aiScenario =
        typeof parsed.scenarioTr === "string"
          ? cleanScenarioText(parsed.scenarioTr)
          : "";
      const aiTheme =
        typeof parsed.themeTitleTr === "string"
          ? cleanScenarioText(parsed.themeTitleTr).slice(0, 95)
          : "";

      if (aiScenario.length >= 220) {
        return NextResponse.json({
          ok: true,
          scenarioTr: aiScenario,
          themeTitleTr:
            aiTheme ||
            (customFocus
              ? `${suggestedBlueprint.themeTitleTr} · ${customFocus.slice(0, 40)}`
              : suggestedBlueprint.themeTitleTr),
          mode: "gemini" as const,
        });
      }
    } catch {
      // Rate-limit, ağ kesintisi veya JSON ayrıştırma hatasında zengin deterministik varyanta düşülür.
    }
  }

  const fallback = buildCuratedVariantScenario({
    stepKey,
    actionCode,
    callYear,
    projectTitle,
    customFocus,
    variantIndex,
  });

  return NextResponse.json({
    ok: true,
    scenarioTr: fallback.scenarioTr,
    themeTitleTr: fallback.themeTitleTr,
    mode: "curated_variant" as const,
  });
}
