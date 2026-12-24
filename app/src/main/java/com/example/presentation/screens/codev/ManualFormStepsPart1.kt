package com.example.presentation.screens.codev

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.HelpOutline
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.domain.model.*
import com.example.domain.rules.ErasmusRules
import java.util.UUID

@Composable
fun CharLimitedField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    maxChars: Int,
    minLines: Int = 3
) {
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        OutlinedTextField(
            value = value,
            onValueChange = { if (it.length <= maxChars) onValueChange(it) },
            label = { Text(label) },
            minLines = minLines,
            modifier = Modifier.fillMaxWidth()
        )
        Text(
            text = "${value.length} / $maxChars karakter",
            style = MaterialTheme.typography.labelSmall,
            color = if (value.length > (maxChars * 0.92).toInt()) MaterialTheme.colorScheme.secondary
            else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.align(Alignment.End)
        )
    }
}

@Composable
fun ManualFormStepsPart1(
    stepKey: FormSectionKey,
    draft: ProjectPreparationDraft,
    onUpdateDraft: ((ProjectPreparationDraft) -> ProjectPreparationDraft) -> Unit,
    onOpenExample: (ExampleTargetKey) -> Unit
) {
    val spec = remember(draft.actionCode, draft.callYear) {
        ErasmusRules.getActionRuleSpec(draft.actionCode, draft.callYear)
    }

    when (stepKey) {
        FormSectionKey.CALL_CONTEXT -> {
            StepSectionCard(
                title = "1. Çağrı Bağlamı & Temel Bilgiler",
                onHelp = { onOpenExample(ExampleTargetKey.CALL_CONTEXT) }
            ) {
                CharLimitedField(
                    value = draft.title,
                    onValueChange = { v -> onUpdateDraft { it.copy(title = v) } },
                    label = "Proje Başlığı (Türkçe)",
                    maxChars = 255,
                    minLines = 2
                )
                CharLimitedField(
                    value = draft.titleEn,
                    onValueChange = { v -> onUpdateDraft { it.copy(titleEn = v) } },
                    label = "Project Title (English)",
                    maxChars = 255,
                    minLines = 2
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = draft.acronym,
                        onValueChange = { v -> onUpdateDraft { it.copy(acronym = v.uppercase().take(20)) } },
                        label = { Text("Akronim") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = draft.nationalAgencyCode,
                        onValueChange = { v -> onUpdateDraft { it.copy(nationalAgencyCode = v.uppercase().take(6)) } },
                        label = { Text("Ulusal Ajans") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = draft.startDate,
                        onValueChange = { v -> onUpdateDraft { it.copy(startDate = v) } },
                        label = { Text("Başlangıç (YYYY-AA-GG)") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = draft.durationMonths.toString(),
                        onValueChange = { v ->
                            val parsed = v.filter { it.isDigit() }.toIntOrNull() ?: spec.minDurationMonths
                            onUpdateDraft { it.copy(durationMonths = parsed) }
                        },
                        label = { Text("Süre (${spec.minDurationMonths}-${spec.maxDurationMonths} Ay)") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                if (draft.actionCode == ActionCode.KA121_VET) {
                    OutlinedTextField(
                        value = draft.accreditationCode,
                        onValueChange = { v -> onUpdateDraft { it.copy(accreditationCode = v) } },
                        label = { Text("Erasmus+ Akreditasyon Kodu (Zorunlu)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                OutlinedTextField(
                    value = draft.priorityTheme,
                    onValueChange = { v -> onUpdateDraft { it.copy(priorityTheme = v) } },
                    label = { Text("Birincil AB Önceliği") },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        FormSectionKey.APPLICANT_ORG -> {
            val bg = draft.backgroundProfile
            StepSectionCard(
                title = "2. Başvuran Kurum & Arka Plan Profili",
                onHelp = { onOpenExample(ExampleTargetKey.APPLICANT_ORG) }
            ) {
                CharLimitedField(
                    value = bg.mainActivitiesAndProgrammes,
                    onValueChange = { v -> onUpdateDraft { it.copy(backgroundProfile = bg.copy(mainActivitiesAndProgrammes = v)) } },
                    label = "Kurumun Ana Faaliyetleri ve Eğitim Programları",
                    maxChars = 3000,
                    minLines = 3
                )
                CharLimitedField(
                    value = bg.learnerProfilesAndFewerOpportunities,
                    onValueChange = { v -> onUpdateDraft { it.copy(backgroundProfile = bg.copy(learnerProfilesAndFewerOpportunities = v)) } },
                    label = "Öğrenici Profili ve Daha Az İmkâna Sahip Gruplar",
                    maxChars = 3000,
                    minLines = 3
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = bg.yearsOfExperience.toString(),
                        onValueChange = { v ->
                            val num = v.filter { it.isDigit() }.toIntOrNull() ?: 0
                            onUpdateDraft { it.copy(backgroundProfile = bg.copy(yearsOfExperience = num)) }
                        },
                        label = { Text("Deneyim (Yıl)") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = bg.numberOfLearners.toString(),
                        onValueChange = { v ->
                            val num = v.filter { it.isDigit() }.toIntOrNull() ?: 0
                            onUpdateDraft { it.copy(backgroundProfile = bg.copy(numberOfLearners = num)) }
                        },
                        label = { Text("Öğrenici Sayısı") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = bg.numberOfTeachingStaff.toString(),
                        onValueChange = { v ->
                            val num = v.filter { it.isDigit() }.toIntOrNull() ?: 0
                            onUpdateDraft { it.copy(backgroundProfile = bg.copy(numberOfTeachingStaff = num)) }
                        },
                        label = { Text("Eğitimci") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                CharLimitedField(
                    value = draft.applicantProfileAndExperience,
                    onValueChange = { v -> onUpdateDraft { it.copy(applicantProfileAndExperience = v) } },
                    label = "Kilit Personel ve Kurumsal Kapasite Özeti",
                    maxChars = 2500,
                    minLines = 3
                )
            }
        }

        FormSectionKey.BACKGROUND_NEEDS -> {
            StepSectionCard(
                title = "3. İhtiyaç Analizi, Kanıtlar & Konular",
                onHelp = { onOpenExample(ExampleTargetKey.BACKGROUND_NEEDS) }
            ) {
                CharLimitedField(
                    value = draft.needsAnalysis,
                    onValueChange = { v -> onUpdateDraft { it.copy(needsAnalysis = v) } },
                    label = "Kurumsal İhtiyaç Analizi (Veriye Dayalı)",
                    maxChars = 4000,
                    minLines = 4
                )
                CharLimitedField(
                    value = draft.evidenceBaseline,
                    onValueChange = { v -> onUpdateDraft { it.copy(evidenceBaseline = v) } },
                    label = "Anket / Öz Değerlendirme Kanıtları (Baseline)",
                    maxChars = 2000,
                    minLines = 2
                )
                CharLimitedField(
                    value = draft.barriersAndInclusion,
                    onValueChange = { v -> onUpdateDraft { it.copy(barriersAndInclusion = v) } },
                    label = "Katılım Engelleri & Kapsayıcılık Desteği",
                    maxChars = 2000,
                    minLines = 2
                )
                Text("Erasmus+ Resmi Konu Etiketleri (Azami 3 Seçim)", style = MaterialTheme.typography.labelMedium)
                ErasmusRules.ERASMUS_PROJECT_TOPICS.take(8).forEach { topic ->
                    val checked = topic in draft.selectedTopics
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(
                            checked = checked,
                            onCheckedChange = { isChecked ->
                                onUpdateDraft { d ->
                                    val next = if (isChecked) {
                                        if (d.selectedTopics.size < 3) d.selectedTopics + topic else d.selectedTopics
                                    } else d.selectedTopics - topic
                                    d.copy(selectedTopics = next)
                                }
                            }
                        )
                        Text(topic, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        FormSectionKey.OBJECTIVES_PLAN -> {
            StepSectionCard(
                title = "4. Proje Hedefleri & SMART Göstergeler",
                onHelp = { onOpenExample(ExampleTargetKey.OBJECTIVES_PLAN) }
            ) {
                draft.objectiveItems.forEachIndexed { index, obj ->
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Hedef ${index + 1}", style = MaterialTheme.typography.labelLarge)
                                IconButton(onClick = {
                                    onUpdateDraft { d ->
                                        d.copy(objectiveItems = d.objectiveItems.filterNot { it.id == obj.id })
                                    }
                                }) {
                                    Icon(Icons.Filled.Delete, contentDescription = "Hedefi Sil", tint = MaterialTheme.colorScheme.error)
                                }
                            }
                            CharLimitedField(
                                value = obj.title,
                                onValueChange = { v ->
                                    onUpdateDraft { d ->
                                        d.copy(objectiveItems = d.objectiveItems.map { if (it.id == obj.id) it.copy(title = v) else it })
                                    }
                                },
                                label = "Hedef Başlığı",
                                maxChars = 500,
                                minLines = 2
                            )
                            CharLimitedField(
                                value = obj.measuringSuccess,
                                onValueChange = { v ->
                                    onUpdateDraft { d ->
                                        d.copy(objectiveItems = d.objectiveItems.map { if (it.id == obj.id) it.copy(measuringSuccess = v) else it })
                                    }
                                },
                                label = "Başarı Ölçümü (KPI)",
                                maxChars = 1000,
                                minLines = 2
                            )
                        }
                    }
                }
                OutlinedButton(
                    onClick = {
                        onUpdateDraft { d ->
                            val newObj = OfficialObjectiveItem("obj-${UUID.randomUUID().toString().take(5)}", "", "", "")
                            d.copy(objectiveItems = d.objectiveItems + newObj)
                        }
                    },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Filled.Add, contentDescription = null)
                    Spacer(Modifier.width(6.dp))
                    Text("Yeni Resmî Hedef Ekle")
                }
                CharLimitedField(
                    value = draft.smartIndicators,
                    onValueChange = { v -> onUpdateDraft { it.copy(smartIndicators = v) } },
                    label = "SMART Göstergeler (Ölçülebilir Hedef Özeti)",
                    maxChars = 2000,
                    minLines = 3
                )
            }
        }

        FormSectionKey.PARTNERS_HOSTS -> {
            var newOrgName by remember { mutableStateOf("") }
            var newOid by remember { mutableStateOf("E10") }
            var newCountry by remember { mutableStateOf("DE") }
            var newCity by remember { mutableStateOf("Berlin") }

            StepSectionCard(
                title = "5. Ortak & Ev Sahibi Kurumlar (${draft.partners.size})",
                onHelp = { onOpenExample(ExampleTargetKey.PARTNERS_HOSTS) }
            ) {
                draft.partners.forEach { p ->
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("${p.orgName} (${p.countryIso2})", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                if (draft.partners.size > 1) {
                                    IconButton(onClick = {
                                        onUpdateDraft { d -> d.copy(partners = d.partners.filterNot { it.id == p.id }) }
                                    }) {
                                        Icon(Icons.Filled.Delete, contentDescription = "Ortağı Kaldır", tint = MaterialTheme.colorScheme.error)
                                    }
                                }
                            }
                            Text("OID: ${p.oid} · ${p.city} · ${p.role.labelTr}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                            Text(p.assignedResponsibility, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
                HorizontalDivider()
                Text("Ortak / Ev Sahibi Kurum Ekle", style = MaterialTheme.typography.labelLarge)
                OutlinedTextField(value = newOrgName, onValueChange = { newOrgName = it }, label = { Text("Kurum Adı") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = newOid, onValueChange = { newOid = it.uppercase().take(9) }, label = { Text("OID") }, singleLine = true, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = newCountry, onValueChange = { newCountry = it.uppercase().take(2) }, label = { Text("Ülke") }, singleLine = true, modifier = Modifier.width(80.dp))
                    OutlinedTextField(value = newCity, onValueChange = { newCity = it }, label = { Text("Şehir") }, singleLine = true, modifier = Modifier.weight(1f))
                }
                Button(
                    onClick = {
                        if (newOrgName.isNotBlank()) {
                            onUpdateDraft { d ->
                                val role = if (d.actionCode.isKa1) PartnerRole.HOSTING_SCHOOL else PartnerRole.FULL_PARTNER
                                val added = PartnerOrg("p-${UUID.randomUUID().toString().take(5)}", newOrgName.trim(), newOid.trim(), newCountry.trim(), newCity.trim(), role, "Uygulama ve yaygınlaştırma ortağı")
                                d.copy(partners = d.partners + added)
                            }
                            newOrgName = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Filled.Add, contentDescription = null)
                    Spacer(Modifier.width(6.dp))
                    Text("Ortağı Konsorsiyuma Ekle")
                }
                CharLimitedField(
                    value = draft.cooperationGovernance,
                    onValueChange = { v -> onUpdateDraft { it.copy(cooperationGovernance = v) } },
                    label = "Ortaklık Yönetişim ve Karar Mekanizması",
                    maxChars = 2500,
                    minLines = 3
                )
            }
        }

        else -> Unit
    }
}

@Composable
fun StepSectionCard(
    title: String,
    onHelp: () -> Unit,
    content: @Composable ColumnScope.() -> Unit
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
    ) {
        Column(modifier = Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                IconButton(onClick = onHelp) {
                    Icon(Icons.Filled.HelpOutline, contentDescription = "Resmî rehber örneği")
                }
            }
            content()
        }
    }
}
