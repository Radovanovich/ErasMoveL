package com.example.domain.rules

import com.example.domain.model.InstitutionProfile
import com.example.domain.model.ProjectPreparationDraft
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate

object EuWebformExport {

    fun computeProjectEndDateIso(startDateIso: String, durationMonths: Int): String {
        return runCatching {
            val start = LocalDate.parse(startDateIso)
            start.plusMonths(durationMonths.toLong()).minusDays(1).toString()
        }.getOrElse { startDateIso }
    }

    fun isoToEuDate(isoDate: String): String {
        val parts = isoDate.split("-")
        return if (parts.size == 3) "${parts[2]}/${parts[1]}/${parts[0]}" else isoDate
    }

    fun buildExportJson(draft: ProjectPreparationDraft): String {
        val spec = ErasmusRules.getActionRuleSpec(draft.actionCode, draft.callYear)
        val endDateIso = computeProjectEndDateIso(draft.startDate, draft.durationMonths)
        val budgetSummary = if (draft.actionCode.isKa1) {
            ConsistencyEngine.calculateKa1OfficialBudgetBreakdown(draft).grandTotalEur
        } else {
            draft.selectedLumpSumEur
        }

        val root = JSONObject().apply {
            put("schema", "erasmovel.euWebformSchemaV1")
            put("exportedAt", draft.updatedAt)
            put("actionCode", draft.actionCode.code)
            put("actionTitle", spec.titleTr)
            put("callYear", draft.callYear.year)
            put("callRound", draft.callRound.code)
            put("nationalAgencyCode", draft.nationalAgencyCode)
            put("applicationLanguage", draft.applicationLanguage)
            put("projectTitle", draft.title)
            put("projectTitleEn", draft.titleEn)
            put("acronym", draft.acronym)
            put("startDateEu", isoToEuDate(draft.startDate))
            put("endDateEu", isoToEuDate(endDateIso))
            put("durationMonths", draft.durationMonths)
            put("estimatedTotalGrantEur", budgetSummary)
            put("priorityTheme", draft.priorityTheme)
            put("targetAgeGroup", draft.targetAgeGroup)

            put("summary", JSONObject().apply {
                put("backgroundTr", draft.summaryParts.backgroundTr.ifBlank { draft.summary })
                put("objectivesTr", draft.summaryParts.objectivesTr.ifBlank { draft.objectives })
                put("resultsTr", draft.summaryParts.resultsTr)
                put("backgroundEn", draft.summaryParts.backgroundEn.ifBlank { draft.summaryEn })
                put("objectivesEn", draft.summaryParts.objectivesEn)
                put("resultsEn", draft.summaryParts.resultsEn)
            })

            put("narratives", JSONObject().apply {
                put("needsAnalysis", draft.needsAnalysis)
                put("evidenceBaseline", draft.evidenceBaseline)
                put("participantProfile", draft.participantProfile)
                put("barriersAndInclusion", draft.barriersAndInclusion)
                put("priorityAlignment", draft.priorityAlignment)
                put("europeanAddedValue", draft.europeanAddedValue)
                put("objectives", draft.objectives)
                put("smartIndicators", draft.smartIndicators)
                put("cooperationGovernance", draft.cooperationGovernance)
                put("activitiesAndMethodology", draft.activitiesAndMethodology)
                put("disseminationPlan", draft.disseminationPlan)
                put("evaluationRecognition", draft.evaluationRecognition)
                put("sustainabilityPlan", draft.sustainabilityPlan)
                put("riskMitigation", draft.riskMitigation)
                put("safeguardingAndDataProtection", draft.safeguardingAndDataProtection)
                put("greenAndDigitalPractices", draft.greenAndDigitalPractices)
                put("budgetJustification", draft.budgetJustification)
                put("applicantProfileAndExperience", draft.applicantProfileAndExperience)
            })

            put("partners", JSONArray().apply {
                draft.partners.forEach { p ->
                    put(JSONObject().apply {
                        put("orgName", p.orgName)
                        put("oid", p.oid)
                        put("countryIso2", p.countryIso2)
                        put("city", p.city)
                        put("role", p.role.id)
                        put("assignedResponsibility", p.assignedResponsibility)
                    })
                }
            })

            if (draft.actionCode.isKa2) {
                put("workPackages", JSONArray().apply {
                    draft.workPackages.forEach { wp ->
                        put(JSONObject().apply {
                            put("code", wp.code)
                            put("title", wp.title)
                            put("leadCountryIso2", wp.leadCountryIso2)
                            put("startMonth", wp.startMonth)
                            put("endMonth", wp.endMonth)
                            put("allocatedSharePercent", wp.allocatedSharePercent)
                            put("indicators", wp.indicators)
                        })
                    }
                })
            } else {
                val ka1 = ConsistencyEngine.calculateKa1OfficialBudgetBreakdown(draft)
                put("ka1BudgetBreakdownEur", JSONObject().apply {
                    put("organisationalSupportTotalEur", ka1.organisationalSupportTotalEur)
                    put("travelTotalEur", ka1.travelTotalEur)
                    put("individualSupportTotalEur", ka1.individualSupportTotalEur)
                    put("courseFeesTotalEur", ka1.courseFeesTotalEur)
                    put("preparatoryVisitsTotalEur", ka1.preparatoryVisitsTotalEur)
                    put("linguisticSupportTotalEur", ka1.linguisticSupportTotalEur)
                    put("inclusionSupportOrgTotalEur", ka1.inclusionSupportOrgTotalEur)
                    put("exceptionalCostsTotalEur", ka1.exceptionalCostsTotalEur)
                    put("grandTotalEur", ka1.grandTotalEur)
                })
            }
        }
        return root.toString(2)
    }

