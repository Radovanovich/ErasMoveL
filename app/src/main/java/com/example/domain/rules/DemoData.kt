package com.example.domain.rules

import com.example.domain.model.*

object DemoData {

    val INITIAL_USER_PROFILE = InstitutionProfile(
        institutionName = "Atatürk Anadolu Lisesi",
        oid = "E10248910",
        countryIso2 = "TR",
        city = "Ankara",
        district = "Çankaya",
        lon = 32.8597,
        lat = 39.9334,
        institutionType = "Genel Ortaöğretim (Devlet Lisesi)",
        coordinatorName = "Elif Yılmaz",
        coordinatorTitle = "Erasmus+ Okul Koordinatörü",
        coordinatorEmail = "elif.yilmaz@ataturkal-ankara.meb.k12.tr",
        targetActions = listOf(ActionCode.KA122_SCH, ActionCode.KA210_SCH, ActionCode.KA220_SCH),
        accredited = false,
        onboardingCompleted = true
    )

    val DEMO_ANNOUNCEMENTS: List<PartnerAnnouncement> = listOf(
        PartnerAnnouncement(
            id = "barcelona", isDemoData = true, institutionId = "barcelona",
            institutionName = "IES Joan Miró", oid = "E10248912", accredited = true,
            countryIso2 = "ES", city = "Barcelona", lon = 2.1734, lat = 41.3851,
            actionCode = ActionCode.KA122_SCH, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.HOSTING_OFFER, partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = "Yeşil Dönüşüm & İklim",
            title = "EcoData Youth: Dijital İklim Günlüğü ve Grup Hareketliliği",
            summary = "15–17 yaş grubunda iklim okuryazarlığı atölyeleri ve öğretmen işbaşı gözlemi (job shadowing) için ev sahibi ve karşılıklı değişim ortağı.",
            targetAgeRange = "15–18 Yaş", studentStaffRatio = "680 Öğrenci / 54 Öğretmen",
            languages = listOf("ES", "EN", "FR"), completedErasmusCount = 7, seekingPartnersCount = 2, durationMonths = 12,
            contactPerson = "Elena Puig", contactRole = "Uluslararası Projeler Sorumlusu",
            contactEmail = "erasmus.demo@iesjoanmiro.example.edu", contactPhone = "+34 934 112 840",
            addressAndWeb = "Carrer d'Entença 214, 08029 Barcelona · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · 2026 Çağrısı",
            openProposals = listOf(
                OpenProposal("EcoData Youth: Dijital İklim Günlüğü", "12 Ay · 2 Ortak Aranıyor", "15–17 yaş grubu öğrencilerle 5 günlük grup hareketliliği, ortak karbon ayak izi ölçüm atölyeleri."),
                OpenProposal("Öğretmen İşbaşı Gözlem (Job Shadowing)", "5 Gün · Azami 2 Katılımcı/Mentor", "Fen bilimleri ve bilişim öğretmenleri için 2026 rehber kurallarına uygun sınıf gözlemi.")
            )
        ),
        PartnerAnnouncement(
            id = "bologna", isDemoData = true, institutionId = "bologna",
            institutionName = "Liceo Scientifico Galileo Galilei", oid = "E10184320", accredited = true,
            countryIso2 = "IT", city = "Bologna", lon = 11.3426, lat = 44.4949,
            actionCode = ActionCode.KA122_SCH, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.PARTNER_SEARCH, partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = "STEM & Laboratuvar",
            title = "ZeroWaste STEM Kampüs Ağı",
            summary = "Okul laboratuvarlarında geri dönüşüm sensörleri geliştirme ve öğrenci takımları arası düşük emisyonlu (yeşil seyahat) hareketlilik.",
            targetAgeRange = "15–18 Yaş", studentStaffRatio = "820 Öğrenci / 66 Öğretmen",
            languages = listOf("IT", "EN", "DE"), completedErasmusCount = 9, seekingPartnersCount = 2, durationMonths = 15,
            contactPerson = "Marco Rossi", contactRole = "STEM & Hareketlilik Koordinatörü",
            contactEmail = "mobility.demo@galileibologna.example.edu", contactPhone = "+39 051 442 910",
            addressAndWeb = "Via Ciro Menotti 11, 40127 Bologna · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · 2026 Çağrısı",
            openProposals = listOf(
                OpenProposal("ZeroWaste STEM Kampüs Ağı", "15 Ay · 2 Ortak Aranıyor", "Okul laboratuvarlarında atık ve enerji ölçüm istasyonları kurulumu.")
            )
        ),
        PartnerAnnouncement(
            id = "koln", isDemoData = true, institutionId = "koln",
            institutionName = "Gymnasium am Stadtpark", oid = "E10092741", accredited = true,
            countryIso2 = "DE", city = "Köln", lon = 6.9603, lat = 50.9375,
            actionCode = ActionCode.KA220_SCH, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.CONSORTIUM_INVITE, partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = "Dijital Dönüşüm & YZ",
            title = "AI Literacy & Data Ethics for European Classrooms",
            summary = "Etik yapay zekâ kullanımı, eleştirel medya okuryazarlığı ve açık lisanslı (OER) ders modülleri üretecek KA220 konsorsiyum çağrısı.",
            targetAgeRange = "14–18 Yaş & Öğretmenler", studentStaffRatio = "940 Öğrenci / 72 Öğretmen",
            languages = listOf("DE", "EN", "FR"), completedErasmusCount = 11, seekingPartnersCount = 3, durationMonths = 24,
            contactPerson = "Lukas Weber", contactRole = "Dijital Projeler Lideri",
            contactEmail = "erasmus.demo@stadtpark-koeln.example.edu", contactPhone = "+49 221 883 410",
            addressAndWeb = "Stadtparkweg 18, 50674 Köln · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · 2026 Çağrısı",
            openProposals = listOf(
                OpenProposal("AI Literacy for European Classrooms (250.000 EUR Paketi)", "24 Ay · WP3 Lideri Aranıyor", "4 iş paketli KA220-SCH projesinde pilot uygulama yürütecek ortak kurumlar aranıyor.")
            )
        ),
        PartnerAnnouncement(
            id = "lyon", isDemoData = true, institutionId = "lyon",
            institutionName = "Lycée Saint-Exupéry", oid = "E10311504", accredited = true,
            countryIso2 = "FR", city = "Lyon", lon = 4.8357, lat = 45.764,
            actionCode = ActionCode.KA210_SCH, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.PARTNER_SEARCH, partnerSearchStatus = PartnerSearchStatus.REVIEWING,
            topicTag = "Dijital Dönüşüm & YZ",
            title = "Medya Doğrulama ve Çok Dilli Okul Podcast Ağı",
            summary = "60.000 EUR sabit hibeli KA210-SCH ortaklığı kapsamında gençler için haber doğrulama rehberi ve kültürlerarası podcast üretimi.",
            targetAgeRange = "15–18 Yaş", studentStaffRatio = "760 Öğrenci / 58 Öğretmen",
            languages = listOf("FR", "EN", "ES"), completedErasmusCount = 6, seekingPartnersCount = 1, durationMonths = 18,
            contactPerson = "Camille Laurent", contactRole = "Erasmus+ Koordinatörü",
            contactEmail = "international.demo@lycee-saintex.example.edu", contactPhone = "+33 4 72 19 30 45",
            addressAndWeb = "Rue Hénon 82, 69004 Lyon · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · Ön Görüşmede"
        ),
        PartnerAnnouncement(
            id = "krakow", isDemoData = true, institutionId = "krakow",
            institutionName = "Zespół Szkół Ekologicznych", oid = "E10277418", accredited = false,
            countryIso2 = "PL", city = "Kraków", lon = 19.945, lat = 50.0647,
            actionCode = ActionCode.KA122_SCH, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.PARTNER_SEARCH, partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = "Yeşil Dönüşüm & İklim",
            title = "Circular Campus Europe: Sıfır Atık Okul Denetimleri",
            summary = "Kompost, yağmur suyu hasadı ve öğrenci liderliğinde yeşil okul denetimleri için karşılıklı grup hareketliliği ortağı.",
            targetAgeRange = "15–18 Yaş", studentStaffRatio = "540 Öğrenci / 44 Öğretmen",
            languages = listOf("PL", "EN", "DE"), completedErasmusCount = 5, seekingPartnersCount = 2, durationMonths = 12,
            contactPerson = "Piotr Kowalski", contactRole = "Ekoloji Projeleri Sorumlusu",
            contactEmail = "kontakt.demo@zse-krakow.example.edu", contactPhone = "+48 12 422 89 10",
            addressAndWeb = "ul. Zielona 14, 31-045 Kraków · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · 2026 Çağrısı"
        ),
        PartnerAnnouncement(
            id = "helsinki", isDemoData = true, institutionId = "helsinki",
            institutionName = "Kallio Nuorisoverkosto & Lukio", oid = "E10155290", accredited = true,
            countryIso2 = "FI", city = "Helsinki", lon = 24.9384, lat = 60.1699,
            actionCode = ActionCode.KA210_YOU, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.PARTNER_SEARCH, partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = "Kapsayıcılık & Eşitlik",
            title = "Inclusive Youth Voices: Erişilebilir Gençlik Katılımı",
            summary = "Daha az imkâna sahip 16–22 yaş gençlerin yerel karar alma süreçlerine katılımı için 60.000 EUR KA210-YOU küçük ölçekli ortaklığı.",
            targetAgeRange = "16–22 Yaş", studentStaffRatio = "610 Katılımcı / 48 Gençlik Çalışanı",
            languages = listOf("FI", "EN", "SV"), completedErasmusCount = 8, seekingPartnersCount = 2, durationMonths = 16,
            contactPerson = "Aino Virtanen", contactRole = "Uluslararası Gençlik İş Birlikleri",
            contactEmail = "youth.demo@kallio-network.example.org", contactPhone = "+358 9 310 8241",
            addressAndWeb = "Porthaninkatu 15, 00530 Helsinki · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · 2026 Çağrısı"
        ),
        PartnerAnnouncement(
            id = "oslo", isDemoData = true, institutionId = "oslo",
            institutionName = "Nydalen Videregående Skole", oid = "E10199314", accredited = true,
            countryIso2 = "NO", city = "Oslo", lon = 10.7522, lat = 59.9139,
            actionCode = ActionCode.KA220_SCH, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.CONSORTIUM_INVITE, partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = "Demokratik Katılım",
            title = "Nordic-Med Democratic School Councils",
            summary = "Programa ilişkili üçüncü ülke (Norveç) koordinatörlüğünde okul meclisleri ve aktif vatandaşlık modülleri geliştirecek KA220 ortaklığı.",
            targetAgeRange = "15–19 Yaş", studentStaffRatio = "870 Öğrenci / 68 Öğretmen",
            languages = listOf("NO", "EN"), completedErasmusCount = 6, seekingPartnersCount = 2, durationMonths = 24,
            contactPerson = "Ingrid Solberg", contactRole = "Proje Koordinatörü",
            contactEmail = "erasmus.demo@nydalen-vgs.example.no", contactPhone = "+47 23 46 53 00",
            addressAndWeb = "Nydalsveien 30C, 0484 Oslo · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · İlişkili Ülke (NO)"
        ),
        PartnerAnnouncement(
            id = "skopje", isDemoData = true, institutionId = "skopje",
            institutionName = "SUGS Georgi Dimitrov", oid = "E10211408", accredited = false,
            countryIso2 = "MK", city = "Üsküp", lon = 21.4254, lat = 41.9981,
            actionCode = ActionCode.KA210_SCH, callYear = CallYear.Y2026,
            announcementType = AnnouncementType.PARTNER_SEARCH, partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = "Kapsayıcılık & Eşitlik",
            title = "Balkan–Anadolu Kapsayıcı Sınıf Uygulamaları",
            summary = "Programa yeni katılan okullar için 30.000 EUR KA210-SCH kapsamında çok kültürlü sınıf içi akran desteği uygulamaları.",
            targetAgeRange = "14–18 Yaş", studentStaffRatio = "620 Öğrenci / 49 Öğretmen",
            languages = listOf("MK", "EN", "TR"), completedErasmusCount = 1, seekingPartnersCount = 1, durationMonths = 12,
            contactPerson = "Aleksandar Trajkovski", contactRole = "Okul Proje Ekibi Lideri",
            contactEmail = "erasmus.demo@georgidimitrov.example.mk", contactPhone = "+389 2 306 1442",
            addressAndWeb = "Karpoš II, 1000 Skopje · Örnek Demo Profili",
            publishedLabelTr = "Örnek İlan · İlişkili Ülke (MK)"
        )
    )

