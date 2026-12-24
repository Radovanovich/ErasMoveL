package com.example.data.repository

import android.content.Context
import android.util.Log
import com.example.R
import com.example.domain.model.*
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.MetadataChanges
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import java.text.SimpleDateFormat
import java.util.Locale

private const val TAG = "FirestoreRepository"
private val EMAIL_REGEX = Regex("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$")
private val COUNTRY_ISO2_REGEX = Regex("^[A-Z]{2}$")
private val VALID_ACTION_CODES = setOf(
    "KA122-SCH", "KA122-ADU", "KA121-VET",
    "KA210-SCH", "KA210-ADU", "KA210-YOU",
    "KA220-SCH"
)

data class CloudProjectRecord(
    val projectId: String,
    val title: String,
    val actionCode: ActionCode,
    val callYear: CallYear,
    val durationMonths: Int,
    val draftJson: String?,
    val summary: String,
    val updatedAtLabel: String
)

class FirestoreRepository(private val appContext: Context) {

    private val db: FirebaseFirestore by lazy {
        val dbId = appContext.getString(R.string.firestore_database_id)
        FirebaseFirestore.getInstance(dbId)
    }

    private fun sanitizeId(raw: String, fallback: String): String =
        raw.trim().replace(Regex("[^a-zA-Z0-9_\\-]"), "_").take(128).ifBlank { fallback }

    private fun validEmailOrEmpty(raw: String): String {
        val trimmed = raw.trim().take(254)
        return if (EMAIL_REGEX.matches(trimmed)) trimmed else ""
    }

    private fun validCountryIso2(raw: String): String {
        val upper = raw.trim().uppercase()
        return if (COUNTRY_ISO2_REGEX.matches(upper)) upper else "TR"
    }

    private fun validActionCode(code: String): String =
        if (code in VALID_ACTION_CODES) code else "KA220-SCH"

    private fun validCallYear(year: Int): Int = if (year == 2027) 2027 else 2026

    private fun formatTimestamp(ts: Any?): String {
        val timestamp = ts as? Timestamp ?: return "Az önce"
        return runCatching {
            SimpleDateFormat("HH:mm", Locale.getDefault()).format(timestamp.toDate())
        }.getOrDefault("Az önce")
    }

    // -------------------------------------------------------------------------
    // 1. User Profile (/users/{uid})
    // -------------------------------------------------------------------------

    fun observeUserProfile(
        uid: String,
        onError: (Throwable) -> Unit = {}
    ): Flow<InstitutionProfile?> {
        if (uid.isBlank()) return emptyFlow()
        val safeUid = sanitizeId(uid, uid)
        return db.collection("users").document(safeUid)
            .snapshots()
            .map { snap ->
                val d = snap.data ?: return@map null
                @Suppress("UNCHECKED_CAST")
                val coords = d["coordinates"] as? List<Any?>
                val lon = (coords?.getOrNull(0) as? Number)?.toDouble()
                    ?: (d["lon"] as? Number)?.toDouble()
                    ?: 32.8597
                val lat = (coords?.getOrNull(1) as? Number)?.toDouble()
                    ?: (d["lat"] as? Number)?.toDouble()
                    ?: 39.9334
                @Suppress("UNCHECKED_CAST")
                val rawActions = d["targetActions"] as? List<String> ?: emptyList()
                val actions = rawActions.map { ActionCode.fromCode(it) }
                    .ifEmpty { listOf(ActionCode.KA220_SCH) }
                InstitutionProfile(
                    institutionName = (d["institutionName"] as? String).orEmpty().ifBlank { "Erasmus+ Kurumu" },
                    oid = (d["oid"] as? String).orEmpty(),
                    countryIso2 = validCountryIso2((d["countryIso2"] as? String).orEmpty()),
                    city = (d["city"] as? String).orEmpty().ifBlank { "Ankara" },
                    district = (d["district"] as? String)?.takeIf { it.isNotBlank() },
                    lon = lon,
                    lat = lat,
                    institutionType = (d["institutionType"] as? String).orEmpty().ifBlank { "Okul / Eğitim Kurumu" },
                    coordinatorName = (d["displayName"] as? String).orEmpty().ifBlank { "Koordinatör" },
                    coordinatorTitle = (d["coordinatorTitle"] as? String).orEmpty().ifBlank { "Erasmus+ Koordinatörü" },
                    coordinatorEmail = (d["email"] as? String).orEmpty(),
                    targetActions = actions,
                    accredited = d["accredited"] as? Boolean ?: false,
                    onboardingCompleted = d["onboardingCompleted"] as? Boolean ?: true
                )
            }
            .catch { err ->
                if (err is CancellationException) throw err
                Log.w(TAG, "observeUserProfile failed", err)
                onError(err)
            }
    }

