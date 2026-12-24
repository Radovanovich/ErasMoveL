package com.example.domain.geo

import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

data class CountryVectorPolygon(
    val iso2: String,
    val rings: List<List<Pair<Double, Double>>> // list of rings of (lon, lat)
)

/**
 * Lambert Azimuthal Equal-Area projection centered on Europe + Türkiye (lon=14.0, lat=51.0)
 * Matching the interactive ErasMoveL vector map framing.
 */
object EuropeMapGeometry {
    private const val CENTER_LON_RAD = 14.0 * PI / 180.0
    private const val CENTER_LAT_RAD = 51.0 * PI / 180.0
    private val COS_PHI1 = cos(CENTER_LAT_RAD)
    private val SIN_PHI1 = sin(CENTER_LAT_RAD)

    const val VIEW_W = 820f
    const val VIEW_H = 560f
    private const val SCALE = 680.0
    private const val TRANS_X = 395.0
    private const val TRANS_Y = 278.0

    fun project(lon: Double, lat: Double): Pair<Float, Float> {
        val lam = lon * PI / 180.0
        val phi = lat * PI / 180.0
        val dLam = lam - CENTER_LON_RAD
        val cosPhi = cos(phi)
        val sinPhi = sin(phi)
        val denom = 1.0 + SIN_PHI1 * sinPhi + COS_PHI1 * cosPhi * cos(dLam)
        val k = if (denom > 1e-6) sqrt(2.0 / denom) else 1.0
        val x = k * cosPhi * sin(dLam)
        val y = k * (COS_PHI1 * sinPhi - SIN_PHI1 * cosPhi * cos(dLam))
        val px = (x * SCALE + TRANS_X).toFloat()
        val py = (-y * SCALE + TRANS_Y).toFloat()
        return px to py
    }

    fun invert(px: Float, py: Float): Pair<Double, Double> {
        val x = (px - TRANS_X) / SCALE
        val y = -(py - TRANS_Y) / SCALE
        val rho = sqrt(x * x + y * y)
        if (rho < 1e-8) return 14.0 to 51.0
        val c = 2.0 * asin((rho / 2.0).coerceIn(-1.0, 1.0))
        val cosC = cos(c)
        val sinC = sin(c)
        val phi = asin((cosC * SIN_PHI1 + (y * sinC * COS_PHI1) / rho).coerceIn(-1.0, 1.0))
        val lam = CENTER_LON_RAD + atan2(x * sinC, rho * COS_PHI1 * cosC - y * SIN_PHI1 * sinC)
        return (lam * 180.0 / PI) to (phi * 180.0 / PI)
    }

    private fun ring(vararg pts: Pair<Double, Double>) = listOf(pts.toList())

