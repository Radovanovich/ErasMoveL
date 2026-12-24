package com.example.presentation.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.domain.i18n.Localization
import com.example.domain.rules.EuWebformExport
import com.example.navigation.ScreenRoutes
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.ErasMoveLViewModel
import com.example.presentation.components.copyTextToClipboard
import com.example.presentation.components.shareTextViaAndroid

@Composable
fun NotificationsScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    onNavigate: (String) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Bildirimler (${state.notifications.count { !it.read }} okunmadı)", style = MaterialTheme.typography.titleLarge)
            TextButton(
                onClick = viewModel::markAllNotificationsRead,
                modifier = Modifier.heightIn(min = 48.dp).testTag("mark_all_read_button")
            ) {
                Text("Tümünü Okundu Yap")
            }
        }

        if (state.notifications.isEmpty()) {
            Surface(color = MaterialTheme.colorScheme.surfaceContainerLow, shape = RoundedCornerShape(12.dp)) {
                Text("Henüz bildiriminiz bulunmuyor.", modifier = Modifier.fillMaxWidth().padding(16.dp))
            }
        } else {
            state.notifications.forEach { n ->
                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = if (n.read) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.25f)
                    ),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().clickable {
                        viewModel.markNotificationRead(n.id)
                        when (n.routeTarget) {
                            "messages" -> onNavigate(ScreenRoutes.MESSAGES)
                            "co-development" -> onNavigate(ScreenRoutes.CO_DEVELOPMENT)
                            "resources" -> onNavigate(ScreenRoutes.RESOURCES)
                            else -> onNavigate(ScreenRoutes.STUDIO)
                        }
                    }
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(n.title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                            Text(n.timestamp, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Text(n.body, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    onNavigateToSetup: () -> Unit,
    onNavigateToLegal: () -> Unit,
    onSignOut: () -> Unit
) {
    val context = LocalContext.current
    var langExpanded by remember { mutableStateOf(false) }
    var showResetConfirm by remember { mutableStateOf(false) }
    var copiedFeedback by remember { mutableStateOf(false) }

    val currentLocaleLabel = remember(state.localeCode) {
        Localization.UI_LOCALES.firstOrNull { it.code == state.localeCode }?.nativeLabel ?: state.localeCode.uppercase()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Hesap, Tema & Veri Ayarları", style = MaterialTheme.typography.titleLarge)

        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Google Hesabı & Kurum Bağlantısı", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                Text(state.userDisplayName.ifBlank { state.profile.coordinatorName }, style = MaterialTheme.typography.titleMedium)
                Text(state.userEmail.ifBlank { state.profile.coordinatorEmail }, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("Aktif Kurum: ${state.profile.institutionName} (${state.profile.oid})", style = MaterialTheme.typography.bodySmall)
                OutlinedButton(
                    onClick = onNavigateToSetup,
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                ) {
                    Text("Kurum Profili & OID Düzenle")
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Görünüm & Arayüz Dili", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Koyu Tema (Obsidian Slate)", style = MaterialTheme.typography.bodyMedium)
                    Switch(
                        checked = state.darkMode,
                        onCheckedChange = viewModel::toggleDarkMode,
                        modifier = Modifier.testTag("settings_dark_mode_switch")
                    )
                }

                ExposedDropdownMenuBox(
                    expanded = langExpanded,
                    onExpandedChange = { langExpanded = !langExpanded }
                ) {
                    OutlinedTextField(
                        value = currentLocaleLabel,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Arayüz Dili (29 AB/Program Dili)") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = langExpanded) },
                        modifier = Modifier.menuAnchor(MenuAnchorType.PrimaryNotEditable).fillMaxWidth()
                    )
                    ExposedDropdownMenu(expanded = langExpanded, onDismissRequest = { langExpanded = false }) {
                        Localization.UI_LOCALES.forEach { loc ->
                            DropdownMenuItem(
                                text = { Text(loc.nativeLabel) },
                                onClick = {
                                    viewModel.setLocaleCode(loc.code)
                                    langExpanded = false
                                }
                            )
                        }
                    }
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("KVKK / GDPR Veri Taşınabilirliği", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                Text(
                    "Tüm kurum profili ve proje taslağınızı JSON formatında dışa aktarabilir veya yerel + bulut taslak verilerinizi sıfırlayabilirsiniz.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = {
                            val json = EuWebformExport.buildGdprBackupJson(state.profile, state.draft)
                            shareTextViaAndroid(context, "ErasMoveL KVKK Veri Yedeği", json)
                        },
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("gdpr_share_button")
                    ) {
                        Text("JSON Paylaş")
                    }
                    OutlinedButton(
                        onClick = {
                            val json = EuWebformExport.buildGdprBackupJson(state.profile, state.draft)
                            copyTextToClipboard(context, "ErasMoveL GDPR Backup", json)
                            copiedFeedback = true
                        },
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("gdpr_copy_button")
                    ) {
                        Text("Panoya Kopyala")
                    }
                }
                if (copiedFeedback) {
                    Text("KVKK yedeği panoya kopyalandı.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                }
                OutlinedButton(
                    onClick = { showResetConfirm = true },
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("reset_all_data_button")
                ) {
                    Text("Tüm Taslak ve Yerel/Bulut Verilerini Sıfırla")
                }
            }
        }

        OutlinedButton(
            onClick = onNavigateToLegal,
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
        ) {
            Text("Yasal Bilgilendirme & KVKK Metni")
        }

        Button(
            onClick = onSignOut,
            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("settings_signout_button")
        ) {
            Icon(Icons.Filled.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(6.dp))
            Text("Oturumu Kapat")
        }

        Spacer(Modifier.height(16.dp))
    }

    if (showResetConfirm) {
        AlertDialog(
            onDismissRequest = { showResetConfirm = false },
            title = { Text("Veriler Sıfırlansın mı?") },
            text = { Text("Mevcut taslağınız ve bulut profil verileriniz varsayılan başlangıç şablonuna döndürülecektir.") },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.resetAllData()
                        showResetConfirm = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error)
                ) { Text("Sıfırla") }
            },
            dismissButton = {
                TextButton(onClick = { showResetConfirm = false }) { Text("İptal") }
            }
        )
    }
}

