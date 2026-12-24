package com.example.domain.geo

import java.text.Collator
import java.text.Normalizer
import java.util.Locale
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot

data class ResolvedGeoLocation(
    val countryIso2: String,
    val city: String,
    val district: String? = null,
    val displayLabel: String,
    val lon: Double,
    val lat: Double,
    val matchedBy: String
)

data class LocalSearchSuggestion(
    val id: String,
    val countryIso2: String,
    val city: String,
    val district: String? = null,
    val displayName: String,
    val lon: Double,
    val lat: Double
)

object GeoLocations {
    val TR_PROVINCES: List<TrProvinceRecord> = TR_PROVINCES_PART1 + TR_PROVINCES_PART2

    val TR_PROVINCES_SORTED: List<TrProvinceRecord> by lazy {
        val collator = Collator.getInstance(Locale.forLanguageTag("tr-TR"))
        TR_PROVINCES.sortedWith { a, b -> collator.compare(a.name, b.name) }
    }

    val EU_CITIES_BY_COUNTRY: Map<String, List<GeoDistrictRecord>> = mapOf(
        "DE" to listOf(GeoDistrictRecord("Berlin", 13.405, 52.52), GeoDistrictRecord("München", 11.582, 48.1351), GeoDistrictRecord("Köln", 6.9603, 50.9375), GeoDistrictRecord("Hamburg", 9.9937, 53.5511), GeoDistrictRecord("Frankfurt am Main", 8.6821, 50.1109)),
        "FR" to listOf(GeoDistrictRecord("Paris", 2.3522, 48.8566), GeoDistrictRecord("Lyon", 4.8357, 45.764), GeoDistrictRecord("Marseille", 5.3698, 43.2965), GeoDistrictRecord("Toulouse", 1.4442, 43.6047), GeoDistrictRecord("Bordeaux", -0.5792, 44.8378), GeoDistrictRecord("Strasbourg", 7.7521, 48.5734)),
        "IT" to listOf(GeoDistrictRecord("Roma", 12.4964, 41.9028), GeoDistrictRecord("Milano", 9.19, 45.4642), GeoDistrictRecord("Bologna", 11.3426, 44.4949), GeoDistrictRecord("Firenze", 11.2558, 43.7696), GeoDistrictRecord("Torino", 7.6869, 45.0703), GeoDistrictRecord("Napoli", 14.2681, 40.8518)),
        "ES" to listOf(GeoDistrictRecord("Madrid", -3.7038, 40.4168), GeoDistrictRecord("Barcelona", 2.1734, 41.3851), GeoDistrictRecord("Valencia", -0.3763, 39.4699), GeoDistrictRecord("Sevilla", -5.9845, 37.3891), GeoDistrictRecord("Bilbao", -2.935, 43.263), GeoDistrictRecord("Granada", -3.5986, 37.1773)),
        "PL" to listOf(GeoDistrictRecord("Warszawa", 21.0122, 52.2297), GeoDistrictRecord("Kraków", 19.945, 50.0647), GeoDistrictRecord("Wrocław", 17.0385, 51.1079), GeoDistrictRecord("Gdańsk", 18.6466, 54.352), GeoDistrictRecord("Poznań", 16.9252, 52.4064)),
        "NL" to listOf(GeoDistrictRecord("Amsterdam", 4.9041, 52.3676), GeoDistrictRecord("Rotterdam", 4.4777, 51.9244), GeoDistrictRecord("Utrecht", 5.1214, 52.0907)),
        "BE" to listOf(GeoDistrictRecord("Bruxelles", 4.3517, 50.8503), GeoDistrictRecord("Antwerpen", 4.4025, 51.2194), GeoDistrictRecord("Gent", 3.7174, 51.0543)),
        "AT" to listOf(GeoDistrictRecord("Wien", 16.3738, 48.2082), GeoDistrictRecord("Graz", 15.4395, 47.0707), GeoDistrictRecord("Salzburg", 13.055, 47.8095)),
        "PT" to listOf(GeoDistrictRecord("Lisboa", -9.1393, 38.7223), GeoDistrictRecord("Porto", -8.6291, 41.1579), GeoDistrictRecord("Coimbra", -8.4103, 40.2033)),
        "SE" to listOf(GeoDistrictRecord("Stockholm", 18.0686, 59.3293), GeoDistrictRecord("Göteborg", 11.9746, 57.7089), GeoDistrictRecord("Malmö", 13.0038, 55.605)),
        "FI" to listOf(GeoDistrictRecord("Helsinki", 24.9384, 60.1699), GeoDistrictRecord("Tampere", 23.761, 61.4978), GeoDistrictRecord("Turku", 22.2666, 60.4518)),
        "NO" to listOf(GeoDistrictRecord("Oslo", 10.7522, 59.9139), GeoDistrictRecord("Bergen", 5.3221, 60.3913), GeoDistrictRecord("Trondheim", 10.3951, 63.4305)),
        "DK" to listOf(GeoDistrictRecord("København", 12.5683, 55.6761), GeoDistrictRecord("Aarhus", 10.2039, 56.1629)),
        "IE" to listOf(GeoDistrictRecord("Dublin", -6.2603, 53.3498), GeoDistrictRecord("Cork", -8.4756, 51.8985)),
        "EL" to listOf(GeoDistrictRecord("Athina", 23.7275, 37.9838), GeoDistrictRecord("Thessaloniki", 22.9444, 40.6401)),
        "CZ" to listOf(GeoDistrictRecord("Praha", 14.4378, 50.0755), GeoDistrictRecord("Brno", 16.6068, 49.1951)),
        "HU" to listOf(GeoDistrictRecord("Budapest", 19.0402, 47.4979), GeoDistrictRecord("Debrecen", 21.6273, 47.5316)),
        "RO" to listOf(GeoDistrictRecord("București", 26.1025, 44.4268), GeoDistrictRecord("Cluj-Napoca", 23.6236, 46.7712)),
        "BG" to listOf(GeoDistrictRecord("Sofia", 23.3219, 42.6977), GeoDistrictRecord("Plovdiv", 24.7453, 42.1354)),
        "HR" to listOf(GeoDistrictRecord("Zagreb", 15.9819, 45.815), GeoDistrictRecord("Split", 16.4402, 43.5081)),
        "SK" to listOf(GeoDistrictRecord("Bratislava", 17.1077, 48.1486)),
        "SI" to listOf(GeoDistrictRecord("Ljubljana", 14.5058, 46.0569)),
        "EE" to listOf(GeoDistrictRecord("Tallinn", 24.7536, 59.437)),
        "LV" to listOf(GeoDistrictRecord("Rīga", 24.1052, 56.9496)),
        "LT" to listOf(GeoDistrictRecord("Vilnius", 25.2797, 54.6872)),
        "LU" to listOf(GeoDistrictRecord("Luxembourg", 6.1296, 49.8153)),
        "MT" to listOf(GeoDistrictRecord("Valletta", 14.5146, 35.8989)),
        "CY" to listOf(GeoDistrictRecord("Lefkosia", 33.3823, 35.1856)),
        "IS" to listOf(GeoDistrictRecord("Reykjavík", -21.9426, 64.1466)),
        "LI" to listOf(GeoDistrictRecord("Vaduz", 9.5209, 47.141)),
        "MK" to listOf(GeoDistrictRecord("Üsküp", 21.4254, 41.9981), GeoDistrictRecord("Ohrid", 20.8016, 41.1231)),
        "RS" to listOf(GeoDistrictRecord("Beograd", 20.4489, 44.7866), GeoDistrictRecord("Novi Sad", 19.8335, 45.2671))
    )

