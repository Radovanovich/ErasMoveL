"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  FileText,
  FileCheck2,
  FolderOpen,
  HelpCircle,
  Layers,
  Languages,
  Map as MapIcon,
  Plus,
  Settings,
  Share2,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { MiniEuropeMapCard } from "@/components/map/MiniEuropeMapCard";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ActionCode, CallYear } from "@/lib/erasmus/rules";
import { runConsistencyChecks } from "@/lib/erasmus/consistency";
import { getUiStrings } from "@/lib/i18n/translations";

type WorkspacePhase = "intro" | "summary" | "budget" | "partners" | "consolidate";
type ThemeYearKey = "2026" | "2027" | "2028";
type CalendarMonth = "feb" | "may";
type CalendarRegion = "all" | "tr" | "eu";

const PROJECT_TYPES: {
  code: string;
  actionCode: ActionCode;
  title: string;
  subtitle: string;
}[] = [
  {
    code: "KA122-SCH",
    actionCode: "KA122-SCH",
    title: "Okul Eğitimi Hareketliliği",
    subtitle: "Öğrenci grup ve öğretmen işbaşı gözlem",
  },
  {
    code: "KA210-YOU",
    actionCode: "KA210-YOU",
    title: "Küçük Ölçekli Ortaklık",
    subtitle: "Gençlik ve yerel STK işbirlikleri",
  },
  {
    code: "KA220-SCH",
    actionCode: "KA220-SCH",
    title: "İşbirliği Ortaklıkları",
    subtitle: "Çok uluslu yenilikçi eğitim çıktıları",
  },
  {
    code: "KA121-VET",
    actionCode: "KA121-VET",
    title: "Mesleki Eğitim Stajı",
    subtitle: "Meslek lisesi öğrenci ve usta öğreticiler",
  },
];

const AGE_GROUPS = ["10–14 Yaş", "15–18 Yaş", "19–25 Yaş", "Yetişkin / Personel"];

const THEMES_BY_YEAR: Record<
  ThemeYearKey,
  { id: string; title: string; desc: string }[]
> = {
  "2026": [
    {
      id: "2026-green",
      title: "Yeşil Dönüşüm & İklim",
      desc: "Sıfır atık, yeşil seyahat ve sürdürülebilirlik",
    },
    {
      id: "2026-digital",
      title: "Dijital Dönüşüm",
      desc: "Açık kaynak e-öğrenme ve dijital pedagoji",
    },
    {
      id: "2026-inclusion",
      title: "Kapsayıcılık & Eşitlik",
      desc: "Fırsat eşitliği ve erişilebilir hareketlilik",
    },
  ],
  "2027": [
    {
      id: "2027-ai",
      title: "Yapay Zeka Okuryazarlığı",
      desc: "Üretken YZ müfredatı ve veri etiği",
    },
    {
      id: "2027-climate",
      title: "Yeşil Beceriler & Döngüsel Ekonomi",
      desc: "İklim dayanıklılığı ve yeşil istihdam",
    },
  ],
  "2028": [
    {
      id: "2028-netzero",
      title: "Net Sıfır Hareketlilik",
      desc: "Karbon nötr okul ortaklıkları",
    },
  ],
};

const SAMPLE_DRAFTS = [
  { title: "GreenLab Europe: Sıfır Atık Okul Laboratuvarları", code: "KA122-SCH" as ActionCode },
  { title: "EcoBridge Youth: Gençlik İklim Liderliği", code: "KA210-YOU" as ActionCode },
  { title: "DigiCraft STEM: Açık Kaynak Dijital Müfredat", code: "KA220-SCH" as ActionCode },
  { title: "EuroSkills VET: Yeşil Enerji Staj Ağı", code: "KA122-SCH" as ActionCode },
];

