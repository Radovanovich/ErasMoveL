package com.example.data.repository

import android.content.Context
import android.util.Log
import com.example.R
import com.example.domain.model.*
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await

class FirestoreRepository(private val appContext: Context) {

    private val db: FirebaseFirestore by lazy {
        val dbId = appContext.getString(R.string.firestore_database_id)
        FirebaseFirestore.getInstance(dbId)
    }

    fun observeAnnouncements(uid: String): Flow<List<PartnerAnnouncement>> {
        val privateFlow = db.collection("users").document(uid)
            .collection("announcements")
            .snapshots()
            .map { snap -> snap.documents.mapNotNull { docToAnnouncement(it.id, it.data, uid) } }
            .catch { emit(emptyList()) }

        val publicFlow = db.collection("announcements")
            .whereIn("partnerSearchStatus", listOf("open", "reviewing", "closed"))
            .snapshots()
            .map { snap -> snap.documents.mapNotNull { docToAnnouncement(it.id, it.data, null) } }
            .catch { emit(emptyList()) }

        return combine(privateFlow, publicFlow) { priv, pub ->
            val merged = LinkedHashMap<String, PartnerAnnouncement>()
            pub.forEach { merged[it.id] = it }
            priv.forEach { merged[it.id] = it }
            merged.values.toList()
        }
    }

    fun observeUserPrivateState(uid: String): Flow<Map<String, Any>> {
        return db.collection("users").document(uid)
            .snapshots()
            .map { it.data ?: emptyMap() }
            .catch { emit(emptyMap()) }
    }

    fun observeRoomComments(roomId: String): Flow<List<ReviewComment>> {
        return db.collection("collabRooms").document(roomId)
            .collection("comments")
            .snapshots()
            .map { snap ->
                snap.documents.mapNotNull { doc ->
                    val d = doc.data ?: return@mapNotNull null
                    ReviewComment(
                        id = doc.id,
                        sectionLabel = d["sectionLabel"] as? String ?: "Genel",
                        author = d["author"] as? String ?: "Koordinatör",
                        authorCountry = d["authorCountry"] as? String ?: "TR",
                        timestamp = d["timestamp"] as? String ?: "Az önce",
                        text = d["text"] as? String ?: ""
                    )
                }
            }
            .catch { emit(emptyList()) }
    }

    fun observeRoomTasks(roomId: String): Flow<List<CollaborationTask>> {
        return db.collection("collabRooms").document(roomId)
            .collection("tasks")
            .snapshots()
            .map { snap ->
                snap.documents.mapNotNull { doc ->
                    val d = doc.data ?: return@mapNotNull null
                    CollaborationTask(
                        id = doc.id,
                        title = d["title"] as? String ?: return@mapNotNull null,
                        assignee = d["assignee"] as? String ?: "Atanmamış",
                        countryIso2 = d["countryIso2"] as? String ?: "TR",
                        dueLabel = d["dueLabel"] as? String ?: "2027",
                        status = d["status"] as? String ?: "todo"
                    )
                }
            }
            .catch { emit(emptyList()) }
    }

    suspend fun saveUserProfileAndDraft(
        uid: String,
        profileJson: String,
        draftJson: String
    ) {
        val docRef = db.collection("users").document(uid)
        val snap = runCatching { docRef.get().await() }.getOrNull()
        val existingCreatedAt = snap?.get("createdAt")
        val payload = hashMapOf<String, Any>(
            "uid" to uid,
            "profileJson" to profileJson,
            "draftJson" to draftJson,
            "updatedAt" to FieldValue.serverTimestamp(),
            "createdAt" to (existingCreatedAt ?: FieldValue.serverTimestamp())
        )
        docRef.set(payload, SetOptions.merge()).await()
    }

    suspend fun publishAnnouncement(uid: String, ann: PartnerAnnouncement) {
        val payload = mapOf<String, Any?>(
            "ownerUid" to uid,
            "isDemoData" to ann.isDemoData,
            "institutionId" to ann.institutionId,
            "institutionName" to ann.institutionName,
            "oid" to ann.oid,
            "accredited" to ann.accredited,
            "countryIso2" to ann.countryIso2,
            "city" to ann.city,
            "district" to ann.district,
            "lon" to ann.lon,
            "lat" to ann.lat,
            "actionCode" to ann.actionCode.code,
            "callYear" to ann.callYear.year,
            "announcementType" to ann.announcementType.id,
            "partnerSearchStatus" to ann.partnerSearchStatus.id,
            "topicTag" to ann.topicTag,
            "title" to ann.title,
            "summary" to ann.summary,
            "targetAgeRange" to ann.targetAgeRange,
            "studentStaffRatio" to ann.studentStaffRatio,
            "languages" to ann.languages,
            "completedErasmusCount" to ann.completedErasmusCount,
            "seekingPartnersCount" to ann.seekingPartnersCount,
            "durationMonths" to ann.durationMonths,
            "contactPerson" to ann.contactPerson,
            "contactRole" to ann.contactRole,
            "contactEmail" to ann.contactEmail,
            "contactPhone" to ann.contactPhone,
            "addressAndWeb" to ann.addressAndWeb,
            "publishedLabelTr" to ann.publishedLabelTr,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        ).filterValues { it != null }

        // Save in user's private collection AND public announcements collection
        db.collection("users").document(uid)
            .collection("announcements").document(ann.id)
            .set(payload, SetOptions.merge()).await()
        db.collection("announcements").document(ann.id)
            .set(payload, SetOptions.merge()).await()
    }

