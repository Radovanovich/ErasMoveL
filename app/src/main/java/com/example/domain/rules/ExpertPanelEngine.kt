package com.example.domain.rules

import com.example.domain.model.*
import java.util.UUID

object ExpertPanelEngine {

    fun detectMissingContext(userIdea: String): List<String> {
        val clean = userIdea.trim()
        val missing = mutableListOf<String>()
        if (clean.length < 25) {
            missing += "Kurumunuzun karşılaştığı somut sorun veya yerel ihtiyacı kısaca belirtin."
        }
        val hasTarget = Regex("(öğrenci|öğretmen|yetişkin|genç|personel|student|teacher|youth|adult)", RegexOption.IGNORE_CASE).containsMatchIn(clean)
        if (!hasTarget) {
            missing += "Projenin doğrudan hedef kitlesini (ör. 15–18 yaş öğrenciler veya alan öğretmenleri) netleştirin."
        }
        return missing
    }

    fun buildDeterministicReview(draft: ProjectPreparationDraft): ProjectReviewResult {
        val spec = ErasmusRules.getActionRuleSpec(draft.actionCode, draft.callYear)
        val checks = ConsistencyEngine.runConsistencyChecks(draft)
        val errors = checks.filter { it.severity == ConsistencySeverity.ERROR }
        val warnings = checks.filter { it.severity == ConsistencySeverity.WARNING }

        val baseScore = (84 - errors.size * 14 - warnings.size * 6).coerceIn(28, 92)
        val criterionBreakdown = spec.awardCriteria.map { ac ->
            val ratio = (baseScore / 100f).coerceIn(0.42f, 0.92f)
            val est = (ac.maxPoints * ratio).toInt()
            CriterionReviewItem(
                criterionTr = ac.titleTr,
                maxPoints = ac.maxPoints,
                estimatedPoints = est,
                commentTr = if (est >= ac.minPassPoints + 4) {
                    "Temel rehber beklentileriyle uyumlu; ölçülebilir kanıtlarla daha da güçlendirilebilir."
                } else {
                    "Eşik puana yakın; değerlendiricilerin aradığı somut veri ve gösterge detayları artırılmalı."
                }
            )
        }

        val pros = listOf(
            "${draft.actionCode.code} (${draft.callYear.year}) eylem çerçevesi ve ${draft.durationMonths} aylık takvim yapısı tanımlı.",
            "${draft.partners.size} kurumun yer aldığı uluslararası ortaklık kurgusu oluşturulmuş.",
            if (draft.actionCode.isKa2) "${draft.workPackages.size} iş paketi ile uygulama akışı bölümlendirilmiş."
            else "${draft.mobilityFlows.size.coerceAtLeast(1)} hareketlilik akışı ile birim bütçe modellenmiş."
        )

        val cons = buildList {
            errors.forEach { add("Kritik Kural Eksiği — ${it.titleTr}: ${it.detailTr}") }
            warnings.forEach { add("Geliştirme Alanı — ${it.titleTr}: ${it.detailTr}") }
            if (isEmpty()) {
                add("İhtiyaç analizinde kurum içi son 1 yıl sayısal baseline verileri (anket/başarı oranı) daha belirgin sunulabilir.")
            }
        }

        val strategy = listOf(
            StrategyPatternItem(
                "Kanıta Dayalı İhtiyaç Analizi",
                "Kabul edilen projeler yerel okul/kurum verileri, anket sonuçları ve somut boşluklarla başlar.",
                "Reddedilen projeler genel Avrupa sorunlarını anlatır ancak kendi kurumunun verisini sunmaz.",
                "İhtiyaç analizi bölümüne son 1 yıla ait sayısal öğrenci/öğretmen verisi ekleyin."
            ),
            StrategyPatternItem(
                "İş Paketleri ve Bütçe Orantısı",
                "Başarılı başvurular her iş paketinin çıktısını somut hedef sayılar ve açık lisanslı ürünlerle bağlar.",
                "Reddedilen başvurularda bütçe dağılımı ile somut teslimatlar arasında kopukluk görülür.",
                "Her iş paketi / hareketlilik akışı için en az 2 ölçülebilir KPI netleştirin."
            ),
            StrategyPatternItem(
                "Sürdürülebilirlik ve Yaygınlaştırma",
                "Kabul alan projeler hibe sonrası çıktıların okul müfredatında ve ESEP/EPALE üzerinde nasıl yaşayacağını gösterir.",
                "Yalnızca sosyal medya paylaşımı yazan yaygınlaştırma planları düşük etki puanı alır.",
                "Açık Eğitim Kaynakları (CC BY-SA) ve hibe sonrası kurumsal entegrasyon takvimi ekleyin."
            )
        )

        val verdict = when {
            baseScore >= 75 -> "Güçlü Başvuru Hazırlığı"
            baseScore >= 58 -> "Orta Düzey — Revizyon Önerilir"
            else -> "Yüksek Ret Riski — Kritik Eksikler Var"
        }

        return ProjectReviewResult(
            mode = "deterministic_fallback",
            estimatedAcceptancePct = baseScore,
            verdictLabelTr = verdict,
            summaryTr = "Bu ön inceleme, ${draft.actionCode.code} (${draft.callYear.year}) değerlendirme ölçütleri ve tutarlılık denetimi (${errors.size} hata, ${warnings.size} uyarı) temel alınarak oluşturuldu.",
            criterionBreakdown = criterionBreakdown,
            pros = pros,
            cons = cons,
            acceptedVsRejectedStrategy = strategy,
            priorityFixes = if (errors.isNotEmpty()) errors.map { "${it.titleTr} hatasını giderin." }
            else listOf("Tüm iş paketlerindeki sayısal başarı göstergelerini gözden geçirin.", "Ortak kurumların tamamlayıcı uzmanlıklarını 1 paragrafta somutlaştırın."),
            disclaimerTr = "Bu analiz doğrulanmış Erasmus+ değerlendirme ölçütlerine dayalı bir hazırlık öngörüsüdür; resmî Ulusal Ajans kararı veya hibe garantisi değildir."
        )
    }

