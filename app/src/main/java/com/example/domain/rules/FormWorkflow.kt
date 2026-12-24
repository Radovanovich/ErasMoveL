package com.example.domain.rules

import com.example.domain.model.*

object FormWorkflow {

    val ALL_FORM_SECTION_KEYS: List<FormSectionKey> = FormSectionKey.entries.toList()

    fun getFormStepsForAction(actionCode: ActionCode): List<FormStepDef> {
        return if (actionCode.isKa1) {
            listOf(
                FormStepDef(1, FormSectionKey.CALL_CONTEXT, "Context & Project Type", "Çağrı Bağlamı & Proje Türü", "Eylem, ajans, dil, başlangıç ve süre"),
                FormStepDef(2, FormSectionKey.APPLICANT_ORG, "Participating Organisations", "Başvuran Kurum & Arka Plan", "OID, tür, deneyim ve katılımcı profili"),
                FormStepDef(3, FormSectionKey.BACKGROUND_NEEDS, "Background & Needs", "Arka Plan, İhtiyaç & Konular", "Kurumsal ihtiyaçlar ve Erasmus+ konuları"),
                FormStepDef(4, FormSectionKey.OBJECTIVES_PLAN, "Objectives & Impact Plan", "Hedefler & Başarı Göstergeleri", "Kurumsal hedefler ve başarı ölçütleri"),
                FormStepDef(5, FormSectionKey.ACTIVITIES_WORK_PACKAGES, "Activities & Mobility Flows", "Faaliyetler & Hareketlilik Akışları", "Mesafe bandı, yeşil seyahat ve gün sayıları"),
                FormStepDef(6, FormSectionKey.PARTNERS_HOSTS, "Hosting & Supporting Orgs", "Ev Sahibi & Destekçi Kurumlar", "Ev sahibi okullar / kurs sağlayıcılar"),
                FormStepDef(7, FormSectionKey.BUDGET_INCLUSION, "Budget & Special Costs", "Birim Maliyet Bütçesi & Özel Gider", "Otomatik 2026 tablosu ve olağanüstü giderler"),
                FormStepDef(8, FormSectionKey.QUALITY_IMPACT_RISK, "Quality Standards & Follow-up", "Kalite Standartları & İzleme (6 Soru)", "Görev dağılımı, entegrasyon ve AB görünürlüğü"),
                FormStepDef(9, FormSectionKey.PROJECT_SUMMARY, "Project Summary (TR/EN)", "Proje Özeti (TR & EN 3x2)", "Arka plan, hedefler ve çıktılar"),
                FormStepDef(10, FormSectionKey.ANNEXES_SUBMISSION, "Checklist & Annexes", "Başvuru Koşulları & Ekler", "7 yasal beyan, 5 ön kontrol ve dışa aktarım")
            )
        } else {
            listOf(
                FormStepDef(1, FormSectionKey.CALL_CONTEXT, "Context & Priorities", "Çağrı Bağlamı & Öncelikler", "Eylem, başlık, akronim, süre ve öncelik"),
                FormStepDef(2, FormSectionKey.APPLICANT_ORG, "Applicant Organisation", "Koordinatör Kurum & Kapasite", "OID, ekip rolleri ve geçmiş deneyim"),
                FormStepDef(3, FormSectionKey.BACKGROUND_NEEDS, "Relevance & Needs Analysis", "Uygunluk & Kanıtlı İhtiyaç Analizi", "Kurumsal boşluklar, engeller ve Avrupa değeri"),
                FormStepDef(4, FormSectionKey.OBJECTIVES_PLAN, "Objectives & Indicators", "Proje Hedefleri & SMART Göstergeler", "Somut hedefler ve ölçüt hedefleri"),
                FormStepDef(5, FormSectionKey.PARTNERS_HOSTS, "Partnership & Governance", "Konsorsiyum Ortakları & Yönetişim", "Ortak kurumlar, roller ve karar mekanizması"),
                FormStepDef(6, FormSectionKey.ACTIVITIES_WORK_PACKAGES, "Work Packages & Methodology", "İş Paketleri (WP) & Metodoloji", "WP süreleri, pay dağılımı (%100) ve yöntem"),
                FormStepDef(7, FormSectionKey.QUALITY_IMPACT_RISK, "Impact, Dissemination & Risk", "Etki, Yaygınlaştırma & Risk Yönetimi", "Yaygınlaştırma, KVKK/GDPR ve sürdürülebilirlik"),
                FormStepDef(8, FormSectionKey.BUDGET_INCLUSION, "Lump Sum Budget & Justification", "Sabit Götürü Hibe & Bütçe Gerekçesi", "Götürü paket seçimi ve maliyet orantısı"),
                FormStepDef(9, FormSectionKey.PROJECT_SUMMARY, "Project Summary (TR/EN)", "Proje Özeti (TR & EN)", "Arka plan, hedefler ve beklenen sonuçlar"),
                FormStepDef(10, FormSectionKey.ANNEXES_SUBMISSION, "Pre-Submission & Annexes", "Ön Kontrol, Koşullar & Ekler", "Yasal beyanlar, yetki belgeleri ve dışa aktarım")
            )
        }
    }

