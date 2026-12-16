"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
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
  Info,
  Layers,
  Languages,
  Map as MapIcon,
  Plus,
  RefreshCw,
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
import { StepExampleDrawer } from "@/components/erasmus/StepExampleDrawer";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ActionCode, CallYear, getActionRuleSpec } from "@/lib/erasmus/rules";
import { ExampleTargetKey, FormSectionKey } from "@/lib/erasmus/form-workflow";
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

const SAMPLE_DRAFTS: {
  title: string;
  code: ActionCode;
  meta: string;
}[] = [
  {
    title: "GreenLab Europe: Sıfır Atık Okul Laboratuvarları",
    code: "KA122-SCH",
    meta: "15–18 Yaş · Yeşil Dönüşüm · 48.500 EUR",
  },
  {
    title: "AI4Schools: Etik Yapay Zeka ve Dijital Pedagoji",
    code: "KA220-SCH",
    meta: "Öğretmen & 15–18 Yaş · Dijital Dönüşüm · 120.000 EUR",
  },
  {
    title: "EcoBridge Youth: Akran İklim Elçileri Ağı",
    code: "KA210-YOU",
    meta: "15–18 Yaş · Kapsayıcılık & İklim · 30.000 EUR",
  },
  {
    title: "CleanTech VET: Yeşil Enerji Mesleki Staj Köprüsü",
    code: "KA121-VET",
    meta: "15–18 Yaş · Yeşil Beceriler · 54.200 EUR",
  },
];

const WELCOME_FRIENDS = [
  {
    id: "wf-marco",
    name: "Marco Rossi",
    countryIso2: "IT",
    institution: "Liceo Galileo Galilei",
    city: "Bologna",
    initials: "MR",
    badgeClass: "bg-light-secondary text-light-on-secondary",
    modalBadgeClass: "bg-light-secondary text-light-on-secondary",
    statusLabel: "Çevrimiçi",
    online: true,
  },
  {
    id: "wf-sofia",
    name: "Sofia García",
    countryIso2: "ES",
    institution: "IES Joan Miró",
    city: "Barcelona",
    initials: "SG",
    badgeClass: "bg-light-tertiary text-light-on-tertiary",
    modalBadgeClass: "bg-light-tertiary text-light-on-tertiary",
    statusLabel: "Çevrimiçi",
    online: true,
  },
  {
    id: "wf-piotr",
    name: "Piotr Kowalski",
    countryIso2: "PL",
    institution: "Zespół Szkół Ekologicznych",
    city: "Kraków",
    initials: "PK",
    badgeClass: "bg-light-primary text-light-on-primary",
    modalBadgeClass: "bg-light-primary text-light-on-primary",
    statusLabel: "Hazır",
    online: false,
  },
  {
    id: "wf-lukas",
    name: "Lukas Weber",
    countryIso2: "DE",
    institution: "Gymnasium am Stadtpark",
    city: "Köln",
    initials: "LW",
    badgeClass: "bg-light-primary/20 text-light-primary",
    modalBadgeClass: "bg-light-primary/20 text-light-primary",
    statusLabel: "Çevrimiçi",
    online: true,
  },
  {
    id: "wf-claire",
    name: "Claire Dubois",
    countryIso2: "FR",
    institution: "Lycée Saint-Exupéry",
    city: "Lyon",
    initials: "CD",
    badgeClass: "bg-light-secondary/20 text-light-secondary",
    modalBadgeClass: "bg-light-secondary/20 text-light-secondary",
    statusLabel: "Hazır",
    online: false,
  },
  {
    id: "wf-mikko",
    name: "Mikko Virtanen",
    countryIso2: "FI",
    institution: "Kallio Lukio",
    city: "Helsinki",
    initials: "MV",
    badgeClass: "bg-light-tertiary/20 text-light-tertiary",
    modalBadgeClass: "bg-light-tertiary/20 text-light-tertiary",
    statusLabel: "Çevrimdışı",
    online: false,
  },
  {
    id: "wf-ayse",
    name: "Ayşe Kaya",
    countryIso2: "TR",
    institution: "İzmir Fen Lisesi",
    city: "İzmir",
    initials: "AK",
    badgeClass: "bg-light-primary/20 text-light-primary",
    modalBadgeClass: "bg-light-primary/20 text-light-primary",
    statusLabel: "Çevrimiçi",
    online: true,
  },
  {
    id: "wf-jana",
    name: "Jana Nováková",
    countryIso2: "CZ",
    institution: "Gymnázium Na Zatlance",
    city: "Prag",
    initials: "JN",
    badgeClass: "bg-light-secondary/20 text-light-secondary",
    modalBadgeClass: "bg-light-secondary/20 text-light-secondary",
    statusLabel: "Hazır",
    online: false,
  },
];