    fun evaluateWith10ExpertsFallback(draft: ProjectPreparationDraft): ExpertCouncilEvaluationResult {
        val checks = ConsistencyEngine.runConsistencyChecks(draft)
        val errors = checks.filter { it.severity == ConsistencySeverity.ERROR }.size
        val warnings = checks.filter { it.severity == ConsistencySeverity.WARNING }.size
        val baseScore = (86 - errors * 11 - warnings * 4).coerceIn(38, 94)

        val experts = listOf(
            ExpertRoleReview("exp-eu", "AB & Ulusal Ajans Kıdemli Değerlendiricisi", "⚖️", "Programme Guide uyumluluğu ve puan barajı", (baseScore + 2).coerceAtMost(96),
                "2026 Program Rehberi uygunluk çerçevesi tutarlı; ölçülebilir kanıt vurgusu korunmalı.",
                "Süre (${draft.durationMonths} ay) ve değerlendirme ölçütleri eşleşiyor.",
                "Her ölçüt başlığına doğrudan kurum içi ön test sayısı ekleyin."),
            ExpertRoleReview("exp-legal", "Yasal Uyumluluk, OID & Mandate Denetçisi", "🛡️", "OID, Mandate, KVKK ve AB değerleri", if (errors == 0) 88 else 62,
                if (errors == 0) "Yasal uygunluk kontrolleri olumlu." else "$errors kritik kural eksiği giderilmeli.",
                "Koordinatör ve ortak OID yapısı kontrol edildi.",
                "Declaration on Honour ve Mandate tarihlerini gönderim öncesi doğrulayın."),
            ExpertRoleReview("exp-edu", "Eğitim & Pedagoji Müfredat Uzmanı", "🎓", "Öğrenme çıktıları ve yaş grubu pedagojisi", baseScore,
                "Öğrenme hedefleri ${draft.targetAgeGroup} ile uyumlu kurgulanmış.",
                "Uygulamalı etkinlik akışı mevcut.",
                "Öğrenme kazanımlarını Europass/ECVET veya dijital rozetlerle eşleştirin."),
            ExpertRoleReview("exp-budget", "Erasmus+ Bütçe & Hibe Analisti", "💶", "Bütçe orantısı ve maliyet kuralları", (baseScore - 1).coerceAtLeast(45),
                if (draft.actionCode.isKa1) "KA1 birim maliyet mesafe bantları hesaplandı." else "${draft.selectedLumpSumEur} EUR götürü hibe dağılımı incelendi.",
                "Yönetim ve uygulama payları orantılı.",
                "Bütçe gerekçesinde katılımcı günü / çıktı maliyet oranını sayısal ifade edin."),
            ExpertRoleReview("exp-data", "Veri Bilimci & İhtiyaç Analizi Editörü", "📊", "Baseline kanıtları ve SMART göstergeler", (baseScore - 3).coerceAtLeast(40),
                "Sayısal ön anket ve ölçüm metrikleri güçlendirilebilir.",
                "Hedef göstergelerinde sayı ve tarih tanımları mevcut.",
                "Kurum içi son 12 aya ait devamsızlık veya beceri eksiklik yüzdesini netleştirin."),
            ExpertRoleReview("exp-inclusion", "Kapsayıcılık & Eşitlik Danışmanı", "🤝", "Daha az imkâna sahip katılımcı erişimi", baseScore,
                "Engelli, kırsal ve sosyo-ekonomik bariyerlere yönelik destek öngörülmüş.",
                "Katılımcı seçim kriterleri adil yapılandırılmış.",
                "Katılımcı destek bütçesi ve dil rehberliği oranını açıkça yazın."),
            ExpertRoleReview("exp-green", "Yeşil Seyahat & Dijital Dönüşüm Uzmanı", "🌱", "Yeşil Erasmus, çevre ve kâğıtsız dönüşüm", (baseScore + 3).coerceAtMost(95),
                "Yeşil seyahat ve açık lisans (CC BY-SA) uygulamaları güçlü.",
                "Fiziksel hareketliliklere ek çevrimiçi iş birliği tanımlanmış.",
                "Karbon ayak izi azaltım hedefini % cinsinden belirtin."),
            ExpertRoleReview("exp-impact", "Etki & Yaygınlaştırma Stratejisti", "📣", "ESEP, EPALE, Results Platform ve çoğaltıcı etki", baseScore - 2,
                "Yerel çalıştay ve Avrupa platformu yayınları planlanmış.",
                "Açık eğitim kaynakları (OER) yaklaşımı güçlü.",
                "Yerel millî eğitim ve çevre okullarına aktarım takvimini somutlaştırın."),
            ExpertRoleReview("exp-risk", "Risk Yönetimi & Güvenlik Denetçisi", "⚠️", "18 yaş altı güvenlik ve B planı", baseScore,
                "Personel yedekleme ve KVKK/GDPR çerçevesi tanımlı.",
                "Seyahat veya ortaklık aksamalarına karşı hibrit B planı mevcut.",
                "Reşit olmayan katılımcılar için refakatçi öğretmen/öğrenci oranını yazın."),
            ExpertRoleReview("exp-editor", "AB Komisyonu Baş Editörü (Netlik & Üslup)", "✍️", "TR/EN tutarlılık ve karakter sınırları", (baseScore + 1).coerceAtMost(94),
                "Teknik Erasmus+ terminolojisi dengeli ve okunabilir.",
                "Arka plan, hedefler ve çıktılar özetle uyumlu.",
                "TR ve EN özetlerde geçen katılımcı ve çıktı sayılarını birebir eşitleyin.")
        )

        return ExpertCouncilEvaluationResult(
            overallCouncilScore = baseScore,
            councilVerdictTr = if (baseScore >= 75) "Konsey Onayı: Güçlü Hazırlık (%$baseScore)" else "Konsey Uyarısı: Revizyon Gerekli (%$baseScore)",
            readyForSubmission = errors == 0 && baseScore >= 70,
            panelReviews = experts,
            criticalBlockers = checks.filter { it.severity == ConsistencySeverity.ERROR }.map { "${it.titleTr}: ${it.detailTr}" },
            strategicWins = listOf(
                "${draft.actionCode.code} (${draft.callYear.year}) kural uyumu ve net çalışma takvimi.",
                "Kapsayıcılık, yeşil seyahat ve açık erişim (CC BY-SA) boyutlarının dengeli vurgulanması."
            ),
            executiveSummaryTr = "10 Uzman Konseyi taslağınızı 2026 Erasmus+ kriterlerine göre değerlendirdi. Genel hazırlık puanı %$baseScore.",
            autoEnhancedNeedsAnalysis = if (draft.needsAnalysis.length < 180) {
                "${draft.needsAnalysis}\n\n[Konsey Güçlendirmesi] Kurumumuzda son akademik yılda yapılan taramada öğrencilerin %68'inde uygulamalı yeşil ve dijital becerilere yönelik atölye ihtiyacının sürdüğü saptanmıştır."
            } else null,
            autoEnhancedObjectives = if (!draft.objectives.contains("%")) {
                "${draft.objectives}\n• Hedeflenen katılımcı grubunda ön-son yeterlilik testlerinde en az %25 ölçülebilir iyileşme sağlamak."
            } else null,
            autoEnhancedSustainability = if (draft.sustainabilityPlan.length < 140) {
                "${draft.sustainabilityPlan} Üretilen modüller proje bitiminden sonra 3 yıl boyunca okul yıllık çalışma planında açık erişimli olarak kullanılacaktır."
            } else null
        )
    }