    val COUNTRY_DEFAULT_COORDINATES: Map<String, Pair<Double, Double>> = mapOf(
        "TR" to (32.8597 to 39.9334), "DE" to (10.4515 to 51.1657), "FR" to (2.2137 to 46.2276),
        "IT" to (12.5674 to 41.8719), "ES" to (-3.7038 to 40.4168), "PL" to (19.1451 to 51.9194),
        "NL" to (5.2913 to 52.1326), "BE" to (4.3517 to 50.8503), "AT" to (14.5501 to 47.5162),
        "PT" to (-8.2245 to 39.3999), "SE" to (18.0686 to 59.3293), "FI" to (24.9384 to 60.1699),
        "NO" to (10.7522 to 59.9139), "DK" to (12.5683 to 55.6761), "IE" to (-6.2603 to 53.3498),
        "EL" to (23.7275 to 37.9838), "CZ" to (14.4378 to 50.0755), "HU" to (19.0402 to 47.4979),
        "RO" to (25.0 to 45.9432), "BG" to (25.4858 to 42.7339), "HR" to (15.9819 to 45.815),
        "SK" to (19.699 to 48.669), "SI" to (14.9955 to 46.1512), "EE" to (25.0136 to 58.5953),
        "LV" to (24.6032 to 56.8796), "LT" to (23.8813 to 55.1694), "LU" to (6.1296 to 49.8153),
        "MT" to (14.5146 to 35.8989), "CY" to (33.4299 to 35.1264), "IS" to (-21.9426 to 64.1466),
        "LI" to (9.5554 to 47.166), "MK" to (21.4254 to 41.9981), "RS" to (20.4489 to 44.7866),
        "CH" to (8.2275 to 46.8182), "UK" to (-1.1743 to 52.3555)
    )

