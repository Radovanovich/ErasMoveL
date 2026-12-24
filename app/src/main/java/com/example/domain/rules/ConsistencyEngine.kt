package com.example.domain.rules

import com.example.domain.model.*
import kotlin.math.min
import kotlin.math.roundToInt

object ConsistencyEngine {

    private val PLACEHOLDER_REGEX = Regex("\\[DOĞRULAMA GEREKLİ[^\\]]*\\]|\\[VERIFY[^\\]]*\\]")
    private val OID_REGEX = Regex("^E\\d{8}$")

    fun extractVerificationPlaceholders(draft: ProjectPreparationDraft): List<String> {
        val found = mutableSetOf<String>()
        val fields = listOf(
            draft.title,
            draft.titleEn,
            draft.acronym,
            draft.nationalAgencyCode,
            draft.accreditationCode,
            draft.summary,
            draft.summaryEn,
            draft.needsAnalysis,
            draft.evidenceBaseline,
            draft.objectives,
            draft.smartIndicators,
            draft.activitiesAndMethodology,
            draft.disseminationPlan,
            draft.sustainabilityPlan,
            draft.riskMitigation,
            draft.budgetJustification,
            draft.applicantProfileAndExperience
        )
        for (value in fields) {
            PLACEHOLDER_REGEX.findAll(value).forEach { found.add(it.value) }
        }
        return found.toList()
    }