    suspend fun saveUserProfile(
        uid: String,
        profile: InstitutionProfile,
        fallbackDisplayName: String,
        fallbackEmail: String
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeUid = sanitizeId(uid, uid)
            val docRef = db.collection("users").document(safeUid)
            val snap = docRef.get().await()
            val displayName = profile.coordinatorName.trim().ifBlank { fallbackDisplayName }.ifBlank { "Koordinatör" }.take(120)
            val email = validEmailOrEmpty(profile.coordinatorEmail.ifBlank { fallbackEmail })
            val institutionName = profile.institutionName.trim().ifBlank { "Erasmus+ Kurumu" }.take(200)
            val updateMap = mutableMapOf<String, Any>(
                "displayName" to displayName,
                "email" to email,
                "institutionName" to institutionName,
                "oid" to profile.oid.trim().take(40),
                "countryIso2" to validCountryIso2(profile.countryIso2),
                "city" to profile.city.trim().take(120),
                "coordinates" to listOf(profile.lon.coerceIn(-180.0, 180.0), profile.lat.coerceIn(-90.0, 90.0)),
                "institutionType" to profile.institutionType.trim().take(160),
                "coordinatorTitle" to profile.coordinatorTitle.trim().take(160),
                "accredited" to profile.accredited,
                "targetActions" to profile.targetActions.map { it.code }.take(10),
                "onboardingCompleted" to profile.onboardingCompleted,
                "updatedAt" to FieldValue.serverTimestamp()
            )
            profile.district?.trim()?.take(120)?.let { updateMap["district"] = it }

            if (snap.exists()) {
                docRef.update(updateMap).await()
            } else {
                val createMap = updateMap + mapOf(
                    "uid" to safeUid,
                    "createdAt" to FieldValue.serverTimestamp()
                )
                docRef.set(createMap).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "saveUserProfile failed", e)
            Result.failure(e)
        }
    }

    // -------------------------------------------------------------------------
    // 2. Announcements (/announcements/{announcementId})
    // -------------------------------------------------------------------------

    fun observeAnnouncements(
        uid: String,
        onError: (Throwable) -> Unit = {}
    ): Flow<List<PartnerAnnouncement>> {
        if (uid.isBlank()) return emptyFlow()
        return db.collection("announcements")
            .whereIn("partnerSearchStatus", listOf("open", "reviewing", "closed"))
            .snapshots()
            .map { snap -> snap.documents.mapNotNull { docToAnnouncement(it.id, it.data) } }
            .catch { err ->
                if (err is CancellationException) throw err
                Log.w(TAG, "observeAnnouncements failed", err)
                onError(err)
            }
    }

    suspend fun publishAnnouncement(
        uid: String,
        authorName: String,
        ann: PartnerAnnouncement
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeId = sanitizeId(ann.id, "ann-${System.currentTimeMillis()}")
            val payload = mutableMapOf<String, Any>(
                "authorUid" to uid,
                "authorName" to authorName.trim().ifBlank { ann.contactPerson }.ifBlank { "Koordinatör" }.take(120),
                "institutionId" to ann.institutionId.trim().take(120),
                "institutionName" to ann.institutionName.trim().ifBlank { "Erasmus+ Kurumu" }.take(200),
                "oid" to ann.oid.trim().ifBlank { "E10000000" }.take(40),
                "accredited" to ann.accredited,
                "countryIso2" to validCountryIso2(ann.countryIso2),
                "city" to ann.city.trim().ifBlank { "Ankara" }.take(120),
                "coordinates" to listOf(ann.lon.coerceIn(-180.0, 180.0), ann.lat.coerceIn(-90.0, 90.0)),
                "actionCode" to validActionCode(ann.actionCode.code),
                "callYear" to validCallYear(ann.callYear.year),
                "announcementType" to ann.announcementType.id,
                "partnerSearchStatus" to ann.partnerSearchStatus.id,
                "title" to ann.title.trim().ifBlank { "Erasmus+ Ortaklık İlanı" }.take(200),
                "summary" to ann.summary.trim().ifBlank { "Ortaklık araması başlatıldı." }.take(2000),
                "targetAgeRange" to ann.targetAgeRange.trim().take(100),
                "studentStaffRatio" to ann.studentStaffRatio.trim().take(100),
                "languages" to ann.languages.take(15),
                "completedErasmusCount" to ann.completedErasmusCount.coerceIn(0, 1000),
                "seekingPartnersCount" to ann.seekingPartnersCount.coerceIn(1, 50),
                "durationMonths" to ann.durationMonths.coerceIn(1, 60),
                "contactPerson" to ann.contactPerson.trim().take(120),
                "contactRole" to ann.contactRole.trim().take(120),
                "contactEmail" to validEmailOrEmpty(ann.contactEmail),
                "contactPhone" to ann.contactPhone.trim().take(50),
                "addressAndWeb" to ann.addressAndWeb.trim().take(300),
                "publishedLabelTr" to ann.publishedLabelTr.trim().take(80),
                "isDemoData" to ann.isDemoData,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            ann.district?.trim()?.take(120)?.let { payload["district"] = it }
            ann.topicTag.trim().take(120).takeIf { it.isNotEmpty() }?.let { payload["topicTag"] = it }

            db.collection("announcements").document(safeId).set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "publishAnnouncement failed", e)
            Result.failure(e)
        }
    }

    // -------------------------------------------------------------------------
    // 3. Collaborative Projects (/projects/{projectId}) + Comments / Tasks / Versions
    // -------------------------------------------------------------------------

    private fun buildProjectDraftMap(draft: ProjectPreparationDraft, draftJson: String): Map<String, Any> = mapOf(
        "id" to draft.id,
        "title" to draft.title.take(240),
        "titleEn" to draft.titleEn.take(240),
        "acronym" to draft.acronym.take(60),
        "actionCode" to validActionCode(draft.actionCode.code),
        "callYear" to validCallYear(draft.callYear.year),
        "durationMonths" to draft.durationMonths.coerceIn(1, 60),
        "summary" to draft.summary.take(2000),
        "needsAnalysis" to draft.needsAnalysis.take(2000),
        "objectives" to draft.objectives.take(2000),
        "payloadJson" to draftJson
    )

    private suspend fun ensureProjectRoomExists(
        projectId: String,
        uid: String,
        draft: ProjectPreparationDraft,
        draftJson: String
    ) {
        val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
        val docRef = db.collection("projects").document(safeProjectId)
        val existing = runCatching { docRef.get().await() }.getOrNull()
        if (existing != null && existing.exists()) {
            return
        }
        val payload = mapOf<String, Any>(
            "ownerUid" to uid,
            "memberUids" to listOf(uid),
            "title" to draft.title.trim().ifBlank { "Erasmus+ Projesi" }.take(240),
            "actionCode" to validActionCode(draft.actionCode.code),
            "callYear" to validCallYear(draft.callYear.year),
            "durationMonths" to draft.durationMonths.coerceIn(1, 60),
            "draft" to buildProjectDraftMap(draft, draftJson),
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp(),
            "updatedByUid" to uid
        )
        docRef.set(payload).await()
    }

    fun observeUserProjects(
        uid: String,
        onError: (Throwable) -> Unit = {}
    ): Flow<List<CloudProjectRecord>> {
        if (uid.isBlank()) return emptyFlow()
        return db.collection("projects")
            .whereArrayContains("memberUids", uid)
            .snapshots()
            .map { snap ->
                snap.documents.mapNotNull { doc ->
                    val d = doc.data ?: return@mapNotNull null
                    @Suppress("UNCHECKED_CAST")
                    val draftMap = d["draft"] as? Map<String, Any?>
                    val draftJson = draftMap?.get("payloadJson") as? String
                    CloudProjectRecord(
                        projectId = doc.id,
                        title = (d["title"] as? String).orEmpty().ifBlank { doc.id },
                        actionCode = ActionCode.fromCode(d["actionCode"] as? String),
                        callYear = CallYear.fromInt((d["callYear"] as? Number)?.toInt() ?: 2026),
                        durationMonths = (d["durationMonths"] as? Number)?.toInt() ?: 12,
                        draftJson = draftJson,
                        summary = (draftMap?.get("summary") as? String).orEmpty(),
                        updatedAtLabel = formatTimestamp(d["updatedAt"])
                    )
                }
            }
            .catch { err ->
                if (err is CancellationException) throw err
                Log.w(TAG, "observeUserProjects failed", err)
                onError(err)
            }
    }

    suspend fun saveProjectDraft(
        projectId: String,
        uid: String,
        draft: ProjectPreparationDraft,
        draftJson: String
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
            val docRef = db.collection("projects").document(safeProjectId)
            val snap = runCatching { docRef.get().await() }.getOrNull()
            val draftMap = buildProjectDraftMap(draft, draftJson)
            if (snap != null && snap.exists()) {
                val updateMap = mapOf<String, Any>(
                    "title" to draft.title.trim().ifBlank { "Erasmus+ Projesi" }.take(240),
                    "actionCode" to validActionCode(draft.actionCode.code),
                    "callYear" to validCallYear(draft.callYear.year),
                    "durationMonths" to draft.durationMonths.coerceIn(1, 60),
                    "draft" to draftMap,
                    "updatedAt" to FieldValue.serverTimestamp(),
                    "updatedByUid" to uid
                )
                docRef.update(updateMap).await()
            } else {
                val createMap = mapOf<String, Any>(
                    "ownerUid" to uid,
                    "memberUids" to listOf(uid),
                    "title" to draft.title.trim().ifBlank { "Erasmus+ Projesi" }.take(240),
                    "actionCode" to validActionCode(draft.actionCode.code),
                    "callYear" to validCallYear(draft.callYear.year),
                    "durationMonths" to draft.durationMonths.coerceIn(1, 60),
                    "draft" to draftMap,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp(),
                    "updatedByUid" to uid
                )
                docRef.set(createMap).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "saveProjectDraft failed", e)
            Result.failure(e)
        }
    }

    fun observeRoomComments(
        projectId: String,
        onError: (Throwable) -> Unit = {}
    ): Flow<List<ReviewComment>> {
        val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
        return db.collection("projects").document(safeProjectId)
            .collection("comments")
            .snapshots(MetadataChanges.EXCLUDE)
            .map { snap ->
                snap.documents.mapNotNull { doc ->
                    val d = doc.data ?: return@mapNotNull null
                    ReviewComment(
                        id = doc.id,
                        sectionLabel = (d["sectionLabel"] as? String).orEmpty().ifBlank { "Genel" },
                        author = (d["author"] as? String).orEmpty().ifBlank { "Koordinatör" },
                        authorCountry = validCountryIso2((d["countryIso2"] as? String).orEmpty()),
                        timestamp = formatTimestamp(doc.get("createdAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)),
                        text = (d["text"] as? String).orEmpty()
                    )
                }
            }
            .catch { err ->
                if (err is CancellationException) throw err
                Log.w(TAG, "observeRoomComments failed for $safeProjectId", err)
                onError(err)
            }
    }

    fun observeRoomTasks(
        projectId: String,
        onError: (Throwable) -> Unit = {}
    ): Flow<List<CollaborationTask>> {
        val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
        return db.collection("projects").document(safeProjectId)
            .collection("tasks")
            .snapshots()
            .map { snap ->
                snap.documents.mapNotNull { doc ->
                    val d = doc.data ?: return@mapNotNull null
                    val title = d["title"] as? String ?: return@mapNotNull null
                    val completed = d["completed"] as? Boolean ?: false
                    CollaborationTask(
                        id = doc.id,
                        title = title,
                        assignee = (d["assignee"] as? String).orEmpty().ifBlank { "Atanmamış" },
                        countryIso2 = validCountryIso2((d["countryIso2"] as? String).orEmpty()),
                        dueLabel = (d["dueLabel"] as? String).orEmpty().ifBlank { "2027" },
                        status = if (completed) "done" else "todo"
                    )
                }
            }
            .catch { err ->
                if (err is CancellationException) throw err
                Log.w(TAG, "observeRoomTasks failed for $safeProjectId", err)
                onError(err)
            }
    }

    suspend fun addRoomTask(
        projectId: String,
        uid: String,
        draft: ProjectPreparationDraft,
        draftJson: String,
        task: CollaborationTask
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
            val safeTaskId = sanitizeId(task.id, "t-${System.currentTimeMillis()}")
            ensureProjectRoomExists(safeProjectId, uid, draft, draftJson)
            val payload = mapOf<String, Any>(
                "title" to task.title.trim().ifBlank { "Görev" }.take(240),
                "assignee" to task.assignee.trim().take(120),
                "countryIso2" to validCountryIso2(task.countryIso2),
                "dueLabel" to task.dueLabel.trim().take(80),
                "completed" to (task.status == "done"),
                "createdByUid" to uid,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            db.collection("projects").document(safeProjectId)
                .collection("tasks").document(safeTaskId)
                .set(payload)
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "addRoomTask failed", e)
            Result.failure(e)
        }
    }

    suspend fun updateRoomTaskStatus(
        projectId: String,
        taskId: String,
        nextStatus: String
    ): Result<Unit> {
        return try {
            val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
            val safeTaskId = sanitizeId(taskId, taskId)
            val docRef = db.collection("projects").document(safeProjectId)
                .collection("tasks").document(safeTaskId)
            val snap = docRef.get().await()
            if (snap.exists()) {
                docRef.update(
                    mapOf(
                        "completed" to (nextStatus == "done"),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "updateRoomTaskStatus failed", e)
            Result.failure(e)
        }
    }

    suspend fun addRoomComment(
        projectId: String,
        uid: String,
        draft: ProjectPreparationDraft,
        draftJson: String,
        comment: ReviewComment
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
            val safeCommentId = sanitizeId(comment.id, "cm-${System.currentTimeMillis()}")
            ensureProjectRoomExists(safeProjectId, uid, draft, draftJson)
            val payload = mapOf<String, Any>(
                "authorUid" to uid,
                "author" to comment.author.trim().take(120),
                "countryIso2" to validCountryIso2(comment.authorCountry),
                "sectionLabel" to comment.sectionLabel.trim().ifBlank { "Genel" }.take(120),
                "text" to comment.text.trim().ifBlank { "Not" }.take(2000),
                "createdAt" to FieldValue.serverTimestamp()
            )
            db.collection("projects").document(safeProjectId)
                .collection("comments").document(safeCommentId)
                .set(payload)
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "addRoomComment failed", e)
            Result.failure(e)
        }
    }

    suspend fun saveProjectVersion(
        projectId: String,
        uid: String,
        authorName: String,
        draft: ProjectPreparationDraft,
        draftJson: String,
        snapshot: ProjectVersionSnapshot
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeProjectId = sanitizeId(projectId, "GREENLAB-2026")
            val safeVersionId = sanitizeId(snapshot.id, "v-${System.currentTimeMillis()}")
            ensureProjectRoomExists(safeProjectId, uid, draft, draftJson)
            val payload = mapOf<String, Any>(
                "versionLabel" to snapshot.label.trim().ifBlank { "Taslak Kaydı" }.take(120),
                "authorUid" to uid,
                "author" to authorName.trim().take(160),
                "note" to snapshot.summaryNote.trim().ifBlank { "Versiyon kaydı" }.take(1000),
                "actionCode" to validActionCode(snapshot.actionCode.code),
                "callYear" to validCallYear(draft.callYear.year),
                "draftSnapshot" to buildProjectDraftMap(draft, draftJson),
                "createdAt" to FieldValue.serverTimestamp()
            )
            db.collection("projects").document(safeProjectId)
                .collection("versions").document(safeVersionId)
                .set(payload)
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "saveProjectVersion failed", e)
            Result.failure(e)
        }
    }

    // -------------------------------------------------------------------------
    // 4. Conversations & Messages (/conversations/{threadId}/messages/{messageId})
    // -------------------------------------------------------------------------

    suspend fun sendPartnershipConversation(
        uid: String,
        senderName: String,
        senderCountry: String,
        ann: PartnerAnnouncement,
        note: String,
        threadId: String,
        messageId: String
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeThreadId = sanitizeId(threadId, "th-${System.currentTimeMillis()}")
            val safeMessageId = sanitizeId(messageId, "m-${System.currentTimeMillis()}")
            val convRef = db.collection("conversations").document(safeThreadId)
            val existing = runCatching { convRef.get().await() }.getOrNull()
            val participants = buildList {
                add(uid)
                val targetOwner = ann.ownerUid?.takeIf { it.isNotBlank() && it != uid }
                if (targetOwner != null) add(targetOwner)
            }
            val cleanNote = note.trim().ifBlank { "Ortaklık görüşmesi talebi." }
            if (existing == null || !existing.exists()) {
                val convPayload = mapOf<String, Any>(
                    "participantUids" to participants,
                    "title" to "${ann.contactPerson.ifBlank { ann.institutionName }} · ${ann.institutionName}".take(200),
                    "type" to "direct",
                    "actionBadge" to validActionCode(ann.actionCode.code),
                    "participantsLabel" to "${ann.city}, ${ann.countryIso2}".take(400),
                    "lastMessageText" to cleanNote.take(1000),
                    "createdBy" to uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                convRef.set(convPayload).await()
            } else {
                convRef.update(
                    mapOf(
                        "lastMessageText" to cleanNote.take(1000),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            val msgPayload = mapOf<String, Any>(
                "senderUid" to uid,
                "senderName" to senderName.trim().take(120),
                "senderCountry" to validCountryIso2(senderCountry),
                "text" to cleanNote.take(4000),
                "createdAt" to FieldValue.serverTimestamp()
            )
            convRef.collection("messages").document(safeMessageId).set(msgPayload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "sendPartnershipConversation failed", e)
            Result.failure(e)
        }
    }

    suspend fun sendConversationMessage(
        uid: String,
        senderName: String,
        senderCountry: String,
        thread: ConversationThread,
        msg: ThreadMessage
    ): Result<Unit> {
        if (uid.isBlank()) return Result.failure(IllegalStateException("Missing authenticated uid"))
        return try {
            val safeThreadId = sanitizeId(thread.id, "th-${System.currentTimeMillis()}")
            val safeMsgId = sanitizeId(msg.id, "m-${System.currentTimeMillis()}")
            val convRef = db.collection("conversations").document(safeThreadId)
            val existing = runCatching { convRef.get().await() }.getOrNull()
            if (existing == null || !existing.exists()) {
                val convPayload = mutableMapOf<String, Any>(
                    "participantUids" to listOf(uid),
                    "title" to thread.title.trim().ifBlank { "Erasmus+ Görüşmesi" }.take(200),
                    "type" to (if (thread.type == "project_group") "project_group" else "direct"),
                    "participantsLabel" to thread.participantsLabel.trim().take(400),
                    "lastMessageText" to msg.text.trim().take(1000),
                    "createdBy" to uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                thread.actionBadge?.let { convPayload["actionBadge"] = validActionCode(it.code) }
                convRef.set(convPayload).await()
            } else {
                convRef.update(
                    mapOf(
                        "lastMessageText" to msg.text.trim().take(1000),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            val msgPayload = mapOf<String, Any>(
                "senderUid" to uid,
                "senderName" to senderName.trim().take(120),
                "senderCountry" to validCountryIso2(senderCountry),
                "text" to msg.text.trim().ifBlank { "Mesaj" }.take(4000),
                "createdAt" to FieldValue.serverTimestamp()
            )
            convRef.collection("messages").document(safeMsgId).set(msgPayload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "sendConversationMessage failed", e)
            Result.failure(e)
        }
    }

    private fun docToAnnouncement(
        id: String,
        d: Map<String, Any>?
    ): PartnerAnnouncement? {
        if (d == null) return null
        val title = d["title"] as? String ?: return null
        @Suppress("UNCHECKED_CAST")
        val langs = (d["languages"] as? List<String>) ?: listOf("EN")
        @Suppress("UNCHECKED_CAST")
        val coords = d["coordinates"] as? List<Any?>
        val lon = (coords?.getOrNull(0) as? Number)?.toDouble()
            ?: (d["lon"] as? Number)?.toDouble()
            ?: 32.8597
        val lat = (coords?.getOrNull(1) as? Number)?.toDouble()
            ?: (d["lat"] as? Number)?.toDouble()
            ?: 39.9334
        return PartnerAnnouncement(
            id = id,
            isDemoData = d["isDemoData"] as? Boolean ?: false,
            ownerUid = (d["authorUid"] as? String) ?: (d["ownerUid"] as? String),
            institutionId = (d["institutionId"] as? String).orEmpty().ifBlank { id },
            institutionName = (d["institutionName"] as? String).orEmpty(),
            oid = (d["oid"] as? String).orEmpty(),
            accredited = d["accredited"] as? Boolean ?: false,
            countryIso2 = validCountryIso2((d["countryIso2"] as? String).orEmpty()),
            city = (d["city"] as? String).orEmpty().ifBlank { "Ankara" },
            district = (d["district"] as? String)?.takeIf { it.isNotBlank() },
            lon = lon,
            lat = lat,
            actionCode = ActionCode.fromCode(d["actionCode"] as? String),
            callYear = CallYear.fromInt((d["callYear"] as? Number)?.toInt() ?: 2026),
            announcementType = AnnouncementType.fromId(d["announcementType"] as? String),
            partnerSearchStatus = PartnerSearchStatus.fromId(d["partnerSearchStatus"] as? String),
            topicTag = (d["topicTag"] as? String).orEmpty().ifBlank { "Yeşil Dönüşüm & İklim" },
            title = title,
            summary = (d["summary"] as? String).orEmpty(),
            targetAgeRange = (d["targetAgeRange"] as? String).orEmpty().ifBlank { "15–18 Yaş" },
            studentStaffRatio = (d["studentStaffRatio"] as? String).orEmpty().ifBlank { "Kurum Ekibi" },
            languages = langs,
            completedErasmusCount = (d["completedErasmusCount"] as? Number)?.toInt() ?: 1,
            seekingPartnersCount = (d["seekingPartnersCount"] as? Number)?.toInt() ?: 2,
            durationMonths = (d["durationMonths"] as? Number)?.toInt() ?: 12,
            contactPerson = (d["contactPerson"] as? String).orEmpty(),
            contactRole = (d["contactRole"] as? String).orEmpty().ifBlank { "Koordinatör" },
            contactEmail = (d["contactEmail"] as? String).orEmpty(),
            contactPhone = (d["contactPhone"] as? String).orEmpty(),
            addressAndWeb = (d["addressAndWeb"] as? String).orEmpty(),
            publishedLabelTr = (d["publishedLabelTr"] as? String).orEmpty().ifBlank { "Yayınlandı" }
        )
    }
}
