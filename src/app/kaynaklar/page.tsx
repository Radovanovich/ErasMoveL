"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Scale,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  ActionCode,
  CALL_SOURCES,
  CallYear,
  getActionRuleSpec,
} from "@/lib/erasmus/rules";
import { NATIONAL_AGENCIES_DIRECTORY } from "@/lib/erasmus/national-agencies";

const OFFICIAL_PLATFORMS = [
  {
    title: "Erasmus+ Programme Guide (Avrupa Komisyonu Resmî Rehberi)",
    org: "European Commission",
    url: "https://erasmus-plus.ec.europa.eu/erasmus-programme-guide",
    desc: "Tüm eylem türlerinin yasal uygunluk ölçütleri, bütçe kuralları ve değerlendirme başlıklarının birincil kaynağı.",
  },
  {
    title: "Türkiye Ulusal Ajansı — Çağrılar, Uygulama El Kitapları ve Rehberler",
    org: "T.C. Dışişleri Bakanlığı AB Başkanlığı (ua.gov.tr)",
    url: "https://www.ua.gov.tr/",
    desc: "Türkiye merkezli başvurular için yıllık teklif çağrıları, ülke bazlı bireysel destek tabloları ve örnek başvuru rehberleri.",
  },
  {
    title: "Erasmus+ and European Solidarity Corps Başvuru & OID Portalı",
    org: "European Commission Funding & Tenders / Webforms",
    url: "https://webgate.ec.europa.eu/erasmus-esc",
    desc: "Kurum OID (Organisation ID) kaydı ve çevrimiçi resmî başvuru formlarının doldurulduğu tek yetkili sistem.",
  },
  {
    title: "European Commission Distance Calculator (Mesafe Hesaplayıcı)",
    org: "European Commission",
    url: "https://erasmus-plus.ec.europa.eu/resources-and-tools/distance-calculator",
    desc: "KA1 hareketliliklerinde tek yön doğrusal seyahat mesafe bandını belirlemek için zorunlu resmî hesaplayıcı.",
  },
  {
    title: "European School Education Platform (ESEP & eTwinning)",
    org: "European Union",
    url: "https://school-education.ec.europa.eu/",
    desc: "Okul eğitimi ortak arama duyuruları, sanal öğrenci değişimi ve açık eğitim materyali paylaşım platformu.",
  },
  {
    title: "Erasmus+ Project Results Platform",
    org: "European Commission",
    url: "https://erasmus-plus.ec.europa.eu/projects",
    desc: "Önceki yıllarda hibe almış projelerin özetlerini ve iyi uygulama çıktılarını inceleyerek tekrardan kaçınma veritabanı.",
  },
  {
    title: "SALTO-YOUTH & Otlas Ortak Arama Veritabanı",
    org: "SALTO Resource Centres",
    url: "https://www.salto-youth.net/tools/otlas/",
    desc: "Gençlik (KA210-YOU) ve eğitim projeleri için resmî Avrupa ortak arama ve proje fikri paylaşım ağı.",
  },
  {
    title: "EPALE — Avrupa Yetişkin Öğrenimi Elektronik Platformu",
    org: "European Commission",
    url: "https://epale.ec.europa.eu/",
    desc: "Yetişkin eğitimi kurumları ve mesleki öğrenme paydaşları için resmî AB ortak arama ve kaynak ağı.",
  },
];

