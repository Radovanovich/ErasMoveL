"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Edit3,
  FileCheck2,
  FileText,
  LogIn,
  Map as MapIcon,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AnimatedHeroLogo } from "@/components/brand/AnimatedHeroLogo";
import { MiniEuropeMapCard } from "@/components/map/MiniEuropeMapCard";
import { StepExampleDrawer } from "@/components/erasmus/StepExampleDrawer";
import { ProjectShareModal } from "@/components/collaboration/ProjectShareModal";
import {
  CustomProjectGroup,
  FriendsAndGroupsModal,
  SocialModalMode,
} from "@/components/social/FriendsAndGroupsModal";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  calculateKa122EstimatedTotalEur,
  calculateKa1OfficialBudgetBreakdown,
  ProjectPreparationDraft,
} from "@/lib/erasmus/consistency";
import {
  buildEuWebformExportEnvelope,
  sendEnvelopeToEuExtension,
  triggerEnvelopeJsonDownload,
} from "@/lib/erasmus/eu-webform-export";
import type { ExpertPanelReport } from "@/lib/ai/expert-panel-engine";
import {
  ActionCode,
  CallYear,
  getActionRuleSpec,
  isKa1MobilityAction,
} from "@/lib/erasmus/rules";
import {
  ExampleTargetKey,
  FormSectionKey,
  getFormStepsForAction,
} from "@/lib/erasmus/form-workflow";
import { getUiStrings } from "@/lib/i18n/translations";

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
    code: "KA122-ADU",
    actionCode: "KA122-ADU",
    title: "Yetişkin Eğitimi Hareketliliği",
    subtitle: "Halk eğitimi kursiyer ve personel hareketliliği",
  },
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

const AGE_GROUPS = [
  "11–14 Yaş",
  "15–18 Yaş",
  "19–25 Yaş",
  "Yetişkin / Personel",
];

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
  theme: string;
  ageGroup: string;
  meta: string;
}[] = [
  {
    title: "GreenLab Europe: Sıfır Atık Okul Laboratuvarları",
    code: "KA122-SCH",
    theme: "Yeşil Dönüşüm & İklim",
    ageGroup: "15–18 Yaş",
    meta: "15–18 Yaş · Yeşil Dönüşüm · Birim Maliyet (~48.500 EUR)",
  },
  {
    title: "AI4Schools: Etik Yapay Zeka ve Dijital Pedagoji",
    code: "KA220-SCH",
    theme: "Dijital Dönüşüm",
    ageGroup: "15–18 Yaş",
    meta: "Öğretmen & 15–18 Yaş · Dijital Dönüşüm · 120.000 EUR Götürü Hibe",
  },
  {
    title: "EcoBridge Youth: Akran İklim Elçileri Ağı",
    code: "KA210-YOU",
    theme: "Kapsayıcılık & Eşitlik",
    ageGroup: "15–18 Yaş",
    meta: "15–18 Yaş · Kapsayıcılık & İklim · 60.000 EUR Götürü Hibe",
  },
  {
    title: "CleanTech VET: Yeşil Enerji Mesleki Staj Köprüsü",
    code: "KA121-VET",
    theme: "Yeşil Dönüşüm & İklim",
    ageGroup: "15–18 Yaş",
    meta: "15–18 Yaş · Yeşil Beceriler · Akredite Birim Maliyet",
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

const WELCOME_PROJECT_GROUPS: {
  title: string;
  shortCode: string;
  fullCode: string;
  mappedAction: ActionCode;
  summaryLine: string;
  detailLine: string;
  codeColor: string;
  highlight: boolean;
}[] = [
  {
    title: "GreenLab Europe",
    shortCode: "KA122",
    fullCode: "KA122-SCH",
    mappedAction: "KA122-SCH",
    summaryLine: "4 Ortak · Aktif Taslak",
    detailLine: "4 Ortak (TR, IT, ES, PL) · Aktif Taslak · 48.500 EUR",
    codeColor: "text-light-primary",
    highlight: true,
  },
  {
    title: "EcoBridge Youth",
    shortCode: "KA210",
    fullCode: "KA210-YOU",
    mappedAction: "KA210-YOU",
    summaryLine: "3 Ortak · İncelemede",
    detailLine: "3 Ortak (TR, FI, DE) · İncelemede · 60.000 EUR",
    codeColor: "text-light-secondary",
    highlight: false,
  },
  {
    title: "DigiCraft STEM",
    shortCode: "KA220",
    fullCode: "KA220-SCH",
    mappedAction: "KA220-SCH",
    summaryLine: "5 Ortak · Hazırlık",
    detailLine: "5 Ortak (TR, FR, DE, CZ, IT) · Hazırlık · 250.000 EUR",
    codeColor: "text-light-tertiary",
    highlight: false,
  },
  {
    title: "CleanCampus VET",
    shortCode: "KA121",
    fullCode: "KA121-VET",
    mappedAction: "KA121-VET",
    summaryLine: "3 Ortak · Staj Planlaması",
    detailLine: "3 Ortak (TR, DE, NL) · Staj Planlaması · 54.200 EUR",
    codeColor: "text-light-primary",
    highlight: false,
  },
  {
    title: "EuroMedia Literacy",
    shortCode: "KA210",
    fullCode: "KA210-SCH",
    mappedAction: "KA210-SCH",
    summaryLine: "3 Ortak · Onay Bekliyor",
    detailLine: "3 Ortak (TR, ES, PT) · Onay Bekliyor · 30.000 EUR",
    codeColor: "text-light-secondary",
    highlight: false,
  },
  {
    title: "Nordic-Med Inclusion",
    shortCode: "KA220",
    fullCode: "KA220-SCH",
    mappedAction: "KA220-SCH",
    summaryLine: "4 Ortak · Taslak",
    detailLine: "4 Ortak (TR, FI, SE, IT) · Taslak · 120.000 EUR",
    codeColor: "text-light-tertiary",
    highlight: false,
  },
  {
    title: "ZeroWaste Schools 2027",
    shortCode: "KA122",
    fullCode: "KA122-SCH",
    mappedAction: "KA122-SCH",
    summaryLine: "4 Ortak · Ön Çağrı",
    detailLine: "4 Ortak (TR, PL, CZ, FR) · Ön Çağrı · 42.000 EUR",
    codeColor: "text-light-primary",
    highlight: false,
  },
];

const PARTICIPANTS_STORAGE_KEY = "erasmovel_studio_profiles_v2";

const DEFAULT_STUDIO_PARTICIPANTS: {
  id: string;
  name: string;
  country: string;
  role: string;
  count?: number;
  color: string;
}[] = [];

function InfoCircleButton({
  label,
  onClick,
}: {
  label: string;
  onClick: (el: HTMLElement) => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick(e.currentTarget);
      }}
      title={`${label} — Aşama nedir & örnek senaryo`}
      aria-label={`${label} için aşama açıklaması ve örnek senaryo panelini aç`}
      className="w-5 h-5 rounded-full bg-light-tertiary/12 border border-light-tertiary/50 text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary inline-flex items-center justify-center font-mono text-[11px] font-bold shrink-0 transition-colors"
    >
      i
    </button>
  );
}