    fun calculateKa1OfficialBudgetBreakdown(draft: ProjectPreparationDraft): Ka1OfficialBudgetBreakdown {
        val flows = draft.mobilityFlows
        val exceptionalTotal = draft.exceptionalCosts.sumOf { it.estimatedEur.coerceAtLeast(0) }
        if (flows.isEmpty()) {
            val legacyTotal = calculateKa122EstimatedTotalEur(draft.ka122UnitParams)
            val totalParticipants = draft.ka122UnitParams.learnerParticipants + draft.ka122UnitParams.staffParticipants
            return Ka1OfficialBudgetBreakdown(
                lines = emptyList(),
                organisationalSupportTotalEur = totalParticipants * 350,
                travelTotalEur = 0,
                individualSupportTotalEur = 0,
                courseFeesTotalEur = 0,
                preparatoryVisitsTotalEur = draft.ka122UnitParams.preparatoryVisitParticipants * 680,
                linguisticSupportTotalEur = draft.ka122UnitParams.linguisticSupportCount * 150,
                inclusionSupportOrgTotalEur = draft.ka122UnitParams.inclusionParticipants * 125,
                exceptionalCostsTotalEur = exceptionalTotal,
                grandTotalEur = legacyTotal + exceptionalTotal,
                totalParticipants = totalParticipants,
                totalPrepVisits = draft.ka122UnitParams.preparatoryVisitParticipants
            )
        }

        val lines = mutableListOf<Ka1FlowBudgetLine>()
        var orgTotal = 0
        var travelTotal = 0
        var indivTotal = 0
        var courseTotal = 0
        var prepTotal = 0
        var lingTotal = 0
        var incOrgTotal = 0
        var totalParticipants = 0
        var totalPrepVisits = 0

        for (flow in flows) {
            val rule = ErasmusRules.KA1_ACTIVITY_TYPES[flow.activityType]
            val band = ErasmusRules.KA1_TRAVEL_DISTANCE_BANDS.firstOrNull { it.id == flow.distanceBandId }
                ?: ErasmusRules.KA1_TRAVEL_DISTANCE_BANDS[2]
            val participants = flow.numberOfParticipants.coerceAtLeast(0)
            val accompanying = flow.accompanyingPersonsCount.coerceAtLeast(0)
            val totalTravelers = participants + accompanying
            val days = flow.durationDays.coerceAtLeast(1)

            // Organisational support: up to 100 full rate, beyond 100 half rate
            val baseRate = rule?.orgSupportEurPerParticipant ?: 100
            val fullCount = min(participants, 100)
            val excessCount = (participants - 100).coerceAtLeast(0)
            val orgSupport = fullCount * baseRate + (excessCount * (baseRate / 2))

            val travelPerPerson = if (flow.useGreenTravel) band.greenTravelEur else band.standardEur
            val travelEur = totalTravelers * travelPerPerson

            val dailyRate = if (flow.activityType in setOf(
                    Ka1ActivityTypeId.JOB_SHADOWING,
                    Ka1ActivityTypeId.TEACHING_TRAINING,
                    Ka1ActivityTypeId.COURSES_TRAINING,
                    Ka1ActivityTypeId.INVITED_EXPERTS
                )
            ) 120 else 75
            val extraGreenDays = if (flow.useGreenTravel) 2 else 0
            val indivEur = totalTravelers * (days + extraGreenDays) * dailyRate

            val courseDays = if (rule?.allowsCoursesFee == true) min(flow.courseFeeDays.coerceAtLeast(0), 10) else 0
            val courseEur = participants * courseDays * 80

            val prepCount = flow.preparatoryVisitCount.coerceAtLeast(0)
            val prepEur = prepCount * 680

            val lingCount = flow.linguisticSupportParticipants.coerceAtLeast(0)
            val lingEur = lingCount * 150

            val incCount = flow.fewerOpportunitiesCount.coerceAtLeast(0)
            val incOrgEur = incCount * 125

            val lineTotal = orgSupport + travelEur + indivEur + courseEur + prepEur + lingEur + incOrgEur
            lines += Ka1FlowBudgetLine(
                flowId = flow.id,
                labelTr = "${rule?.labelTr ?: flow.activityType.labelTr} (${flow.destinationCountryIso2})",
                participants = participants,
                durationDays = days,
                organisationalSupportEur = orgSupport,
                travelEur = travelEur,
                individualSupportEur = indivEur,
                courseFeesEur = courseEur,
                preparatoryVisitsEur = prepEur,
                linguisticSupportEur = lingEur,
                inclusionSupportOrgEur = incOrgEur,
                flowTotalEur = lineTotal
            )

            orgTotal += orgSupport
            travelTotal += travelEur
            indivTotal += indivEur
            courseTotal += courseEur
            prepTotal += prepEur
            lingTotal += lingEur
            incOrgTotal += incOrgEur
            totalParticipants += participants
            totalPrepVisits += prepCount
        }

        val grandTotal = orgTotal + travelTotal + indivTotal + courseTotal + prepTotal + lingTotal + incOrgTotal + exceptionalTotal
        return Ka1OfficialBudgetBreakdown(
            lines = lines,
            organisationalSupportTotalEur = orgTotal,
            travelTotalEur = travelTotal,
            individualSupportTotalEur = indivTotal,
            courseFeesTotalEur = courseTotal,
            preparatoryVisitsTotalEur = prepTotal,
            linguisticSupportTotalEur = lingTotal,
            inclusionSupportOrgTotalEur = incOrgTotal,
            exceptionalCostsTotalEur = exceptionalTotal,
            grandTotalEur = grandTotal,
            totalParticipants = totalParticipants,
            totalPrepVisits = totalPrepVisits
        )
    }

    fun calculateKa122EstimatedTotalEur(params: Ka122UnitParams): Int {
        val band = ErasmusRules.KA1_TRAVEL_DISTANCE_BANDS.firstOrNull { it.id == params.travelDistanceBandId }
            ?: ErasmusRules.KA1_TRAVEL_DISTANCE_BANDS[2]
        val totalPeople = (params.learnerParticipants + params.staffParticipants).coerceAtLeast(0)
        val travelPerPerson = if (params.isGreenTravel) band.greenTravelEur else band.standardEur
        val orgSupport = totalPeople * 350
        val travelTotal = totalPeople * travelPerPerson
        val individualTotal = totalPeople * params.avgDurationDays.coerceAtLeast(1) * params.estimatedDailySupportEur.coerceAtLeast(40)
        val linguistic = params.linguisticSupportCount.coerceAtLeast(0) * 150
        val prepVisits = min(params.preparatoryVisitParticipants.coerceAtLeast(0), 3) * 680
        val inclusionOrg = params.inclusionParticipants.coerceAtLeast(0) * 125
        return orgSupport + travelTotal + individualTotal + linguistic + prepVisits + inclusionOrg
    }

