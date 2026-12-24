package com.example.presentation

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.core.FirestoreErrorHandler
import com.example.core.NetworkObserver
import com.example.data.repository.AiLogicRepository
import com.example.data.repository.FirestoreRepository
import com.example.data.repository.LocalPreferencesRepository
import com.example.domain.geo.GeoLocations
import com.example.domain.model.*
import com.example.domain.rules.*
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.util.UUID

data class ErasMoveLUiState(
    val uid: String = "",
    val userDisplayName: String = "",
    val userEmail: String = "",
    val darkMode: Boolean = false,
    val localeCode: String = "tr",
    val selectedCountryIso2: String = "TR",
    val isOnline: Boolean = true,
    val activeRoomCode: String = "GREENLAB-2026",
    val profile: InstitutionProfile = DemoData.INITIAL_USER_PROFILE,
    val draft: ProjectPreparationDraft = DemoData.INITIAL_PROJECT_DRAFT,
    val lastSavedAt: String = "Az önce",
    val announcements: List<PartnerAnnouncement> = DemoData.DEMO_ANNOUNCEMENTS,
    val colleagues: List<ColleagueConnection> = DemoData.INITIAL_COLLEAGUES,
    val threads: List<ConversationThread> = DemoData.INITIAL_THREADS,
    val notifications: List<NotificationItem> = DemoData.INITIAL_NOTIFICATIONS,
    val tasks: List<CollaborationTask> = DemoData.INITIAL_TASKS,
    val comments: List<ReviewComment> = DemoData.INITIAL_COMMENTS,
    val versions: List<ProjectVersionSnapshot> = emptyList(),
    val savedProjects: List<SavedProjectItem> = emptyList(),
    val partnershipRequests: List<PartnershipRequestRecord> = emptyList(),
    val studioParticipants: List<WorkspaceParticipant> = listOf(
        WorkspaceParticipant("pt-1", "Elif Yılmaz", "TR", "Coordinator / Koordinatör", 0xFF4F378B),
        WorkspaceParticipant("pt-2", "Marco Rossi", "IT", "Teacher / Öğretmen", 0xFFD95F18),
        WorkspaceParticipant("pt-3", "Elena Puig", "ES", "Teacher / Öğretmen", 0xFF0F766E)
    ),
    val aiProposalPlan: AiProposalPlan? = null,
    val aiBusy: Boolean = false,
    val aiError: String? = null,
    val reviewBusy: Boolean = false,
    val reviewResult: ProjectReviewResult? = null,
    val councilBusy: Boolean = false,
    val councilResult: ExpertCouncilEvaluationResult? = null,
    val cloudStatusMessage: String? = null
)

