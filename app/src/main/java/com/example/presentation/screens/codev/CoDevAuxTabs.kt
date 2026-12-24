package com.example.presentation.screens.codev

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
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
import com.example.core.theme.*
import com.example.domain.model.*
import com.example.domain.rules.ConsistencyEngine
import com.example.domain.rules.DemoData
import com.example.domain.rules.ErasmusRules
import com.example.domain.rules.ExpertPanelEngine
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.components.InitialsAvatar

@Composable
fun AiBuilderTab(
    state: ErasMoveLUiState,
    onGenerate: (String, ActionCode, Boolean) -> Unit,
    onApplySection: (FormSectionKey) -> Unit,
    onApplyAll: () -> Unit,
    onRegenerateSection: (FormSectionKey, String) -> Unit,
    onOpenExample: (ExampleTargetKey) -> Unit
) {
    var ideaInput by remember(state.draft.id) { mutableStateOf(state.draft.title) }
    var targetAction by remember(state.draft.actionCode) { mutableStateOf(state.draft.actionCode) }
    val missingHints = remember(ideaInput) { ExpertPanelEngine.detectMissingContext(ideaInput) }
    var sectionPrompts by remember { mutableStateOf<Map<FormSectionKey, String>>(emptyMap()) }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = ErasBrandViolet)
                        Text("10 Adımlı Yapay Zekâ Proje Mimarı", style = MaterialTheme.typography.titleMedium)
                    }
                    IconButton(onClick = { onOpenExample(ExampleTargetKey.AI_INTAKE) }) {
                        Icon(Icons.Filled.HelpOutline, contentDescription = "AI Taslak Rehberi")
                    }
                }
                Text(
                    text = "Kurumunuzun yerel sorununu, hedef kitlesini (yaş/branş) ve planlanan çıktıyı yazın; Gemini 10 bölümü Erasmus+ 2026 rehberine göre üretsin.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(ActionCode.KA122_SCH, ActionCode.KA210_SCH, ActionCode.KA220_SCH).forEach { code ->
                        FilterChip(
                            selected = targetAction == code,
                            onClick = { targetAction = code },
                            label = { Text(code.code, style = MaterialTheme.typography.labelSmall) }
                        )
                    }
                }

                OutlinedTextField(
                    value = ideaInput,
                    onValueChange = { ideaInput = it },
                    label = { Text("Proje Fikri & Kurumsal Bağlam") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth().testTag("ai_idea_input")
                )

                if (missingHints.isNotEmpty()) {
                    Surface(
                        color = ErasWarningBg,
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("Daha Güçlü Çıktı İçin Öneri", style = MaterialTheme.typography.labelMedium, color = ErasWarningAmber)
                            missingHints.forEach { hint ->
                                Text("• $hint", style = MaterialTheme.typography.bodySmall, color = ErasWarningAmber)
                            }
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { onGenerate(ideaInput, targetAction, false) },
                        enabled = !state.aiBusy,
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("ai_generate_button")
                    ) {
                        if (state.aiBusy) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                            Spacer(Modifier.width(8.dp))
                            Text("Üretiliyor...")
                        } else {
                            Icon(Icons.Filled.AutoAwesome, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("10 Bölümü Üret")
                        }
                    }
                    if (missingHints.isNotEmpty()) {
                        OutlinedButton(
                            onClick = { onGenerate(ideaInput, targetAction, true) },
                            enabled = !state.aiBusy,
                            modifier = Modifier.heightIn(min = 48.dp).testTag("ai_bypass_generate_button")
                        ) {
                            Text("Doğrudan Üret")
                        }
                    }
                }

                state.aiError?.let { err ->
                    Surface(color = MaterialTheme.colorScheme.errorContainer, shape = RoundedCornerShape(8.dp)) {
                        Text(err, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onErrorContainer, modifier = Modifier.padding(10.dp))
                    }
                }
            }
        }

        val plan = state.aiProposalPlan
        if (plan != null) {
            if (plan.clarificationNeeded) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Netleştirme İsteği", style = MaterialTheme.typography.titleSmall)
                        Text(plan.clarificationQuestionTr ?: "Proje kapsamını netleştirin.", style = MaterialTheme.typography.bodyMedium)
                        plan.clarificationTipsTr.forEach { tip ->
                            Text("• $tip", style = MaterialTheme.typography.bodySmall)
                        }
                        Button(
                            onClick = { onGenerate(ideaInput, targetAction, true) },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) {
                            Text("Yine de Taslak Oluştur")
                        }
                    }
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(plan.mode, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                        Text("${plan.sections.size} bölüm hazır", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Button(
                        onClick = onApplyAll,
                        modifier = Modifier.heightIn(min = 48.dp).testTag("ai_apply_all_button")
                    ) {
                        Icon(Icons.Filled.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Tümünü Forma Aktar")
                    }
                }

                plan.sections.forEach { card ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(
                            1.dp,
                            if (card.status == AiStepStatus.APPLIED) ErasSuccessGreen else MaterialTheme.colorScheme.outlineVariant
                        ),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    "${card.stepNumber}. ${card.titleTr}",
                                    style = MaterialTheme.typography.titleSmall,
                                    modifier = Modifier.weight(1f)
                                )
                                AssistChip(
                                    onClick = {},
                                    label = {
                                        Text(
                                            when (card.status) {
                                                AiStepStatus.APPLIED -> "Aktarıldı"
                                                AiStepStatus.GENERATED -> "Hazır"
                                                else -> "Bekliyor"
                                            },
                                            style = MaterialTheme.typography.labelSmall
                                        )
                                    }
                                )
                            }
                            Text(card.proposedSummaryTr, style = MaterialTheme.typography.bodySmall)
                            card.checklistPointsTr.forEach { pt ->
                                Text("✓ $pt", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                OutlinedTextField(
                                    value = sectionPrompts[card.sectionKey] ?: "",
                                    onValueChange = { txt -> sectionPrompts = sectionPrompts + (card.sectionKey to txt) },
                                    label = { Text("Bu bölüm için revizyon notu") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedButton(
                                    onClick = {
                                        onRegenerateSection(
                                            card.sectionKey,
                                            sectionPrompts[card.sectionKey]?.takeIf { it.isNotBlank() } ?: "Daha somut kanıt ve ölçüt ekle"
                                        )
                                    },
                                    enabled = !state.aiBusy,
                                    modifier = Modifier.heightIn(min = 48.dp)
                                ) {
                                    Text("Yenile")
                                }
                            }
                            Button(
                                onClick = { onApplySection(card.sectionKey) },
                                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("ai_apply_section_${card.stepNumber}")
                            ) {
                                Text(if (card.status == AiStepStatus.APPLIED) "Tekrar Forma Aktar" else "Bu Bölümü Forma Aktar")
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ProjectCanvasTab(
    draft: ProjectPreparationDraft,
    onJumpToStep: (Int) -> Unit
) {
    val checks = remember(draft) { ConsistencyEngine.runConsistencyChecks(draft) }
    val placeholders = remember(draft) { ConsistencyEngine.extractVerificationPlaceholders(draft) }
    val ka1Budget = remember(draft) {
        if (draft.actionCode.isKa1) ConsistencyEngine.calculateKa1OfficialBudgetBreakdown(draft) else null
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("${draft.acronym} · ${draft.title}", style = MaterialTheme.typography.titleMedium)
                Text("${draft.actionCode.code} (${draft.callYear.year}) · ${draft.durationMonths} Ay · Başlangıç: ${draft.startDate}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(8.dp), modifier = Modifier.weight(1f)) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Text("Ortak Sayısı", style = MaterialTheme.typography.labelSmall)
                            Text("${draft.partners.size}", style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                    Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = RoundedCornerShape(8.dp), modifier = Modifier.weight(1f)) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Text(if (draft.actionCode.isKa1) "KA1 Bütçe" else "Götürü Hibe", style = MaterialTheme.typography.labelSmall)
                            Text(
                                "${ka1Budget?.grandTotalEur ?: draft.selectedLumpSumEur} €",
                                style = MaterialTheme.typography.titleLarge,
                                color = MaterialTheme.colorScheme.secondary
                            )
                        }
                    }
                }
            }
        }

        if (placeholders.isNotEmpty()) {
            Surface(color = MaterialTheme.colorScheme.errorContainer, shape = RoundedCornerShape(12.dp)) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Doğrulama Bekleyen Alanlar (${placeholders.size})", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onErrorContainer)
                    placeholders.take(5).forEach { ph ->
                        Text("• $ph", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onErrorContainer)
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
                Text("2026 Program Rehberi Tutarlılık Denetimi (${checks.size})", style = MaterialTheme.typography.titleSmall)
                if (checks.isEmpty()) {
                    Surface(color = ErasSuccessBg, shape = RoundedCornerShape(8.dp)) {
                        Row(modifier = Modifier.fillMaxWidth().padding(10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = ErasSuccessGreen)
                            Text("Tüm kural ve bütçe kontrolleri temiz!", style = MaterialTheme.typography.bodyMedium, color = ErasSuccessGreen)
                        }
                    }
                } else {
                    checks.forEach { chk ->
                        val bg = when (chk.severity) {
                            ConsistencySeverity.ERROR -> MaterialTheme.colorScheme.errorContainer
                            ConsistencySeverity.WARNING -> ErasWarningBg
                            ConsistencySeverity.OK -> MaterialTheme.colorScheme.surfaceContainerLow
                        }
                        val fg = when (chk.severity) {
                            ConsistencySeverity.ERROR -> MaterialTheme.colorScheme.onErrorContainer
                            ConsistencySeverity.WARNING -> ErasWarningAmber
                            ConsistencySeverity.OK -> MaterialTheme.colorScheme.onSurface
                        }
                        Surface(color = bg, shape = RoundedCornerShape(8.dp)) {
                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(chk.titleTr, style = MaterialTheme.typography.labelMedium, color = fg)
                                Text(chk.detailTr, style = MaterialTheme.typography.bodySmall, color = fg)
                            }
                        }
                    }
                }
            }
        }

        // Partners & WP/Flows summary
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Ortak Konsorsiyum & Yapı", style = MaterialTheme.typography.titleSmall)
                    TextButton(onClick = { onJumpToStep(5) }) { Text("Adıma Git") }
                }
                draft.partners.forEach { p ->
                    Text("• ${p.countryIso2} · ${p.orgName} (${p.role.labelTr})", style = MaterialTheme.typography.bodySmall)
                }
                if (draft.actionCode.isKa2) {
                    HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
                    draft.workPackages.forEach { wp ->
                        Text("• ${wp.code}: ${wp.title} (%${wp.allocatedSharePercent})", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

@Composable
fun ReviewAndCouncilTab(
    state: ErasMoveLUiState,
    onRunStrategyReview: () -> Unit,
    onRun10ExpertCouncil: () -> Unit,
    onApplyCouncilEnhancements: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Kabul / Ret Simülasyonu & 10 Uzman Konseyi", style = MaterialTheme.typography.titleMedium)
                Text(
                    "Taslağınızı resmî ${state.draft.actionCode.code} (${state.draft.callYear.year}) değerlendirme ölçütleriyle test edin veya 10 uzman rolünden görüş alın.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = onRunStrategyReview,
                        enabled = !state.reviewBusy,
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("run_review_button")
                    ) {
                        if (state.reviewBusy) CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                        else Text("Kabul/Ret Analizi")
                    }
                    FilledTonalButton(
                        onClick = onRun10ExpertCouncil,
                        enabled = !state.councilBusy,
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("run_council_button")
                    ) {
                        if (state.councilBusy) CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                        else Text("10 Uzman Konseyi")
                    }
                }
            }
        }

        state.reviewResult?.let { rev ->
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, ErasBrandViolet),
                shape = RoundedCornerShape(14.dp)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(rev.verdictLabelTr, style = MaterialTheme.typography.titleMedium, color = ErasBrandViolet)
                            Text("Mod: ${rev.mode}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(10.dp)) {
                            Text(
                                "%${rev.estimatedAcceptancePct}",
                                style = MaterialTheme.typography.headlineSmall,
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                            )
                        }
                    }
                    Text(rev.summaryTr, style = MaterialTheme.typography.bodySmall)

                    rev.criterionBreakdown.forEach { crit ->
                        Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(crit.criterionTr, style = MaterialTheme.typography.labelMedium)
                                Text("${crit.estimatedPoints}/${crit.maxPoints}", style = MaterialTheme.typography.labelMedium)
                            }
                            LinearProgressIndicator(
                                progress = { (crit.estimatedPoints.toFloat() / crit.maxPoints.coerceAtLeast(1)).coerceIn(0f, 1f) },
                                modifier = Modifier.fillMaxWidth().height(6.dp)
                            )
                            Text(crit.commentTr, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }

                    Text("Güçlü Yönler (+)", style = MaterialTheme.typography.labelLarge, color = ErasSuccessGreen)
                    rev.pros.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }

                    Text("Risk & Eksikler (-)", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.error)
                    rev.cons.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }

                    Text("Öncelikli Düzeltmeler", style = MaterialTheme.typography.labelLarge)
                    rev.priorityFixes.forEach { Text("→ $it", style = MaterialTheme.typography.bodySmall) }

                    Text(rev.disclaimerTr, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }

        state.councilResult?.let { council ->
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.secondary),
                shape = RoundedCornerShape(14.dp)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(council.councilVerdictTr, style = MaterialTheme.typography.titleMedium)
                            Text(council.executiveSummaryTr, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = RoundedCornerShape(10.dp)) {
                            Text(
                                "${council.overallCouncilScore}/100",
                                style = MaterialTheme.typography.titleLarge,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            )
                        }
                    }

                    if (council.autoEnhancedNeedsAnalysis != null || council.autoEnhancedObjectives != null || council.autoEnhancedSustainability != null) {
                        Button(
                            onClick = onApplyCouncilEnhancements,
                            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("apply_council_enhancements_button")
                        ) {
                            Icon(Icons.Filled.AutoFixHigh, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Konsey İyileştirmelerini Taslağa Uygula")
                        }
                    }

                    council.panelReviews.forEach { exp ->
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("${exp.expertIcon} ${exp.expertTitle}", style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f))
                                    Text("${exp.score}/100", style = MaterialTheme.typography.labelLarge, color = ErasBrandViolet)
                                }
                                Text(exp.roleFocus, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(exp.verdictTr, style = MaterialTheme.typography.bodySmall)
                                Text("Aksiyon: ${exp.concreteActionTr}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun TasksCalendarTab(
    state: ErasMoveLUiState,
    onAddTask: (String, String, String, String) -> Unit,
    onCycleTask: (String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var assignee by remember { mutableStateOf(state.profile.coordinatorName) }
    var due by remember { mutableStateOf("2027-02") }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Ortak Görev Ekle (${state.activeRoomCode})", style = MaterialTheme.typography.titleSmall)
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Görev Başlığı") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = assignee, onValueChange = { assignee = it }, label = { Text("Sorumlu") }, singleLine = true, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = due, onValueChange = { due = it }, label = { Text("Hedef Tarih") }, singleLine = true, modifier = Modifier.weight(1f))
                }
                Button(
                    onClick = {
                        if (title.isNotBlank()) {
                            onAddTask(title, assignee, state.profile.countryIso2, due)
                            title = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("add_task_button")
                ) {
                    Icon(Icons.Filled.AddTask, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Görev Ekle")
                }
            }
        }

        state.tasks.forEach { task ->
            val statusLabel = when (task.status) {
                "done" -> "Tamamlandı"
                "in_progress" -> "Sürüyor"
                else -> "Yapılacak"
            }
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                shape = RoundedCornerShape(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(task.title, style = MaterialTheme.typography.titleSmall)
                        Text("${task.assignee} (${task.countryIso2}) · ${task.dueLabel}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    FilterChip(
                        selected = task.status == "done",
                        onClick = { onCycleTask(task.id) },
                        label = { Text(statusLabel, style = MaterialTheme.typography.labelSmall) }
                    )
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("2027 Erasmus+ Başvuru & Çağrı Takvimi", style = MaterialTheme.typography.titleSmall)
                DemoData.CALENDAR_2027_EVENTS.forEach { ev ->
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                        Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(8.dp)) {
                            Text(
                                "${ev.dayOfMonth}/${ev.monthIndex + 1}",
                                style = MaterialTheme.typography.labelMedium,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                            )
                        }
                        Column {
                            Text(ev.title, style = MaterialTheme.typography.labelLarge)
                            Text("${ev.actionHint} · ${ev.category}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun VersionsAndCommentsTab(
    state: ErasMoveLUiState,
    onSaveVersion: (String) -> Unit,
    onRestoreVersion: (ProjectVersionSnapshot) -> Unit,
    onAddComment: (String, String) -> Unit
) {
    var versionNote by remember { mutableStateOf("") }
    var commentSection by remember { mutableStateOf("İhtiyaç Analizi") }
    var commentText by remember { mutableStateOf("") }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shape = RoundedCornerShape(14.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Sürüm Anlık Görüntüsü Kaydet", style = MaterialTheme.typography.titleSmall)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = versionNote,
                        onValueChange = { versionNote = it },
                        label = { Text("Sürüm Notu") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    Button(
                        onClick = {
                            onSaveVersion(versionNote)
                            versionNote = ""
                        },
                        modifier = Modifier.heightIn(min = 48.dp).testTag("save_version_button")
                    ) {
                        Text("Kaydet")
                    }
                }

                state.versions.forEach { snap ->
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(snap.label, style = MaterialTheme.typography.labelLarge)
                                Text("${snap.savedAt} · ${snap.summaryNote}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            TextButton(onClick = { onRestoreVersion(snap) }) { Text("Geri Yükle") }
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
                Text("Ortak Oda İnceleme Yorumları (${state.activeRoomCode})", style = MaterialTheme.typography.titleSmall)
                OutlinedTextField(
                    value = commentSection,
                    onValueChange = { commentSection = it },
                    label = { Text("Bölüm Başlığı") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = commentText,
                    onValueChange = { commentText = it },
                    label = { Text("Ortaklara Yorum / Geri Bildirim") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        if (commentText.isNotBlank()) {
                            onAddComment(commentSection, commentText)
                            commentText = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("add_comment_button")
                ) {
                    Text("Yorumu Paylaş")
                }

                state.comments.forEach { cm ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
                        InitialsAvatar(name = cm.author, sizeDp = 32)
                        Surface(color = MaterialTheme.colorScheme.surfaceContainerLow, shape = RoundedCornerShape(10.dp), modifier = Modifier.weight(1f)) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text("${cm.author} (${cm.authorCountry}) · ${cm.sectionLabel}", style = MaterialTheme.typography.labelMedium)
                                Text(cm.text, style = MaterialTheme.typography.bodySmall)
                                Text(cm.timestamp, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }
    }
}
