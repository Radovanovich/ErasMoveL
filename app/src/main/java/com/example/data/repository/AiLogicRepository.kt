package com.example.data.repository

import android.util.Log
import com.example.domain.model.*
import com.example.domain.rules.ErasmusRules
import com.example.domain.rules.ExpertPanelEngine
import com.example.domain.rules.FormWorkflow
import com.google.firebase.Firebase
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.GenerativeBackend
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.withTimeout
import org.json.JSONArray
import org.json.JSONObject

class AiLogicRepository {

    private fun createPrimaryModel(schema: Schema) = Firebase.ai(
        backend = GenerativeBackend.googleAI()
    ).generativeModel(
        modelName = "gemini-4-hydrogen",
        generationConfig = generationConfig {
            responseMimeType = "application/json"
            responseSchema = schema
            thinkingConfig = thinkingConfig {
                thinkingLevel = ThinkingLevel.LOW
            }
        }
    )

    private fun createFallbackModel(schema: Schema) = Firebase.ai(
        backend = GenerativeBackend.googleAI()
    ).generativeModel(
        modelName = "gemini-3.5-flash-lite",
        generationConfig = generationConfig {
            responseMimeType = "application/json"
            responseSchema = schema
            thinkingConfig = thinkingConfig {
                thinkingLevel = ThinkingLevel.MINIMAL
            }
        }
    )

    private suspend fun callWithFallback(
        prompt: String,
        schema: Schema,
        onStreamProgress: ((String) -> Unit)? = null
    ): String? {
        // Attempt 1: gemini-4-hydrogen
        val primaryText = runCatching {
            withTimeout(25_000L) {
                val model = createPrimaryModel(schema)
                val sb = StringBuilder()
                model.generateContentStream(prompt).collect { chunk ->
                    chunk.text?.let {
                        sb.append(it)
                        onStreamProgress?.invoke(sb.toString())
                    }
                }
                sb.toString().trim()
            }
        }.onFailure {
            Log.w("AiLogicRepository", "Primary gemini-4-hydrogen failed, trying fallback", it)
        }.getOrNull()

        if (!primaryText.isNullOrBlank()) return primaryText

        // Attempt 2: gemini-3.5-flash-lite
        return runCatching {
            withTimeout(35_000L) {
                val model = createFallbackModel(schema)
                val sb = StringBuilder()
                model.generateContentStream(prompt).collect { chunk ->
                    chunk.text?.let {
                        sb.append(it)
                        onStreamProgress?.invoke(sb.toString())
                    }
                }
                sb.toString().trim()
            }
        }.onFailure {
            Log.w("AiLogicRepository", "Fallback gemini-3.5-flash-lite failed, using verified deterministic engine", it)
        }.getOrNull()
    }