    val INITIAL_PROJECT_DRAFT = ProjectPreparationDraft(
        id = "draft-greenlab-2026",
        title = "GreenLab Europe: Sıfır Atık Okul Laboratuvarları ve İklim Okuryazarlığı",
        titleEn = "GreenLab Europe: Zero-Waste School Labs and Climate Data Literacy",
        acronym = "GREENLAB",
        actionCode = ActionCode.KA220_SCH,
        callYear = CallYear.Y2026,
        callRound = CallRound.R1,
        applicationLanguage = "TR",
        nationalAgencyCode = "TR01",
        startDate = "2026-09-01",
        accreditationCode = "",
        priorityTheme = "Çevre ve İklim Değişikliğiyle Mücadele (Yatay Öncelik)",
        secondaryPriority = "Dijital Dönüşüm ve Yeşil Pedagoji (Sektörel)",
        targetAgeGroup = "15–18 Yaş (Lise Öğrencileri ve STEM Öğretmenleri)",
        durationMonths = 24,
        ka1ProjectType = Ka1ProjectType.INDIVIDUAL_ORGANISATION,
        applicantWebsite = "https://ataturkal-ankara.meb.k12.tr",
        backgroundProfile = OfficialBackgroundProfile(
            isPublicBody = true,
            isNonProfit = true,
            organisationType = "School/Institute/Educational centre – General education (secondary level)",
            mainActivitiesAndProgrammes = "Atatürk Anadolu Lisesi, 9–12. sınıf düzeyinde genel ortaöğretim, STEM laboratuvar çalışmaları ve eTwinning/iklim kulübü programları yürüten bir devlet lisesidir.",
            learnerProfilesAndFewerOpportunities = "15–18 yaş grubu 780 öğrenci öğrenim görmektedir. Kırsal mahallelerden taşımalı gelen ve sosyo-ekonomik dezavantajı bulunan öğrencilere cihaz ve etüt desteği sağlanmaktadır.",
            yearsOfExperience = 32,
            numberOfLearners = 780,
            numberOfTeachingStaff = 62,
            numberOfNonTeachingStaff = 8,
            isNewcomer = false,
            isLessExperienced = true,
            isFirstTimeApplicant = false,
            pastParticipationComments = "Kurum daha önce ulusal eTwinning kalite etiketleri almış; uluslararası KA220-SCH konsorsiyum koordinasyonu için ilk başvurusunu hazırlamaktadır."
        ),
        objectiveItems = listOf(
            OfficialObjectiveItem(
                "obj-1",
                "Dört ortak okulda uygulamalı sıfır atık ve enerji izleme laboratuvarı kurmak",
                "Ön ankette okulların %78'inde uygulamalı ölçüm istasyonunun eksik olduğu görülmüştür. Ortak protokol ile teorik iklim dersleri uygulamalı hâle getirilecektir.",
                "Proje 18. ayında 4 okulda aktif sensör istasyonu kurulmuş olması ve en az 120 öğrencinin düzenli veri girişi yapması."
            ),
            OfficialObjectiveItem(
                "obj-2",
                "Açık lisanslı (CC BY-SA) iklim veri okuryazarlığı dijital modülleri üretmek",
                "Öğretmenlerin yeşil pedagoji materyal eksikliğini gidermek amacıyla TR, IT, ES, PL ve EN dillerinde 6 modüllük ders seti geliştirilecektir.",
                "ESEP ve Erasmus+ Results Platform'da 6 modülün yayınlanması ve en az 40 öğretmenden ön-son testte %25 yetkinlik artışı ölçülmesi."
            )
        ),
        selectedTopics = listOf("Environment and climate change", "Green skills", "Digital skills and competences"),
        mobilityFlows = listOf(
            OfficialMobilityFlow("flow-1", Ka1ActivityTypeId.JOB_SHADOWING, "IT", 4, 5, "500-1999", true, 0, 0, 1, 0, 1),
            OfficialMobilityFlow("flow-2", Ka1ActivityTypeId.GROUP_MOBILITY, "ES", 14, 6, "2000-2999", true, 2, 0, 1, 14, 3)
        ),
        followUp = OfficialFollowUpAnswers(
            basicPrinciplesContribution = "Kapsayıcılık, yeşil seyahat, kâğıtsız dijital paylaşım ve ESEP/eTwinning aktif katılımı tüm iş paketlerinde zorunlu kılınmıştır.",
            projectTeamAndDivisionOfTasks = "Kurum Müdürü (Yasal Temsilci ve Genel Gözetim), Erasmus+ Koordinatörü (Yönetim ve Kalite), Fen/Bilişim Zümre Başkanları (İçerik ve Pilotlama), Rehberlik Birimi (Kapsayıcılık ve Katılımcı Desteği).",
            integrationIntoRegularWork = "Kurulan sıfır atık istasyonları ve ders modülleri seçmeli iklim/STEM ders planlarına entegre edilecektir.",
            shareWithinOrganisation = "Öğretmenler kurulu sunumları, okul web sitesi ve dönem sonu sergi günü ile tüm zümrelere aktarılacaktır.",
            shareWithOtherOrgsAndPublic = "ESEP, Erasmus+ Project Results Platform ve ilçe millî eğitim çoğaltıcı çalıştaylarıyla kamuya açılacaktır.",
            publiclyAcknowledgeEuFunding = "Tüm dijital modül, sunum ve haber içeriklerinde resmî AB bayrağı ve 'Funded by the European Union' ibaresi yer alacaktır."
        ),
        summaryParts = OfficialSummaryParts(
            backgroundTr = "Dört ortak okulda iklim değişikliği konuları çoğunlukla teorik işlenmekte ve uygulamalı sıfır atık laboratuvarları eksik kalmaktadır.",
            backgroundEn = "Across the four partner schools, climate education remains largely theoretical with limited hands-on zero-waste laboratory infrastructure.",
            objectivesTr = "4 okulda sıfır atık ölçüm istasyonu kurmak, 6 modüllük açık lisanslı iklim veri okuryazarlığı seti geliştirmek ve 40 öğretmenin yeşil pedagoji yetkinliğini artırmak.",
            objectivesEn = "Establish zero-waste monitoring stations in 4 schools, co-design 6 open-licensed climate data modules, and upskill 40 teachers in green pedagogy.",
            resultsTr = "Çalışan 4 okul laboratuvarı, TR/IT/ES/PL/EN dillerinde açık eğitim kaynakları, 120 aktif öğrenci veri seti ve yerel çoğaltıcı çalıştaylar.",
            resultsEn = "Four operational school labs, multilingual OER modules, 120 active learner datasets, and local multiplier workshops across four countries."
        ),
        applicationConditions = OfficialApplicationConditions(true, true, true, true, true, true, true),
        summary = "Türkiye, İtalya, İspanya ve Polonya'dan 4 ortaöğretim kurumunun iş birliğiyle 15–18 yaş grubu öğrenciler için düşük maliyetli sıfır atık okul laboratuvarları kurulacak ve açık lisanslı (CC BY-SA) iklim okuryazarlığı dijital modülleri geliştirilecektir.",
        summaryEn = "In cooperation with four secondary schools from Türkiye, Italy, Spain, and Poland, GreenLab Europe establishes low-cost zero-waste school laboratories and open-licensed (CC BY-SA) climate data literacy modules for learners aged 15-18.",
        needsAnalysis = "Dört ortak okulda yapılan 2026 ön anketine göre (n=620 öğrenci, 58 öğretmen), iklim değişikliği konuları teorik düzeyde kalmakta; okulların %78'inde uygulamalı atık/enerji ölçüm atölyesi bulunmamaktadır.",
        evidenceBaseline = "Kurum içi 2025–2026 STEM öz değerlendirme raporu (620 öğrenci / 58 öğretmen) ve 4 okulun yıllık enerji-atık gözlem kayıtları temel alınmıştır.",
        participantProfile = "15–18 yaş aralığında 120 doğrudan lise öğrencisi, 40 Fen/Bilişim öğretmeni ve 160 yerel çalıştay katılımcısı.",
        barriersAndInclusion = "Kırsal bölgeden ulaşım engeli yaşayan ve sosyo-ekonomik açıdan daha az imkâna sahip öğrenciler için cihaz erişimi, çift dilli rehberlik ve kapsayıcılık desteği planlanmıştır.",
        consultedStakeholders = "Okul zümre kurulları, öğrenci çevre kulüpleri, ilçe millî eğitim Ar-Ge birimi ve dört ortak okul yönetim kurulu.",
        priorityAlignment = "Yatay öncelik olan Çevre ve İklim Değişikliğiyle Mücadele ile Dijital Dönüşüm önceliklerini okul laboratuvarlarında veri odaklı sürdürülebilirlik uygulamalarıyla birleştirir.",
        europeanAddedValue = "Dört ülkenin gerçek okul verilerini karşılaştırması öğrencilere Avrupa ölçeğinde bilimsel ölçüt ve ortak çözüm kapasitesi kazandırır.",
        objectives = "1) 24 ay içinde 4 okulda sıfır atık laboratuvarı kurmak; 2) 5 dilde 6 modüllük iklim veri okuryazarlığı rehberi üretmek; 3) En az 40 öğretmenin yeşil pedagoji yetkinliğini ölçülebilir biçimde artırmak.",
        smartIndicators = "S: 4 okulda çalışan laboratuvar; M: en az 120 öğrenci veri seti & %25 sınıf atığı azaltımı hedefi; A: mikrodenetleyici kitiyle uygulanabilir; R: müfredat uyumlu; T: 24. ay sonu.",
        cooperationGovernance = "Her ay çevrimiçi yürütme kurulu toplantısı, ortak kararlarda oy birliği ilkesi, görev ve bütçe paylaşımlarının imzalı Ortaklık Yetki Belgeleri (Mandate) ile denetlenmesi.",
        activitiesAndMethodology = "İş paketi tabanlı (Work Package) karma metodoloji uygulanacaktır. Öğrenciler kendi okullarının atık ve enerji verilerini toplayacak ve eTwinning alanında karşılaştıracaktır.",
        disseminationPlan = "Üretilen tüm ders modülleri ESEP, Erasmus+ Project Results Platform ve ortak okulların açık web sayfalarında CC BY-SA 4.0 açık lisansıyla yayınlanacaktır.",
        evaluationRecognition = "Öğrenme kazanımları ön-son yeterlilik testleri ve Europass/kurum içi dijital rozetlerle değerlendirilecek; her iş paketi sonunda kalite güvence raporu hazırlanacaktır.",
        sustainabilityPlan = "Kurulan sıfır atık istasyonları ortak okulların yıllık çevre kulübü yönergelerine ve seçmeli iklim/STEM ders planlarına resmî olarak entegre edilecektir.",
        riskMitigation = "Personel değişikliği riskine karşı her kurumda 2 yedek proje öğretmeni görevlendirilecek; seyahat engellerinde hibrit protokol devreye alınacaktır.",
        safeguardingAndDataProtection = "18 yaş altı öğrenciler için veli izin formları, seyahatlerde refakatçi öğretmen oranı ve öğrenci veri anonimleştirme (KVKK/GDPR) uygulanır.",
        greenAndDigitalPractices = "Uluslararası toplantıların yarısı çevrimiçi düzenlenir; fiziksel hareketliliklerde yeşil seyahat rotaları teşvik edilir.",
        budgetJustification = "120.000 EUR götürü hibe paketi; proje yönetimi (%15), müfredat geliştirme (%35), pilot uygulama (%30) ve yaygınlaştırmaya (%20) çıktılarla orantılı dağıtılmıştır.",
        applicantProfileAndExperience = "Atatürk Anadolu Lisesi (OID: E10248910), 780 öğrenci ve 62 öğretmeniyle STEM ve eTwinning kalite etiketli projelerde deneyimli devlet ortaöğretim kurumudur.",
        specialCostsAndInclusionSupport = "KA2 götürü hibe kapsamında kapsayıcılık giderleri iş paketi paylarına dâhildir; KA1 eylemlerinde %100 gerçek maliyetli Kapsayıcılık Desteği talep edilir.",
        selectedLumpSumEur = 120000,
        partners = listOf(
            PartnerOrg("p-tr", "Atatürk Anadolu Lisesi", "E10248910", "TR", "Ankara", PartnerRole.APPLICANT_COORDINATOR, "Genel koordinasyon (WP1), kalite güvencesi ve bütçe izleme."),
            PartnerOrg("p-it", "Liceo Scientifico Galileo Galilei", "E10184320", "IT", "Bologna", PartnerRole.FULL_PARTNER, "WP2 Lideri: Sıfır atık sensör kitleri teknik kılavuzu."),
            PartnerOrg("p-es", "IES Joan Miró", "E10248912", "ES", "Barcelona", PartnerRole.FULL_PARTNER, "WP3 Lideri: İklim veri okuryazarlığı dijital ders modülleri ve pilot testi."),
            PartnerOrg("p-pl", "Zespół Szkół Ekologicznych", "E10277418", "PL", "Kraków", PartnerRole.FULL_PARTNER, "WP4 Lideri: Döngüsel kampüs denetim rehberi ve ESEP yaygınlaştırma.")
        ),
        workPackages = listOf(
            WorkPackage("wp-1", "WP1", "Proje Yönetimi, Kalite Güvencesi ve Risk İzleme", "TR", 1, 24, "24 aylık eşgüdüm kaydı, 4 ara kalite değerlendirme raporu.", 15),
            WorkPackage("wp-2", "WP2", "Sıfır Atık Laboratuvarı Protokolü ve İklim Müfredatı", "IT", 2, 12, "6 modüllük OER müfredat, 4 okulda kurulu sensör istasyonu.", 35),
            WorkPackage("wp-3", "WP3", "Ulusötesi Pilot Uygulama ve Veri Atölyeleri", "ES", 10, 20, "En az 120 öğrencinin aktif veri girişi ve karşılaştırmalı rapor.", 30),
            WorkPackage("wp-4", "WP4", "Yaygınlaştırma, Açık Erişim ve Sürdürülebilirlik", "PL", 16, 24, "4 ülkede 160 katılımcılı çalıştay, ESEP ve Results Platform yayını.", 20)
        )
    )

