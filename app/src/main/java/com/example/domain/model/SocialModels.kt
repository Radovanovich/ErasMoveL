package com.example.domain.model

enum class AnnouncementType(val id: String, val labelTr: String) {
    PARTNER_SEARCH("partner_search", "Ortak Aranıyor"),
    HOSTING_OFFER("hosting_offer", "Ev Sahibi Kurum"),
    CONSORTIUM_INVITE("consortium_invite", "Konsorsiyum Daveti");

    companion object {
        fun fromId(raw: String?): AnnouncementType =
            entries.firstOrNull { it.id == raw } ?: PARTNER_SEARCH
    }
}

enum class PartnerSearchStatus(val id: String, val labelTr: String) {
    OPEN("open", "Açık"),
    REVIEWING("reviewing", "Ön Görüşmede"),
    CLOSED("closed", "Kapalı");

    companion object {
        fun fromId(raw: String?): PartnerSearchStatus =
            entries.firstOrNull { it.id == raw } ?: OPEN
    }
}

data class OpenProposal(
    val title: String,
    val meta: String,
    val description: String
)

data class PartnerAnnouncement(
    val id: String,
    val isDemoData: Boolean,
    val ownerUid: String? = null,
    val institutionId: String,
    val institutionName: String,
    val oid: String,
    val accredited: Boolean,
    val countryIso2: String,
    val city: String,
    val district: String? = null,
    val lon: Double,
    val lat: Double,
    val actionCode: ActionCode,
    val callYear: CallYear,
    val announcementType: AnnouncementType,
    val partnerSearchStatus: PartnerSearchStatus,
    val topicTag: String,
    val title: String,
    val summary: String,
    val targetAgeRange: String,
    val studentStaffRatio: String,
    val languages: List<String>,
    val completedErasmusCount: Int,
    val seekingPartnersCount: Int,
    val durationMonths: Int,
    val contactPerson: String,
    val contactRole: String,
    val contactEmail: String,
    val contactPhone: String,
    val addressAndWeb: String,
    val publishedLabelTr: String,
    val openProposals: List<OpenProposal> = emptyList()
)

data class ColleagueConnection(
    val id: String,
    val name: String,
    val countryIso2: String,
    val institution: String,
    val city: String,
    val roleTitle: String,
    val availability: String, // online | ready | offline
    val relationStatus: String // connected | pending_incoming | pending_outgoing
)

data class ThreadMessage(
    val id: String,
    val sender: String,
    val senderCountry: String,
    val timestamp: String,
    val text: String
)

data class ConversationThread(
    val id: String,
    val title: String,
    val type: String, // project_group | direct
    val actionBadge: ActionCode? = null,
    val participantsLabel: String,
    val unreadCount: Int,
    val messages: List<ThreadMessage>
)

data class NotificationItem(
    val id: String,
    val category: String, // partnership | comment | deadline | verification
    val title: String,
    val body: String,
    val timestamp: String,
    val read: Boolean,
    val routeTarget: String
)

data class InstitutionProfile(
    val institutionName: String,
    val oid: String,
    val countryIso2: String,
    val city: String,
    val district: String? = null,
    val lon: Double,
    val lat: Double,
    val institutionType: String,
    val coordinatorName: String,
    val coordinatorTitle: String,
    val coordinatorEmail: String,
    val targetActions: List<ActionCode>,
    val accredited: Boolean,
    val onboardingCompleted: Boolean
)

data class CollaborationTask(
    val id: String,
    val title: String,
    val assignee: String,
    val countryIso2: String,
    val dueLabel: String,
    val status: String // todo | in_progress | done
)

data class ReviewComment(
    val id: String,
    val sectionLabel: String,
    val author: String,
    val authorCountry: String,
    val timestamp: String,
    val text: String
)

data class ProjectVersionSnapshot(
    val id: String,
    val label: String,
    val savedAt: String,
    val actionCode: ActionCode,
    val summaryNote: String,
    val snapshotDraft: ProjectPreparationDraft
)

data class WorkspaceParticipant(
    val id: String,
    val name: String,
    val country: String,
    val role: String,
    val colorHex: Long
)

data class SavedProjectItem(
    val id: String,
    val title: String,
    val actionCode: ActionCode,
    val durationMonths: Int,
    val statusLabel: String,
    val summary: String,
    val updatedAt: String
)

data class ProjectGroupItem(
    val id: String,
    val title: String,
    val actionCode: ActionCode,
    val partnerCountries: List<String>,
    val roleLabel: String
)

data class StudioFriendItem(
    val id: String,
    val name: String,
    val countryIso2: String,
    val institution: String,
    val online: Boolean
)

data class PartnershipRequestRecord(
    val id: String,
    val announcementId: String,
    val targetInstitution: String,
    val targetCountry: String,
    val message: String,
    val sentAt: String,
    val status: String
)

// AI Review & 10-Expert Council
data class CriterionReviewItem(
    val criterionTr: String,
    val maxPoints: Int,
    val estimatedPoints: Int,
    val commentTr: String
)

data class StrategyPatternItem(
    val patternTr: String,
    val acceptedPracticeTr: String,
    val rejectedPitfallTr: String,
    val actionForThisProjectTr: String
)

data class ProjectReviewResult(
    val mode: String, // gemini_live | deterministic_fallback
    val estimatedAcceptancePct: Int,
    val verdictLabelTr: String,
    val summaryTr: String,
    val criterionBreakdown: List<CriterionReviewItem>,
    val pros: List<String>,
    val cons: List<String>,
    val acceptedVsRejectedStrategy: List<StrategyPatternItem>,
    val priorityFixes: List<String>,
    val disclaimerTr: String
)

data class ExpertRoleReview(
    val expertId: String,
    val expertTitle: String,
    val expertIcon: String,
    val roleFocus: String,
    val score: Int,
    val verdictTr: String,
    val topFindingTr: String,
    val concreteActionTr: String
)

data class ExpertCouncilEvaluationResult(
    val overallCouncilScore: Int,
    val councilVerdictTr: String,
    val readyForSubmission: Boolean,
    val panelReviews: List<ExpertRoleReview>,
    val criticalBlockers: List<String>,
    val strategicWins: List<String>,
    val executiveSummaryTr: String,
    val autoEnhancedTitle: String? = null,
    val autoEnhancedSummary: String? = null,
    val autoEnhancedNeedsAnalysis: String? = null,
    val autoEnhancedObjectives: String? = null,
    val autoEnhancedSustainability: String? = null,
    val autoEnhancedImpact: String? = null
)

// AI Proposal Builder
enum class AiStepStatus { IDLE, GENERATING, GENERATED, APPLIED }

data class AiSectionCard(
    val sectionKey: FormSectionKey,
    val stepNumber: Int,
    val titleTr: String,
    val proposedSummaryTr: String,
    val checklistPointsTr: List<String>,
    val status: AiStepStatus,
    val draftPatch: Map<String, Any?> = emptyMap()
)

data class AiProposalPlan(
    val mode: String,
    val targetActionCode: ActionCode,
    val generatedAtLabel: String,
    val clarificationNeeded: Boolean = false,
    val clarificationQuestionTr: String? = null,
    val clarificationTipsTr: List<String> = emptyList(),
    val sections: List<AiSectionCard>
)

data class LiveNewsItem(
    val id: String,
    val badge: String,
    val title: String,
    val dateLabel: String,
    val source: String
)

data class CalendarEventItem(
    val id: String,
    val monthIndex: Int, // 0..11
    val dayOfMonth: Int,
    val title: String,
    val category: String,
    val actionHint: String
)