    suspend fun generate10StepProposal(
        draft: ProjectPreparationDraft,
        userIdea: String,
        targetAction: ActionCode,
        bypassClarification: Boolean = false
    ): AiProposalPlan {
        if (!bypassClarification) {
            val missing = ExpertPanelEngine.detectMissingContext(userIdea)
            if (missing.isNotEmpty() && userIdea.isNotBlank()) {
                return AiProposalPlan(
                    mode = "Bağlam Netleştirme Sorusu",
                    targetActionCode = targetAction,
                    generatedAtLabel = "Az önce",
                    clarificationNeeded = true,
                    clarificationQuestionTr = "Daha yüksek puanlı ve kurumunuza özgü bir taslak üretebilmemiz için şu bilgileri netleştirir misiniz?",
                    clarificationTipsTr = missing,
                    sections = emptyList()
                )
            }
        }

        val steps = FormWorkflow.getFormStepsForAction(targetAction)
        val spec = ErasmusRules.getActionRuleSpec(targetAction, draft.callYear)
        val schema = Schema.obj(
            mapOf(
                "projectTitleTr" to Schema.string("Proje başlığı (Türkçe)"),
                "projectTitleEn" to Schema.string("Project title (English)"),
                "summaryTr" to Schema.string("Proje özeti (Türkçe)"),
                "summaryEn" to Schema.string("Project summary (English)"),
                "needsAnalysis" to Schema.string("Kanıta dayalı ihtiyaç analizi"),
                "objectives" to Schema.string("Ölçülebilir proje hedefleri"),
                "smartIndicators" to Schema.string("SMART başarı göstergeleri"),
                "activitiesAndMethodology" to Schema.string("Faaliyetler ve metodoloji"),
                "disseminationPlan" to Schema.string("Yaygınlaştırma planı"),
                "sustainabilityPlan" to Schema.string("Sürdürülebilirlik planı"),
                "sectionSummaries" to Schema.array(
                    Schema.obj(
                        mapOf(
                            "stepNumber" to Schema.integer(),
                            "summaryTr" to Schema.string(),
                            "checklist1" to Schema.string(),
                            "checklist2" to Schema.string()
                        )
                    )
                )
            )
        )

        val prompt = """
            Sen uzman bir Erasmus+ (${targetAction.code} - ${spec.titleTr}, ${draft.callYear.year} Çağrısı) proje danışmanısın.
            Kullanıcı Fikri: ${userIdea.ifBlank { draft.title }}
            Başvuran Kurum: ${draft.partners.firstOrNull()?.orgName ?: "Eğitim Kurumu"} (${draft.nationalAgencyCode})
            Hedef Kitle: ${draft.targetAgeGroup}
            Süre: ${draft.durationMonths} ay.
            10 resmi bölüm için tutarlı, ölçülebilir ve 2026 Program Rehberi kurallarına tam uyumlu Türkçe başvuru taslağı üret.
            Hibe garantisi verme ve sahte istatistik uydurma.
        """.trimIndent()

        val rawJson = callWithFallback(prompt, schema)
        if (!rawJson.isNullOrBlank()) {
            runCatching {
                val obj = JSONObject(rawJson)
                val secArr = obj.optJSONArray("sectionSummaries") ?: JSONArray()
                val summaryMap = mutableMapOf<Int, Triple<String, String, String>>()
                for (i in 0 until secArr.length()) {
                    val item = secArr.optJSONObject(i) ?: continue
                    summaryMap[item.optInt("stepNumber")] = Triple(
                        item.optString("summaryTr"),
                        item.optString("checklist1"),
                        item.optString("checklist2")
                    )
                }
                val titleTr = obj.optString("projectTitleTr", draft.title)
                val titleEn = obj.optString("projectTitleEn", draft.titleEn)
                val summaryTr = obj.optString("summaryTr", draft.summary)
                val summaryEn = obj.optString("summaryEn", draft.summaryEn)
                val needs = obj.optString("needsAnalysis", draft.needsAnalysis)
                val objs = obj.optString("objectives", draft.objectives)
                val smart = obj.optString("smartIndicators", draft.smartIndicators)
                val meth = obj.optString("activitiesAndMethodology", draft.activitiesAndMethodology)
                val dissem = obj.optString("disseminationPlan", draft.disseminationPlan)
                val sust = obj.optString("sustainabilityPlan", draft.sustainabilityPlan)

                val cards = steps.map { step ->
                    val s = summaryMap[step.stepNumber]
                    val patch = when (step.key) {
                        FormSectionKey.CALL_CONTEXT -> mapOf("title" to titleTr, "titleEn" to titleEn)
                        FormSectionKey.BACKGROUND_NEEDS -> mapOf("needsAnalysis" to needs)
                        FormSectionKey.OBJECTIVES_PLAN -> mapOf("objectives" to objs, "smartIndicators" to smart)
                        FormSectionKey.ACTIVITIES_WORK_PACKAGES -> mapOf("activitiesAndMethodology" to meth)
                        FormSectionKey.QUALITY_IMPACT_RISK -> mapOf("disseminationPlan" to dissem, "sustainabilityPlan" to sust)
                        FormSectionKey.PROJECT_SUMMARY -> mapOf("summary" to summaryTr, "summaryEn" to summaryEn)
                        else -> emptyMap()
                    }
                    AiSectionCard(
                        sectionKey = step.key,
                        stepNumber = step.stepNumber,
                        titleTr = step.titleTr,
                        proposedSummaryTr = s?.first?.takeIf { it.isNotBlank() } ?: summaryTr.take(220),
                        checklistPointsTr = listOfNotNull(
                            s?.second?.takeIf { it.isNotBlank() },
                            s?.third?.takeIf { it.isNotBlank() }
                        ).ifEmpty { listOf(step.subtitleTr, "Gemini AI Logic ile üretildi") },
                        status = AiStepStatus.GENERATED,
                        draftPatch = patch
                    )
                }
                return AiProposalPlan(
                    mode = "Firebase AI Logic (Gemini)",
                    targetActionCode = targetAction,
                    generatedAtLabel = "Az önce",
                    clarificationNeeded = false,
                    sections = cards
                )
            }
        }
        return ExpertPanelEngine.buildDeterministicProposal(draft, userIdea, targetAction)
    }

