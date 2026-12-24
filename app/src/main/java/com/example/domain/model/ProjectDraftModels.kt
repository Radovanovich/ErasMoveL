package com.example.domain.model

enum class PartnerRole(val id: String, val labelTr: String) {
    APPLICANT_COORDINATOR("applicant_coordinator", "Başvuru Sahibi / Koordinatör"),
    FULL_PARTNER("full_partner", "Tam Ortak (Full Partner)"),
    HOSTING_SCHOOL("hosting_school", "Ev Sahibi Okul / Kurum"),
    ASSOCIATED_PARTNER("associated_partner", "İlişkili Ortak (Associated)")
}

data class PartnerOrg(
    val id: String,
    val orgName: String,
    val oid: String,
    val countryIso2: String,
    val city: String,
    val role: PartnerRole,
    val assignedResponsibility: String
)

data class WorkPackage(
    val id: String,
    val code: String,
    val title: String,
    val leadCountryIso2: String,
    val startMonth: Int,
    val endMonth: Int,
    val indicators: String,
    val allocatedSharePercent: Int
)

data class OfficialBackgroundProfile(
    val isPublicBody: Boolean = true,
    val isNonProfit: Boolean = true,
    val organisationType: String = "School/Institute/Educational centre – General education (secondary level)",
    val mainActivitiesAndProgrammes: String = "",
    val learnerProfilesAndFewerOpportunities: String = "",
    val yearsOfExperience: Int = 10,
    val numberOfLearners: Int = 500,
    val numberOfTeachingStaff: Int = 40,
    val numberOfNonTeachingStaff: Int = 5,
    val isNewcomer: Boolean = false,
    val isLessExperienced: Boolean = true,
    val isFirstTimeApplicant: Boolean = false,
    val pastParticipationComments: String = ""
)

data class OfficialObjectiveItem(
    val id: String,
    val title: String,
    val explanation: String,
    val measuringSuccess: String
)

data class OfficialMobilityFlow(
    val id: String,
    val activityType: Ka1ActivityTypeId,
    val destinationCountryIso2: String,
    val numberOfParticipants: Int,
    val durationDays: Int,
    val distanceBandId: String,
    val useGreenTravel: Boolean,
    val accompanyingPersonsCount: Int = 0,
    val courseFeeDays: Int = 0,
    val preparatoryVisitCount: Int = 0,
    val linguisticSupportParticipants: Int = 0,
    val fewerOpportunitiesCount: Int = 0
)

data class OfficialExceptionalCostItem(
    val id: String,
    val costType: String, // inclusion_support_participants | expensive_travel | visa_residence_insurance
    val description: String,
    val estimatedEur: Int,
    val justification: String
)

data class OfficialFollowUpAnswers(
    val basicPrinciplesContribution: String = "",
    val projectTeamAndDivisionOfTasks: String = "",
    val integrationIntoRegularWork: String = "",
    val shareWithinOrganisation: String = "",
    val shareWithOtherOrgsAndPublic: String = "",
    val publiclyAcknowledgeEuFunding: String = ""
)

data class OfficialSummaryParts(
    val backgroundTr: String = "",
    val backgroundEn: String = "",
    val objectivesTr: String = "",
    val objectivesEn: String = "",
    val resultsTr: String = "",
    val resultsEn: String = ""
)

data class OfficialApplicationConditions(
    val euValuesAdherence: Boolean = false,
    val euValuesEvaluationAgreed: Boolean = false,
    val noEuSanctions: Boolean = false,
    val noRussianOwnership: Boolean = false,
    val originalContentAuthored: Boolean = false,
    val noExternalPaidDrafting: Boolean = false,
    val dataProtectionAcknowledged: Boolean = false
)

enum class Ka1ProjectType(val id: String, val labelTr: String) {
    INDIVIDUAL_ORGANISATION("individual_organisation", "Bireysel Kurum Başvurusu (Individual Organisation)"),
    MOBILITY_CONSORTIUM("mobility_consortium", "Ulusal Hareketlilik Konsorsiyumu (Consortium)")
}

