package com.example.navigation

object ScreenRoutes {
    const val STUDIO = "studio"
    const val EUROPE_MAP = "europe_map"
    const val CO_DEVELOPMENT = "co_development"
    const val PARTNERS = "partners"
    const val MESSAGES = "messages"
    const val RESOURCES = "resources"
    const val INSTITUTION_SETUP = "institution_setup"
    const val NOTIFICATIONS = "notifications"
    const val SETTINGS = "settings"
    const val HELP = "help"
    const val LEGAL = "legal"

    fun partnersWithId(id: String?): String =
        if (id.isNullOrBlank()) PARTNERS else "$PARTNERS?id=$id"

    fun mapWithPin(pinId: String?): String =
        if (pinId.isNullOrBlank()) EUROPE_MAP else "$EUROPE_MAP?pin=$pinId"

    fun coDevWithMode(mode: String? = null, step: String? = null): String {
        val params = buildList {
            if (!mode.isNullOrBlank()) add("mode=$mode")
            if (!step.isNullOrBlank()) add("step=$step")
        }
        return if (params.isEmpty()) CO_DEVELOPMENT else "$CO_DEVELOPMENT?${params.joinToString("&")}"
    }
}
