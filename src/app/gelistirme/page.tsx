"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileUp,
  FolderKanban,
  GraduationCap,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ActiveVariantBanner } from "@/components/erasmus/ActiveVariantBanner";
import { ProjectShareModal } from "@/components/collaboration/ProjectShareModal";
import { MentorDirectoryModal } from "@/components/mentors/MentorDirectoryModal";
import { formatFeeEur, useAssignedMentors } from "@/lib/mentors/mentor-data";
import {
  ProjectImportMeta,
  ProjectImportModal,
} from "@/components/erasmus/ProjectImportModal";
import { ManualFormEditor } from "@/components/erasmus/ManualFormEditor";
import { AiProposalBuilder } from "@/components/erasmus/AiProposalBuilder";
import { StepExampleDrawer } from "@/components/erasmus/StepExampleDrawer";
import {
  BubbleRecipientOption,
  StepNoteBubbleItem,
  isBubbleVisibleToUser,
  loadStoredBubbles,
  parseCommentToBubble,
  saveStoredBubbles,
  subscribeBubblesChannel,
} from "@/components/erasmus/StepNoteBubble";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  ProjectPreparationDraft,
  createEmptyDraftDefaults,
  normalizeProjectDraft,
} from "@/lib/erasmus/consistency";
import {
  ALL_FORM_SECTION_KEYS,
  ExampleTargetKey,
  FormSectionKey,
  evaluateStepCompleteness,
} from "@/lib/erasmus/form-workflow";
import { ActionCode, CallYear, getActionRuleSpec } from "@/lib/erasmus/rules";
import { getUiStrings } from "@/lib/i18n/translations";
import type { ProjectReviewResult } from "@/app/api/ai/review-project/route";

type WorkspaceTab =
  | "manual_form"
  | "ai_builder"
  | "canvas"
  | "ai_review"
  | "tasks_calendar"
  | "versions_approvals";

type SharedRoleLocal = "viewer" | "commenter" | "editor";
interface ProjectInviteLocal {
  id: string;
  projectId: string;
  projectTitle: string;
  actionCode: ActionCode;
  callYear: CallYear;
  inviterUid: string;
  inviterName: string;
  inviterInstitution: string;
  inviterCountry: string;
  recipientUid: string;
  recipientName: string;
  role: SharedRoleLocal;
  status: "pending" | "accepted" | "declined";
  updatedAtLabel: string;
}
interface CollabGelistirmeExt {
  incomingProjectInvites: ProjectInviteLocal[];
  acceptedSharedProjects: ProjectInviteLocal[];
  activeRoomMyRole: "owner" | SharedRoleLocal;
  respondToProjectInvite: (
    projectId: string,
    decision: "accepted" | "declined"
  ) => Promise<{ ok: boolean; reason?: string }>;
}

function formatSharedRoleTr(role: SharedRoleLocal): string {
  if (role === "editor") return "Düzenleyici";
  if (role === "commenter") return "Yorumcu";
  return "Okuyucu";
}

const ManualFormEditorWithSignal = ManualFormEditor as React.ComponentType<
  React.ComponentProps<typeof ManualFormEditor> & {
    openBubblesSignal?: number;
  }
>;