export default function ProjectStudioPage() {
  const {
    locale,
    draft,
    updateDraft,
    resetDraftToTemplate,
    saveVersionSnapshot,
    colleagues,
    profile,
  } = useErasMoveL();
  const t = getUiStrings(locale);

  const [searchQuery, setSearchQuery] = useState("");
  const [activePhase, setActivePhase] = useState<WorkspacePhase>("intro");
  const [selectedTypeCode, setSelectedTypeCode] = useState<string>("KA122-SCH");
  const [selectedAge, setSelectedAge] = useState<string>("15–18 Yaş");
  const [themeYear, setThemeYear] = useState<ThemeYearKey>("2026");
  const [themeYearDropdownOpen, setThemeYearDropdownOpen] = useState(false);
  const [themeListOpen, setThemeListOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(THEMES_BY_YEAR["2026"][0]);

  // Phase 3: Detaylı Bütçeleme state (Stitch HTML formülüne birebir uygun)
  const [distanceBand, setDistanceBand] = useState(275);
  const [travelType, setTravelType] = useState<"green" | "standard">("green");
  const [travelPax, setTravelPax] = useState(40);
  const [travelUnit, setTravelUnit] = useState(310);
  const [countryTier, setCountryTier] = useState(67);
  const [indRole, setIndRole] = useState<"student" | "staff">("student");
  const [indDays, setIndDays] = useState(9);
  const [indPax, setIndPax] = useState(40);
  const [langType, setLangType] = useState(150);
  const [langPax, setLangPax] = useState(20);
  const [orgPax, setOrgPax] = useState(40);
  const [prepVisits, setPrepVisits] = useState(4);
  const [inclusionPax, setInclusionPax] = useState(27);

  const travelSubtotal = travelPax * travelUnit;
  const individualSubtotal = indPax * indDays * countryTier;
  const linguisticSubtotal = langPax * langType;
  const orgSubtotal = orgPax * 100 + prepVisits * 575 + inclusionPax * 100;
  const grandTotalEur =
    travelSubtotal + individualSubtotal + linguisticSubtotal + orgSubtotal;

  // Phase 4 & 5 state
  const [teamRoles, setTeamRoles] = useState<Record<string, string>>({
    "Marco Rossi": "Düzenleyen",
    "Sofia García": "Düzenleyen",
  });
  const [showEnglishCopy, setShowEnglishCopy] = useState(false);
  const [exportFormat, setExportFormat] = useState<
    "PDF · Resmi Başvuru Formu" | "DOCX · Ulusal Ajans Taslağı" | "XML · AB Portal Şeması"
  >("PDF · Resmi Başvuru Formu");
  const [actionNote, setActionNote] = useState<string | null>(null);

  // Katılımcı Ekle state
  const [participants, setParticipants] = useState<
    { id: string; name: string; country: string; role: string; color: string }[]
  >([
    { id: "pt-1", name: "Elif Yılmaz", country: "TR", role: "Koordinatör", color: "bg-light-primary" },
    { id: "pt-2", name: "Marco Rossi", country: "IT", role: "Öğretmen", color: "bg-light-secondary" },
    { id: "pt-3", name: "Sofia García", country: "ES", role: "Öğretmen", color: "bg-light-tertiary" },
    { id: "pt-4", name: "Piotr Kowalski", country: "PL", role: "Uzman", color: "bg-light-primary" },
  ]);
  const [participantListOpen, setParticipantListOpen] = useState(false);
  const [newParticipantName, setNewParticipantName] = useState("");
  const [newParticipantCountry, setNewParticipantCountry] = useState("TR");
  const [newParticipantRole, setNewParticipantRole] = useState("Öğretmen");

  // AI Generation state
  const [aiGenerating, setAiGenerating] = useState(false);

  // Right Calendar & Modals
  const [calendarMonth, setCalendarMonth] = useState<CalendarMonth>("feb");
  const [calendarRegion, setCalendarRegion] = useState<CalendarRegion>("all");
  const [mobileDrawer, setMobileDrawer] = useState<"map" | "group" | null>(null);
  const [activeModal, setActiveModal] = useState<
    "friends" | "groups" | "samples" | null
  >(null);

  const consistencyItems = useMemo(() => runConsistencyChecks(draft), [draft]);
  const errorCount = consistencyItems.filter((i) => i.severity === "error").length;
  const warningCount = consistencyItems.filter((i) => i.severity === "warning").length;

  const handleSelectProjectType = (code: string, actionCode: ActionCode) => {
    setSelectedTypeCode(code);
    resetDraftToTemplate(actionCode, Number(themeYear === "2028" ? 2027 : themeYear) as CallYear);
  };

  const handleAddParticipant = () => {
    const trimmed = newParticipantName.trim();
    if (!trimmed) return;
    const colors = ["bg-light-primary", "bg-light-secondary", "bg-light-tertiary"];
    setParticipants((prev) => [
      ...prev,
      {
        id: `pt-${Date.now()}`,
        name: trimmed,
        country: newParticipantCountry,
        role: newParticipantRole,
        color: colors[prev.length % colors.length],
      },
    ]);
    setNewParticipantName("");
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleGenerateWithAi = async () => {
    setAiGenerating(true);
    setActionNote(null);
    try {
      const res = await fetch("/api/ai/generate-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionCode: draft.actionCode,
          callYear: draft.callYear,
          priorityTheme: selectedTheme.title,
          targetAgeGroup: selectedAge,
          ideaPrompt: draft.title,
          institutionName: profile.institutionName,
          countryIso2: profile.countryIso2,
          requireClarification: false,
        }),
      });
      const data = await res.json();
      if (res.ok && data.title) {
        updateDraft({
          title: data.title,
          summary: data.summary ?? draft.summary,
          objectives: data.objectives ?? draft.objectives,
        });
        saveVersionSnapshot("Yapay zeka ile proje taslağı oluşturuldu");
        setActivePhase("summary");
      } else {
        setActivePhase("summary");
      }
    } catch {
      setActivePhase("summary");
    } finally {
      setAiGenerating(false);
    }
  };

  const handleExportDraft = () => {
    const content = `ErasMoveL — ${draft.title}\nEylem: ${selectedTypeCode} · ${themeYear}\nToplam Hibe: ${grandTotalEur.toLocaleString("tr-TR")} EUR\n\nÖzet:\n${draft.summary}\n\nAmaçlar:\n${draft.objectives}\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ErasMoveL_${selectedTypeCode}_${themeYear}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    saveVersionSnapshot(`Dışa aktarıldı (${exportFormat})`);
    setActionNote(`${exportFormat} indirildi.`);
  };

  const newsItems = [
    {
      tag: "REHBER",
      tagColor: "text-light-primary",
      time: "10 dk önce",
      text: "2026 Program Rehberi yeşil seyahat hibe katsayıları güncellendi.",
    },
    {
      tag: "ÇAĞRI",
      tagColor: "text-light-secondary",
      time: "1 saat önce",
      text: "KA122-SCH ve KA210-YOU için ortak arama penceresi açıldı.",
    },
    {
      tag: "AB AĞI",
      tagColor: "text-light-tertiary",
      time: "3 saat önce",
      text: "İtalya ve İspanya okullarıyla 42 yeni eşleştirme ilanı eklendi.",
    },
  ].filter(
    (n) =>
      !searchQuery.trim() ||
      n.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.tag.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const deadlines = [
    {
      region: "tr" as const,
      border: "border-l-light-secondary",
      tagColor: "text-light-secondary",
      tag: "SON BAŞVURU · TR",
      time: "14:00 TRT",
      date: "18 Şubat 2027",
      detail: "KA122-SCH & KA210 1. Tur",
    },
    {
      region: "eu" as const,
      border: "border-l-light-primary",
      tagColor: "text-light-primary",
      tag: "ORTAK ONAYI · AB",
      time: "12:00 CET",
      date: "24 Şubat 2027",
      detail: "IT INDIRE & ES SEPIE yetki sonu",
    },
    {
      region: "eu" as const,
      border: "border-l-light-tertiary",
      tagColor: "text-light-tertiary",
      tag: "DEĞERLENDİRME · TR/AB",
      time: "2027",
      date: "10–21 Mayıs 2027",
      detail: "Bağımsız uzman puanlama süreci",
    },
    {
      region: "tr" as const,
      border: "border-l-light-primary",
      tagColor: "text-light-primary",
      tag: "SONUÇ İLANI & 2028+",
      time: "2027–2028",
      date: "14 Haziran 2027 · 04 Ekim 2027",
      detail: "Hibe duyurusu & 2028 R1 ön çağrı",
    },
  ].filter((d) => calendarRegion === "all" || d.region === calendarRegion);

  return (
    <AppShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      {/* 3 Sütunlu Çalışma Alanı — Stitch HTML Grid Yapısı */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[260px_1fr_256px] xl:grid-cols-[284px_1fr_276px]">
        {/* SOL SÜTUN: Harita, Çalışma Alanı Menüsü, Dinamik Haber Akışı + Altta Ek İhtiyaç Özellikleri (Kural Sürümü Kaldırıldı) */}
        <aside className="hidden lg:flex flex-col justify-between bg-light-surface-container-low border-r border-light-primary-container/70 p-gutter-md gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <MiniEuropeMapCard />

            <nav
              aria-label={t.workspaceMenu}
              className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant"
            >
              <span className="px-gutter-sm pb-gutter-xs font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.workspaceMenu}
              </span>
              <button
                type="button"
                onClick={() => setActivePhase("intro")}
                className={`w-full text-left flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm transition-colors duration-state-change ${
                  activePhase === "intro"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0 text-light-primary" aria-hidden="true" />
                <span className="font-label text-label-md">{t.createWithAi}</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePhase("summary")}
                className={`w-full text-left flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm transition-colors duration-state-change ${
                  activePhase !== "intro"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <Edit3 className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md">{t.createManually}</span>
              </button>

              <Link
                href="/gelistirme"
                className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <Layers className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md">{t.devArea}</span>
              </Link>

              <Link
                href="/gelistirme#projelerim"
                className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <span className="flex items-center gap-gutter-sm">
                  <FolderOpen className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md">{t.myProjects}</span>
                </span>
                <span className="font-mono text-mono-sm text-light-primary tabular-nums">2</span>
              </Link>

              <button
                type="button"
                onClick={() => setActivePhase("consolidate")}
                className="w-full text-left flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <span className="flex items-center gap-gutter-sm">
                  <FileText className="w-4 h-4 text-light-tertiary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md">{t.myDrafts}</span>
                </span>
                <span className="font-mono text-mono-sm text-light-secondary tabular-nums">4</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("samples")}
                className="w-full text-left flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <span className="flex items-center gap-gutter-sm">
                  <FileText className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md">{t.sampleDrafts}</span>
                </span>
                <span className="font-mono text-mono-sm text-light-primary tabular-nums">4</span>
              </button>

              <a
                href="#takvim"
                className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <Calendar className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md">{t.mobilityCalendar}</span>
              </a>

              <Link
                href="/gelistirme?mode=manual"
                className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <FileCheck2 className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md">{t.officialFormEditor}</span>
              </Link>
            </nav>

            {/* Dinamik Haber Akışı */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <div className="flex items-center justify-between px-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  {t.dynamicNews}
                </span>
                <span className="font-mono text-mono-sm text-light-secondary">{t.liveBadge}</span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                {newsItems.map((item, idx) => (
                  <article
                    key={idx}
                    className="p-gutter-sm rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span className={`font-mono text-mono-sm ${item.tagColor}`}>{item.tag}</span>
                      <span className="text-body-sm text-light-on-surface-variant">{item.time}</span>
                    </div>
                    <p className="text-body-sm text-light-on-surface font-medium">{item.text}</p>
                  </article>
                ))}
              </div>
            </div>

            {/* Sol Bölüm Altı: Ek İhtiyaç Özellikleri (Orta bölüme eklenmeden burada listelenir) */}
            <div className="flex flex-col gap-1 pt-gutter-sm border-t border-light-outline-variant">
              <span className="px-gutter-sm pb-1 font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.extraToolsTitle}
              </span>
              <Link
                href="/ortaklar"
                className="flex items-center justify-between px-gutter-sm py-1.5 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-sm"
              >
                <span className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-light-primary" />
                  <span>{t.navPartners}</span>
                </span>
                <span className="font-mono text-mono-sm text-light-primary">{draft.partners.length}</span>
              </Link>
              <Link
                href="/kaynaklar"
                className="flex items-center justify-between px-gutter-sm py-1.5 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-sm"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-light-tertiary" />
                  <span>{t.navLibrary}</span>
                </span>
              </Link>
              <Link
                href="/kurulum"
                className="flex items-center justify-between px-gutter-sm py-1.5 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-sm"
              >
                <span className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-light-secondary" />
                  <span>{t.institutionProfile}</span>
                </span>
              </Link>
            </div>
          </div>
        </aside>

        {/* ORTA BÖLÜM: Yalnızca Stitch HTML'deki Modüler Kart + Katılımcı Ekle + Yapay Zeka ile Oluştur */}
        <main className="min-w-0 relative flex flex-col items-center justify-start py-gutter-md sm:py-gutter-xl px-gutter-sm sm:px-gutter-lg lg:px-gutter-xl">
          <section
            id="proje-olustur"
            className="relative z-10 w-full max-w-[780px] min-w-0 flex flex-col gap-gutter-md"
          >
            {/* Mobil / Tablet Hızlı Erişim Çubuğu */}
            <div className="lg:hidden flex flex-col gap-gutter-xs">
              <div className="grid grid-cols-2 gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => setMobileDrawer(mobileDrawer === "map" ? null : "map")}
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                >
                  <MapIcon className="w-4 h-4 text-light-primary" />
                  <span>{t.euPartnerMap}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileDrawer(mobileDrawer === "group" ? null : "group")}
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                >
                  <Users className="w-4 h-4 text-light-primary" />
                  <span>{t.myFriends}</span>
                </button>
              </div>
              {mobileDrawer === "map" && <MiniEuropeMapCard />}
              {mobileDrawer === "group" && (
                <div className="p-gutter-sm rounded-sm bg-light-surface-container-lowest border border-light-primary-container flex flex-col gap-2">
                  {colleagues.slice(0, 3).map((c) => (
                    <div
                      key={c.id}
                      className="px-2 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between text-body-sm"
                    >
                      <span>
                        {c.name} ({c.countryIso2})
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">
                        {c.availability === "online" ? "Çevrimiçi" : "Hazır"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modüler Çalışma Alanı Kartı (Stitch HTML ile birebir) */}
            <article className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-xl flex flex-col gap-gutter-lg">
              {/* PHASE 1: Giriş */}
              {activePhase === "intro" && (
                <div className="flex flex-col gap-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                    <BrandLogo size="sm" showTagline={true} />
                  </div>

                  {/* Proje Başlığı */}
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface">
                      {t.projectTitleLabel}
                    </span>
                    <input
                      id="modular-project-title"
                      type="text"
                      value={draft.title}
                      onChange={(e) => updateDraft({ title: e.target.value })}
                      className="w-full px-gutter-md py-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </label>

                  {/* 1. Erasmus+ Proje Şekli */}
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-title text-title-md text-light-on-surface">
                      {t.step1ProjectType}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                      {PROJECT_TYPES.map((pt) => {
                        const selected = selectedTypeCode === pt.code;
                        return (
                          <button
                            key={pt.code}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleSelectProjectType(pt.code, pt.actionCode)}
                            className={`text-left p-gutter-md rounded-sm border flex flex-col gap-gutter-xs transition-colors duration-state-change ${
                              selected
                                ? "border-light-primary bg-light-surface-variant/40"
                                : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low"
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span
                                className={`font-mono text-mono-sm ${
                                  selected ? "text-light-primary" : "text-light-on-surface-variant"
                                }`}
                              >
                                {pt.code}
                              </span>
                              {selected && (
                                <CheckCircle2 className="w-4 h-4 text-light-primary" aria-hidden="true" />
                              )}
                            </div>
                            <span className="font-label text-label-lg text-light-on-surface">
                              {pt.title}
                            </span>
                            <span className="text-body-sm text-light-on-surface-variant">
                              {pt.subtitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Hedef Yaş Aralığı */}
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-title text-title-md text-light-on-surface">
                      {t.step2TargetAge}
                    </span>
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      {AGE_GROUPS.map((age) => {
                        const selected = selectedAge === age;
                        return (
                          <button
                            key={age}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setSelectedAge(age);
                              updateDraft({ targetAgeGroup: age });
                            }}
                            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm border transition-colors duration-state-change ${
                              selected
                                ? "border-light-primary bg-light-primary text-light-on-primary"
                                : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low"
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                            <span className="font-label text-label-md">{age}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Yıllara Göre Erasmus+ Temaları */}
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <span className="font-title text-title-md text-light-on-surface">
                        {t.step3ThemesByYear}
                      </span>

                      <div className="relative">
                        <button
                          type="button"
                          aria-expanded={themeYearDropdownOpen}
                          onClick={() => setThemeYearDropdownOpen((v) => !v)}
                          className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-primary text-light-primary hover:bg-light-surface-variant/40 font-mono text-mono-sm transition-colors duration-state-change"
                        >
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{themeYear === "2028" ? "2028+" : themeYear}</span>
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        {themeYearDropdownOpen && (
                          <div className="absolute right-0 mt-1 w-44 bg-light-surface-container-lowest border border-light-primary-container rounded-sm shadow-md z-30 py-1 flex flex-col">
                            {(["2026", "2027", "2028"] as ThemeYearKey[]).map((yr) => (
                              <button
                                key={yr}
                                type="button"
                                onClick={() => {
                                  setThemeYear(yr);
                                  setSelectedTheme(THEMES_BY_YEAR[yr][0]);
                                  updateDraft({
                                    callYear: (yr === "2026" ? 2026 : 2027) as CallYear,
                                    priorityTheme: THEMES_BY_YEAR[yr][0].title,
                                  });
                                  setThemeYearDropdownOpen(false);
                                  setThemeListOpen(true);
                                }}
                                className={`w-full text-left px-gutter-md py-gutter-xs font-mono text-mono-sm transition-colors flex items-center justify-between ${
                                  themeYear === yr
                                    ? "bg-light-primary text-light-on-primary"
                                    : "text-light-on-surface hover:bg-light-surface-container"
                                }`}
                              >
                                <span>{yr === "2028" ? "2028+ Temaları" : `${yr} Temaları`}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-gutter-sm rounded-sm border border-light-primary bg-light-surface-variant/30 flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-label text-label-md text-light-primary">
                          {selectedTheme.title}
                        </span>
                        <span className="text-body-sm text-light-on-surface-variant">
                          {selectedTheme.desc}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setThemeListOpen((v) => !v)}
                        className="shrink-0 inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm border border-light-primary/40 bg-light-surface-container-lowest text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors duration-state-change"
                      >
                        <span>{t.changeTheme}</span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {themeListOpen && (
                      <div className="flex flex-col gap-gutter-xs pl-gutter-sm border-l-2 border-light-primary">
                        {THEMES_BY_YEAR[themeYear].map((th) => {
                          const isSelected = selectedTheme.id === th.id;
                          return (
                            <button
                              key={th.id}
                              type="button"
                              onClick={() => {
                                setSelectedTheme(th);
                                updateDraft({ priorityTheme: th.title });
                                setThemeListOpen(false);
                              }}
                              className={`text-left p-gutter-sm rounded-sm border flex flex-col gap-0.5 ${
                                isSelected
                                  ? "border-light-primary bg-light-surface-variant/40"
                                  : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low"
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span
                                  className={`font-label text-label-md ${
                                    isSelected ? "text-light-primary" : "text-light-on-surface"
                                  }`}
                                >
                                  {th.title}
                                </span>
                                {isSelected && <CheckCircle2 className="w-4 h-4 text-light-primary" />}
                              </div>
                              <span className="text-body-sm text-light-on-surface-variant">
                                {th.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PHASE 2: Proje Özeti */}
              {activePhase === "summary" && (
                <div className="flex flex-col gap-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-xs pb-gutter-sm border-b border-light-outline-variant">
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      Amaçlar, Kapsam &amp; İş Paketleri
                    </h2>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm">
                      CANLI ORTAK DÜZENLEME
                    </span>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface">
                      Kısa Proje Özeti
                    </span>
                    <textarea
                      rows={3}
                      value={draft.summary}
                      onChange={(e) => updateDraft({ summary: e.target.value })}
                      className="w-full px-gutter-md py-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-y"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface">
                      Amaçlar &amp; Avrupa Katma Değeri
                    </span>
                    <textarea
                      rows={3}
                      value={draft.objectives}
                      onChange={(e) => updateDraft({ objectives: e.target.value })}
                      className="w-full px-gutter-md py-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-y"
                    />
                  </label>

                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface">
                      İş Paketleri (WP1–WP3)
                    </span>
                    <div className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-sm">
                      {draft.workPackages.slice(0, 3).map((wp, idx) => (
                        <div
                          key={wp.id}
                          className="grid grid-cols-1 sm:grid-cols-[64px_1fr_100px] gap-gutter-xs items-center px-gutter-sm py-gutter-xs"
                        >
                          <span className="font-mono text-mono-sm text-light-primary">
                            {wp.code || `WP${idx + 1}`}
                          </span>
                          <input
                            type="text"
                            value={wp.title}
                            onChange={(e) =>
                              updateDraft({
                                workPackages: draft.workPackages.map((w) =>
                                  w.id === wp.id ? { ...w, title: e.target.value } : w
                                ),
                              })
                            }
                            className="w-full px-2 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary outline-none"
                          />
                          <span className="font-mono text-mono-sm text-light-on-surface-variant sm:text-right">
                            Ay {wp.startMonth}–{wp.endMonth} · {wp.leadCountryIso2}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setActivePhase("intro")}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-md"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.prev}: Giriş</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhase("budget")}
                      className="inline-flex items-center gap-1.5 px-gutter-lg py-gutter-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
                    >
                      <span>{t.next}: Detaylı Bütçeleme</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PHASE 3: Detaylı Bütçeleme */}
              {activePhase === "budget" && (
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      Ulusal Ajans Hibe Hesaplayıcı
                    </h2>
                    <div className="flex flex-col items-end">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Toplam Hibe
                      </span>
                      <span className="font-mono text-title-md text-light-primary font-bold tabular-nums">
                        {grandTotalEur.toLocaleString("tr-TR")} EUR
                      </span>
                    </div>
                  </div>

                  {/* 01 Seyahat */}
                  <div className="p-gutter-sm rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-light-on-surface">
                        01 · Seyahat Maliyeti Hesaplama
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary font-bold tabular-nums">
                        {travelSubtotal.toLocaleString("tr-TR")} EUR
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-xs">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Mesafe Bandı
                        </span>
                        <select
                          value={distanceBand}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setDistanceBand(val);
                            setTravelUnit(travelType === "green" ? Math.round(val * 1.13) : val);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                        >
                          <option value={23}>10–99 km</option>
                          <option value={180}>100–499 km</option>
                          <option value={275}>500–1999 km</option>
                          <option value={360}>2000–2999 km</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Seyahat Türü
                        </span>
                        <select
                          value={travelType}
                          onChange={(e) => {
                            const nextType = e.target.value as "green" | "standard";
                            setTravelType(nextType);
                            setTravelUnit(
                              nextType === "green" ? Math.round(distanceBand * 1.13) : distanceBand
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                        >
                          <option value="green">Yeşil Seyahat</option>
                          <option value="standard">Standart</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Katılımcı
                        </span>
                        <input
                          type="number"
                          min={1}
                          value={travelPax}
                          onChange={(e) => setTravelPax(Math.max(1, Number(e.target.value)))}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Birim (EUR)
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={travelUnit}
                          onChange={(e) => setTravelUnit(Math.max(0, Number(e.target.value)))}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                        />
                      </label>
                    </div>
                  </div>

                  {/* 02 Bireysel Destek */}
                  <div className="p-gutter-sm rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-light-on-surface">
                        02 · Bireysel Destek Bütçelemesi
                      </span>
                      <span className="font-mono text-mono-sm text-light-secondary font-bold tabular-nums">
                        {individualSubtotal.toLocaleString("tr-TR")} EUR
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-xs">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Ülke Grubu
                        </span>
                        <select
                          value={countryTier}
                          onChange={(e) => setCountryTier(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                        >
                          <option value={74}>Grup 1 (DK, FI, SE)</option>
                          <option value={67}>Grup 2 (IT, ES, FR, DE)</option>
                          <option value={60}>Grup 3 (PL, TR, RO)</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Rol
                        </span>
                        <select
                          value={indRole}
                          onChange={(e) => setIndRole(e.target.value as "student" | "staff")}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                        >
                          <option value="student">Öğrenci</option>
                          <option value="staff">Personel</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Gün
                        </span>
                        <input
                          type="number"
                          min={2}
                          value={indDays}
                          onChange={(e) => setIndDays(Math.max(1, Number(e.target.value)))}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Kişi
                        </span>
                        <input
                          type="number"
                          min={1}
                          value={indPax}
                          onChange={(e) => setIndPax(Math.max(1, Number(e.target.value)))}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                        />
                      </label>
                    </div>
                  </div>

                  {/* 03 Dil & 04 Kurumsal Yönetim */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    <div className="p-gutter-sm rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-light-on-surface">
                          03 · Dil Desteği
                        </span>
                        <span className="font-mono text-mono-sm text-light-tertiary font-bold tabular-nums">
                          {linguisticSubtotal.toLocaleString("tr-TR")} EUR
                        </span>
                      </div>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Tür
                        </span>
                        <select
                          value={langType}
                          onChange={(e) => setLangType(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                        >
                          <option value={150}>Özel Dil Desteği (150 EUR)</option>
                          <option value={0}>OLS Çevrimiçi (Ücretsiz)</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Destek Alan Kişi
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={langPax}
                          onChange={(e) => setLangPax(Math.max(0, Number(e.target.value)))}
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                        />
                      </label>
                    </div>

                    <div className="p-gutter-sm rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-light-on-surface">
                          04 · Kurumsal Yönetim
                        </span>
                        <span className="font-mono text-mono-sm text-light-primary font-bold tabular-nums">
                          {orgSubtotal.toLocaleString("tr-TR")} EUR
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-gutter-xs">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Katılımcı (100€)
                          </span>
                          <input
                            type="number"
                            min={1}
                            value={orgPax}
                            onChange={(e) => setOrgPax(Math.max(0, Number(e.target.value)))}
                            className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Hazırlık (575€)
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={prepVisits}
                            onChange={(e) => setPrepVisits(Math.max(0, Number(e.target.value)))}
                            className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 col-span-2">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Kapsayıcılık (100€)
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={inclusionPax}
                            onChange={(e) => setInclusionPax(Math.max(0, Number(e.target.value)))}
                            className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setActivePhase("summary")}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-md"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.prev}: Proje Özeti</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhase("partners")}
                      className="inline-flex items-center gap-1.5 px-gutter-lg py-gutter-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
                    >
                      <span>{t.next}: Ortaklıklar</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PHASE 4: Ortaklıklar */}
              {activePhase === "partners" && (
                <div className="flex flex-col gap-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-xs pb-gutter-sm border-b border-light-outline-variant">
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      Ortak Kurumlar &amp; Rol Yönetimi
                    </h2>
                    <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-tertiary/10 text-light-tertiary">
                      {draft.partners.length} Kurum · OID Doğrulu
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                    {draft.partners.map((p) => (
                      <Link
                        key={p.id}
                        href="/ortaklar"
                        className="p-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-label text-label-md text-light-on-surface truncate">
                            {p.orgName}
                          </span>
                          <span className="font-mono text-mono-sm text-light-primary shrink-0">
                            {p.countryIso2}
                          </span>
                        </div>
                        <span className="text-body-sm text-light-on-surface-variant">
                          {p.city} · OID: {p.oid}
                        </span>
                      </Link>
                    ))}
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-light-on-surface">
                        Ekip Yetki &amp; Rol Yönetimi
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">Eşitlendi</span>
                    </div>
                    <div className="flex flex-col divide-y divide-light-outline-variant bg-light-surface-container-lowest border border-light-outline-variant rounded-sm">
                      <div className="flex items-center justify-between px-gutter-sm py-gutter-xs">
                        <span className="text-body-sm text-light-on-surface">
                          {profile.coordinatorName} ({profile.countryIso2})
                        </span>
                        <span className="font-mono text-mono-sm text-light-primary">
                          {t.coordinator}
                        </span>
                      </div>
                      {Object.entries(teamRoles).map(([member, role]) => (
                        <div
                          key={member}
                          className="flex items-center justify-between px-gutter-sm py-gutter-xs gap-2"
                        >
                          <span className="text-body-sm text-light-on-surface">{member}</span>
                          <select
                            value={role}
                            onChange={(e) =>
                              setTeamRoles((prev) => ({ ...prev, [member]: e.target.value }))
                            }
                            className="px-2 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                          >
                            <option>Düzenleyen</option>
                            <option>Yorumcu</option>
                            <option>İzleyici</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setActivePhase("budget")}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-md"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.prev}: Bütçeleme</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhase("consolidate")}
                      className="inline-flex items-center gap-1.5 px-gutter-lg py-gutter-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
                    >
                      <span>{t.next}: Birleştir &amp; Onayla</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PHASE 5: Birleştir & Onayla */}
              {activePhase === "consolidate" && (
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      Birleştirilmiş Resmi Proje Belgesi
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowEnglishCopy((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container border border-light-secondary/40 hover:bg-light-secondary hover:text-light-on-secondary font-label text-label-sm transition-colors"
                    >
                      <Languages className="w-4 h-4" />
                      <span>Otomatik İngilizce Kopya (EN)</span>
                    </button>
                  </div>

                  <div className="p-gutter-md rounded-sm bg-light-surface-container-low border border-light-primary-container flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-xs border-b border-light-outline-variant">
                      <span className="font-title text-title-md text-light-on-surface">
                        {draft.title}
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">
                        {selectedTypeCode} · {themeYear} · {grandTotalEur.toLocaleString("tr-TR")} EUR
                      </span>
                    </div>
                    <p className="text-body-sm text-light-on-surface-variant">{draft.summary}</p>
                  </div>

                  {showEnglishCopy && (
                    <div className="p-gutter-md rounded-sm bg-light-surface-container-lowest border-2 border-light-secondary flex flex-col gap-gutter-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-xs border-b border-light-outline-variant">
                        <span className="font-title text-title-md text-light-on-surface">
                          {draft.title}
                        </span>
                        <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                          EN COPY · {selectedTypeCode} · {grandTotalEur.toLocaleString("en-US")} EUR
                        </span>
                      </div>
                      <p className="text-body-sm text-light-on-surface-variant">
                        European partner schools collaboration project aligned with {themeYear} Erasmus+ programme priorities.
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs">
                    {(
                      [
                        "PDF · Resmi Başvuru Formu",
                        "DOCX · Ulusal Ajans Taslağı",
                        "XML · AB Portal Şeması",
                      ] as const
                    ).map((fmt) => {
                      const active = exportFormat === fmt;
                      return (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setExportFormat(fmt)}
                          className={`p-gutter-sm rounded-sm border text-left flex items-center justify-between ${
                            active
                              ? "border-light-primary bg-light-surface-variant/40"
                              : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low"
                          }`}
                        >
                          <span className="font-mono text-mono-sm text-light-on-surface">{fmt}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-light-primary shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {actionNote && (
                    <div className="p-2.5 rounded-sm bg-light-surface-container text-light-primary text-body-sm font-label">
                      {actionNote}
                    </div>
                  )}

                  <div className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setActivePhase("partners")}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-md"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.prev}: Ortaklıklar</span>
                    </button>
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={handleExportDraft}
                        className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm border border-light-primary text-light-primary bg-light-surface-container-lowest hover:bg-light-primary hover:text-light-on-primary font-label text-label-md"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>Taslağı Dışa Aktar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          saveVersionSnapshot("Başvuru taslağı kesinleştirildi");
                          setActionNote("Başvuru taslağı kaydedildi.");
                        }}
                        className="inline-flex items-center gap-1.5 px-gutter-lg py-gutter-xs rounded-sm border border-light-primary bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Başvuruyu Kesinleştir</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </article>

            {/* Katılımcı Ekle Bölümü (Stitch HTML ile birebir) */}
            <section
              id="participants-addition-section"
              aria-label={t.addParticipant}
              className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <UserPlus className="w-5 h-5 text-light-primary" aria-hidden="true" />
                  <h2 className="font-title text-title-md text-light-on-surface">
                    {t.addParticipant}
                  </h2>
                  <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary tabular-nums">
                    {participants.length}
                  </span>
                </div>

                <button
                  type="button"
                  aria-expanded={participantListOpen}
                  onClick={() => setParticipantListOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary text-light-on-surface font-label text-label-sm transition-colors duration-state-change"
                >
                  <span>{t.participantList}</span>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Katılımcı Rozetleri */}
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {participants.map((pt) => {
                  const ptInit = pt.name
                    .split(/\s+/)
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <span
                      key={pt.id}
                      className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container border border-light-outline-variant text-label-sm text-light-on-surface"
                    >
                      <span
                        className={`w-5 h-5 rounded-full ${pt.color} text-white flex items-center justify-center font-label text-[10px]`}
                      >
                        {ptInit}
                      </span>
                      {pt.name} ({pt.country})
                    </span>
                  );
                })}
              </div>

              {/* Katılımcı Ekleme Satırı */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_92px_132px_auto] gap-gutter-xs items-center pt-gutter-xs border-t border-light-outline-variant">
                <input
                  type="text"
                  value={newParticipantName}
                  onChange={(e) => setNewParticipantName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddParticipant();
                    }
                  }}
                  placeholder={t.participantPlaceholder}
                  className="w-full px-gutter-sm py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
                <select
                  value={newParticipantCountry}
                  onChange={(e) => setNewParticipantCountry(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                >
                  {["TR", "IT", "ES", "DE", "FR", "PL", "FI", "NL", "PT", "EL", "SE", "AT", "BE", "CZ", "HU", "RO", "BG", "HR", "DK", "IE"].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
                <select
                  value={newParticipantRole}
                  onChange={(e) => setNewParticipantRole(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                >
                  <option value="Öğretmen">Öğretmen</option>
                  <option value="Öğrenci">Öğrenci</option>
                  <option value="Koordinatör">Koordinatör</option>
                  <option value="Uzman">Uzman</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddParticipant}
                  className="inline-flex items-center justify-center gap-1 px-gutter-md py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container hover:text-light-on-primary-container font-label text-label-sm whitespace-nowrap transition-colors duration-state-change"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{t.add}</span>
                </button>
              </div>

              {/* Katılımcı Yönetim Listesi */}
              {participantListOpen && (
                <div className="flex flex-col border border-light-outline-variant rounded-sm bg-light-surface-container-low/50 divide-y divide-light-outline-variant">
                  {participants.map((pt) => (
                    <div
                      key={pt.id}
                      className="flex items-center justify-between px-gutter-sm py-gutter-xs"
                    >
                      <span className="text-body-sm text-light-on-surface">
                        {pt.name} ({pt.country}) · {pt.role}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(pt.id)}
                        className="text-label-sm text-light-error hover:underline"
                      >
                        {t.remove}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Alt Birincil CTA: Yapay Zeka ile Oluştur */}
            <div className="pt-gutter-sm flex justify-center">
              <button
                type="button"
                disabled={aiGenerating}
                onClick={handleGenerateWithAi}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container hover:text-light-on-primary-container font-headline text-headline-md font-bold tracking-tight transition-colors duration-state-change disabled:opacity-60"
              >
                <Sparkles className="w-6 h-6" aria-hidden="true" />
                <span>{aiGenerating ? "..." : t.generateWithAiBtn}</span>
              </button>
            </div>
          </section>
        </main>

        {/* SAĞ SÜTUN: Arkadaşlarım, Proje Gruplarım, Başvuru Takvimi + Altta Ek İhtiyaç Özellikleri */}
        <aside className="hidden lg:flex flex-col bg-light-surface-container-low border-l border-light-outline-variant p-gutter-md gap-gutter-lg">
          {/* Arkadaşlarım */}
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.myFriends}
              </span>
              <span className="font-mono text-mono-sm text-light-primary">
                {colleagues.length} Kişi
              </span>
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
              <ul className="flex flex-col gap-gutter-xs">
                {colleagues.slice(0, 3).map((col, idx) => {
                  const initials = col.name
                    .split(/\s+/)
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  const bg =
                    idx === 0
                      ? "bg-light-secondary text-light-on-secondary"
                      : idx === 1
                      ? "bg-light-tertiary text-light-on-tertiary"
                      : "bg-light-primary text-light-on-primary";
                  return (
                    <li
                      key={col.id}
                      className="flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/70"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-full ${bg} flex items-center justify-center font-label text-label-sm shrink-0`}
                        >
                          {initials}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {col.name} ({col.countryIso2})
                          </span>
                          <span className="text-body-sm text-light-on-surface-variant truncate">
                            {col.institution}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-mono-sm text-light-primary shrink-0">
                        {col.availability === "online" ? "Çevrimiçi" : "Hazır"}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                onClick={() => setActiveModal("friends")}
                className="w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-1.5 rounded-sm bg-light-primary/10 text-light-primary border border-light-primary/40 hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
              >
                <Users className="w-4 h-4" />
                <span>{t.allFriends}</span>
              </button>
            </div>
          </section>

          {/* Proje Gruplarım */}
          <section className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.myProjectGroups}
              </span>
              <span className="font-mono text-mono-sm text-light-secondary">7 Grup</span>
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
              <ul className="flex flex-col gap-gutter-xs">
                <li className="p-2 rounded-sm bg-light-surface-container-low/60 border border-light-primary/40 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-label text-label-sm text-light-on-surface truncate">
                      GreenLab Europe
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary shrink-0">KA122</span>
                  </div>
                  <span className="text-body-sm text-light-on-surface-variant">
                    4 Ortak · Aktif Taslak
                  </span>
                </li>
                <li className="p-2 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/70 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-label text-label-sm text-light-on-surface truncate">
                      EcoBridge Youth
                    </span>
                    <span className="font-mono text-mono-sm text-light-secondary shrink-0">KA210</span>
                  </div>
                  <span className="text-body-sm text-light-on-surface-variant">
                    3 Ortak · İncelemede
                  </span>
                </li>
                <li className="p-2 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/70 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-label text-label-sm text-light-on-surface truncate">
                      DigiCraft STEM
                    </span>
                    <span className="font-mono text-mono-sm text-light-tertiary shrink-0">KA220</span>
                  </div>
                  <span className="text-body-sm text-light-on-surface-variant">
                    5 Ortak · Hazırlık
                  </span>
                </li>
              </ul>

              <button
                type="button"
                onClick={() => setActiveModal("groups")}
                className="w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-1.5 rounded-sm bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
              >
                <Layers className="w-4 h-4" />
                <span>{t.moreProjectGroups}</span>
              </button>
            </div>
          </section>

          {/* Başvuru Takvimi · 2027+ */}
          <section
            id="takvim"
            className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant"
          >
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.applicationCalendar}
              </span>
              <Calendar className="w-4 h-4 text-light-primary" aria-hidden="true" />
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between pb-gutter-xs border-b border-light-outline-variant">
                <span className="font-label text-label-md text-light-on-surface">
                  {calendarMonth === "feb" ? "Şubat 2027" : "Mayıs 2027"}
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth("feb")}
                    className={`px-1.5 py-0.5 rounded-sm font-mono text-mono-sm ${
                      calendarMonth === "feb"
                        ? "bg-light-primary text-light-on-primary"
                        : "text-light-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    Şub
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth("may")}
                    className={`px-1.5 py-0.5 rounded-sm font-mono text-mono-sm ${
                      calendarMonth === "may"
                        ? "bg-light-primary text-light-on-primary"
                        : "text-light-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    May
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 text-center text-label-sm font-label text-light-on-surface-variant pt-0.5">
                <span>Pt</span>
                <span>Sa</span>
                <span>Ça</span>
                <span>Pe</span>
                <span>Cu</span>
                <span>Ct</span>
                <span>Pz</span>
              </div>

              {calendarMonth === "feb" ? (
                <div className="grid grid-cols-7 gap-y-1 text-center font-mono text-mono-sm tabular-nums">
                  {Array.from({ length: 28 }, (_, i) => {
                    const day = i + 1;
                    const highlight =
                      day === 18
                        ? "rounded-sm bg-light-secondary text-light-on-secondary font-bold"
                        : day === 24
                        ? "rounded-sm bg-light-primary text-light-on-primary font-bold"
                        : "text-light-on-surface";
                    return (
                      <span key={day} className={`py-1 ${highlight}`}>
                        {day}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-y-1 text-center font-mono text-mono-sm tabular-nums">
                  {[26, 27, 28, 29, 30].map((d) => (
                    <span key={`p-${d}`} className="py-1 text-light-on-surface-variant/35">
                      {d}
                    </span>
                  ))}
                  {Array.from({ length: 30 }, (_, i) => {
                    const day = i + 1;
                    const highlight =
                      day === 10 || day === 21
                        ? "rounded-sm bg-light-tertiary text-light-on-tertiary font-bold"
                        : day > 10 && day < 21 && day !== 15 && day !== 16
                        ? "bg-light-tertiary/15 text-light-tertiary font-medium"
                        : day === 28
                        ? "rounded-sm bg-light-primary text-light-on-primary font-bold"
                        : "text-light-on-surface";
                    return (
                      <span key={day} className={`py-1 ${highlight}`}>
                        {day}
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant text-label-sm font-label text-light-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-light-secondary" />
                  TR
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-light-primary" />
                  AB
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-light-tertiary" />
                  Değerlendirme
                </span>
              </div>
            </div>

            {/* Bölge Filtresi */}
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-sm bg-light-surface-container border border-light-outline-variant">
              {(
                [
                  { id: "all", label: t.allFilter },
                  { id: "tr", label: "TR" },
                  { id: "eu", label: "AB" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCalendarRegion(tab.id)}
                  className={`px-1.5 py-1 rounded-sm font-label text-label-sm transition-colors ${
                    calendarRegion === tab.id
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              {deadlines.map((d, idx) => (
                <article
                  key={idx}
                  className={`bg-light-surface-container-lowest border-l-4 ${d.border} border border-light-outline-variant rounded-sm p-gutter-sm flex flex-col gap-0.5`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-mono text-mono-sm ${d.tagColor}`}>{d.tag}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {d.time}
                    </span>
                  </div>
                  <span className="font-label text-label-md text-light-on-surface">{d.date}</span>
                  <span className="text-body-sm text-light-on-surface-variant">{d.detail}</span>
                </article>
              ))}
            </div>
          </section>

          {/* Sağ Bölüm Altı: Ek İhtiyaç Özellikleri (Tutarlılık Özeti, Ayarlar, Yardım) */}
          <section className="flex flex-col gap-1.5 pt-gutter-sm border-t border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
              {t.consistencyCheck}
            </span>
            <button
              type="button"
              onClick={() => setActivePhase("consolidate")}
              className="w-full p-2.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary flex items-center justify-between text-left text-body-sm"
            >
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                {errorCount > 0 ? (
                  <AlertCircle className="w-4 h-4 text-light-error" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-green-700" />
                )}
                <span>{errorCount > 0 ? `${errorCount} Hata` : "Kurallar Uygun"}</span>
              </span>
              <span className="font-mono text-mono-sm text-light-secondary">
                {warningCount} Uyarı
              </span>
            </button>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <Link
                href="/ayarlar"
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-sm text-light-on-surface"
              >
                <Settings className="w-3.5 h-3.5 text-light-tertiary" />
                <span>Ayarlar</span>
              </Link>
              <Link
                href="/yardim"
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-sm text-light-on-surface"
              >
                <HelpCircle className="w-3.5 h-3.5 text-light-primary" />
                <span>{t.help}</span>
              </Link>
            </div>
          </section>
        </aside>
      </div>

      {/* Ara Paneller (Tüm Arkadaşlarım / Proje Gruplarım / Örnek Taslaklar) */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md shadow-2xl flex flex-col gap-gutter-sm max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
              <h3 className="font-title text-title-md text-light-on-surface">
                {activeModal === "friends"
                  ? t.allFriends
                  : activeModal === "groups"
                  ? t.myProjectGroups
                  : t.sampleDrafts}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-sm text-light-on-surface-variant hover:text-light-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === "friends" && (
              <div className="flex flex-col gap-1.5">
                {colleagues.map((c) => (
                  <div
                    key={c.id}
                    className="p-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between"
                  >
                    <div className="flex flex-col">
                      <span className="font-label text-label-sm text-light-on-surface">
                        {c.name} ({c.countryIso2})
                      </span>
                      <span className="text-body-sm text-light-on-surface-variant">
                        {c.institution}
                      </span>
                    </div>
                    <Link
                      href="/mesajlar"
                      onClick={() => setActiveModal(null)}
                      className="font-label text-label-sm text-light-primary hover:underline"
                    >
                      Mesaj
                    </Link>
                  </div>
                ))}
              </div>
            )}

            {activeModal === "groups" && (
              <div className="flex flex-col gap-1.5">
                {SAMPLE_DRAFTS.map((g, i) => (
                  <Link
                    key={i}
                    href="/gelistirme"
                    onClick={() => setActiveModal(null)}
                    className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary flex items-center justify-between"
                  >
                    <span className="font-label text-label-sm text-light-on-surface">{g.title}</span>
                    <span className="font-mono text-mono-sm text-light-primary">{g.code}</span>
                  </Link>
                ))}
              </div>
            )}

            {activeModal === "samples" && (
              <div className="flex flex-col gap-1.5">
                {SAMPLE_DRAFTS.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      handleSelectProjectType(s.code, s.code);
                      updateDraft({ title: s.title });
                      setActivePhase("intro");
                      setActiveModal(null);
                    }}
                    className="text-left p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary flex items-center justify-between"
                  >
                    <span className="font-label text-label-sm text-light-on-surface">{s.title}</span>
                    <span className="font-mono text-mono-sm text-light-secondary">{s.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
