package com.example.domain.i18n

import android.content.Context
import android.content.res.Configuration
import java.text.Collator
import java.util.Locale

data class UiLocaleOption(
    val code: String,
    val nativeLabel: String
)

data class ProgrammeCountryOption(
    val iso2: String,
    val nameEn: String,
    val nameTr: String
)

data class UiStrings(
    val appTagline: String,
    val navStudio: String,
    val navMap: String,
    val navCoDev: String,
    val navPartners: String,
    val navMessages: String,
    val navResources: String,
    val navSettings: String,
    val navHelp: String,
    val navLegal: String,
    val navNotifications: String,
    val workspaceSubtitle: String,
    val startFromIdeaTitle: String,
    val startWithAiBtn: String,
    val manualFormBtn: String,
    val step1ProjectType: String,
    val step2TargetAge: String,
    val participantsTitle: String,
    val customTopicTitle: String,
    val customTopicDesc: String,
    val customTopicActive: String,
    val customTopicAiMode: String,
    val customTopicFieldLabel: String,
    val customTopicPlaceholder: String,
    val generateWithAiBtn: String,
    val generatingFullProjectBtn: String,
    val myFriends: String,
    val myProjectGroups: String,
    val euMapCta: String,
    val calendarTitle: String,
    val liveNewsTitle: String,
    val tabManualForm: String,
    val tabAiBuilder: String,
    val tabCanvas: String,
    val tabAiReview: String,
    val tabTasks: String,
    val tabVersions: String,
    val saveDraftBtn: String,
    val exportShareBtn: String,
    val inviteTeamBtn: String,
    val offlineBannerText: String,
    val signOutLabel: String
)

object Localization {

    val UI_LOCALES: List<UiLocaleOption> = listOf(
        UiLocaleOption("tr", "Türkçe (TR)"),
        UiLocaleOption("en", "English (EN)"),
        UiLocaleOption("de", "Deutsch (DE)"),
        UiLocaleOption("fr", "Français (FR)"),
        UiLocaleOption("it", "Italiano (IT)"),
        UiLocaleOption("es", "Español (ES)"),
        UiLocaleOption("pt", "Português (PT)"),
        UiLocaleOption("nl", "Nederlands (NL)"),
        UiLocaleOption("pl", "Polski (PL)"),
        UiLocaleOption("el", "Ελληνικά (EL)"),
        UiLocaleOption("bg", "Български (BG)"),
        UiLocaleOption("cs", "Čeština (CS)"),
        UiLocaleOption("da", "Dansk (DA)"),
        UiLocaleOption("et", "Eesti (ET)"),
        UiLocaleOption("fi", "Suomi (FI)"),
        UiLocaleOption("ga", "Gaeilge (GA)"),
        UiLocaleOption("hr", "Hrvatski (HR)"),
        UiLocaleOption("hu", "Magyar (HU)"),
        UiLocaleOption("lt", "Lietuvių (LT)"),
        UiLocaleOption("lv", "Latviešu (LV)"),
        UiLocaleOption("mt", "Malti (MT)"),
        UiLocaleOption("ro", "Română (RO)"),
        UiLocaleOption("sk", "Slovenčina (SK)"),
        UiLocaleOption("sl", "Slovenščina (SL)"),
        UiLocaleOption("sv", "Svenska (SV)"),
        UiLocaleOption("is", "Íslenska (IS)"),
        UiLocaleOption("mk", "Македонски (MK)"),
        UiLocaleOption("no", "Norsk (NO)"),
        UiLocaleOption("sr", "Srpski (SR)")
    )

    val PROGRAMME_COUNTRIES: List<ProgrammeCountryOption> = listOf(
        ProgrammeCountryOption("TR", "Türkiye", "Türkiye"),
        ProgrammeCountryOption("DE", "Germany", "Almanya"),
        ProgrammeCountryOption("AT", "Austria", "Avusturya"),
        ProgrammeCountryOption("BE", "Belgium", "Belçika"),
        ProgrammeCountryOption("BG", "Bulgaria", "Bulgaristan"),
        ProgrammeCountryOption("CZ", "Czechia", "Çekya"),
        ProgrammeCountryOption("DK", "Denmark", "Danimarka"),
        ProgrammeCountryOption("EE", "Estonia", "Estonya"),
        ProgrammeCountryOption("FI", "Finland", "Finlandiya"),
        ProgrammeCountryOption("FR", "France", "Fransa"),
        ProgrammeCountryOption("CY", "Cyprus", "Kıbrıs"),
        ProgrammeCountryOption("HR", "Croatia", "Hırvatistan"),
        ProgrammeCountryOption("NL", "Netherlands", "Hollanda"),
        ProgrammeCountryOption("IE", "Ireland", "İrlanda"),
        ProgrammeCountryOption("ES", "Spain", "İspanya"),
        ProgrammeCountryOption("SE", "Sweden", "İsveç"),
        ProgrammeCountryOption("IT", "Italy", "İtalya"),
        ProgrammeCountryOption("IS", "Iceland", "İzlanda"),
        ProgrammeCountryOption("MK", "North Macedonia", "Kuzey Makedonya"),
        ProgrammeCountryOption("LV", "Latvia", "Letonya"),
        ProgrammeCountryOption("LI", "Liechtenstein", "Lihtenştayn"),
        ProgrammeCountryOption("LT", "Lithuania", "Litvanya"),
        ProgrammeCountryOption("LU", "Luxembourg", "Lüksemburg"),
        ProgrammeCountryOption("HU", "Hungary", "Macaristan"),
        ProgrammeCountryOption("MT", "Malta", "Malta"),
        ProgrammeCountryOption("NO", "Norway", "Norveç"),
        ProgrammeCountryOption("PL", "Poland", "Polonya"),
        ProgrammeCountryOption("PT", "Portugal", "Portekiz"),
        ProgrammeCountryOption("RO", "Romania", "Romanya"),
        ProgrammeCountryOption("RS", "Serbia", "Sırbistan"),
        ProgrammeCountryOption("SK", "Slovakia", "Slovakya"),
        ProgrammeCountryOption("SI", "Slovenia", "Slovenya"),
        ProgrammeCountryOption("EL", "Greece", "Yunanistan")
    )

