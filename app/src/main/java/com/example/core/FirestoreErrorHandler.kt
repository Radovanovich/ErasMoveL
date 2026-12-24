package com.example.core

import com.google.firebase.firestore.FirebaseFirestoreException

object FirestoreErrorHandler {
    fun toUserMessage(throwable: Throwable, isTurkish: Boolean = true): String {
        val message = throwable.message.orEmpty()
        if (throwable is FirebaseFirestoreException) {
            return when (throwable.code) {
                FirebaseFirestoreException.Code.PERMISSION_DENIED ->
                    if (isTurkish) {
                        "Bulut erişim izni doğrulaması bekliyor veya oturum yenilenmesi gerekiyor."
                    } else {
                        "Cloud permission verification is pending or your session needs refresh."
                    }
                FirebaseFirestoreException.Code.UNAVAILABLE,
                FirebaseFirestoreException.Code.DEADLINE_EXCEEDED ->
                    if (isTurkish) {
                        "Bulut veritabanına ulaşılamadı; çevrimdışı yerel taslak koruması devrede."
                    } else {
                        "Could not reach cloud database; local offline draft protection is active."
                    }
                FirebaseFirestoreException.Code.UNAUTHENTICATED ->
                    if (isTurkish) {
                        "Bulut eşitleme için lütfen Google hesabınızla yeniden oturum açın."
                    } else {
                        "Please sign in again with your Google account to sync."
                    }
                else ->
                    if (isTurkish) {
                        "Bulut işlemi tamamlanamadı: ${message.take(120)}"
                    } else {
                        "Cloud operation failed: ${message.take(120)}"
                    }
            }
        }
        return if (isTurkish) {
            "İşlem sırasında geçici bir bağlantı veya servis hatası oluştu."
        } else {
            "A temporary connection or service error occurred."
        }
    }
}