    suspend fun regenerateSingleSection(
        draft: ProjectPreparationDraft,
        sectionKey: FormSectionKey,
        instruction: String
    ): AiSectionCard {
        val steps = FormWorkflow.getFormStepsForAction(draft.actionCode)
        val stepDef = steps.firstOrNull { it.key == sectionKey } ?: steps.first()
        val schema = Schema.obj(
            mapOf(
                "summaryTr" to Schema.string("Bölüm öneri metni (Türkçe)"),
                "checklist1" to Schema.string("Kontrol maddesi 1"),
                "checklist2" to Schema.string("Kontrol maddesi 2")
            )
        )
        val prompt = """
            Erasmus+ ${draft.actionCode.code} (${draft.callYear.year}) projesi: "${draft.title}"
            Yalnızca "${stepDef.titleTr}" bölümünü mevcut hedefler ve ortaklarla tutarlı biçimde yenile.
            Kullanıcı talimatı: ${instruction.ifBlank { "Daha ölçülebilir, net ve yüksek değerlendirme puanına uygun yaz." }}
        """.trimIndent()

        val raw = callWithFallback(prompt, schema)
        if (!raw.isNullOrBlank()) {
            runCatching {
                val o = JSONObject(raw)
                val text = o.optString("summaryTr")
                if (text.isNotBlank()) {
                    val patch = when (sectionKey) {
                        FormSectionKey.BACKGROUND_NEEDS -> mapOf("needsAnalysis" to text)
                        FormSectionKey.OBJECTIVES_PLAN -> mapOf("objectives" to text)
                        FormSectionKey.ACTIVITIES_WORK_PACKAGES -> mapOf("activitiesAndMethodology" to text)
                        FormSectionKey.QUALITY_IMPACT_RISK -> mapOf("disseminationPlan" to text)
                        FormSectionKey.PROJECT_SUMMARY -> mapOf("summary" to text)
                        FormSectionKey.BUDGET_INCLUSION -> mapOf("budgetJustification" to text)
                        else -> mapOf("cooperationGovernance" to text)
                    }
                    return AiSectionCard(
                        sectionKey = sectionKey,
                        stepNumber = stepDef.stepNumber,
                        titleTr = stepDef.titleTr,
                        proposedSummaryTr = text,
                        checklistPointsTr = listOf(
                            o.optString("checklist1", "Tutarlılık korundu"),
                            o.optString("checklist2", "2026 rehberiyle uyumlu")
                        ),
                        status = AiStepStatus.GENERATED,
                        draftPatch = patch
                    )
                }
            }
        }
        return ExpertPanelEngine.buildDeterministicProposal(draft, instruction.ifBlank { draft.title }, draft.actionCode)
            .sections.firstOrNull { it.sectionKey == sectionKey }
            ?: ExpertPanelEngine.buildDeterministicProposal(draft, draft.title, draft.actionCode).sections.first()
    }