const WELCOME_PROJECT_GROUPS = [
  {
    title: "GreenLab Europe",
    shortCode: "KA122",
    fullCode: "KA122-SCH",
    summaryLine: "4 Ortak · Aktif Taslak",
    detailLine: "4 Ortak (TR, IT, ES, PL) · Aktif Taslak · 48.500 EUR",
    codeColor: "text-light-primary",
    highlight: true,
  },
  {
    title: "EcoBridge Youth",
    shortCode: "KA210",
    fullCode: "KA210-YOU",
    summaryLine: "3 Ortak · İncelemede",
    detailLine: "3 Ortak (TR, FI, DE) · İncelemede · 60.000 EUR",
    codeColor: "text-light-secondary",
    highlight: false,
  },
  {
    title: "DigiCraft STEM",
    shortCode: "KA220",
    fullCode: "KA220-SCH",
    summaryLine: "5 Ortak · Hazırlık",
    detailLine: "5 Ortak (TR, FR, DE, CZ, IT) · Hazırlık · 250.000 EUR",
    codeColor: "text-light-tertiary",
    highlight: false,
  },
  {
    title: "CleanCampus VET",
    shortCode: "KA121",
    fullCode: "KA121-VET",
    summaryLine: "3 Ortak · Staj Planlaması",
    detailLine: "3 Ortak (TR, DE, NL) · Staj Planlaması · 54.200 EUR",
    codeColor: "text-light-primary",
    highlight: false,
  },
  {
    title: "EuroMedia Literacy",
    shortCode: "KA210",
    fullCode: "KA210-SCH",
    summaryLine: "3 Ortak · Onay Bekliyor",
    detailLine: "3 Ortak (TR, ES, PT) · Onay Bekliyor · 30.000 EUR",
    codeColor: "text-light-secondary",
    highlight: false,
  },
  {
    title: "Nordic-Med Inclusion",
    shortCode: "KA220",
    fullCode: "KA220-ADU",
    summaryLine: "4 Ortak · Taslak",
    detailLine: "4 Ortak (TR, FI, SE, IT) · Taslak · 120.000 EUR",
    codeColor: "text-light-tertiary",
    highlight: false,
  },
  {
    title: "ZeroWaste Schools 2027",
    shortCode: "KA122",
    fullCode: "KA122-SCH",
    summaryLine: "4 Ortak · Ön Çağrı",
    detailLine: "4 Ortak (TR, PL, CZ, FR) · Ön Çağrı · 42.000 EUR",
    codeColor: "text-light-primary",
    highlight: false,
  },
];

const PHASE_TO_FORM_STEP: Record<WorkspacePhase, FormSectionKey> = {
  intro: "call_context",
  summary: "summary_smart_objectives",
  budget: "budget_mobility",
  partners: "partnership_tasks",
  consolidate: "checklist_consolidation",
};