    fun getSortedCountries(localeCode: String): List<ProgrammeCountryOption> {
        val loc = Locale.forLanguageTag(localeCode)
        val collator = Collator.getInstance(loc)
        return PROGRAMME_COUNTRIES.sortedWith { a, b ->
            val na = if (localeCode == "tr") a.nameTr else a.nameEn
            val nb = if (localeCode == "tr") b.nameTr else b.nameEn
            collator.compare(na, nb)
        }
    }

    private val TR_STRINGS = UiStrings(
        appTagline = "Erasmus+ Proje Stüdyosu ve Ortaklık Ağı",
        navStudio = "Stüdyo",
        navMap = "Avrupa Haritası",
        navCoDev = "Ortak Geliştirme",
        navPartners = "Ortaklar",
        navMessages = "Mesajlar",
        navResources = "Kaynaklar",
        navSettings = "Ayarlar",
        navHelp = "Yardım",
        navLegal = "Yasal",
        navNotifications = "Bildirimler",
        workspaceSubtitle = "Proje Türü, Hedef Yaş Grubu ve Kurumsal Ekibini Seçerek Resmî Başvurunu Oluştur",
        startFromIdeaTitle = "Sadece Fikirle Başla",
        startWithAiBtn = "Yapay Zekâ Taslak Üret",
        manualFormBtn = "Manuel Form",
        step1ProjectType = "1. Proje Türü ve Eylem Seçimi",
        step2TargetAge = "2. Hedef Yaş Grubu ve Sektör",
        participantsTitle = "Proje Ekibi & Katılımcılar",
        customTopicTitle = "Konuyu Ben Belirleyeceğim",
        customTopicDesc = "Açık bırakırsanız yazdığınız yerel bağlama göre proje oluşturulur; kapalıysa YZ yüksek puanlı konu önerir.",
        customTopicActive = "Özel Fikrim Aktif",
        customTopicAiMode = "YZ Konu Önersin",
        customTopicFieldLabel = "Kendi Proje Fikriniz / Yerel İhtiyacınız",
        customTopicPlaceholder = "Örn: Okulumuzdaki öğrencilerin sıfır atık bilincini ölçüm sensörleri ve uluslararası akran atölyeleriyle geliştirmek istiyoruz...",
        generateWithAiBtn = "Yapay Zekâ ile 10 Adımlı Proje Oluştur",
        generatingFullProjectBtn = "Proje Taslağı Hazırlanıyor...",
        myFriends = "Bağlı Koordinatörler",
        myProjectGroups = "Proje Gruplarım",
        euMapCta = "Avrupa Ortaklık Haritası",
        calendarTitle = "2026–2027 Çağrı Takvimi",
        liveNewsTitle = "Resmî Duyuru & Rehber Akışı",
        tabManualForm = "10 Adım Form",
        tabAiBuilder = "YZ Akışı",
        tabCanvas = "Proje Kanvası",
        tabAiReview = "Konsey & İnceleme",
        tabTasks = "Görevler",
        tabVersions = "Sürümler",
        saveDraftBtn = "Taslağı Kaydet",
        exportShareBtn = "Dışa Aktar / Paylaş",
        inviteTeamBtn = "Projeye Davet Et",
        offlineBannerText = "Çevrimdışı mod — değişiklikler yerel kasada korunuyor, bağlantı gelince eşitlenecek.",
        signOutLabel = "Çıkış Yap"
    )