    val SAMPLE_DRAFTS: List<ProjectPreparationDraft> = listOf(
        INITIAL_PROJECT_DRAFT,
        INITIAL_PROJECT_DRAFT.copy(
            id = "sample-ka122-sch",
            title = "EcoData Öğretmen İşbaşı Gözlem & Öğrenci Hareketliliği",
            titleEn = "EcoData Teacher Job Shadowing & Pupil Group Mobility",
            acronym = "ECODATA",
            actionCode = ActionCode.KA122_SCH,
            durationMonths = 12,
            selectedLumpSumEur = 0,
            workPackages = emptyList(),
            partners = listOf(
                PartnerOrg("p-tr", "Atatürk Anadolu Lisesi", "E10248910", "TR", "Ankara", PartnerRole.APPLICANT_COORDINATOR, "Gönderen koordinatör okul"),
                PartnerOrg("p-es", "IES Joan Miró", "E10248912", "ES", "Barcelona", PartnerRole.HOSTING_SCHOOL, "Ev sahibi okul (İşbaşı gözlem & grup hareketliliği)")
            )
        ),
        INITIAL_PROJECT_DRAFT.copy(
            id = "sample-ka210-you",
            title = "Inclusive Youth Voices: Erişilebilir Gençlik Katılımı",
            titleEn = "Inclusive Youth Voices: Accessible Local Participation",
            acronym = "YOUTHPACT",
            actionCode = ActionCode.KA210_YOU,
            durationMonths = 15,
            selectedLumpSumEur = 60000,
            targetAgeGroup = "16–22 Yaş Gençler",
            partners = listOf(
                PartnerOrg("p-tr", "Atatürk Gençlik ve Kültür Derneği", "E10299100", "TR", "İzmir", PartnerRole.APPLICANT_COORDINATOR, "Koordinatör gençlik kuruluşu"),
                PartnerOrg("p-fi", "Kallio Nuorisoverkosto", "E10155290", "FI", "Helsinki", PartnerRole.FULL_PARTNER, "Kapsayıcılık ve akran kolaylaştırıcılığı ortağı")
            ),
            workPackages = listOf(
                WorkPackage("wp-1", "WP1", "Koordinasyon ve Yerel Gençlik Erişimi", "TR", 1, 15, "40 genç katılımcı ile yerel atölye", 40),
                WorkPackage("wp-2", "WP2", "Erişilebilir Gençlik Meclisi Rehberi", "FI", 4, 15, "Açık erişimli rehber ve ortak forum", 60)
            )
        ),
        INITIAL_PROJECT_DRAFT.copy(
            id = "sample-ka121-vet",
            title = "CleanTech VET: Akredite Yeşil Enerji Staj Hareketliliği",
            titleEn = "CleanTech VET: Accredited Green Energy Work Placements",
            acronym = "CLEANTECH",
            actionCode = ActionCode.KA121_VET,
            durationMonths = 18,
            accreditationCode = "2024-1-TR01-KA120-VET-000219842",
            targetAgeGroup = "Meslek Lisesi Öğrencileri & Alan Şefleri",
            workPackages = emptyList(),
            partners = listOf(
                PartnerOrg("p-tr", "Ankara Mesleki ve Teknik Anadolu Lisesi", "E10248910", "TR", "Ankara", PartnerRole.APPLICANT_COORDINATOR, "Akredite gönderen VET kurumu"),
                PartnerOrg("p-de", "Berufskolleg Technik Köln", "E10099123", "DE", "Köln", PartnerRole.HOSTING_SCHOOL, "Ev sahibi mesleki eğitim ve işletme stajı")
            )
        )
    )

