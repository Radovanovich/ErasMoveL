package com.example.presentation.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.core.theme.ErasSuccessBg
import com.example.core.theme.ErasSuccessGreen
import com.example.domain.model.*
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.ErasMoveLViewModel
import com.example.presentation.components.InitialsAvatar

@Composable
fun PartnersScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    initialAnnouncementId: String? = null,
    onOpenMapPin: (String) -> Unit,
    onOpenMessages: () -> Unit
) {
    var tabIdx by remember { mutableStateOf(0) } // 0: EU İlanları, 1: Ekip & Meslektaşlar
    var query by remember { mutableStateOf("") }
    var selectedAnn by remember(initialAnnouncementId, state.announcements) {
        mutableStateOf(
            initialAnnouncementId?.let { id -> state.announcements.firstOrNull { it.id == id } }
        )
    }
    var requestNote by remember { mutableStateOf("") }
    var showInviteDialog by remember { mutableStateOf(false) }

    selectedAnn?.let { ann ->
        BackHandler { selectedAnn = null }
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            TextButton(
                onClick = { selectedAnn = null },
                modifier = Modifier.heightIn(min = 48.dp)
            ) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null)
                Spacer(Modifier.width(6.dp))
                Text("Tüm Ortak İlanlarına Dön")
            }

            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, ErasBrandViolet),
                shape = RoundedCornerShape(14.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        AssistChip(onClick = {}, label = { Text("${ann.countryIso2} · ${ann.actionCode.code}") })
                        AssistChip(onClick = {}, label = { Text(ann.partnerSearchStatus.labelTr) })
                        if (ann.accredited) {
                            AssistChip(onClick = {}, label = { Text("Akredite") })
                        }
                    }
                    Text(ann.title, style = MaterialTheme.typography.titleLarge)
                    Text("${ann.institutionName} · ${ann.city}${ann.district?.let { " / $it" } ?: ""}", style = MaterialTheme.typography.titleSmall, color = ErasBrandViolet)
                    Text(ann.summary, style = MaterialTheme.typography.bodyMedium)
                    HorizontalDivider()
                    Text("Kurumsal Bilgiler & İletişim", style = MaterialTheme.typography.titleSmall)
                    Text("OID: ${ann.oid} · Hedef Yaş: ${ann.targetAgeRange}", style = MaterialTheme.typography.bodySmall)
                    Text("Ölçek: ${ann.studentStaffRatio} · Diller: ${ann.languages.joinToString(", ")}", style = MaterialTheme.typography.bodySmall)
                    Text("Yetkili: ${ann.contactPerson} (${ann.contactRole})", style = MaterialTheme.typography.bodySmall)
                    Text("E-posta: ${ann.contactEmail}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

                    if (ann.openProposals.isNotEmpty()) {
                        HorizontalDivider()
                        Text("Açık Ortaklık Paketleri", style = MaterialTheme.typography.titleSmall)
                        ann.openProposals.forEach { op ->
                            Surface(color = MaterialTheme.colorScheme.surfaceContainerLow, shape = RoundedCornerShape(8.dp)) {
                                Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text(op.title, style = MaterialTheme.typography.labelLarge)
                                    Text(op.meta, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                    Text(op.description, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }

                    OutlinedTextField(
                        value = requestNote,
                        onValueChange = { requestNote = it },
                        label = { Text("Ortaklık Daveti / İş Birliği Mesajı") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                viewModel.sendPartnershipRequest(ann, requestNote)
                                requestNote = ""
                                onOpenMessages()
                            },
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("partner_send_request_button")
                        ) {
                            Icon(Icons.Filled.Handshake, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Ortaklık İsteği Gönder")
                        }
                        OutlinedButton(
                            onClick = { onOpenMapPin(ann.id) },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) {
                            Icon(Icons.Filled.Map, contentDescription = "Haritada Göster")
                        }
                    }
                }
            }
        }
        return
    }

    val filteredAnnouncements = remember(state.announcements, query) {
        if (query.isBlank()) state.announcements
        else {
            val q = query.lowercase()
            state.announcements.filter {
                it.institutionName.lowercase().contains(q) ||
                    it.title.lowercase().contains(q) ||
                    it.countryIso2.lowercase().contains(q) ||
                    it.city.lowercase().contains(q) ||
                    it.topicTag.lowercase().contains(q)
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
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("Avrupa Ortak Ağı & Kurumlar", style = MaterialTheme.typography.titleLarge)
                Text("${state.announcements.size} ilan · ${state.colleagues.size} ağ bağlantısı", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            FilledTonalButton(
                onClick = { showInviteDialog = true },
                modifier = Modifier.heightIn(min = 48.dp).testTag("invite_colleague_button")
            ) {
                Icon(Icons.Filled.PersonAdd, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text("Davet Et")
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = tabIdx == 0, onClick = { tabIdx = 0 }, label = { Text("EU Ortak İlanları (${filteredAnnouncements.size})") })
            FilterChip(selected = tabIdx == 1, onClick = { tabIdx = 1 }, label = { Text("Meslektaşlar (${state.colleagues.size})") })
        }

        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            label = { Text("Ülke, şehir, kurum veya konu ara...") },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().testTag("partners_search_input")
        )

        if (tabIdx == 0) {
            if (filteredAnnouncements.isEmpty()) {
                Surface(color = MaterialTheme.colorScheme.surfaceContainerLow, shape = RoundedCornerShape(12.dp)) {
                    Text("Aramanızla eşleşen ortaklık ilanı bulunamadı.", modifier = Modifier.fillMaxWidth().padding(16.dp))
                }
            } else {
                filteredAnnouncements.forEach { ann ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().clickable { selectedAnn = ann }
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text("${ann.countryIso2} · ${ann.city}", style = MaterialTheme.typography.labelLarge, color = ErasBrandViolet)
                                AssistChip(onClick = { selectedAnn = ann }, label = { Text(ann.actionCode.code, style = MaterialTheme.typography.labelSmall) })
                            }
                            Text(ann.institutionName, style = MaterialTheme.typography.titleMedium)
                            Text(ann.title, style = MaterialTheme.typography.bodyMedium)
                            Text(ann.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    onClick = { selectedAnn = ann },
                                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                                ) {
                                    Text("Profili İncele")
                                }
                                OutlinedButton(
                                    onClick = { onOpenMapPin(ann.id) },
                                    modifier = Modifier.heightIn(min = 48.dp)
                                ) {
                                    Text("Harita")
                                }
                            }
                        }
                    }
                }
            }
        } else {
            val filteredColleagues = state.colleagues.filter {
                query.isBlank() || it.name.contains(query, true) || it.institution.contains(query, true) || it.countryIso2.contains(query, true)
            }
            filteredColleagues.forEach { col ->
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
                        InitialsAvatar(name = col.name)
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${col.name} (${col.countryIso2})", style = MaterialTheme.typography.titleSmall)
                            Text("${col.institution} · ${col.city}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(col.roleTitle, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        }
                        when (col.relationStatus) {
                            "pending_incoming" -> Button(
                                onClick = { viewModel.acceptColleague(col.id) },
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) { Text("Kabul Et") }
                            "pending_outgoing" -> TextButton(
                                onClick = { viewModel.removeColleague(col.id) },
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) { Text("İptal") }
                            else -> Surface(color = ErasSuccessBg, shape = RoundedCornerShape(8.dp)) {
                                Text("Bağlı", style = MaterialTheme.typography.labelSmall, color = ErasSuccessGreen, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                            }
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(16.dp))
    }

    if (showInviteDialog) {
        var name by remember { mutableStateOf("") }
        var country by remember { mutableStateOf("DE") }
        var inst by remember { mutableStateOf("") }
        var city by remember { mutableStateOf("") }
        var role by remember { mutableStateOf("Erasmus+ Koordinatörü") }

        AlertDialog(
            onDismissRequest = { showInviteDialog = false },
            title = { Text("Ağa Yeni Koordinatör Davet Et") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Ad Soyad") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = country, onValueChange = { country = it.uppercase().take(2) }, label = { Text("Ülke Kodu (DE, ES, IT...)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = inst, onValueChange = { inst = it }, label = { Text("Kurum Adı") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("Şehir") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = role, onValueChange = { role = it }, label = { Text("Görev") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.inviteColleague(name, country, inst, city, role)
                        showInviteDialog = false
                    },
                    enabled = name.isNotBlank() && inst.isNotBlank()
                ) { Text("Davet Gönder") }
            },
            dismissButton = {
                TextButton(onClick = { showInviteDialog = false }) { Text("Vazgeç") }
            }
        )
    }
}

@Composable
fun MessagesScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel
) {
    var selectedThreadId by remember { mutableStateOf<String?>(null) }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val isWide = maxWidth >= 700.dp

        if (isWide) {
            val activeThread = state.threads.firstOrNull { it.id == selectedThreadId } ?: state.threads.firstOrNull()
            Row(modifier = Modifier.fillMaxSize()) {
                Column(
                    modifier = Modifier
                        .width(300.dp)
                        .fillMaxHeight()
                        .verticalScroll(rememberScrollState())
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text("Sohbet Odaları & Direkt Mesajlar", style = MaterialTheme.typography.titleMedium)
                    state.threads.forEach { th ->
                        ThreadListCard(
                            thread = th,
                            selected = th.id == activeThread?.id,
                            onClick = {
                                selectedThreadId = th.id
                                viewModel.markThreadRead(th.id)
                            }
                        )
                    }
                }
                VerticalDivider()
                Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    if (activeThread != null) {
                        ThreadConversationPane(
                            thread = activeThread,
                            showBackButton = false,
                            onBack = {},
                            onSend = { viewModel.sendMessage(activeThread.id, it) }
                        )
                    }
                }
            }
        } else {
            val activeThread = state.threads.firstOrNull { it.id == selectedThreadId }
            if (activeThread != null) {
                BackHandler { selectedThreadId = null }
                ThreadConversationPane(
                    thread = activeThread,
                    showBackButton = true,
                    onBack = { selectedThreadId = null },
                    onSend = { viewModel.sendMessage(activeThread.id, it) }
                )
            } else {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text("Konsorsiyum & Ortak Mesajları", style = MaterialTheme.typography.titleLarge)
                    Text(
                        "Proje grupları ve ortaklık isteklerinden açılan görüşme odaları.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (state.threads.isEmpty()) {
                        Text("Henüz mesaj odası bulunmuyor.", modifier = Modifier.padding(16.dp))
                    } else {
                        state.threads.forEach { th ->
                            ThreadListCard(
                                thread = th,
                                selected = false,
                                onClick = {
                                    selectedThreadId = th.id
                                    viewModel.markThreadRead(th.id)
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ThreadListCard(
    thread: ConversationThread,
    selected: Boolean,
    onClick: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(
            containerColor = if (selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f)
            else MaterialTheme.colorScheme.surface
        ),
        border = BorderStroke(1.dp, if (selected) ErasBrandViolet else MaterialTheme.colorScheme.outlineVariant),
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick)
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(thread.title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                if (thread.unreadCount > 0) {
                    Badge { Text(thread.unreadCount.toString()) }
                }
            }
            Text(thread.participantsLabel, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            thread.messages.lastOrNull()?.let { last ->
                Text("${last.sender}: ${last.text}", style = MaterialTheme.typography.bodySmall, maxLines = 1)
            }
        }
    }
}

@Composable
private fun ThreadConversationPane(
    thread: ConversationThread,
    showBackButton: Boolean,
    onBack: () -> Unit,
    onSend: (String) -> Unit
) {
    var draftMsg by remember(thread.id) { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize()) {
        Surface(tonalElevation = 2.dp, modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (showBackButton) {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Geri")
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(thread.title, style = MaterialTheme.typography.titleMedium)
                    Text(thread.participantsLabel, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                thread.actionBadge?.let { badge ->
                    AssistChip(onClick = {}, label = { Text(badge.code, style = MaterialTheme.typography.labelSmall) })
                }
            }
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            thread.messages.forEach { m ->
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    InitialsAvatar(name = m.sender, sizeDp = 32)
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("${m.sender} (${m.senderCountry})", style = MaterialTheme.typography.labelMedium)
                                Text(m.timestamp, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Text(m.text, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            }
        }

        HorizontalDivider()
        Row(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = draftMsg,
                onValueChange = { draftMsg = it },
                label = { Text("Mesajınızı yazın...") },
                singleLine = true,
                modifier = Modifier.weight(1f).testTag("message_composer_input")
            )
            Button(
                onClick = {
                    if (draftMsg.isNotBlank()) {
                        onSend(draftMsg)
                        draftMsg = ""
                    }
                },
                modifier = Modifier.heightIn(min = 48.dp).testTag("message_send_button")
            ) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Gönder")
            }
        }
    }
}
