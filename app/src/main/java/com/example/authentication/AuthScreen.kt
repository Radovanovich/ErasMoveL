package com.example.authentication

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.example.R
import com.example.core.theme.ErasBrandViolet
import com.example.core.theme.ErasSecondaryLight
import com.example.domain.i18n.Localization

private val CASCADE_IMAGES = listOf(
    "eu_istanbul.jpg", "eu_paris.jpg", "eu_rome.jpg", "eu_barcelona.jpg",
    "eu_amsterdam.jpg", "eu_prague.jpg", "berlin_brandenburg_students.jpg",
    "athens_plaka_acropolis_students.jpg", "budapest_danube_golden_hour.jpg",
    "copenhagen_nyhavn_travel.jpg", "helsinki_cathedral_sunny_friends.jpg",
    "it_bologna_porticoes_university.jpg", "es_granada_alhambra_students.jpg",
    "lisbon_alfama_tram28_travelers.jpg", "vienna_schonbrunn_students.jpg",
    "tr_cappadocia_students.jpg", "edu_erasmus_stem_robotics_lab.jpg",
    "edu_erasmus_europass_certificate_ceremony.jpg"
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuthScreen(
    localeCode: String,
    selectedCountryIso2: String,
    authBusy: Boolean,
    authError: String?,
    onSelectLocale: (String) -> Unit,
    onSelectCountry: (String) -> Unit,
    onGoogleSignInClick: () -> Unit,
    onOpenLegal: () -> Unit
) {
    val t = remember(localeCode) { Localization.getUiStrings(localeCode) }
    val countries = remember(localeCode) { Localization.getSortedCountries(localeCode) }
    var countryExpanded by remember { mutableStateOf(false) }
    var langExpanded by remember { mutableStateOf(false) }

    val transition = rememberInfiniteTransition(label = "cascade")
    val drift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 28000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "drift"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        // Animated Erasmus+ Cascade Gallery Background
        Row(
            modifier = Modifier
                .fillMaxSize()
                .alpha(0.32f)
                .padding(horizontal = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            repeat(3) { colIdx ->
                val offsetDp = if (colIdx % 2 == 0) (-80 * drift).dp else (-80 * (1f - drift)).dp
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .offset(y = offsetDp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    val colImages = CASCADE_IMAGES.drop(colIdx * 6).take(6) +
                        CASCADE_IMAGES.drop(colIdx * 6).take(3)
                    colImages.forEach { fileName ->
                        AsyncImage(
                            model = "file:///android_asset/cascade/$fileName",
                            contentDescription = null,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(135.dp)
                                .clip(RoundedCornerShape(10.dp))
                        )
                    }
                }
            }
        }

        // Frosted Scrim Gradient
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            MaterialTheme.colorScheme.background.copy(alpha = 0.65f),
                            MaterialTheme.colorScheme.background.copy(alpha = 0.88f),
                            MaterialTheme.colorScheme.background.copy(alpha = 0.96f)
                        )
                    )
                )
        )

        // Centered Auth Card
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 460.dp)
                    .border(
                        width = 1.5.dp,
                        color = MaterialTheme.colorScheme.primaryContainer,
                        shape = RoundedCornerShape(14.dp)
                    ),
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.surface.copy(alpha = 0.97f),
                tonalElevation = 4.dp,
                shadowElevation = 6.dp
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    // Header: Brand Logo + Badges
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.erasmovel_logo),
                            contentDescription = "ErasMoveL Logo",
                            modifier = Modifier
                                .size(56.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(12.dp)),
                            contentScale = ContentScale.Crop
                        )
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(
                                    text = "ErasMoveL",
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = ErasBrandViolet,
                                    fontWeight = FontWeight.Bold
                                )
                                Surface(
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    shape = RoundedCornerShape(4.dp)
                                ) {
                                    Text(
                                        text = "2026–2027",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                    )
                                }
                            }
                            Text(
                                text = t.appTagline,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }

                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

                    // Country Dropdown (33 Programme Countries)
                    val activeCountry = countries.firstOrNull { it.iso2 == selectedCountryIso2 }
                        ?: countries.first()
                    ExposedDropdownMenuBox(
                        expanded = countryExpanded,
                        onExpandedChange = { countryExpanded = !countryExpanded }
                    ) {
                        OutlinedTextField(
                            value = "${if (localeCode == "tr") activeCountry.nameTr else activeCountry.nameEn} (${activeCountry.iso2})",
                            onValueChange = {},
                            readOnly = true,
                            label = { Text("Program Ülkesi / Country (33 Ülke)") },
                            leadingIcon = { Icon(Icons.Filled.Public, contentDescription = null) },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = countryExpanded) },
                            modifier = Modifier
                                .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                                .fillMaxWidth()
                                .testTag("auth_country_selector")
                        )
                        ExposedDropdownMenu(
                            expanded = countryExpanded,
                            onDismissRequest = { countryExpanded = false }
                        ) {
                            countries.forEach { c ->
                                DropdownMenuItem(
                                    text = {
                                        Text("${if (localeCode == "tr") c.nameTr else c.nameEn} (${c.iso2})")
                                    },
                                    onClick = {
                                        onSelectCountry(c.iso2)
                                        countryExpanded = false
                                    }
                                )
                            }
                        }
                    }

                    // UI Language Dropdown (29 Languages)
                    val activeLang = Localization.UI_LOCALES.firstOrNull { it.code == localeCode }
                        ?: Localization.UI_LOCALES.first()
                    ExposedDropdownMenuBox(
                        expanded = langExpanded,
                        onExpandedChange = { langExpanded = !langExpanded }
                    ) {
                        OutlinedTextField(
                            value = activeLang.nativeLabel,
                            onValueChange = {},
                            readOnly = true,
                            label = { Text("Arayüz Dili / Language (29 Dil)") },
                            leadingIcon = { Icon(Icons.Filled.Language, contentDescription = null) },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = langExpanded) },
                            modifier = Modifier
                                .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                                .fillMaxWidth()
                                .testTag("auth_language_selector")
                        )
                        ExposedDropdownMenu(
                            expanded = langExpanded,
                            onDismissRequest = { langExpanded = false }
                        ) {
                            Localization.UI_LOCALES.forEach { opt ->
                                DropdownMenuItem(
                                    text = { Text(opt.nativeLabel) },
                                    onClick = {
                                        onSelectLocale(opt.code)
                                        langExpanded = false
                                    }
                                )
                            }
                        }
                    }

                    if (!authError.isNullOrBlank()) {
                        Surface(
                            color = MaterialTheme.colorScheme.errorContainer,
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Text(
                                text = authError,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onErrorContainer,
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }

                    // Google Credential Manager Sign-In Button
                    Button(
                        onClick = onGoogleSignInClick,
                        enabled = !authBusy,
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 52.dp)
                            .testTag("google_signin_button"),
                        shape = RoundedCornerShape(8.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = ErasBrandViolet,
                            contentColor = Color.White
                        )
                    ) {
                        if (authBusy) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                color = Color.White,
                                strokeWidth = 2.dp
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text("Google Oturumu Doğrulanıyor...")
                        } else {
                            Icon(Icons.Filled.Shield, contentDescription = null)
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = "Google Hesabıyla Güvenli Giriş Yap",
                                style = MaterialTheme.typography.labelLarge
                            )
                        }
                    }

                    // Legal & Official Disclaimer
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = "2026 Erasmus+ Program Rehberi & KVKK/GDPR Uyumu",
                                style = MaterialTheme.typography.labelMedium,
                                color = ErasSecondaryLight
                            )
                            Text(
                                text = "Projeleriniz, konsorsiyum mesajlarınız ve Avrupa ortak ilanlarınız Google hesabınızla bulutta güvenle saklanır. Bu platform Avrupa Komisyonu veya Ulusal Ajans resmî başvuru sistemi değildir.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            TextButton(
                                onClick = onOpenLegal,
                                contentPadding = PaddingValues(horizontal = 4.dp, vertical = 2.dp)
                            ) {
                                Text("Yasal Bilgilendirme ve KVKK Metni")
                            }
                        }
                    }
                }
            }
        }
    }
}