@Composable
fun HelpScreen(
    onNavigateToResources: () -> Unit,
    onNavigateToCoDev: () -> Unit
) {
    val faqs = listOf(
        "KA1 (Bireysel Hareketlilik) ve KA2 (İş Birliği Ortaklığı) farkı nedir?" to
            "KA122/KA121 projeleri öğretmen işbaşı gözlemi ve öğrenci grup hareketliliği gibi seyahat + bireysel destek odaklı birim maliyet hibeleridir. KA210 (30k/60k €) ve KA220 (120k/250k/400k €) ise sabit götürü hibeli iş paketi ve ortak ürün üretimi projeleridir.",
        "OID Numarası nedir ve nereden alınır?" to
            "Organisation ID (E+8 hane), Avrupa Komisyonu Organisation Registration System (ORS) üzerinden alınan resmî kurum kimlik numarasıdır. Kurum Profili & OID ekranından kaydedebilirsiniz.",
        "Masaüstü Chrome eklentisinin Android'deki karşılığı nedir?" to
            "EU Webforms web portalı masaüstü tarayıcı ortamında doldurulduğu için Android uygulaması aynı standartta 'erasmovel.euWebformSchemaV1' JSON ve Markdown çıktısını oluşturup Android Paylaşım Sayfası veya Pano üzerinden masaüstü bilgisayarınıza veya ekip arkadaşlarınıza aktarır.",
        "10 Uzman Konseyi ve Kabul/Ret Analizi nasıl çalışır?" to
            "Firebase AI Logic üzerinden Gemini modelleriyle taslağınızı Program Rehberi ölçütlerine (100 puan) göre değerlendirir; çevrimdışı durumlarda yerleşik deterministik kural motoru devreye girer."
    )
    var expandedIdx by remember { mutableStateOf<Int?>(0) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text("Yardım & Erasmus+ Başvuru Rehberi", style = MaterialTheme.typography.titleLarge)
        faqs.forEachIndexed { idx, (q, a) ->
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth().clickable { expandedIdx = if (expandedIdx == idx) null else idx }
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(q, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                        Icon(if (expandedIdx == idx) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore, contentDescription = null)
                    }
                    if (expandedIdx == idx) {
                        Text(a, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onNavigateToCoDev, modifier = Modifier.weight(1f).heightIn(min = 48.dp)) { Text("Taslağa Git") }
            OutlinedButton(onClick = onNavigateToResources, modifier = Modifier.weight(1f).heightIn(min = 48.dp)) { Text("Ajans Rehberi") }
        }
    }
}

@Composable
fun LegalScreen() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Yasal Bilgilendirme, KVKK & Gizlilik", style = MaterialTheme.typography.titleLarge)
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("1. Resmî Bağlantısızlık Beyanı", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                Text(
                    "ErasMoveL bağımsız bir proje hazırlama ve ortak eşleştirme çalışma alanıdır. Avrupa Komisyonu (EC), EACEA veya Türkiye Ulusal Ajansı (TR01) ile resmî bir kurumsal bağı bulunmamaktadır; değerlendirme puanı öngörüleri hibe garantisi vermez.",
                    style = MaterialTheme.typography.bodySmall
                )
                HorizontalDivider()
                Text("2. KVKK & GDPR Veri Güvenliği", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                Text(
                    "Hesap doğrulaması Google Identity / Credential Manager ile yapılır. Kurumsal taslaklarınız ve ortak oda verileriniz Firebase Firestore üzerinde kullanıcı kimliğinizle (UID) sınırlandırılmış güvenlik kuralları altında saklanır. Uygulama içinden JSON yedek alabilir veya tüm verilerinizi tek dokunuşla silebilirsiniz.",
                    style = MaterialTheme.typography.bodySmall
                )
                HorizontalDivider()
                Text("3. Yapay Zekâ ve Özgün Başvuru Sorumluluğu", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                Text(
                    "Erasmus+ başvuru koşulları gereği tüm metinlerin başvuran kurumun kendi gerçek ihtiyacını yansıtması ve son başvuru öncesi kurum yetkililerince doğrulanması gerekir.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }
    }
}