export default function ProjectStudioPage() {
  const {
    locale,
    draft,
    updateDraft,
    resetDraftToTemplate,
    saveVersionSnapshot,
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

  // "Konuyu Ben Belirleyeceğim" state (code.html)
  const [useMyIdeaEnabled, setUseMyIdeaEnabled] = useState(false);
  const [customProjectIdea, setCustomProjectIdea] = useState("");
  const customIdeaRef = useRef<HTMLTextAreaElement | null>(null);

  // Phase 3: Detaylı Bütçeleme state (KA1 birim maliyet parametreleri)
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
  const [aiErrorNote, setAiErrorNote] = useState<string | null>(null);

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

  // AI Generation & Ara Taslak İnceleme Modal (#draft-review-modal)
  const [aiGenerating, setAiGenerating] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [aiPreviewMeta, setAiPreviewMeta] = useState<{
    title: string;
    summary: string;
    modeLabel: string;
    source: string;
  } | null>(null);

  // Right Calendar & Modals
  const [calendarMonth, setCalendarMonth] = useState<CalendarMonth>("feb");
  const [calendarRegion, setCalendarRegion] = useState<CalendarRegion>("all");
  const [mobileDrawer, setMobileDrawer] = useState<"map" | "group" | null>(null);
  const [activeModal, setActiveModal] = useState<
    "friends" | "groups" | "samples" | null
  >(null);

  // Her basamakta "Örnek" / (i) Ara Paneli state
  const exampleTriggerRef = useRef<HTMLElement | null>(null);
  const [exampleDrawerKey, setExampleDrawerKey] =
    useState<ExampleTargetKey | null>(null);

  const openStepExample = (
    key: ExampleTargetKey,
    trigger: HTMLElement | null
  ) => {
    exampleTriggerRef.current = trigger;
    setExampleDrawerKey(key);
  };

  // Aktif taslaktaki eylem kodunu çalışma alanı kartıyla senkronize tut
  useEffect(() => {
    if (PROJECT_TYPES.some((pt) => pt.actionCode === draft.actionCode)) {
      setSelectedTypeCode(draft.actionCode);
    }
  }, [draft.actionCode]);

  // Modal panellerde Esc tuşu ile kapatma
  useEffect(() => {
    if (!activeModal && !reviewModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (reviewModalOpen) setReviewModalOpen(false);
        if (activeModal) setActiveModal(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [activeModal, reviewModalOpen]);

  const activeRuleSpec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const isLumpSumAction = activeRuleSpec.budgetModel === "lump_sum";
  const effectiveBudgetEur = isLumpSumAction
    ? draft.selectedLumpSumEur
    : grandTotalEur;

  const handleSelectProjectType = (code: string, actionCode: ActionCode) => {
    setSelectedTypeCode(code);
    resetDraftToTemplate(
      actionCode,
      Number(themeYear === "2028" ? 2027 : themeYear) as CallYear
    );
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
    setAiErrorNote(null);
    if (useMyIdeaEnabled && !customProjectIdea.trim()) {
      setAiErrorNote(
        "Özel fikriniz aktif. Lütfen fikrinizi yazın veya 'Yapay Zeka Üretecek' moduna geçin."
      );
      customIdeaRef.current?.focus();
      return;
    }

    const chosenAction = (
      PROJECT_TYPES.find((p) => p.code === selectedTypeCode)?.actionCode ??
      draft.actionCode
    ) as ActionCode;
    const chosenYear = (
      themeYear === "2028" ? 2027 : Number(themeYear)
    ) as CallYear;

    setAiGenerating(true);
    setActionNote(null);
    try {
      const ideaInput = useMyIdeaEnabled ? customProjectIdea.trim() : "";
      const res = await fetch("/api/ai/generate-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionCode: chosenAction,
          callYear: chosenYear,
          priorityTheme: selectedTheme.title,
          targetAgeGroup: selectedAge,
          ideaPrompt: ideaInput,
          institutionName: profile.institutionName,
          countryIso2: profile.countryIso2,
          requireClarification: false,
        }),
      });
      const data = await res.json();
      if (res.ok && data.title) {
        const nextUpdates: Partial<typeof draft> = {
          actionCode: chosenAction,
          callYear: chosenYear,
          priorityTheme: selectedTheme.title,
          targetAgeGroup: selectedAge,
          title: data.title,
          summary: data.summary ?? draft.summary,
          objectives: data.objectives ?? draft.objectives,
        };
        if (useMyIdeaEnabled && ideaInput) {
          nextUpdates.needsAnalysis = `${ideaInput}\n\n${draft.needsAnalysis}`.trim();
        }
        updateDraft(nextUpdates);
        saveVersionSnapshot(
          useMyIdeaEnabled
            ? "Özel fikirle yapay zeka ara taslağı üretildi"
            : "Yapay zeka ara taslağı üretildi"
        );
        setAiPreviewMeta({
          title: data.title,
          summary:
            data.summary ??
            "Proje fikriniz seçilen Erasmus+ eylem yapısına ve iş paketlerine göre yapılandırıldı. Onayladığınızda Geliştirme Alanı'na aktarılacaksınız.",
          modeLabel: useMyIdeaEnabled ? "Kendi Fikrim" : "Yapay Zeka Üretimi",
          source: data.sourceVersion || `${chosenYear} Program Rehberi`,
        });
        setReviewModalOpen(true);
      } else {
        setAiErrorNote(
          data?.messageTr ||
            "Proje taslağı üretilemedi. Seçili çağrı yılını ve girdilerinizi kontrol edin."
        );
      }
    } catch {
      setAiErrorNote("Sunucuya bağlanırken bir hata oluştu; lütfen tekrar deneyin.");
    } finally {
      setAiGenerating(false);
    }
  };

  const handleExportDraft = () => {
    const content = `ErasMoveL — ${draft.title}\nEylem: ${draft.actionCode} · ${draft.callYear}\nToplam Hibe: ${effectiveBudgetEur.toLocaleString("tr-TR")} EUR\n\nÖzet:\n${draft.summary}\n\nAmaçlar:\n${draft.objectives}\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ErasMoveL_${draft.actionCode}_${draft.callYear}.txt`;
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
                <div className="p-gutter-sm rounded-sm bg-light-surface-container-lowest border border-light-primary-container flex flex-col gap-gutter-sm">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-light-on-surface uppercase">
                        {t.myFriends}
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">
                        {WELCOME_FRIENDS.length} Kişi
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 text-body-sm">
                      {WELCOME_FRIENDS.slice(0, 3).map((fr) => (
                        <div
                          key={fr.id}
                          className="px-2 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between"
                        >
                          <span>
                            {fr.name} ({fr.countryIso2})
                          </span>
                          <span
                            className={`font-mono text-mono-sm ${
                              fr.online ? "text-light-primary" : "text-light-on-surface-variant"
                            }`}
                          >
                            {fr.statusLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveModal("friends")}
                      className="w-full py-1.5 rounded-sm bg-light-primary/10 text-light-primary border border-light-primary/40 font-label text-label-sm"
                    >
                      {t.allFriends}
                    </button>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-gutter-xs border-t border-light-outline-variant">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-light-on-surface uppercase">
                        {t.myProjectGroups}
                      </span>
                      <span className="font-mono text-mono-sm text-light-secondary">
                        {WELCOME_PROJECT_GROUPS.length} Grup
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 text-body-sm">
                      {WELCOME_PROJECT_GROUPS.slice(0, 3).map((gr) => (
                        <div
                          key={gr.title}
                          className="px-2 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between"
                        >
                          <span>{gr.title}</span>
                          <span className={`font-mono text-mono-sm ${gr.codeColor}`}>
                            {gr.shortCode}
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveModal("groups")}
                      className="w-full py-1.5 rounded-sm bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-sm"
                    >
                      {t.moreProjectGroups}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modüler Çalışma Alanı Kartı (Stitch HTML ile birebir) */}
            <article className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-xl flex flex-col gap-gutter-lg">
              {/* PHASE 1: Giriş */}
              {activePhase === "intro" && (
                <div className="flex flex-col gap-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                    <div className="flex flex-wrap items-center gap-gutter-sm min-w-0">
                      <BrandLogo size="sm" showTagline={true} />
                      <span className="hidden sm:inline-block h-5 w-px bg-light-outline-variant shrink-0" />
                      <p className="text-body-md font-medium text-light-on-surface-variant">
                        Sınırları aşan eğitim projelerini birlikte tasarla.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => openStepExample("call_context", e.currentTarget)}
                      aria-label="Adım 1 örnek ve tanım panelini aç"
                      className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-primary/40 bg-light-surface-container-low hover:bg-light-primary hover:text-light-on-primary text-light-primary font-label text-label-sm transition-colors duration-state-change"
                    >
                      <Info className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Örnek</span>
                    </button>
                  </div>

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
                    <div className="flex flex-col gap-0.5">
                      <h2 className="font-title text-title-lg text-light-on-surface">
                        Amaçlar, Kapsam &amp; İş Paketleri
                      </h2>
                      <Link
                        href={`/gelistirme?mode=manual&step=${PHASE_TO_FORM_STEP.summary}`}
                        className="text-label-sm text-light-primary hover:underline font-label"
                      >
                        10 Adımlı Resmî AB Formu Editöründe Aç →
                      </Link>
                    </div>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={(e) =>
                          openStepExample("summary_smart_objectives", e.currentTarget)
                        }
                        aria-label="Proje özeti ve amaçlar örnek panelini aç"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-primary/40 bg-light-surface-container-low hover:bg-light-primary hover:text-light-on-primary text-light-primary font-label text-label-sm transition-colors duration-state-change"
                      >
                        <Info className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Örnek</span>
                      </button>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm">
                        CANLI ORTAK DÜZENLEME
                      </span>
                    </div>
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

              {/* PHASE 3: Detaylı Bütçeleme (KA1 Birim Maliyet vs KA2 Götürü Hibe ayrımıyla) */}
              {activePhase === "budget" && (
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-title text-title-lg text-light-on-surface">
                          {isLumpSumAction
                            ? "KA2 Sabit Götürü Hibe (Lump Sum) Planı"
                            : "Ulusal Ajans Hibe Hesaplayıcı"}
                        </h2>
                        <button
                          type="button"
                          onClick={(e) =>
                            openStepExample("budget_mobility", e.currentTarget)
                          }
                          aria-label="Bütçe ve hareketlilik örnek panelini aç"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-primary/40 bg-light-surface-container-low hover:bg-light-primary hover:text-light-on-primary text-light-primary font-label text-label-sm transition-colors duration-state-change"
                        >
                          <Info className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Örnek</span>
                        </button>
                      </div>
                      <Link
                        href={`/gelistirme?mode=manual&step=${PHASE_TO_FORM_STEP.budget}`}
                        className="text-label-sm text-light-primary hover:underline font-label"
                      >
                        10 Adımlı Resmî AB Formu Editöründe Aç →
                      </Link>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {isLumpSumAction ? `Götürü Hibe (${draft.actionCode})` : "Toplam Hibe"}
                      </span>
                      <span className="font-mono text-title-md text-light-primary font-bold tabular-nums">
                        {effectiveBudgetEur.toLocaleString("tr-TR")} EUR
                      </span>
                    </div>
                  </div>

                  {isLumpSumAction ? (
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-primary/40 text-body-sm text-light-on-surface">
                        <strong>{draft.actionCode}</strong> eylem türünde hareketlilik birim maliyetleri yerine seçili{" "}
                        <strong>Götürü Hibe (Lump Sum)</strong> ve İş Paketleri bütçe dağılımı esas alınır.
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs">
                        {(activeRuleSpec.lumpSumTiersEur ?? [120000, 250000, 400000]).map(
                          (tier) => {
                            const selected = draft.selectedLumpSumEur === tier;
                            return (
                              <button
                                key={tier}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => updateDraft({ selectedLumpSumEur: tier })}
                                className={`p-gutter-sm rounded-sm border text-left flex items-center justify-between transition-colors ${
                                  selected
                                    ? "border-light-primary bg-light-surface-variant/40"
                                    : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low"
                                }`}
                              >
                                <div className="flex flex-col">
                                  <span className="font-mono text-mono-sm text-light-primary font-bold">
                                    {tier.toLocaleString("tr-TR")} EUR
                                  </span>
                                  <span className="text-body-sm text-light-on-surface-variant">
                                    Sabit Paket
                                  </span>
                                </div>
                                {selected && (
                                  <CheckCircle2 className="w-4 h-4 text-light-primary shrink-0" />
                                )}
                              </button>
                            );
                          }
                        )}
                      </div>

                      <div className="p-gutter-sm rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-2">
                        <span className="font-label text-label-md text-light-on-surface">
                          İş Paketlerine Göre Hibe Dağılımı
                        </span>
                        <div className="flex flex-col divide-y divide-light-outline-variant">
                          {draft.workPackages.map((wp) => {
                            const wpEur = Math.round(
                              (draft.selectedLumpSumEur * wp.allocatedSharePercent) / 100
                            );
                            return (
                              <div
                                key={wp.id}
                                className="py-1.5 flex items-center justify-between gap-2 text-body-sm"
                              >
                                <span className="text-light-on-surface truncate">
                                  <strong className="font-mono text-light-primary">{wp.code}</strong> · {wp.title}
                                </span>
                                <span className="font-mono text-mono-sm text-light-on-surface shrink-0">
                                  %{wp.allocatedSharePercent} · {wpEur.toLocaleString("tr-TR")} EUR
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {draft.actionCode === "KA122-SCH" && travelPax > 30 && (
                        <div className="p-2.5 rounded-sm bg-amber-50 border border-amber-600/40 text-amber-950 text-body-sm">
                          <strong>KA122-SCH Uyarısı:</strong> Kısa dönem okul hareketliliğinde toplam katılımcı üst sınırı genellikle 30 kişidir (Doğrulama Gerekli).
                        </div>
                      )}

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
                    </>
                  )}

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
                    <div className="flex flex-col gap-0.5">
                      <h2 className="font-title text-title-lg text-light-on-surface">
                        Ortak Kurumlar &amp; Rol Yönetimi
                      </h2>
                      <Link
                        href={`/gelistirme?mode=manual&step=${PHASE_TO_FORM_STEP.partners}`}
                        className="text-label-sm text-light-primary hover:underline font-label"
                      >
                        10 Adımlı Resmî AB Formu Editöründe Aç →
                      </Link>
                    </div>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={(e) =>
                          openStepExample("partnership_tasks", e.currentTarget)
                        }
                        aria-label="Ortaklık ve görev dağılımı örnek panelini aç"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-primary/40 bg-light-surface-container-low hover:bg-light-primary hover:text-light-on-primary text-light-primary font-label text-label-sm transition-colors duration-state-change"
                      >
                        <Info className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Örnek</span>
                      </button>
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-tertiary/10 text-light-tertiary">
                        {draft.partners.length} Kurum · OID Doğrulu
                      </span>
                    </div>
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
                    <div className="flex flex-col gap-0.5">
                      <h2 className="font-title text-title-lg text-light-on-surface">
                        Birleştirilmiş Resmi Proje Belgesi
                      </h2>
                      <Link
                        href={`/gelistirme?mode=manual&step=${PHASE_TO_FORM_STEP.consolidate}`}
                        className="text-label-sm text-light-primary hover:underline font-label"
                      >
                        10 Adımlı Resmî AB Formu Editöründe Aç →
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={(e) =>
                          openStepExample("checklist_consolidation", e.currentTarget)
                        }
                        aria-label="Kontrol ve başvuruya hazırlık örnek panelini aç"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-primary/40 bg-light-surface-container-low hover:bg-light-primary hover:text-light-on-primary text-light-primary font-label text-label-sm transition-colors duration-state-change"
                      >
                        <Info className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Örnek</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEnglishCopy((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container border border-light-secondary/40 hover:bg-light-secondary hover:text-light-on-secondary font-label text-label-sm transition-colors"
                      >
                        <Languages className="w-4 h-4" />
                        <span>Otomatik İngilizce Kopya (EN)</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-gutter-md rounded-sm bg-light-surface-container-low border border-light-primary-container flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-xs border-b border-light-outline-variant">
                      <span className="font-title text-title-md text-light-on-surface">
                        {draft.title}
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">
                        {draft.actionCode} · {draft.callYear} · {effectiveBudgetEur.toLocaleString("tr-TR")} EUR
                      </span>
                    </div>
                    <p className="text-body-sm text-light-on-surface-variant">{draft.summary}</p>
                  </div>

                  {showEnglishCopy && (
                    <div className="p-gutter-md rounded-sm bg-light-surface-container-lowest border-2 border-light-secondary flex flex-col gap-gutter-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-xs border-b border-light-outline-variant">
                        <span className="font-title text-title-md text-light-on-surface">
                          {draft.titleEn || draft.title}
                        </span>
                        <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                          EN COPY · {draft.actionCode} · {effectiveBudgetEur.toLocaleString("en-US")} EUR
                        </span>
                      </div>
                      <p className="text-body-sm text-light-on-surface-variant">
                        {draft.summaryEn ||
                          `European partner schools collaboration project aligned with ${draft.callYear} Erasmus+ programme priorities.`}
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

            {/* Konuyu Ben Belirleyeceğim (code.html ile birebir) */}
            <section
              id="custom-topic-section"
              aria-label="Konuyu Ben Belirleyeceğim"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs">
                  <Edit3 className="w-5 h-5 text-light-primary" aria-hidden="true" />
                  <div className="flex flex-col">
                    <h2 className="font-title text-title-md text-light-on-surface">
                      Konuyu Ben Belirleyeceğim
                    </h2>
                    <span className="text-body-sm text-light-on-surface-variant">
                      Seçilmezse bu alan pasif kalır ve konuyu yapay zeka belirler.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-sm">
                  <span
                    id="idea-lock-badge"
                    className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant"
                  >
                    {useMyIdeaEnabled ? "KİLİT AÇIK" : "KİLİTLİ"}
                  </span>
                  <button
                    type="button"
                    id="use-my-idea-toggle"
                    role="switch"
                    aria-checked={useMyIdeaEnabled}
                    onClick={() => setUseMyIdeaEnabled((v) => !v)}
                    className="inline-flex items-center gap-2 px-gutter-sm py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary transition-colors duration-state-change"
                  >
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors duration-state-change ${
                        useMyIdeaEnabled
                          ? "justify-end bg-light-primary"
                          : "justify-start bg-light-outline-variant"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-light-surface-container-lowest shadow-sm" />
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                      {useMyIdeaEnabled ? "Kendi Fikrim Aktif" : "Yapay Zeka Üretecek"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="custom-project-idea"
                  className="font-label text-label-sm text-light-on-surface-variant"
                >
                  Özel Proje Konusu &amp; Fikrim
                </label>
                <textarea
                  ref={customIdeaRef}
                  id="custom-project-idea"
                  rows={3}
                  disabled={!useMyIdeaEnabled}
                  value={customProjectIdea}
                  onChange={(e) => setCustomProjectIdea(e.target.value)}
                  placeholder="Konuyu kendiniz belirlemek için yukarıdaki 'Konuyu Ben Belirleyeceğim' anahtarını açın..."
                  className={`w-full px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none transition-all duration-state-change ${
                    useMyIdeaEnabled
                      ? "bg-light-surface-container-lowest"
                      : "bg-light-surface-container opacity-60 cursor-not-allowed"
                  }`}
                />
              </div>
            </section>

            {aiErrorNote && (
              <div
                role="alert"
                className="p-gutter-sm rounded-sm bg-light-error-container border border-light-error text-light-on-error-container text-body-sm font-label"
              >
                {aiErrorNote}
              </div>
            )}

            {/* Alt Birincil CTA: Yapay Zeka ile Oluştur */}
            <div className="pt-gutter-sm flex justify-center">
              <button
                type="button"
                id="bottom-ai-start-btn"
                disabled={aiGenerating}
                onClick={handleGenerateWithAi}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container hover:text-light-on-primary-container font-headline text-headline-md font-bold tracking-tight transition-colors duration-state-change disabled:opacity-60"
              >
                <Sparkles className="w-6 h-6" aria-hidden="true" />
                <span>{aiGenerating ? "Taslak Hazırlanıyor..." : t.generateWithAiBtn}</span>
              </button>
            </div>
          </section>
        </main>

        {/* SAĞ SÜTUN: Arkadaşlarım, Proje Gruplarım, Başvuru Takvimi + Ek Linkler */}
        <aside className="hidden lg:flex flex-col bg-light-surface-container-low border-l border-light-outline-variant p-gutter-md gap-gutter-lg">
          {/* Arkadaşlarım */}
          <section id="arkadaslarim-section" className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.myFriends}
              </span>
              <span className="font-mono text-mono-sm text-light-primary">
                {WELCOME_FRIENDS.length} Kişi
              </span>
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
              <ul className="flex flex-col gap-gutter-xs">
                {WELCOME_FRIENDS.slice(0, 3).map((col) => (
                  <li
                    key={col.id}
                    className="flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/70"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full ${col.badgeClass} flex items-center justify-center font-label text-label-sm shrink-0`}
                      >
                        {col.initials}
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
                    <span
                      className={`font-mono text-mono-sm shrink-0 ${
                        col.online ? "text-light-primary" : "text-light-on-surface-variant"
                      }`}
                    >
                      {col.statusLabel}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                id="open-all-friends-btn"
                onClick={() => setActiveModal("friends")}
                className="w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-1.5 rounded-sm bg-light-primary/10 text-light-primary border border-light-primary/40 hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
              >
                <Users className="w-4 h-4" />
                <span>{t.allFriends}</span>
              </button>
            </div>
          </section>

          {/* Proje Gruplarım */}
          <section
            id="proje-gruplarim-section"
            className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.myProjectGroups}
              </span>
              <span className="font-mono text-mono-sm text-light-secondary">
                {WELCOME_PROJECT_GROUPS.length} Grup
              </span>
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
              <ul className="flex flex-col gap-gutter-xs">
                {WELCOME_PROJECT_GROUPS.slice(0, 3).map((grp) => (
                  <li
                    key={grp.title}
                    className={`p-2 rounded-sm bg-light-surface-container-low/60 border flex flex-col gap-0.5 ${
                      grp.highlight ? "border-light-primary/40" : "border-light-outline-variant/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-label text-label-sm text-light-on-surface truncate">
                        {grp.title}
                      </span>
                      <span className={`font-mono text-mono-sm shrink-0 ${grp.codeColor}`}>
                        {grp.shortCode}
                      </span>
                    </div>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {grp.summaryLine}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                id="open-all-project-groups-btn"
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

          {/* Sağ Bölüm Altı: Ek Linkler (Tutarlı, ek kartsız) */}
          <nav
            aria-label="Ek Bağlantılar"
            className="flex flex-col gap-1 pt-gutter-sm border-t border-light-outline-variant"
          >
            <Link
              href="/ayarlar"
              className="flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-sm transition-colors duration-state-change"
            >
              <Settings className="w-3.5 h-3.5 text-light-tertiary shrink-0" aria-hidden="true" />
              <span>Ayarlar</span>
            </Link>
            <Link
              href="/yardim"
              className="flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-sm transition-colors duration-state-change"
            >
              <HelpCircle className="w-3.5 h-3.5 text-light-primary shrink-0" aria-hidden="true" />
              <span>{t.help}</span>
            </Link>
          </nav>
        </aside>
      </div>

      {/* Ara Taslak İnceleme Modalı (#draft-review-modal — code.html ile birebir) */}
      {reviewModalOpen && aiPreviewMeta && (
        <div
          id="draft-review-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-draft-title"
          className="fixed inset-0 z-50 bg-light-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <article className="w-full max-w-[600px] bg-light-surface-container-lowest border-2 border-light-primary rounded-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md shadow-2xl">
            <div className="flex items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-9 h-9 rounded-sm bg-light-primary/10 text-light-primary flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-mono-sm text-light-secondary">
                    ARA TASLAK İNCELEME · {aiPreviewMeta.source}
                  </span>
                  <h2
                    id="modal-draft-title"
                    className="font-headline text-title-lg text-light-on-surface truncate"
                  >
                    Taslak Hazır: {aiPreviewMeta.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                aria-label="Paneli Kapat"
                className="w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container flex items-center justify-center transition-colors duration-state-change shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-body-md text-light-on-surface leading-relaxed">
              {aiPreviewMeta.summary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <div className="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Üretim Modu
                </span>
                <span className="font-label text-label-md text-light-primary">
                  {aiPreviewMeta.modeLabel}
                </span>
              </div>
              <div className="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Bütçe &amp; Eylem
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface">
                  {draft.actionCode} · {effectiveBudgetEur.toLocaleString("tr-TR")} EUR
                </span>
              </div>
              <div className="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Katılımcı Ekip
                </span>
                <span className="font-label text-label-md text-light-tertiary">
                  {participants.length} Katılımcı
                </span>
              </div>
            </div>

            <div className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error font-label text-label-md transition-colors duration-state-change"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Çıkış</span>
              </button>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={handleGenerateWithAi}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm border border-light-secondary text-light-secondary bg-light-surface-container-lowest hover:bg-light-secondary-container/40 font-label text-label-md transition-colors duration-state-change disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${aiGenerating ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{aiGenerating ? "Yenileniyor..." : "Yeniden Üret"}</span>
                </button>

                <Link
                  href="/gelistirme?mode=ai"
                  onClick={() => setReviewModalOpen(false)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-xs rounded-sm border border-light-primary bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md transition-colors duration-state-change"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Onayla ve Geliştirme Alanına Geç</span>
                </Link>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* Ara Paneller (Tüm Arkadaşlarım / Proje Gruplarım / Örnek Taslaklar) */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-light-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <article className="w-full max-w-[540px] bg-light-surface-container-lowest border-2 border-light-primary rounded-sm p-gutter-lg shadow-2xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2 pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex flex-col">
                <span className="font-mono text-mono-sm text-light-primary uppercase">
                  {activeModal === "friends"
                    ? `Ara Panel · ${WELCOME_FRIENDS.length} Kişi`
                    : activeModal === "groups"
                    ? `Ara Panel · ${WELCOME_PROJECT_GROUPS.length} Proje Grubu`
                    : `Ara Panel · ${SAMPLE_DRAFTS.length} Taslak`}
                </span>
                <h3 className="font-headline text-title-md text-light-on-surface">
                  {activeModal === "friends"
                    ? t.allFriends
                    : activeModal === "groups"
                    ? t.myProjectGroups
                    : "Örnek Proje Taslakları (4)"}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Paneli Kapat"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {activeModal === "friends" && (
              <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                {WELCOME_FRIENDS.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full ${c.modalBadgeClass} flex items-center justify-center font-label text-label-sm shrink-0`}
                      >
                        {c.initials}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label text-label-md text-light-on-surface truncate">
                          {c.name} ({c.countryIso2})
                        </span>
                        <span className="text-body-sm text-light-on-surface-variant truncate">
                          {c.institution} · {c.city}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono text-mono-sm ${
                          c.online ? "text-light-primary" : "text-light-on-surface-variant"
                        }`}
                      >
                        {c.statusLabel}
                      </span>
                      <Link
                        href="/mesajlar"
                        onClick={() => setActiveModal(null)}
                        className="font-label text-label-sm text-light-primary hover:underline"
                      >
                        Mesaj
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeModal === "groups" && (
              <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                {WELCOME_PROJECT_GROUPS.map((g) => (
                  <Link
                    key={g.title}
                    href="/gelistirme?mode=manual"
                    onClick={() => setActiveModal(null)}
                    className={`p-3 rounded-sm bg-light-surface-container-low border hover:border-light-primary flex flex-col gap-1 ${
                      g.highlight ? "border-light-primary/50" : "border-light-outline-variant"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-light-on-surface">
                        {g.title}
                      </span>
                      <span className={`font-mono text-mono-sm ${g.codeColor}`}>
                        {g.fullCode}
                      </span>
                    </div>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {g.detailLine}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            {activeModal === "samples" && (
              <div className="flex flex-col gap-gutter-xs max-h-[360px] overflow-y-auto pr-1">
                {SAMPLE_DRAFTS.map((s) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => {
                      handleSelectProjectType(s.code, s.code);
                      updateDraft({ title: s.title });
                      setActivePhase("intro");
                      setActiveModal(null);
                    }}
                    className="text-left p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary flex flex-col gap-1 transition-colors duration-state-change"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-label text-label-md text-light-on-surface">
                        {s.title}
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">
                        {s.code}
                      </span>
                    </div>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {s.meta}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </article>
        </div>
      )}

      {/* Her Basamakta "Örnek" / (i) Yan Rehber Paneli */}
      <StepExampleDrawer
        open={exampleDrawerKey !== null}
        stepKey={exampleDrawerKey}
        actionCode={draft.actionCode}
        callYear={draft.callYear}
        triggerRef={exampleTriggerRef}
        onClose={() => setExampleDrawerKey(null)}
      />
    </AppShell>
  );
}