export default function CoDevelopmentPage() {
  const {
    locale,
    profile,
    draft,
    updateDraft,
    duplicateDraft,
    clearDraftToBlank,
    tasks,
    toggleTask,
    addTask,
    comments,
    addComment,
    versions,
    saveVersionSnapshot,
    restoreVersionSnapshot,
    activeRoomCode,
    joinCollaborativeRoom,
    colleagues,
    directoryUsers,
    incomingProjectInvites = [],
    acceptedSharedProjects = [],
    activeRoomMyRole = "owner",
    respondToProjectInvite,
  } = useErasMoveL() as ReturnType<typeof useErasMoveL> &
    Partial<CollabGelistirmeExt>;
  const t = getUiStrings(locale);

  const isReadOnlyViewer = activeRoomMyRole === "viewer";
  const [busyInviteProjectId, setBusyInviteProjectId] = useState<string | null>(
    null
  );

  const currentUserName = profile.coordinatorName?.trim() || "Koordinatör";
  const projectKey = activeRoomCode || "default";

  // Adım içi düzenleme önerisi & mesaj baloncukları
  const [noteBubbles, setNoteBubbles] = useState<StepNoteBubbleItem[]>([]);

  useEffect(() => {
    setNoteBubbles(loadStoredBubbles());
    return subscribeBubblesChannel((items) => setNoteBubbles(items));
  }, []);

  // Uzaktan Firestore comments üzerinden gelen [BALONCUK] etiketli notları birleştir
  useEffect(() => {
    if (!comments.length) return;
    setNoteBubbles((prev) => {
      let changed = false;
      const next = [...prev];
      for (const cm of comments) {
        const parsed = parseCommentToBubble(
          cm.id,
          projectKey,
          cm.author,
          cm.countryIso2,
          cm.sectionLabel,
          cm.text,
          cm.createdAt,
          "call_context"
        );
        if (!parsed) continue;
        const alreadyExists = next.some(
          (item) =>
            item.id === parsed.id ||
            (item.projectKey === parsed.projectKey &&
              item.stepKey === parsed.stepKey &&
              item.authorName.trim().toLowerCase() ===
                parsed.authorName.trim().toLowerCase() &&
              item.text.trim() === parsed.text.trim())
        );
        if (!alreadyExists) {
          next.unshift(parsed);
          changed = true;
        }
      }
      if (changed) {
        saveStoredBubbles(next);
        return next;
      }
      return prev;
    });
  }, [comments, projectKey]);

  const noteRecipients = useMemo<BubbleRecipientOption[]>(() => {
    const me = currentUserName.trim().toLowerCase();
    const seen = new Set<string>();
    const list: BubbleRecipientOption[] = [];

    for (const c of colleagues) {
      const cleanName = c.name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || key === me || seen.has(key)) continue;
      seen.add(key);
      list.push({
        id: c.id,
        name: cleanName,
        subtitle: [c.countryIso2, c.institution || c.roleTitle]
          .filter(Boolean)
          .join(" · "),
      });
    }

    for (const u of directoryUsers) {
      const cleanName = u.displayName.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || key === me || seen.has(key)) continue;
      seen.add(key);
      list.push({
        id: u.uid,
        name: cleanName,
        subtitle: [u.countryIso2, u.institutionName].filter(Boolean).join(" · "),
      });
    }

    return list;
  }, [colleagues, directoryUsers, currentUserName]);

  const visibleNoteBubbles = useMemo(
    () =>
      noteBubbles.filter((b) =>
        isBubbleVisibleToUser(b, projectKey, currentUserName)
      ),
    [noteBubbles, projectKey, currentUserName]
  );

  const visibleComments = useMemo(() => {
    const me = currentUserName.trim().toLowerCase();
    return comments
      .map((cm) => {
        const parsedBubble = parseCommentToBubble(
          cm.id,
          projectKey,
          cm.author,
          cm.countryIso2,
          cm.sectionLabel,
          cm.text,
          cm.createdAt,
          "call_context"
        );
        return { cm, parsedBubble };
      })
      .filter(({ parsedBubble }) => {
        if (!parsedBubble) return true;
        if (!isBubbleVisibleToUser(parsedBubble, projectKey, currentUserName)) {
          return false;
        }
        const matchedLocal = noteBubbles.find(
          (b) =>
            b.id === parsedBubble.id ||
            (b.projectKey === parsedBubble.projectKey &&
              b.stepKey === parsedBubble.stepKey &&
              b.authorName.trim().toLowerCase() ===
                parsedBubble.authorName.trim().toLowerCase() &&
              b.text.trim() === parsedBubble.text.trim())
        );
        if (
          matchedLocal &&
          (matchedLocal.dismissedBy || []).some(
            (n) => n.trim().toLowerCase() === me
          )
        ) {
          return false;
        }
        return true;
      });
  }, [comments, noteBubbles, projectKey, currentUserName]);

  const handleCreateNoteBubble = (
    stepKey: FormSectionKey,
    stepLabel: string,
    targetUserName: string | null,
    text: string
  ) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const item: StepNoteBubbleItem = {
      id: `nb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      projectKey,
      stepKey,
      stepLabel,
      authorName: currentUserName,
      authorCountry: profile.countryIso2 || "TR",
      targetUserName,
      text,
      createdAtLabel: `Bugün ${hh}:${mm}`,
      readBy: [],
      dismissedBy: [],
    };
    setNoteBubbles((prev) => {
      const next = [item, ...prev];
      saveStoredBubbles(next);
      return next;
    });
    const encodedTarget = targetUserName?.trim() || "GENEL";
    addComment(
      stepLabel,
      `[BALONCUK][STEP:${stepKey}][HEDEF:${encodedTarget}] ${text}`
    );
  };

  const handleMarkNoteBubbleRead = (id: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const me = currentUserName.trim().toLowerCase();
    setNoteBubbles((prev) => {
      const next = prev.map((b) => {
        if (b.id !== id) return b;
        if (b.readBy.some((r) => r.name.trim().toLowerCase() === me)) return b;
        return {
          ...b,
          readBy: [
            ...b.readBy,
            { name: currentUserName, atLabel: `${hh}:${mm}` },
          ],
        };
      });
      saveStoredBubbles(next);
      return next;
    });
  };

  const handleDeleteNoteBubble = (id: string) => {
    const me = currentUserName.trim().toLowerCase();
    setNoteBubbles((prev) => {
      const next = prev.map((b) => {
        if (b.id !== id) return b;
        const existing = b.dismissedBy || [];
        if (existing.some((n) => n.trim().toLowerCase() === me)) return b;
        return {
          ...b,
          dismissedBy: [...existing, currentUserName],
        };
      });
      saveStoredBubbles(next);
      return next;
    });
  };

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("manual_form");
  const [activeManualStep, setActiveManualStep] =
    useState<FormSectionKey>("call_context");
  const [aiFocusSection, setAiFocusSection] = useState<FormSectionKey | null>(
    null
  );
  const [hasPendingAiProposals, setHasPendingAiProposals] = useState(false);

  // Örnek yan çekmecesi durumu
  const fallbackTriggerRef = useRef<HTMLElement | null>(null);
  const [exampleState, setExampleState] = useState<{
    open: boolean;
    key: ExampleTargetKey | null;
    triggerRef: React.RefObject<HTMLElement | null>;
  }>({
    open: false,
    key: null,
    triggerRef: fallbackTriggerRef,
  });

  // Ortak çalışma & yorum durumu
  const [openBubblesSignal, setOpenBubblesSignal] = useState(0);
  const [commentSection, setCommentSection] = useState("WP2 · Metodoloji");
  const [commentInput, setCommentInput] = useState("");
  const [versionNote, setVersionNote] = useState("");
  const [draftSavedBanner, setDraftSavedBanner] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState("");
  const [newTaskCountry, setNewTaskCountry] = useState("TR");
  const [newTaskDue, setNewTaskDue] = useState("Şubat 2027");

  // Yapay Zekâ Proje İnceleme Durumu
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewResult, setReviewResult] = useState<ProjectReviewResult | null>(
    null
  );
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [mentorModalOpen, setMentorModalOpen] = useState(false);
  const [newProjectSetupOpen, setNewProjectSetupOpen] = useState(false);
  const [selectedNewAction, setSelectedNewAction] = useState<ActionCode>(
    draft.actionCode
  );
  const [bottomReviewOpen, setBottomReviewOpen] = useState(false);

  const NEW_PROJECT_CATEGORIES: Array<{
    code: ActionCode;
    title: string;
    subtitle: string;
  }> = [
    {
      code: "KA122-SCH",
      title: "Okul Eğitimi Hareketliliği",
      subtitle: "Kısa dönem öğrenci ve öğretmen hareketliliği (6–18 ay)",
    },
    {
      code: "KA122-ADU",
      title: "Yetişkin Eğitimi Hareketliliği",
      subtitle: "Yetişkin öğreniciler ve eğitmenler için kısa dönem (6–18 ay)",
    },
    {
      code: "KA121-VET",
      title: "Akredite Mesleki Eğitim",
      subtitle: "Mesleki eğitim akredite kurum hareketliliği",
    },
    {
      code: "KA210-SCH",
      title: "Küçük Ölçekli Okul Ortaklığı",
      subtitle: "En az 2 ülkeden 30.000€ / 60.000€ götürü hibe ortaklığı",
    },
    {
      code: "KA210-ADU",
      title: "Küçük Ölçekli Yetişkin Ortaklığı",
      subtitle: "Yetişkin eğitimi kurumları için sade ortaklık projesi",
    },
    {
      code: "KA210-YOU",
      title: "Küçük Ölçekli Gençlik Ortaklığı",
      subtitle: "Gençlik dernek ve grupları için uluslararası ortaklık",
    },
    {
      code: "KA220-SCH",
      title: "İş Birliği Ortaklıkları",
      subtitle: "En az 3 ülkeden 120.000€–400.000€ kapsamlı iş birliği (12–36 ay)",
    },
  ];

  const mentorScopeKey = `project:${draft.id || activeRoomCode}`;
  const { assigned: projectMentors } = useAssignedMentors(mentorScopeKey);

  const activeRoomCodeRef = useRef(activeRoomCode);
  activeRoomCodeRef.current = activeRoomCode;
  const joinRoomRef = useRef(joinCollaborativeRoom);
  joinRoomRef.current = joinCollaborativeRoom;

  // URL sorgu parametrelerini ve hash (#projelerim) yönlendirmesini oku
  useEffect(() => {
    if (typeof window === "undefined") return;

    const applyUrlParams = () => {
      const params = new URLSearchParams(window.location.search);
      const modeParam = params.get("mode");
      const stepParam = params.get("step") as FormSectionKey | null;
      const roomParam = params.get("room")?.trim();
      const openBubblesParam = params.get("openBubbles");

      if (roomParam && roomParam !== activeRoomCodeRef.current) {
        joinRoomRef.current(roomParam);
      }

      if (params.get("new") === "1") {
        setNewProjectSetupOpen(true);
        setActiveTab("manual_form");
      } else if (params.get("completed") === "1") {
        setNewProjectSetupOpen(false);
        setActiveTab("manual_form");
        setBottomReviewOpen(true);
      } else if (modeParam === "ai") {
        setNewProjectSetupOpen(false);
        setActiveTab("ai_builder");
      } else if (modeParam === "manual" || openBubblesParam === "1") {
        setNewProjectSetupOpen(false);
        setActiveTab("manual_form");
      }

      if (stepParam && ALL_FORM_SECTION_KEYS.includes(stepParam)) {
        setActiveManualStep(stepParam);
      }

      if (openBubblesParam === "1") {
        setOpenBubblesSignal((n) => n + 1);
      }

      if (window.location.hash === "#projelerim") {
        setActiveTab("versions_approvals");
      }
    };

    applyUrlParams();
    window.addEventListener("popstate", applyUrlParams);
    window.addEventListener("hashchange", applyUrlParams);
    return () => {
      window.removeEventListener("popstate", applyUrlParams);
      window.removeEventListener("hashchange", applyUrlParams);
    };
  }, []);

  // Bekleyen uygulanmamış YZ önerileri varken sayfadan çıkışta uyar
  useEffect(() => {
    if (!hasPendingAiProposals) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasPendingAiProposals]);

  const handleOpenExample = (
    key: ExampleTargetKey,
    triggerRef: React.RefObject<HTMLElement | null>
  ) => {
    setExampleState({ open: true, key, triggerRef });
  };

  const handleCloseExample = () => {
    setExampleState((prev) => ({ ...prev, open: false }));
  };

  const handleGuardedUpdateDraft = (
    patch: Partial<ProjectPreparationDraft>
  ) => {
    if (isReadOnlyViewer) return;
    updateDraft(patch);
  };

  const handleProjectInviteAction = async (
    projectId: string,
    decision: "accepted" | "declined"
  ) => {
    if (!respondToProjectInvite || busyInviteProjectId === projectId) return;
    setBusyInviteProjectId(projectId);
    try {
      const res = await respondToProjectInvite(projectId, decision);
      if (decision === "accepted" && res.ok) {
        joinCollaborativeRoom(projectId);
        setActiveTab("manual_form");
      }
    } finally {
      setBusyInviteProjectId(null);
    }
  };

  const handleRunAiReview = async () => {
    setReviewLoading(true);
    setReviewError(null);
    try {
      const res = await fetch("/api/ai/review-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(
          data.messageTr || "Proje incelemesi şu anda tamamlanamadı."
        );
        return;
      }
      setReviewResult(data as ProjectReviewResult);
    } catch {
      setReviewError("İnceleme servisine bağlanılamadı.");
    } finally {
      setReviewLoading(false);
    }
  };

  const completeness = useMemo(
    () => evaluateStepCompleteness(draft),
    [draft]
  );

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    addComment(commentSection, commentInput);
    setCommentInput("");
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyViewer) return;
    saveVersionSnapshot(versionNote);
    setVersionNote("");
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTask(newTaskTitle, newTaskAssignee, newTaskCountry, newTaskDue);
    setNewTaskTitle("");
    setNewTaskAssignee("");
  };

  const handleImportProject = (
    draftPatch: Partial<ProjectPreparationDraft>,
    meta: ProjectImportMeta
  ) => {
    if (isReadOnlyViewer) return;
    if (meta.backupCurrentFirst) {
      saveVersionSnapshot("İçe aktarma öncesi otomatik yedek");
    }

    const targetAction = meta.detectedActionCode || draft.actionCode;
    const targetYear = meta.detectedCallYear || draft.callYear;
    const spec = getActionRuleSpec(targetAction, targetYear);
    const emptyBase = createEmptyDraftDefaults();

    const coordinatorFromCurrent = draft.partners.find(
      (p) => p.role === "applicant_coordinator"
    );
    const fallbackPartners =
      coordinatorFromCurrent || profile.institutionName?.trim()
        ? [
            coordinatorFromCurrent ?? {
              id: `p-import-coord-${Date.now()}`,
              orgName: profile.institutionName || "Koordinatör Kurum",
              oid: profile.oid || "",
              countryIso2: profile.countryIso2 || "TR",
              city: profile.city || "",
              role: "applicant_coordinator" as const,
              assignedResponsibility: "",
            },
          ]
        : [];

    const rawDuration = Number(draftPatch.durationMonths);
    const safeDuration = Number.isFinite(rawDuration)
      ? Math.min(
          spec.durationMonths.max,
          Math.max(spec.durationMonths.min, rawDuration)
        )
      : spec.durationMonths.min;

    const rawLump = Number(draftPatch.selectedLumpSumEur);
    const safeLumpSum =
      spec.budgetModel === "lump_sum"
        ? spec.lumpSumTiersEur?.includes(rawLump)
          ? rawLump
          : spec.lumpSumTiersEur?.[0] ?? 60000
        : Number.isFinite(rawLump) && rawLump > 0
        ? rawLump
        : draft.selectedLumpSumEur;

    const cleanBase: ProjectPreparationDraft = {
      ...emptyBase,
      id: `draft-import-${Date.now()}`,
      title: "",
      actionCode: targetAction,
      callYear: targetYear,
      callRound: "R1",
      applicationLanguage: locale.toUpperCase(),
      nationalAgencyCode: draft.nationalAgencyCode || "TR01",
      startDate: `${targetYear}-06-01`,
      durationMonths: safeDuration,
      priorityTheme: "",
      targetAgeGroup: "",
      summary: "",
      needsAnalysis: "",
      objectives: "",
      activitiesAndMethodology: "",
      disseminationPlan: "",
      sustainabilityPlan: "",
      riskMitigation: "",
      budgetJustification: "",
      selectedLumpSumEur: safeLumpSum,
      ka122UnitParams: {
        ...draft.ka122UnitParams,
      },
      partners: fallbackPartners,
      workPackages: [],
      updatedAt: new Date().toISOString(),
    };

    const incomingPartners =
      Array.isArray(draftPatch.partners) && draftPatch.partners.length > 0
        ? draftPatch.partners
        : fallbackPartners;

    const normalized = normalizeProjectDraft(
      {
        ...draftPatch,
        id: cleanBase.id,
        title: meta.detectedTitle || draftPatch.title || "",
        acronym: meta.detectedAcronym || draftPatch.acronym || "",
        actionCode: targetAction,
        callYear: targetYear,
        durationMonths: safeDuration,
        selectedLumpSumEur: safeLumpSum,
        partners: incomingPartners,
        updatedAt: new Date().toISOString(),
      },
      cleanBase
    );

    updateDraft(normalized);
    if (meta.backupCurrentFirst) {
      window.setTimeout(() => {
        saveVersionSnapshot(
          `Dokümandan içe aktarıldı: ${meta.fileName}`,
          normalized
        );
      }, 10);
    } else {
      saveVersionSnapshot(
        `Dokümandan içe aktarıldı: ${meta.fileName}`,
        normalized
      );
    }
    setNewProjectSetupOpen(false);
    setActiveTab("manual_form");
    setActiveManualStep("call_context");
    setImportModalOpen(false);
    setDraftSavedBanner(
      `"${normalized.title || meta.fileName}" başarıyla içe aktarıldı (${meta.filledCount}/${meta.totalCount} aşama dolduruldu) ve Projelerim'e kaydedildi.`
    );
  };

  return (
    <AppShell pageBadge={t.devPageBadge}>
      <main className="w-full max-w-[1360px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-md min-w-0">
        {/* Üstte Bekleyen Proje Davetleri Uyarısı (Projelerim dışındaki sekmelerde anında görünür) */}
        {incomingProjectInvites.length > 0 &&
          activeTab !== "versions_approvals" && (
            <section
              aria-label="Bekleyen Proje Davetleri"
              className="p-3 rounded-md border-2 border-light-secondary/70 bg-gradient-to-r from-rose-50/90 via-white to-purple-50/85 flex flex-col gap-2 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-headline text-label-md font-bold text-light-secondary">
                  <FolderKanban className="w-4 h-4 shrink-0" />
                  <span>
                    Bekleyen Proje Davetleri ({incomingProjectInvites.length})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("versions_approvals")}
                  className="text-[11.5px] font-label text-light-primary hover:underline"
                >
                  Tüm Ortak Projelerim &rarr;
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                {incomingProjectInvites.map((inv) => {
                  const isBusy = busyInviteProjectId === inv.projectId;
                  return (
                    <div
                      key={inv.id}
                      className="p-2.5 rounded-sm bg-white border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex flex-wrap items-center gap-2 min-w-0 text-body-sm">
                        <strong className="text-light-on-surface truncate">
                          {inv.projectTitle || inv.actionCode}
                        </strong>
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-light-secondary/15 text-light-secondary">
                          {inv.actionCode}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary font-label text-[10.5px]">
                          {formatSharedRoleTr(inv.role)}
                        </span>
                        <span className="text-[11.5px] text-light-on-surface-variant">
                          Davet eden: {inv.inviterName} ({inv.inviterCountry})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleProjectInviteAction(
                              inv.projectId,
                              "accepted"
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-label text-[11.5px] transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Onayla ve Aç</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleProjectInviteAction(
                              inv.projectId,
                              "declined"
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-white hover:border-light-error text-light-error disabled:opacity-60 font-label text-[11.5px] transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reddet</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

        {/* Ortak Proje Odası Rol Bilgisi Şeridi */}
        {activeRoomMyRole === "viewer" && (
          <div
            role="status"
            className="px-3.5 py-2.5 rounded-sm bg-amber-50 border border-amber-400 text-amber-950 text-body-sm flex flex-wrap items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Eye className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Bu ortak projeyi Okuyucu yetkisiyle görüntülüyorsunuz (salt okunur).
              </span>
            </span>
            {activeRoomCode && (
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-900">
                Oda: {activeRoomCode}
              </span>
            )}
          </div>
        )}

        {(activeRoomMyRole === "commenter" ||
          activeRoomMyRole === "editor") && (
          <div
            role="status"
            className="px-3.5 py-2 rounded-sm bg-emerald-50/90 border border-emerald-400/80 text-emerald-950 text-body-sm flex flex-wrap items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Users className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Ortak Proje Odası aktif</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-label text-[10.5px]">
                Yetki: {formatSharedRoleTr(activeRoomMyRole)}
              </span>
            </span>
            {activeRoomCode && (
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-emerald-300 text-emerald-900">
                Oda: {activeRoomCode}
              </span>
            )}
          </div>
        )}

        {/* Aktif Eylem Varyantı ve Hızlı Proje İşlemleri */}
        <div
          className={
            isReadOnlyViewer
              ? "pointer-events-none opacity-65 select-none"
              : undefined
          }
          aria-disabled={isReadOnlyViewer}
        >
          <ActiveVariantBanner
            draft={draft}
            onSaveSnapshot={() => {
              if (isReadOnlyViewer) return;
              saveVersionSnapshot(
                `Resmî form kaydı (%${completeness.overallPct} dolu · ${draft.actionCode})`
              );
            }}
            onOpenNewProject={() => {
              setSelectedNewAction(draft.actionCode);
              setNewProjectSetupOpen(true);
            }}
            onSaveDraft={() => {
              if (isReadOnlyViewer) return;
              saveVersionSnapshot(
                `Taslak Kaydedildi: ${(draft.title || draft.actionCode).slice(0, 60)}`
              );
              setDraftSavedBanner("Proje taslak olarak kaydedildi.");
            }}
            onOpenShare={() => {
              if (isReadOnlyViewer) return;
              setShareModalOpen(true);
            }}
            onOpenMentor={() => setMentorModalOpen(true)}
            assignedMentorCount={projectMentors.length}
          />
        </div>

        {/* Aktif Mentör Şeridi (yalnızca mentör atandığında gösterilir) */}
        {projectMentors.length > 0 && (
          <section
            aria-label="Projeye Atanan Mentörler"
            className="px-3.5 py-2 rounded-md border border-amber-300/80 bg-gradient-to-r from-amber-50/90 via-white to-violet-50/60 flex flex-wrap items-center justify-between gap-2.5 text-body-sm"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-amber-900 font-label text-label-sm shrink-0">
                <GraduationCap className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Mentör:</span>
              </span>
              {projectMentors.map((m) => (
                <div
                  key={m.id}
                  className="inline-flex flex-wrap items-center gap-1.5 px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[12px]"
                >
                  <strong className="text-light-on-surface">{m.mentorName}</strong>
                  <span className="text-light-on-surface-variant">
                    · {m.engagementType === "hourly" ? "Saatlik" : "Tam Proje Paketi"}
                  </span>
                  <span className="font-mono font-semibold text-amber-900">
                    {formatFeeEur(m.agreedFeeEur)}
                  </span>
                  {typeof m.userRating === "number" && m.userRating > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 text-amber-500"
                      aria-label={`Puan: ${m.userRating} / 5`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3 h-3 ${
                            idx < (m.userRating ?? 0)
                              ? "fill-amber-400 text-amber-500"
                              : "text-amber-200"
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMentorModalOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-sm border border-amber-500/70 bg-white hover:bg-amber-50 text-amber-900 font-label text-[11.5px] transition-colors"
            >
              <span>Mentörü Yönet / Puanla</span>
            </button>
          </section>
        )}

        {draftSavedBanner && (
          <div className="p-2.5 rounded-sm bg-emerald-50 border border-emerald-700/30 text-emerald-950 text-body-sm flex items-center justify-between gap-2">
            <span>{draftSavedBanner}</span>
            <button
              type="button"
              onClick={() => setDraftSavedBanner(null)}
              className="text-[11px] font-label underline"
            >
              Kapat
            </button>
          </div>
        )}

        {/* Yeni Proje Başlangıç Ekranı (Kategori Seçimi + İçe Aktar) */}
        {newProjectSetupOpen ? (
          <section
            aria-label="Yeni Proje Oluştur"
            className="em-glass-panel bg-light-surface-container-lowest/95 border-2 border-light-primary-container rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-title-lg text-light-on-surface">
                  Yeni Proje Geliştir
                </h2>
                <p className="text-body-sm text-light-on-surface-variant">
                  Başlamak istediğiniz proje kategorisini seçin veya elinizdeki PDF / Word taslağını içeri aktarın.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewProjectSetupOpen(false)}
                className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-white hover:border-light-primary text-body-sm font-label text-light-on-surface-variant hover:text-light-primary"
              >
                Mevcut Projeye Dön
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {NEW_PROJECT_CATEGORIES.map((cat) => {
                const selected = selectedNewAction === cat.code;
                return (
                  <button
                    key={cat.code}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedNewAction(cat.code)}
                    className={`text-left p-4 rounded-md border flex flex-col gap-1.5 transition-all ${
                      selected
                        ? "border-2 border-light-primary bg-light-primary/[0.07] shadow-sm"
                        : "border-light-outline-variant bg-white hover:border-light-primary/60 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-sm ${
                          selected
                            ? "bg-light-primary text-white"
                            : "bg-light-surface-container text-light-primary"
                        }`}
                      >
                        {cat.code}
                      </span>
                      {selected && (
                        <CheckCircle2
                          className="w-4 h-4 text-light-primary shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <strong className="font-headline text-title-md text-light-on-surface">
                      {cat.title}
                    </strong>
                    <span className="text-[12px] text-light-on-surface-variant leading-snug">
                      {cat.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isReadOnlyViewer}
                onClick={() => setImportModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border border-light-primary/60 bg-light-primary/10 text-light-primary hover:bg-light-primary hover:text-white font-label text-label-md transition-colors disabled:opacity-50"
              >
                <FileUp className="w-4 h-4" aria-hidden="true" />
                <span>
                  {(t as unknown as Record<string, string>).importProjectBtn ||
                    "PDF / Word Proje İçe Aktar"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  clearDraftToBlank(selectedNewAction, 2027);
                  setActiveManualStep("call_context");
                  setActiveTab("manual_form");
                  setNewProjectSetupOpen(false);
                  setDraftSavedBanner(
                    `${selectedNewAction} kategorisinde yeni boş proje açıldı.`
                  );
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-md transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{selectedNewAction} ile Yeni Proje Aç</span>
              </button>
            </div>
          </section>
        ) : (
        <div className="flex flex-col gap-gutter-md min-w-0">
          <div className="min-w-0">
            {activeTab === "manual_form" && (
              <div
                className={
                  isReadOnlyViewer ? "[&_input]:pointer-events-none [&_textarea]:pointer-events-none [&_select]:pointer-events-none" : undefined
                }
              >
                <ManualFormEditorWithSignal
                  draft={draft}
                  activeStep={activeManualStep}
                  completenessSteps={completeness.steps}
                  unresolvedPlaceholders={completeness.unresolvedPlaceholders}
                  onSelectStep={setActiveManualStep}
                  onUpdateDraft={handleGuardedUpdateDraft}
                  onOpenExample={handleOpenExample}
                  onDraftStepWithAi={(step) => {
                    if (isReadOnlyViewer) return;
                    setAiFocusSection(step);
                    setActiveTab("ai_builder");
                  }}
                  noteBubbles={visibleNoteBubbles}
                  noteRecipients={noteRecipients}
                  currentUserName={currentUserName}
                  onCreateNoteBubble={handleCreateNoteBubble}
                  onMarkNoteBubbleRead={handleMarkNoteBubbleRead}
                  onDeleteNoteBubble={handleDeleteNoteBubble}
                  openBubblesSignal={openBubblesSignal}
                />

                {/* Alt Bölüm: Projeyi Tamamlandıktan Sonra Yapay Zekâ Değerlendirmesi */}
                <section className="mt-4 em-glass-panel bg-light-surface-container-lowest/95 border border-light-primary-container rounded-md p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <TrendingUp className="w-5 h-5 text-light-secondary shrink-0" />
                      <div>
                        <h3 className="font-headline text-title-md text-light-on-surface">
                          Proje Değerlendirmesi (Kabul / Ret İncelemesi)
                        </h3>
                        <p className="text-[12px] text-light-on-surface-variant">
                          Projenizi tamamladıktan sonra {draft.actionCode} ölçütlerine göre yapay zekâ değerlendirmesi alın.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={reviewLoading}
                      onClick={() => {
                        setBottomReviewOpen(true);
                        void handleRunAiReview();
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-secondary text-white hover:opacity-95 font-label text-label-sm transition-opacity disabled:opacity-60"
                    >
                      {reviewLoading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Değerlendiriliyor...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>
                            {reviewResult ? "Yeniden Değerlendir" : "Projeyi Değerlendir"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {reviewError && (
                    <div className="p-3 rounded-sm bg-red-50 border border-light-error text-red-950 text-body-sm flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{reviewError}</span>
                    </div>
                  )}

                  {bottomReviewOpen && reviewResult && (
                    <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-4">
                      <div className="p-4 rounded-sm bg-light-surface-container-lowest border border-light-primary-container grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4 items-center">
                        <div className="flex flex-col items-center justify-center p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-center">
                          <span className="font-mono text-[11px] uppercase text-light-on-surface-variant">
                            Tahmini Kabul Uyumu
                          </span>
                          <span className="font-headline text-4xl font-bold mt-1 text-light-primary">
                            %{reviewResult.estimatedAcceptancePct}
                          </span>
                          <span className="font-label text-label-sm text-light-on-surface mt-1">
                            {reviewResult.verdictLabelTr}
                          </span>
                        </div>
                        <div className="flex flex-col gap-2">
                          <p className="text-body-sm text-light-on-surface">
                            {reviewResult.summaryTr}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {reviewResult.criterionBreakdown.map((item, i) => (
                              <div
                                key={i}
                                className="p-2 rounded-sm bg-light-surface-container-low/70 border border-light-outline-variant flex flex-col gap-0.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-label text-label-sm">
                                    {item.criterionTr}
                                  </span>
                                  <span className="font-mono text-mono-sm font-bold text-light-primary">
                                    {item.estimatedPoints}/{item.maxPoints}
                                  </span>
                                </div>
                                <span className="text-[11px] text-light-on-surface-variant">
                                  {item.commentTr}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-sm bg-green-50/60 border border-green-700/30 flex flex-col gap-1.5">
                          <strong className="font-label text-label-sm text-green-900 flex items-center gap-1.5">
                            <ThumbsUp className="w-4 h-4" />
                            <span>Güçlü Yönler</span>
                          </strong>
                          <ul className="flex flex-col gap-1 text-body-sm text-green-950">
                            {reviewResult.pros.map((pro, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-green-700 shrink-0 mt-0.5" />
                                <span>{pro}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="p-3.5 rounded-sm bg-amber-50/70 border border-amber-600/40 flex flex-col gap-1.5">
                          <strong className="font-label text-label-sm text-amber-950 flex items-center gap-1.5">
                            <ThumbsDown className="w-4 h-4" />
                            <span>Eksikler &amp; Ret Riskleri</span>
                          </strong>
                          <ul className="flex flex-col gap-1 text-body-sm text-amber-950">
                            {reviewResult.cons.map((con, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                                <span>{con}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}

            {activeTab === "ai_builder" && (
              <AiProposalBuilder
                draft={draft}
                initialFocusSection={aiFocusSection}
                onApplyDraftPatch={handleGuardedUpdateDraft}
                onOpenExample={handleOpenExample}
                onOpenManualStep={(step) => {
                  setActiveManualStep(step);
                  setActiveTab("manual_form");
                }}
                onDirtyStateChange={setHasPendingAiProposals}
              />
            )}

            {activeTab === "canvas" && (
              <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-4">
                <div className="p-3.5 rounded-sm border-l-4 border-l-light-primary bg-light-surface-container-low/50 border border-light-outline-variant flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-light-primary">
                      1. Amaçlar ve Avrupa Katma Değeri
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-light-on-surface-variant">
                        Aynı Taslak Modeliyle Eşitlenir
                      </span>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleOpenExample("summary_smart_objectives", {
                            current: e.currentTarget,
                          })
                        }
                        aria-label="Amaçlar aşaması açıklaması ve örnek senaryo"
                        className="w-5 h-5 rounded-full bg-light-tertiary/15 border border-light-tertiary text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary inline-flex items-center justify-center font-mono text-[11px] font-bold"
                      >
                        i
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    disabled={isReadOnlyViewer}
                    value={draft.objectives}
                    onChange={(e) =>
                      handleGuardedUpdateDraft({ objectives: e.target.value })
                    }
                    className="w-full p-2.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm disabled:opacity-65"
                  />
                </div>

                <div className="p-3.5 rounded-sm border-l-4 border-l-light-tertiary bg-light-surface-container-low/50 border border-light-outline-variant flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-light-tertiary">
                      2. Metodoloji ve Faaliyet Kurgusu
                    </span>
                    <button
                      type="button"
                      onClick={(e) =>
                        handleOpenExample("activities_work_packages", {
                          current: e.currentTarget,
                        })
                      }
                      aria-label="Metodoloji ve faaliyetler aşaması açıklaması ve örnek senaryo"
                      className="w-5 h-5 rounded-full bg-light-tertiary/15 border border-light-tertiary text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary inline-flex items-center justify-center font-mono text-[11px] font-bold"
                    >
                      i
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    disabled={isReadOnlyViewer}
                    value={draft.activitiesAndMethodology}
                    onChange={(e) =>
                      handleGuardedUpdateDraft({
                        activitiesAndMethodology: e.target.value,
                      })
                    }
                    className="w-full p-2.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm disabled:opacity-65"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-sm border border-light-outline-variant bg-light-surface-container-low/30 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-secondary">
                        3. Yaygınlaştırma ve Açık Lisanslama (OER)
                      </span>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleOpenExample("impact_dissemination", {
                            current: e.currentTarget,
                          })
                        }
                        aria-label="Yaygınlaştırma aşaması açıklaması ve örnek senaryo"
                        className="w-5 h-5 rounded-full bg-light-tertiary/15 border border-light-tertiary text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary inline-flex items-center justify-center font-mono text-[11px] font-bold"
                      >
                        i
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      disabled={isReadOnlyViewer}
                      value={draft.disseminationPlan}
                      onChange={(e) =>
                        handleGuardedUpdateDraft({
                          disseminationPlan: e.target.value,
                        })
                      }
                      className="w-full p-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm disabled:opacity-65"
                    />
                  </div>
                  <div className="p-3 rounded-sm border border-light-outline-variant bg-light-surface-container-low/30 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-on-surface">
                        4. Sürdürülebilirlik ve Kurumsal Kalıcılık
                      </span>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleOpenExample("impact_dissemination", {
                            current: e.currentTarget,
                          })
                        }
                        aria-label="Sürdürülebilirlik aşaması açıklaması ve örnek senaryo"
                        className="w-5 h-5 rounded-full bg-light-tertiary/15 border border-light-tertiary text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary inline-flex items-center justify-center font-mono text-[11px] font-bold"
                      >
                        i
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      disabled={isReadOnlyViewer}
                      value={draft.sustainabilityPlan}
                      onChange={(e) =>
                        handleGuardedUpdateDraft({
                          sustainabilityPlan: e.target.value,
                        })
                      }
                      className="w-full p-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm disabled:opacity-65"
                    />
                  </div>
                </div>
              </section>
            )}

            {activeTab === "ai_review" && (
              <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-5">
                <div className="p-4 rounded-sm bg-light-surface-container-low border border-light-primary-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[11px] text-light-primary font-bold uppercase">
                      Kabul &amp; Ret Kalıplarına Dayalı Uzman Değerlendirme
                    </span>
                    <h2 className="font-headline text-title-lg text-light-on-surface">
                      Yapay Zekâ Destekli Proje İnceleme
                    </h2>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Projenizi {draft.actionCode} ölçütleriyle karşılaştırın; güçlü yönleri ve ret riski oluşturan eksikleri görün.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={reviewLoading}
                    onClick={handleRunAiReview}
                    className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-md transition-colors disabled:opacity-60"
                  >
                    {reviewLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>İnceleniyor...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>
                          {reviewResult ? "Yeniden İncele" : "Projeyi İncele"}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {reviewError && (
                  <div className="p-3 rounded-sm bg-red-50 border border-light-error text-red-950 text-body-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{reviewError}</span>
                  </div>
                )}

                {!reviewResult && !reviewLoading && (
                  <div className="p-6 rounded-sm border border-dashed border-light-outline-variant bg-light-surface-container-low/40 text-center flex flex-col items-center gap-2">
                    <TrendingUp className="w-7 h-7 text-light-primary" />
                    <p className="font-headline text-title-md text-light-on-surface">
                      İnceleme raporu henüz oluşturulmadı
                    </p>
                  </div>
                )}

                {reviewResult && (
                  <div className="flex flex-col gap-5">
                    <div className="p-4 rounded-sm bg-light-surface-container-lowest border-2 border-light-primary-container grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 items-center">
                      <div className="flex flex-col items-center justify-center p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-center">
                        <span className="font-mono text-[11px] uppercase text-light-on-surface-variant">
                          Tahmini Kabul Uyumu
                        </span>
                        <span className="font-headline text-4xl font-bold mt-1 text-light-primary">
                          %{reviewResult.estimatedAcceptancePct}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface mt-1">
                          {reviewResult.verdictLabelTr}
                        </span>
                      </div>
                      <div className="flex flex-col gap-3">
                        <p className="text-body-md text-light-on-surface">
                          {reviewResult.summaryTr}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {reviewResult.criterionBreakdown.map((item, i) => (
                            <div
                              key={i}
                              className="p-2.5 rounded-sm bg-light-surface-container-low/70 border border-light-outline-variant flex flex-col gap-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-label text-label-sm">
                                  {item.criterionTr}
                                </span>
                                <span className="font-mono text-mono-sm font-bold text-light-primary">
                                  {item.estimatedPoints}/{item.maxPoints}
                                </span>
                              </div>
                              <span className="text-[11px] text-light-on-surface-variant">
                                {item.commentTr}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-sm bg-green-50/60 border border-green-700/30 flex flex-col gap-2">
                        <div className="flex items-center gap-2 text-green-900">
                          <ThumbsUp className="w-4 h-4 shrink-0" />
                          <h3 className="font-headline text-title-md">Artılar</h3>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-body-sm text-green-950">
                          {reviewResult.pros.map((pro, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 rounded-sm bg-amber-50/70 border border-amber-600/40 flex flex-col gap-2">
                        <div className="flex items-center gap-2 text-amber-950">
                          <ThumbsDown className="w-4 h-4 shrink-0" />
                          <h3 className="font-headline text-title-md">
                            Eksikler &amp; Ret Riskleri
                          </h3>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-body-sm text-amber-950">
                          {reviewResult.cons.map((con, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                              <span>{con}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-start gap-2 text-[12px] text-light-on-surface-variant">
                      <ShieldAlert className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" />
                      <span>{reviewResult.disclaimerTr}</span>
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeTab === "tasks_calendar" && (
              <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-4">
                <div className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-sm">
                  {tasks.map((task) => (
                    <label
                      key={task.id}
                      className="flex items-center justify-between gap-3 p-3 cursor-pointer hover:bg-light-surface-container-low/60"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => toggleTask(task.id)}
                          className="w-4 h-4 accent-light-primary rounded-sm"
                        />
                        <span
                          className={`text-body-sm ${
                            task.completed
                              ? "line-through text-light-on-surface-variant"
                              : "text-light-on-surface font-medium"
                          }`}
                        >
                          {task.title}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0 font-mono text-mono-sm">
                        <span className="px-1.5 py-0.5 rounded-sm bg-light-surface-container text-light-primary">
                          {task.assignee} ({task.countryIso2})
                        </span>
                        <span className="text-light-on-surface-variant inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {task.dueLabel}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>

                <form
                  onSubmit={handleCreateTask}
                  className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant grid grid-cols-1 sm:grid-cols-[1fr_130px_70px_110px_auto] gap-2"
                >
                  <input
                    type="text"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Yeni hazırlık görevi ekle..."
                    className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                  <input
                    type="text"
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    placeholder="Sorumlu kişi"
                    className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                  <input
                    type="text"
                    maxLength={2}
                    value={newTaskCountry}
                    onChange={(e) =>
                      setNewTaskCountry(e.target.value.toUpperCase())
                    }
                    placeholder="TR"
                    className="px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm uppercase"
                  />
                  <input
                    type="text"
                    value={newTaskDue}
                    onChange={(e) => setNewTaskDue(e.target.value)}
                    placeholder="Son tarih"
                    className="px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ekle</span>
                  </button>
                </form>
              </section>
            )}

            {activeTab === "versions_approvals" && (
              <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-5">
                {/* 1. Bekleyen Proje Davetleri */}
                {incomingProjectInvites.length > 0 && (
                  <div className="p-4 rounded-sm border-2 border-light-secondary/70 bg-gradient-to-br from-rose-50/85 via-white to-purple-50/75 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-headline text-title-md text-light-on-surface">
                        <FolderKanban className="w-5 h-5 text-light-secondary" />
                        <span>
                          Bekleyen Proje Davetleri ({incomingProjectInvites.length})
                        </span>
                      </span>
                      <span className="text-[11.5px] text-light-on-surface-variant">
                        Onayladığınızda ortak proje odası hemen açılır
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {incomingProjectInvites.map((inv) => {
                        const isBusy = busyInviteProjectId === inv.projectId;
                        return (
                          <div
                            key={inv.id}
                            className="p-3 rounded-sm bg-white border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-body-md text-light-on-surface">
                                  {inv.projectTitle || inv.actionCode}
                                </strong>
                                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-light-secondary/15 text-light-secondary font-bold">
                                  {inv.actionCode} ({inv.callYear})
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary font-label text-[11px]">
                                  Yetki: {formatSharedRoleTr(inv.role)}
                                </span>
                              </div>
                              <span className="text-body-sm text-light-on-surface-variant">
                                Davet eden: <strong>{inv.inviterName}</strong> (
                                {inv.inviterCountry})
                                {inv.inviterInstitution
                                  ? ` · ${inv.inviterInstitution}`
                                  : ""}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleProjectInviteAction(
                                    inv.projectId,
                                    "accepted"
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-label text-label-sm transition-colors"
                              >
                                <Check className="w-4 h-4" />
                                <span>Onayla ve Aç</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleProjectInviteAction(
                                    inv.projectId,
                                    "declined"
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-white hover:border-light-error text-light-error disabled:opacity-60 font-label text-label-sm transition-colors"
                              >
                                <X className="w-4 h-4" />
                                <span>Reddet</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Dahil Olduğum Ortak Projeler */}
                <div className="p-4 rounded-sm border border-light-primary-container bg-light-surface-container-low/55 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-headline text-title-md text-light-on-surface">
                      <Users className="w-5 h-5 text-light-primary" />
                      <span>
                        Dahil Olduğum Ortak Projeler ({acceptedSharedProjects.length})
                      </span>
                    </span>
                    <span className="text-[11.5px] text-light-on-surface-variant">
                      Onayladığınız ortak Erasmus+ proje odaları
                    </span>
                  </div>

                  {acceptedSharedProjects.length === 0 ? (
                    <p className="text-body-sm text-light-on-surface-variant py-2">
                      Henüz dâhil olduğunuz ortak proje bulunmuyor. Size gönderilen proje davetlerini onayladığınızda burada listelenir.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {acceptedSharedProjects.map((p) => {
                        const isCurrentRoom = activeRoomCode === p.projectId;
                        return (
                          <div
                            key={p.id}
                            className={`p-3 rounded-sm bg-white border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              isCurrentRoom
                                ? "border-2 border-light-primary shadow-sm"
                                : "border-light-outline-variant"
                            }`}
                          >
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-body-md text-light-on-surface">
                                  {p.projectTitle || p.actionCode}
                                </strong>
                                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-light-secondary/15 text-light-secondary font-bold">
                                  {p.actionCode} ({p.callYear})
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary font-label text-[11px]">
                                  Yetki: {formatSharedRoleTr(p.role)}
                                </span>
                                {isCurrentRoom && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-label text-[10.5px]">
                                    Aktif Oda
                                  </span>
                                )}
                              </div>
                              <span className="text-body-sm text-light-on-surface-variant">
                                Proje Sahibi: <strong>{p.inviterName}</strong> (
                                {p.inviterCountry})
                                {p.inviterInstitution
                                  ? ` · ${p.inviterInstitution}`
                                  : ""}
                                {p.updatedAtLabel ? ` · ${p.updatedAtLabel}` : ""}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                joinCollaborativeRoom(p.projectId);
                                setActiveTab("manual_form");
                              }}
                              className="shrink-0 px-3.5 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors"
                            >
                              Projeyi Aç
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Kayıtlı Projelerim ve Sürüm Geçmişi */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
                  <div>
                    <h2 className="font-headline text-title-md text-light-on-surface">
                      Kayıtlı Projelerim ve Sürüm Geçmişi ({versions.length})
                    </h2>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Kayıtlı herhangi bir projeyi tek tıkla 10 adımlı resmî başvuru editörüne yükleyip düzenleyebilirsiniz.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isReadOnlyViewer}
                      onClick={() => setImportModalOpen(true)}
                      className="em-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <FileUp className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {(t as unknown as Record<string, string>)
                          .importProjectBtn || "Proje İçe Aktar"}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnlyViewer}
                      onClick={() => {
                        if (isReadOnlyViewer) return;
                        duplicateDraft();
                        setActiveTab("manual_form");
                      }}
                      className="px-3 py-1.5 rounded-sm border border-light-primary text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {t.duplicateActiveProjectBtn}
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleSaveSnapshot}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    disabled={isReadOnlyViewer}
                    value={versionNote}
                    onChange={(e) => setVersionNote(e.target.value)}
                    placeholder="Bu sürümde yapılan değişikliği kısaca not edin..."
                    className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isReadOnlyViewer}
                    className="px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t.saveProjectToVersionsBtn}
                  </button>
                </form>

                <div className="flex flex-col gap-2">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-mono-sm font-bold text-light-primary">
                          {ver.versionLabel} · {ver.actionCode} ({ver.callYear})
                        </span>
                        <span className="text-[11px] text-light-on-surface-variant">
                          {ver.createdAt} · {ver.author}
                        </span>
                      </div>
                      {ver.title && (
                        <strong className="text-body-sm text-light-on-surface">
                          {ver.title}
                        </strong>
                      )}
                      <p className="text-body-sm text-light-on-surface-variant">
                        {ver.note}
                      </p>
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={isReadOnlyViewer}
                          onClick={() => {
                            if (isReadOnlyViewer) return;
                            if (restoreVersionSnapshot(ver.id)) {
                              setActiveTab("manual_form");
                            }
                          }}
                          className="px-3 py-1 rounded-sm bg-light-primary/10 border border-light-primary/40 text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {t.loadAndEditBtn}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* ALT PANEL: BÖLÜM BAZLI İNCELEME YORUMLARI (Tam genişlik) */}
          <section className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
              <span className="font-headline text-title-md text-light-on-surface">
                {t.reviewCommentsTitle}
              </span>
              <span className="font-mono text-mono-sm text-light-primary">
                {visibleComments.length}
              </span>
            </div>

            <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
              {visibleComments.map(({ cm, parsedBubble }) => (
                  <div
                    key={cm.id}
                    className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1 text-body-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-primary">
                        {cm.author} ({cm.countryIso2})
                      </span>
                      <span className="text-[11px] text-light-on-surface-variant">
                        {cm.createdAt}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant w-fit">
                        {cm.sectionLabel}
                      </span>
                      {parsedBubble && (
                        <span className="font-label text-[10px] px-1.5 py-0.5 rounded-full bg-pink-100 text-pink-900 border border-pink-200 w-fit">
                          {parsedBubble.targetUserName
                            ? `Öneri · @${parsedBubble.targetUserName}`
                            : "Öneri · Genel"}
                        </span>
                      )}
                    </div>
                    <p className="text-light-on-surface">
                      {parsedBubble ? parsedBubble.text : cm.text}
                    </p>
                  </div>
              ))}
            </div>

            <form
              onSubmit={handleAddComment}
              className="pt-2 border-t border-light-outline-variant flex flex-col gap-2"
            >
              <select
                aria-label="Yorumun ilgili olduğu bölüm"
                value={commentSection}
                onChange={(e) => setCommentSection(e.target.value)}
                className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
              >
                <option value="Amaçlar & Katma Değer">
                  Amaçlar &amp; Katma Değer
                </option>
                <option value="WP1 · Yönetim">WP1 · Yönetim</option>
                <option value="WP2 · Metodoloji">WP2 · Metodoloji</option>
                <option value="Bütçe Dağılımı">Bütçe Dağılımı</option>
                <option value="Yaygınlaştırma & OER">
                  Yaygınlaştırma &amp; OER
                </option>
              </select>
              <textarea
                rows={2}
                required
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Ekibe inceleme yorumu bırakın..."
                className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{t.saveCommentBtn}</span>
              </button>
            </form>
          </section>
        </div>
        )}
      </main>

      {/* Her Form Adımı İçin Erişilebilir Örnek Yan Çekmecesi */}
      <StepExampleDrawer
        open={exampleState.open}
        stepKey={exampleState.key}
        actionCode={draft.actionCode}
        callYear={draft.callYear}
        triggerRef={exampleState.triggerRef}
        onClose={handleCloseExample}
      />

      <ProjectShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        draft={draft}
        ownerName={profile.coordinatorName || profile.institutionName}
        ownerEmail={profile.coordinatorEmail}
      />

      <ProjectImportModal
        open={importModalOpen}
        defaultActionCode={draft.actionCode}
        defaultCallYear={draft.callYear}
        onClose={() => setImportModalOpen(false)}
        onImportProject={handleImportProject}
      />

      <MentorDirectoryModal
        open={mentorModalOpen}
        onClose={() => setMentorModalOpen(false)}
        scopeKey={mentorScopeKey}
        scopeTitle={draft.title || draft.actionCode}
        scopeKind="project"
        defaultActionCode={draft.actionCode}
        onAssigned={(rec) =>
          setDraftSavedBanner(
            `${rec.mentorName} projeye mentör olarak dahil edildi (${formatFeeEur(rec.agreedFeeEur)}).`
          )
        }
      />
    </AppShell>
  );
}