    val INITIAL_COLLEAGUES = listOf(
        ColleagueConnection("c-marco", "Marco Rossi", "IT", "Liceo Scientifico Galileo Galilei", "Bologna", "STEM & Hareketlilik Koordinatörü", "online", "connected"),
        ColleagueConnection("c-elena", "Elena Puig", "ES", "IES Joan Miró", "Barcelona", "Uluslararası Projeler Sorumlusu", "online", "connected"),
        ColleagueConnection("c-piotr", "Piotr Kowalski", "PL", "Zespół Szkół Ekologicznych", "Kraków", "Ekoloji Projeleri Sorumlusu", "ready", "connected"),
        ColleagueConnection("c-lukas", "Lukas Weber", "DE", "Gymnasium am Stadtpark", "Köln", "Dijital Projeler Lideri", "online", "pending_incoming"),
        ColleagueConnection("c-aino", "Aino Virtanen", "FI", "Kallio Nuorisoverkosto & Lukio", "Helsinki", "Uluslararası Gençlik İş Birlikleri", "offline", "connected"),
        ColleagueConnection("c-ingrid", "Ingrid Solberg", "NO", "Nydalen Videregående Skole", "Oslo", "Proje Koordinatörü", "ready", "pending_outgoing")
    )

    val INITIAL_THREADS = listOf(
        ConversationThread(
            id = "th-greenlab", title = "GreenLab Europe Konsorsiyum Odası", type = "project_group",
            actionBadge = ActionCode.KA220_SCH, participantsLabel = "TR · IT · ES · PL (4 Koordinatör)", unreadCount = 2,
            messages = listOf(
                ThreadMessage("m1", "Marco Rossi", "IT", "Dün 16:40", "WP2 kapsamındaki sensör kiti maliyet kalemlerini 120.000 EUR paketinin %35'lik dilimine uyacak biçimde güncelledim."),
                ThreadMessage("m2", "Elena Puig", "ES", "Bugün 09:15", "Barcelona pilot uygulama aylarını Ay 10–20 aralığına sabitledik; okul yönetimi OID yetki belgesini (Mandate) onayladı."),
                ThreadMessage("m3", "Elif Yılmaz", "TR", "Bugün 10:05", "Teşekkürler. Tutarlılık kontrolünde WP1 yönetim oranımız %15 ile güvenli sınırda görünüyor.")
            )
        ),
        ConversationThread(
            id = "th-lukas", title = "Lukas Weber · Gymnasium am Stadtpark", type = "direct",
            actionBadge = ActionCode.KA220_SCH, participantsLabel = "Köln, Almanya (DE)", unreadCount = 1,
            messages = listOf(
                ThreadMessage("m4", "Lukas Weber", "DE", "Bugün 11:20", "Merhaba Elif, AI Literacy 2026 çağrımız için Türkiye'den STEM ağırlıklı bir ortak lise arıyoruz. Kurum profilinizi inceledik.")
            )
        )
    )