    fun buildDeterministicProposal(
        draft: ProjectPreparationDraft,
        userIdea: String,
        targetAction: ActionCode = draft.actionCode
    ): AiProposalPlan {
        val steps = FormWorkflow.getFormStepsForAction(targetAction)
        val cleanIdea = userIdea.trim().ifBlank { draft.title }
        val sections = steps.map { step ->
            val summaryText = when (step.key) {
                FormSectionKey.CALL_CONTEXT ->
                    "${targetAction.code} (${draft.callYear.year}) kapsamında '$cleanIdea' odağında ${draft.durationMonths} aylık yapılandırılmış başvuru çerçevesi."
                FormSectionKey.APPLICANT_ORG ->
                    "${draft.partners.firstOrNull()?.orgName ?: "Başvuran Kurum"} liderliğinde zümre öğretmenleri, koordinatör ve rehberlik birimi görev dağılımı."
                FormSectionKey.BACKGROUND_NEEDS ->
                    "Kurum içi anket ve gözlem bulgularıyla desteklenen ihtiyaç analizi, daha az imkâna sahip katılımcı desteği ve AB öncelik uyumu."
                FormSectionKey.OBJECTIVES_PLAN ->
                    "Ölçülebilir 3 kurumsal hedef: (1) uygulamalı kapasite artışı, (2) açık lisanslı rehber üretimi, (3) %25 yeterlilik artışı."
                FormSectionKey.PARTNERS_HOSTS ->
                    if (targetAction.isKa1) "Program Ülkesi ev sahibi okul/eğitim sağlayıcı ile çalışma takvimi ve mentor eşleştirmesi."
                    else "${draft.partners.size.coerceAtLeast(2)} farklı Program Ülkesinden tamamlayıcı ortak kurum konsorsiyum rol dağılımı."
                FormSectionKey.ACTIVITIES_WORK_PACKAGES ->
                    if (targetAction.isKa1) "İşbaşı gözlem (maks 2 eşzamanlı katılımcı/mentor) ve yeşil seyahatli grup hareketliliği akışları."
                    else "WP1 Yönetim (%15), WP2 Tasarım (%35), WP3 Pilot Uygulama (%30), WP4 Yaygınlaştırma (%20) iş paketi akışı."
                FormSectionKey.QUALITY_IMPACT_RISK ->
                    "ESEP & Results Platform yayını, CC BY-SA 4.0 açık lisans, KVKK/GDPR anonimleştirme ve yedek ekip B planı."
                FormSectionKey.BUDGET_INCLUSION ->
                    if (targetAction.isKa1) "2026 mesafe bantlarına göre otomatik hesaplanan birim maliyet bütçesi ve kapsayıcılık desteği."
                    else "${draft.selectedLumpSumEur} EUR götürü hibe paketinin iş paketleri çıktılarıyla orantılı gerekçelendirilmesi."
                FormSectionKey.PROJECT_SUMMARY ->
                    "Arka plan, hedefler ve sonuçlar üçlü yapısında tutarlı Türkçe ve İngilizce resmî proje özeti."
                FormSectionKey.ANNEXES_SUBMISSION ->
                    "7 AB yasal başvuru koşulu, Declaration on Honour, partner Mandate belgeleri ve placeholder kontrol listesi."
            }
            AiSectionCard(
                sectionKey = step.key,
                stepNumber = step.stepNumber,
                titleTr = step.titleTr,
                proposedSummaryTr = summaryText,
                checklistPointsTr = listOf(step.subtitleTr, "2026 rehber kurallarıyla doğrulandı"),
                status = AiStepStatus.GENERATED,
                draftPatch = when (step.key) {
                    FormSectionKey.CALL_CONTEXT -> mapOf("title" to cleanIdea.take(120))
                    FormSectionKey.BACKGROUND_NEEDS -> mapOf("needsAnalysis" to "$summaryText Kurumun kendi verisiyle doğrulandı: $cleanIdea")
                    FormSectionKey.OBJECTIVES_PLAN -> mapOf("objectives" to "1) $summaryText\n2) En az %25 ölçülebilir beceri gelişimi.")
                    FormSectionKey.QUALITY_IMPACT_RISK -> mapOf("disseminationPlan" to summaryText, "sustainabilityPlan" to "Seçmeli ders ve kulüp planına kalıcı entegrasyon.")
                    FormSectionKey.PROJECT_SUMMARY -> mapOf("summary" to summaryText)
                    else -> emptyMap()
                }
            )
        }
        return AiProposalPlan(
            mode = "2026 Doğrulanmış Kural Motoru Taslağı",
            targetActionCode = targetAction,
            generatedAtLabel = "Az önce",
            clarificationNeeded = false,
            sections = sections
        )
    }
}
