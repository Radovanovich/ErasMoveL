package com.example.presentation.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CenterFocusStrong
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.ZoomIn
import androidx.compose.material.icons.filled.ZoomOut
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.example.core.theme.ErasBrandViolet
import com.example.core.theme.ErasSecondaryLight
import com.example.domain.geo.EuropeMapGeometry
import com.example.domain.model.ActionCode
import com.example.domain.model.CallYear
import com.example.domain.model.ErasmusCountryCategory
import com.example.domain.model.PartnerAnnouncement
import com.example.domain.rules.ErasmusRules
import kotlin.math.hypot

@Composable
fun EuropeVectorMap(
    modifier: Modifier = Modifier,
    miniMode: Boolean = false,
    actionCode: ActionCode,
    callYear: CallYear,
    announcements: List<PartnerAnnouncement>,
    userLon: Double,
    userLat: Double,
    userCityLabel: String,
    selectedPinId: String? = null,
    selectedCountryIso2: String? = null,
    pickLocationMode: Boolean = false,
    pickedLonLat: Pair<Double, Double>? = null,
    onSelectPin: ((String) -> Unit)? = null,
    onSelectCountry: ((String) -> Unit)? = null,
    onPickCoordinates: ((Double, Double) -> Unit)? = null
) {
    var zoom by remember { mutableFloatStateOf(1f) }
    var panOffset by remember { mutableStateOf(Offset.Zero) }
    val countryByIso = remember { ErasmusRules.ERASMUS_COUNTRIES.associateBy { it.iso2 } }

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(Color(0xFFE9EFFA))
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(10.dp))
            .semantics {
                contentDescription = if (miniMode) "Avrupa ortak kurumlar mini haritası"
                else "Avrupa Erasmus+ ülke uygunluğu ve ortak haritası"
            }
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .testTag(if (miniMode) "mini_europe_map" else "full_europe_map")
                .pointerInput(miniMode, pickLocationMode, announcements, zoom, panOffset) {
                    if (!miniMode) {
                        detectTransformGestures { _, pan, gestureZoom, _ ->
                            val nextZoom = (zoom * gestureZoom).coerceIn(1f, 5.5f)
                            zoom = nextZoom
                            val maxPan = 420f * nextZoom
                            panOffset = Offset(
                                x = (panOffset.x + pan.x).coerceIn(-maxPan, maxPan),
                                y = (panOffset.y + pan.y).coerceIn(-maxPan, maxPan)
                            )
                        }
                    }
                }
                .pointerInput(miniMode, pickLocationMode, announcements, zoom, panOffset) {
                    detectTapGestures { tap ->
                        val canvasW = size.width.toFloat()
                        val canvasH = size.height.toFloat()
                        if (canvasW <= 0f || canvasH <= 0f) return@detectTapGestures

                        val fitScale = minOf(canvasW / EuropeMapGeometry.VIEW_W, canvasH / EuropeMapGeometry.VIEW_H)
                        val totalScale = fitScale * zoom
                        val cx = canvasW / 2f + panOffset.x
                        val cy = canvasH / 2f + panOffset.y

                        val mapX = (tap.x - cx) / totalScale + EuropeMapGeometry.VIEW_W / 2f
                        val mapY = (tap.y - cy) / totalScale + EuropeMapGeometry.VIEW_H / 2f

                        if (!miniMode && pickLocationMode && onPickCoordinates != null) {
                            val (lon, lat) = EuropeMapGeometry.invert(mapX, mapY)
                            onPickCoordinates(lon, lat)
                            return@detectTapGestures
                        }

                        // Hit-test announcement pins
                        var closestPin: PartnerAnnouncement? = null
                        var bestDist = 24f / zoom
                        for (ann in announcements) {
                            val (px, py) = EuropeMapGeometry.project(ann.lon, ann.lat)
                            val d = hypot(px - mapX, py - mapY)
                            if (d < bestDist) {
                                bestDist = d
                                closestPin = ann
                            }
                        }
                        if (closestPin != null) {
                            onSelectPin?.invoke(closestPin.id)
                            onSelectCountry?.invoke(closestPin.countryIso2)
                            return@detectTapGestures
                        }

                        // Nearest country center hit-test
                        val (lon, lat) = EuropeMapGeometry.invert(mapX, mapY)
                        val nearestCountry = ErasmusRules.ERASMUS_COUNTRIES.minByOrNull { rec ->
                            val center = com.example.domain.geo.GeoLocations.COUNTRY_DEFAULT_COORDINATES[rec.iso2]
                                ?: (14.5 to 48.2)
                            hypot(center.first - lon, center.second - lat)
                        }
                        if (nearestCountry != null) {
                            onSelectCountry?.invoke(nearestCountry.iso2)
                        }
                    }
                }
        ) {
            val canvasW = size.width
            val canvasH = size.height
            val fitScale = minOf(canvasW / EuropeMapGeometry.VIEW_W, canvasH / EuropeMapGeometry.VIEW_H)
            val totalScale = fitScale * zoom
            val cx = canvasW / 2f + panOffset.x
            val cy = canvasH / 2f + panOffset.y

            fun toScreen(lon: Double, lat: Double): Offset {
                val (px, py) = EuropeMapGeometry.project(lon, lat)
                return Offset(
                    x = cx + (px - EuropeMapGeometry.VIEW_W / 2f) * totalScale,
                    y = cy + (py - EuropeMapGeometry.VIEW_H / 2f) * totalScale
                )
            }

            // Sea grid lines
            val gridStroke = Color(0xFFD0DCEB)
            for (i in 1..4) {
                val y = canvasH * i / 5f
                drawLine(gridStroke, Offset(0f, y), Offset(canvasW, y), strokeWidth = 1f)
            }
            for (i in 1..4) {
                val x = canvasW * i / 5f
                drawLine(gridStroke, Offset(x, 0f), Offset(x, canvasH), strokeWidth = 1f)
            }

            // Country Polygons
            EuropeMapGeometry.COUNTRY_POLYGONS.forEach { poly ->
                val rec = countryByIso[poly.iso2]
                val isSelected = poly.iso2 == selectedCountryIso2
                val fillColor = when (rec?.category) {
                    ErasmusCountryCategory.EU_MEMBER_STATE ->
                        if (isSelected) Color(0xFFDAD0FF) else Color(0xFFF3EDFF)
                    ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED ->
                        if (isSelected) Color(0xFFC0E8EE) else Color(0xFFE0F4F7)
                    ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED ->
                        if (isSelected) Color(0xFFFCE2CE) else Color(0xFFF4EFEA)
                    null -> Color(0xFFEAEAF2)
                }
                val strokeColor = when (rec?.category) {
                    ErasmusCountryCategory.EU_MEMBER_STATE ->
                        if (isSelected) ErasBrandViolet else Color(0xFF9E8CE8)
                    ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED ->
                        if (isSelected) Color(0xFF00838F) else Color(0xFF4FB3BF)
                    ErasmusCountryCategory.THIRD_COUNTRY_NOT_ASSOCIATED ->
                        if (isSelected) Color(0xFFC25E00) else Color(0xFFC7BCB2)
                    null -> Color(0xFFD0D0DC)
                }

                poly.rings.forEach { ring ->
                    if (ring.size >= 3) {
                        val path = Path()
                        val first = toScreen(ring.first().first, ring.first().second)
                        path.moveTo(first.x, first.y)
                        ring.drop(1).forEach { (lon, lat) ->
                            val pt = toScreen(lon, lat)
                            path.lineTo(pt.x, pt.y)
                        }
                        path.close()
                        drawPath(path, color = fillColor)
                        drawPath(path, color = strokeColor, style = Stroke(width = if (isSelected) 3f else 1.4f))
                    }
                }
            }

            // Connection arcs from user's home institution to pins
            val userPt = toScreen(userLon, userLat)
            val arcEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f), 0f)
            announcements.forEach { ann ->
                val pinPt = toScreen(ann.lon, ann.lat)
                val active = ann.id == selectedPinId
                drawLine(
                    color = if (active) ErasSecondaryLight.copy(alpha = 0.7f) else ErasBrandViolet.copy(alpha = 0.25f),
                    start = userPt,
                    end = pinPt,
                    strokeWidth = if (active) 3f else 1.5f,
                    pathEffect = if (active) null else arcEffect
                )
            }

            // Announcement Pins
            announcements.forEach { ann ->
                val pinPt = toScreen(ann.lon, ann.lat)
                val isSelected = ann.id == selectedPinId
                val pinColor = when {
                    isSelected -> ErasSecondaryLight
                    !ann.isDemoData -> Color(0xFF0F766E)
                    else -> ErasBrandViolet
                }
                if (isSelected) {
                    drawCircle(pinColor.copy(alpha = 0.25f), radius = 16.dp.toPx(), center = pinPt)
                }
                drawCircle(Color.White, radius = (if (isSelected) 8.5f else 6.5f).dp.toPx(), center = pinPt)
                drawCircle(pinColor, radius = (if (isSelected) 6.5f else 4.8f).dp.toPx(), center = pinPt)
            }

            // User Institution Home Pin
            drawCircle(Color(0xFF15803D).copy(alpha = 0.22f), radius = 14.dp.toPx(), center = userPt)
            drawCircle(Color.White, radius = 7.dp.toPx(), center = userPt)
            drawCircle(Color(0xFF15803D), radius = 5.dp.toPx(), center = userPt)

            // Picked custom location pin
            if (pickedLonLat != null) {
                val pPt = toScreen(pickedLonLat.first, pickedLonLat.second)
                drawCircle(ErasSecondaryLight.copy(alpha = 0.3f), radius = 15.dp.toPx(), center = pPt)
                drawCircle(ErasSecondaryLight, radius = 6.dp.toPx(), center = pPt)
            }
        }

        // Top badges & interactive zoom toolbar
        if (!miniMode) {
            if (pickLocationMode) {
                Surface(
                    color = ErasSecondaryLight,
                    shape = RoundedCornerShape(6.dp),
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(10.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(Icons.Filled.MyLocation, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                        Text(
                            text = "Haritada kurumunuzun konumuna dokunun",
                            style = MaterialTheme.typography.labelSmall,
                            color = Color.White
                        )
                    }
                }
            } else {
                Surface(
                    color = MaterialTheme.colorScheme.surface.copy(alpha = 0.92f),
                    shape = RoundedCornerShape(6.dp),
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(10.dp)
                ) {
                    Text(
                        text = "$userCityLabel · SİZ (${actionCode.code})",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }
            }

            Surface(
                color = MaterialTheme.colorScheme.surface.copy(alpha = 0.95f),
                shape = RoundedCornerShape(8.dp),
                shadowElevation = 2.dp,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(10.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = { zoom = (zoom + 0.5f).coerceAtMost(5.5f) }) {
                        Icon(Icons.Filled.ZoomIn, contentDescription = "Haritayı Yakınlaştır")
                    }
                    IconButton(onClick = {
                        val next = (zoom - 0.5f).coerceAtLeast(1f)
                        zoom = next
                        if (next == 1f) panOffset = Offset.Zero
                    }) {
                        Icon(Icons.Filled.ZoomOut, contentDescription = "Haritayı Uzaklaştır")
                    }
                    IconButton(onClick = { zoom = 1f; panOffset = Offset.Zero }) {
                        Icon(Icons.Filled.Refresh, contentDescription = "Haritayı Sıfırla")
                    }
                }
            }
        }
    }
}