    val ACTION_ANNEX_ITEMS: Map<ActionCode, List<String>> = mapOf(
        ActionCode.KA122_SCH to listOf("Declaration on Honour (Doğruluk Beyanı)", "Ev Sahibi Kurum Niyet / Kabul Mektubu", "Hareketlilik Takvimi Eki"),
        ActionCode.KA122_ADU to listOf("Declaration on Honour", "Ev Sahibi Yetişkin Eğitimi Kurumu Onayı", "Katılımcı Seçim Kriterleri"),
        ActionCode.KA121_VET to listOf("Declaration on Honour", "Geçerli Erasmus+ VET Akreditasyon Belgesi", "Konsorsiyum Üye Mandaları (varsa)"),
        ActionCode.KA210_SCH to listOf("Declaration on Honour", "Ortaklık Yetki Belgeleri (Accession Forms / Mandates)", "Basit Faaliyet Zaman Çizelgesi"),
        ActionCode.KA210_ADU to listOf("Declaration on Honour", "Ortaklık Yetki Belgeleri (Mandates)", "Yetişkin Öğrenici Katılım Planı"),
        ActionCode.KA210_YOU to listOf("Declaration on Honour", "Gençlik Kuruluşu Ortaklık Mandaları", "Güvenlik ve Refakat Protokolü"),
        ActionCode.KA220_SCH to listOf("Declaration on Honour (İmzalı)", "Tüm Ortaklar İçin İmzalı Mandate Belgeleri", "Gantt İş Paketi Zaman Çizelgesi", "Kalite ve Etik / KVKK Protokolü")
    )

    val OFFICIAL_VERIFICATION_ITEMS: List<String> = listOf(
        "Resmî 2026 Erasmus+ Programme Guide kurallarına uygunluk denetimi",
        "EU Webforms karakter limitleri (250 / 500 / 1500 / 3000) kontrolü",
        "OID kodlarının Organisation Registration System (ORS) üzerinde güncelliği",
        "Doğrulanmamış yer tutucu ([DOĞRULAMA GEREKLİ]) ibarelerinin temizlenmesi"
    )

