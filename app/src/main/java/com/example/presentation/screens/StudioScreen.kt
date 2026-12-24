package com.example.presentation.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.core.theme.ErasSecondaryLight
import com.example.domain.i18n.Localization
import com.example.domain.model.*
import com.example.domain.rules.DemoData
import com.example.domain.rules.FormWorkflow
import com.example.navigation.ScreenRoutes
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.ErasMoveLViewModel
import com.example.presentation.components.EuropeVectorMap
import com.example.presentation.components.InitialsAvatar
import com.example.presentation.components.StepExampleBottomSheet

private val STUDIO_ACTION_CARDS = listOf(
    Triple(ActionCode.KA122_SCH, "Okul Hareketliliği", "6–18 Ay · Öğrenci & Personel"),
    Triple(ActionCode.KA121_VET, "Akredite VET", "15–24 Ay · Mesleki Eğitim"),
    Triple(ActionCode.KA122_ADU, "Yetişkin Eğitimi KA1", "6–18 Ay · Personel & Öğrenici"),
    Triple(ActionCode.KA210_SCH, "Küçük Ölçekli Okul", "6–24 Ay · 30K / 60K EUR"),
    Triple(ActionCode.KA210_YOU, "Küçük Ölçekli Gençlik", "6–24 Ay · 30K / 60K EUR"),
    Triple(ActionCode.KA220_SCH, "İş Birliği Ortaklığı", "12–36 Ay · 120K–400K EUR")
)

private val AGE_GROUPS = listOf(
    "7–11 Yaş (İlkokul)",
    "11–14 Yaş (Ortaokul)",
    "15–18 Yaş (Lise Öğrencileri ve STEM Öğretmenleri)",
    "18–25 Yaş (Gençlik & VET)",
    "25+ Yaş (Yetişkin Eğitimi & Personel)"
)

