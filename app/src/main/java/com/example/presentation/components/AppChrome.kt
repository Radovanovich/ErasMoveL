package com.example.presentation.components

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.Message
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.core.theme.ErasBrandViolet
import com.example.domain.i18n.UiStrings
import com.example.navigation.ScreenRoutes

data class NavTabItem(
    val route: String,
    val label: String,
    val icon: ImageVector,
    val badgeCount: Int = 0
)

fun shareTextViaAndroid(context: Context, title: String, content: String) {
    val sendIntent = Intent(Intent.ACTION_SEND).apply {
        putExtra(Intent.EXTRA_SUBJECT, title)
        putExtra(Intent.EXTRA_TEXT, content)
        type = "text/plain"
    }
    val chooser = Intent.createChooser(sendIntent, title)
    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(chooser)
}

fun copyTextToClipboard(context: Context, label: String, text: String) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
    clipboard.setPrimaryClip(ClipData.newPlainText(label, text))
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ErasTopAppBar(
    title: String,
    unreadNotificationCount: Int,
    darkMode: Boolean,
    onToggleDarkMode: () -> Unit,
    onNavigate: (String) -> Unit,
    onSignOut: () -> Unit
) {
    var menuExpanded by remember { mutableStateOf(false) }

    TopAppBar(
        title = {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Image(
                    painter = painterResource(id = R.drawable.erasmovel_logo),
                    contentDescription = "ErasMoveL Logo",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(32.dp)
                        .clip(RoundedCornerShape(8.dp))
                )
                Column {
                    Text(
                        text = "ErasMoveL",
                        style = MaterialTheme.typography.titleMedium,
                        color = ErasBrandViolet,
                        maxLines = 1
                    )
                    Text(
                        text = title,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        },
        actions = {
            IconButton(
                onClick = onToggleDarkMode,
                modifier = Modifier.testTag("toggle_theme_button")
            ) {
                Icon(
                    imageVector = if (darkMode) Icons.Filled.LightMode else Icons.Filled.DarkMode,
                    contentDescription = if (darkMode) "Açık Temaya Geç" else "Koyu Temaya Geç"
                )
            }
            IconButton(
                onClick = { onNavigate(ScreenRoutes.NOTIFICATIONS) },
                modifier = Modifier.testTag("notifications_button")
            ) {
                BadgedBox(
                    badge = {
                        if (unreadNotificationCount > 0) {
                            Badge { Text(unreadNotificationCount.toString()) }
                        }
                    }
                ) {
                    Icon(Icons.Filled.Notifications, contentDescription = "Bildirimler")
                }
            }
            Box {
                IconButton(
                    onClick = { menuExpanded = true },
                    modifier = Modifier.testTag("more_menu_button")
                ) {
                    Icon(Icons.Filled.MoreVert, contentDescription = "Diğer Sayfalar ve Hesap")
                }
                DropdownMenu(
                    expanded = menuExpanded,
                    onDismissRequest = { menuExpanded = false }
                ) {
                    DropdownMenuItem(
                        text = { Text("Çağrı Kütüphanesi & Ajanslar") },
                        leadingIcon = { Icon(Icons.Filled.MenuBook, contentDescription = null) },
                        onClick = { menuExpanded = false; onNavigate(ScreenRoutes.RESOURCES) }
                    )
                    DropdownMenuItem(
                        text = { Text("Kurum Profili & OID Kurulumu") },
                        leadingIcon = { Icon(Icons.Filled.Apartment, contentDescription = null) },
                        onClick = { menuExpanded = false; onNavigate(ScreenRoutes.INSTITUTION_SETUP) }
                    )
                    DropdownMenuItem(
                        text = { Text("Ayarlar & KVKK Yedek") },
                        leadingIcon = { Icon(Icons.Filled.Settings, contentDescription = null) },
                        onClick = { menuExpanded = false; onNavigate(ScreenRoutes.SETTINGS) }
                    )
                    DropdownMenuItem(
                        text = { Text("Yardım & Rehber") },
                        leadingIcon = { Icon(Icons.AutoMirrored.Filled.HelpOutline, contentDescription = null) },
                        onClick = { menuExpanded = false; onNavigate(ScreenRoutes.HELP) }
                    )
                    DropdownMenuItem(
                        text = { Text("Yasal Bilgilendirme") },
                        leadingIcon = { Icon(Icons.Filled.Gavel, contentDescription = null) },
                        onClick = { menuExpanded = false; onNavigate(ScreenRoutes.LEGAL) }
                    )
                    HorizontalDivider()
                    DropdownMenuItem(
                        text = { Text("Çıkış Yap", color = MaterialTheme.colorScheme.error) },
                        leadingIcon = {
                            Icon(
                                Icons.Filled.Logout,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.error
                            )
                        },
                        onClick = { menuExpanded = false; onSignOut() }
                    )
                }
            }
        },
        colors = TopAppBarDefaults.topAppBarColors(
            containerColor = MaterialTheme.colorScheme.surface
        )
    )
}

@Composable
fun ErasBottomNavBar(
    currentRoute: String?,
    t: UiStrings,
    unreadMessagesCount: Int,
    onNavigate: (String) -> Unit
) {
    val items = listOf(
        NavTabItem(ScreenRoutes.STUDIO, t.navStudio, Icons.Filled.Home),
        NavTabItem(ScreenRoutes.EUROPE_MAP, t.navMap, Icons.Filled.Map),
        NavTabItem(ScreenRoutes.CO_DEVELOPMENT, t.navCoDev, Icons.Filled.EditNote),
        NavTabItem(ScreenRoutes.PARTNERS, t.navPartners, Icons.Filled.Groups),
        NavTabItem(ScreenRoutes.MESSAGES, t.navMessages, Icons.AutoMirrored.Filled.Message, unreadMessagesCount)
    )
    NavigationBar(
        containerColor = MaterialTheme.colorScheme.surface,
        tonalElevation = 2.dp
    ) {
        items.forEach { item ->
            val selected = currentRoute?.startsWith(item.route) == true
            NavigationBarItem(
                selected = selected,
                onClick = { onNavigate(item.route) },
                modifier = Modifier.testTag("nav_${item.route}"),
                icon = {
                    if (item.badgeCount > 0) {
                        BadgedBox(badge = { Badge { Text(item.badgeCount.toString()) } }) {
                            Icon(item.icon, contentDescription = item.label)
                        }
                    } else {
                        Icon(item.icon, contentDescription = item.label)
                    }
                },
                label = {
                    Text(
                        text = item.label,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        style = MaterialTheme.typography.labelSmall
                    )
                }
            )
        }
    }
}

@Composable
fun ErasNavigationRail(
    currentRoute: String?,
    t: UiStrings,
    unreadMessagesCount: Int,
    onNavigate: (String) -> Unit
) {
    val items = listOf(
        NavTabItem(ScreenRoutes.STUDIO, t.navStudio, Icons.Filled.Home),
        NavTabItem(ScreenRoutes.EUROPE_MAP, t.navMap, Icons.Filled.Map),
        NavTabItem(ScreenRoutes.CO_DEVELOPMENT, t.navCoDev, Icons.Filled.EditNote),
        NavTabItem(ScreenRoutes.PARTNERS, t.navPartners, Icons.Filled.Groups),
        NavTabItem(ScreenRoutes.MESSAGES, t.navMessages, Icons.AutoMirrored.Filled.Message, unreadMessagesCount),
        NavTabItem(ScreenRoutes.RESOURCES, t.navResources, Icons.Filled.MenuBook)
    )
    NavigationRail(
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        items.forEach { item ->
            val selected = currentRoute?.startsWith(item.route) == true
            NavigationRailItem(
                selected = selected,
                onClick = { onNavigate(item.route) },
                icon = {
                    if (item.badgeCount > 0) {
                        BadgedBox(badge = { Badge { Text(item.badgeCount.toString()) } }) {
                            Icon(item.icon, contentDescription = item.label)
                        }
                    } else {
                        Icon(item.icon, contentDescription = item.label)
                    }
                },
                label = { Text(item.label, maxLines = 1) }
            )
        }
    }
}

@Composable
fun OfflineStatusBanner(text: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.secondaryContainer)
            .padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Icon(
            Icons.Filled.CloudOff,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSecondaryContainer,
            modifier = Modifier.size(18.dp)
        )
        Text(
            text = text,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSecondaryContainer
        )
    }
}

@Composable
fun InitialsAvatar(
    name: String,
    colorHex: Long = 0xFF4F378B,
    sizeDp: Int = 36
) {
    val initials = remember(name) {
        name.trim().split(Regex("\\s+"))
            .mapNotNull { it.firstOrNull()?.uppercaseChar() }
            .take(2)
            .joinToString("")
            .ifEmpty { "EM" }
    }
    Box(
        modifier = Modifier
            .size(sizeDp.dp)
            .clip(CircleShape)
            .background(androidx.compose.ui.graphics.Color(colorHex)),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = initials,
            style = MaterialTheme.typography.labelMedium,
            color = androidx.compose.ui.graphics.Color.White
        )
    }
}