data class Ka122UnitParams(
    val travelDistanceBandId: String = "500-1999",
    val isGreenTravel: Boolean = true,
    val learnerParticipants: Int = 18,
    val staffParticipants: Int = 6,
    val jobShadowingSameMentorConcurrent: Int = 2,
    val avgDurationDays: Int = 7,
    val estimatedDailySupportEur: Int = 92,
    val linguisticSupportCount: Int = 12,
    val preparatoryVisitParticipants: Int = 2,
    val inclusionParticipants: Int = 4
)

data class QualityStandardsChecklist(
    val basicPrinciplesInclusionGreenDigital: Boolean = true,
    val goodManagementAndTransparency: Boolean = true,
    val qualityAndParticipantSupport: Boolean = true,
    val sharingResultsAndKnowledge: Boolean = true
)

data class PreSubmissionChecklist(
    val fulfillsEligibilityCriteria: Boolean = true,
    val allRelevantFieldsCompleted: Boolean = true,
    val correctNationalAgencyChosen: Boolean = true,
    val correctFieldChosen: Boolean = true,
    val orsDocumentsUpToDate: Boolean = true
)

data class AnnexChecklist(
    val declarationOnHonour: Boolean = false,
    val partnerMandates: Boolean = false,
    val timetableAnnex: Boolean = true,
    val oidRegistrationVerified: Boolean = true,
    val erasmusPlanOrQualityStandards: Boolean = true
)

data class ProjectPreparationDraft(
    val id: String,
    val title: String,
    val titleEn: String,
    val acronym: String,
    val actionCode: ActionCode,
    val callYear: CallYear,
    val callRound: CallRound,
    val applicationLanguage: String,
    val nationalAgencyCode: String,
    val startDate: String,
    val accreditationCode: String,
    val priorityTheme: String,
    val secondaryPriority: String,
    val targetAgeGroup: String,
    val durationMonths: Int,
    val ka1ProjectType: Ka1ProjectType = Ka1ProjectType.INDIVIDUAL_ORGANISATION,
    val applicantWebsite: String = "",
    val hasSupportingOrganisations: Boolean = false,
    val supportingOrganisationsNote: String = "",
    val backgroundProfile: OfficialBackgroundProfile = OfficialBackgroundProfile(),
    val objectiveItems: List<OfficialObjectiveItem> = emptyList(),
    val selectedTopics: List<String> = emptyList(),
    val mobilityFlows: List<OfficialMobilityFlow> = emptyList(),
    val exceptionalCosts: List<OfficialExceptionalCostItem> = emptyList(),
    val naRequestedFinancialGuarantee: Boolean = false,
    val qualityStandardsReadConfirmed: Boolean = true,
    val qualityStandardsEvaluationAgreed: Boolean = true,
    val followUp: OfficialFollowUpAnswers = OfficialFollowUpAnswers(),
    val summaryParts: OfficialSummaryParts = OfficialSummaryParts(),
    val applicationConditions: OfficialApplicationConditions = OfficialApplicationConditions(),
    val summary: String = "",
    val summaryEn: String = "",
    val needsAnalysis: String = "",
    val evidenceBaseline: String = "",
    val participantProfile: String = "",
    val barriersAndInclusion: String = "",
    val consultedStakeholders: String = "",
    val priorityAlignment: String = "",
    val europeanAddedValue: String = "",
    val objectives: String = "",
    val smartIndicators: String = "",
    val cooperationGovernance: String = "",
    val activitiesAndMethodology: String = "",
    val disseminationPlan: String = "",
    val evaluationRecognition: String = "",
    val sustainabilityPlan: String = "",
    val riskMitigation: String = "",
    val safeguardingAndDataProtection: String = "",
    val greenAndDigitalPractices: String = "",
    val budgetJustification: String = "",
    val applicantProfileAndExperience: String = "",
    val specialCostsAndInclusionSupport: String = "",
    val qualityStandardsChecklist: QualityStandardsChecklist = QualityStandardsChecklist(),
    val preSubmissionChecklist: PreSubmissionChecklist = PreSubmissionChecklist(),
    val annexChecklist: AnnexChecklist = AnnexChecklist(),
    val selectedLumpSumEur: Int = 120000,
    val ka122UnitParams: Ka122UnitParams = Ka122UnitParams(),
    val partners: List<PartnerOrg> = emptyList(),
    val workPackages: List<WorkPackage> = emptyList(),
    val updatedAt: String = "2026-12-12T01:15:00Z"
)