    val INITIAL_NOTIFICATIONS = listOf(
        NotificationItem("n-1", "partnership", "Yeni Ortaklık Daveti: Gymnasium am Stadtpark (DE)", "Köln'den Lukas Weber, KA220-SCH 'AI Literacy' konsorsiyumu için davet gönderdi.", "35 dk önce", false, "partners?id=koln"),
        NotificationItem("n-2", "comment", "WP3 Zaman Çizelgesi Güncellendi", "Elena Puig (IES Joan Miró · ES), GreenLab Europe taslağında WP3 pilot göstergelerine yorum ekledi.", "2 saat önce", false, "codevelopment"),
        NotificationItem("n-3", "verification", "2026 Çağrı Kuralları Yüklendi", "KA122-SCH birim maliyet mesafe bantları ve 2026 Job Shadowing kuralları doğrulama motoruna işlendi.", "1 gün önce", true, "resources")
    )

    val INITIAL_TASKS = listOf(
        CollaborationTask("t-1", "Ortaklık Yetki Belgelerinin (Mandate) İmzalanması", "Elif Yılmaz", "TR", "Ocak 2027", "in_progress"),
        CollaborationTask("t-2", "WP2 Sensör Kiti ve Ders Modülü İskeleti", "Marco Rossi", "IT", "Şubat 2027", "todo"),
        CollaborationTask("t-3", "Kurum OID & Finansal Kapasite Belgeleri Güncellemesi", "Elena Puig", "ES", "Şubat 2027", "done")
    )