    fun evaluateStepCompleteness(draft: ProjectPreparationDraft): FormCompletenessSummary {
        val stepsDef = getFormStepsForAction(draft.actionCode)
        val results = stepsDef.map { step ->
            val missing = mutableListOf<String>()
            var score = 0
            when (step.key) {
                FormSectionKey.CALL_CONTEXT -> {
                    if (draft.title.isNotBlank()) score += 40 else missing += "Proje başlığı"
                    if (draft.nationalAgencyCode.isNotBlank()) score += 30 else missing += "Ulusal Ajans kodu"
                    if (draft.startDate.isNotBlank() && draft.durationMonths > 0) score += 30 else missing += "Başlangıç/süre"
                }
                FormSectionKey.APPLICANT_ORG -> {
                    val coord = draft.partners.firstOrNull { it.role == PartnerRole.APPLICANT_COORDINATOR }
                    if (coord != null && coord.oid.isNotBlank()) score += 40 else missing += "Koordinatör OID"
                    if (draft.backgroundProfile.mainActivitiesAndProgrammes.isNotBlank()) score += 30 else missing += "Kurum faaliyetleri"
                    if (draft.applicantProfileAndExperience.isNotBlank()) score += 30 else missing += "Kilit personel & deneyim"
                }
                FormSectionKey.BACKGROUND_NEEDS -> {
                    if (draft.needsAnalysis.isNotBlank()) score += 40 else missing += "İhtiyaç analizi"
                    if (draft.evidenceBaseline.isNotBlank()) score += 30 else missing += "Kanıt/anket verisi"
                    if (draft.selectedTopics.isNotEmpty() || draft.priorityAlignment.isNotBlank()) score += 30 else missing += "Öncelik ve konular"
                }
                FormSectionKey.OBJECTIVES_PLAN -> {
                    if (draft.objectives.isNotBlank() || draft.objectiveItems.isNotEmpty()) score += 50 else missing += "Proje hedefleri"
                    if (draft.smartIndicators.isNotBlank()) score += 50 else missing += "SMART göstergeler"
                }
                FormSectionKey.PARTNERS_HOSTS -> {
                    val spec = ErasmusRules.getActionRuleSpec(draft.actionCode, draft.callYear)
                    if (draft.partners.size >= spec.partnershipRule.minOrganisations) score += 60 else missing += "Asgari ortak sayısı"
                    if (draft.cooperationGovernance.isNotBlank()) score += 40 else missing += "Ortaklık yönetişimi"
                }
                FormSectionKey.ACTIVITIES_WORK_PACKAGES -> {
                    if (draft.actionCode.isKa1) {
                        if (draft.mobilityFlows.isNotEmpty() || draft.ka122UnitParams.learnerParticipants + draft.ka122UnitParams.staffParticipants > 0) score += 60 else missing += "Hareketlilik akışları"
                    } else {
                        if (draft.workPackages.isNotEmpty() && draft.workPackages.sumOf { it.allocatedSharePercent } == 100) score += 60 else missing += "WP %100 bütçe dağılımı"
                    }
                    if (draft.activitiesAndMethodology.isNotBlank()) score += 40 else missing += "Uygulama metodolojisi"
                }
                FormSectionKey.QUALITY_IMPACT_RISK -> {
                    if (draft.disseminationPlan.isNotBlank() || draft.followUp.shareWithOtherOrgsAndPublic.isNotBlank()) score += 35 else missing += "Yaygınlaştırma planı"
                    if (draft.sustainabilityPlan.isNotBlank() || draft.followUp.integrationIntoRegularWork.isNotBlank()) score += 35 else missing += "Sürdürülebilirlik"
                    if (draft.riskMitigation.isNotBlank() && draft.safeguardingAndDataProtection.isNotBlank()) score += 30 else missing += "Risk & KVKK/GDPR"
                }
                FormSectionKey.BUDGET_INCLUSION -> {
                    if (draft.actionCode.isKa2) {
                        score += 50
                    } else {
                        val b = ConsistencyEngine.calculateKa1OfficialBudgetBreakdown(draft)
                        if (b.grandTotalEur > 0) score += 50 else missing += "KA1 hareketlilik bütçesi"
                    }
                    if (draft.budgetJustification.isNotBlank()) score += 50 else missing += "Bütçe gerekçesi"
                }
                FormSectionKey.PROJECT_SUMMARY -> {
                    if (draft.summary.isNotBlank() || draft.summaryParts.backgroundTr.isNotBlank()) score += 50 else missing += "Türkçe özet"
                    if (draft.summaryEn.isNotBlank() || draft.summaryParts.backgroundEn.isNotBlank()) score += 50 else missing += "İngilizce özet"
                }
                FormSectionKey.ANNEXES_SUBMISSION -> {
                    val cond = draft.applicationConditions
                    val trueCondCount = listOf(
                        cond.euValuesAdherence, cond.euValuesEvaluationAgreed, cond.noEuSanctions,
                        cond.noRussianOwnership, cond.originalContentAuthored, cond.noExternalPaidDrafting,
                        cond.dataProtectionAcknowledged
                    ).count { it }
                    score = (trueCondCount * 100 / 7).coerceIn(0, 100)
                    if (trueCondCount < 7) missing += "${7 - trueCondCount} yasal beyan onayı"
                }
            }
            val pct = score.coerceIn(0, 100)
            val status = when {
                pct >= 80 && missing.isEmpty() -> StepCompletenessStatus.COMPLETE
                pct > 0 -> StepCompletenessStatus.PARTIAL
                else -> StepCompletenessStatus.EMPTY
            }
            StepCompletenessResult(step.key, step.stepNumber, step.titleTr, status, pct, missing)
        }
        val overall = if (results.isEmpty()) 0 else results.sumOf { it.pct } / results.size
        val placeholders = ConsistencyEngine.extractVerificationPlaceholders(draft)
        return FormCompletenessSummary(overall, results, placeholders)
    }