class ErasMoveLViewModel(
    private val uid: String,
    private val userDisplayName: String,
    private val userEmail: String,
    private val localRepo: LocalPreferencesRepository,
    private val firestoreRepo: FirestoreRepository,
    private val aiRepo: AiLogicRepository,
    private val networkObserver: NetworkObserver
) : ViewModel() {

    private val _uiState = MutableStateFlow(
        ErasMoveLUiState(
            uid = uid,
            userDisplayName = userDisplayName,
            userEmail = userEmail,
            versions = listOf(
                ProjectVersionSnapshot(
                    id = "v-init",
                    label = "Başlangıç Şablonu (KA220-SCH · 2026)",
                    savedAt = "12 Ara 01:15",
                    actionCode = ActionCode.KA220_SCH,
                    summaryNote = "4 ortak ülke, 4 iş paketi ve %100 bütçe dengesi.",
                    snapshotDraft = DemoData.INITIAL_PROJECT_DRAFT
                )
            ),
            savedProjects = listOf(
                SavedProjectItem(
                    id = DemoData.INITIAL_PROJECT_DRAFT.id,
                    title = DemoData.INITIAL_PROJECT_DRAFT.title,
                    actionCode = DemoData.INITIAL_PROJECT_DRAFT.actionCode,
                    durationMonths = DemoData.INITIAL_PROJECT_DRAFT.durationMonths,
                    statusLabel = "Aktif Taslak",
                    summary = DemoData.INITIAL_PROJECT_DRAFT.summary,
                    updatedAt = "Az önce"
                )
            )
        )
    )
    val uiState: StateFlow<ErasMoveLUiState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            networkObserver.isOnline.collect { online ->
                _uiState.update { it.copy(isOnline = online) }
            }
        }
        viewModelScope.launch {
            localRepo.prefsFlow.collect { prefs ->
                val decodedProfile = localRepo.decodeProfile(prefs.profileJson)
                val decodedDraft = localRepo.decodeDraft(prefs.draftJson)
                val decodedSaved = localRepo.decodeSavedProjects(prefs.savedProjectsJson)
                _uiState.update { current ->
                    current.copy(
                        darkMode = prefs.darkMode,
                        localeCode = prefs.localeCode,
                        selectedCountryIso2 = prefs.selectedCountryIso2,
                        activeRoomCode = prefs.activeRoomCode,
                        profile = decodedProfile ?: current.profile,
                        draft = decodedDraft ?: current.draft,
                        savedProjects = if (decodedSaved.isNotEmpty()) decodedSaved else current.savedProjects
                    )
                }
            }
        }
        viewModelScope.launch {
            firestoreRepo.observeAnnouncements(
                uid = uid,
                onError = { err ->
                    _uiState.update {
                        it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                    }
                }
            ).collect { cloudList ->
                val merged = LinkedHashMap<String, PartnerAnnouncement>()
                DemoData.DEMO_ANNOUNCEMENTS.forEach { merged[it.id] = it }
                cloudList.forEach { merged[it.id] = it }
                _uiState.update { it.copy(announcements = merged.values.toList()) }
            }
        }
        viewModelScope.launch {
            firestoreRepo.observeUserProfile(
                uid = uid,
                onError = { err ->
                    _uiState.update {
                        it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                    }
                }
            ).collect { cloudProfile ->
                if (cloudProfile != null) {
                    _uiState.update { state -> state.copy(profile = cloudProfile) }
                    localRepo.saveProfile(cloudProfile)
                }
            }
        }
        viewModelScope.launch {
            firestoreRepo.observeUserProjects(
                uid = uid,
                onError = { err ->
                    _uiState.update {
                        it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                    }
                }
            ).collect { cloudProjects ->
                if (cloudProjects.isNotEmpty()) {
                    val active = cloudProjects.firstOrNull {
                        it.projectId.equals(_uiState.value.activeRoomCode, ignoreCase = true)
                    } ?: cloudProjects.first()
                    val decoded = localRepo.decodeDraft(active.draftJson)
                    val savedList = cloudProjects.map { rec ->
                        SavedProjectItem(
                            id = rec.projectId,
                            title = rec.title,
                            actionCode = rec.actionCode,
                            durationMonths = rec.durationMonths,
                            statusLabel = "Bulut Senkron",
                            summary = rec.summary,
                            updatedAt = rec.updatedAtLabel
                        )
                    }
                    _uiState.update { state ->
                        state.copy(
                            draft = decoded ?: state.draft,
                            savedProjects = (savedList + state.savedProjects).distinctBy { it.id }
                        )
                    }
                }
            }
        }
        observeRoomStreams(_uiState.value.activeRoomCode)
    }

    private var roomCommentsJob: Job? = null
    private var roomTasksJob: Job? = null

    private fun observeRoomStreams(roomId: String) {
        roomCommentsJob?.cancel()
        roomTasksJob?.cancel()
        roomCommentsJob = viewModelScope.launch {
            firestoreRepo.observeRoomComments(
                projectId = roomId,
                onError = { err ->
                    _uiState.update {
                        it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                    }
                }
            ).collect { cloudComments ->
                if (cloudComments.isNotEmpty()) {
                    val merged = (cloudComments + DemoData.INITIAL_COMMENTS).distinctBy { it.id }
                    _uiState.update { it.copy(comments = merged) }
                }
            }
        }
        roomTasksJob = viewModelScope.launch {
            firestoreRepo.observeRoomTasks(
                projectId = roomId,
                onError = { err ->
                    _uiState.update {
                        it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                    }
                }
            ).collect { cloudTasks ->
                if (cloudTasks.isNotEmpty()) {
                    val merged = (cloudTasks + DemoData.INITIAL_TASKS).distinctBy { it.id }
                    _uiState.update { it.copy(tasks = merged) }
                }
            }
        }
    }

    fun toggleDarkMode(enabled: Boolean) {
        _uiState.update { it.copy(darkMode = enabled) }
        viewModelScope.launch { localRepo.setDarkMode(enabled) }
    }

    fun setLocaleCode(code: String) {
        _uiState.update { it.copy(localeCode = code) }
        viewModelScope.launch { localRepo.setLocaleCode(code) }
    }

    fun setSelectedCountry(iso2: String) {
        _uiState.update { it.copy(selectedCountryIso2 = iso2) }
        viewModelScope.launch { localRepo.setSelectedCountry(iso2) }
    }

    private fun nowTimeLabel(): String =
        LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"))

    fun updateDraft(transform: (ProjectPreparationDraft) -> ProjectPreparationDraft) {
        val next = ConsistencyEngine.normalizeProjectDraft(
            ConsistencyEngine.syncLegacyNarrativeFieldsFromOfficial(transform(_uiState.value.draft))
        ).copy(updatedAt = nowTimeLabel())
        _uiState.update { it.copy(draft = next, lastSavedAt = nowTimeLabel()) }
        persistProfileAndDraft(next, _uiState.value.profile)
    }

    fun switchActionTemplate(actionCode: ActionCode, callYear: CallYear = _uiState.value.draft.callYear) {
        val sample = DemoData.SAMPLE_DRAFTS.firstOrNull { it.actionCode == actionCode }
            ?: DemoData.INITIAL_PROJECT_DRAFT
        val next = sample.copy(
            id = "draft-${actionCode.code.lowercase()}-${callYear.year}",
            callYear = callYear,
            actionCode = actionCode,
            partners = sample.partners.ifEmpty { _uiState.value.draft.partners }
        ).let { ConsistencyEngine.normalizeProjectDraft(it) }
        _uiState.update {
            it.copy(
                draft = next,
                lastSavedAt = nowTimeLabel(),
                aiProposalPlan = null,
                reviewResult = null,
                councilResult = null
            )
        }
        persistProfileAndDraft(next, _uiState.value.profile)
    }

    fun changeActionRulesOnly(actionCode: ActionCode, callYear: CallYear) {
        updateDraft { d ->
            val spec = ErasmusRules.getActionRuleSpec(actionCode, callYear)
            val clampedDur = d.durationMonths.coerceIn(spec.minDurationMonths, spec.maxDurationMonths)
            val nextLump = if (spec.budgetModel == BudgetModel.LUMP_SUM && spec.lumpSumTiersEur.isNotEmpty()) {
                if (d.selectedLumpSumEur in spec.lumpSumTiersEur) d.selectedLumpSumEur else spec.lumpSumTiersEur.first()
            } else d.selectedLumpSumEur
            d.copy(
                actionCode = actionCode,
                callYear = callYear,
                durationMonths = clampedDur,
                selectedLumpSumEur = nextLump
            )
        }
    }

    fun updateProfile(newProfile: InstitutionProfile) {
        val resolved = GeoLocations.resolveRealCoordinates(
            countryIso2 = newProfile.countryIso2,
            city = newProfile.city,
            district = newProfile.district,
            institutionName = newProfile.institutionName
        )
        val healed = newProfile.copy(
            city = resolved.city,
            district = resolved.district,
            lon = resolved.lon,
            lat = resolved.lat,
            onboardingCompleted = true
        )
        _uiState.update { it.copy(profile = healed) }
        persistProfileAndDraft(_uiState.value.draft, healed)
    }

    private fun persistProfileAndDraft(draft: ProjectPreparationDraft, profile: InstitutionProfile) {
        viewModelScope.launch {
            localRepo.saveDraft(draft)
            localRepo.saveProfile(profile)
            val profileResult = firestoreRepo.saveUserProfile(
                uid = uid,
                profile = profile,
                fallbackDisplayName = userDisplayName,
                fallbackEmail = userEmail
            )
            profileResult.onFailure { err ->
                _uiState.update {
                    it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                }
            }
            val draftResult = firestoreRepo.saveProjectDraft(
                projectId = _uiState.value.activeRoomCode,
                uid = uid,
                draft = draft,
                draftJson = localRepo.encodeDraft(draft)
            )
            draftResult.onFailure { err ->
                _uiState.update {
                    it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                }
            }
        }
    }

    fun addStudioParticipant(name: String, country: String, role: String) {
        if (name.isBlank()) return
        val palette = listOf(0xFF4F378B, 0xFFD95F18, 0xFF0F766E, 0xFF0369A1, 0xFF9333EA)
        val newPt = WorkspaceParticipant(
            id = "pt-${UUID.randomUUID().toString().take(6)}",
            name = name.trim(),
            country = country,
            role = role,
            colorHex = palette[_uiState.value.studioParticipants.size % palette.size]
        )
        _uiState.update { it.copy(studioParticipants = it.studioParticipants + newPt) }
    }

    fun removeStudioParticipant(id: String) {
        _uiState.update { state ->
            state.copy(studioParticipants = state.studioParticipants.filterNot { it.id == id })
        }
    }

    fun loadSampleDraft(sample: ProjectPreparationDraft) {
        _uiState.update {
            it.copy(
                draft = sample,
                lastSavedAt = nowTimeLabel(),
                aiProposalPlan = null,
                reviewResult = null,
                councilResult = null
            )
        }
        persistProfileAndDraft(sample, _uiState.value.profile)
    }

    fun saveVersionSnapshot(note: String) {
        val d = _uiState.value.draft
        val label = note.trim().ifBlank { "Taslak Kaydı (${d.actionCode.code})" }
        val snap = ProjectVersionSnapshot(
            id = "v-${UUID.randomUUID().toString().take(6)}",
            label = label,
            savedAt = nowTimeLabel(),
            actionCode = d.actionCode,
            summaryNote = "${d.partners.size} ortak · ${d.durationMonths} ay",
            snapshotDraft = d
        )
        val savedItem = SavedProjectItem(
            id = d.id,
            title = d.title,
            actionCode = d.actionCode,
            durationMonths = d.durationMonths,
            statusLabel = "Kayıtlı (%${FormWorkflow.evaluateStepCompleteness(d).overallPct})",
            summary = d.summary,
            updatedAt = nowTimeLabel()
        )
        val updatedSaved = (listOf(savedItem) + _uiState.value.savedProjects.filterNot { it.id == savedItem.id })
        _uiState.update {
            it.copy(
                versions = listOf(snap) + it.versions,
                savedProjects = updatedSaved,
                lastSavedAt = nowTimeLabel()
            )
        }
        viewModelScope.launch {
            localRepo.saveSavedProjects(updatedSaved)
            firestoreRepo.saveProjectVersion(
                projectId = _uiState.value.activeRoomCode,
                uid = uid,
                authorName = _uiState.value.profile.coordinatorName.ifBlank { userDisplayName },
                draft = d,
                draftJson = localRepo.encodeDraft(d),
                snapshot = snap
            ).onFailure { err ->
                _uiState.update {
                    it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                }
            }
        }
        persistProfileAndDraft(d, _uiState.value.profile)
    }

    fun restoreVersionSnapshot(snap: ProjectVersionSnapshot) {
        _uiState.update { it.copy(draft = snap.snapshotDraft, lastSavedAt = nowTimeLabel()) }
        persistProfileAndDraft(snap.snapshotDraft, _uiState.value.profile)
    }

    fun generateAiProposal(userIdea: String, targetAction: ActionCode, bypassClarification: Boolean = false) {
        viewModelScope.launch {
            _uiState.update { it.copy(aiBusy = true, aiError = null) }
            runCatching {
                aiRepo.generate10StepProposal(_uiState.value.draft, userIdea, targetAction, bypassClarification)
            }.onSuccess { plan ->
                _uiState.update { it.copy(aiProposalPlan = plan, aiBusy = false) }
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        aiBusy = false,
                        aiError = err.message ?: "Yapay zekâ taslağı üretilemedi.",
                        aiProposalPlan = ExpertPanelEngine.buildDeterministicProposal(_uiState.value.draft, userIdea, targetAction)
                    )
                }
            }
        }
    }

    fun applyAiSection(sectionKey: FormSectionKey) {
        val plan = _uiState.value.aiProposalPlan ?: return
        val card = plan.sections.firstOrNull { it.sectionKey == sectionKey } ?: return
        applyPatchToDraft(card.draftPatch)
        val updatedSections = plan.sections.map {
            if (it.sectionKey == sectionKey) it.copy(status = AiStepStatus.APPLIED) else it
        }
        _uiState.update { it.copy(aiProposalPlan = plan.copy(sections = updatedSections)) }
    }

    fun applyAllAiSections() {
        val plan = _uiState.value.aiProposalPlan ?: return
        plan.sections.forEach { applyPatchToDraft(it.draftPatch) }
        val updatedSections = plan.sections.map { it.copy(status = AiStepStatus.APPLIED) }
        _uiState.update { it.copy(aiProposalPlan = plan.copy(sections = updatedSections)) }
    }

    fun regenerateSingleAiSection(sectionKey: FormSectionKey, instruction: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(aiBusy = true) }
            val updatedCard = aiRepo.regenerateSingleSection(_uiState.value.draft, sectionKey, instruction)
            val existingPlan = _uiState.value.aiProposalPlan
                ?: ExpertPanelEngine.buildDeterministicProposal(_uiState.value.draft, _uiState.value.draft.title, _uiState.value.draft.actionCode)
            val updatedSections = existingPlan.sections.map {
                if (it.sectionKey == sectionKey) updatedCard else it
            }
            _uiState.update {
                it.copy(
                    aiBusy = false,
                    aiProposalPlan = existingPlan.copy(sections = updatedSections)
                )
            }
        }
    }

    private fun applyPatchToDraft(patch: Map<String, Any?>) {
        if (patch.isEmpty()) return
        updateDraft { d ->
            d.copy(
                title = (patch["title"] as? String) ?: d.title,
                titleEn = (patch["titleEn"] as? String) ?: d.titleEn,
                summary = (patch["summary"] as? String) ?: d.summary,
                summaryEn = (patch["summaryEn"] as? String) ?: d.summaryEn,
                needsAnalysis = (patch["needsAnalysis"] as? String) ?: d.needsAnalysis,
                objectives = (patch["objectives"] as? String) ?: d.objectives,
                smartIndicators = (patch["smartIndicators"] as? String) ?: d.smartIndicators,
                activitiesAndMethodology = (patch["activitiesAndMethodology"] as? String) ?: d.activitiesAndMethodology,
                disseminationPlan = (patch["disseminationPlan"] as? String) ?: d.disseminationPlan,
                sustainabilityPlan = (patch["sustainabilityPlan"] as? String) ?: d.sustainabilityPlan,
                budgetJustification = (patch["budgetJustification"] as? String) ?: d.budgetJustification,
                cooperationGovernance = (patch["cooperationGovernance"] as? String) ?: d.cooperationGovernance
            )
        }
    }

    fun runStrategyReview() {
        viewModelScope.launch {
            _uiState.update { it.copy(reviewBusy = true) }
            val res = aiRepo.reviewProjectStrategy(_uiState.value.draft)
            _uiState.update { it.copy(reviewBusy = false, reviewResult = res) }
        }
    }

    fun run10ExpertCouncil() {
        viewModelScope.launch {
            _uiState.update { it.copy(councilBusy = true) }
            val res = aiRepo.evaluateWith10Experts(_uiState.value.draft)
            _uiState.update { it.copy(councilBusy = false, councilResult = res) }
        }
    }

    fun applyCouncilAutoEnhancements() {
        val c = _uiState.value.councilResult ?: return
        updateDraft { d ->
            d.copy(
                title = c.autoEnhancedTitle ?: d.title,
                summary = c.autoEnhancedSummary ?: d.summary,
                needsAnalysis = c.autoEnhancedNeedsAnalysis ?: d.needsAnalysis,
                objectives = c.autoEnhancedObjectives ?: d.objectives,
                sustainabilityPlan = c.autoEnhancedSustainability ?: d.sustainabilityPlan
            )
        }
    }

    fun publishAnnouncement(
        actionCode: ActionCode,
        callYear: CallYear,
        type: AnnouncementType,
        topicTag: String,
        title: String,
        summary: String,
        seekingPartnersCount: Int,
        durationMonths: Int,
        institutionName: String,
        countryIso2: String,
        city: String,
        district: String?,
        lon: Double,
        lat: Double,
        syncToProfile: Boolean
    ): PartnerAnnouncement {
        val p = _uiState.value.profile
        val ann = PartnerAnnouncement(
            id = "ann-${UUID.randomUUID().toString().take(8)}",
            isDemoData = false,
            ownerUid = uid,
            institutionId = uid,
            institutionName = institutionName.ifBlank { p.institutionName },
            oid = p.oid,
            accredited = p.accredited,
            countryIso2 = countryIso2,
            city = city,
            district = district?.takeIf { it.isNotBlank() },
            lon = lon,
            lat = lat,
            actionCode = actionCode,
            callYear = callYear,
            announcementType = type,
            partnerSearchStatus = PartnerSearchStatus.OPEN,
            topicTag = topicTag,
            title = title.trim(),
            summary = summary.trim(),
            targetAgeRange = _uiState.value.draft.targetAgeGroup,
            studentStaffRatio = "Kurum Ekibi",
            languages = listOf(countryIso2, "EN"),
            completedErasmusCount = 1,
            seekingPartnersCount = seekingPartnersCount,
            durationMonths = durationMonths,
            contactPerson = p.coordinatorName,
            contactRole = p.coordinatorTitle,
            contactEmail = p.coordinatorEmail,
            contactPhone = "",
            addressAndWeb = "${district?.let { "$it, " } ?: ""}$city, $countryIso2",
            publishedLabelTr = "Yeni Yayın · ${callYear.year} Çağrısı"
        )
        _uiState.update { it.copy(announcements = listOf(ann) + it.announcements) }
        if (syncToProfile) {
            updateProfile(p.copy(institutionName = ann.institutionName, countryIso2 = countryIso2, city = city, district = district, lon = lon, lat = lat))
        }
        viewModelScope.launch {
            firestoreRepo.publishAnnouncement(
                uid = uid,
                authorName = p.coordinatorName.ifBlank { userDisplayName },
                ann = ann
            ).onFailure { err ->
                _uiState.update {
                    it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                }
            }
        }
        return ann
    }

    fun sendPartnershipRequest(ann: PartnerAnnouncement, note: String) {
        val cleanNote = note.trim().ifBlank {
            "${_uiState.value.profile.institutionName} olarak '${ann.title}' ilanı için ortaklık görüşmesi başlatmak istiyoruz."
        }
        val req = PartnershipRequestRecord(
            id = "req-${UUID.randomUUID().toString().take(8)}",
            announcementId = ann.id,
            targetInstitution = ann.institutionName,
            targetCountry = ann.countryIso2,
            message = cleanNote,
            sentAt = nowTimeLabel(),
            status = "pending"
        )
        val msgId = "m-${UUID.randomUUID().toString().take(6)}"
        val threadId = "th-${ann.id}"
        val newThread = ConversationThread(
            id = threadId,
            title = "${ann.contactPerson.ifBlank { ann.institutionName }} · ${ann.institutionName}",
            type = "direct",
            actionBadge = ann.actionCode,
            participantsLabel = "${ann.city}, ${ann.countryIso2}",
            unreadCount = 0,
            messages = listOf(
                ThreadMessage(
                    id = msgId,
                    sender = _uiState.value.profile.coordinatorName,
                    senderCountry = _uiState.value.profile.countryIso2,
                    timestamp = nowTimeLabel(),
                    text = cleanNote
                )
            )
        )
        val notif = NotificationItem(
            id = "n-${UUID.randomUUID().toString().take(6)}",
            category = "partnership",
            title = "Ortaklık İsteği Gönderildi: ${ann.institutionName}",
            body = "${ann.city} (${ann.countryIso2}) ile yeni mesaj odası açıldı.",
            timestamp = nowTimeLabel(),
            read = false,
            routeTarget = "messages"
        )
        _uiState.update { state ->
            val existsThread = state.threads.any { it.id == newThread.id }
            state.copy(
                partnershipRequests = listOf(req) + state.partnershipRequests,
                threads = if (existsThread) state.threads else listOf(newThread) + state.threads,
                notifications = listOf(notif) + state.notifications
            )
        }
        val profile = _uiState.value.profile
        viewModelScope.launch {
            firestoreRepo.sendPartnershipConversation(
                uid = uid,
                senderName = profile.coordinatorName.ifBlank { userDisplayName },
                senderCountry = profile.countryIso2,
                ann = ann,
                note = cleanNote,
                threadId = threadId,
                messageId = msgId
            ).onFailure { err ->
                _uiState.update {
                    it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                }
            }
        }
    }

    fun inviteColleague(name: String, countryIso2: String, institution: String, city: String, roleTitle: String) {
        if (name.isBlank() || institution.isBlank()) return
        val item = ColleagueConnection(
            id = "c-${UUID.randomUUID().toString().take(6)}",
            name = name.trim(),
            countryIso2 = countryIso2.uppercase(),
            institution = institution.trim(),
            city = city.trim().ifBlank { countryIso2 },
            roleTitle = roleTitle.trim().ifBlank { "Koordinatör" },
            availability = "ready",
            relationStatus = "pending_outgoing"
        )
        _uiState.update { it.copy(colleagues = listOf(item) + it.colleagues) }
    }

    fun acceptColleague(id: String) {
        _uiState.update { state ->
            state.copy(colleagues = state.colleagues.map {
                if (it.id == id) it.copy(relationStatus = "connected") else it
            })
        }
    }

    fun removeColleague(id: String) {
        _uiState.update { state ->
            state.copy(colleagues = state.colleagues.filterNot { it.id == id })
        }
    }

    fun sendMessage(threadId: String, text: String) {
        val clean = text.trim()
        if (clean.isBlank()) return
        val p = _uiState.value.profile
        val msg = ThreadMessage(
            id = "m-${UUID.randomUUID().toString().take(6)}",
            sender = p.coordinatorName,
            senderCountry = p.countryIso2,
            timestamp = nowTimeLabel(),
            text = clean
        )
        val targetThread = _uiState.value.threads.firstOrNull { it.id == threadId }
        _uiState.update { state ->
            state.copy(threads = state.threads.map { th ->
                if (th.id == threadId) th.copy(unreadCount = 0, messages = th.messages + msg) else th
            })
        }
        if (targetThread != null) {
            viewModelScope.launch {
                firestoreRepo.sendConversationMessage(
                    uid = uid,
                    senderName = p.coordinatorName.ifBlank { userDisplayName },
                    senderCountry = p.countryIso2,
                    thread = targetThread,
                    msg = msg
                ).onFailure { err ->
                    _uiState.update {
                        it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                    }
                }
            }
        }
    }

    fun markThreadRead(threadId: String) {
        _uiState.update { state ->
            state.copy(threads = state.threads.map {
                if (it.id == threadId) it.copy(unreadCount = 0) else it
            })
        }
    }

    fun markNotificationRead(id: String) {
        _uiState.update { state ->
            state.copy(notifications = state.notifications.map {
                if (it.id == id) it.copy(read = true) else it
            })
        }
    }

    fun markAllNotificationsRead() {
        _uiState.update { state ->
            state.copy(notifications = state.notifications.map { it.copy(read = true) })
        }
    }

    fun joinRoom(roomCode: String) {
        val clean = roomCode.trim().uppercase().ifBlank { "GREENLAB-2026" }
        _uiState.update { it.copy(activeRoomCode = clean) }
        viewModelScope.launch { localRepo.setActiveRoomCode(clean) }
        observeRoomStreams(clean)
    }

    fun addTask(title: String, assignee: String, countryIso2: String, dueLabel: String) {
        if (title.isBlank()) return
        val task = CollaborationTask(
            id = "t-${UUID.randomUUID().toString().take(6)}",
            title = title.trim(),
            assignee = assignee.ifBlank { _uiState.value.profile.coordinatorName },
            countryIso2 = countryIso2,
            dueLabel = dueLabel.ifBlank { "2027" },
            status = "todo"
        )
        _uiState.update { it.copy(tasks = listOf(task) + it.tasks) }
        val currentDraft = _uiState.value.draft
        val currentRoom = _uiState.value.activeRoomCode
        viewModelScope.launch {
            firestoreRepo.addRoomTask(
                projectId = currentRoom,
                uid = uid,
                draft = currentDraft,
                draftJson = localRepo.encodeDraft(currentDraft),
                task = task
            ).onFailure { err ->
                _uiState.update {
                    it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                }
            }
        }
    }

    fun cycleTaskStatus(taskId: String) {
        val current = _uiState.value.tasks.firstOrNull { it.id == taskId } ?: return
        val next = when (current.status) {
            "todo" -> "in_progress"
            "in_progress" -> "done"
            else -> "todo"
        }
        _uiState.update { state ->
            state.copy(tasks = state.tasks.map { if (it.id == taskId) it.copy(status = next) else it })
        }
        viewModelScope.launch {
            firestoreRepo.updateRoomTaskStatus(_uiState.value.activeRoomCode, taskId, next)
                .onFailure { err ->
                    _uiState.update {
                        it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                    }
                }
        }
    }

    fun addComment(sectionLabel: String, text: String) {
        if (text.isBlank()) return
        val p = _uiState.value.profile
        val comment = ReviewComment(
            id = "cm-${UUID.randomUUID().toString().take(6)}",
            sectionLabel = sectionLabel,
            author = p.coordinatorName,
            authorCountry = p.countryIso2,
            timestamp = nowTimeLabel(),
            text = text.trim()
        )
        _uiState.update { it.copy(comments = listOf(comment) + it.comments) }
        val currentDraft = _uiState.value.draft
        val currentRoom = _uiState.value.activeRoomCode
        viewModelScope.launch {
            firestoreRepo.addRoomComment(
                projectId = currentRoom,
                uid = uid,
                draft = currentDraft,
                draftJson = localRepo.encodeDraft(currentDraft),
                comment = comment
            ).onFailure { err ->
                _uiState.update {
                    it.copy(cloudStatusMessage = FirestoreErrorHandler.toUserMessage(err, it.localeCode == "tr"))
                }
            }
        }
    }

    fun clearCloudStatus() {
        _uiState.update { it.copy(cloudStatusMessage = null) }
    }

    fun resetAllData() {
        val defaultDraft = DemoData.INITIAL_PROJECT_DRAFT
        val defaultProfile = DemoData.INITIAL_USER_PROFILE
        _uiState.update {
            it.copy(
                draft = defaultDraft,
                profile = defaultProfile,
                announcements = DemoData.DEMO_ANNOUNCEMENTS,
                colleagues = DemoData.INITIAL_COLLEAGUES,
                threads = DemoData.INITIAL_THREADS,
                notifications = DemoData.INITIAL_NOTIFICATIONS,
                tasks = DemoData.INITIAL_TASKS,
                comments = DemoData.INITIAL_COMMENTS,
                aiProposalPlan = null,
                reviewResult = null,
                councilResult = null
            )
        }
        viewModelScope.launch {
            localRepo.clearAllLocalData()
            firestoreRepo.saveUserProfile(uid, defaultProfile, userDisplayName, userEmail)
        }
    }

    override fun onCleared() {
        networkObserver.unregister()
        super.onCleared()
    }

    class Factory(
        private val context: Context,
        private val uid: String,
        private val displayName: String,
        private val email: String
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            val appCtx = context.applicationContext
            return ErasMoveLViewModel(
                uid = uid,
                userDisplayName = displayName,
                userEmail = email,
                localRepo = LocalPreferencesRepository(appCtx),
                firestoreRepo = FirestoreRepository(appCtx),
                aiRepo = AiLogicRepository(),
                networkObserver = NetworkObserver(appCtx)
            ) as T
        }
    }
}
