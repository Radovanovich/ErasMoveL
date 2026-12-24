package com.example.core.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val LightColorScheme = lightColorScheme(
    primary = ErasPrimaryLight,
    onPrimary = ErasOnPrimaryLight,
    primaryContainer = ErasPrimaryContainerLight,
    onPrimaryContainer = ErasOnPrimaryContainerLight,
    secondary = ErasSecondaryLight,
    onSecondary = ErasOnSecondaryLight,
    secondaryContainer = ErasSecondaryContainerLight,
    onSecondaryContainer = ErasOnSecondaryContainerLight,
    tertiary = ErasTertiaryLight,
    onTertiary = ErasOnTertiaryLight,
    tertiaryContainer = ErasTertiaryContainerLight,
    onTertiaryContainer = ErasOnTertiaryContainerLight,
    background = ErasBackgroundLight,
    onBackground = ErasOnBackgroundLight,
    surface = ErasSurfaceLight,
    onSurface = ErasOnSurfaceLight,
    surfaceVariant = ErasSurfaceVariantLight,
    onSurfaceVariant = ErasOnSurfaceVariantLight,
    surfaceContainerLowest = ErasSurfaceContainerLowestLight,
    surfaceContainerLow = ErasSurfaceContainerLowLight,
    surfaceContainer = ErasSurfaceContainerLight,
    surfaceContainerHigh = ErasSurfaceContainerHighLight,
    outline = ErasOutlineLight,
    outlineVariant = ErasOutlineVariantLight,
    error = ErasErrorLight,
    onError = ErasOnErrorLight,
    errorContainer = ErasErrorContainerLight,
    onErrorContainer = ErasOnErrorContainerLight
)

private val DarkColorScheme = darkColorScheme(
    primary = ErasPrimaryDark,
    onPrimary = ErasOnPrimaryDark,
    primaryContainer = ErasPrimaryContainerDark,
    onPrimaryContainer = ErasOnPrimaryContainerDark,
    secondary = ErasSecondaryDark,
    onSecondary = ErasOnSecondaryDark,
    secondaryContainer = ErasSecondaryContainerDark,
    onSecondaryContainer = ErasOnSecondaryContainerDark,
    tertiary = ErasTertiaryDark,
    onTertiary = ErasOnTertiaryDark,
    tertiaryContainer = ErasTertiaryContainerDark,
    onTertiaryContainer = ErasOnTertiaryContainerDark,
    background = ErasBackgroundDark,
    onBackground = ErasOnBackgroundDark,
    surface = ErasSurfaceDark,
    onSurface = ErasOnSurfaceDark,
    surfaceVariant = ErasSurfaceVariantDark,
    onSurfaceVariant = ErasOnSurfaceVariantDark,
    surfaceContainerLowest = ErasSurfaceContainerLowestDark,
    surfaceContainerLow = ErasSurfaceContainerLowDark,
    surfaceContainer = ErasSurfaceContainerDark,
    surfaceContainerHigh = ErasSurfaceContainerHighDark,
    outline = ErasOutlineDark,
    outlineVariant = ErasOutlineVariantDark,
    error = ErasErrorDark,
    onError = ErasOnErrorDark,
    errorContainer = ErasErrorContainerDark,
    onErrorContainer = ErasOnErrorContainerDark
)

val ErasShapes = Shapes(
    extraSmall = RoundedCornerShape(4.dp),
    small = RoundedCornerShape(6.dp),
    medium = RoundedCornerShape(10.dp),
    large = RoundedCornerShape(14.dp),
    extraLarge = RoundedCornerShape(20.dp)
)

@Composable
fun ErasMoveLTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme,
        typography = ErasTypography,
        shapes = ErasShapes,
        content = content
    )
}