export default function ProjectStudioPage() {
  const router = useRouter();
  const {
    locale,
    draft,
    updateDraft,
    resetDraftToTemplate,
    versions,
    saveVersionSnapshot,
    restoreVersionSnapshot,
    profile,
    colleagues,
    inviteColleague,
    acceptColleagueInvite,
    declineOrRemoveColleague,
    joinCollaborativeRoom,
  } = useErasMoveL();

  const [socialModalOpen, setSocialModalOpen] = useState(false);
  const [socialModalMode, setSocialModalMode] = useState<SocialModalMode>("friends");
  const [customGroups, setCustomGroups] = useState<CustomProjectGroup[]>([]);
  const [groupsLoaded, setGroupsLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("erasmovel_custom_groups_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as CustomProjectGroup[];
        if (Array.isArray(parsed)) setCustomGroups(parsed);
      }
    } catch {
      // ignore
    } finally {
      setGroupsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!groupsLoaded || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        "erasmovel_custom_groups_v1",
        JSON.stringify(customGroups)
      );
    } catch {
      // ignore
    }
  }, [customGroups, groupsLoaded]);

  const allGroups: CustomProjectGroup[] = customGroups;

  const openSocialModal = (mode: SocialModalMode) => {
    setSocialModalMode(mode);
    setSocialModalOpen(true);
  };
  const t = getUiStrings(locale);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTypeCode, setSelectedTypeCode] = useState<string>("KA122-SCH");
  const [selectedAge, setSelectedAge] = useState<string>("15–18 Yaş");
  const [themeYear, setThemeYear] = useState<ThemeYearKey>("2026");
  const selectedTheme = THEMES_BY_YEAR[themeYear][0];

  // "Konuyu Ben Belirleyeceğim" state
  const [useMyIdeaEnabled, setUseMyIdeaEnabled] = useState(false);
  const [customProjectIdea, setCustomProjectIdea] = useState("");
  const customIdeaRef = useRef<HTMLTextAreaElement | null>(null);

  const [aiErrorNote, setAiErrorNote] = useState<string | null>(null);
  const [studioToast, setStudioToast] = useState<string | null>(null);

  // Katılımcı Profilleri & Ülkeler state (Resmî AB Webform: kişi adı değil rol/sayı/ülke)
  const [participants, setParticipants] = useState<
    { id: string; name: string; country: string; role: string; count?: number; color: string }[]
  >(DEFAULT_STUDIO_PARTICIPANTS);
  const [participantsLoaded, setParticipantsLoaded] = useState(false);
  const [participantListOpen, setParticipantListOpen] = useState(false);
  const [newParticipantCount, setNewParticipantCount] = useState(2);
  const [newParticipantCountry, setNewParticipantCountry] = useState("IT");
  const [newParticipantRole, setNewParticipantRole] = useState(
    "Öğretmen / Eğitici"
  );

  // Yapay Zeka Tam Proje Ara Paneli (#draft-review-modal)
  const [aiGenerating, setAiGenerating] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [generatedFullProject, setGeneratedFullProject] = useState<{
    fullDraft: ProjectPreparationDraft;
    modeLabel: string;
    source: string;
    assumptions: string[];
    expertPanelReport?: ExpertPanelReport;
  } | null>(null);

  // Sağ Takvim & Ara Paneller
  const [calendarMonth, setCalendarMonth] = useState<CalendarMonth>("feb");
  const [calendarRegion, setCalendarRegion] = useState<CalendarRegion>("all");
  const [mobileDrawer, setMobileDrawer] = useState<
    "map" | "group" | "calendar" | null
  >(null);
  const [centerView, setCenterView] = useState<
    "builder" | "projects" | "samples"
  >("builder");
  const [activeModal, setActiveModal] = useState<
    "friends" | "groups" | null
  >(null);

  // Her aşamada "i" Ara Paneli state
  const exampleTriggerRef = useRef<HTMLElement | null>(null);
  const savedGeneratedDraftIdRef = useRef<string | null>(null);
  const [exampleDrawerKey, setExampleDrawerKey] =
    useState<ExampleTargetKey | null>(null);

  const openStepExample = (
    key: ExampleTargetKey,
    trigger: HTMLElement | null
  ) => {
    exampleTriggerRef.current = trigger;
    setExampleDrawerKey(key);
  };

  // URL ?q= arama parametresini ve kayıtlı katılımcıları yükle
  useEffect(() => {
    try {
      const qParam = new URLSearchParams(window.location.search).get("q");
      if (qParam && qParam.trim()) {
        setSearchQuery(qParam.trim());
      }
    } catch {
      // URL okunamazsa sessizce geç
    }
    try {
      const raw = window.localStorage.getItem(PARTICIPANTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setParticipants(parsed);
        }
      }
    } catch {
      // Depolama erişilemezse varsayılanlarla devam et
    } finally {
      setParticipantsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!participantsLoaded) return;
    try {
      window.localStorage.setItem(
        PARTICIPANTS_STORAGE_KEY,
        JSON.stringify(participants)
      );
    } catch {
      // Depolama kotası aşılırsa geç
    }
  }, [participants, participantsLoaded]);

  useEffect(() => {
    if (PROJECT_TYPES.some((pt) => pt.actionCode === draft.actionCode)) {
      setSelectedTypeCode(draft.actionCode);
    }
  }, [draft.actionCode]);

  const [extBridgeStatus, setExtBridgeStatus] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  useEffect(() => {
    if (!activeModal && !reviewModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (exampleDrawerKey) return; // StepExampleDrawer kendi Esc'ini yönetir
        if (shareModalOpen) return; // ProjectShareModal kendi Esc'ini yönetir
        if (reviewModalOpen) setReviewModalOpen(false);
        if (activeModal) setActiveModal(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [activeModal, reviewModalOpen, exampleDrawerKey, shareModalOpen]);

  const handleSelectProjectType = (code: string, actionCode: ActionCode) => {
    setSelectedTypeCode(code);
    resetDraftToTemplate(
      actionCode,
      Number(themeYear === "2028" ? 2027 : themeYear) as CallYear
    );
  };

  const handleAddParticipant = (custom?: {
    name?: string;
    country: string;
    role: string;
    count?: number;
  }) => {
    const cnt = Math.max(
      1,
      Math.min(200, Math.round(Number(custom?.count ?? newParticipantCount) || 1))
    );
    const country = custom ? custom.country : newParticipantCountry;
    const role = custom ? custom.role : newParticipantRole;
    const colors = [
      "bg-light-primary",
      "bg-light-secondary",
      "bg-light-tertiary",
    ];
    setParticipants((prev) => {
      const existingIdx = prev.findIndex(
        (p) => p.country === country && p.role === role
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        const updatedCount = (next[existingIdx].count || 1) + cnt;
        next[existingIdx] = {
          ...next[existingIdx],
          count: updatedCount,
          name: `${updatedCount}× ${role}`,
        };
        return next;
      }
      return [
        ...prev,
        {
          id: `pt-${Date.now()}`,
          name: `${cnt}× ${role}`,
          country,
          role,
          count: cnt,
          color: colors[prev.length % colors.length],
        },
      ];
    });
    setStudioToast(`${cnt}× ${role} (${country}) katılımcı profili eklendi.`);
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleScrollToSection = (sectionId: string) => {
    if (typeof window === "undefined") return;
    if (sectionId === "takvim" && window.innerWidth < 1024) {
      setMobileDrawer("calendar");
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleOpenGroupInEditor = (group: (typeof WELCOME_PROJECT_GROUPS)[number]) => {
    resetDraftToTemplate(group.mappedAction, 2026);
    updateDraft({
      title: `${group.title} (${group.fullCode})`,
    });
    setActiveModal(null);
    router.push("/gelistirme?mode=manual&step=call_context");
  };

  const handleOpenSampleInEditor = (
    sample: (typeof SAMPLE_DRAFTS)[number],
    navigateToEditor: boolean
  ) => {
    setSelectedTypeCode(sample.code);
    setSelectedAge(sample.ageGroup);
    resetDraftToTemplate(sample.code, 2026);
    updateDraft({
      title: sample.title,
      priorityTheme: sample.theme,
      targetAgeGroup: sample.ageGroup,
    });
    setActiveModal(null);
    if (navigateToEditor) {
      router.push("/gelistirme?mode=manual&step=call_context");
    } else {
      setStudioToast(`"${sample.title}" seçildi; YZ ile üretebilir veya düzenleme sayfasına geçebilirsiniz.`);
    }
  };

  const handleGenerateWithAi = async () => {
    setAiErrorNote(null);
    setStudioToast(null);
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
    try {
      const ideaInput = useMyIdeaEnabled ? customProjectIdea.trim() : "";
      const res = await fetch("/api/ai/generate-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "full_project",
          actionCode: chosenAction,
          callYear: chosenYear,
          priorityTheme: selectedTheme.title,
          targetAgeGroup: selectedAge,
          ideaPrompt: ideaInput,
          institutionName: profile.institutionName,
          institutionOid: profile.oid,
          institutionCity: profile.city,
          countryIso2: profile.countryIso2,
          applicationLanguage: locale,
          previousScore: generatedFullProject?.expertPanelReport?.finalScore,
          participants: participants.map((p) => ({
            name: p.name,
            country: p.country,
            role: p.role,
            count: p.count || 1,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok && data.fullDraft) {
        const nextFullDraft = data.fullDraft as ProjectPreparationDraft;
        updateDraft(nextFullDraft);
        saveVersionSnapshot(
          `Yapay Zeka ile Üretildi: ${nextFullDraft.acronym || nextFullDraft.actionCode} (${nextFullDraft.actionCode})`,
          nextFullDraft
        );
        savedGeneratedDraftIdRef.current = nextFullDraft.id;
        setGeneratedFullProject({
          fullDraft: nextFullDraft,
          modeLabel:
            data.mode === "gemini_live"
              ? useMyIdeaEnabled
                ? "Gemini Canlı · Özel Konu"
                : "Gemini Canlı · Tam Proje"
              : useMyIdeaEnabled
              ? "Tam Proje · Özel Konu"
              : "Tam Proje · 10 Adım",
          source: data.sourceVersion || "2026 Program Rehberi",
          assumptions: Array.isArray(data.assumptions) ? data.assumptions : [],
          expertPanelReport: data.expertPanelReport as ExpertPanelReport | undefined,
        });
        setReviewModalOpen(true);
      } else {
        setAiErrorNote(
          data?.messageTr ||
            "Proje taslağı üretilemedi. Girdilerinizi kontrol edip tekrar deneyin."
        );
      }
    } catch {
      setAiErrorNote(
        "Sunucuya bağlanırken bir hata oluştu; lütfen tekrar deneyin."
      );
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAcceptAndOpenEditor = (
    editorMode: "manual" | "ai" = "manual",
    initialStep: FormSectionKey = "call_context"
  ) => {
    if (!generatedFullProject) return;
    const full = generatedFullProject.fullDraft;
    updateDraft(full);
    if (savedGeneratedDraftIdRef.current !== full.id) {
      saveVersionSnapshot(
        `Yapay Zeka ile Üretildi: ${full.acronym || full.actionCode} (${full.actionCode})`,
        full
      );
      savedGeneratedDraftIdRef.current = full.id;
    }
    setReviewModalOpen(false);
    router.push(`/gelistirme?mode=${editorMode}&step=${initialStep}`);
  };

  const previewDraft = generatedFullProject?.fullDraft ?? null;
  const [regeneratingSectionKey, setRegeneratingSectionKey] =
    useState<FormSectionKey | null>(null);

  const handleRegenerateSingleSection = async (sectionKey: FormSectionKey) => {
    if (!previewDraft || regeneratingSectionKey) return;
    setRegeneratingSectionKey(sectionKey);
    setStudioToast(null);
    try {
      const res = await fetch("/api/ai/generate-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single_section",
          draft: previewDraft,
          sectionKey,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.updatedDraft) {
        setStudioToast("Bu bölüm yeniden üretilemedi; tekrar deneyin.");
        return;
      }
      setGeneratedFullProject((prev) =>
        prev
          ? {
              ...prev,
              fullDraft: data.updatedDraft as ProjectPreparationDraft,
              expertPanelReport:
                (data.expertPanelReport as ExpertPanelReport | undefined) ??
                prev.expertPanelReport,
            }
          : prev
      );
      updateDraft(data.updatedDraft as ProjectPreparationDraft);
      setStudioToast("Seçili bölüm projenin geneliyle uyumlu olarak yenilendi ✓");
    } catch {
      setStudioToast("Bölüm yenileme bağlantısı kurulamadı.");
    } finally {
      setRegeneratingSectionKey(null);
    }
  };
  const previewRuleSpec = useMemo(
    () =>
      previewDraft
        ? getActionRuleSpec(previewDraft.actionCode, previewDraft.callYear)
        : null,
    [previewDraft]
  );

  const previewBudgetEur = useMemo(() => {
    if (!previewDraft || !previewRuleSpec) return 0;
    if (previewRuleSpec.budgetModel === "lump_sum") {
      return previewDraft.selectedLumpSumEur;
    }
    return calculateKa122EstimatedTotalEur(previewDraft).totalEur;
  }, [previewDraft, previewRuleSpec]);

  const previewSteps = useMemo(() => {
    if (!previewDraft) return [];
    return getFormStepsForAction(previewDraft.actionCode, previewDraft.callYear);
  }, [previewDraft]);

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

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchedGroups = normalizedQuery
    ? WELCOME_PROJECT_GROUPS.filter(
        (g) =>
          g.title.toLowerCase().includes(normalizedQuery) ||
          g.fullCode.toLowerCase().includes(normalizedQuery) ||
          g.detailLine.toLowerCase().includes(normalizedQuery)
      )
    : [];
  const matchedFriends = normalizedQuery
    ? WELCOME_FRIENDS.filter(
        (f) =>
          f.name.toLowerCase().includes(normalizedQuery) ||
          f.institution.toLowerCase().includes(normalizedQuery) ||
          f.countryIso2.toLowerCase().includes(normalizedQuery) ||
          f.city.toLowerCase().includes(normalizedQuery)
      )
    : [];
  const matchedSamples = normalizedQuery
    ? SAMPLE_DRAFTS.filter(
        (s) =>
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.code.toLowerCase().includes(normalizedQuery) ||
          s.meta.toLowerCase().includes(normalizedQuery)
      )
    : [];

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
      {/* 3 Sütunlu Çalışma Alanı */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[260px_1fr_256px] xl:grid-cols-[284px_1fr_276px]">
        {/* SOL SÜTUN: Harita, Çalışma Alanı Menüsü (Özet & İş Paketleri ve ErasMoveL Learn kaldırıldı), Dinamik Haber Akışı */}
        <aside className="em-glass-sidebar hidden lg:flex flex-col justify-between border-r border-light-primary-container/45 p-gutter-md gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <MiniEuropeMapCard />

            <nav
              aria-label="Çalışma Alanı"
              className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant"
            >
              <span className="px-gutter-sm pb-gutter-xs font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.workspaceMenu}
              </span>

              <button
                type="button"
                onClick={() => {
                  setCenterView("builder");
                  handleScrollToSection("proje-olustur");
                }}
                className={`w-full text-left flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm transition-colors duration-state-change ${
                  centerView === "builder"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <Sparkles
                  className="w-4 h-4 shrink-0 text-light-primary"
                  aria-hidden="true"
                />
                <span className="font-label text-label-md">
                  {t.createWithAi}
                </span>
              </button>

              <Link
                href="/gelistirme?mode=manual"
                className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <Edit3
                  className="w-4 h-4 text-light-secondary shrink-0"
                  aria-hidden="true"
                />
                <span className="font-label text-label-md">{t.devArea}</span>
              </Link>

              <button
                type="button"
                onClick={() => setCenterView("projects")}
                className={`w-full text-left flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm transition-colors duration-state-change ${
                  centerView === "projects"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <span className="flex items-center gap-gutter-sm">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="w-4 h-4 text-light-primary shrink-0"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="6.5" r="2.6" />
                    <circle cx="6.5" cy="16.5" r="2.6" />
                    <circle cx="17.5" cy="16.5" r="2.6" />
                  </svg>
                  <span className="font-label text-label-md">{t.myProjects}</span>
                </span>
                <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                  {versions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCenterView("samples")}
                className={`w-full text-left flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm transition-colors duration-state-change ${
                  centerView === "samples"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <span className="flex items-center gap-gutter-sm">
                  <FileText
                    className="w-4 h-4 text-light-secondary shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-md">{t.sampleDrafts}</span>
                </span>
                <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                  {SAMPLE_DRAFTS.length}
                </span>
              </button>
            </nav>

            {/* Dinamik Haber Akışı */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <div className="flex items-center justify-between px-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  {t.dynamicNews}
                </span>
                <span className="font-mono text-mono-sm text-light-secondary">
                  {t.liveBadge}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                {newsItems.length === 0 ? (
                  <p className="px-gutter-sm py-gutter-sm text-body-sm text-light-on-surface-variant rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                    Aramanızla eşleşen güncel haber bulunamadı.
                  </p>
                ) : (
                  newsItems.map((item, idx) => (
                    <article
                      key={idx}
                      className="em-glass-card p-gutter-sm rounded-sm border border-light-outline-variant/70 flex flex-col gap-gutter-xs"
                    >
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span className={`font-mono text-mono-sm ${item.tagColor}`}>
                          {item.tag}
                        </span>
                        <span className="text-body-sm text-light-on-surface-variant">
                          {item.time}
                        </span>
                      </div>
                      <p className="text-body-sm text-light-on-surface font-medium">
                        {item.text}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* ORTA BÖLÜM: Proje Kurulum Kartı + Katılımcılar + Konu Seçimi + Yapay Zeka ile Tam Proje Oluştur */}
        <main className="min-w-0 relative flex flex-col items-center justify-start py-gutter-md sm:py-gutter-xl px-gutter-sm sm:px-gutter-lg lg:px-gutter-xl">
          {centerView === "projects" && (
            <section
              aria-label="Projelerim ve Kayıtlı Taslaklar"
              className="relative z-10 w-full max-w-[780px] min-w-0 flex flex-col gap-gutter-md"
            >
              <div className="em-glass-panel rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-light-outline-variant">
                  <div>
                    <span className="font-mono text-mono-sm text-light-primary uppercase">
                      {versions.length} Kayıtlı Proje
                    </span>
                    <h1 className="font-headline text-title-lg text-light-on-surface">
                      Projelerim &amp; Kayıtlı Taslaklar
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCenterView("builder")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm"
                  >
                    <Sparkles className="w-4 h-4 text-light-primary" />
                    <span>{t.createWithAi}</span>
                  </button>
                </div>

                <div className="p-4 rounded-sm bg-light-surface-container-low border-2 border-light-primary/40 flex flex-col gap-2">
                  <span className="font-mono text-[11px] font-bold text-light-primary">
                    AKTİF ÇALIŞMA TASLAĞI · {draft.actionCode} ({draft.callYear})
                  </span>
                  <strong className="text-body-md text-light-on-surface">
                    {draft.title || "İsimsiz Taslak"}
                  </strong>
                  <div className="flex justify-end pt-1">
                    <Link
                      href="/gelistirme?mode=manual"
                      className="px-3.5 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Düzenleme Sayfasında Aç →
                    </Link>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-sm text-light-primary font-bold">
                          {ver.versionLabel} · {ver.actionCode} ({ver.callYear})
                        </span>
                        <span className="text-[11px] text-light-on-surface-variant">
                          {ver.createdAt}
                        </span>
                      </div>
                      {ver.title && (
                        <strong className="text-body-sm text-light-on-surface">
                          {ver.title}
                        </strong>
                      )}
                      <span className="text-body-sm text-light-on-surface-variant">
                        {ver.note}
                      </span>
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            restoreVersionSnapshot(ver.id);
                            router.push("/gelistirme?mode=manual");
                          }}
                          className="px-3 py-1 rounded-sm border border-light-primary text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
                        >
                          Yükle ve Düzenle →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {centerView === "samples" && (
            <section
              aria-label="Örnek Proje Taslakları"
              className="relative z-10 w-full max-w-[780px] min-w-0 flex flex-col gap-gutter-md"
            >
              <div className="em-glass-panel rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-light-outline-variant">
                  <div>
                    <span className="font-mono text-mono-sm text-light-secondary uppercase">
                      {SAMPLE_DRAFTS.length} Örnek Taslak
                    </span>
                    <h1 className="font-headline text-title-lg text-light-on-surface">
                      Örnek Proje Taslakları
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCenterView("builder")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm"
                  >
                    <Sparkles className="w-4 h-4 text-light-primary" />
                    <span>{t.createWithAi}</span>
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  {SAMPLE_DRAFTS.map((s) => (
                    <div
                      key={s.title}
                      className="p-4 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between w-full gap-2">
                        <span className="font-label text-label-md text-light-on-surface">
                          {s.title}
                        </span>
                        <span className="font-mono text-mono-sm text-light-primary shrink-0">
                          {s.code}
                        </span>
                      </div>
                      <span className="text-body-sm text-light-on-surface-variant">
                        {s.meta}
                      </span>
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            handleOpenSampleInEditor(s, false);
                            setCenterView("builder");
                          }}
                          className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-sm"
                        >
                          Kuruluma Seç
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenSampleInEditor(s, true)}
                          className="px-3 py-1 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
                        >
                          Düzenleme Sayfasında Aç →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section
            id="proje-olustur"
            className={`relative z-10 w-full max-w-[780px] min-w-0 flex-col gap-gutter-md ${
              centerView === "builder" ? "flex" : "hidden"
            }`}
          >
            {/* Üst Arama Kutusu Canlı Sonuçları */}
            {normalizedQuery && (
              <section
                aria-label="Arama Sonuçları"
                className="p-gutter-md rounded-sm bg-light-surface-container-lowest border-2 border-light-primary flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-light-outline-variant">
                  <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary">
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>
                      &ldquo;{searchQuery}&rdquo; için eşleşen proje ve ortaklar (
                      {matchedGroups.length +
                        matchedFriends.length +
                        matchedSamples.length}
                      )
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-label-sm text-light-on-surface-variant hover:text-light-primary"
                  >
                    Temizle
                  </button>
                </div>

                {matchedGroups.length +
                  matchedFriends.length +
                  matchedSamples.length ===
                0 ? (
                  <p className="text-body-sm text-light-on-surface-variant">
                    Eşleşen kayıt bulunamadı. Harita üzerinden tüm Avrupa ortaklarını
                    inceleyebilirsiniz.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto">
                    {matchedGroups.map((g) => (
                      <button
                        key={`sg-${g.title}`}
                        type="button"
                        onClick={() => handleOpenGroupInEditor(g)}
                        className="text-left px-2.5 py-1.5 rounded-sm bg-light-surface-container-low hover:border-light-primary border border-light-outline-variant flex items-center justify-between gap-2 text-body-sm"
                      >
                        <span>
                          <strong>{g.title}</strong> · {g.detailLine}
                        </span>
                        <span className="font-mono text-mono-sm text-light-primary shrink-0">
                          Düzenle →
                        </span>
                      </button>
                    ))}
                    {matchedSamples.map((s) => (
                      <button
                        key={`ss-${s.title}`}
                        type="button"
                        onClick={() => handleOpenSampleInEditor(s, true)}
                        className="text-left px-2.5 py-1.5 rounded-sm bg-light-surface-container-low hover:border-light-primary border border-light-outline-variant flex items-center justify-between gap-2 text-body-sm"
                      >
                        <span>
                          <strong>{s.title}</strong> ({s.code})
                        </span>
                        <span className="font-mono text-mono-sm text-light-secondary shrink-0">
                          Örnek Aç →
                        </span>
                      </button>
                    ))}
                    {matchedFriends.map((f) => (
                      <div
                        key={`sf-${f.id}`}
                        className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2 text-body-sm"
                      >
                        <span>
                          <strong>
                            {f.name} ({f.countryIso2})
                          </strong>{" "}
                          · {f.institution}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleAddParticipant({
                              name: f.name,
                              country: f.countryIso2,
                              role: "Teacher / Öğretmen",
                            })
                          }
                          className="font-label text-label-sm text-light-primary hover:underline shrink-0"
                        >
                          + Katılımcı Ekle
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Mobil / Tablet Hızlı Erişim Çubuğu */}
            <div className="lg:hidden flex flex-col gap-gutter-xs">
              <div className="grid grid-cols-3 gap-gutter-xs">
                <button
                  type="button"
                  onClick={() =>
                    setMobileDrawer(mobileDrawer === "map" ? null : "map")
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                >
                  <MapIcon className="w-4 h-4 text-light-primary" />
                  <span>Harita</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMobileDrawer(mobileDrawer === "group" ? null : "group")
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                >
                  <Users className="w-4 h-4 text-light-primary" />
                  <span>{t.myFriends}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMobileDrawer(
                      mobileDrawer === "calendar" ? null : "calendar"
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                >
                  <Calendar className="w-4 h-4 text-light-primary" />
                  <span>Takvim</span>
                </button>
              </div>
              {mobileDrawer === "map" && <MiniEuropeMapCard />}
              {mobileDrawer === "group" && (
                <div className="p-gutter-sm rounded-sm bg-light-surface-container-lowest border border-light-primary-container flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/gelistirme?mode=manual"
                      className="flex-1 py-1.5 text-center rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Geliştirme Alanı (10 Adım)
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setCenterView("projects");
                        setMobileDrawer(null);
                      }}
                      className="flex-1 py-1.5 rounded-sm border border-light-primary text-light-primary font-label text-label-sm"
                    >
                      Projelerim ({versions.length})
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModal("friends")}
                      className="flex-1 py-1.5 rounded-sm bg-light-primary/10 text-light-primary border border-light-primary/40 font-label text-label-sm"
                    >
                      {t.allFriends}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModal("groups")}
                      className="flex-1 py-1.5 rounded-sm bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-sm"
                    >
                      Tüm Gruplarım
                    </button>
                  </div>
                </div>
              )}
              {mobileDrawer === "calendar" && (
                <div className="p-gutter-sm rounded-sm bg-light-surface-container-lowest border border-light-primary-container flex flex-col gap-1.5">
                  {deadlines.map((d, i) => (
                    <div
                      key={i}
                      className="p-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between text-body-sm"
                    >
                      <span>
                        <strong>{d.date}</strong> · {d.detail}
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">
                        {d.time}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {studioToast && (
              <div className="px-3 py-2 rounded-sm bg-light-surface-container border border-light-primary/40 text-body-sm text-light-primary flex items-center justify-between gap-2">
                <span>{studioToast}</span>
                <button
                  type="button"
                  onClick={() => setStudioToast(null)}
                  aria-label="Bildirimi kapat"
                  className="text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Modüler Çalışma Alanı Kurulum Kartı */}
            <article className="em-glass-panel relative overflow-hidden rounded-md p-gutter-md sm:p-gutter-xl flex flex-col gap-gutter-lg">
              {/* Sanatçı dokunuşlu ince köşe dekoratif kemer */}
              <svg
                aria-hidden="true"
                viewBox="0 0 220 220"
                fill="none"
                className="pointer-events-none select-none absolute -top-12 -right-12 w-52 h-52 opacity-[0.09]"
              >
                <circle cx="110" cy="110" r="96" stroke="#7033D5" strokeWidth="1.2" strokeDasharray="5 7" />
                <circle cx="110" cy="110" r="70" stroke="#EC4899" strokeWidth="1" />
                <circle cx="110" cy="110" r="44" stroke="#06B6D4" strokeWidth="1" strokeDasharray="3 5" />
              </svg>

              <div className="relative flex flex-col items-center justify-center text-center gap-2 pb-gutter-md border-b border-light-primary-container/45">
                <AnimatedHeroLogo />
                <div className="flex items-center justify-center gap-3 w-full max-w-md pt-1">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent via-light-primary-container to-light-primary/50" />
                  <p className="text-body-md font-medium text-light-on-surface-variant tracking-tight">
                    {t.studioTagline}
                  </p>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent via-light-primary-container to-light-primary/50" />
                </div>
              </div>

              {/* 1. Erasmus+ Proje Şekli */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-title text-title-md text-light-on-surface">
                      {t.step1ProjectType}
                    </span>
                    <InfoCircleButton
                      label={t.step1ProjectType}
                      onClick={(el) => openStepExample("studio_action", el)}
                    />
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low p-0.5">
                    {(["2026", "2027"] as ThemeYearKey[]).map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          setThemeYear(yr);
                          updateDraft({ callYear: Number(yr) as CallYear });
                        }}
                        className={`px-2 py-0.5 rounded-sm font-mono text-[11px] transition-colors ${
                          themeYear === yr
                            ? "bg-light-primary text-light-on-primary font-bold"
                            : "text-light-on-surface-variant hover:text-light-on-surface"
                        }`}
                      >
                        {yr} Çağrısı
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  {PROJECT_TYPES.map((pt) => {
                    const selected = selectedTypeCode === pt.code;
                    return (
                      <button
                        key={pt.code}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          handleSelectProjectType(pt.code, pt.actionCode)
                        }
                        className={`text-left p-gutter-md rounded-sm border flex flex-col gap-gutter-xs transition-all duration-state-change ${
                          selected
                            ? "border-light-primary bg-light-primary/[0.06] ring-2 ring-light-primary/20 shadow-sm"
                            : "border-light-outline-variant/80 bg-white/85 hover:bg-white hover:border-light-primary/60 hover:shadow-md hover:-translate-y-[1px]"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`font-mono text-mono-sm ${
                              selected
                                ? "text-light-primary"
                                : "text-light-on-surface-variant"
                            }`}
                          >
                            {pt.code}
                          </span>
                          {selected && (
                            <CheckCircle2
                              className="w-4 h-4 text-light-primary"
                              aria-hidden="true"
                            />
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

              {/* 2. Hedef Yaş Grubu */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-title-md text-light-on-surface">
                    {t.step2TargetAge}
                  </span>
                  <InfoCircleButton
                    label={t.step2TargetAge}
                    onClick={(el) => openStepExample("studio_age", el)}
                  />
                </div>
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
                        {selected && (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span className="font-label text-label-md">{age}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </article>

            {/* Katılımcılar Bölümü */}
            <section
              id="participants-addition-section"
              aria-label={t.participantsTitle}
              className="em-glass-panel rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <UserPlus
                    className="w-5 h-5 text-light-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Katılımcı Profilleri &amp; Ülkeler
                  </h2>
                  <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary tabular-nums">
                    {participants.reduce((sum, p) => sum + (p.count || 1), 0)} kişi
                  </span>
                  <InfoCircleButton
                    label="Katılımcı Profilleri & Ülkeler"
                    onClick={(el) => openStepExample("studio_participants", el)}
                  />
                </div>

                <button
                  type="button"
                  aria-expanded={participantListOpen}
                  onClick={() => setParticipantListOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary text-light-on-surface font-label text-label-sm transition-colors duration-state-change"
                >
                  <span>{t.viewList}</span>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <p className="text-[11.5px] text-light-on-surface-variant">
                Resmî AB formunda kişi adı yazılmaz; yapay zekâ bu satırlardan hedef ülkeleri, hareketlilik sayılarını ve görev dağılımını üretir.
              </p>

              {/* Katılımcı Profil Rozetleri */}
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {participants.length === 0 ? (
                  <p className="text-body-sm text-light-on-surface-variant">
                    Henüz profil eklenmedi. İsteğe bağlı olarak ülke, rol ve kişi sayısı ekleyebilirsiniz; boş bırakırsanız yapay zekâ otomatik planlar.
                  </p>
                ) : (
                  participants.map((pt) => (
                    <span
                      key={pt.id}
                      className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container border border-light-outline-variant text-label-sm text-light-on-surface"
                    >
                      <span
                        className={`w-5 h-5 rounded-full ${pt.color} text-white flex items-center justify-center font-mono text-[10px] font-bold`}
                      >
                        {pt.count || 1}
                      </span>
                      {pt.role} ({pt.country})
                    </span>
                  ))
                )}
              </div>

              {/* Katılımcı Profili Ekleme Satırı (Rol + Ülke + Sayı) */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_92px_88px_auto] gap-gutter-xs items-center pt-gutter-xs border-t border-light-outline-variant">
                <select
                  value={newParticipantRole}
                  onChange={(e) => setNewParticipantRole(e.target.value)}
                  aria-label="Katılımcı rolü veya profili"
                  className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
                >
                  <option value="Öğretmen / Eğitici">Öğretmen / Eğitici</option>
                  <option value="Öğrenici / Kursiyer">Öğrenici / Kursiyer</option>
                  <option value="Proje Koordinatörü">Proje Koordinatörü</option>
                  <option value="İdari Personel">İdari Personel</option>
                  <option value="Refakatçi">Refakatçi</option>
                  <option value="Kalite & Yaygınlaştırma Uzmanı">Kalite &amp; Yaygınlaştırma Uzmanı</option>
                </select>
                <select
                  value={newParticipantCountry}
                  onChange={(e) => setNewParticipantCountry(e.target.value)}
                  aria-label="Hedef veya ortak ülke"
                  className="w-full px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                >
                  {[
                    "IT",
                    "ES",
                    "DE",
                    "FR",
                    "PL",
                    "FI",
                    "NL",
                    "PT",
                    "GR",
                    "SE",
                    "AT",
                    "BE",
                    "CZ",
                    "HU",
                    "RO",
                    "BG",
                    "HR",
                    "DK",
                    "IE",
                    "TR",
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={newParticipantCount}
                  onChange={(e) =>
                    setNewParticipantCount(
                      Math.max(1, Math.min(200, Number(e.target.value) || 1))
                    )
                  }
                  aria-label="Kişi sayısı"
                  placeholder="Sayı"
                  className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddParticipant()}
                  className="inline-flex items-center justify-center gap-1 px-gutter-md py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container hover:text-light-on-primary-container font-label text-label-sm whitespace-nowrap transition-colors duration-state-change"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{t.add}</span>
                </button>
              </div>

              {participantListOpen && (
                <div className="flex flex-col border border-light-outline-variant rounded-sm bg-light-surface-container-low/50 divide-y divide-light-outline-variant">
                  {participants.length === 0 ? (
                    <p className="px-gutter-sm py-gutter-sm text-body-sm text-light-on-surface-variant">
                      Profil listesi boş. Yeni bir rol/ülke/sayı satırı ekleyebilirsiniz.
                    </p>
                  ) : (
                    participants.map((pt) => (
                      <div
                        key={pt.id}
                        className="flex items-center justify-between px-gutter-sm py-gutter-xs"
                      >
                        <span className="text-body-sm text-light-on-surface">
                          <strong>{pt.count || 1}×</strong> {pt.role} ({pt.country})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(pt.id)}
                          className="text-label-sm text-light-error hover:underline"
                        >
                          {t.remove}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

            {/* Konuyu Ben Belirleyeceğim */}
            <section
              id="custom-topic-section"
              aria-label={t.customTopicTitle}
              className="em-glass-panel rounded-sm p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs">
                  <Edit3
                    className="w-5 h-5 text-light-primary"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <h2 className="font-title text-title-md text-light-on-surface">
                        {t.customTopicTitle}
                      </h2>
                      <InfoCircleButton
                        label={t.customTopicTitle}
                        onClick={(el) =>
                          openStepExample("studio_custom_topic", el)
                        }
                      />
                    </div>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {t.customTopicDesc}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-sm">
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
                      {useMyIdeaEnabled
                        ? t.customTopicActive
                        : t.customTopicAiMode}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="custom-project-idea"
                  className="font-label text-label-sm text-light-on-surface-variant"
                >
                  {t.customTopicFieldLabel}
                </label>
                <textarea
                  ref={customIdeaRef}
                  id="custom-project-idea"
                  rows={3}
                  disabled={!useMyIdeaEnabled}
                  value={customProjectIdea}
                  onChange={(e) => setCustomProjectIdea(e.target.value)}
                  placeholder={t.customTopicPlaceholder}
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

            {/* Alt Birincil CTA: Yapay Zeka ile Tam Proje Oluştur */}
            <div className="pt-gutter-sm flex justify-center">
              <button
                type="button"
                id="bottom-ai-start-btn"
                disabled={aiGenerating}
                onClick={handleGenerateWithAi}
                className="em-btn-ai-cta w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md font-headline text-headline-md font-bold tracking-tight transition-all duration-state-change disabled:opacity-60"
              >
                <Sparkles className="w-6 h-6" aria-hidden="true" />
                <span>
                  {aiGenerating
                    ? t.generatingFullProjectBtn
                    : t.generateWithAiBtn}
                </span>
              </button>
            </div>
          </section>
        </main>

        {/* SAĞ SÜTUN: Arkadaşlarım, Proje Gruplarım, Başvuru Takvimi */}
        <aside className="em-glass-sidebar hidden lg:flex flex-col border-l border-light-primary-container/45 p-gutter-md gap-gutter-lg">
          {/* Arkadaşlarım */}
          <section
            id="arkadaslarim-section"
            className="flex flex-col gap-gutter-sm"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.myFriends}
              </span>
              <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                {colleagues.length}
              </span>
            </div>

            <button
              type="button"
              id="add-friend-sidebar-btn"
              onClick={() => openSocialModal("add_friend")}
              className="em-btn-primary w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-2 rounded-sm font-label text-label-sm transition-all"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Arkadaş Ekle</span>
            </button>

            <div className="em-glass-card border border-light-outline-variant/75 rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
              {colleagues.length === 0 ? (
                <p className="text-[11.5px] text-light-on-surface-variant text-center py-2">
                  Henüz arkadaşınız yok. Yukarıdan arkadaş ekleyebilirsiniz.
                </p>
              ) : (
                <ul className="flex flex-col gap-gutter-xs">
                {colleagues.slice(0, 3).map((col) => {
                  const initials = col.name
                    .split(" ")
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  return (
                    <li key={col.id}>
                      <button
                        type="button"
                        onClick={() => openSocialModal("friends")}
                        className="w-full text-left flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/70 hover:border-light-primary transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center font-label text-label-sm shrink-0">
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
                        <span
                          className={`font-mono text-mono-sm shrink-0 ${
                            col.availability === "online"
                              ? "text-light-primary"
                              : "text-light-on-surface-variant"
                          }`}
                        >
                          {col.availability === "online"
                            ? t.statusOnline
                            : col.availability === "ready"
                            ? t.statusReady
                            : t.statusOffline}
                        </span>
                      </button>
                    </li>
                  );
                })}
                </ul>
              )}

              <button
                type="button"
                id="open-all-friends-btn"
                onClick={() => openSocialModal("friends")}
                className="em-btn-subtle w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-1.5 rounded-sm font-label text-label-sm transition-all"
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
              <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                {allGroups.length}
              </span>
            </div>

            <button
              type="button"
              id="join-group-sidebar-btn"
              onClick={() => openSocialModal("join_group")}
              className="em-btn-secondary w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-2 rounded-sm font-label text-label-sm transition-all"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Gruba Katıl</span>
            </button>

            <div className="em-glass-card border border-light-outline-variant/75 rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
              {allGroups.length === 0 ? (
                <p className="text-[11.5px] text-light-on-surface-variant text-center py-2">
                  Henüz bir proje grubunda değilsiniz. Yukarıdan gruba katılabilirsiniz.
                </p>
              ) : (
                <ul className="flex flex-col gap-gutter-xs">
                  {allGroups.slice(0, 3).map((grp) => (
                    <li key={grp.id}>
                      <button
                        type="button"
                        onClick={() => {
                          const match = WELCOME_PROJECT_GROUPS.find(
                            (w) => w.title === grp.title
                          );
                          if (match) {
                            handleOpenGroupInEditor(match);
                          } else {
                            resetDraftToTemplate(grp.actionCode, 2027);
                            updateDraft({ title: grp.title });
                            router.push("/gelistirme?mode=manual");
                          }
                        }}
                        className="w-full text-left p-2 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/70 hover:border-light-primary flex flex-col gap-0.5 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {grp.title}
                          </span>
                          <span className="font-mono text-mono-sm shrink-0 text-light-secondary">
                            {grp.actionCode.split("-")[0]}
                          </span>
                        </div>
                        <span className="text-body-sm text-light-on-surface-variant">
                          {grp.summaryLine}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                id="open-all-project-groups-btn"
                onClick={() => openSocialModal("groups")}
                className="em-btn-subtle w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-1.5 rounded-sm font-label text-label-sm transition-all"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="6.5" r="2.6" />
                  <circle cx="6.5" cy="16.5" r="2.6" />
                  <circle cx="17.5" cy="16.5" r="2.6" />
                </svg>
                <span>{t.allMyGroups}</span>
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
              <Calendar
                className="w-4 h-4 text-light-primary"
                aria-hidden="true"
              />
            </div>

            <div className="em-glass-card border border-light-outline-variant/75 rounded-sm p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between pb-gutter-xs border-b border-light-outline-variant">
                <span className="font-label text-label-md text-light-on-surface">
                  {calendarMonth === "feb" ? t.calendarMonthFeb : t.calendarMonthMay}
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
                    {t.calendarShortFeb}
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
                    {t.calendarShortMay}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 text-center text-label-sm font-label text-light-on-surface-variant pt-0.5">
                <span>{t.weekdayMon}</span>
                <span>{t.weekdayTue}</span>
                <span>{t.weekdayWed}</span>
                <span>{t.weekdayThu}</span>
                <span>{t.weekdayFri}</span>
                <span>{t.weekdaySat}</span>
                <span>{t.weekdaySun}</span>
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
                    <span
                      key={`p-${d}`}
                      className="py-1 text-light-on-surface-variant/35"
                    >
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
                  {t.calendarEvaluation}
                </span>
              </div>
            </div>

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
                    <span className={`font-mono text-mono-sm ${d.tagColor}`}>
                      {d.tag}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {d.time}
                    </span>
                  </div>
                  <span className="font-label text-label-md text-light-on-surface">
                    {d.date}
                  </span>
                  <span className="text-body-sm text-light-on-surface-variant">
                    {d.detail}
                  </span>
                </article>
              ))}
            </div>
          </section>
        </aside>
      </div>

      {/* YAPAY ZEKA TAM PROJE ÖNİZLEME ARA PANELİ (#draft-review-modal) */}
      {reviewModalOpen && generatedFullProject && previewDraft && (
        <div
          id="draft-review-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-draft-title"
          className="fixed inset-0 z-40 bg-light-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <article className="w-full max-w-[920px] max-h-[90vh] bg-light-surface-container-lowest border-2 border-light-primary rounded-sm flex flex-col shadow-2xl overflow-hidden">
            {/* Üst Başlık */}
            <header className="px-4 sm:px-6 py-4 bg-light-surface-container-low border-b border-light-outline-variant flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center shrink-0 mt-0.5">
                  <FileCheck2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-mono text-[11px] text-light-secondary font-bold uppercase">
                    YAPAY ZEKA TAM PROJE ARA PANELİ · TÜM 10 RESMÎ AB FORMU ADIMI ÜRETİLDİ ({generatedFullProject.modeLabel})
                  </span>
                  <h2
                    id="modal-draft-title"
                    className="font-headline text-title-lg text-light-on-surface"
                  >
                    {previewDraft.title}
                  </h2>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">
                    EN: {previewDraft.titleEn} · Kısaltma: {previewDraft.acronym} · Kaynak: {generatedFullProject.source}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                aria-label="Ara paneli kapat"
                className="w-8 h-8 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary hover:text-light-primary flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            {/* Özet Kartları + 10 Resmî Başvuru Adımı Tam Önizlemesi */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
                  <span className="text-[11px] text-light-on-surface-variant">
                    Eylem &amp; Çağrı
                  </span>
                  <strong className="font-mono text-mono-sm text-light-primary">
                    {previewDraft.actionCode} · {previewDraft.callYear} ({previewDraft.callRound})
                  </strong>
                </div>
                <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
                  <span className="text-[11px] text-light-on-surface-variant">
                    Süre &amp; Ulusal Ajans
                  </span>
                  <strong className="font-mono text-mono-sm text-light-on-surface">
                    {previewDraft.durationMonths} Ay · {previewDraft.nationalAgencyCode}
                  </strong>
                </div>
                <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
                  <span className="text-[11px] text-light-on-surface-variant">
                    Bütçe Modeli
                  </span>
                  <strong className="font-mono text-mono-sm text-light-secondary">
                    {previewBudgetEur.toLocaleString("tr-TR")} EUR
                  </strong>
                </div>
                <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
                  <span className="text-[11px] text-light-on-surface-variant">
                    Konsorsiyum / Ortaklar
                  </span>
                  <strong className="font-mono text-mono-sm text-light-tertiary">
                    {previewDraft.partners.length} Kurum (
                    {previewDraft.partners.map((p) => p.countryIso2).join("·")})
                  </strong>
                </div>
              </div>

              {generatedFullProject.expertPanelReport && (
                <details
                  open
                  className="rounded-sm border border-emerald-500/40 bg-emerald-50/50 text-[12px] text-emerald-950"
                >
                  <summary className="cursor-pointer list-none px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 select-none">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <strong className="font-label text-[13px] text-emerald-950">
                        10 Uzmanlı Değerlendirme &amp; Onay Raporu
                      </strong>
                      <span className="px-2 py-0.5 rounded-sm bg-white border border-emerald-500/35 text-[11px] font-medium text-emerald-900">
                        {generatedFullProject.expertPanelReport.ideaSource === "user_idea"
                          ? "Kullanıcı Fikri"
                          : "YZ Fikri"}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-sm bg-emerald-700 text-white">
                      {generatedFullProject.expertPanelReport.averageScoreBefore} →{" "}
                      {generatedFullProject.expertPanelReport.finalScore}/100
                      {typeof generatedFullProject.expertPanelReport.charUtilizationPct === "number"
                        ? ` · ~%${generatedFullProject.expertPanelReport.charUtilizationPct} doluluk`
                        : ""}{" "}
                      · {generatedFullProject.expertPanelReport.approved ? "Onaylandı" : "Revizyon"}
                    </span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 border-t border-emerald-500/25 flex flex-col gap-2">
                    <p className="text-[11px] text-emerald-900/85">
                      {generatedFullProject.expertPanelReport.finalApprovalNoteTr}{" "}
                      (Not: Uzman rolleri şeffaf yapay zekâ değerlendirme rolleridir.)
                    </p>
                    <ol className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                      {generatedFullProject.expertPanelReport.steps.map((step) => (
                        <li
                          key={step.stepNumber}
                          className="p-2 rounded-sm bg-white border border-emerald-500/25 flex flex-col gap-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[11.5px] text-light-on-surface">
                              {step.stepNumber}. {step.expertRoleTitle}
                            </span>
                            <span className="font-mono text-[10.5px] text-emerald-800 shrink-0">
                              {step.scoreBefore}→{step.scoreAfter}
                            </span>
                          </div>
                          <p className="text-[11px] text-light-on-surface-variant leading-snug">
                            <strong>Tespit:</strong> {step.critiqueTr}
                          </p>
                          <p className="text-[11px] text-emerald-950 leading-snug">
                            <strong>Geliştirme:</strong> {step.improvementAppliedTr}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>
                </details>
              )}

              {generatedFullProject.assumptions.length > 0 && (
                <div className="p-3 rounded-sm bg-amber-50/75 border border-amber-500/40 text-[12px] text-amber-950 flex flex-col gap-1">
                  <strong>Üretim Notları &amp; Doğrulama İlkeleri:</strong>
                  <ul className="list-disc list-inside flex flex-col gap-0.5">
                    {generatedFullProject.assumptions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 10 Resmî Adımın Tamamı (Her Birinde "i" Aşama & Örnek Senaryo Butonu İle) */}
              <div className="flex flex-col gap-3">
                {previewSteps.map((st) => (
                  <section
                    key={st.key}
                    className="p-3.5 rounded-sm border border-light-primary-container bg-light-surface-container-low/35 flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-light-outline-variant">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-label text-label-md text-light-primary">
                          {st.titleTr}
                        </span>
                        <span className="font-mono text-[11px] text-light-on-surface-variant">
                          (AB Webform: {st.portalSectionEn})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <InfoCircleButton
                          label={st.titleTr}
                          onClick={(el) => openStepExample(st.key, el)}
                        />
                        <button
                          type="button"
                          disabled={Boolean(regeneratingSectionKey)}
                          onClick={() => handleRegenerateSingleSection(st.key)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-light-secondary/60 bg-white text-light-secondary hover:bg-light-secondary-container/40 text-[11px] font-label disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`w-3 h-3 ${
                              regeneratingSectionKey === st.key ? "animate-spin" : ""
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {regeneratingSectionKey === st.key
                              ? "Yenileniyor…"
                              : "Bu Bölümü Yeniden Üret"}
                          </span>
                        </button>
                      </div>
                    </div>

                    {st.key === "call_context" && (
                      <div className="text-body-sm text-light-on-surface grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <span>
                          <strong>Project title:</strong> {previewDraft.title}
                        </span>
                        <span>
                          <strong>Project title in English:</strong> {previewDraft.titleEn}
                        </span>
                        <span>
                          <strong>Eylem &amp; Tür:</strong>{" "}
                          {!isKa1MobilityAction(previewDraft.actionCode) && previewDraft.acronym
                            ? `${previewDraft.acronym} · `
                            : ""}
                          {previewDraft.actionCode} ({previewDraft.callYear} {previewDraft.callRound})
                          {isKa1MobilityAction(previewDraft.actionCode) &&
                            ` · ${
                              previewDraft.ka1ProjectType === "mobility_consortium_coordinator"
                                ? "Mobility consortium coordinator"
                                : "Individual organisation"
                            }`}
                        </span>
                        <span>
                          <strong>Başvuru Sahibi &amp; OID:</strong>{" "}
                          {previewDraft.partners[0]?.orgName || profile.institutionName} ({previewDraft.partners[0]?.oid || profile.oid})
                        </span>
                        <span>
                          <strong>Başlangıç &amp; Süre:</strong>{" "}
                          {previewDraft.startDate} · {previewDraft.durationMonths} Ay ({previewDraft.nationalAgencyCode})
                        </span>
                        <span>
                          <strong>Hedef Yaş &amp; Dil:</strong>{" "}
                          {previewDraft.targetAgeGroup} ·{" "}
                          {previewDraft.applicationLanguage}
                        </span>
                        <span className="sm:col-span-2">
                          <strong>Öncelikler / Topics:</strong>{" "}
                          {previewDraft.selectedTopics?.length > 0
                            ? previewDraft.selectedTopics.join(", ")
                            : previewDraft.priorityTheme}
                        </span>
                        {previewDraft.actionCode === "KA121-VET" && (
                          <span className="sm:col-span-2">
                            <strong>KA120-VET Akreditasyon:</strong>{" "}
                            {previewDraft.accreditationCode}
                          </span>
                        )}
                      </div>
                    )}

                    {st.key === "needs_target_groups" &&
                      (isKa1MobilityAction(previewDraft.actionCode) ? (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5">
                          <p>
                            <strong>Type of organisation:</strong>{" "}
                            {previewDraft.backgroundProfile.organisationType} · Public body:{" "}
                            {previewDraft.backgroundProfile.isPublicBody ? "Yes" : "No"} · Non-profit:{" "}
                            {previewDraft.backgroundProfile.isNonProfit ? "Yes" : "No"}
                          </p>
                          <p>
                            <strong>i. Ana faaliyetler ve programlar:</strong>{" "}
                            {previewDraft.backgroundProfile.mainActivitiesAndProgrammes}
                          </p>
                          <p>
                            <strong>ii. Öğrenici profilleri ve daha az imkânlılar:</strong>{" "}
                            {previewDraft.backgroundProfile.learnerProfilesAndFewerOpportunities}
                          </p>
                          <p className="font-mono text-[12px] text-light-primary">
                            iii. Deneyim: {previewDraft.backgroundProfile.yearsOfExperience} yıl · Learners:{" "}
                            {previewDraft.backgroundProfile.numberOfLearners} · Teaching staff:{" "}
                            {previewDraft.backgroundProfile.numberOfTeachingStaff} · Non-teaching:{" "}
                            {previewDraft.backgroundProfile.numberOfNonTeachingStaff}
                          </p>
                        </div>
                      ) : (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5">
                          <p>
                            <strong>Kurum Profili &amp; Deneyim:</strong>{" "}
                            {previewDraft.applicantProfileAndExperience}
                          </p>
                          <p className="whitespace-pre-line">
                            <strong>İhtiyaç Analizi:</strong>{" "}
                            {previewDraft.needsAnalysis}
                          </p>
                          <p>
                            <strong>Dayanak Kanıt (Baseline):</strong>{" "}
                            {previewDraft.evidenceBaseline}
                          </p>
                          <p>
                            <strong>Hedef Grup &amp; Katılımcılar:</strong>{" "}
                            {previewDraft.participantProfile}
                          </p>
                          <p>
                            <strong>Engeller &amp; Kapsayıcılık Desteği:</strong>{" "}
                            {previewDraft.barriersAndInclusion}
                          </p>
                          {previewDraft.consultedStakeholders && (
                            <p>
                              <strong>Danışılan Paydaşlar:</strong>{" "}
                              {previewDraft.consultedStakeholders}
                            </p>
                          )}
                        </div>
                      ))}

                    {st.key === "relevance_eu_value" &&
                      (isKa1MobilityAction(previewDraft.actionCode) ? (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-2">
                          <p className="whitespace-pre-line">
                            <strong>Needs &amp; challenges:</strong>{" "}
                            {previewDraft.needsAnalysis}
                          </p>
                          <div className="flex flex-col gap-1.5">
                            {previewDraft.objectiveItems.map((obj, idx) => (
                              <div
                                key={obj.id}
                                className="p-2.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-[12px]"
                              >
                                <strong className="text-light-primary block">
                                  Objective {idx + 1}: {obj.title}
                                </strong>
                                <span>
                                  <strong>Explanation:</strong> {obj.explanation}
                                </span>
                                <span className="block">
                                  <strong>Measuring success:</strong>{" "}
                                  {obj.measuringSuccess}
                                </span>
                              </div>
                            ))}
                          </div>
                          <p className="text-[12px]">
                            <strong>Topics ({previewDraft.selectedTopics.length}/3):</strong>{" "}
                            {previewDraft.selectedTopics.join(" · ")}
                          </p>
                        </div>
                      ) : (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5">
                          <p>
                            <strong>Öncelik Uyumu ({previewDraft.priorityTheme}):</strong>{" "}
                            {previewDraft.priorityAlignment}
                          </p>
                          <p>
                            <strong>Avrupa Katma Değeri:</strong>{" "}
                            {previewDraft.europeanAddedValue}
                          </p>
                        </div>
                      ))}

                    {st.key === "summary_smart_objectives" && (
                      <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px]">
                          <div className="p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                            <strong>i. Background (TR):</strong>{" "}
                            {previewDraft.summaryParts.backgroundTr || previewDraft.summary}
                          </div>
                          <div className="p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                            <strong>i. Background (EN):</strong>{" "}
                            {previewDraft.summaryParts.backgroundEn || previewDraft.summaryEn}
                          </div>
                          <div className="p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                            <strong>ii. Objectives (TR):</strong>{" "}
                            {previewDraft.summaryParts.objectivesTr || previewDraft.objectives}
                          </div>
                          <div className="p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                            <strong>ii. Objectives (EN):</strong>{" "}
                            {previewDraft.summaryParts.objectivesEn}
                          </div>
                          <div className="p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                            <strong>iii. Results (TR):</strong>{" "}
                            {previewDraft.summaryParts.resultsTr}
                          </div>
                          <div className="p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                            <strong>iii. Results (EN):</strong>{" "}
                            {previewDraft.summaryParts.resultsEn}
                          </div>
                        </div>
                      </div>
                    )}

                    {st.key === "partnership_tasks" &&
                      (isKa1MobilityAction(previewDraft.actionCode) ? (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5">
                          <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-[12px]">
                            <strong>
                              Applicant Organisation: {previewDraft.partners[0]?.orgName} ({previewDraft.partners[0]?.countryIso2})
                            </strong>{" "}
                            · <span className="font-mono">OID: {previewDraft.partners[0]?.oid}</span>
                          </div>
                          <p className="text-[12px]">
                            <strong>Supporting organisations (non-hosting):</strong>{" "}
                            {previewDraft.hasSupportingOrganisations ? "Yes" : "No"}
                            {previewDraft.hasSupportingOrganisations && previewDraft.supportingOrganisationsNote
                              ? ` — ${previewDraft.supportingOrganisationsNote}`
                              : " (Resmî KA122 kuralı gereği ev sahibi kurumlar bu bölüme eklenmez.)"}
                          </p>
                        </div>
                      ) : (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-2">
                          <div className="flex flex-col gap-1">
                            {previewDraft.partners.map((p) => (
                              <div
                                key={p.id}
                                className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-[12px]"
                              >
                                <strong>
                                  {p.orgName} ({p.countryIso2}, {p.city})
                                </strong>{" "}
                                · <span className="font-mono">OID: {p.oid}</span> —{" "}
                                {p.assignedResponsibility}
                              </div>
                            ))}
                          </div>
                          <p>
                            <strong>Eşgüdüm &amp; Karar Alma:</strong>{" "}
                            {previewDraft.cooperationGovernance}
                          </p>
                        </div>
                      ))}

                    {st.key === "activities_work_packages" &&
                      (isKa1MobilityAction(previewDraft.actionCode) ? (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-2">
                          {previewDraft.mobilityFlows.map((flow) => (
                            <div
                              key={flow.id}
                              className="p-2.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-[12px] flex flex-col gap-1"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <strong className="font-mono text-light-primary">
                                  {flow.flowCode} · {flow.activityType} → {flow.destinationCountryIso2}
                                </strong>
                                <span className="font-mono text-[11px]">
                                  {flow.participantsCount} pax · {flow.durationDays} gün
                                  {flow.greenTravel ? " · Green travel" : ""}
                                </span>
                              </div>
                              <span><strong>i. İçerik:</strong> {flow.plannedContentAndProfiles}</span>
                              <span><strong>ii. Çıktılar:</strong> {flow.expectedLearningOutcomes}</span>
                              <span><strong>iii. Değerlendirme:</strong> {flow.learningOutcomesEvaluation}</span>
                              <span><strong>iv. Hedef Bağlantısı:</strong> {flow.linkedObjectiveIds.join(", ")}</span>
                              <span><strong>v. Ev Sahibi Bulma:</strong> {flow.hostingOrgSearchAndProfile}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-2">
                          <p>{previewDraft.activitiesAndMethodology}</p>
                          <div className="flex flex-col gap-1">
                            {previewDraft.workPackages.map((w) => (
                              <div
                                key={w.id}
                                className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-[12px] flex flex-col gap-0.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <strong>
                                    {w.code}: {w.title}
                                  </strong>
                                  <span className="font-mono text-[11px] text-light-primary shrink-0">
                                    Ay {w.startMonth}–{w.endMonth} · Lider:{" "}
                                    {w.leadCountryIso2} · %{w.allocatedSharePercent}
                                  </span>
                                </div>
                                <span className="text-light-on-surface-variant">
                                  Çıktı &amp; Gösterge: {w.indicators}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                    {st.key === "budget_mobility" && (() => {
                      const ka1Official = isKa1MobilityAction(previewDraft.actionCode)
                        ? calculateKa1OfficialBudgetBreakdown(previewDraft)
                        : null;
                      return (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-2">
                          {ka1Official ? (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[12px]">
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                                <span className="text-light-on-surface-variant block">Organisational support</span>
                                <strong className="font-mono">{ka1Official.organisationalSupportEur.toLocaleString("tr-TR")} EUR</strong>
                              </div>
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                                <span className="text-light-on-surface-variant block">Travel</span>
                                <strong className="font-mono">{ka1Official.travelEur.toLocaleString("tr-TR")} EUR</strong>
                              </div>
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                                <span className="text-light-on-surface-variant block">Individual support</span>
                                <strong className="font-mono">{ka1Official.individualSupportEur.toLocaleString("tr-TR")} EUR</strong>
                              </div>
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                                <span className="text-light-on-surface-variant block">Course fees</span>
                                <strong className="font-mono">{ka1Official.courseFeesEur.toLocaleString("tr-TR")} EUR</strong>
                              </div>
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                                <span className="text-light-on-surface-variant block">Linguistic support</span>
                                <strong className="font-mono">{ka1Official.linguisticSupportEur.toLocaleString("tr-TR")} EUR</strong>
                              </div>
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                                <span className="text-light-on-surface-variant block">Preparatory visits</span>
                                <strong className="font-mono">{ka1Official.preparatoryVisitsEur.toLocaleString("tr-TR")} EUR</strong>
                              </div>
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                                <span className="text-light-on-surface-variant block">Inclusion &amp; Exceptional</span>
                                <strong className="font-mono">{(ka1Official.inclusionSupportOrgsEur + ka1Official.inclusionSupportParticipantsEur + ka1Official.exceptionalCostsEur).toLocaleString("tr-TR")} EUR</strong>
                              </div>
                              <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-primary/40">
                                <span className="text-light-on-surface-variant block">Total Grant</span>
                                <strong className="font-mono text-light-primary">{ka1Official.totalEur.toLocaleString("tr-TR")} EUR</strong>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[12px]">
                              {previewDraft.workPackages.map((wp) => (
                                <div
                                  key={wp.id}
                                  className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant"
                                >
                                  <span className="text-light-on-surface-variant block">
                                    {wp.code} (%{wp.allocatedSharePercent})
                                  </span>
                                  <strong className="font-mono">
                                    {Math.round(
                                      (previewDraft.selectedLumpSumEur *
                                        wp.allocatedSharePercent) /
                                        100
                                    ).toLocaleString("tr-TR")}{" "}
                                    EUR
                                  </strong>
                                </div>
                              ))}
                            </div>
                          )}
                          <p>
                            <strong>
                              Toplam Bütçe ({(ka1Official ? ka1Official.totalEur : previewBudgetEur).toLocaleString("tr-TR")}{" "}
                              EUR):
                            </strong>{" "}
                            {previewDraft.budgetJustification}
                          </p>
                        </div>
                      );
                    })()}

                    {st.key === "impact_dissemination" &&
                      (isKa1MobilityAction(previewDraft.actionCode) ? (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5 text-[12px]">
                          <p><strong>1. Basic principles:</strong> {previewDraft.followUp.basicPrinciplesContribution}</p>
                          <p><strong>2. Project team &amp; tasks (isim yazılmadan):</strong> {previewDraft.followUp.projectTeamAndDivisionOfTasks}</p>
                          <p><strong>3. Integration into regular work:</strong> {previewDraft.followUp.integrationIntoRegularWork}</p>
                          <p><strong>4.i Share within organisation:</strong> {previewDraft.followUp.shareWithinOrganisation}</p>
                          <p><strong>4.ii Share with other orgs &amp; public:</strong> {previewDraft.followUp.shareWithOtherOrgsAndPublic}</p>
                          <p><strong>4.iii Acknowledge EU funding:</strong> {previewDraft.followUp.publiclyAcknowledgeEuFunding}</p>
                        </div>
                      ) : (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5">
                          <p>
                            <strong>Değerlendirme &amp; Europass Tanınma:</strong>{" "}
                            {previewDraft.evaluationRecognition}
                          </p>
                          <p>
                            <strong>Yaygınlaştırma &amp; Açık Erişim (OER):</strong>{" "}
                            {previewDraft.disseminationPlan}
                          </p>
                          <p>
                            <strong>Hibe Sonrası Sürdürülebilirlik:</strong>{" "}
                            {previewDraft.sustainabilityPlan}
                          </p>
                        </div>
                      ))}

                    {st.key === "risk_safety_inclusion" &&
                      (isKa1MobilityAction(previewDraft.actionCode) ? (
                        <div className="text-[12px] text-light-on-surface flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>I have read and understood the Erasmus quality standards ({previewDraft.qualityStandardsReadConfirmed ? "Onaylandı" : "Bekliyor"})</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>I agree these quality standards are evaluation criteria at final report stage ({previewDraft.qualityStandardsEvaluationAgreed ? "Onaylandı" : "Bekliyor"})</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-body-sm text-light-on-surface flex flex-col gap-1.5">
                          <p>
                            <strong>Risk Yönetimi:</strong>{" "}
                            {previewDraft.riskMitigation}
                          </p>
                          <p>
                            <strong>Katılımcı Güvenliği (Safeguarding) &amp; GDPR:</strong>{" "}
                            {previewDraft.safeguardingAndDataProtection}
                          </p>
                          <p>
                            <strong>Yeşil Seyahat &amp; Dijital Uygulamalar:</strong>{" "}
                            {previewDraft.greenAndDigitalPractices}
                          </p>
                        </div>
                      ))}

                    {st.key === "checklist_consolidation" && (
                      <div className="text-body-sm text-light-on-surface flex flex-col gap-2">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[12px]">
                          <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Declaration on Honour ({previewDraft.annexChecklist.declaration_on_honour ? "Hazır" : "Bekliyor"})</span>
                          </div>
                          <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>
                              Application conditions (
                              {
                                Object.values(previewDraft.applicationConditions).filter(Boolean).length
                              }
                              /7)
                            </span>
                          </div>
                          <div className="px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>
                              Pre-submission checklist (
                              {
                                Object.values(previewDraft.preSubmissionChecklist).filter(Boolean).length
                              }
                              /5)
                            </span>
                          </div>
                        </div>
                        <p className="text-[12px] text-light-on-surface-variant">
                          Projenin tüm 10 resmî AB Webform adımı üretildi ve otomatik olarak çalışma alanınıza kaydedildi. İsterseniz Geliştirme Alanı&apos;na geçerek her bölümü adım adım inceleyebilir, düzenleyebilir ve JSON/MD/TXT dışa aktarabilirsiniz.
                        </p>
                      </div>
                    )}
                  </section>
                ))}
              </div>
            </div>

            {/* Alt Aksiyon Çubuğu: Düzenleme Ayrı Sayfaya (/gelistirme) Yönlendirilir */}
            <footer className="px-4 sm:px-6 py-3.5 bg-light-surface-container-low border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-error font-label text-label-md"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>{t.closeLabel}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {extBridgeStatus && (
                  <span className="text-[11px] font-label text-light-on-surface-variant">
                    {extBridgeStatus}
                  </span>
                )}
                {previewDraft && (
                  <button
                    type="button"
                    onClick={() => setShareModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-primary text-light-primary bg-white hover:bg-light-primary/5 font-label text-label-md"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Projeye Dahil Et</span>
                  </button>
                )}
                {previewDraft && (
                  <button
                    type="button"
                    onClick={async () => {
                      const env = buildEuWebformExportEnvelope(previewDraft);
                      const res = await sendEnvelopeToEuExtension(env);
                      if (res.delivered) {
                        setExtBridgeStatus("Eklentiye aktarıldı ✓");
                      } else {
                        triggerEnvelopeJsonDownload(env);
                        setExtBridgeStatus(
                          "Eklenti algılanmadı; .json indirildi"
                        );
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm bg-emerald-700 text-white hover:bg-emerald-800 font-label text-label-md"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Eklentiye Aktar</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={handleGenerateWithAi}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-secondary text-light-secondary bg-light-surface-container-lowest hover:bg-light-secondary-container/40 font-label text-label-md disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${aiGenerating ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>
                    {aiGenerating
                      ? t.generatingFullProjectBtn
                      : "Bütün Projeyi Yeniden Üret"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAcceptAndOpenEditor("manual", "call_context")}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-md transition-colors"
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                  <span>Düzenleme / Geliştirme Sayfasına Git</span>
                </button>
              </div>
            </footer>
          </article>
        </div>
      )}

      {/* ARA PANELLER: Projelerim / Tüm Arkadaşlarım / Proje Gruplarım / Örnek Taslaklar */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 bg-light-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <article className="w-full max-w-[560px] bg-light-surface-container-lowest border-2 border-light-primary rounded-sm p-gutter-lg shadow-2xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2 pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex flex-col">
                <span className="font-mono text-mono-sm text-light-primary uppercase">
                  {activeModal === "friends"
                    ? `Ara Panel · ${colleagues.length} Kişi`
                    : `Ara Panel · ${allGroups.length} Proje Grubu`}
                </span>
                <h3 className="font-headline text-title-md text-light-on-surface">
                  {activeModal === "friends"
                    ? t.allFriends
                    : t.myProjectGroups}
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
                    className="flex items-center justify-between gap-2 p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant"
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
                      <button
                        type="button"
                        onClick={() =>
                          handleAddParticipant({
                            name: c.name,
                            country: c.countryIso2,
                            role: "Teacher / Öğretmen",
                          })
                        }
                        className="px-2 py-1 rounded-sm bg-light-primary/10 text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-[11px] transition-colors"
                      >
                        + Katılımcı
                      </button>
                      <Link
                        href="/mesajlar"
                        onClick={() => setActiveModal(null)}
                        className="font-label text-label-sm text-light-tertiary hover:underline"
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
                  <button
                    key={g.title}
                    type="button"
                    onClick={() => handleOpenGroupInEditor(g)}
                    className={`text-left p-3 rounded-sm bg-light-surface-container-low border hover:border-light-primary flex flex-col gap-1 transition-colors ${
                      g.highlight
                        ? "border-light-primary/50"
                        : "border-light-outline-variant"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-label text-label-md text-light-on-surface">
                        {g.title}
                      </span>
                      <span className={`font-mono text-mono-sm ${g.codeColor}`}>
                        {g.fullCode} · Düzenle →
                      </span>
                    </div>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {g.detailLine}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </article>
        </div>
      )}

      {/* Her Aşamada "i" Yan Rehber ve Örnek Senaryo Paneli (z-50 -> modal üstünde de açılır!) */}
      <StepExampleDrawer
        open={exampleDrawerKey !== null}
        stepKey={exampleDrawerKey}
        actionCode={
          previewDraft && reviewModalOpen
            ? previewDraft.actionCode
            : draft.actionCode
        }
        callYear={
          previewDraft && reviewModalOpen
            ? previewDraft.callYear
            : draft.callYear
        }
        triggerRef={exampleTriggerRef}
        onClose={() => setExampleDrawerKey(null)}
      />

      <FriendsAndGroupsModal
        open={socialModalOpen}
        initialMode={socialModalMode}
        onClose={() => setSocialModalOpen(false)}
        currentUserName={profile.coordinatorName || "Koordinatör"}
        currentUserInstitution={profile.institutionName || "Kurum"}
        currentUserCountry={profile.countryIso2 || "TR"}
        colleagues={colleagues}
        onInviteColleague={inviteColleague}
        onAcceptColleague={acceptColleagueInvite}
        onRemoveColleague={declineOrRemoveColleague}
        myGroups={allGroups}
        onJoinGroup={(grp) =>
          setCustomGroups((prev) =>
            prev.some((p) => p.code === grp.code) ? prev : [grp, ...prev]
          )
        }
        onUpdateGroup={(updated) =>
          setCustomGroups((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
        }
        onLeaveGroup={(id) =>
          setCustomGroups((prev) => prev.filter((p) => p.id !== id))
        }
        onCreateGroup={(grp) => setCustomGroups((prev) => [grp, ...prev])}
        onJoinRoomCode={(code) => joinCollaborativeRoom(code)}
        onOpenGroupInEditor={(grp) => {
          setSocialModalOpen(false);
          const match = WELCOME_PROJECT_GROUPS.find(
            (w) => w.title === grp.title
          );
          if (match) {
            handleOpenGroupInEditor(match);
          } else {
            resetDraftToTemplate(grp.actionCode, 2027);
            updateDraft({ title: grp.title });
            router.push("/gelistirme?mode=manual");
          }
        }}
      />

      <ProjectShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        draft={previewDraft ?? draft}
        ownerName={profile.coordinatorName || profile.institutionName || "Proje Sahibi"}
        ownerEmail={profile.coordinatorEmail}
      />
    </AppShell>
  );
}
