package com.example.domain.rules

import com.example.domain.model.*

object ErasmusRules {

    val CALL_SOURCES: Map<CallYear, CallSourceMeta> = mapOf(
        CallYear.Y2026 to CallSourceMeta(
            callYear = CallYear.Y2026,
            versionLabel = "2026 Resmî Çağrı Kural Seti (Doğrulandı)",
            verificationState = CountryVerificationState.VERIFIED,
            sourceTitle = "2026 Erasmus+ Programme Guide",
            sourceUrl = "https://erasmus-plus.ec.europa.eu/erasmus-programme-guide",
            verifiedAt = "2026-04-02"
        ),
        CallYear.Y2027 to CallSourceMeta(
            callYear = CallYear.Y2027,
            versionLabel = "2027 Ön Hazırlık Taslağı (Resmî Çağrı Bekleniyor)",
            verificationState = CountryVerificationState.NEEDS_OFFICIAL_VERIFICATION,
            sourceTitle = "European Commission Erasmus+ Work Programme & Future Calls",
            sourceUrl = "https://erasmus-plus.ec.europa.eu/funding",
            verifiedAt = "2026-04-02",
            missingOrPendingNote = "2027 Erasmus+ Programme Guide henüz resmen yayınlanmadığı için yeni çağrı tarihleri, güncel mesafe bandı birim tutarları ve ülke uygunluk ekleri resmî kılavuz çıktığında güncellenmelidir."
        )
    )

