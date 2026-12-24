package com.example.authentication

import android.app.Activity
import android.content.Context
import android.util.Log
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.example.R
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import java.security.MessageDigest
import java.util.UUID

sealed class AuthResult {
    data class Success(val user: FirebaseUser) : AuthResult()
    data object Cancelled : AuthResult()
    data class Failure(val message: String) : AuthResult()
}

class CredentialAuthManager(private val appContext: Context) {

    private val auth = Firebase.auth
    private val credentialManager = CredentialManager.create(appContext)

    val authStateFlow: Flow<FirebaseUser?> = callbackFlow {
        val listener = com.google.firebase.auth.FirebaseAuth.AuthStateListener { firebaseAuth ->
            trySend(firebaseAuth.currentUser)
        }
        auth.addAuthStateListener(listener)
        trySend(auth.currentUser)
        awaitClose { auth.removeAuthStateListener(listener) }
    }

    fun currentUser(): FirebaseUser? = auth.currentUser

    private fun resolveWebClientId(): String =
        appContext.getString(R.string.default_web_client_id)

    private fun generateHashedNonce(): String {
        val rawNonce = UUID.randomUUID().toString()
        val md = MessageDigest.getInstance("SHA-256")
        return md.digest(rawNonce.toByteArray()).joinToString("") { "%02x".format(it) }
    }

    suspend fun signInWithGoogle(activity: Activity): AuthResult {
        val webClientId = resolveWebClientId()
        val nonce = generateHashedNonce()

        // Interactive Sign in with Google bottom sheet (one option per GetCredentialRequest)
        val signInOption = GetSignInWithGoogleOption.Builder(webClientId)
            .setNonce(nonce)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(signInOption)
            .build()

        return try {
            val result = credentialManager.getCredential(activity, request)
            handleCredential(result.credential)
        } catch (e: GetCredentialCancellationException) {
            Log.w("CredentialAuthManager", "Google Sign-In cancelled by user", e)
            AuthResult.Cancelled
        } catch (e: CancellationException) {
            throw e
        } catch (e: NoCredentialException) {
            Log.w("CredentialAuthManager", "NoCredential on primary flow, trying GoogleIdOption", e)
            tryFallbackGoogleId(activity, webClientId, nonce)
        } catch (e: GetCredentialException) {
            Log.e("CredentialAuthManager", "Credential error", e)
            tryFallbackGoogleId(activity, webClientId, nonce)
        } catch (e: Exception) {
            Log.e("CredentialAuthManager", "Unexpected sign-in failure", e)
            AuthResult.Failure(e.message ?: "Google oturum açma başlatılamadı.")
        }
    }

    private suspend fun tryFallbackGoogleId(
        activity: Activity,
        webClientId: String,
        nonce: String
    ): AuthResult {
        return try {
            val googleIdOption = GetGoogleIdOption.Builder()
                .setFilterByAuthorizedAccounts(false)
                .setServerClientId(webClientId)
                .setAutoSelectEnabled(false)
                .setNonce(nonce)
                .build()
            val request = GetCredentialRequest.Builder()
                .addCredentialOption(googleIdOption)
                .build()
            val result = credentialManager.getCredential(activity, request)
            handleCredential(result.credential)
        } catch (e: GetCredentialCancellationException) {
            Log.w("CredentialAuthManager", "Fallback GoogleId cancelled", e)
            AuthResult.Cancelled
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            AuthResult.Failure(
                "Google hesabı ile giriş tamamlanamadı. Cihazınızda Google Play Hizmetleri ve aktif bir Google hesabı olduğundan emin olun. (${e.localizedMessage ?: "Hata"})"
            )
        }
    }

    private suspend fun handleCredential(credential: androidx.credentials.Credential): AuthResult {
        if (credential is CustomCredential &&
            credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
        ) {
            val googleCred = GoogleIdTokenCredential.createFrom(credential.data)
            val firebaseCred = GoogleAuthProvider.getCredential(googleCred.idToken, null)
            val authRes = auth.signInWithCredential(firebaseCred).await()
            val user = authRes.user
            return if (user != null) {
                AuthResult.Success(user)
            } else {
                AuthResult.Failure("Firebase kullanıcı oturumu oluşturulamadı.")
            }
        }
        return AuthResult.Failure("Desteklenmeyen kimlik bilgisi türü.")
    }

    suspend fun signOut() {
        withContext(NonCancellable) {
            runCatching { auth.signOut() }
            runCatching {
                credentialManager.clearCredentialState(ClearCredentialStateRequest())
            }
        }
    }
}
