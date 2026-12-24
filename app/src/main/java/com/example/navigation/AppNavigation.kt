package com.example.navigation

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.example.domain.i18n.Localization
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.ErasMoveLViewModel
import com.example.presentation.components.*
import com.example.presentation.screens.*

@Composable
fun AppNavigation(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    onSignOut: () -> Unit
) {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route
    val t = remember(state.localeCode) { Localization.getUiStrings(state.localeCode) }
    val snackbarHostState = remember { SnackbarHostState() }

    val unreadMessagesCount = remember(state.threads) { state.threads.sumOf { it.unreadCount } }
    val unreadNotifCount = remember(state.notifications) { state.notifications.count { !it.read } }

    LaunchedEffect(state.cloudStatusMessage) {
        val msg = state.cloudStatusMessage ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(msg)
        viewModel.clearCloudStatus()
    }

    val navigateTo: (String) -> Unit = { target ->
        navController.navigate(target) {
            launchSingleTop = true
            restoreState = true
        }
    }

    val pageTitle = remember(currentRoute, t) {
        when {
            currentRoute == null || currentRoute.startsWith(ScreenRoutes.STUDIO) -> t.navStudio
            currentRoute.startsWith(ScreenRoutes.EUROPE_MAP) -> t.navMap
            currentRoute.startsWith(ScreenRoutes.CO_DEVELOPMENT) -> t.navCoDev
            currentRoute.startsWith(ScreenRoutes.PARTNERS) -> t.navPartners
            currentRoute.startsWith(ScreenRoutes.MESSAGES) -> t.navMessages
            currentRoute.startsWith(ScreenRoutes.RESOURCES) -> t.navResources
            currentRoute.startsWith(ScreenRoutes.INSTITUTION_SETUP) -> "Kurum Profili & OID"
            currentRoute.startsWith(ScreenRoutes.NOTIFICATIONS) -> t.navNotifications
            currentRoute.startsWith(ScreenRoutes.SETTINGS) -> t.navSettings
            currentRoute.startsWith(ScreenRoutes.HELP) -> t.navHelp
            currentRoute.startsWith(ScreenRoutes.LEGAL) -> t.navLegal
            else -> t.navStudio
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useRail = maxWidth >= 840.dp

        Scaffold(
            contentWindowInsets = WindowInsets.safeDrawing,
            snackbarHost = { SnackbarHost(snackbarHostState) },
            topBar = {
                ErasTopAppBar(
                    title = pageTitle,
                    unreadNotificationCount = unreadNotifCount,
                    darkMode = state.darkMode,
                    onToggleDarkMode = { viewModel.toggleDarkMode(!state.darkMode) },
                    onNavigate = navigateTo,
                    onSignOut = onSignOut
                )
            },
            bottomBar = {
                if (!useRail) {
                    ErasBottomNavBar(
                        currentRoute = currentRoute,
                        t = t,
                        unreadMessagesCount = unreadMessagesCount,
                        onNavigate = navigateTo
                    )
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                if (useRail) {
                    ErasNavigationRail(
                        currentRoute = currentRoute,
                        t = t,
                        unreadMessagesCount = unreadMessagesCount,
                        onNavigate = navigateTo
                    )
                }

                Column(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    if (!state.isOnline) {
                        OfflineStatusBanner(t.offlineBannerText)
                    }

                    NavHost(
                        navController = navController,
                        startDestination = ScreenRoutes.STUDIO,
                        modifier = Modifier.weight(1f).fillMaxWidth()
                    ) {
                        composable(ScreenRoutes.STUDIO) {
                            StudioScreen(
                                state = state,
                                viewModel = viewModel,
                                onNavigate = navigateTo
                            )
                        }

                        composable(
                            route = "${ScreenRoutes.EUROPE_MAP}?pin={pin}",
                            arguments = listOf(
                                navArgument("pin") {
                                    type = NavType.StringType
                                    nullable = true
                                    defaultValue = null
                                }
                            )
                        ) { entry ->
                            val pin = entry.arguments?.getString("pin")
                            EuropeMapScreen(
                                state = state,
                                viewModel = viewModel,
                                initialPinId = pin,
                                onNavigate = navigateTo
                            )
                        }

                        composable(
                            route = "${ScreenRoutes.CO_DEVELOPMENT}?mode={mode}&step={step}",
                            arguments = listOf(
                                navArgument("mode") {
                                    type = NavType.StringType
                                    nullable = true
                                    defaultValue = null
                                },
                                navArgument("step") {
                                    type = NavType.StringType
                                    nullable = true
                                    defaultValue = null
                                }
                            )
                        ) { entry ->
                            val mode = entry.arguments?.getString("mode")
                            val step = entry.arguments?.getString("step")?.toIntOrNull()
                            CoDevelopmentScreen(
                                state = state,
                                viewModel = viewModel,
                                initialMode = mode,
                                initialStep = step,
                                onNavigateToPartners = { navigateTo(ScreenRoutes.PARTNERS) }
                            )
                        }

                        composable(
                            route = "${ScreenRoutes.PARTNERS}?id={id}",
                            arguments = listOf(
                                navArgument("id") {
                                    type = NavType.StringType
                                    nullable = true
                                    defaultValue = null
                                }
                            )
                        ) { entry ->
                            val annId = entry.arguments?.getString("id")
                            PartnersScreen(
                                state = state,
                                viewModel = viewModel,
                                initialAnnouncementId = annId,
                                onOpenMapPin = { pin -> navigateTo(ScreenRoutes.mapWithPin(pin)) },
                                onOpenMessages = { navigateTo(ScreenRoutes.MESSAGES) }
                            )
                        }

                        composable(ScreenRoutes.MESSAGES) {
                            MessagesScreen(
                                state = state,
                                viewModel = viewModel
                            )
                        }

                        composable(ScreenRoutes.RESOURCES) {
                            ResourcesScreen(state = state)
                        }

                        composable(ScreenRoutes.INSTITUTION_SETUP) {
                            InstitutionSetupScreen(
                                state = state,
                                viewModel = viewModel,
                                onSavedNavigateBack = { navigateTo(ScreenRoutes.STUDIO) }
                            )
                        }

                        composable(ScreenRoutes.NOTIFICATIONS) {
                            NotificationsScreen(
                                state = state,
                                viewModel = viewModel,
                                onNavigate = navigateTo
                            )
                        }

                        composable(ScreenRoutes.SETTINGS) {
                            SettingsScreen(
                                state = state,
                                viewModel = viewModel,
                                onNavigateToSetup = { navigateTo(ScreenRoutes.INSTITUTION_SETUP) },
                                onNavigateToLegal = { navigateTo(ScreenRoutes.LEGAL) },
                                onSignOut = onSignOut
                            )
                        }

                        composable(ScreenRoutes.HELP) {
                            HelpScreen(
                                onNavigateToResources = { navigateTo(ScreenRoutes.RESOURCES) },
                                onNavigateToCoDev = { navigateTo(ScreenRoutes.CO_DEVELOPMENT) }
                            )
                        }

                        composable(ScreenRoutes.LEGAL) {
                            LegalScreen()
                        }
                    }
                }
            }
        }
    }
}
