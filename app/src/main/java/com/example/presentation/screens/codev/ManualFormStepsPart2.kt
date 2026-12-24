package com.example.presentation.screens.codev

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.domain.model.*
import com.example.domain.rules.ConsistencyEngine
import com.example.domain.rules.ErasmusRules
import com.example.domain.rules.FormWorkflow
import java.util.UUID

@Composable
fun ManualFormStepsPart2(
    stepKey: FormSectionKey,
    draft: ProjectPreparationDraft,
    onUpdateDraft: ((ProjectPreparationDraft) -> ProjectPreparationDraft) -> Unit,
    onOpenExample: (ExampleTargetKey) -> Unit,
    onOpenShareDialog: () -> Unit
) {
    val spec = remember(draft.actionCode, draft.callYear) {
        ErasmusRules.getActionRuleSpec(draft.actionCode, draft.callYear)
    }

    when (stepKey) {
        FormSectionKey.ACTIVITIES_WORK_PACKAGES -> {
            StepSectionCard(
                title = if (draft.actionCode.isKa1) "6. Hareketlilik Akışları & Faaliyetler"
                else "6. İş Paketleri (WP) & Metodoloji",
                onHelp = { onOpenExample(ExampleTargetKey.ACTIVITIES_WORK_PACKAGES) }
            ) {
                if (draft.actionCode.isKa1) {
                    draft.mobilityFlows.forEach { flow ->
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("${flow.activityType.labelTr} (${flow.destinationCountryIso2})", style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f))
                                    IconButton(onClick = {
                                        onUpdateDraft { d -> d.copy(mobilityFlows = d.mobilityFlows.filterNot { it.id == flow.id }) }
                                    }) {
                                        Icon(Icons.Filled.Delete, contentDescription = "Akışı Sil", tint = MaterialTheme.colorScheme.error)
                                    }
                                }
                                Text(
                                    "${flow.numberOfParticipants} Katılımcı · ${flow.durationDays} Gün · Mesafe: ${flow.distanceBandId} km · ${if (flow.useGreenTravel) "Yeşil Seyahat" else "Standart"}",
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                onUpdateDraft { d ->
                                    val newFlow = OfficialMobilityFlow("flow-${UUID.randomUUID().toString().take(5)}", Ka1ActivityTypeId.JOB_SHADOWING, "ES", 4, 5, "500-1999", true, 0, 0, 1, 0, 1)
                                    d.copy(mobilityFlows = d.mobilityFlows + newFlow)
                                }
                            },
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                        ) {
                            Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Job Shadowing Ekle")
                        }
                        OutlinedButton(
                            onClick = {
                                onUpdateDraft { d ->
                                    val newFlow = OfficialMobilityFlow("flow-${UUID.randomUUID().toString().take(5)}", Ka1ActivityTypeId.GROUP_MOBILITY, "IT", 10, 6, "500-1999", true, 2, 0, 0, 10, 2)
                                    d.copy(mobilityFlows = d.mobilityFlows + newFlow)
                                }
                            },
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                        ) {
                            Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Grup Hareketliliği")
                        }
                    }
                } else {
                    val totalPct = draft.workPackages.sumOf { it.allocatedSharePercent }
                    Surface(
                        color = if (totalPct == 100) MaterialTheme.colorScheme.tertiaryContainer else MaterialTheme.colorScheme.errorContainer,
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            "İş Paketi Toplam Bütçe Payı: %$totalPct (Hedef: %100)",
                            style = MaterialTheme.typography.labelMedium,
                            modifier = Modifier.fillMaxWidth().padding(10.dp)
                        )
                    }
                    draft.workPackages.forEach { wp ->
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("${wp.code}: ${wp.title}", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                    Text("%${wp.allocatedSharePercent}", style = MaterialTheme.typography.labelLarge, color = ErasBrandViolet)
                                }
                                Text("Lider: ${wp.leadCountryIso2} · Ay ${wp.startMonth}–${wp.endMonth}", style = MaterialTheme.typography.labelSmall)
                                Text(wp.indicators, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }

                CharLimitedField(
                    value = draft.activitiesAndMethodology,
                    onValueChange = { v -> onUpdateDraft { it.copy(activitiesAndMethodology = v) } },
                    label = "Uygulama Metodolojisi ve Eğitim Yaklaşımı",
                    maxChars = 4000,
                    minLines = 3
                )
            }
        }

        FormSectionKey.QUALITY_IMPACT_RISK -> {
            StepSectionCard(
                title = "7. Kalite, Yaygınlaştırma, Sürdürülebilirlik & Risk",
                onHelp = { onOpenExample(ExampleTargetKey.QUALITY_IMPACT_RISK) }
            ) {
                CharLimitedField(
                    value = draft.disseminationPlan,
                    onValueChange = { v -> onUpdateDraft { it.copy(disseminationPlan = v) } },
                    label = "Yaygınlaştırma Planı (ESEP, EPALE, CC BY-SA)",
                    maxChars = 3000,
                    minLines = 3
                )
                CharLimitedField(
                    value = draft.sustainabilityPlan,
                    onValueChange = { v -> onUpdateDraft { it.copy(sustainabilityPlan = v) } },
                    label = "Kurumsal Sürdürülebilirlik (Hibe Sonrası)",
                    maxChars = 3000,
                    minLines = 3
                )
                CharLimitedField(
                    value = draft.riskMitigation,
                    onValueChange = { v -> onUpdateDraft { it.copy(riskMitigation = v) } },
                    label = "Risk Yönetimi ve B Planı",
                    maxChars = 2000,
                    minLines = 2
                )
                CharLimitedField(
                    value = draft.safeguardingAndDataProtection,
                    onValueChange = { v -> onUpdateDraft { it.copy(safeguardingAndDataProtection = v) } },
                    label = "18 Yaş Altı Güvenlik, Refakat ve KVKK/GDPR",
                    maxChars = 2000,
                    minLines = 2
                )
                CharLimitedField(
                    value = draft.followUp.publiclyAcknowledgeEuFunding,
                    onValueChange = { v -> onUpdateDraft { d -> d.copy(followUp = d.followUp.copy(publiclyAcknowledgeEuFunding = v)) } },
                    label = "AB Finansman Görünürlüğü (Funded by the EU)",
                    maxChars = 1500,
                    minLines = 2
                )
            }
        }

        FormSectionKey.BUDGET_INCLUSION -> {
            StepSectionCard(
                title = "8. Bütçe Modeli & Kapsayıcılık Desteği",
                onHelp = { onOpenExample(ExampleTargetKey.BUDGET_INCLUSION) }
            ) {
                if (draft.actionCode.isKa1) {
                    val breakdown = remember(draft) { ConsistencyEngine.calculateKa1OfficialBudgetBreakdown(draft) }
                    Surface(
                        color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("2026 Resmî KA1 Birim Maliyet Özeti", style = MaterialTheme.typography.titleSmall)
                            BudgetLineRow("Kurumsal Destek (Organisational Support)", "${breakdown.organisationalSupportTotalEur} EUR")
                            BudgetLineRow("Seyahat Desteği (Travel + Green Travel)", "${breakdown.travelTotalEur} EUR")
                            BudgetLineRow("Bireysel Destek (Individual Support)", "${breakdown.individualSupportTotalEur} EUR")
                            BudgetLineRow("Kurs Ücreti (Course Fees)", "${breakdown.courseFeesTotalEur} EUR")
                            BudgetLineRow("Hazırlık Ziyaretleri (${breakdown.totalPrepVisits}/3)", "${breakdown.preparatoryVisitsTotalEur} EUR")
                            BudgetLineRow("Dil Desteği (Linguistic Support)", "${breakdown.linguisticSupportTotalEur} EUR")
                            BudgetLineRow("Kapsayıcılık Kurumsal Desteği", "${breakdown.inclusionSupportOrgTotalEur} EUR")
                            HorizontalDivider()
                            BudgetLineRow("TOPLAM TAHMİNİ HİBE", "${breakdown.grandTotalEur} EUR", bold = true)
                        }
                    }
                } else {
                    Text("Sabit Götürü Hibe Paketi (Lump Sum)", style = MaterialTheme.typography.labelLarge)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        spec.lumpSumTiersEur.forEach { tier ->
                            FilterChip(
                                selected = draft.selectedLumpSumEur == tier,
                                onClick = { onUpdateDraft { it.copy(selectedLumpSumEur = tier) } },
                                label = { Text("${tier / 1000}.000 EUR") }
                            )
                        }
                    }
                }
                CharLimitedField(
                    value = draft.budgetJustification,
                    onValueChange = { v -> onUpdateDraft { it.copy(budgetJustification = v) } },
                    label = "Bütçe Dağılım Gerekçesi ve Maliyet Orantısı",
                    maxChars = 2500,
                    minLines = 3
                )
            }
        }

        FormSectionKey.PROJECT_SUMMARY -> {
            val sp = draft.summaryParts
            StepSectionCard(
                title = "9. Proje Özeti (TR & EN · 3x2 Yapı)",
                onHelp = { onOpenExample(ExampleTargetKey.PROJECT_SUMMARY) }
            ) {
                CharLimitedField(
                    value = sp.backgroundTr.ifBlank { draft.summary },
                    onValueChange = { v -> onUpdateDraft { d -> d.copy(summaryParts = d.summaryParts.copy(backgroundTr = v), summary = v) } },
                    label = "Arka Plan & İhtiyaç Özeti (Türkçe)",
                    maxChars = 1500,
                    minLines = 2
                )
                CharLimitedField(
                    value = sp.objectivesTr.ifBlank { draft.objectives },
                    onValueChange = { v -> onUpdateDraft { d -> d.copy(summaryParts = d.summaryParts.copy(objectivesTr = v)) } },
                    label = "Temel Hedefler Özeti (Türkçe)",
                    maxChars = 1500,
                    minLines = 2
                )
                CharLimitedField(
                    value = sp.resultsTr,
                    onValueChange = { v -> onUpdateDraft { d -> d.copy(summaryParts = d.summaryParts.copy(resultsTr = v)) } },
                    label = "Beklenen Sonuçlar & Çıktılar (Türkçe)",
                    maxChars = 1500,
                    minLines = 2
                )
                HorizontalDivider()
                CharLimitedField(
                    value = sp.backgroundEn.ifBlank { draft.summaryEn },
                    onValueChange = { v -> onUpdateDraft { d -> d.copy(summaryParts = d.summaryParts.copy(backgroundEn = v), summaryEn = v) } },
                    label = "Background Summary (English)",
                    maxChars = 1500,
                    minLines = 2
                )
                CharLimitedField(
                    value = sp.objectivesEn,
                    onValueChange = { v -> onUpdateDraft { d -> d.copy(summaryParts = d.summaryParts.copy(objectivesEn = v)) } },
                    label = "Objectives Summary (English)",
                    maxChars = 1500,
                    minLines = 2
                )
                CharLimitedField(
                    value = sp.resultsEn,
                    onValueChange = { v -> onUpdateDraft { d -> d.copy(summaryParts = d.summaryParts.copy(resultsEn = v)) } },
                    label = "Expected Results (English)",
                    maxChars = 1500,
                    minLines = 2
                )
            }
        }

        FormSectionKey.ANNEXES_SUBMISSION -> {
            val cond = draft.applicationConditions
            StepSectionCard(
                title = "10. Başvuru Koşulları, Ekler & Dışa Aktarım",
                onHelp = { onOpenExample(ExampleTargetKey.ANNEXES_SUBMISSION) }
            ) {
                Text("7 Resmî AB Başvuru Koşulu Beyanı", style = MaterialTheme.typography.labelLarge)
                ConditionCheckbox("AB temel değerlerine (demokrasi, insan hakları) bağlılık", cond.euValuesAdherence) {
                    onUpdateDraft { d -> d.copy(applicationConditions = d.applicationConditions.copy(euValuesAdherence = it)) }
                }
                ConditionCheckbox("Kurumun AB kısıtlayıcı yaptırımları kapsamında olmaması", cond.noEuSanctions) {
                    onUpdateDraft { d -> d.copy(applicationConditions = d.applicationConditions.copy(noEuSanctions = it)) }
                }
                ConditionCheckbox("İçeriklerin kurum tarafından özgün biçimde hazırlanması", cond.originalContentAuthored) {
                    onUpdateDraft { d -> d.copy(applicationConditions = d.applicationConditions.copy(originalContentAuthored = it)) }
                }
                ConditionCheckbox("Ücretli dış danışmanlık/hazır şablon kullanılmadığı beyanı", cond.noExternalPaidDrafting) {
                    onUpdateDraft { d -> d.copy(applicationConditions = d.applicationConditions.copy(noExternalPaidDrafting = it)) }
                }
                ConditionCheckbox("GDPR / KVKK veri koruma aydınlatmasının onayı", cond.dataProtectionAcknowledged) {
                    onUpdateDraft { d -> d.copy(applicationConditions = d.applicationConditions.copy(dataProtectionAcknowledged = it)) }
                }

                HorizontalDivider()
                Text("Zorunlu Ek Belgeler (${draft.actionCode.code})", style = MaterialTheme.typography.labelLarge)
                FormWorkflow.ACTION_ANNEX_ITEMS[draft.actionCode].orEmpty().forEach { annex ->
                    Text("• $annex", style = MaterialTheme.typography.bodySmall)
                }

                Button(
                    onClick = onOpenShareDialog,
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Filled.Share, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text("EU Webform JSON & Markdown Dışa Aktar")
                }
            }
        }

        else -> Unit
    }
}

@Composable
private fun BudgetLineRow(label: String, amount: String, bold: Boolean = false) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = if (bold) MaterialTheme.typography.labelLarge else MaterialTheme.typography.bodySmall)
        Text(amount, style = MaterialTheme.typography.labelMedium, fontWeight = if (bold) FontWeight.Bold else FontWeight.Medium)
    }
}

@Composable
private fun ConditionCheckbox(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        Checkbox(checked = checked, onCheckedChange = onCheckedChange)
        Text(label, style = MaterialTheme.typography.bodySmall)
    }
}