    private val EN_STRINGS = UiStrings(
        appTagline = "Erasmus+ Project Studio & Partner Network",
        navStudio = "Studio",
        navMap = "Europe Map",
        navCoDev = "Co-Development",
        navPartners = "Partners",
        navMessages = "Messages",
        navResources = "Resources",
        navSettings = "Settings",
        navHelp = "Help",
        navLegal = "Legal",
        navNotifications = "Notifications",
        workspaceSubtitle = "Select your Action Code, Target Age Group and Team to build your official Erasmus+ draft",
        startFromIdeaTitle = "Start with an Idea",
        startWithAiBtn = "Generate with AI",
        manualFormBtn = "Manual Form",
        step1ProjectType = "1. Action Type Selection",
        step2TargetAge = "2. Target Age Group & Sector",
        participantsTitle = "Project Team & Participants",
        customTopicTitle = "Define My Own Topic",
        customTopicDesc = "Enable to build from your school's local data; disable for AI high-scoring topic suggestions.",
        customTopicActive = "Custom Idea Active",
        customTopicAiMode = "AI Suggests Topic",
        customTopicFieldLabel = "Your Project Idea / Local Needs Context",
        customTopicPlaceholder = "e.g. Establish low-cost zero-waste sensor labs across 4 partner schools...",
        generateWithAiBtn = "Generate 10-Step Project with AI",
        generatingFullProjectBtn = "Generating Project Draft...",
        myFriends = "Connected Coordinators",
        myProjectGroups = "My Project Groups",
        euMapCta = "Europe Partner Map",
        calendarTitle = "2026–2027 Call Calendar",
        liveNewsTitle = "Official Guide & NA Updates",
        tabManualForm = "10-Step Form",
        tabAiBuilder = "AI Workflow",
        tabCanvas = "Project Canvas",
        tabAiReview = "Council & Review",
        tabTasks = "Tasks",
        tabVersions = "Versions",
        saveDraftBtn = "Save Draft",
        exportShareBtn = "Export / Share",
        inviteTeamBtn = "Invite Team",
        offlineBannerText = "Offline mode — edits saved locally and will sync automatically when online.",
        signOutLabel = "Sign Out"
    )

    fun getUiStrings(localeCode: String): UiStrings {
        return when (localeCode.lowercase(Locale.ROOT)) {
            "tr" -> TR_STRINGS
            "de" -> EN_STRINGS.copy(
                navStudio = "Studio", navMap = "Europakarte", navCoDev = "Ko-Entwicklung",
                navPartners = "Partner", navMessages = "Nachrichten", navResources = "Ressourcen",
                navSettings = "Einstellungen", navHelp = "Hilfe", navLegal = "Rechtliches",
                startWithAiBtn = "Mit KI entwerfen", manualFormBtn = "Manuelles Formular",
                generateWithAiBtn = "10-Schritte-Projekt mit KI erstellen",
                saveDraftBtn = "Entwurf speichern", exportShareBtn = "Export / Teilen"
            )
            "fr" -> EN_STRINGS.copy(
                navStudio = "Studio", navMap = "Carte d'Europe", navCoDev = "Co-développement",
                navPartners = "Partenaires", navMessages = "Messages", navResources = "Ressources",
                navSettings = "Paramètres", navHelp = "Aide", navLegal = "Mentions légales",
                startWithAiBtn = "Générer avec l'IA", manualFormBtn = "Formulaire manuel",
                generateWithAiBtn = "Créer un projet en 10 étapes (IA)",
                saveDraftBtn = "Enregistrer", exportShareBtn = "Exporter / Partager"
            )
            "es" -> EN_STRINGS.copy(
                navStudio = "Estudio", navMap = "Mapa de Europa", navCoDev = "Co-desarrollo",
                navPartners = "Socios", navMessages = "Mensajes", navResources = "Recursos",
                navSettings = "Ajustes", navHelp = "Ayuda", navLegal = "Legal",
                startWithAiBtn = "Generar con IA", manualFormBtn = "Formulario manual",
                generateWithAiBtn = "Crear proyecto de 10 pasos con IA",
                saveDraftBtn = "Guardar borrador", exportShareBtn = "Exportar / Compartir"
            )
            "it" -> EN_STRINGS.copy(
                navStudio = "Studio", navMap = "Mappa d'Europa", navCoDev = "Co-sviluppo",
                navPartners = "Partner", navMessages = "Messaggi", navResources = "Risorse",
                navSettings = "Impostazioni", navHelp = "Aiuto", navLegal = "Note legali",
                startWithAiBtn = "Genera con IA", manualFormBtn = "Modulo manuale",
                generateWithAiBtn = "Crea progetto in 10 passi con IA",
                saveDraftBtn = "Salva bozza", exportShareBtn = "Esporta / Condividi"
            )
            else -> EN_STRINGS
        }
    }

    fun applyLocaleToContext(base: Context, localeCode: String): Context {
        val locale = Locale.forLanguageTag(localeCode)
        val config = Configuration(base.resources.configuration)
        config.setLocale(locale)
        return base.createConfigurationContext(config)
    }
}