@Composable
fun StudioScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    onNavigate: (String) -> Unit
) {
    val t = remember(state.localeCode) { Localization.getUiStrings(state.localeCode) }
    val draft = state.draft
    val completeness = remember(draft) { FormWorkflow.evaluateStepCompleteness(draft) }

    var participantListExpanded by remember { mutableStateOf(false) }
    var newParticipantName by remember { mutableStateOf("") }
    var newParticipantCountry by remember { mutableStateOf("TR") }
    var newParticipantRole by remember { mutableStateOf("Teacher / Öğretmen") }
    var useMyIdeaEnabled by remember { mutableStateOf(false) }
    var customIdea by remember { mutableStateOf("") }

    var exampleTarget by remember { mutableStateOf<ExampleTargetKey?>(null) }
    var samplesSheetOpen by remember { mutableStateOf(false) }
    var savedSheetOpen by remember { mutableStateOf(false) }
    var calendarSheetOpen by remember { mutableStateOf(false) }
    var aiReviewModalOpen by remember { mutableStateOf(false) }

    exampleTarget?.let { key ->
        StepExampleBottomSheet(
            targetKey = key,
            actionCode = draft.actionCode,
            onDismiss = { exampleTarget = null }
        )
    }

    if (samplesSheetOpen) {
        SamplesDialog(
            onSelectSample = { sample ->
                viewModel.loadSampleDraft(sample)
                samplesSheetOpen = false
                onNavigate(ScreenRoutes.CO_DEVELOPMENT)
            },
            onDismiss = { samplesSheetOpen = false }
        )
    }

    if (savedSheetOpen) {
        SavedProjectsDialog(
            savedProjects = state.savedProjects,
            onOpenWorkspace = {
                savedSheetOpen = false
                onNavigate(ScreenRoutes.coDevWithMode(mode = "manual"))
            },
            onDismiss = { savedSheetOpen = false }
        )
    }

    if (calendarSheetOpen) {
        Calendar2027Dialog(onDismiss = { calendarSheetOpen = false })
    }

    if (aiReviewModalOpen && state.aiProposalPlan != null) {
        AiStudioPlanDialog(
            plan = state.aiProposalPlan,
            onApplyAll = {
                viewModel.applyAllAiSections()
                aiReviewModalOpen = false
                onNavigate(ScreenRoutes.CO_DEVELOPMENT)
            },
            onApplySingle = { key -> viewModel.applyAiSection(key) },
            onBypassClarification = {
                viewModel.generateAiProposal(
                    userIdea = customIdea.ifBlank { draft.title },
                    targetAction = draft.actionCode,
                    bypassClarification = true
                )
            },
            onDismiss = { aiReviewModalOpen = false }
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("studio_screen_list"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Hero Header & Quick Mode CTA
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.5.dp, MaterialTheme.colorScheme.primaryContainer)
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = t.startFromIdeaTitle,
                                style = MaterialTheme.typography.headlineSmall,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = t.workspaceSubtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Surface(
                            color = MaterialTheme.colorScheme.primaryContainer,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = "%${completeness.overallPct} Hazır",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = {
                                viewModel.generateAiProposal(
                                    userIdea = if (useMyIdeaEnabled && customIdea.isNotBlank()) customIdea else draft.title,
                                    targetAction = draft.actionCode,
                                    bypassClarification = false
                                )
                                aiReviewModalOpen = true
                            },
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp)
                                .testTag("studio_ai_start_button")
                        ) {
                            Icon(Icons.Filled.AutoAwesome, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(t.startWithAiBtn, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        OutlinedButton(
                            onClick = { onNavigate(ScreenRoutes.coDevWithMode(mode = "manual")) },
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp)
                                .testTag("studio_manual_form_button")
                        ) {
                            Icon(Icons.Filled.Description, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(t.manualFormBtn, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                    }

                    // Quick shortcuts strip (Samples, Saved, Calendar, Setup)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AssistChip(
                            onClick = { samplesSheetOpen = true },
                            label = { Text("Örnek Taslaklar") },
                            leadingIcon = { Icon(Icons.Filled.LibraryBooks, contentDescription = null, modifier = Modifier.size(16.dp)) },
                            modifier = Modifier.testTag("studio_samples_chip")
                        )
                        AssistChip(
                            onClick = { savedSheetOpen = true },
                            label = { Text("Projelerim (${state.savedProjects.size})") },
                            leadingIcon = { Icon(Icons.Filled.Bookmark, contentDescription = null, modifier = Modifier.size(16.dp)) },
                            modifier = Modifier.testTag("studio_saved_chip")
                        )
                        AssistChip(
                            onClick = { calendarSheetOpen = true },
                            label = { Text("2027 Takvim") },
                            leadingIcon = { Icon(Icons.Filled.CalendarMonth, contentDescription = null, modifier = Modifier.size(16.dp)) },
                            modifier = Modifier.testTag("studio_calendar_chip")
                        )
                    }
                }
            }
        }

        // Mini Europe Partner Map Preview Card
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(t.euMapCta, style = MaterialTheme.typography.titleMedium)
                            Text(
                                "${state.announcements.size} aktif kurum · ${state.profile.city} (${state.profile.countryIso2})",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        TextButton(
                            onClick = { onNavigate(ScreenRoutes.EUROPE_MAP) },
                            modifier = Modifier.testTag("open_full_map_button")
                        ) {
                            Text("Tam Harita")
                            Spacer(Modifier.width(4.dp))
                            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(16.dp))
                        }
                    }

                    EuropeVectorMap(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(190.dp)
                            .clickable { onNavigate(ScreenRoutes.EUROPE_MAP) },
                        miniMode = true,
                        actionCode = draft.actionCode,
                        callYear = draft.callYear,
                        announcements = state.announcements,
                        userLon = state.profile.lon,
                        userLat = state.profile.lat,
                        userCityLabel = state.profile.city,
                        selectedPinId = state.announcements.firstOrNull()?.id
                    )
                }
            }
        }

        // Step 1: Project Type / ActionCode Selection
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(t.step1ProjectType, style = MaterialTheme.typography.titleMedium)
                        IconButton(onClick = { exampleTarget = ExampleTargetKey.STUDIO_PROJECT_TYPE }) {
                            Icon(Icons.Filled.HelpOutline, contentDescription = "Proje türü bilgisi")
                        }
                    }

                    STUDIO_ACTION_CARDS.chunked(2).forEach { rowItems ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            rowItems.forEach { (code, title, subtitle) ->
                                val selected = draft.actionCode == code
                                Surface(
                                    onClick = { viewModel.switchActionTemplate(code) },
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("action_card_${code.code}"),
                                    shape = RoundedCornerShape(10.dp),
                                    color = if (selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                                    else MaterialTheme.colorScheme.surfaceContainerLow,
                                    border = BorderStroke(
                                        width = if (selected) 1.5.dp else 1.dp,
                                        color = if (selected) ErasBrandViolet else MaterialTheme.colorScheme.outlineVariant
                                    )
                                ) {
                                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = code.code,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = if (selected) ErasBrandViolet else MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                            if (selected) {
                                                Icon(Icons.Filled.CheckCircle, contentDescription = "Seçili", tint = ErasBrandViolet, modifier = Modifier.size(16.dp))
                                            }
                                        }
                                        Text(title, style = MaterialTheme.typography.labelLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Step 2: Target Age Group
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(t.step2TargetAge, style = MaterialTheme.typography.titleMedium)
                        IconButton(onClick = { exampleTarget = ExampleTargetKey.STUDIO_AGE }) {
                            Icon(Icons.Filled.HelpOutline, contentDescription = "Hedef yaş grubu bilgisi")
                        }
                    }
                    AGE_GROUPS.forEach { age ->
                        val selected = draft.targetAgeGroup == age
                        FilterChip(
                            selected = selected,
                            onClick = { viewModel.updateDraft { it.copy(targetAgeGroup = age) } },
                            label = { Text(age) },
                            leadingIcon = if (selected) {
                                { Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp)) }
                            } else null,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        }

        // Participants Addition Section
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.primaryContainer)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Icon(Icons.Filled.PersonAdd, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Text("${t.participantsTitle} (${state.studioParticipants.size})", style = MaterialTheme.typography.titleMedium)
                        }
                        Row {
                            IconButton(onClick = { exampleTarget = ExampleTargetKey.STUDIO_PARTICIPANTS }) {
                                Icon(Icons.Filled.HelpOutline, contentDescription = "Katılımcı bilgisi")
                            }
                            TextButton(onClick = { participantListExpanded = !participantListExpanded }) {
                                Text(if (participantListExpanded) "Gizle" else "Liste")
                            }
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        state.studioParticipants.take(4).forEach { pt ->
                            InputChip(
                                selected = false,
                                onClick = { participantListExpanded = true },
                                label = { Text("${pt.name.substringBefore(" ")} (${pt.country})", maxLines = 1) },
                                avatar = { InitialsAvatar(pt.name, pt.colorHex, sizeDp = 24) },
                                modifier = Modifier.weight(1f, fill = false)
                            )
                        }
                    }

                    OutlinedTextField(
                        value = newParticipantName,
                        onValueChange = { newParticipantName = it },
                        label = { Text("Katılımcı Adı Soyadı") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = newParticipantCountry,
                            onValueChange = { newParticipantCountry = it.uppercase().take(2) },
                            label = { Text("Ülke") },
                            singleLine = true,
                            modifier = Modifier.width(88.dp)
                        )
                        OutlinedTextField(
                            value = newParticipantRole,
                            onValueChange = { newParticipantRole = it },
                            label = { Text("Rol") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        Button(
                            onClick = {
                                viewModel.addStudioParticipant(newParticipantName, newParticipantCountry, newParticipantRole)
                                newParticipantName = ""
                            },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) {
                            Icon(Icons.Filled.Add, contentDescription = "Katılımcı Ekle")
                        }
                    }

                    if (participantListExpanded) {
                        HorizontalDivider()
                        state.studioParticipants.forEach { pt ->
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${pt.name} (${pt.country})", style = MaterialTheme.typography.bodyMedium)
                                    Text(pt.role, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                TextButton(onClick = { viewModel.removeStudioParticipant(pt.id) }) {
                                    Text("Kaldır", color = MaterialTheme.colorScheme.error)
                                }
                            }
                        }
                    }
                }
            }
        }

        // Custom Project Topic Switch & Primary AI CTA
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(t.customTopicTitle, style = MaterialTheme.typography.titleMedium)
                            Text(t.customTopicDesc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(
                            checked = useMyIdeaEnabled,
                            onCheckedChange = { useMyIdeaEnabled = it },
                            modifier = Modifier.testTag("custom_topic_switch")
                        )
                    }

                    OutlinedTextField(
                        value = customIdea,
                        onValueChange = { customIdea = it },
                        enabled = useMyIdeaEnabled,
                        label = { Text(t.customTopicFieldLabel) },
                        placeholder = { Text(t.customTopicPlaceholder) },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth().testTag("custom_topic_input")
                    )

                    Button(
                        onClick = {
                            viewModel.generateAiProposal(
                                userIdea = if (useMyIdeaEnabled && customIdea.isNotBlank()) customIdea else draft.title,
                                targetAction = draft.actionCode,
                                bypassClarification = false
                            )
                            aiReviewModalOpen = true
                        },
                        enabled = !state.aiBusy,
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 52.dp)
                            .testTag("studio_bottom_generate_ai_button"),
                        colors = ButtonDefaults.buttonColors(containerColor = ErasBrandViolet)
                    ) {
                        if (state.aiBusy) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = androidx.compose.ui.graphics.Color.White)
                            Spacer(Modifier.width(8.dp))
                            Text(t.generatingFullProjectBtn)
                        } else {
                            Icon(Icons.Filled.AutoAwesome, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text(t.generateWithAiBtn)
                        }
                    }
                }
            }
        }

        // Connected Coordinators & Project Groups + Live News Strip
        item {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(t.myFriends, style = MaterialTheme.typography.titleMedium)
                        TextButton(onClick = { onNavigate(ScreenRoutes.PARTNERS) }) {
                            Text("Tüm Ortaklar")
                        }
                    }
                    DemoData.WELCOME_FRIENDS.forEach { friend ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                                InitialsAvatar(friend.name, if (friend.online) 0xFF0F766E else 0xFF64748B, 32)
                                Column {
                                    Text("${friend.name} (${friend.countryIso2})", style = MaterialTheme.typography.bodyMedium)
                                    Text(friend.institution, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                            TextButton(onClick = { onNavigate(ScreenRoutes.MESSAGES) }) {
                                Text("Mesaj")
                            }
                        }
                    }

                    HorizontalDivider()
                    Text(t.liveNewsTitle, style = MaterialTheme.typography.titleMedium)
                    DemoData.LIVE_NEWS.forEach { news ->
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Text(news.badge, style = MaterialTheme.typography.labelSmall, color = ErasSecondaryLight)
                                    Text("· ${news.dateLabel}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                Text(news.title, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SamplesDialog(
    onSelectSample: (ProjectPreparationDraft) -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Hazır Eylem Şablonları & Örnekler") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                DemoData.SAMPLE_DRAFTS.forEach { s ->
                    Surface(
                        onClick = { onSelectSample(s) },
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        color = MaterialTheme.colorScheme.surfaceContainerLow
                    ) {
                        Column(modifier = Modifier.fillMaxWidth().padding(10.dp)) {
                            Text("${s.actionCode.code} · ${s.durationMonths} Ay", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                            Text(s.title, style = MaterialTheme.typography.titleSmall)
                            Text(s.summary, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Kapat") }
        }
    )
}

@Composable
private fun SavedProjectsDialog(
    savedProjects: List<SavedProjectItem>,
    onOpenWorkspace: () -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Kayıtlı Taslaklarım (${savedProjects.size})") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                savedProjects.forEach { item ->
                    Surface(
                        onClick = onOpenWorkspace,
                        shape = RoundedCornerShape(8.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Column(modifier = Modifier.fillMaxWidth().padding(10.dp)) {
                            Text("${item.actionCode.code} · ${item.statusLabel}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                            Text(item.title, style = MaterialTheme.typography.titleSmall)
                            Text("Son kayıt: ${item.updatedAt}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = onOpenWorkspace) { Text("Çalışma Alanına Git") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Kapat") }
        }
    )
}

@Composable
private fun Calendar2027Dialog(onDismiss: () -> Unit) {
    val months = listOf("Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara")
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("2026–2027 Erasmus+ Başvuru Takvimi") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                DemoData.CALENDAR_2027_EVENTS.forEach { ev ->
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(10.dp),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(6.dp)) {
                                Text(
                                    "${ev.dayOfMonth} ${months[ev.monthIndex]}",
                                    style = MaterialTheme.typography.labelSmall,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                            Column {
                                Text(ev.title, style = MaterialTheme.typography.labelLarge)
                                Text("${ev.category} · ${ev.actionHint}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Kapat") } }
    )
}

@Composable
private fun AiStudioPlanDialog(
    plan: AiProposalPlan,
    onApplyAll: () -> Unit,
    onApplySingle: (FormSectionKey) -> Unit,
    onBypassClarification: () -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                if (plan.clarificationNeeded) "Proje Bağlamını Netleştirin" else "10 Adımlı YZ Taslak Önerisi",
                style = MaterialTheme.typography.titleLarge
            )
        },
        text = {
            LazyColumn(
                modifier = Modifier.fillMaxWidth().heightIn(max = 380.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (plan.clarificationNeeded) {
                    item {
                        Text(plan.clarificationQuestionTr.orEmpty(), style = MaterialTheme.typography.bodyMedium)
                    }
                    items(plan.clarificationTipsTr.size) { i ->
                        Text("• ${plan.clarificationTipsTr[i]}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                    }
                } else {
                    item {
                        Text("Kaynak: ${plan.mode} · ${plan.targetActionCode.code}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                    }
                    items(plan.sections.size) { idx ->
                        val card = plan.sections[idx]
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("${card.stepNumber}. ${card.titleTr}", style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f))
                                    TextButton(onClick = { onApplySingle(card.sectionKey) }) {
                                        Text(if (card.status == AiStepStatus.APPLIED) "Uygulandı ✓" else "Uygula")
                                    }
                                }
                                Text(card.proposedSummaryTr, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            if (plan.clarificationNeeded) {
                Button(onClick = onBypassClarification) {
                    Text("Yine de Taslak Üret")
                }
            } else {
                Button(onClick = onApplyAll, modifier = Modifier.testTag("ai_apply_all_button")) {
                    Text("Tümünü Taslağa Uygula & Forma Geç")
                }
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Kapat") }
        }
    )
}
