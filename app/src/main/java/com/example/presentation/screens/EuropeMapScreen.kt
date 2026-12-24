package com.example.presentation.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.core.theme.ErasSecondaryLight
import com.example.core.theme.ErasSuccessGreen
import com.example.domain.geo.GeoLocations
import com.example.domain.model.*
import com.example.domain.rules.ErasmusRules
import com.example.domain.rules.NationalAgencies
import com.example.navigation.ScreenRoutes
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.ErasMoveLViewModel
import com.example.presentation.components.EuropeVectorMap

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EuropeMapScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    initialPinId: String?,
    onNavigate: (String) -> Unit
) {
    var selectedAction by remember { mutableStateOf(state.draft.actionCode) }
    var selectedCallYear by remember { mutableStateOf(state.draft.callYear) }
    var viewMode by remember { mutableStateOf("map") } // map | accessible_list
    var countryFilter by remember { mutableStateOf("ALL") }
    var actionFilter by remember { mutableStateOf("ALL") }
    var searchQuery by remember { mutableStateOf("") }

    var selectedPinId by remember(initialPinId) {
        mutableStateOf(initialPinId ?: state.announcements.firstOrNull()?.id)
    }
    var selectedCountryIso2 by remember { mutableStateOf("TR") }
    var requestNote by remember { mutableStateOf("") }
    var composerOpen by remember { mutableStateOf(false) }

    // Composer State
    var pickLocationMode by remember { mutableStateOf(false) }
    var annTitle by remember { mutableStateOf("") }
    var annSummary by remember { mutableStateOf("") }
    var annAction by remember { mutableStateOf(ActionCode.KA220_SCH) }
    var annType by remember { mutableStateOf(AnnouncementType.PARTNER_SEARCH) }
    var annTopic by remember { mutableStateOf("Yeşil Dönüşüm & İklim") }
    var annCountryIso2 by remember { mutableStateOf(state.profile.countryIso2) }
    var annCity by remember { mutableStateOf(state.profile.city) }
    var annDistrict by remember { mutableStateOf(state.profile.district.orEmpty()) }
    var annLon by remember { mutableDoubleStateOf(state.profile.lon) }
    var annLat by remember { mutableDoubleStateOf(state.profile.lat) }
    var locationSearchQuery by remember { mutableStateOf("") }

    val filteredAnnouncements = remember(state.announcements, countryFilter, actionFilter, searchQuery) {
        state.announcements.filter { ann ->
            val matchCountry = countryFilter == "ALL" || ann.countryIso2 == countryFilter
            val matchAction = actionFilter == "ALL" || ann.actionCode.code == actionFilter
            val q = searchQuery.trim().lowercase()
            val matchQuery = q.isBlank() ||
                ann.title.lowercase().contains(q) ||
                ann.institutionName.lowercase().contains(q) ||
                ann.city.lowercase().contains(q) ||
                ann.countryIso2.lowercase().contains(q)
            matchCountry && matchAction && matchQuery
        }
    }

    val activeAnn = remember(filteredAnnouncements, selectedPinId) {
        filteredAnnouncements.firstOrNull { it.id == selectedPinId } ?: filteredAnnouncements.firstOrNull()
    }
    val eligibility = remember(selectedCountryIso2, selectedAction, selectedCallYear) {
        ErasmusRules.evaluateCountryEligibility(selectedCountryIso2, selectedAction, selectedCallYear)
    }
    val nationalAgency = remember(selectedCountryIso2) {
        NationalAgencies.getByCountry(selectedCountryIso2)
    }
    val alreadyRequested = activeAnn != null && state.partnershipRequests.any { it.announcementId == activeAnn.id }

    LazyColumn(
        modifier = Modifier.fillMaxSize().testTag("europe_map_screen"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header & View Toggle + New Announcement Button
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.5.dp, MaterialTheme.colorScheme.primaryContainer)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Avrupa Ortak Arama & Uygunluk Haritası", style = MaterialTheme.typography.titleLarge)
                            Text(
                                "${filteredAnnouncements.size} ilan · ${selectedAction.code} (${selectedCallYear.year})",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Button(
                            onClick = { composerOpen = !composerOpen },
                            modifier = Modifier.heightIn(min = 48.dp).testTag("toggle_announcement_composer")
                        ) {
                            Icon(Icons.Filled.Campaign, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(if (composerOpen) "Formu Gizle" else "İlan Yayınla")
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = viewMode == "map",
                            onClick = { viewMode = "map" },
                            label = { Text("Vektör Harita") },
                            leadingIcon = { Icon(Icons.Filled.Map, contentDescription = null, modifier = Modifier.size(16.dp)) }
                        )
                        FilterChip(
                            selected = viewMode == "accessible_list",
                            onClick = { viewMode = "accessible_list" },
                            label = { Text("Erişilebilir Liste (${filteredAnnouncements.size})") },
                            leadingIcon = { Icon(Icons.Filled.List, contentDescription = null, modifier = Modifier.size(16.dp)) }
                        )
                        FilterChip(
                            selected = selectedCallYear == CallYear.Y2026,
                            onClick = { selectedCallYear = if (selectedCallYear == CallYear.Y2026) CallYear.Y2027 else CallYear.Y2026 },
                            label = { Text("${selectedCallYear.year} Kuralı") }
                        )
                    }

                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        label = { Text("Kurum, şehir, ülke veya başlık ara...") },
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        // Announcement Composer (with 81 TR provinces + offline search + Tap-on-Map Pick)
        if (composerOpen) {
            item {
                val suggestions = remember(locationSearchQuery) {
                    GeoLocations.searchLocalLocations(locationSearchQuery, limit = 6)
                }
                val trProvinces = remember { GeoLocations.TR_PROVINCES_SORTED }
                val districts = remember(annCountryIso2, annCity) {
                    GeoLocations.getDistrictsForCountryCity(annCountryIso2, annCity)
                }

                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.5.dp, ErasSecondaryLight)
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Yeni Kurumsal Ortak Arama İlanı", style = MaterialTheme.typography.titleMedium, color = ErasSecondaryLight)

                        OutlinedTextField(
                            value = annTitle,
                            onValueChange = { annTitle = it },
                            label = { Text("Proje / İlan Başlığı") },
                            modifier = Modifier.fillMaxWidth().testTag("composer_title_input")
                        )
                        OutlinedTextField(
                            value = annSummary,
                            onValueChange = { annSummary = it },
                            label = { Text("Aradığınız Ortak Profili & Özet") },
                            minLines = 2,
                            modifier = Modifier.fillMaxWidth().testTag("composer_summary_input")
                        )

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            ActionCode.entries.take(4).forEach { ac ->
                                FilterChip(
                                    selected = annAction == ac,
                                    onClick = { annAction = ac },
                                    label = { Text(ac.code) }
                                )
                            }
                        }

                        // Offline 81 Province + District + EU City Live Search
                        OutlinedTextField(
                            value = locationSearchQuery,
                            onValueChange = { locationSearchQuery = it },
                            label = { Text("İl / İlçe / Şehir Hızlı Ara (81 İl + AB)") },
                            leadingIcon = { Icon(Icons.Filled.LocationSearching, contentDescription = null) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        suggestions.forEach { sug ->
                            Surface(
                                onClick = {
                                    annCountryIso2 = sug.countryIso2
                                    annCity = sug.city
                                    annDistrict = sug.district.orEmpty()
                                    annLon = sug.lon
                                    annLat = sug.lat
                                    locationSearchQuery = ""
                                },
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                shape = RoundedCornerShape(6.dp)
                            ) {
                                Text(
                                    "📍 ${sug.displayName}",
                                    style = MaterialTheme.typography.bodySmall,
                                    modifier = Modifier.fillMaxWidth().padding(8.dp)
                                )
                            }
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            OutlinedTextField(
                                value = annCountryIso2,
                                onValueChange = {
                                    val iso = it.uppercase().take(2)
                                    annCountryIso2 = iso
                                    val r = GeoLocations.resolveRealCoordinates(iso, annCity, annDistrict)
                                    annLon = r.lon; annLat = r.lat
                                },
                                label = { Text("Ülke") },
                                modifier = Modifier.width(84.dp)
                            )
                            OutlinedTextField(
                                value = annCity,
                                onValueChange = {
                                    annCity = it
                                    val r = GeoLocations.resolveRealCoordinates(annCountryIso2, it, annDistrict)
                                    annLon = r.lon; annLat = r.lat
                                },
                                label = { Text("İl / Şehir") },
                                modifier = Modifier.weight(1f)
                            )
                            OutlinedTextField(
                                value = annDistrict,
                                onValueChange = {
                                    annDistrict = it
                                    val r = GeoLocations.resolveRealCoordinates(annCountryIso2, annCity, it)
                                    annLon = r.lon; annLat = r.lat
                                },
                                label = { Text("İlçe") },
                                modifier = Modifier.weight(1f)
                            )
                        }

                        if (districts.isNotEmpty()) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                districts.take(4).forEach { dist ->
                                    AssistChip(
                                        onClick = {
                                            annDistrict = dist.name
                                            annLon = dist.lon; annLat = dist.lat
                                        },
                                        label = { Text(dist.name) }
                                    )
                                }
                            }
                        } else if (annCountryIso2 == "TR") {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf("İstanbul", "Ankara", "İzmir", "Tekirdağ").forEach { pName ->
                                    AssistChip(
                                        onClick = {
                                            annCity = pName
                                            val r = GeoLocations.resolveRealCoordinates("TR", pName)
                                            annLon = r.lon; annLat = r.lat
                                        },
                                        label = { Text(pName) }
                                    )
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedButton(
                                onClick = { pickLocationMode = !pickLocationMode; viewMode = "map" },
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) {
                                Icon(Icons.Filled.MyLocation, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text(if (pickLocationMode) "Haritaya Dokunun..." else "Haritadan Nokta Seç")
                            }
                            Text(
                                "${String.format("%.2f", annLat)}°K, ${String.format("%.2f", annLon)}°D",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        Button(
                            onClick = {
                                if (annTitle.isNotBlank() && annSummary.isNotBlank()) {
                                    val created = viewModel.publishAnnouncement(
                                        actionCode = annAction,
                                        callYear = selectedCallYear,
                                        type = annType,
                                        topicTag = annTopic,
                                        title = annTitle,
                                        summary = annSummary,
                                        seekingPartnersCount = 2,
                                        durationMonths = 12,
                                        institutionName = state.profile.institutionName,
                                        countryIso2 = annCountryIso2,
                                        city = annCity,
                                        district = annDistrict.takeIf { it.isNotBlank() },
                                        lon = annLon,
                                        lat = annLat,
                                        syncToProfile = true
                                    )
                                    selectedPinId = created.id
                                    selectedCountryIso2 = created.countryIso2
                                    annTitle = ""; annSummary = ""; composerOpen = false; pickLocationMode = false
                                }
                            },
                            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("publish_announcement_button")
                        ) {
                            Text("Haritada İlanı Yayınla")
                        }
                    }
                }
            }
        }

        // Vector Map Canvas
        if (viewMode == "map") {
            item {
                EuropeVectorMap(
                    modifier = Modifier.fillMaxWidth().height(340.dp),
                    miniMode = false,
                    actionCode = selectedAction,
                    callYear = selectedCallYear,
                    announcements = filteredAnnouncements,
                    userLon = state.profile.lon,
                    userLat = state.profile.lat,
                    userCityLabel = state.profile.city,
                    selectedPinId = selectedPinId,
                    selectedCountryIso2 = selectedCountryIso2,
                    pickLocationMode = pickLocationMode,
                    pickedLonLat = if (composerOpen) annLon to annLat else null,
                    onSelectPin = { pinId ->
                        selectedPinId = pinId
                        filteredAnnouncements.firstOrNull { it.id == pinId }?.let {
                            selectedCountryIso2 = it.countryIso2
                        }
                    },
                    onSelectCountry = { iso2 -> selectedCountryIso2 = iso2 },
                    onPickCoordinates = { lon, lat ->
                        annLon = lon; annLat = lat; pickLocationMode = false
                        val nearest = GeoLocations.findNearestKnownLocation(lon, lat)
                        annCountryIso2 = nearest.first
                        annCity = nearest.second
                        annDistrict = nearest.third.orEmpty()
                    }
                )
            }
        }

        // Country Eligibility & National Agency Panel
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("${eligibility.nameTr} (${eligibility.iso2})", style = MaterialTheme.typography.titleMedium)
                        Surface(
                            color = if (eligibility.canHostOrApplyAsCoordinator) MaterialTheme.colorScheme.tertiaryContainer
                            else MaterialTheme.colorScheme.secondaryContainer,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                eligibility.badgeTr,
                                style = MaterialTheme.typography.labelSmall,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                    }
                    Text(eligibility.explanationTr, style = MaterialTheme.typography.bodySmall)
                    nationalAgency?.let { na ->
                        Text(
                            "Ulusal Ajans (${na.agencyCode}): ${na.agencyName}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }
        }

        // Selected Announcement Detail + Partnership Request
        activeAnn?.let { ann ->
            item {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.5.dp, ErasBrandViolet)
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(4.dp)) {
                                Text(
                                    "${ann.actionCode.code} · ${ann.partnerSearchStatus.labelTr}",
                                    style = MaterialTheme.typography.labelSmall,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                )
                            }
                            Text(ann.publishedLabelTr, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }

                        Text(ann.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text(
                            "${ann.institutionName} · ${ann.district?.let { "$it / " } ?: ""}${ann.city}, ${ann.countryIso2} (OID: ${ann.oid})",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(ann.summary, style = MaterialTheme.typography.bodyMedium)

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            AssistChip(onClick = {}, label = { Text("${ann.durationMonths} Ay") })
                            AssistChip(onClick = {}, label = { Text("${ann.seekingPartnersCount} Ortak Aranıyor") })
                        }

                        if (!alreadyRequested) {
                            OutlinedTextField(
                                value = requestNote,
                                onValueChange = { requestNote = it },
                                label = { Text("Ortaklık Tanışma Mesajı") },
                                modifier = Modifier.fillMaxWidth()
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = {
                                    if (!alreadyRequested) {
                                        viewModel.sendPartnershipRequest(ann, requestNote)
                                        requestNote = ""
                                    } else {
                                        onNavigate(ScreenRoutes.MESSAGES)
                                    }
                                },
                                modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("send_partnership_request_button")
                            ) {
                                Icon(
                                    if (alreadyRequested) Icons.Filled.CheckCircle else Icons.Filled.Handshake,
                                    contentDescription = null,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(Modifier.width(6.dp))
                                Text(if (alreadyRequested) "İstek Gönderildi · Mesajlara Git" else "Ortaklık İsteği Gönder")
                            }
                            OutlinedButton(
                                onClick = { onNavigate(ScreenRoutes.partnersWithId(ann.id)) },
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) {
                                Text("Profili Gör")
                            }
                        }
                    }
                }
            }
        }

        // Announcement Cards List
        items(filteredAnnouncements, key = { it.id }) { ann ->
            val selected = ann.id == activeAnn?.id
            Surface(
                onClick = {
                    selectedPinId = ann.id
                    selectedCountryIso2 = ann.countryIso2
                },
                shape = RoundedCornerShape(10.dp),
                color = if (selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.25f)
                else MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, if (selected) ErasBrandViolet else MaterialTheme.colorScheme.outlineVariant)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text("${ann.countryIso2} · ${ann.city} · ${ann.actionCode.code}", style = MaterialTheme.typography.labelSmall, color = ErasBrandViolet)
                        Text(ann.institutionName, style = MaterialTheme.typography.titleSmall)
                        Text(ann.title, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    if (!ann.isDemoData) {
                        Surface(color = ErasSuccessGreen.copy(alpha = 0.15f), shape = RoundedCornerShape(4.dp)) {
                            Text("CANLI", style = MaterialTheme.typography.labelSmall, color = ErasSuccessGreen, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                        }
                    }
                }
            }
        }
    }
}