    fun normalizePlaceKey(value: String): String {
        if (value.isBlank()) return ""
        val mapped = value.trim()
            .replace('İ', 'i').replace('I', 'i').replace('ı', 'i')
            .replace('Ğ', 'g').replace('ğ', 'g')
            .replace('Ü', 'u').replace('ü', 'u')
            .replace('Ş', 's').replace('ş', 's')
            .replace('Ö', 'o').replace('ö', 'o')
            .replace('Ç', 'c').replace('ç', 'c')
        return Normalizer.normalize(mapped, Normalizer.Form.NFD)
            .replace(Regex("[\\p{InCombiningDiacriticalMarks}]"), "")
            .lowercase(Locale.ROOT)
            .replace(Regex("[^a-z0-9\\s/-]"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

    fun findTrProvince(cityInput: String): TrProvinceRecord? {
        val norm = normalizePlaceKey(cityInput)
        if (norm.isBlank()) return null
        TR_PROVINCES.firstOrNull { normalizePlaceKey(it.name) == norm }?.let { return it }
        return TR_PROVINCES.firstOrNull { prov ->
            val pKey = normalizePlaceKey(prov.name)
            norm == pKey || norm.startsWith("$pKey ") || norm.endsWith(" $pKey") || norm.contains(" $pKey ")
        }
    }

    fun getDistrictsForCountryCity(countryIso2: String, cityInput: String): List<GeoDistrictRecord> {
        if (countryIso2.equals("TR", ignoreCase = true)) {
            return findTrProvince(cityInput)?.districts ?: emptyList()
        }
        return emptyList()
    }

    fun getCitiesForCountry(countryIso2: String): List<GeoDistrictRecord> {
        val iso = countryIso2.uppercase(Locale.ROOT)
        return if (iso == "TR") {
            TR_PROVINCES_SORTED.map { GeoDistrictRecord(it.name, it.lon, it.lat) }
        } else {
            EU_CITIES_BY_COUNTRY[iso] ?: emptyList()
        }
    }

    fun resolveRealCoordinates(
        countryIso2: String,
        city: String,
        district: String? = null,
        institutionName: String? = null
    ): ResolvedGeoLocation {
        val iso = countryIso2.trim().uppercase(Locale.ROOT).ifBlank { "TR" }
        val normCity = normalizePlaceKey(city)
        val normDist = normalizePlaceKey(district.orEmpty())
        val normInst = normalizePlaceKey(institutionName.orEmpty())

        if (iso == "TR") {
            val prov = findTrProvince(city)
            if (normDist.isNotBlank() && normDist != "merkez") {
                if (prov != null) {
                    prov.districts.firstOrNull { normalizePlaceKey(it.name) == normDist }?.let { dist ->
                        return ResolvedGeoLocation("TR", prov.name, dist.name, "${dist.name} / ${prov.name}", dist.lon, dist.lat, "district")
                    }
                }
                for (p in TR_PROVINCES) {
                    p.districts.firstOrNull { normalizePlaceKey(it.name) == normDist }?.let { dist ->
                        return ResolvedGeoLocation("TR", p.name, dist.name, "${dist.name} / ${p.name}", dist.lon, dist.lat, "district")
                    }
                }
            }
            if (prov != null && normInst.isNotBlank()) {
                for (dist in prov.districts) {
                    val dk = normalizePlaceKey(dist.name)
                    if (dk != "merkez" && dk.length >= 3 && normInst.contains(dk)) {
                        return ResolvedGeoLocation("TR", prov.name, dist.name, "${dist.name} / ${prov.name}", dist.lon, dist.lat, "institution_hint")
                    }
                }
            }
            if (prov != null) {
                val label = if (!district.isNullOrBlank()) "$district / ${prov.name}" else prov.name
                return ResolvedGeoLocation("TR", prov.name, district?.takeIf { it.isNotBlank() }, label, prov.lon, prov.lat, "province_or_city")
            }
        } else {
            val cities = EU_CITIES_BY_COUNTRY[iso].orEmpty()
            cities.firstOrNull {
                val ck = normalizePlaceKey(it.name)
                ck == normCity || (ck.length >= 3 && normCity.contains(ck))
            }?.let { c ->
                return ResolvedGeoLocation(iso, c.name, district?.takeIf { it.isNotBlank() }, c.name, c.lon, c.lat, "province_or_city")
            }
        }

        val fallback = COUNTRY_DEFAULT_COORDINATES[iso] ?: (14.5 to 48.2)
        val cleanCity = city.trim().ifBlank { iso }
        return ResolvedGeoLocation(iso, cleanCity, district?.takeIf { it.isNotBlank() }, cleanCity, fallback.first, fallback.second, "country_fallback")
    }

    fun searchLocalLocations(query: String, countryFilter: String? = null, limit: Int = 10): List<LocalSearchSuggestion> {
        val normQ = normalizePlaceKey(query)
        if (normQ.isBlank()) return emptyList()
        val isoFilter = countryFilter?.trim()?.uppercase(Locale.ROOT)
        val out = mutableListOf<LocalSearchSuggestion>()

        if (isoFilter == null || isoFilter == "TR") {
            for (prov in TR_PROVINCES) {
                val pNorm = normalizePlaceKey(prov.name)
                for (dist in prov.districts) {
                    val dNorm = normalizePlaceKey(dist.name)
                    if (dNorm.contains(normQ) || "$dNorm $pNorm".contains(normQ) || "$pNorm $dNorm".contains(normQ)) {
                        val dName = if (dist.name == "Merkez") null else dist.name
                        val disp = if (dName == null) "${prov.name} (İl Merkezi), TR" else "$dName, ${prov.name}, TR"
                        out += LocalSearchSuggestion("tr-${prov.plate}-$dNorm", "TR", prov.name, dName, disp, dist.lon, dist.lat)
                        if (out.size >= limit) return out
                    }
                }
            }
            for (prov in TR_PROVINCES) {
                if (normalizePlaceKey(prov.name).contains(normQ) && out.none { it.city == prov.name && it.district == null }) {
                    out += LocalSearchSuggestion("tr-prov-${prov.plate}", "TR", prov.name, null, "${prov.name}, Türkiye (TR)", prov.lon, prov.lat)
                    if (out.size >= limit) return out
                }
            }
        }
        for ((iso, cities) in EU_CITIES_BY_COUNTRY) {
            if (isoFilter != null && isoFilter != iso) continue
            for (c in cities) {
                if (normalizePlaceKey(c.name).contains(normQ)) {
                    out += LocalSearchSuggestion("eu-$iso-${normalizePlaceKey(c.name)}", iso, c.name, null, "${c.name} ($iso)", c.lon, c.lat)
                    if (out.size >= limit) return out
                }
            }
        }
        return out
    }

    fun findNearestKnownLocation(lon: Double, lat: Double): Triple<String, String, String?> {
        var bestDist = Double.POSITIVE_INFINITY
        var bestCountry = "TR"
        var bestCity = "Seçilen Konum"
        var bestDistrict: String? = null
        val cosLat = cos(lat * PI / 180.0)

        for (prov in TR_PROVINCES) {
            val dProv = hypot((prov.lon - lon) * cosLat, prov.lat - lat)
            if (dProv < bestDist) {
                bestDist = dProv; bestCountry = "TR"; bestCity = prov.name; bestDistrict = null
            }
            for (dist in prov.districts) {
                val d = hypot((dist.lon - lon) * cosLat, dist.lat - lat)
                if (d < bestDist) {
                    bestDist = d; bestCountry = "TR"; bestCity = prov.name
                    bestDistrict = if (dist.name == "Merkez") null else dist.name
                }
            }
        }
        for ((iso, cities) in EU_CITIES_BY_COUNTRY) {
            for (c in cities) {
                val d = hypot((c.lon - lon) * cosLat, c.lat - lat)
                if (d < bestDist) {
                    bestDist = d; bestCountry = iso; bestCity = c.name; bestDistrict = null
                }
            }
        }
        return Triple(bestCountry, bestCity, bestDistrict)
    }
}
