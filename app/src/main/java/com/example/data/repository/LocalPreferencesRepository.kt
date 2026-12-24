package com.example.data.repository

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.domain.model.*
import com.example.domain.rules.DemoData
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject

private val Context.erasMoveLDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "erasmovel_local_prefs"
)

data class LocalAppPrefs(
    val darkMode: Boolean = false,
    val localeCode: String = "tr",
    val selectedCountryIso2: String = "TR",
    val activeRoomCode: String = "GREENLAB-2026",
    val profileJson: String? = null,
    val draftJson: String? = null,
    val savedProjectsJson: String? = null
)

class LocalPreferencesRepository(private val context: Context) {

    private object Keys {
        val DARK_MODE = booleanPreferencesKey("dark_mode")
        val LOCALE_CODE = stringPreferencesKey("locale_code")
        val SELECTED_COUNTRY = stringPreferencesKey("selected_country")
        val ACTIVE_ROOM_CODE = stringPreferencesKey("active_room_code")
        val PROFILE_JSON = stringPreferencesKey("profile_json")
        val DRAFT_JSON = stringPreferencesKey("draft_json")
        val SAVED_PROJECTS_JSON = stringPreferencesKey("saved_projects_json")
    }

    val prefsFlow: Flow<LocalAppPrefs> = context.erasMoveLDataStore.data.map { prefs ->
        LocalAppPrefs(
            darkMode = prefs[Keys.DARK_MODE] ?: false,
            localeCode = prefs[Keys.LOCALE_CODE] ?: "tr",
            selectedCountryIso2 = prefs[Keys.SELECTED_COUNTRY] ?: "TR",
            activeRoomCode = prefs[Keys.ACTIVE_ROOM_CODE] ?: "GREENLAB-2026",
            profileJson = prefs[Keys.PROFILE_JSON],
            draftJson = prefs[Keys.DRAFT_JSON],
            savedProjectsJson = prefs[Keys.SAVED_PROJECTS_JSON]
        )
    }

    suspend fun setDarkMode(enabled: Boolean) {
        context.erasMoveLDataStore.edit { it[Keys.DARK_MODE] = enabled }
    }

    suspend fun setLocaleCode(code: String) {
        context.erasMoveLDataStore.edit { it[Keys.LOCALE_CODE] = code }
    }

    suspend fun setSelectedCountry(iso2: String) {
        context.erasMoveLDataStore.edit { it[Keys.SELECTED_COUNTRY] = iso2 }
    }

    suspend fun setActiveRoomCode(roomCode: String) {
        context.erasMoveLDataStore.edit { it[Keys.ACTIVE_ROOM_CODE] = roomCode }
    }

    suspend fun saveProfile(profile: InstitutionProfile) {
        context.erasMoveLDataStore.edit { it[Keys.PROFILE_JSON] = encodeProfile(profile) }
    }

    suspend fun saveDraft(draft: ProjectPreparationDraft) {
        context.erasMoveLDataStore.edit { it[Keys.DRAFT_JSON] = encodeDraft(draft) }
    }

    suspend fun saveSavedProjects(items: List<SavedProjectItem>) {
        val arr = JSONArray()
        items.forEach { item ->
            arr.put(JSONObject().apply {
                put("id", item.id)
                put("title", item.title)
                put("actionCode", item.actionCode.code)
                put("durationMonths", item.durationMonths)
                put("statusLabel", item.statusLabel)
                put("summary", item.summary)
                put("updatedAt", item.updatedAt)
            })
        }
        context.erasMoveLDataStore.edit { it[Keys.SAVED_PROJECTS_JSON] = arr.toString() }
    }

    suspend fun clearAllLocalData() {
        context.erasMoveLDataStore.edit { it.clear() }
    }

