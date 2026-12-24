package com.example.presentation.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.domain.model.*
import com.example.domain.rules.ErasmusRules
import com.example.domain.rules.FormWorkflow
import com.example.presentation.ErasMoveLUiState
import com.example.presentation.ErasMoveLViewModel
import com.example.presentation.components.ProjectExportShareDialog
import com.example.presentation.components.StepExampleBottomSheet
import com.example.presentation.screens.codev.*

private enum class CoDevMainTab(val id: String, val label: String) {
    MANUAL("manual", "10 Adım Form"),
    AI("ai", "AI Mimar"),
    CANVAS("canvas", "Proje Tuvali"),
    REVIEW("review", "Kabul/Ret & Konsey"),
    TASKS("tasks", "Görevler & Takvim"),
    VERSIONS("versions", "Sürüm & Yorum")
}

@Composable
fun CoDevelopmentScreen(
    state: ErasMoveLUiState,
    viewModel: ErasMoveLViewModel,
    initialMode: String? = null,
    initialStep: Int? = null,
    onNavigateToPartners: () -> Unit
) {
    var activeTab by remember(initialMode) {
        mutableStateOf(
            when (initialMode) {
                "ai" -> CoDevMainTab.AI
                "canvas" -> CoDevMainTab.CANVAS
                "review", "council" -> CoDevMainTab.REVIEW
                "tasks" -> CoDevMainTab.TASKS
                "versions" -> CoDevMainTab.VERSIONS
                else -> CoDevMainTab.MANUAL
            }
        )
    }
    var currentStepNum by remember(initialStep) { mutableStateOf((initialStep ?: 1).coerceIn(1, 10)) }
    var activeExampleKey by remember { mutableStateOf<ExampleTargetKey?>(null) }
    var showExportDialog by remember { mutableStateOf(false) }
    var roomCodeInput by remember(state.activeRoomCode) { mutableStateOf(state.activeRoomCode) }
    var showActionMenu by remember { mutableStateOf(false) }

    val draft = state.draft
    val completeness = remember(draft) { FormWorkflow.evaluateStepCompleteness(draft) }
    val stepsDef = remember(draft.actionCode) { FormWorkflow.getFormStepsForAction(draft.actionCode) }
    val currentStepDef = stepsDef.firstOrNull { it.stepNumber == currentStepNum } ?: stepsDef.first()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Active Variant Banner + Room Code + Export/Share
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
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "${draft.acronym} · %${completeness.overallPct} Tamamlandı",
                            style = MaterialTheme.typography.titleMedium,
                            color = ErasBrandViolet
                        )
                        Text(
                            text = "Son kayıt: ${state.lastSavedAt} · Oda: ${state.activeRoomCode}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Box {
                        FilledTonalButton(
                            onClick = { showActionMenu = true },
                            modifier = Modifier.heightIn(min = 48.dp).testTag("codev_action_switcher")
                        ) {
                            Text("${draft.actionCode.code} · ${draft.callYear.year}")
                            Icon(Icons.Filled.ArrowDropDown, contentDescription = null)
                        }
                        DropdownMenu(expanded = showActionMenu, onDismissRequest = { showActionMenu = false }) {
                            ActionCode.entries.forEach { code ->
                                val itemSpec = ErasmusRules.getActionRuleSpec(code, draft.callYear)
                                DropdownMenuItem(
                                    text = { Text("${code.code} — ${itemSpec.shortTitleTr}") },
                                    onClick = {
                                        showActionMenu = false
                                        viewModel.changeActionRulesOnly(code, draft.callYear)
                                    }
                                )
                            }
                            HorizontalDivider()
                            CallYear.entries.forEach { yr ->
                                DropdownMenuItem(
                                    text = { Text("Çağrı Yılı: ${yr.year}") },
                                    onClick = {
                                        showActionMenu = false
                                        viewModel.changeActionRulesOnly(draft.actionCode, yr)
                                    }
                                )
                            }
                        }
                    }
                }

                LinearProgressIndicator(
                    progress = { (completeness.overallPct / 100f).coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxWidth().height(6.dp)
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = roomCodeInput,
                        onValueChange = { roomCodeInput = it.uppercase() },
                        label = { Text("Ortak Oda Kodu") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedButton(
                        onClick = { viewModel.joinRoom(roomCodeInput) },
                        modifier = Modifier.heightIn(min = 48.dp).testTag("join_room_button")
                    ) {
                        Text("Bağlan")
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { viewModel.saveVersionSnapshot("Ara Kayıt (${draft.actionCode.code})") },
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("codev_save_button")
                    ) {
                        Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Kaydet")
                    }
                    FilledTonalButton(
                        onClick = { showExportDialog = true },
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("codev_export_share_button")
                    ) {
                        Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Dışa Aktar")
                    }
                    OutlinedButton(
                        onClick = onNavigateToPartners,
                        modifier = Modifier.heightIn(min = 48.dp).testTag("codev_invite_partners_button")
                    ) {
                        Icon(Icons.Filled.PersonAdd, contentDescription = "Ortak Davet Et")
                    }
                }
            }
        }

        // 6 Mode Tabs
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            CoDevMainTab.entries.forEach { tab ->
                FilterChip(
                    selected = activeTab == tab,
                    onClick = { activeTab = tab },
                    modifier = Modifier.testTag("codev_tab_${tab.id}"),
                    label = { Text(tab.label, style = MaterialTheme.typography.labelMedium) }
                )
            }
        }

        when (activeTab) {
            CoDevMainTab.MANUAL -> {
                // 10-Step Pill Bar
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    completeness.steps.forEach { step ->
                        val selected = step.stepNumber == currentStepNum
                        val statusColor = when (step.status) {
                            StepCompletenessStatus.COMPLETE -> MaterialTheme.colorScheme.tertiary
                            StepCompletenessStatus.PARTIAL -> MaterialTheme.colorScheme.secondary
                            StepCompletenessStatus.EMPTY -> MaterialTheme.colorScheme.outline
                        }
                        FilterChip(
                            selected = selected,
                            onClick = { currentStepNum = step.stepNumber },
                            modifier = Modifier.testTag("codev_step_pill_${step.stepNumber}"),
                            label = { Text("${step.stepNumber}. %${step.pct}", style = MaterialTheme.typography.labelSmall) },
                            leadingIcon = {
                                Icon(
                                    imageVector = if (step.status == StepCompletenessStatus.COMPLETE) Icons.Filled.CheckCircle else Icons.Filled.RadioButtonChecked,
                                    contentDescription = null,
                                    tint = statusColor,
                                    modifier = Modifier.size(14.dp)
                                )
                            }
                        )
                    }
                }

                // Active step manual form
                when (currentStepDef.key) {
                    FormSectionKey.CALL_CONTEXT,
                    FormSectionKey.APPLICANT_ORG,
                    FormSectionKey.BACKGROUND_NEEDS,
                    FormSectionKey.OBJECTIVES_PLAN,
                    FormSectionKey.PARTNERS_HOSTS -> ManualFormStepsPart1(
                        stepKey = currentStepDef.key,
                        draft = draft,
                        onUpdateDraft = viewModel::updateDraft,
                        onOpenExample = { activeExampleKey = it }
                    )
                    FormSectionKey.ACTIVITIES_WORK_PACKAGES,
                    FormSectionKey.BUDGET_INCLUSION,
                    FormSectionKey.QUALITY_IMPACT_RISK,
                    FormSectionKey.PROJECT_SUMMARY,
                    FormSectionKey.ANNEXES_SUBMISSION -> ManualFormStepsPart2(
                        stepKey = currentStepDef.key,
                        draft = draft,
                        onUpdateDraft = viewModel::updateDraft,
                        onOpenExample = { activeExampleKey = it },
                        onOpenShareDialog = { showExportDialog = true }
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = { if (currentStepNum > 1) currentStepNum-- },
                        enabled = currentStepNum > 1,
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                    ) {
                        Text("← Önceki Adım")
                    }
                    Button(
                        onClick = { if (currentStepNum < 10) currentStepNum++ else showExportDialog = true },
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                    ) {
                        Text(if (currentStepNum < 10) "Sonraki Adım →" else "Dışa Aktar & Paylaş")
                    }
                }
            }

            CoDevMainTab.AI -> AiBuilderTab(
                state = state,
                onGenerate = viewModel::generateAiProposal,
                onApplySection = viewModel::applyAiSection,
                onApplyAll = viewModel::applyAllAiSections,
                onRegenerateSection = viewModel::regenerateSingleAiSection,
                onOpenExample = { activeExampleKey = it }
            )

            CoDevMainTab.CANVAS -> ProjectCanvasTab(
                draft = draft,
                onJumpToStep = { step ->
                    currentStepNum = step
                    activeTab = CoDevMainTab.MANUAL
                }
            )

            CoDevMainTab.REVIEW -> ReviewAndCouncilTab(
                state = state,
                onRunStrategyReview = viewModel::runStrategyReview,
                onRun10ExpertCouncil = viewModel::run10ExpertCouncil,
                onApplyCouncilEnhancements = viewModel::applyCouncilAutoEnhancements
            )

            CoDevMainTab.TASKS -> TasksCalendarTab(
                state = state,
                onAddTask = viewModel::addTask,
                onCycleTask = viewModel::cycleTaskStatus
            )

            CoDevMainTab.VERSIONS -> VersionsAndCommentsTab(
                state = state,
                onSaveVersion = viewModel::saveVersionSnapshot,
                onRestoreVersion = viewModel::restoreVersionSnapshot,
                onAddComment = viewModel::addComment
            )
        }

        Spacer(Modifier.height(16.dp))
    }

    activeExampleKey?.let { key ->
        StepExampleBottomSheet(
            targetKey = key,
            actionCode = draft.actionCode,
            onDismiss = { activeExampleKey = null }
        )
    }

    if (showExportDialog) {
        ProjectExportShareDialog(
            draft = draft,
            onDismiss = { showExportDialog = false }
        )
    }
}