    fun runConsistencyChecks(draft: ProjectPreparationDraft): List<ConsistencyCheckItem> {
        val checks = mutableListOf<ConsistencyCheckItem>()
        val spec = ErasmusRules.getActionRuleSpec(draft.actionCode, draft.callYear)
        val countryList = draft.partners.map { it.countryIso2.uppercase() }.distinct()

        // 1. Duration Check
        if (draft.durationMonths < spec.minDurationMonths || draft.durationMonths > spec.maxDurationMonths) {
            checks += ConsistencyCheckItem(
                "duration_range",
                ConsistencySeverity.ERROR,
                "Proje Süresi Sınır Dışı",
                "${draft.actionCode.code} için resmi süre ${spec.minDurationMonths}–${spec.maxDurationMonths} ay olmalıdır (seçilen: ${draft.durationMonths} ay).",
                FormSectionKey.CALL_CONTEXT
            )
        } else {
            checks += ConsistencyCheckItem(
                "duration_range",
                ConsistencySeverity.OK,
                "Proje Süresi Uyumlu (${draft.durationMonths} Ay)",
                "${draft.actionCode.code} rehberindeki ${spec.minDurationMonths}–${spec.maxDurationMonths} ay aralığında.",
                FormSectionKey.CALL_CONTEXT
            )
        }

        // 2. Call Year verification note
        if (draft.callYear == CallYear.Y2027) {
            checks += ConsistencyCheckItem(
                "call_year_2027",
                ConsistencySeverity.WARNING,
                "2027 Çağrısı Ön Hazırlık Uyarısı",
                "2027 Program Rehberi resmen yayınlandığında çağrı tarihleri ve birim oranlar kontrol edilmelidir.",
                FormSectionKey.CALL_CONTEXT
            )
        }

        // 3. Partnership rule check
        if (draft.partners.size < spec.partnershipRule.minOrganisations ||
            countryList.size < spec.partnershipRule.minCountries
        ) {
            checks += ConsistencyCheckItem(
                "partnership_min",
                ConsistencySeverity.ERROR,
                "Yetersiz Ortaklık Sayısı",
                "${draft.actionCode.code} için en az ${spec.partnershipRule.minOrganisations} kurum ve ${spec.partnershipRule.minCountries} farklı Program Ülkesi gerekir (mevcut: ${draft.partners.size} kurum, ${countryList.size} ülke).",
                FormSectionKey.PARTNERS_HOSTS
            )
        } else {
            checks += ConsistencyCheckItem(
                "partnership_min",
                ConsistencySeverity.OK,
                "Ortaklık Asgari Şartı Sağlandı",
                "${draft.partners.size} kurum · ${countryList.size} ülke (${countryList.joinToString(", ")}).",
                FormSectionKey.PARTNERS_HOSTS
            )
        }

        // 4. Country eligibility checks
        val ineligiblePartners = draft.partners.filter {
            val res = ErasmusRules.evaluateCountryEligibility(it.countryIso2, draft.actionCode, draft.callYear)
            res.status == CountryEligibilityStatus.INELIGIBLE_ACTION
        }
        if (ineligiblePartners.isNotEmpty()) {
            checks += ConsistencyCheckItem(
                "partner_eligibility",
                ConsistencySeverity.ERROR,
                "Uygun Olmayan Ülke Ortağı",
                "${ineligiblePartners.joinToString { "${it.orgName} (${it.countryIso2})" }} bu eylem türünde yer alamaz.",
                FormSectionKey.PARTNERS_HOSTS
            )
        }

        // 5. Coordinator OID Check
        val coordinator = draft.partners.firstOrNull { it.role == PartnerRole.APPLICANT_COORDINATOR } ?: draft.partners.firstOrNull()
        if (coordinator == null || !OID_REGEX.matches(coordinator.oid.trim().uppercase())) {
            checks += ConsistencyCheckItem(
                "oid_format",
                ConsistencySeverity.WARNING,
                "OID Formatı Doğrulama Gerektiriyor",
                "Koordinatör kurum OID kodu E ile başlayan 8 rakamlı (ör. E10248910) biçimde girilmelidir.",
                FormSectionKey.APPLICANT_ORG
            )
        } else {
            checks += ConsistencyCheckItem(
                "oid_format",
                ConsistencySeverity.OK,
                "Koordinatör OID Tanımlı (${coordinator.oid})",
                "EU Funding & Tenders formatına uygun 9 karakterli OID tanımlandı.",
                FormSectionKey.APPLICANT_ORG
            )
        }

        // 6. KA121-VET Accreditation check
        if (draft.actionCode == ActionCode.KA121_VET && draft.accreditationCode.isBlank()) {
            checks += ConsistencyCheckItem(
                "ka121_accreditation",
                ConsistencySeverity.ERROR,
                "Akreditasyon Kodu Zorunlu",
                "KA121-VET başvuruları için geçerli Erasmus+ Akreditasyon kodu girilmelidir.",
                FormSectionKey.CALL_CONTEXT
            )
        }

        // 7. Action-specific budget & structure checks
        if (draft.actionCode.isKa2) {
            if (!spec.lumpSumTiersEur.contains(draft.selectedLumpSumEur)) {
                checks += ConsistencyCheckItem(
                    "lump_sum_tier",
                    ConsistencySeverity.ERROR,
                    "Geçersiz Götürü Hibe Paketi",
                    "Seçilen hibe (${draft.selectedLumpSumEur} EUR), ${spec.lumpSumTiersEur.joinToString("/")} EUR seçeneklerinden biri olmalıdır.",
                    FormSectionKey.BUDGET_INCLUSION
                )
            }
            val totalWpShare = draft.workPackages.sumOf { it.allocatedSharePercent }
            if (draft.workPackages.isNotEmpty() && totalWpShare != 100) {
                checks += ConsistencyCheckItem(
                    "wp_share_sum",
                    ConsistencySeverity.ERROR,
                    "İş Paketi Bütçe Toplamı %100 Değil (%$totalWpShare)",
                    "Tüm iş paketlerinin bütçe payı toplamı tam olarak %100 olmalıdır.",
                    FormSectionKey.ACTIVITIES_WORK_PACKAGES
                )
            } else if (draft.workPackages.isNotEmpty()) {
                checks += ConsistencyCheckItem(
                    "wp_share_sum",
                    ConsistencySeverity.OK,
                    "İş Paketleri Bütçe Dengesi (%100)",
                    "${draft.workPackages.size} iş paketi dengeli dağıtıldı.",
                    FormSectionKey.ACTIVITIES_WORK_PACKAGES
                )
            }
            val wp1 = draft.workPackages.firstOrNull { it.code.equals("WP1", ignoreCase = true) }
            if (draft.actionCode == ActionCode.KA220_SCH && wp1 != null && wp1.allocatedSharePercent > 20) {
                checks += ConsistencyCheckItem(
                    "wp1_cap",
                    ConsistencySeverity.WARNING,
                    "WP1 Proje Yönetimi %20 Sınırını Aşıyor (%${wp1.allocatedSharePercent})",
                    "KA220-SCH rehberinde WP1 proje yönetiminin toplam hibeye oranla azami %20 olması önerilir.",
                    FormSectionKey.ACTIVITIES_WORK_PACKAGES
                )
            }
        } else {
            val ka1Breakdown = calculateKa1OfficialBudgetBreakdown(draft)
            if (ka1Breakdown.totalPrepVisits > 3) {
                checks += ConsistencyCheckItem(
                    "ka1_prep_limit",
                    ConsistencySeverity.ERROR,
                    "Hazırlık Ziyareti Sınırı Aşıldı (${ka1Breakdown.totalPrepVisits}/3)",
                    "KA1 projelerinde hazırlık ziyaretleri proje başına azami 3 katılımcı ile sınırlıdır.",
                    FormSectionKey.BUDGET_INCLUSION
                )
            }
            val hasJobShadowLimitIssue = draft.ka122UnitParams.jobShadowingSameMentorConcurrent > 2
            if (hasJobShadowLimitIssue) {
                checks += ConsistencyCheckItem(
                    "job_shadowing_mentor_limit",
                    ConsistencySeverity.ERROR,
                    "İşbaşı Gözlem Eşzamanlı Katılımcı Limiti",
                    "2026 kurallarına göre aynı ev sahibi mentor ile eşzamanlı en fazla 2 katılımcı yer alabilir.",
                    FormSectionKey.ACTIVITIES_WORK_PACKAGES
                )
            }
            checks += ConsistencyCheckItem(
                "ka1_budget_ok",
                ConsistencySeverity.OK,
                "KA1 Birim Maliyet Bütçesi Hesaplandı (${ka1Breakdown.grandTotalEur} EUR)",
                "${ka1Breakdown.totalParticipants} katılımcı için 2026 mesafe bantları uygulandı.",
                FormSectionKey.BUDGET_INCLUSION
            )
        }

        // 8. Placeholder scan
        val placeholders = extractVerificationPlaceholders(draft)
        if (placeholders.isNotEmpty()) {
            checks += ConsistencyCheckItem(
                "placeholders_open",
                ConsistencySeverity.WARNING,
                "${placeholders.size} Doğrulama Yer Tutucusu Açık",
                "Taslakta resmî başvuru öncesi doldurulması gereken alanlar var: ${placeholders.take(2).joinToString(", ")}.",
                FormSectionKey.ANNEXES_SUBMISSION
            )
        }

        return checks
    }