    val INITIAL_COMMENTS = listOf(
        ReviewComment("cm-1", "WP3 · Metodoloji", "Elena Puig", "ES", "Bugün 09:20", "120 öğrenci veri girişi hedefi 4 okul için dengeli; her okuldan 30 öğrenci planlıyoruz."),
        ReviewComment("cm-2", "Bütçe & Yönetim", "Marco Rossi", "IT", "Dün 18:10", "WP1 payını %15 tutmak değerlendirme komitesinde teknik tutarlılık puanını güçlendiriyor.")
    )

    val WELCOME_FRIENDS = listOf(
        StudioFriendItem("wf-1", "Elena Puig", "ES", "IES Joan Miró · Barcelona", true),
        StudioFriendItem("wf-2", "Marco Rossi", "IT", "Galileo Galilei · Bologna", true),
        StudioFriendItem("wf-3", "Piotr Kowalski", "PL", "ZSE · Kraków", true),
        StudioFriendItem("wf-4", "Aino Virtanen", "FI", "Kallio · Helsinki", false)
    )

    val WELCOME_GROUPS = listOf(
        ProjectGroupItem("wg-1", "GreenLab Europe", ActionCode.KA220_SCH, listOf("TR", "IT", "ES", "PL"), "Koordinatör"),
        ProjectGroupItem("wg-2", "EcoData Youth", ActionCode.KA122_SCH, listOf("TR", "ES"), "Ortak Okul")
    )