enum class ConsistencySeverity { ERROR, WARNING, OK }

data class ConsistencyCheckItem(
    val id: String,
    val severity: ConsistencySeverity,
    val titleTr: String,
    val detailTr: String,
    val sectionKey: FormSectionKey
)

enum class FormSectionKey(val key: String) {
    CALL_CONTEXT("call_context"),
    APPLICANT_ORG("applicant_org"),
    BACKGROUND_NEEDS("background_needs"),
    OBJECTIVES_PLAN("objectives_plan"),
    PARTNERS_HOSTS("partners_hosts"),
    ACTIVITIES_WORK_PACKAGES("activities_work_packages"),
    QUALITY_IMPACT_RISK("quality_impact_risk"),
    BUDGET_INCLUSION("budget_inclusion"),
    PROJECT_SUMMARY("project_summary"),
    ANNEXES_SUBMISSION("annexes_submission");

    companion object {
        fun fromKey(raw: String): FormSectionKey =
            entries.firstOrNull { it.key == raw } ?: CALL_CONTEXT
    }
}

enum class ExampleTargetKey(val key: String) {
    CALL_CONTEXT("call_context"),
    APPLICANT_ORG("applicant_org"),
    BACKGROUND_NEEDS("background_needs"),
    OBJECTIVES_PLAN("objectives_plan"),
    PARTNERS_HOSTS("partners_hosts"),
    ACTIVITIES_WORK_PACKAGES("activities_work_packages"),
    QUALITY_IMPACT_RISK("quality_impact_risk"),
    BUDGET_INCLUSION("budget_inclusion"),
    PROJECT_SUMMARY("project_summary"),
    ANNEXES_SUBMISSION("annexes_submission"),
    STUDIO_PROJECT_TYPE("studio_project_type"),
    STUDIO_AGE("studio_age"),
    STUDIO_PARTICIPANTS("studio_participants"),
    STUDIO_CUSTOM_TOPIC("studio_custom_topic"),
    AI_INTAKE("ai_intake")
}

data class FormStepDef(
    val stepNumber: Int,
    val key: FormSectionKey,
    val officialCode: String,
    val titleTr: String,
    val subtitleTr: String
)

enum class StepCompletenessStatus { COMPLETE, PARTIAL, EMPTY }

data class StepCompletenessResult(
    val key: FormSectionKey,
    val stepNumber: Int,
    val titleTr: String,
    val status: StepCompletenessStatus,
    val pct: Int,
    val missingHintsTr: List<String>
)

data class FormCompletenessSummary(
    val overallPct: Int,
    val steps: List<StepCompletenessResult>,
    val unresolvedPlaceholders: List<String>
)

data class Ka1FlowBudgetLine(
    val flowId: String,
    val labelTr: String,
    val participants: Int,
    val durationDays: Int,
    val organisationalSupportEur: Int,
    val travelEur: Int,
    val individualSupportEur: Int,
    val courseFeesEur: Int,
    val preparatoryVisitsEur: Int,
    val linguisticSupportEur: Int,
    val inclusionSupportOrgEur: Int,
    val flowTotalEur: Int
)

data class Ka1OfficialBudgetBreakdown(
    val lines: List<Ka1FlowBudgetLine>,
    val organisationalSupportTotalEur: Int,
    val travelTotalEur: Int,
    val individualSupportTotalEur: Int,
    val courseFeesTotalEur: Int,
    val preparatoryVisitsTotalEur: Int,
    val linguisticSupportTotalEur: Int,
    val inclusionSupportOrgTotalEur: Int,
    val exceptionalCostsTotalEur: Int,
    val grandTotalEur: Int,
    val totalParticipants: Int,
    val totalPrepVisits: Int
)

data class StepExampleContent(
    val key: ExampleTargetKey,
    val titleTr: String,
    val euOfficialExpectationTr: String,
    val goodExampleTr: String,
    val commonMistakeTr: String,
    val verificationNoteTr: String
)