    fun syncLegacyNarrativeFieldsFromOfficial(draft: ProjectPreparationDraft): ProjectPreparationDraft {
        val syncedSummary = listOf(
            draft.summaryParts.backgroundTr,
            draft.summaryParts.objectivesTr,
            draft.summaryParts.resultsTr
        ).filter { it.isNotBlank() }.joinToString("\n\n").ifBlank { draft.summary }

        val syncedSummaryEn = listOf(
            draft.summaryParts.backgroundEn,
            draft.summaryParts.objectivesEn,
            draft.summaryParts.resultsEn
        ).filter { it.isNotBlank() }.joinToString("\n\n").ifBlank { draft.summaryEn }

        val syncedObjectives = if (draft.objectiveItems.isNotEmpty()) {
            draft.objectiveItems.mapIndexed { idx, obj ->
                "${idx + 1}) ${obj.title} — ${obj.explanation} (Başarı ölçütü: ${obj.measuringSuccess})"
            }.joinToString("\n")
        } else draft.objectives

        return draft.copy(
            summary = syncedSummary,
            summaryEn = syncedSummaryEn,
            objectives = syncedObjectives
        )
    }

    fun normalizeProjectDraft(draft: ProjectPreparationDraft): ProjectPreparationDraft {
        val spec = ErasmusRules.getActionRuleSpec(draft.actionCode, draft.callYear)
        val clampedDuration = draft.durationMonths.coerceIn(spec.minDurationMonths, spec.maxDurationMonths)
        val normalizedLump = if (spec.budgetModel == BudgetModel.LUMP_SUM && spec.lumpSumTiersEur.isNotEmpty()) {
            if (draft.selectedLumpSumEur in spec.lumpSumTiersEur) draft.selectedLumpSumEur else spec.lumpSumTiersEur.first()
        } else draft.selectedLumpSumEur

        return draft.copy(
            durationMonths = clampedDuration,
            selectedLumpSumEur = normalizedLump
        )
    }
}
