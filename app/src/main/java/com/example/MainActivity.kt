package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.authentication.AuthResult
import com.example.authentication.AuthScreen
import com.example.authentication.CredentialAuthManager
import com.example.core.configureAppCheck
import com.example.core.theme.ErasMoveLTheme
import com.example.data.repository.LocalAppPrefs
import com.example.data.repository.LocalPreferencesRepository
import com.example.navigation.AppNavigation
import com.example.presentation.ErasMoveLViewModel
import com.example.presentation.screens.LegalScreen
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private lateinit var authManager: CredentialAuthManager
    private lateinit var localPrefsRepo: LocalPreferencesRepository

    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        configureAppCheck(this, intent)
        enableEdgeToEdge()

        authManager = CredentialAuthManager(applicationContext)
        localPrefsRepo = LocalPreferencesRepository(applicationContext)

        setContent {
            val currentUser by authManager.authStateFlow.collectAsStateWithLifecycle(
                initialValue = authManager.currentUser()
            )
            val preAuthPrefs by localPrefsRepo.prefsFlow.collectAsStateWithLifecycle(
                initialValue = LocalAppPrefs()
            )

            var authBusy by remember { mutableStateOf(false) }
            var authError by remember { mutableStateOf<String?>(null) }
            var showPreAuthLegal by remember { mutableStateOf(false) }

            val user = currentUser
            if (user == null) {
                ErasMoveLTheme(darkTheme = preAuthPrefs.darkMode) {
                    if (showPreAuthLegal) {
                        BackHandler { showPreAuthLegal = false }
                        Scaffold(
                            contentWindowInsets = WindowInsets.safeDrawing,
                            topBar = {
                                TopAppBar(
                                    title = { Text("Yasal Bilgilendirme & KVKK") },
                                    navigationIcon = {
                                        IconButton(onClick = { showPreAuthLegal = false }) {
                                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Giriş Ekranına Dön")
                                        }
                                    }
                                )
                            }
                        ) { padding ->
                            Box(modifier = Modifier.fillMaxSize().padding(padding)) {
                                LegalScreen()
                            }
                        }
                    } else {
                        AuthScreen(
                            localeCode = preAuthPrefs.localeCode,
                            selectedCountryIso2 = preAuthPrefs.selectedCountryIso2,
                            authBusy = authBusy,
                            authError = authError,
                            onSelectLocale = { code ->
                                lifecycleScope.launch { localPrefsRepo.setLocaleCode(code) }
                            },
                            onSelectCountry = { iso ->
                                lifecycleScope.launch { localPrefsRepo.setSelectedCountry(iso) }
                            },
                            onGoogleSignInClick = {
                                if (!authBusy) {
                                    authBusy = true
                                    authError = null
                                    lifecycleScope.launch {
                                        when (val res = authManager.signInWithGoogle(this@MainActivity)) {
                                            is AuthResult.Success -> {
                                                authBusy = false
                                                authError = null
                                            }
                                            AuthResult.Cancelled -> {
                                                authBusy = false
                                            }
                                            is AuthResult.Failure -> {
                                                authBusy = false
                                                authError = res.message
                                            }
                                        }
                                    }
                                }
                            },
                            onOpenLegal = { showPreAuthLegal = true }
                        )
                    }
                }
            } else {
                key(user.uid) {
                    val vm: ErasMoveLViewModel = viewModel(
                        key = "erasmovel_${user.uid}",
                        factory = ErasMoveLViewModel.Factory(
                            context = applicationContext,
                            uid = user.uid,
                            displayName = user.displayName ?: "Koordinatör",
                            email = user.email ?: ""
                        )
                    )
                    val uiState by vm.uiState.collectAsStateWithLifecycle()

                    ErasMoveLTheme(darkTheme = uiState.darkMode) {
                        AppNavigation(
                            state = uiState,
                            viewModel = vm,
                            onSignOut = {
                                lifecycleScope.launch { authManager.signOut() }
                            }
                        )
                    }
                }
            }
        }
    }
}
