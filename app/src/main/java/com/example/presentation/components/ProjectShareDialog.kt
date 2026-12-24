package com.example.presentation.components

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.domain.model.ProjectPreparationDraft
import com.example.domain.rules.EuWebformExport

@Composable
fun ProjectExportShareDialog(
    draft: ProjectPreparationDraft,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var format by remember { mutableStateOf("markdown") } // markdown | json
    var copiedBanner by remember { mutableStateOf(false) }

    val exportedContent = remember(draft, format) {
        if (format == "json") EuWebformExport.buildExportJson(draft)
        else EuWebformExport.buildExportMarkdown(draft)
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text("Resmî Başvuru Dışa Aktar & Paylaş", style = MaterialTheme.typography.titleLarge)
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.6f),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Text(
                        text = "Not: Masaüstü Chrome eklentisi (EU Webform Otomatik Doldurucu) yerine Android'de 'euWebformSchemaV1' JSON ve Markdown çıktısını paylaşım sayfasıyla doğrudan masaüstüne veya ekibinize aktarabilirsiniz.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSecondaryContainer,
                        modifier = Modifier.padding(10.dp)
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = format == "markdown",
                        onClick = { format = "markdown"; copiedBanner = false },
                        label = { Text("Markdown / Rapor") }
                    )
                    FilterChip(
                        selected = format == "json",
                        onClick = { format = "json"; copiedBanner = false },
                        label = { Text("EU Webform JSON") }
                    )
                }

                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier.fillMaxWidth().heightIn(max = 220.dp)
                ) {
                    Text(
                        text = exportedContent.take(1400),
                        style = MaterialTheme.typography.labelSmall,
                        modifier = Modifier
                            .verticalScroll(rememberScrollState())
                            .padding(10.dp)
                    )
                }

                if (copiedBanner) {
                    Text(
                        text = "Panoya kopyalandı!",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    shareTextViaAndroid(
                        context = context,
                        title = "${draft.acronym} (${draft.actionCode.code}) — ErasMoveL Taslağı",
                        content = exportedContent
                    )
                },
                modifier = Modifier.testTag("export_share_intent_button")
            ) {
                Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Paylaş")
            }
        },
        dismissButton = {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                OutlinedButton(
                    onClick = {
                        copyTextToClipboard(context, "ErasMoveL Export", exportedContent)
                        copiedBanner = true
                    },
                    modifier = Modifier.testTag("export_copy_button")
                ) {
                    Icon(Icons.Filled.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Kopyala")
                }
                TextButton(onClick = onDismiss) {
                    Text("Kapat")
                }
            }
        }
    )
}
