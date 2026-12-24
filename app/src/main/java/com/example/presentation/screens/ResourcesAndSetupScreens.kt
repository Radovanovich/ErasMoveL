package com.example.presentation.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.core.theme.ErasSuccessBg
import com.example.core.theme.ErasSuccessGreen
import com.example.core.theme.ErasWarningAmber
import com.example.core.theme.ErasWarningBg
import com.example.domain.geo.GeoLocations
import com.example.domain.i18n.Localization
import com.example.domain.model.*
import com.example.domain.rules.ErasmusRules
import com.example.domain.rules.NationalAgencies
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.ErasMoveLViewModel

@Composable
fun ResourcesScreen(
    state: ErasMoveLUiState
) {
    val uriHandler = LocalUriHandler.current
    var selectedYear by remember { mutableStateOf(state.draft.callYear) }
    var agencyQuery by remember { mutableStateOf("") }
    val yearMeta = ErasmusRules.CALL_SOURCES[selectedYear]!!

    val filteredAgencies = remember(agencyQuery) {
        if (agencyQuery.isBlank()) NationalAgencies.DIRECTORY
        else {
            val q = agencyQuery.lowercase()
            NationalAgencies.DIRECTORY.filter {
                it.countryNameTr.lowercase().contains(q) ||
                    it.countryNameEn.lowercase().contains(q) ||
                    it.agencyCode.lowercase().contains(q) ||
                    it.agencyName.lowercase().contains(q)
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Çağrı Kütüphanesi & 33 Ulusal Ajans", style = MaterialTheme.typography.titleLarge)

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            CallYear.entries.forEach { yr ->
                FilterChip(
                    selected = selectedYear == yr,
                    onClick = { selectedYear = yr },
                    label = { Text("${yr.year} Çağrı Kuralları") }
                )
            }
        }

        Surface(
            color = if (yearMeta.verificationState == CountryVerificationState.VERIFIED) ErasSuccessBg else ErasWarningBg,
            shape = RoundedCornerShape(10.dp)
        ) {
            Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    yearMeta.versionLabel,
                    style = MaterialTheme.typography.labelLarge,
                    color = if (yearMeta.verificationState == CountryVerificationState.VERIFIED) ErasSuccessGreen else ErasWarningAmber
                )
                Text("${yearMeta.sourceTitle} · Doğrulama: ${yearMeta.verifiedAt}", style = MaterialTheme.typography.bodySmall)
                yearMeta.missingOrPendingNote?.let { note ->
                    Text(note, style = MaterialTheme.typography.bodySmall, color = ErasWarningAmber)
                }
            }
        }

        Text("7 Resmî Eylem Kodu Karşılaştırması", style = MaterialTheme.typography.titleMedium)
        ActionCode.entries.forEach { code ->
            val spec = remember(code, selectedYear) { ErasmusRules.getActionRuleSpec(code, selectedYear) }
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                shape = RoundedCornerShape(12.dp)
            ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${spec.actionCode.code} · ${spec.shortTitleTr}", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                        Text("${spec.minDurationMonths}–${spec.maxDurationMonths} Ay", style = MaterialTheme.typography.labelMedium)
                    }
                    Text("Ortaklık: ${spec.partnershipRule.ruleSummaryTr}", style = MaterialTheme.typography.bodySmall)
                    Text(
                        if (spec.budgetModel == BudgetModel.LUMP_SUM) "Sabit Hibe: ${spec.lumpSumTiersEur.joinToString(" / ")} € · Geçme Barajı: ${spec.totalPassThreshold}/100"
                        else "Bütçe: Birim Maliyet (Seyahat + Bireysel + Kurumsal) · Baraj: ${spec.totalPassThreshold}/100",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        Text("Resmî AB & Ulusal Portallar", style = MaterialTheme.typography.titleMedium)
        NationalAgencies.OFFICIAL_PLATFORMS.forEach { plat ->
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                shape = RoundedCornerShape(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(plat.title, style = MaterialTheme.typography.titleSmall)
                        Text(plat.org, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        Text(plat.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    IconButton(onClick = { runCatching { uriHandler.openUri(plat.url) } }) {
                        Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = "Portalı Aç")
                    }
                }
            }
        }

        Text("33 Program Ülkesi Ulusal Ajansları", style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(
            value = agencyQuery,
            onValueChange = { agencyQuery = it },
            label = { Text("Ajans kodu (TR01, DE03...) veya ülke ara") },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().testTag("agency_search_input")
        )

        filteredAgencies.forEach { ag ->
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                shape = RoundedCornerShape(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(8.dp)) {
                        Text(ag.countryIso2, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${ag.countryNameTr} · ${ag.agencyCode}", style = MaterialTheme.typography.titleSmall)
                        Text(ag.agencyName, style = MaterialTheme.typography.bodySmall)
                        Text(ag.sectorsNoteTr, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    IconButton(onClick = { runCatching { uriHandler.openUri(ag.officialUrl) } }) {
                        Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = "${ag.countryNameTr} Ajansı Sitesi")
                    }
                }
            }
        }

        Spacer(Modifier.height(16.dp))
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun InstitutionSetupScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    onSavedNavigateBack: () -> Unit
) {
    val p = state.profile
    var instName by remember(p.institutionName) { mutableStateOf(p.institutionName) }
    var oid by remember(p.oid) { mutableStateOf(p.oid) }
    var countryIso2 by remember(p.countryIso2) { mutableStateOf(p.countryIso2) }
    var city by remember(p.city) { mutableStateOf(p.city) }
    var district by remember(p.district) { mutableStateOf(p.district.orEmpty()) }
    var instType by remember(p.institutionType) { mutableStateOf(p.institutionType) }
    var coordName by remember(p.coordinatorName) { mutableStateOf(p.coordinatorName) }
    var coordTitle by remember(p.coordinatorTitle) { mutableStateOf(p.coordinatorTitle) }
    var coordEmail by remember(p.coordinatorEmail) { mutableStateOf(p.coordinatorEmail) }
    var accredited by remember(p.accredited) { mutableStateOf(p.accredited) }
    var targetActions by remember(p.targetActions) { mutableStateOf(p.targetActions.toSet()) }
    var countryMenuOpen by remember { mutableStateOf(false) }

    val resolvedPreview = remember(countryIso2, city, district, instName) {
        GeoLocations.resolveRealCoordinates(countryIso2, city, district, instName)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Kurum Profili, OID & Harita Konumu", style = MaterialTheme.typography.titleLarge)
        Text(
            "Kurumunuzun il/ilçe konumunu girerek haritadaki gerçek enlem-boylam pinini ve varsayılan ortaklık bilgilerini güncelleyin.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("1. Kurum Kimliği & ORS OID", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                OutlinedTextField(value = instName, onValueChange = { instName = it }, label = { Text("Kurum Resmî Adı") }, singleLine = true, modifier = Modifier.fillMaxWidth().testTag("setup_institution_name"))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = oid, onValueChange = { oid = it.uppercase().take(12) }, label = { Text("OID (E10...)") }, singleLine = true, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = instType, onValueChange = { instType = it }, label = { Text("Kurum Türü") }, singleLine = true, modifier = Modifier.weight(1.4f))
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Erasmus+ Akreditasyonu Mevcut", style = MaterialTheme.typography.bodyMedium)
                    Switch(checked = accredited, onCheckedChange = { accredited = it })
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("2. Coğrafi Konum (81 İl/İlçe & AB Şehirleri)", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                ExposedDropdownMenuBox(
                    expanded = countryMenuOpen,
                    onExpandedChange = { countryMenuOpen = !countryMenuOpen }
                ) {
                    OutlinedTextField(
                        value = countryIso2,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Program Ülkesi") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = countryMenuOpen) },
                        modifier = Modifier.menuAnchor(MenuAnchorType.PrimaryNotEditable).fillMaxWidth()
                    )
                    ExposedDropdownMenu(expanded = countryMenuOpen, onDismissRequest = { countryMenuOpen = false }) {
                        Localization.PROGRAMME_COUNTRIES.forEach { opt ->
                            DropdownMenuItem(
                                text = { Text("${opt.iso2} · ${opt.nameTr}") },
                                onClick = { countryIso2 = opt.iso2; countryMenuOpen = false }
                            )
                        }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("İl / Şehir") }, singleLine = true, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = district, onValueChange = { district = it }, label = { Text("İlçe (TR)") }, singleLine = true, modifier = Modifier.weight(1f))
                }
                Surface(color = MaterialTheme.colorScheme.surfaceContainerLow, shape = RoundedCornerShape(8.dp)) {
                    Text(
                        "Çözümlenen Konum: ${resolvedPreview.displayLabel} (${String.format("%.4f", resolvedPreview.lat)}, ${String.format("%.4f", resolvedPreview.lon)})",
                        style = MaterialTheme.typography.labelSmall,
                        modifier = Modifier.fillMaxWidth().padding(10.dp)
                    )
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("3. Koordinatör & Hedef Eylem Kodları", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                OutlinedTextField(value = coordName, onValueChange = { coordName = it }, label = { Text("Koordinatör Adı Soyadı") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = coordTitle, onValueChange = { coordTitle = it }, label = { Text("Unvan") }, singleLine = true, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = coordEmail, onValueChange = { coordEmail = it }, label = { Text("E-posta") }, singleLine = true, modifier = Modifier.weight(1f))
                }
                Text("Hedeflenen Eylemler", style = MaterialTheme.typography.labelMedium)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(ActionCode.KA122_SCH, ActionCode.KA210_SCH, ActionCode.KA220_SCH, ActionCode.KA122_ADU).forEach { code ->
                        FilterChip(
                            selected = code in targetActions,
                            onClick = {
                                targetActions = if (code in targetActions) targetActions - code else targetActions + code
                            },
                            label = { Text(code.code, style = MaterialTheme.typography.labelSmall) }
                        )
                    }
                }
            }
        }

        Button(
            onClick = {
                viewModel.updateProfile(
                    p.copy(
                        institutionName = instName.trim().ifBlank { p.institutionName },
                        oid = oid.trim(),
                        countryIso2 = countryIso2,
                        city = city.trim(),
                        district = district.trim().takeIf { it.isNotBlank() },
                        institutionType = instType.trim(),
                        coordinatorName = coordName.trim(),
                        coordinatorTitle = coordTitle.trim(),
                        coordinatorEmail = coordEmail.trim(),
                        accredited = accredited,
                        targetActions = targetActions.toList().ifEmpty { listOf(ActionCode.KA220_SCH) }
                    )
                )
                onSavedNavigateBack()
            },
            modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp).testTag("save_institution_setup_button")
        ) {
            Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(6.dp))
            Text("Kurum Profilini Kaydet & Stüdyoya Dön")
        }

        Spacer(Modifier.height(16.dp))
    }
}
