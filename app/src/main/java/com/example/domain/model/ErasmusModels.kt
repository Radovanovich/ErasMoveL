package com.example.domain.model

enum class ActionCode(val code: String) {
    KA122_ADU("KA122-ADU"),
    KA122_SCH("KA122-SCH"),
    KA121_VET("KA121-VET"),
    KA210_ADU("KA210-ADU"),
    KA210_SCH("KA210-SCH"),
    KA220_SCH("KA220-SCH"),
    KA210_YOU("KA210-YOU");

    val isKa1: Boolean
        get() = this == KA122_ADU || this == KA122_SCH || this == KA121_VET

    val isKa2: Boolean
        get() = !isKa1

    companion object {
        fun fromCode(raw: String?): ActionCode =
            entries.firstOrNull { it.code.equals(raw, ignoreCase = true) } ?: KA220_SCH
    }
}

enum class CallYear(val year: Int) {
    Y2026(2026),
    Y2027(2027);

    companion object {
        fun fromInt(value: Int): CallYear = if (value == 2027) Y2027 else Y2026
    }
}

enum class CallRound(val code: String) { R1("R1"), R2("R2") }

enum class CountryEligibilityStatus(val code: String) {
    ELIGIBLE_PROGRAMME("eligible_programme"),
    CONDITIONAL_INELIGIBLE("conditional_ineligible"),
    INELIGIBLE_ACTION("ineligible_action")
}

enum class CountryVerificationState { VERIFIED, NEEDS_OFFICIAL_VERIFICATION }

enum class ErasmusCountryCategory {
    EU_MEMBER_STATE,
    THIRD_COUNTRY_ASSOCIATED,
    THIRD_COUNTRY_NOT_ASSOCIATED
}

data class ErasmusCountryRecord(
    val iso2: String,
    val nameTr: String,
    val nameEn: String,
    val category: ErasmusCountryCategory,
    val regionTr: String,
    val noteTr: String
)

data class CountryEligibilityResult(
    val iso2: String,
    val nameTr: String,
    val nameEn: String,
    val actionCode: ActionCode,
    val callYear: CallYear,
    val status: CountryEligibilityStatus,
    val badgeTr: String,
    val explanationTr: String,
    val canHostOrApplyAsCoordinator: Boolean,
    val canJoinAsKa2PartnerWithJustification: Boolean,
    val sourceUrl: String,
    val verifiedAt: String
)

data class CallSourceMeta(
    val callYear: CallYear,
    val versionLabel: String,
    val verificationState: CountryVerificationState,
    val sourceTitle: String,
    val sourceUrl: String,
    val verifiedAt: String,
    val missingOrPendingNote: String? = null
)

data class PartnerMinRule(
    val minOrganisations: Int,
    val minCountries: Int,
    val ruleSummaryTr: String
)

enum class BudgetModel { UNIT_COST, LUMP_SUM }

data class ActivityRuleNote(
    val id: String,
    val labelTr: String,
    val durationDaysRange: String,
    val ruleNoteTr: String
)

data class AwardCriterion(
    val id: String,
    val titleTr: String,
    val maxPoints: Int,
    val minPassPoints: Int
)

data class ActionRuleSpec(
    val actionCode: ActionCode,
    val callYear: CallYear,
    val titleTr: String,
    val shortTitleTr: String,
    val sectorTr: String,
    val keyActionLabel: String,
    val partnershipRule: PartnerMinRule,
    val minDurationMonths: Int,
    val maxDurationMonths: Int,
    val budgetModel: BudgetModel,
    val lumpSumTiersEur: List<Int> = emptyList(),
    val orgSupportEurPerParticipant: Int? = null,
    val totalPassThreshold: Int,
    val awardCriteria: List<AwardCriterion>,
    val activitiesTr: List<ActivityRuleNote>,
    val officialChecksTr: List<String>,
    val sourceMeta: CallSourceMeta
)

data class TravelDistanceBand(
    val id: String,
    val labelTr: String,
    val standardEur: Int,
    val greenTravelEur: Int
)

data class Ka1RateCardItem(
    val labelTr: String,
    val amountLabelTr: String,
    val ruleNoteTr: String
)

enum class Ka1ActivityTypeId(val id: String, val labelTr: String) {
    JOB_SHADOWING("job_shadowing", "İşbaşı Gözlem (Job Shadowing)"),
    TEACHING_TRAINING("teaching_training", "Öğretme / Eğitim Görevlendirmeleri"),
    COURSES_TRAINING("courses_training", "Kurslar ve Eğitim (Courses & Training)"),
    GROUP_MOBILITY("group_mobility", "Öğrencilerin Grup Hareketliliği"),
    SHORT_LEARNING_MOBILITY("short_learning_mobility", "Öğrencilerin Kısa Süreli Öğrenme Hareketliliği"),
    LONG_LEARNING_MOBILITY("long_learning_mobility", "Öğrencilerin Uzun Süreli Öğrenme Hareketliliği"),
    INVITED_EXPERTS("invited_experts", "Davet Edilen Uzmanlar / Eğitimci Ev Sahipliği")
}

data class Ka1ActivityTypeRule(
    val id: Ka1ActivityTypeId,
    val labelTr: String,
    val labelEn: String,
    val minDays: Int,
    val maxDays: Int,
    val orgSupportEurPerParticipant: Int,
    val allowsCoursesFee: Boolean,
    val supportsAccompanyingPersons: Boolean,
    val specialRuleTr: String
)

data class NationalAgencyRecord(
    val countryIso2: String,
    val countryNameTr: String,
    val countryNameEn: String,
    val agencyCode: String,
    val agencyName: String,
    val officialUrl: String,
    val secondaryUrlLabel: String? = null,
    val secondaryUrl: String? = null,
    val category: ErasmusCountryCategory,
    val sectorsNoteTr: String
)

data class OfficialPlatformLink(
    val title: String,
    val org: String,
    val url: String,
    val description: String
)