    fun buildExportMarkdown(draft: ProjectPreparationDraft): String {
        val endDate = computeProjectEndDateIso(draft.startDate, draft.durationMonths)
        val grantEur = if (draft.actionCode.isKa1) {
            ConsistencyEngine.calculateKa1OfficialBudgetBreakdown(draft).grandTotalEur
        } else {
            draft.selectedLumpSumEur
        }
        return buildString {
            appendLine("# ${draft.title}")
            appendLine("**Akronim:** ${draft.acronym} | **Eylem:** ${draft.actionCode.code} (${draft.callYear.year}) | **Ajans:** ${draft.nationalAgencyCode}")
            appendLine("**Tarih:** ${isoToEuDate(draft.startDate)} – ${isoToEuDate(endDate)} (${draft.durationMonths} Ay) | **Tahmini Hibe:** $grantEur EUR")
            appendLine()
            appendLine("## 1. Özet (TR)")
            appendLine(draft.summary)
            appendLine()
            appendLine("## 2. Project Summary (EN)")
            appendLine(draft.summaryEn)
            appendLine()
            appendLine("## 3. İhtiyaç Analizi & Kanıt")
            appendLine(draft.needsAnalysis)
            appendLine()
            appendLine("## 4. Hedefler & SMART Göstergeler")
            appendLine(draft.objectives)
            appendLine(draft.smartIndicators)
            appendLine()
            appendLine("## 5. Konsorsiyum Ortakları (${draft.partners.size})")
            draft.partners.forEach { p ->
                appendLine("- **${p.orgName}** (${p.countryIso2} · ${p.city} · OID: ${p.oid}) — ${p.assignedResponsibility}")
            }
            if (draft.actionCode.isKa2 && draft.workPackages.isNotEmpty()) {
                appendLine()
                appendLine("## 6. İş Paketleri")
                draft.workPackages.forEach { wp ->
                    appendLine("- **${wp.code}: ${wp.title}** (%${wp.allocatedSharePercent}, Ay ${wp.startMonth}-${wp.endMonth}) — ${wp.indicators}")
                }
            }
            appendLine()
            appendLine("## 7. Yaygınlaştırma, Sürdürülebilirlik & Risk")
            appendLine("**Yaygınlaştırma:** ${draft.disseminationPlan}")
            appendLine("**Sürdürülebilirlik:** ${draft.sustainabilityPlan}")
            appendLine("**Risk Önlemleri:** ${draft.riskMitigation}")
        }
    }

    fun buildGdprBackupJson(
        profile: InstitutionProfile,
        draft: ProjectPreparationDraft
    ): String {
        return JSONObject().apply {
            put("exportType", "ErasMoveL_GDPR_Personal_Backup")
            put("profile", JSONObject().apply {
                put("institutionName", profile.institutionName)
                put("oid", profile.oid)
                put("countryIso2", profile.countryIso2)
                put("city", profile.city)
                put("coordinatorName", profile.coordinatorName)
                put("coordinatorEmail", profile.coordinatorEmail)
            })
            put("activeDraft", JSONObject(buildExportJson(draft)))
        }.toString(2)
    }
}