    val ERASMUS_COUNTRIES: List<ErasmusCountryRecord> = listOf(
        // 27 EU Member States
        ErasmusCountryRecord("AT", "Avusturya", "Austria", ErasmusCountryCategory.EU_MEMBER_STATE, "Batı/Orta Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("BE", "Belçika", "Belgium", ErasmusCountryCategory.EU_MEMBER_STATE, "Batı Avrupa", "AB üyesi tam program ülkesi (BE-FR / BE-FL / BE-DE ajansları)"),
        ErasmusCountryRecord("BG", "Bulgaristan", "Bulgaria", ErasmusCountryCategory.EU_MEMBER_STATE, "Balkanlar", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("CY", "Güney Kıbrıs Rum Yönetimi", "Cyprus", ErasmusCountryCategory.EU_MEMBER_STATE, "Doğu Akdeniz", "AB üyesi program ülkesi"),
        ErasmusCountryRecord("CZ", "Çekya", "Czechia", ErasmusCountryCategory.EU_MEMBER_STATE, "Orta Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("DE", "Almanya", "Germany", ErasmusCountryCategory.EU_MEMBER_STATE, "Batı/Orta Avrupa", "AB üyesi tam program ülkesi (PAD / BIBB / JUGEND)"),
        ErasmusCountryRecord("DK", "Danimarka", "Denmark", ErasmusCountryCategory.EU_MEMBER_STATE, "Kuzey Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("EE", "Estonya", "Estonia", ErasmusCountryCategory.EU_MEMBER_STATE, "Baltık", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("EL", "Yunanistan", "Greece", ErasmusCountryCategory.EU_MEMBER_STATE, "Güney/Doğu Avrupa", "AB üyesi tam program ülkesi (resmî Erasmus kodu: EL)"),
        ErasmusCountryRecord("ES", "İspanya", "Spain", ErasmusCountryCategory.EU_MEMBER_STATE, "Güney Avrupa", "AB üyesi tam program ülkesi (SEPIE)"),
        ErasmusCountryRecord("FI", "Finlandiya", "Finland", ErasmusCountryCategory.EU_MEMBER_STATE, "Kuzey Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("FR", "Fransa", "France", ErasmusCountryCategory.EU_MEMBER_STATE, "Batı Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("HR", "Hırvatistan", "Croatia", ErasmusCountryCategory.EU_MEMBER_STATE, "Balkanlar / Adriyatik", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("HU", "Macaristan", "Hungary", ErasmusCountryCategory.EU_MEMBER_STATE, "Orta Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("IE", "İrlanda", "Ireland", ErasmusCountryCategory.EU_MEMBER_STATE, "Batı Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("IT", "İtalya", "Italy", ErasmusCountryCategory.EU_MEMBER_STATE, "Güney Avrupa", "AB üyesi tam program ülkesi (INDIRE / INAPP)"),
        ErasmusCountryRecord("LT", "Litvanya", "Lithuania", ErasmusCountryCategory.EU_MEMBER_STATE, "Baltık", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("LU", "Lüksemburg", "Luxembourg", ErasmusCountryCategory.EU_MEMBER_STATE, "Batı Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("LV", "Letonya", "Latvia", ErasmusCountryCategory.EU_MEMBER_STATE, "Baltık", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("MT", "Malta", "Malta", ErasmusCountryCategory.EU_MEMBER_STATE, "Akdeniz", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("NL", "Hollanda", "Netherlands", ErasmusCountryCategory.EU_MEMBER_STATE, "Batı Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("PL", "Polonya", "Poland", ErasmusCountryCategory.EU_MEMBER_STATE, "Orta/Doğu Avrupa", "AB üyesi tam program ülkesi (FRSE)"),
        ErasmusCountryRecord("PT", "Portekiz", "Portugal", ErasmusCountryCategory.EU_MEMBER_STATE, "Güney Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("RO", "Romanya", "Romania", ErasmusCountryCategory.EU_MEMBER_STATE, "Balkanlar / Doğu Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("SE", "İsveç", "Sweden", ErasmusCountryCategory.EU_MEMBER_STATE, "Kuzey Avrupa", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("SI", "Slovenya", "Slovenia", ErasmusCountryCategory.EU_MEMBER_STATE, "Orta Avrupa / Balkanlar", "AB üyesi tam program ülkesi"),
        ErasmusCountryRecord("SK", "Slovakya", "Slovakia", ErasmusCountryCategory.EU_MEMBER_STATE, "Orta Avrupa", "AB üyesi tam program ülkesi"),
        // 6 Third countries associated
        ErasmusCountryRecord("TR", "Türkiye", "Türkiye", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "Avrupa / Anadolu", "Programa tam ilişkili ülke; Türkiye Ulusal Ajansı (TR01)"),
        ErasmusCountryRecord("IS", "İzlanda", "Iceland", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "Kuzey Avrupa", "Programa ilişkili üçüncü ülke (EEA)"),
        ErasmusCountryRecord("LI", "Lihtenştayn", "Liechtenstein", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "Orta Avrupa", "Programa ilişkili üçüncü ülke (EEA)"),
        ErasmusCountryRecord("NO", "Norveç", "Norway", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "Kuzey Avrupa", "Programa ilişkili üçüncü ülke (EEA)"),
        ErasmusCountryRecord("MK", "Kuzey Makedonya", "North Macedonia", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "Balkanlar", "Programa ilişkili üçüncü ülke"),
        ErasmusCountryRecord("RS", "Sırbistan", "Serbia", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "Balkanlar", "Programa ilişkili üçüncü ülke"),
        // 8 Not associated third countries
        ErasmusCountryRecord("CH", "İsviçre", "Switzerland", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Batı/Orta Avrupa", "Programa ilişkili olmayan üçüncü ülke; KA1/KA210/KA220 başvuru sahibi olamaz."),
        ErasmusCountryRecord("UK", "Birleşik Krallık", "United Kingdom", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Batı Avrupa", "Program dışı üçüncü ülke; KA220 için yüksek katma değer gerekçesi gerekir."),
        ErasmusCountryRecord("AL", "Arnavutluk", "Albania", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Balkanlar", "Programa ilişkili olmayan üçüncü ülke (Batı Balkanlar)"),
        ErasmusCountryRecord("BA", "Bosna Hersek", "Bosnia and Herzegovina", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Balkanlar", "Programa ilişkili olmayan üçüncü ülke (Batı Balkanlar)"),
        ErasmusCountryRecord("ME", "Karadağ", "Montenegro", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Balkanlar", "Programa ilişkili olmayan üçüncü ülke (Batı Balkanlar)"),
        ErasmusCountryRecord("UA", "Ukrayna", "Ukraine", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Doğu Avrupa", "Programa ilişkili olmayan üçüncü ülke (Doğu Ortaklığı)"),
        ErasmusCountryRecord("MD", "Moldova", "Moldova", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Doğu Avrupa", "Programa ilişkili olmayan üçüncü ülke (Doğu Ortaklığı)"),
        ErasmusCountryRecord("GE", "Gürcistan", "Georgia", ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED, "Kafkasya / Doğu Avrupa", "Programa ilişkili olmayan üçüncü ülke (Doğu Ortaklığı)")
    )

    val KA1_TRAVEL_DISTANCE_BANDS: List<TravelDistanceBand> = listOf(
        TravelDistanceBand("10-99", "10–99 km", 28, 56),
        TravelDistanceBand("100-499", "100–499 km", 211, 285),
        TravelDistanceBand("500-1999", "500–1.999 km", 309, 417),
        TravelDistanceBand("2000-2999", "2.000–2.999 km", 395, 535),
        TravelDistanceBand("3000-3999", "3.000–3.999 km", 580, 785),
        TravelDistanceBand("4000-7999", "4.000–7.999 km", 1188, 1188),
        TravelDistanceBand("8000+", "8.000 km ve üzeri", 1735, 1735)
    )

    val KA1_RATE_CARD_TR: List<Ka1RateCardItem> = listOf(
        Ka1RateCardItem("Kurumsal Destek — Genel", "100 EUR / katılımcı", "Kurslar, davetli uzmanlar ve uzun dönem bireysel öğrenci hareketliliği"),
        Ka1RateCardItem("Kurumsal Destek — İşbaşı Gözlem & Öğretim", "350 EUR / katılımcı (100 sonrası %50)", "İşbaşı gözlem, öğretme/eğitim ve kısa dönem öğrenci hareketliliği"),
        Ka1RateCardItem("Hazırlık Ziyaretleri (Preparatory Visits)", "680 EUR / katılımcı", "Proje başına azami 3 katılımcı; daha az imkâna sahip öğrenciler ve uzun dönem için"),
        Ka1RateCardItem("Kurs Ücreti (Course Fees)", "80 EUR / gün", "Katılımcı başına en fazla 10 gün (azami 800 EUR)"),
        Ka1RateCardItem("Dil Desteği (Linguistic Support)", "150 EUR / katılımcı", "OLS bulunmayan diller veya en az 15 gün süreli faaliyetler"),
        Ka1RateCardItem("Daha Az İmkâna Sahip Kurum Desteği", "125 EUR / katılımcı", "Katılımcı başına sabit kurumsal kapsayıcılık desteği (+ %100 ek özel gider)"),
        Ka1RateCardItem("Olağanüstü Seyahat & Vize/Sağlık", "%80 (pahalı seyahat) / %100", "Standart bandın en az %70 üzerini karşılamadığı durumda %80 gerçek maliyet")
    )

    val KA1_ACTIVITY_TYPES: Map<Ka1ActivityTypeId, Ka1ActivityTypeRule> = mapOf(
        Ka1ActivityTypeId.JOB_SHADOWING to Ka1ActivityTypeRule(
            Ka1ActivityTypeId.JOB_SHADOWING,
            "İşbaşı Gözlem (Job Shadowing)", "Job shadowing", 2, 60, 350, false, true,
            "2026 kuralı: Aynı ev sahibi mentor ile eşzamanlı en fazla 2 katılımcı (ulusal konsorsiyumda en fazla 3)."
        ),
        Ka1ActivityTypeId.TEACHING_TRAINING to Ka1ActivityTypeRule(
            Ka1ActivityTypeId.TEACHING_TRAINING,
            "Öğretme / Eğitim Görevlendirmeleri", "Teaching assignments", 2, 365, 350, false, true,
            "Ortak okul veya eğitim kurumunda ders verme / uygulamalı eğitim görevlendirmesi."
        ),
        Ka1ActivityTypeId.COURSES_TRAINING to Ka1ActivityTypeRule(
            Ka1ActivityTypeId.COURSES_TRAINING,
            "Kurslar ve Eğitim (Courses & Training)", "Courses and training", 2, 30, 100, true, true,
            "Kurs ücreti günlük 80 EUR, toplamda azami 10 gün (800 EUR). Proje süresince en fazla toplam 10 gün ödenir."
        ),
        Ka1ActivityTypeId.GROUP_MOBILITY to Ka1ActivityTypeRule(
            Ka1ActivityTypeId.GROUP_MOBILITY,
            "Öğrencilerin Grup Hareketliliği", "Group mobility of school pupils", 2, 30, 100, false, true,
            "Okul eğitimi grup hareketliliğinde en az 2 öğrenci ve 18 yaş altı grup için refakatçi öğretmen zorunludur."
        ),
        Ka1ActivityTypeId.SHORT_LEARNING_MOBILITY to Ka1ActivityTypeRule(
            Ka1ActivityTypeId.SHORT_LEARNING_MOBILITY,
            "Öğrencilerin Kısa Süreli Öğrenme Hareketliliği", "Short-term learning mobility of learners", 10, 29, 350, false, true,
            "10–29 gün arası bireysel öğrenme hareketliliği; kapsayıcılık desteği uygulanabilir."
        ),
        Ka1ActivityTypeId.LONG_LEARNING_MOBILITY to Ka1ActivityTypeRule(
            Ka1ActivityTypeId.LONG_LEARNING_MOBILITY,
            "Öğrencilerin Uzun Süreli Öğrenme Hareketliliği", "Long-term learning mobility of learners", 30, 365, 100, false, true,
            "30–365 gün arası uzun dönem bireysel hareketlilik; hazırlık ziyareti ve dil desteği uygundur."
        ),
        Ka1ActivityTypeId.INVITED_EXPERTS to Ka1ActivityTypeRule(
            Ka1ActivityTypeId.INVITED_EXPERTS,
            "Davet Edilen Uzmanlar / Eğitimci Ev Sahipliği", "Invited experts / hosting teachers in training", 2, 60, 100, false, false,
            "Yurt dışından davet edilen uzmanlara ve stajyer eğitimcilere okulda ev sahipliği."
        )
    )

    val ERASMUS_PROJECT_TOPICS: List<String> = listOf(
        "Environment and climate change",
        "Green skills",
        "Digital skills and competences",
        "New learning and teaching methods and approaches",
        "Inclusion, promoting equality and non-discrimination",
        "Basic skills",
        "Early school leaving / combating failure in education",
        "Citizenship, democratic participation and civic engagement",
        "Preventing and countering disinformation and fake news",
        "Artificial intelligence and emerging technologies",
        "Science, technology, engineering and mathematics (STEM)",
        "Key competences development",
        "Quality and innovation of education and training",
        "European identity, values and citizenship",
        "Physical and mental health, well-being",
        "Entrepreneurship and entrepreneurial learning",
        "Cultural heritage / European Year of Cultural Heritage",
        "Community engagement and social responsibility",
        "Youth empowerment and participation",
        "Adult literacy, numeracy and basic digital skills",
        "Vocational education and training quality and attractiveness",
        "Work-based learning and apprenticeships",
        "Recognition, transparency and certification of competences",
        "Cooperation between educational institutions and businesses"
    )

    val ORGANISATION_TYPES: List<String> = listOf(
        "School/Institute/Educational centre – General education (secondary level)",
        "School/Institute/Educational centre – General education (primary level)",
        "School/Institute/Educational centre – Vocational education (VET)",
        "School/Institute/Educational centre – Adult education",
        "Non-governmental organisation / association / foundation",
        "Local / Regional Public Body",
        "Research Institute / Higher Education Institution",
        "Social Enterprise / SME working in education & youth"
    )

    fun getActionRuleSpec(actionCode: ActionCode, callYear: CallYear = CallYear.Y2026): ActionRuleSpec {
        val meta = CALL_SOURCES[callYear] ?: CALL_SOURCES.getValue(CallYear.Y2026)
        return when (actionCode) {
            ActionCode.KA122_SCH -> ActionRuleSpec(
                actionCode, callYear,
                "KA122-SCH · Okul Eğitiminde Kısa Dönemli Öğrenici ve Personel Hareketliliği",
                "Okul Hareketliliği (KA122-SCH)", "Okul Eğitimi (SCH)", "KA1 · Bireysel Öğrenme Hareketliliği",
                PartnerMinRule(1, 1, "Başvuru sahibi 1 kurum başvurabilir; hareketlilik için en az 1 Program Ülkesinde ev sahibi okul/eğitim sağlayıcı gerekir."),
                6, 18, BudgetModel.UNIT_COST, emptyList(), 350, 60,
                listOf(AwardCriterion("relevance", "Uygunluk (Relevance)", 20, 10), AwardCriterion("quality_design", "Proje Tasarımının Kalitesi", 50, 25), AwardCriterion("follow_up", "İzleme Faaliyetlerinin Kalitesi", 30, 15)),
                listOf(
                    ActivityRuleNote("job_shadowing", "İşbaşı Gözlem (Job Shadowing)", "2–60 gün", "Aynı mentor ile aynı anda en fazla 2 katılımcı (ulusal konsorsiyumda en fazla 3)."),
                    ActivityRuleNote("teaching_assignments", "Öğretmenlik Görevlendirmeleri", "2–365 gün", "Ortak okulda ders verme; kurumsal destek 350 EUR/katılımcı."),
                    ActivityRuleNote("courses", "Kurslar ve Eğitimler", "2–30 gün", "Katılımcı başı kurs ücreti azami 10 gün / 80 EUR gün (toplam azami 800 EUR)."),
                    ActivityRuleNote("group_mobility", "Öğrenci Grup Hareketliliği", "2–30 gün", "En az 2 öğrenci; reşit olmayanlar için refakatçi zorunlu.")
                ),
                listOf("En az 1 ev sahibi okul/kurum Program Ülkesinde tanımlanmalı.", "İşbaşı gözlemde aynı mentor ile eşzamanlı en fazla 2 katılımcı kuralı kontrol edilmeli.", "Toplam değerlendirme eşiği 60/100 ve her ölçüt başlığında asgari %50 barajı uygulanır."),
                meta
            )
            ActionCode.KA122_ADU -> ActionRuleSpec(
                actionCode, callYear,
                "KA122-ADU · Yetişkin Eğitiminde Kısa Dönemli Öğrenici ve Personel Hareketliliği",
                "Yetişkin Eğitimi Hareketliliği (KA122-ADU)", "Yetişkin Eğitimi (ADU)", "KA1 · Bireysel Öğrenme Hareketliliği",
                PartnerMinRule(1, 1, "Yetişkin eğitimi kurumları tek başına başvurur; hareketlilikler Program Ülkesindeki ev sahibi kurumlarda yapılır."),
                6, 18, BudgetModel.UNIT_COST, emptyList(), 350, 60,
                listOf(AwardCriterion("relevance", "Uygunluk", 20, 10), AwardCriterion("quality_design", "Proje Tasarımı", 50, 25), AwardCriterion("follow_up", "İzleme & Etki", 30, 15)),
                listOf(
                    ActivityRuleNote("adu_staff", "Personel İşbaşı Gözlemi & Kurslar", "2–60 gün", "Yetişkin eğitimcileri için işbaşı gözlem, eğitim verme veya kurs katılımı."),
                    ActivityRuleNote("adu_learners", "Yetişkin Öğrenicilerin Hareketliliği", "2–30 gün (grup)", "Daha az imkâna sahip yetişkin öğreniciler için odaklanmış öğrenme hareketliliği.")
                ),
                listOf("Yetişkin eğitimi dışı örgün okul/yükseköğretim öğrencileri hedef kitle yapılamaz.", "Bütçe kalemleri 2026 birim maliyet mesafe bantlarına göre hesaplanmalıdır."),
                meta
            )
            ActionCode.KA121_VET -> ActionRuleSpec(
                actionCode, callYear,
                "KA121-VET · Akredite Mesleki Eğitim Kurumları Hareketliliği",
                "Akredite VET Hareketliliği (KA121-VET)", "Mesleki Eğitim (VET)", "KA1 · Akredite Bütçe Dağıtımı",
                PartnerMinRule(1, 1, "Geçerli Erasmus+ VET Akreditasyonuna sahip kurum veya konsorsiyum lideri başvurur."),
                15, 24, BudgetModel.UNIT_COST, emptyList(), 350, 60,
                listOf(AwardCriterion("accreditation_plan", "Akreditasyon Erasmus Planı Uyum & Geçmiş Performans", 100, 60)),
                listOf(
                    ActivityRuleNote("vet_learners", "VET Öğrenci Bireysel & Beceri Yarışması Hareketliliği", "10–89 gün / 90–365 gün", "Mesleki beceri eğitimi, işletmede staj ve beceri yarışmaları."),
                    ActivityRuleNote("vet_staff", "VET Öğretmen / Usta Öğretici Hareketliliği", "2–60 gün", "İşletmelerde veya ortak VET merkezlerinde işbaşı gözlem ve eğitim.")
                ),
                listOf("Geçerli Erasmus+ Akreditasyon kodu (ör. 2024-1-TR01-KA120-VET-...) zorunludur.", "Minimum başlangıç süresi 15 ay, proje bitim süresi en fazla 24 aydır."),
                meta
            )
            ActionCode.KA210_SCH -> ActionRuleSpec(
                actionCode, callYear,
                "KA210-SCH · Okul Eğitiminde Küçük Ölçekli Ortaklıklar",
                "Küçük Ölçekli Okul Ortaklığı (KA210-SCH)", "Okul Eğitimi (SCH)", "KA2 · İş Birliği Ortaklıkları",
                PartnerMinRule(2, 2, "En az 2 farklı Program Ülkesinden (AB + ilişkili ülkeler) en az 2 kurum zorunludur."),
                6, 24, BudgetModel.LUMP_SUM, listOf(30000, 60000), null, 60,
                listOf(AwardCriterion("relevance", "Uygunluk (Relevance)", 30, 15), AwardCriterion("quality_design", "Tasarım ve Uygulama Kalitesi", 30, 15), AwardCriterion("partnership", "Ortaklık ve İş Birliği Düzeni", 20, 10), AwardCriterion("impact", "Etki (Impact)", 20, 10)),
                listOf(
                    ActivityRuleNote("ka210_activities", "Yerel ve Ulusötesi Küçük Ölçekli Faaliyetler", "6–24 ay", "Yeni başlayan okullar için sadeleştirilmiş faaliyetler, ortak eğitim materyali ve akran öğrenmesi.")
                ),
                listOf("En az 2 farklı Program Ülkesinden 2 kurum bulunmalı.", "Bütçe seçimi tam olarak 30.000 EUR veya 60.000 EUR sabit götürü hibe olmalıdır."),
                meta
            )
            ActionCode.KA210_ADU -> ActionRuleSpec(
                actionCode, callYear,
                "KA210-ADU · Yetişkin Eğitiminde Küçük Ölçekli Ortaklıklar",
                "Küçük Ölçekli Yetişkin Ortaklığı (KA210-ADU)", "Yetişkin Eğitimi (ADU)", "KA2 · İş Birliği Ortaklıkları",
                PartnerMinRule(2, 2, "En az 2 farklı Program Ülkesinden en az 2 kurum zorunludur."),
                6, 24, BudgetModel.LUMP_SUM, listOf(30000, 60000), null, 60,
                listOf(AwardCriterion("relevance", "Uygunluk", 30, 15), AwardCriterion("quality_design", "Tasarım ve Uygulama", 30, 15), AwardCriterion("partnership", "Ortaklık", 20, 10), AwardCriterion("impact", "Etki", 20, 10)),
                listOf(
                    ActivityRuleNote("ka210_adu_act", "Yetişkin Öğrenme Atölyeleri ve Açık Rehberler", "6–24 ay", "Temel beceriler, kapsayıcılık ve dijital okuryazarlık için esnek küçük ölçekli faaliyetler.")
                ),
                listOf("En az 2 farklı Program Ülkesinden 2 kurum şartı sağlanmalı.", "Sabit götürü hibe seçimi 30.000 EUR veya 60.000 EUR olmalıdır."),
                meta
            )
            ActionCode.KA210_YOU -> ActionRuleSpec(
                actionCode, callYear,
                "KA210-YOU · Gençlik Alanında Küçük Ölçekli Ortaklıklar",
                "Küçük Ölçekli Gençlik Ortaklığı (KA210-YOU)", "Gençlik (YOU)", "KA2 · İş Birliği Ortaklıkları",
                PartnerMinRule(2, 2, "En az 2 farklı Program Ülkesinden en az 2 kurum/gençlik kuruluşu zorunludur."),
                6, 24, BudgetModel.LUMP_SUM, listOf(30000, 60000), null, 60,
                listOf(AwardCriterion("relevance", "Uygunluk", 30, 15), AwardCriterion("quality_design", "Tasarım ve Uygulama", 30, 15), AwardCriterion("partnership", "Ortaklık", 20, 10), AwardCriterion("impact", "Etki", 20, 10)),
                listOf(
                    ActivityRuleNote("ka210_you_act", "Gençlik Katılımı, Akran Öğrenmesi ve Yerel Etkinlikler", "6–24 ay", "13–30 yaş gençlik alanında kapsayıcılık, demokratik katılım ve sivil toplum kapasitesi.")
                ),
                listOf("En az 2 farklı Program Ülkesinden 2 ortak kurum şartı zorunlu.", "Hibe seçimi 30.000 EUR veya 60.000 EUR sabit götürü tutar olmalıdır."),
                meta
            )
            ActionCode.KA220_SCH -> ActionRuleSpec(
                actionCode, callYear,
                "KA220-SCH · Okul Eğitiminde İş Birliği Ortaklıkları",
                "İş Birliği Ortaklığı (KA220-SCH)", "Okul Eğitimi (SCH)", "KA2 · İş Birliği Ortaklıkları",
                PartnerMinRule(3, 3, "En az 3 farklı Program Ülkesinden (AB Üyesi veya Programa İlişkili Ülke) en az 3 bağımsız kurum zorunludur."),
                12, 36, BudgetModel.LUMP_SUM, listOf(120000, 250000, 400000), null, 60,
                listOf(AwardCriterion("relevance", "Uygunluk (Relevance)", 25, 13), AwardCriterion("quality_design", "Proje Tasarımının Kalitesi", 30, 15), AwardCriterion("partnership", "Ortaklık ve İş Birliği Düzeni", 20, 10), AwardCriterion("impact", "Etki (Impact)", 25, 13)),
                listOf(
                    ActivityRuleNote("wp_management", "WP1 · Proje Yönetimi (Azami %20 sınır önerilir)", "12–36 ay", "Proje yönetimi iş paketi toplam götürü bütçenin en fazla %20'sini almalıdır."),
                    ActivityRuleNote("wp_curriculum", "WP2–WP5 · Sonuç Odaklı İş Paketleri, Çoğaltıcı Etkinlikler & Öğrenme Hareketliliği", "12–36 ay", "Her iş paketinin somut teslimatları, bütçe payı toplamı %100 olacak biçimde tanımlanır.")
                ),
                listOf("En az 3 farklı Program Ülkesinden 3 bağımsız ortak kurum zorunlu.", "Sabit götürü hibe paketi 120.000 / 250.000 / 400.000 EUR seçeneklerinden biri olmalı.", "WP1 proje yönetim bütçe payı toplam hibeye oranla %20'yi aşmamalıdır.", "İş paketlerinin bütçe payları toplamı %100 olmalıdır."),
                meta
            )
        }
    }

    fun evaluateCountryEligibility(
        iso2: String,
        actionCode: ActionCode,
        callYear: CallYear = CallYear.Y2026
    ): CountryEligibilityResult {
        val code = iso2.uppercase()
        val rec = ERASMUS_COUNTRIES.firstOrNull { it.iso2 == code }
        val meta = CALL_SOURCES[callYear] ?: CALL_SOURCES.getValue(CallYear.Y2026)

        if (rec == null) {
            return CountryEligibilityResult(
                code, code, code, actionCode, callYear,
                CountryEligibilityStatus.CONDITIONAL_INELIGIBLE,
                "Program Dışı Ülke",
                "$code Erasmus+ Program Ülkesi değildir. Sadece yüksek Avrupa katma değeri gerekçesiyle KA220 tam ortağı olabilir.",
                false, actionCode == ActionCode.KA220_SCH, meta.sourceUrl, meta.verifiedAt
            )
        }

        if (rec.category == ErasmusCountryCategory.EU_MEMBER_STATE ||
            rec.category == ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED
        ) {
            return CountryEligibilityResult(
                rec.iso2, rec.nameTr, rec.nameEn, actionCode, callYear,
                CountryEligibilityStatus.ELIGIBLE_PROGRAMME,
                if (rec.category == ErasmusCountryCategory.EU_MEMBER_STATE) "Program Ülkesi (AB Üyesi)" else "Program Ülkesi (İlişkili Ülke)",
                "${rec.nameTr}, ${actionCode.code} (${callYear.year}) çağrısı için tam uygun Program Ülkesidir. Koordinatör veya ortak olarak katılabilir.",
                true, true, meta.sourceUrl, meta.verifiedAt
            )
        }

        return if (actionCode == ActionCode.KA220_SCH) {
            CountryEligibilityResult(
                rec.iso2, rec.nameTr, rec.nameEn, actionCode, callYear,
                CountryEligibilityStatus.CONDITIONAL_INELIGIBLE,
                "Koşullu Ortak (Koordinatör Olamaz)",
                "${rec.nameTr} Programa İlişkili Olmayan Üçüncü Ülkedir. KA220-SCH'te koordinatör olamaz; ancak projeye vazgeçilmez/yüksek katma değer sağladığı belgelenirse ortak olabilir.",
                false, true, meta.sourceUrl, meta.verifiedAt
            )
        } else {
            CountryEligibilityResult(
                rec.iso2, rec.nameTr, rec.nameEn, actionCode, callYear,
                CountryEligibilityStatus.INELIGIBLE_ACTION,
                "Bu Eylemde Uygun Değil",
                "${rec.nameTr} Programa İlişkili Olmayan Üçüncü Ülkedir. ${actionCode.code} çağrısında başvuru sahibi veya ortak olarak yer alamaz.",
                false, false, meta.sourceUrl, meta.verifiedAt
            )
        }
    }
}