    fun getStepExampleContent(targetKey: ExampleTargetKey, actionCode: ActionCode): StepExampleContent {
        val isKa1 = actionCode.isKa1
        return when (targetKey) {
            ExampleTargetKey.STUDIO_PROJECT_TYPE -> StepExampleContent(
                targetKey, "Proje Türü Seçimi (KA1 vs KA2)",
                "Kurum kapasitesi ve hedeflenen Avrupa çıktısına göre doğru eylem kodunun belirlenmesi beklenir.",
                "İlk kez başvuran küçük okul ekibi için 12 aylık KA122-SCH veya 60.000 EUR'luk KA210-SCH seçimi gerçekçi ve puan getiricidir.",
                "3 ülkeli tecrübe veya ortaklık anlaşması yokken doğrudan 250.000 EUR KA220-SCH seçmek.",
                "2026 Program Rehberi uygunluk kuralları"
            )
            ExampleTargetKey.STUDIO_AGE -> StepExampleContent(
                targetKey, "Hedef Yaş Grubu Uyumu",
                "Seçilen yaş grubu, seçilen eylem türünün sektörü (SCH, ADU, VET, YOU) ile birebir örtüşmelidir.",
                "KA220-SCH için 15–18 yaş lise öğrencileri ve Fen/Bilişim öğretmenleri hedef grubu.",
                "Okul eğitimi (SCH) çağrısında yalnızca üniversite öğrencilerini hedeflemek.",
                "Sektörel uygunluk kuralı"
            )
            ExampleTargetKey.STUDIO_PARTICIPANTS -> StepExampleContent(
                targetKey, "Proje Ekibi ve Katılımcılar",
                "Yönetim, içerik üretimi ve finansal izleme görevlerinin farklı personele dağılması beklenir.",
                "Koordinatör, iki zümre öğretmeni ve rehber öğretmenin rol dağılımının netleştirilmesi.",
                "Tüm projenin tek bir kişinin üzerine bırakılması (kurumsal kapasite riski).",
                "Değerlendirme ölçütü: Proje Yönetimi"
            )
            ExampleTargetKey.STUDIO_CUSTOM_TOPIC -> StepExampleContent(
                targetKey, "Özel Proje Fikri Girişi",
                "Kurumun kendi yerel verisine dayanan özgün bir problem tanımı değerlendiricide pozitif etki yaratır.",
                "\"Okulumuzdaki atık ayrıştırma oranını %20 artırmak için sensörlü geri dönüşüm kitleri ve 4 ülkeli veri karşılaştırması.\"",
                "\"İklim değişikliği önemlidir\" gibi genel ve yerel kanıtsız cümleler.",
                "İhtiyaç Analizi kalite rehberi"
            )
            ExampleTargetKey.AI_INTAKE -> StepExampleContent(
                targetKey, "Yapay Zekâ Taslak Üretimi (Ön Bilgi)",
                "Yapay zekâ aracı yalnız kurumunuzun verdiği gerçek bağlam, hedef kitle ve veriyle tutarlı taslak üretmelidir.",
                "Kurumun kendi öğrenci sayısı, sorunu ve hedeflenen ülke sayısı belirtilerek taslak oluşturulması.",
                "Bağlam vermeden boş metin üretip doğrulamadan kopyalamak.",
                "EU Başvuru Koşulları: Özgün İçerik Beyanı"
            )
            ExampleTargetKey.CALL_CONTEXT -> StepExampleContent(
                targetKey, "1. Adım: Çağrı Bağlamı & Temel Bilgiler",
                "Başlık (en fazla 255 karakter), akronim, başlangıç tarihi (1 Haziran – 31 Aralık arası) ve süre uyumlu olmalıdır.",
                "\"GreenLab Europe: Sıfır Atık Okul Laboratuvarları\" · Akronim: GREENLAB · Süre: ${if (isKa1) "12 Ay" else "24 Ay"} · Başlangıç: 2026-09-01.",
                "İngilizce kısaltma veya akronim yerine çok uzun açıklama yazmak; süre sınırını aşmak.",
                "EU Webform Context Bölümü"
            )
            ExampleTargetKey.APPLICANT_ORG -> StepExampleContent(
                targetKey, "2. Adım: Koordinatör Kurum & Kapasite",
                "OID numarası (E+8 hane), kurum türü, öğrenici/personel sayıları ve kilit personel yetkinlikleri eksiksiz olmalıdır.",
                "OID: E10248910 · 780 öğrenci, 62 öğretmen · Daha önce eTwinning yürütmüş deneyimli zümre ekibi.",
                "Personel isimlerini rastgele yazmak veya kurum verilerini boş bırakmak.",
                "Participating Organisations"
            )
            ExampleTargetKey.BACKGROUND_NEEDS -> StepExampleContent(
                targetKey, "3. Adım: Arka Plan ve İhtiyaç Analizi",
                "Kuruma özgü somut anket/gözlem verisi, daha az imkâna sahip katılımcı engelleri ve AB öncelikleriyle bağ beklenir.",
                "620 öğrenci anketinde %78 uygulamalı ölçüm istasyonu eksikliği saptandı; kırsal taşımalı öğrencilere cihaz erişimi sağlanacak.",
                "Gerçek kurum verisi olmadan yalnızca genel literatür cümleleri yazmak.",
                "Relevance Ölçütü (20–30 Puan)"
            )
            ExampleTargetKey.OBJECTIVES_PLAN -> StepExampleContent(
                targetKey, "4. Adım: Proje Hedefleri & SMART Göstergeler",
                "Her hedef ölçülebilir başarı göstergesi (Sayı, Yüzde, Teslimat, Tarih) ile desteklenmelidir.",
                "Hedef 1: 4 okulda sensör istasyonu kurmak · Başarı ölçütü: 18. ayda 120 öğrencinin aktif veri girişi.",
                "Ölçülemeyen soyut hedefler (\"Farkındalık artırılacaktır\").",
                "Objectives & Impact Plan"
            )
            ExampleTargetKey.PARTNERS_HOSTS -> StepExampleContent(
                targetKey, "5. Adım: Ortaklık & Ev Sahibi Kurumlar",
                "${if (isKa1) "Ev sahibi okul/kurs sağlayıcının program ülkesinde yer alması" else "Farklı Program Ülkelerinden asgari kurum sayısı"} ve görev dağılımı açık olmalıdır.",
                "TR (Koordinatör - WP1), IT (Teknik Kılavuz - WP2), ES (Pilot Test - WP3), PL (Yaygınlaştırma - WP4).",
                "Ortakların neden seçildiğini ve tamamlayıcı rolünü açıklamamak.",
                "Partnership & Cooperation"
            )
            ExampleTargetKey.ACTIVITIES_WORK_PACKAGES -> StepExampleContent(
                targetKey, "6. Adım: Faaliyetler & İş Paketleri",
                "${if (isKa1) "Hareketlilik türleri, mesafe bandı ve gün sayıları" else "İş paketi süreleri ve %100 bütçe payları"} tutarlı olmalıdır.",
                "${if (isKa1) "Job Shadowing (5 gün, eşzamanlı maks 2 katılımcı), Grup Hareketliliği (18 öğrenci, yeşil seyahat)" else "WP1 (%15), WP2 (%35), WP3 (%30), WP4 (%20) = %100"}",
                "KA220'de WP1 proje yönetimi oranını %20 üzerine çıkarmak veya WP bütçe toplamını %100 yapmamak.",
                "Activities / Work Packages"
            )
            ExampleTargetKey.QUALITY_IMPACT_RISK -> StepExampleContent(
                targetKey, "7. Adım: Kalite, Etki, Yaygınlaştırma & Risk",
                "ESEP/eTwinning paylaşımı, açık lisans (CC BY-SA), KVKK/GDPR veri koruma ve 18 yaş altı güvenlik planı zorunludur.",
                "Çıktılar CC BY-SA ile ESEP'te yayınlanır; her okulda 2 yedek öğretmen ve KVKK anonimleştirme uygulanır.",
                "Yaygınlaştırmayı sadece sosyal medyada paylaşım yapmakla sınırlamak.",
                "Quality Standards / Follow-up / Impact"
            )
            ExampleTargetKey.BUDGET_INCLUSION -> StepExampleContent(
                targetKey, "8. Adım: Bütçe & Kapsayıcılık Desteği",
                "${if (isKa1) "2026 birim maliyet mesafe bantları ve yeşil seyahat oranları" else "Götürü hibe dilimi ile iş paketi çıktıları"} arasında orantı bulunmalıdır.",
                "${if (isKa1) "500–1999 km yeşil seyahat 417 EUR + 350 EUR kurumsal destek" else "120.000 EUR paketinin WP çıktılarıyla uyumlu bütçe gerekçesi."}",
                "Hazırlık ziyaretinde 3 kişi sınırını aşmak veya KA2'de fatura bazlı hesap yapmaya çalışmak.",
                "Budget Breakdown"
            )
            ExampleTargetKey.PROJECT_SUMMARY -> StepExampleContent(
                targetKey, "9. Adım: Proje Özeti (TR & EN)",
                "Değerlendirici ve Project Results Platform için arka plan, hedefler ve beklenen sonuçlar 2 dilde net olmalıdır.",
                "Arka plan, hedefler ve sonuçlar üçlü yapısında tutarlı TR ve EN özet metinleri.",
                "Türkçe metin ile İngilizce özetin birbiriyle çelişen sayılar içermesi.",
                "Project Summary"
            )
            ExampleTargetKey.ANNEXES_SUBMISSION -> StepExampleContent(
                targetKey, "10. Adım: Başvuru Koşulları & Ekler",
                "AB değerleri, yaptırım beyanı, özgün içerik beyanı ve partner yetki belgeleri (Mandates) eksiksiz onaylanmalıdır.",
                "7 yasal beyan onaylı, Declaration on Honour ve imzalı Mandate belgeleri hazır.",
                "[DOĞRULAMA GEREKLİ] yer tutucuları temizlenmeden gönderime geçmek.",
                "Annexes & Pre-Submission Checklist"
            )
        }
    }
}