    val LIVE_NEWS = listOf(
        LiveNewsItem("ln-1", "2026 REHBERİ", "KA122-SCH ve KA220-SCH 2026 birim maliyet ve yeşil seyahat güncellemeleri doğrulandı.", "Nisan 2026", "European Commission"),
        LiveNewsItem("ln-2", "TR01 DUYURU", "Türkiye Ulusal Ajansı ORS (OID) ve eTwinning ortaklık doğrulama kılavuzu yayınlandı.", "Mart 2026", "ua.gov.tr"),
        LiveNewsItem("ln-3", "ESEP & EPALE", "K12 ve yetişkin eğitimi ortak arama portalları 2027 ön hazırlık takvimini açtı.", "Ön Hazırlık", "EU School Education Platform")
    )

    val CALENDAR_2027_EVENTS = listOf(
        CalendarEventItem("ev-1", 1, 18, "KA122 / KA121 Hareketlilik Başvuru Son Günü (Tahmini)", "KA1 Son Başvuru", "Webform kontrolü ve gönderim"),
        CalendarEventItem("ev-2", 2, 5, "KA220 / KA210 R1 Konsorsiyum Son Başvuru (Tahmini)", "KA2 R1 Son Gün", "Mandate imzalarının yüklenmesi"),
        CalendarEventItem("ev-3", 5, 1, "2026–2027 Dönemi İlk Proje Başlangıç Penceresi", "Başlangıç", "Ortaklık açılış toplantısı"),
        CalendarEventItem("ev-4", 9, 1, "Sonbahar R2 Küçük Ölçekli Ortaklık Çağrısı", "KA210 R2", "Yeni dönem ortak eşleştirme")
    )
}