    fun decodeProfile(raw: String?): InstitutionProfile? {
        if (raw.isNullOrBlank()) return null
        return runCatching {
            val o = JSONObject(raw)
            val actionsArr = o.optJSONArray("targetActions")
            val actions = buildList {
                if (actionsArr != null) {
                    for (i in 0 until actionsArr.length()) {
                        add(ActionCode.fromCode(actionsArr.optString(i)))
                    }
                }
            }.ifEmpty { listOf(ActionCode.KA220_SCH) }
            InstitutionProfile(
                institutionName = o.optString("institutionName", DemoData.INITIAL_USER_PROFILE.institutionName),
                oid = o.optString("oid", DemoData.INITIAL_USER_PROFILE.oid),
                countryIso2 = o.optString("countryIso2", "TR"),
                city = o.optString("city", "Ankara"),
                district = o.optString("district").takeIf { it.isNotBlank() },
                lon = o.optDouble("lon", 32.8597),
                lat = o.optDouble("lat", 39.9334),
                institutionType = o.optString("institutionType", DemoData.INITIAL_USER_PROFILE.institutionType),
                coordinatorName = o.optString("coordinatorName", DemoData.INITIAL_USER_PROFILE.coordinatorName),
                coordinatorTitle = o.optString("coordinatorTitle", DemoData.INITIAL_USER_PROFILE.coordinatorTitle),
                coordinatorEmail = o.optString("coordinatorEmail", DemoData.INITIAL_USER_PROFILE.coordinatorEmail),
                targetActions = actions,
                accredited = o.optBoolean("accredited", false),
                onboardingCompleted = o.optBoolean("onboardingCompleted", true)
            )
        }.getOrNull()
    }

    fun encodeProfile(profile: InstitutionProfile): String {
        return JSONObject().apply {
            put("institutionName", profile.institutionName)
            put("oid", profile.oid)
            put("countryIso2", profile.countryIso2)
            put("city", profile.city)
            put("district", profile.district.orEmpty())
            put("lon", profile.lon)
            put("lat", profile.lat)
            put("institutionType", profile.institutionType)
            put("coordinatorName", profile.coordinatorName)
            put("coordinatorTitle", profile.coordinatorTitle)
            put("coordinatorEmail", profile.coordinatorEmail)
            put("targetActions", JSONArray(profile.targetActions.map { it.code }))
            put("accredited", profile.accredited)
            put("onboardingCompleted", profile.onboardingCompleted)
        }.toString()
    }

    fun encodeDraft(d: ProjectPreparationDraft): String {
        return JSONObject().apply {
            put("id", d.id)
            put("title", d.title)
            put("titleEn", d.titleEn)
            put("acronym", d.acronym)
            put("actionCode", d.actionCode.code)
            put("callYear", d.callYear.year)
            put("applicationLanguage", d.applicationLanguage)
            put("nationalAgencyCode", d.nationalAgencyCode)
            put("startDate", d.startDate)
            put("accreditationCode", d.accreditationCode)
            put("priorityTheme", d.priorityTheme)
            put("targetAgeGroup", d.targetAgeGroup)
            put("durationMonths", d.durationMonths)
            put("selectedLumpSumEur", d.selectedLumpSumEur)
            put("summary", d.summary)
            put("summaryEn", d.summaryEn)
            put("needsAnalysis", d.needsAnalysis)
            put("evidenceBaseline", d.evidenceBaseline)
            put("objectives", d.objectives)
            put("smartIndicators", d.smartIndicators)
            put("cooperationGovernance", d.cooperationGovernance)
            put("activitiesAndMethodology", d.activitiesAndMethodology)
            put("disseminationPlan", d.disseminationPlan)
            put("sustainabilityPlan", d.sustainabilityPlan)
            put("riskMitigation", d.riskMitigation)
            put("safeguardingAndDataProtection", d.safeguardingAndDataProtection)
            put("budgetJustification", d.budgetJustification)
            put("applicantProfileAndExperience", d.applicantProfileAndExperience)
            put("updatedAt", d.updatedAt)
            put("partners", JSONArray().apply {
                d.partners.forEach { p ->
                    put(JSONObject().apply {
                        put("id", p.id)
                        put("orgName", p.orgName)
                        put("oid", p.oid)
                        put("countryIso2", p.countryIso2)
                        put("city", p.city)
                        put("role", p.role.id)
                        put("assignedResponsibility", p.assignedResponsibility)
                    })
                }
            })
            put("workPackages", JSONArray().apply {
                d.workPackages.forEach { w ->
                    put(JSONObject().apply {
                        put("id", w.id)
                        put("code", w.code)
                        put("title", w.title)
                        put("leadCountryIso2", w.leadCountryIso2)
                        put("startMonth", w.startMonth)
                        put("endMonth", w.endMonth)
                        put("indicators", w.indicators)
                        put("allocatedSharePercent", w.allocatedSharePercent)
                    })
                }
            })
        }.toString()
    }