export default function ResourcesLibraryPage() {
  const [callYear, setCallYear] = useState<CallYear>(2026);
  const [selectedAction, setSelectedAction] = useState<ActionCode>("KA122-SCH");
  const [agencySearch, setAgencySearch] = useState("");
  const [agencyCategory, setAgencyCategory] = useState<"all" | "eu_member_state" | "third_country_associated">("all");

  const filteredAgencies = NATIONAL_AGENCIES_DIRECTORY.filter((a) => {
    if (agencyCategory !== "all" && a.category !== agencyCategory) return false;
    const q = agencySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.countryNameTr.toLowerCase().includes(q) ||
      a.countryIso2.toLowerCase().includes(q) ||
      a.agencyName.toLowerCase().includes(q) ||
      a.agencyCode.toLowerCase().includes(q)
    );
  });

  const source = CALL_SOURCES[callYear];
  const spec = getActionRuleSpec(selectedAction, callYear);

  return (
    <AppShell pageBadge="SÜRÜMLÜ ÇAĞRI KÜTÜPHANESİ">
      <main className="w-full max-w-[1220px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Başlık & Çağrı Yılı Seçici (Tablo + Doküman referans düzeni) */}
        <header className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-light-primary uppercase">
              Sürümlü Bilgi Mimarisi
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Erasmus+ Çağrı Kuralları ve Resmî Doküman Kütüphanesi
            </h1>
            <p className="text-body-sm text-light-on-surface-variant">
              Her kural seti eylem türü, çağrı yılı, kaynak bağlantısı ve doğrulama tarihiyle saklanır; eski veya doğrulanmamış çağrı bilgileri güncel kesin kural gibi sunulmaz.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCallYear(2026)}
              aria-pressed={callYear === 2026}
              className={`px-3.5 py-2 rounded-sm font-mono text-mono-sm border ${
                callYear === 2026
                  ? "bg-light-primary text-light-on-primary border-light-primary font-bold"
                  : "bg-light-surface-container-low border-light-outline-variant"
              }`}
            >
              2026 Çağrısı (Doğrulandı)
            </button>
            <button
              type="button"
              onClick={() => setCallYear(2027)}
              aria-pressed={callYear === 2027}
              className={`px-3.5 py-2 rounded-sm font-mono text-mono-sm border ${
                callYear === 2027
                  ? "bg-light-secondary text-light-on-secondary border-light-secondary font-bold"
                  : "bg-light-surface-container-low border-light-outline-variant"
              }`}
            >
              2027 Ön Hazırlık
            </button>
          </div>
        </header>

        {/* Seçili Çağrı Yılının Kaynak ve Doğrulama Künyesi */}
        <section className="p-gutter-md rounded-sm border bg-light-surface-container-lowest border-light-outline-variant flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {source.verificationState === "verified" ? (
                <CheckCircle2 className="w-5 h-5 text-green-700" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              )}
              <span className="font-title text-title-md">
                {source.versionLabel}
              </span>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              Doğrulama Tarihi: {source.verifiedAt}
            </span>
          </div>
          {source.missingOrPendingNote && (
            <p className="text-body-sm text-light-on-surface-variant">
              <strong>Doğrulama Notu:</strong> {source.missingOrPendingNote}
            </p>
          )}
        </section>

        {/* Eylem Türleri Karşılaştırma ve Teknik Doğrulama Matrisi */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-light-primary" />
              <h2 className="font-headline text-title-lg text-light-on-surface">
                Eylem Türüne Göre Teknik Kural Özeti ({callYear})
              </h2>
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  "KA122-ADU",
                  "KA122-SCH",
                  "KA121-VET",
                  "KA210-ADU",
                  "KA210-SCH",
                  "KA220-SCH",
                  "KA210-YOU",
                ] as ActionCode[]
              ).map((ac) => (
                <button
                  key={ac}
                  type="button"
                  onClick={() => setSelectedAction(ac)}
                  className={`px-3 py-1 rounded-sm font-mono text-mono-sm ${
                    selectedAction === ac
                      ? "bg-light-primary text-light-on-primary font-bold"
                      : "bg-light-surface-container-low text-light-on-surface"
                  }`}
                >
                  {ac}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-body-sm">
            <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-primary uppercase">
                Ortaklık Kuralı
              </span>
              <p>{spec.partnershipRule.ruleSummaryTr}</p>
            </div>
            <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-secondary uppercase">
                Süre &amp; Bütçe Modeli
              </span>
              <p>
                <strong>
                  {spec.durationMonths.min}–{spec.durationMonths.max} Ay
                </strong>{" "}
                ·{" "}
                {spec.budgetModel === "unit_cost"
                  ? "Birim Maliyet (Mesafe bandı + günlük destek)"
                  : `Sabit Götürü Hibe (${spec.lumpSumTiersEur
                      ?.map((x) => x.toLocaleString("tr-TR") + " EUR")
                      .join(" / ")})`}
              </p>
            </div>
            <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-tertiary uppercase">
                Değerlendirme Eşiği
              </span>
              <p>
                100 üzerinden en az <strong>{spec.totalPassThreshold} puan</strong> ve her ölçüt başlığında asgari yarı puan barajı.
              </p>
            </div>
          </div>

          {/* Uygun Faaliyet Türleri Listesi */}
          <div className="border-t border-light-outline-variant pt-3 flex flex-col gap-2">
            <span className="font-label text-label-md">
              {selectedAction} Kapsamındaki Temel Faaliyet ve Kural Notları
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {spec.activitiesTr.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-0.5 text-body-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-light-on-surface">
                      {act.labelTr}
                    </strong>
                    <span className="font-mono text-[11px] text-light-primary shrink-0">
                      {act.durationDaysRange}
                    </span>
                  </div>
                  <span className="text-light-on-surface-variant">
                    {act.ruleNoteTr}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Doğrudan Resmî Kaynak Bağlantıları */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-light-primary" />
            <h2 className="font-headline text-title-lg text-light-on-surface">
              Resmî Başvuru ve Doğrulama Portalları
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {OFFICIAL_PLATFORMS.map((plat) => (
              <a
                key={plat.url}
                href={plat.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-gutter-md rounded-sm bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-title text-title-md text-light-on-surface">
                      {plat.title}
                    </span>
                    <ExternalLink className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />
                  </div>
                  <span className="font-mono text-mono-sm text-light-secondary">
                    {plat.org}
                  </span>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {plat.desc}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* 33 Program Ülkesi Resmî Ulusal Ajans Dizini (27 AB + 6 İlişkili Üçüncü Ülke) */}
        <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
            <div>
              <h2 className="font-headline text-title-lg text-light-on-surface">
                33 Program Ülkesi Resmî Ulusal Ajans Dizini (TR + 27 AB + 5 İlişkili Ülke)
              </h2>
              <p className="text-body-sm text-light-on-surface-variant">
                Başvuru takvimi, ülke bazlı bireysel destek tabloları ve yerel çağrı duyuruları için her ülkenin kendi resmî Ulusal Ajans sayfasına doğrudan erişin.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                type="search"
                value={agencySearch}
                onChange={(e) => setAgencySearch(e.target.value)}
                placeholder="Ülke veya ajans ara (TR, DE, SEPIE)..."
                className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm w-56"
              />
              <select
                aria-label="Ülke kategorisi"
                value={agencyCategory}
                onChange={(e) =>
                  setAgencyCategory(
                    e.target.value as "all" | "eu_member_state" | "third_country_associated"
                  )
                }
                className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
              >
                <option value="all">Tümü (33 Ülke)</option>
                <option value="eu_member_state">AB Üyesi Ülkeler (27)</option>
                <option value="third_country_associated">İlişkili Üçüncü Ülkeler (6)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredAgencies.map((ag) => (
              <div
                key={ag.countryIso2}
                className={`p-3 rounded-sm border flex flex-col justify-between gap-2 ${
                  ag.category === "third_country_associated"
                    ? "bg-[#E3F6F8]/60 border-[#4FB3BF]"
                    : "bg-light-surface-container-low/60 border-light-outline-variant"
                }`}
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-light-on-surface">
                      {ag.countryNameTr} ({ag.countryIso2})
                    </span>
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-primary">
                      {ag.agencyCode}
                    </span>
                  </div>
                  <span className="text-body-sm font-medium text-light-on-surface">
                    {ag.agencyName}
                  </span>
                  <span className="text-[11px] text-light-on-surface-variant">
                    {ag.sectorsNoteTr}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-light-outline-variant/60">
                  <a
                    href={ag.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline"
                  >
                    <span>Resmî Sayfa</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  {ag.secondaryUrl && (
                    <a
                      href={ag.secondaryUrl.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-label text-[11px] text-light-secondary hover:underline"
                    >
                      <span>{ag.secondaryUrl.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </AppShell>
  );
}