    suspend fun addRoomTask(roomId: String, uid: String, task: CollaborationTask) {
        val payload = mapOf<String, Any>(
            "ownerUid" to uid,
            "title" to task.title,
            "assignee" to task.assignee,
            "countryIso2" to task.countryIso2,
            "dueLabel" to task.dueLabel,
            "status" to task.status,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        db.collection("collabRooms").document(roomId)
            .collection("tasks").document(task.id)
            .set(payload, SetOptions.merge()).await()
    }

    suspend fun updateRoomTaskStatus(roomId: String, taskId: String, nextStatus: String) {
        db.collection("collabRooms").document(roomId)
            .collection("tasks").document(taskId)
            .update(mapOf("status" to nextStatus, "updatedAt" to FieldValue.serverTimestamp()))
            .await()
    }

    suspend fun addRoomComment(roomId: String, uid: String, comment: ReviewComment) {
        val payload = mapOf<String, Any>(
            "ownerUid" to uid,
            "sectionLabel" to comment.sectionLabel,
            "author" to comment.author,
            "authorCountry" to comment.authorCountry,
            "timestamp" to comment.timestamp,
            "text" to comment.text,
            "createdAt" to FieldValue.serverTimestamp()
        )
        db.collection("collabRooms").document(roomId)
            .collection("comments").document(comment.id)
            .set(payload, SetOptions.merge()).await()
    }

    suspend fun sendPartnershipRequest(uid: String, req: PartnershipRequestRecord) {
        val payload = mapOf<String, Any>(
            "ownerUid" to uid,
            "announcementId" to req.announcementId,
            "targetInstitution" to req.targetInstitution,
            "targetCountry" to req.targetCountry,
            "message" to req.message,
            "sentAt" to req.sentAt,
            "status" to req.status,
            "createdAt" to FieldValue.serverTimestamp()
        )
        db.collection("users").document(uid)
            .collection("partnershipRequests").document(req.id)
            .set(payload, SetOptions.merge()).await()
    }

    suspend fun deleteUserCloudData(uid: String) {
        runCatching {
            db.collection("users").document(uid).delete().await()
        }.onFailure { Log.w("FirestoreRepository", "Could not delete user doc", it) }
    }

    private fun docToAnnouncement(
        id: String,
        d: Map<String, Any>?,
        fallbackOwner: String?
    ): PartnerAnnouncement? {
        if (d == null) return null
        val title = d["title"] as? String ?: return null
        @Suppress("UNCHECKED_CAST")
        val langs = (d["languages"] as? List<String>) ?: listOf("EN")
        return PartnerAnnouncement(
            id = id,
            isDemoData = d["isDemoData"] as? Boolean ?: false,
            ownerUid = d["ownerUid"] as? String ?: fallbackOwner,
            institutionId = d["institutionId"] as? String ?: id,
            institutionName = d["institutionName"] as? String ?: "",
            oid = d["oid"] as? String ?: "",
            accredited = d["accredited"] as? Boolean ?: false,
            countryIso2 = d["countryIso2"] as? String ?: "TR",
            city = d["city"] as? String ?: "Ankara",
            district = d["district"] as? String,
            lon = (d["lon"] as? Number)?.toDouble() ?: 32.8597,
            lat = (d["lat"] as? Number)?.toDouble() ?: 39.9334,
            actionCode = ActionCode.fromCode(d["actionCode"] as? String),
            callYear = CallYear.fromInt((d["callYear"] as? Number)?.toInt() ?: 2026),
            announcementType = AnnouncementType.fromId(d["announcementType"] as? String),
            partnerSearchStatus = PartnerSearchStatus.fromId(d["partnerSearchStatus"] as? String),
            topicTag = d["topicTag"] as? String ?: "Yeşil Dönüşüm & İklim",
            title = title,
            summary = d["summary"] as? String ?: "",
            targetAgeRange = d["targetAgeRange"] as? String ?: "15–18 Yaş",
            studentStaffRatio = d["studentStaffRatio"] as? String ?: "Kurum Ekibi",
            languages = langs,
            completedErasmusCount = (d["completedErasmusCount"] as? Number)?.toInt() ?: 1,
            seekingPartnersCount = (d["seekingPartnersCount"] as? Number)?.toInt() ?: 2,
            durationMonths = (d["durationMonths"] as? Number)?.toInt() ?: 12,
            contactPerson = d["contactPerson"] as? String ?: "",
            contactRole = d["contactRole"] as? String ?: "Koordinatör",
            contactEmail = d["contactEmail"] as? String ?: "",
            contactPhone = d["contactPhone"] as? String ?: "",
            addressAndWeb = d["addressAndWeb"] as? String ?: "",
            publishedLabelTr = d["publishedLabelTr"] as? String ?: "Yayınlandı"
        )
    }
}