    val COUNTRY_POLYGONS: List<CountryVectorPolygon> = listOf(
        CountryVectorPolygon("IS", ring(-24.3 to 65.5, -22.5 to 66.4, -15.2 to 66.3, -13.6 to 65.0, -16.5 to 63.6, -22.7 to 63.9)),
        CountryVectorPolygon("IE", ring(-10.2 to 54.1, -7.5 to 55.3, -6.0 to 53.9, -6.2 to 52.2, -9.8 to 51.5, -9.6 to 53.2)),
        CountryVectorPolygon("UK", ring(-5.7 to 50.1, -5.0 to 54.5, -6.0 to 58.6, -1.8 to 57.6, -1.6 to 55.2, 1.7 to 52.5, 1.4 to 51.1, -3.5 to 50.4)),
        CountryVectorPolygon("PT", ring(-8.9 to 41.9, -6.5 to 41.8, -7.1 to 38.0, -8.8 to 37.0, -9.4 to 38.8)),
        CountryVectorPolygon("ES", ring(-9.2 to 43.0, -1.8 to 43.4, 3.2 to 42.4, 0.4 to 39.4, -2.0 to 36.8, -6.3 to 36.5, -7.3 to 38.0, -6.5 to 41.8)),
        CountryVectorPolygon("FR", ring(-4.6 to 48.5, 2.5 to 51.1, 8.2 to 49.0, 7.5 to 47.5, 6.9 to 44.1, 3.2 to 42.4, -1.6 to 43.4, -1.2 to 46.2)),
        CountryVectorPolygon("BE", ring(2.6 to 51.1, 5.0 to 51.5, 6.1 to 50.2, 4.9 to 49.5, 3.0 to 50.7)),
        CountryVectorPolygon("NL", ring(3.4 to 51.4, 4.9 to 53.4, 7.2 to 53.2, 6.8 to 51.8, 5.6 to 50.8)),
        CountryVectorPolygon("LU", ring(5.8 to 50.1, 6.4 to 49.9, 6.1 to 49.4, 5.8 to 49.6)),
        CountryVectorPolygon("CH", ring(6.0 to 46.2, 8.6 to 47.8, 10.4 to 46.9, 9.0 to 45.9, 7.1 to 45.9)),
        CountryVectorPolygon("DE", ring(6.0 to 51.8, 8.5 to 54.9, 14.2 to 53.9, 15.0 to 51.0, 13.7 to 49.0, 10.2 to 47.5, 7.6 to 47.6, 6.2 to 49.8)),
        CountryVectorPolygon("DK", ring(8.1 to 55.0, 10.6 to 57.7, 12.6 to 56.0, 12.2 to 54.7, 9.4 to 54.8)),
        CountryVectorPolygon("NO", ring(5.0 to 59.0, 5.5 to 62.5, 11.5 to 65.5, 19.0 to 70.0, 30.8 to 70.1, 21.0 to 68.5, 12.2 to 61.5, 11.0 to 59.0)),
        CountryVectorPolygon("SE", ring(11.2 to 59.0, 12.5 to 62.5, 20.5 to 69.0, 24.0 to 65.8, 18.8 to 60.0, 16.5 to 56.2, 12.8 to 55.4)),
        CountryVectorPolygon("FI", ring(21.0 to 60.4, 21.5 to 64.5, 28.5 to 70.0, 30.0 to 64.5, 27.8 to 60.5)),
        CountryVectorPolygon("IT", ring(6.7 to 45.1, 12.2 to 47.0, 13.8 to 45.6, 12.5 to 43.9, 16.2 to 41.9, 18.4 to 40.1, 15.7 to 38.0, 12.4 to 38.1, 10.2 to 43.8, 7.5 to 43.8)),
        CountryVectorPolygon("AT", ring(9.6 to 47.4, 14.0 to 48.6, 16.9 to 48.5, 16.1 to 46.8, 12.2 to 46.7)),
        CountryVectorPolygon("CZ", ring(12.2 to 50.3, 15.0 to 51.0, 18.8 to 49.6, 16.9 to 48.7, 13.8 to 48.8)),
        CountryVectorPolygon("PL", ring(14.2 to 53.9, 19.0 to 54.4, 23.8 to 54.0, 24.0 to 50.0, 19.0 to 49.4, 15.0 to 51.0)),
        CountryVectorPolygon("SK", ring(16.9 to 48.7, 19.5 to 49.6, 22.5 to 49.0, 21.9 to 48.3, 17.1 to 47.8)),
        CountryVectorPolygon("HU", ring(16.2 to 47.9, 20.5 to 48.5, 22.8 to 48.1, 21.1 to 46.1, 17.1 to 45.8)),
        CountryVectorPolygon("SI", ring(13.5 to 46.5, 16.5 to 46.8, 15.3 to 45.5, 13.7 to 45.5)),
        CountryVectorPolygon("HR", ring(13.6 to 45.5, 16.5 to 46.4, 19.1 to 45.2, 16.2 to 43.5, 18.3 to 42.5, 14.2 to 44.8)),
        CountryVectorPolygon("EE", ring(23.5 to 59.3, 28.0 to 59.5, 27.6 to 57.6, 24.4 to 57.8)),
        CountryVectorPolygon("LV", ring(21.1 to 57.5, 25.2 to 58.0, 28.1 to 56.2, 21.2 to 56.1)),
        CountryVectorPolygon("LT", ring(21.1 to 56.1, 26.6 to 56.0, 25.6 to 54.0, 22.8 to 54.3)),
        CountryVectorPolygon("RO", ring(20.3 to 46.1, 26.6 to 48.2, 29.6 to 45.2, 28.5 to 43.8, 22.5 to 44.1)),
        CountryVectorPolygon("BG", ring(22.4 to 44.2, 28.5 to 43.8, 28.0 to 42.0, 24.0 to 41.3, 22.4 to 42.3)),
        CountryVectorPolygon("RS", ring(19.0 to 46.1, 22.6 to 44.6, 22.4 to 42.3, 20.1 to 42.2, 19.2 to 44.8)),
        CountryVectorPolygon("MK", ring(20.6 to 42.2, 22.9 to 42.1, 22.7 to 41.1, 20.6 to 40.9)),
        CountryVectorPolygon("EL", ring(19.4 to 39.8, 23.0 to 41.3, 26.5 to 41.6, 24.2 to 38.0, 22.5 to 36.4, 20.6 to 38.2)),
        CountryVectorPolygon("MT", ring(14.2 to 36.0, 14.6 to 36.0, 14.6 to 35.8, 14.2 to 35.8)),
        CountryVectorPolygon("CY", ring(32.3 to 35.1, 34.6 to 35.7, 34.0 to 34.9, 32.5 to 34.7)),
        CountryVectorPolygon("TR", ring(26.1 to 41.8, 29.1 to 41.3, 35.2 to 42.0, 41.5 to 41.5, 44.8 to 39.7, 44.2 to 37.2, 36.2 to 36.0, 30.2 to 36.2, 26.2 to 38.4, 26.1 to 40.2)),
        CountryVectorPolygon("AL", ring(19.3 to 42.2, 20.6 to 41.9, 20.1 to 39.7, 19.3 to 40.4)),
        CountryVectorPolygon("BA", ring(15.8 to 45.2, 19.5 to 44.8, 18.6 to 42.7, 16.9 to 43.7)),
        CountryVectorPolygon("ME", ring(18.5 to 43.4, 20.1 to 42.8, 19.3 to 41.9, 18.5 to 42.4)),
        CountryVectorPolygon("UA", ring(22.2 to 48.4, 24.0 to 51.5, 32.5 to 52.3, 39.8 to 49.5, 36.5 to 45.2, 29.6 to 45.2))
    )
}
