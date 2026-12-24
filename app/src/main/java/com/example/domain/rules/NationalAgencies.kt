package com.example.domain.rules

import com.example.domain.model.ErasmusCountryCategory
import com.example.domain.model.NationalAgencyRecord
import com.example.domain.model.OfficialPlatformLink

object NationalAgencies {
    val DIRECTORY: List<NationalAgencyRecord> = listOf(
        NationalAgencyRecord("TR", "Türkiye", "Türkiye", "TR01", "Türkiye Ulusal Ajansı (AB Eğitim ve Gençlik Programları Merkezi Başkanlığı)", "https://www.ua.gov.tr/", "Çağrılar & Rehberler", "https://www.ua.gov.tr/programlar/erasmus/", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("DE", "Almanya", "Germany", "DE03 / DE02 / DE04", "PAD (Okul) · BIBB NA (VET/ADU) · JUGEND für Europa (Gençlik)", "https://www.kmk-pad.org/", "Ulusal Portal", "https://www.erasmusplus.de/", ErasmusCountryCategory.EU_MEMBER_STATE, "PAD: SCH · BIBB: VET & ADU · JfE: YOU"),
        NationalAgencyRecord("IT", "İtalya", "Italy", "IT02 / IT01 / IT03", "INDIRE (Okul/ADU/Yükseköğretim) · INAPP (VET) · AIG (Gençlik)", "https://www.erasmusplus.it/", "INAPP VET", "https://www.inapp.gov.it/", ErasmusCountryCategory.EU_MEMBER_STATE, "INDIRE: SCH & ADU · INAPP: VET · AIG: YOU"),
        NationalAgencyRecord("ES", "İspanya", "Spain", "ES01 / ES02", "SEPIE (Eğitim ve Öğretim) · INJUVE (Gençlik)", "https://sepie.es/", "INJUVE Gençlik", "https://www.injuve.es/erasmusplus", ErasmusCountryCategory.EU_MEMBER_STATE, "SEPIE: SCH, VET, ADU, HED · INJUVE: YOU"),
        NationalAgencyRecord("FR", "Fransa", "France", "FR01 / FR02", "Agence Erasmus+ France / Education & Formation · Agence Jeunesse & Sport", "https://agence.erasmusplus.fr/", "Gençlik Ajansı", "https://www.erasmusplus-jeunesse.fr/", ErasmusCountryCategory.EU_MEMBER_STATE, "FR01: SCH, VET, ADU, HED · FR02: YOU"),
        NationalAgencyRecord("PL", "Polonya", "Poland", "PL01", "FRSE — Foundation for the Development of the Education System", "https://erasmusplus.org.pl/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("NL", "Hollanda", "Netherlands", "NL01 / NL02", "Nationaal Agentschap Erasmus+ Onderwijs & Training · Nederlands Jeugdinstituut", "https://www.erasmusplus.nl/", "NL02 Gençlik", "https://www.erasmusplusjeugd.nl/", ErasmusCountryCategory.EU_MEMBER_STATE, "NL01: SCH, VET, ADU · NL02: YOU"),
        NationalAgencyRecord("BE", "Belçika", "Belgium", "BE01 / BE02 / BE03", "AEF-Europe (FR) · Epos vzw (FL) · Jugendbüro (DE)", "https://www.aef-europe.be/", "Epos (FL)", "https://www.epos-vlaanderen.be/", ErasmusCountryCategory.EU_MEMBER_STATE, "Dil topluluğuna göre 3 ayrı ulusal ajans"),
        NationalAgencyRecord("AT", "Avusturya", "Austria", "AT01 / AT02", "OeAD-GmbH (Eğitim) · Nationalagentur Jugend", "https://erasmusplus.at/", "Gençlik", "https://www.jugendinaktion.at/", ErasmusCountryCategory.EU_MEMBER_STATE, "AT01: SCH, VET, ADU · AT02: YOU"),
        NationalAgencyRecord("PT", "Portekiz", "Portugal", "PT01 / PT02", "Agência Nacional Erasmus+ Educação e Formação · Juventude em Ação", "https://www.erasmusmais.pt/", "PT02 Gençlik", "https://juventude.gov.pt/", ErasmusCountryCategory.EU_MEMBER_STATE, "PT01: SCH, VET, ADU · PT02: YOU"),
        NationalAgencyRecord("EL", "Yunanistan", "Greece", "EL01 / EL02", "IKY (State Scholarships Foundation) · INEDIVIM (Youth)", "https://www.iky.gr/erasmus-plus/", "EL02 Gençlik", "https://www.inedivim.gr/", ErasmusCountryCategory.EU_MEMBER_STATE, "IKY: SCH, VET, ADU · INEDIVIM: YOU"),
        NationalAgencyRecord("FI", "Finlandiya", "Finland", "FI01", "OPH — Finnish National Agency for Education (Opetushallitus)", "https://www.oph.fi/en/programmes/erasmusplus", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("SE", "İsveç", "Sweden", "SE01 / SE02", "UHR — Swedish Council for Higher Education · MUCF (Gençlik)", "https://www.utbyten.se/", "MUCF Gençlik", "https://www.mucf.se/", ErasmusCountryCategory.EU_MEMBER_STATE, "SE01: SCH, VET, ADU · SE02: YOU"),
        NationalAgencyRecord("DK", "Danimarka", "Denmark", "DK01", "Danish Agency for Higher Education and Science (UFS)", "https://ufm.dk/en/education/programmes-supporting-cooperation-and-mobility/erasmus", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("IE", "İrlanda", "Ireland", "IE01 / IE02", "Léargas (SCH, VET, ADU, YOU) · HEA (Yükseköğretim)", "https://www.leargas.ie/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "Léargas: SCH, VET, ADU, YOU"),
        NationalAgencyRecord("CZ", "Çekya", "Czechia", "CZ01", "DZS — Czech National Agency for International Education and Research", "https://www.dzs.cz/en/program/erasmus", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("HU", "Macaristan", "Hungary", "HU01", "Tempus Public Foundation (Tempus Közalapítvány)", "https://tka.hu/international_programmes/2933/erasmus", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("RO", "Romanya", "Romania", "RO01", "ANPCDEFP — Romanian National Agency", "https://www.erasmusplus.ro/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("BG", "Bulgaristan", "Bulgaria", "BG01", "HRDC — Human Resource Development Centre", "https://hrdc.bg/en/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("HR", "Hırvatistan", "Croatia", "HR01", "AMPEU — Agency for Mobility and EU Programmes", "https://www.ampeu.hr/en/erasmus", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("SK", "Slovakya", "Slovakia", "SK01 / SK02", "SAAIC (Eğitim) · NIVAM (Gençlik)", "https://www.erasmusplus.sk/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SAAIC: SCH, VET, ADU · NIVAM: YOU"),
        NationalAgencyRecord("SI", "Slovenya", "Slovenia", "SI01 / SI02", "CMEPIUS (Eğitim) · MOVIT (Gençlik)", "https://www.cmepius.si/en/", "MOVIT Gençlik", "https://www.movit.si/", ErasmusCountryCategory.EU_MEMBER_STATE, "CMEPIUS: SCH, VET, ADU · MOVIT: YOU"),
        NationalAgencyRecord("EE", "Estonya", "Estonia", "EE01", "HARNO — Education and Youth Board", "https://eeagentuur.ee/en/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("LV", "Letonya", "Latvia", "LV01 / LV02", "VIAA (Eğitim) · JSPA (Gençlik)", "https://www.viaa.gov.lv/en/erasmus", "JSPA Gençlik", "https://jaunatne.gov.lv/", ErasmusCountryCategory.EU_MEMBER_STATE, "VIAA: SCH, VET, ADU · JSPA: YOU"),
        NationalAgencyRecord("LT", "Litvanya", "Lithuania", "LT01 / LT02", "Education Exchanges Support Foundation (ŠMPF) · JRA (Gençlik)", "https://www.erasmus-plius.lt/en/", "JRA Gençlik", "https://jra.lt/", ErasmusCountryCategory.EU_MEMBER_STATE, "ŠMPF: SCH, VET, ADU · JRA: YOU"),
        NationalAgencyRecord("LU", "Lüksemburg", "Luxembourg", "LU01", "Anefore asbl — Agence nationale Erasmus+", "https://anefore.lu/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("MT", "Malta", "Malta", "MT01", "EUPA — European Union Programmes Agency", "https://eupa.org.mt/", null, null, ErasmusCountryCategory.EU_MEMBER_STATE, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("CY", "Güney Kıbrıs Rum Yönetimi", "Cyprus", "CY01 / CY02", "IDEP (Lifelong Learning Foundation) · ONEK (Gençlik)", "https://www.erasmusplus.cy/", "ONEK Gençlik", "https://onek.org.cy/", ErasmusCountryCategory.EU_MEMBER_STATE, "IDEP: SCH, VET, ADU · ONEK: YOU"),
        NationalAgencyRecord("NO", "Norveç", "Norway", "NO01 / NO02", "HK-dir (Eğitim) · Bufdir (Gençlik)", "https://hkdir.no/en/erasmus", "Bufdir Gençlik", "https://www.erasmusplusungdom.no/", ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "HK-dir: SCH, VET, ADU · Bufdir: YOU"),
        NationalAgencyRecord("IS", "İzlanda", "Iceland", "IS01", "Rannís — The Icelandic Centre for Research", "https://www.erasmusplus.is/en/", null, null, ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("LI", "Lihtenştayn", "Liechtenstein", "LI01", "AIBA — Agentur für Internationale Bildungsangelegenheiten", "https://www.aiba.llv.li/", null, null, ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("MK", "Kuzey Makedonya", "North Macedonia", "MK01", "National Agency for European Educational Programmes and Mobility", "https://na.org.mk/", null, null, ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "SCH, VET, ADU, HED, YOU"),
        NationalAgencyRecord("RS", "Sırbistan", "Serbia", "RS01", "Foundation Tempus Serbia", "https://erasmusplus.rs/?lang=en", null, null, ErasmusCountryCategory.THIRD_COUNTRY_ASSOCIATED, "SCH, VET, ADU, HED, YOU")
    )

    val OFFICIAL_PLATFORMS: List<OfficialPlatformLink> = listOf(
        OfficialPlatformLink("Erasmus+ Programme Guide (Avrupa Komisyonu Resmî Rehberi)", "European Commission", "https://erasmus-plus.ec.europa.eu/erasmus-programme-guide", "Tüm eylem türlerinin yasal uygunluk ölçütleri, bütçe kuralları ve değerlendirme başlıklarının birincil kaynağı."),
        OfficialPlatformLink("Türkiye Ulusal Ajansı — Çağrılar, El Kitapları ve Rehberler", "T.C. Dışişleri Bakanlığı AB Başkanlığı (ua.gov.tr)", "https://www.ua.gov.tr/", "Türkiye merkezli başvurular için yıllık teklif çağrıları, ülke bazlı bireysel destek tabloları ve örnek başvuru rehberleri."),
        OfficialPlatformLink("Erasmus+ and European Solidarity Corps Başvuru & OID Portalı", "European Commission Funding & Tenders / Webforms", "https://webgate.ec.europa.eu/erasmus-esc", "Kurum OID (Organisation ID) kaydı ve çevrimiçi resmî başvuru formlarının doldurulduğu tek yetkili sistem."),
        OfficialPlatformLink("European Commission Distance Calculator (Mesafe Hesaplayıcı)", "European Commission", "https://erasmus-plus.ec.europa.eu/resources-and-tools/distance-calculator", "KA1 hareketliliklerinde tek yön doğrusal seyahat mesafe bandını belirlemek için zorunlu resmî hesaplayıcı."),
        OfficialPlatformLink("European School Education Platform (ESEP & eTwinning)", "European Union", "https://school-education.ec.europa.eu/", "Okul eğitimi ortak arama duyuruları, sanal öğrenci değişimi ve açık eğitim materyali paylaşım platformu."),
        OfficialPlatformLink("Erasmus+ Project Results Platform", "European Commission", "https://erasmus-plus.ec.europa.eu/projects", "Önceki yıllarda hibe almış projelerin özetlerini ve iyi uygulama çıktılarını inceleyerek tekrardan kaçınma veritabanı."),
        OfficialPlatformLink("SALTO-YOUTH & Otlas Ortak Arama Veritabanı", "SALTO Resource Centres", "https://www.salto-youth.net/tools/otlas/", "Gençlik (KA210-YOU) ve eğitim projeleri için resmî Avrupa ortak arama ve proje fikri paylaşım ağı."),
        OfficialPlatformLink("EPALE — Avrupa Yetişkin Öğrenimi Elektronik Platformu", "European Commission", "https://epale.ec.europa.eu/", "Yetişkin eğitimi kurumları ve mesleki öğrenme paydaşları için resmî AB ortak arama ve kaynak ağı.")
    )

    fun getByCountry(iso2: String): NationalAgencyRecord? =
        DIRECTORY.firstOrNull { it.countryIso2.equals(iso2, ignoreCase = true) }
}