    suspend fun reviewProjectStrategy(draft: ProjectPreparationDraft): ProjectReviewResult {
        val schema = Schema.obj(
            mapOf(
                "estimatedAcceptancePct" to Schema.integer(),
                "verdictLabelTr" to Schema.string(),
                "summaryTr" to Schema.string(),
                "pros" to Schema.array(Schema.string()),
                "cons" to Schema.array(Schema.string()),
                "priorityFixes" to Schema.array(Schema.string())
            )
        )
        val prompt = """
            Sen deneyimli bir Erasmus+ Ulusal Ajans bağımsız dış uzman değerlendiricisisin.
            Eylem: ${draft.actionCode.code} (${draft.callYear.year}), Süre: ${draft.durationMonths} ay.
            Başlık: ${draft.title}
            Özet: ${draft.summary}
            İhtiyaç Analizi: ${draft.needsAnalysis}
            Hedefler: ${draft.objectives}
            Metodoloji: ${draft.activitiesAndMethodology}
            Ortak sayısı: ${draft.partners.size}.
            Hibe garantisi vermeden kabul/red strateji puanını (0-95), güçlü yönleri, zayıf yönleri ve öncelikli düzeltmeleri değerlendir.
        """.trimIndent()

        val raw = callWithFallback(prompt, schema)
        val fallback = ExpertPanelEngine.buildDeterministicReview(draft)
        if (!raw.isNullOrBlank()) {
            runCatching {
                val o = JSONObject(raw)
                val pct = o.optInt("estimatedAcceptancePct", fallback.estimatedAcceptancePct).coerceIn(10, 95)
                val pros = jsonArrayToList(o.optJSONArray("pros")).ifEmpty { fallback.pros }
                val cons = jsonArrayToList(o.optJSONArray("cons")).ifEmpty { fallback.cons }
                val fixes = jsonArrayToList(o.optJSONArray("priorityFixes")).ifEmpty { fallback.priorityFixes }
                return fallback.copy(
                    mode = "gemini_live",
                    estimatedAcceptancePct = pct,
                    verdictLabelTr = o.optString("verdictLabelTr", fallback.verdictLabelTr),
                    summaryTr = o.optString("summaryTr", fallback.summaryTr),
                    pros = pros,
                    cons = cons,
                    priorityFixes = fixes
                )
            }
        }
        return fallback
    }

    suspend fun evaluateWith10Experts(draft: ProjectPreparationDraft): ExpertCouncilEvaluationResult {
        val fallback = ExpertPanelEngine.evaluateWith10ExpertsFallback(draft)
        val schema = Schema.obj(
            mapOf(
                "overallCouncilScore" to Schema.integer(),
                "councilVerdictTr" to Schema.string(),
                "executiveSummaryTr" to Schema.string(),
                "autoEnhancedNeedsAnalysis" to Schema.string(),
                "autoEnhancedObjectives" to Schema.string()
            )
        )
        val prompt = """
            Erasmus+ 10 Uzman Konseyi olarak ${draft.actionCode.code} (${draft.callYear.year}) taslağını denetle:
            Başlık: ${draft.title}
            İhtiyaç: ${draft.needsAnalysis}
            Hedefler: ${draft.objectives}
            Sürdürülebilirlik: ${draft.sustainabilityPlan}
            Konsey genel puanı, kısa yönetici özeti ve gerekirse güçlendirilmiş ihtiyaç/hedef önerisi döndür.
        """.trimIndent()

        val raw = callWithFallback(prompt, schema)
        if (!raw.isNullOrBlank()) {
            runCatching {
                val o = JSONObject(raw)
                val score = o.optInt("overallCouncilScore", fallback.overallCouncilScore).coerceIn(25, 96)
                return fallback.copy(
                    overallCouncilScore = score,
                    councilVerdictTr = o.optString("councilVerdictTr", fallback.councilVerdictTr),
                    executiveSummaryTr = o.optString("executiveSummaryTr", fallback.executiveSummaryTr),
                    autoEnhancedNeedsAnalysis = o.optString("autoEnhancedNeedsAnalysis").takeIf { it.length > 30 }
                        ?: fallback.autoEnhancedNeedsAnalysis,
                    autoEnhancedObjectives = o.optString("autoEnhancedObjectives").takeIf { it.length > 30 }
                        ?: fallback.autoEnhancedObjectives
                )
            }
        }
        return fallback
    }

    private fun jsonArrayToList(arr: JSONArray?): List<String> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                arr.optString(i).takeIf { it.isNotBlank() }?.let { add(it) }
            }
        }
    }
}