    fun decodeDraft(raw: String?): ProjectPreparationDraft? {
        if (raw.isNullOrBlank()) return null
        return runCatching {
            val o = JSONObject(raw)
            val base = DemoData.INITIAL_PROJECT_DRAFT
            val partners = buildList {
                val arr = o.optJSONArray("partners")
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val p = arr.optJSONObject(i) ?: continue
                        val roleId = p.optString("role")
                        val role = PartnerRole.entries.firstOrNull { it.id == roleId } ?: PartnerRole.FULL_PARTNER
                        add(PartnerOrg(
                            id = p.optString("id", "p-$i"),
                            orgName = p.optString("orgName"),
                            oid = p.optString("oid"),
                            countryIso2 = p.optString("countryIso2", "TR"),
                            city = p.optString("city"),
                            role = role,
                            assignedResponsibility = p.optString("assignedResponsibility")
                        ))
                    }
                }
            }.ifEmpty { base.partners }

            val wps = buildList {
                val arr = o.optJSONArray("workPackages")
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val w = arr.optJSONObject(i) ?: continue
                        add(WorkPackage(
                            id = w.optString("id", "wp-$i"),
                            code = w.optString("code", "WP${i + 1}"),
                            title = w.optString("title"),
                            leadCountryIso2 = w.optString("leadCountryIso2", "TR"),
                            startMonth = w.optInt("startMonth", 1),
                            endMonth = w.optInt("endMonth", 12),
                            indicators = w.optString("indicators"),
                            allocatedSharePercent = w.optInt("allocatedSharePercent", 25)
                        ))
                    }
                }
            }.ifEmpty { base.workPackages }

            base.copy(
                id = o.optString("id", base.id),
                title = o.optString("title", base.title),
                titleEn = o.optString("titleEn", base.titleEn),
                acronym = o.optString("acronym", base.acronym),
                actionCode = ActionCode.fromCode(o.optString("actionCode", base.actionCode.code)),
                callYear = CallYear.fromInt(o.optInt("callYear", 2026)),
                applicationLanguage = o.optString("applicationLanguage", "TR"),
                nationalAgencyCode = o.optString("nationalAgencyCode", "TR01"),
                startDate = o.optString("startDate", base.startDate),
                accreditationCode = o.optString("accreditationCode"),
                priorityTheme = o.optString("priorityTheme", base.priorityTheme),
                targetAgeGroup = o.optString("targetAgeGroup", base.targetAgeGroup),
                durationMonths = o.optInt("durationMonths", base.durationMonths),
                selectedLumpSumEur = o.optInt("selectedLumpSumEur", base.selectedLumpSumEur),
                summary = o.optString("summary", base.summary),
                summaryEn = o.optString("summaryEn", base.summaryEn),
                needsAnalysis = o.optString("needsAnalysis", base.needsAnalysis),
                evidenceBaseline = o.optString("evidenceBaseline", base.evidenceBaseline),
                objectives = o.optString("objectives", base.objectives),
                smartIndicators = o.optString("smartIndicators", base.smartIndicators),
                cooperationGovernance = o.optString("cooperationGovernance", base.cooperationGovernance),
                activitiesAndMethodology = o.optString("activitiesAndMethodology", base.activitiesAndMethodology),
                disseminationPlan = o.optString("disseminationPlan", base.disseminationPlan),
                sustainabilityPlan = o.optString("sustainabilityPlan", base.sustainabilityPlan),
                riskMitigation = o.optString("riskMitigation", base.riskMitigation),
                safeguardingAndDataProtection = o.optString("safeguardingAndDataProtection", base.safeguardingAndDataProtection),
                budgetJustification = o.optString("budgetJustification", base.budgetJustification),
                applicantProfileAndExperience = o.optString("applicantProfileAndExperience", base.applicantProfileAndExperience),
                updatedAt = o.optString("updatedAt", base.updatedAt),
                partners = partners,
                workPackages = wps
            )
        }.getOrNull()
    }

    fun decodeSavedProjects(raw: String?): List<SavedProjectItem> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    add(SavedProjectItem(
                        id = o.optString("id"),
                        title = o.optString("title"),
                        actionCode = ActionCode.fromCode(o.optString("actionCode")),
                        durationMonths = o.optInt("durationMonths", 12),
                        statusLabel = o.optString("statusLabel", "Taslak"),
                        summary = o.optString("summary"),
                        updatedAt = o.optString("updatedAt")
                    ))
                }
            }
        }.getOrDefault(emptyList())
    }
}
