"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  FileText,
  FolderKanban,
  GraduationCap,
  LogIn,
  Map as MapIcon,
  MessageSquare,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { MiniEuropeMapCard } from "@/components/map/MiniEuropeMapCard";
import { MentorDirectoryModal } from "@/components/mentors/MentorDirectoryModal";
import {
  CustomProjectGroup,
  FriendsAndGroupsModal,
  SocialModalMode,
} from "@/components/social/FriendsAndGroupsModal";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import type { ActionCode, CallYear } from "@/lib/erasmus/rules";
import { getUiStrings } from "@/lib/i18n/translations";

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
interface CollabSidebarExt {
  incomingProjectInvites: ProjectInviteLocal[];
  respondToProjectInvite: (
    projectId: string,
    decision: "accepted" | "declined"
  ) => Promise<{ ok: boolean; reason?: string }>;
}

function formatRoleLabelTr(role: SharedRoleLocal): string {
  if (role === "editor") return "Düzenleyici";
  if (role === "commenter") return "Yorumcu";
  return "Okuyucu";
}

export function dispatchOpenSocialModal(mode: SocialModalMode) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<SocialModalMode>("erasmovel:open-social", { detail: mode })
    );
  }
}

export function notifyGroupsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("erasmovel:groups-changed"));
  }
}

export function useSyncedGroups() {
  const [groups, setGroups] = useState<CustomProjectGroup[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = () => {
      try {
        const raw = window.localStorage.getItem("erasmovel_custom_groups_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setGroups(parsed);
        } else {
          setGroups([]);
        }
      } catch {
        setGroups([]);
      } finally {
        setLoaded(true);
      }
    };
    load();
    window.addEventListener("erasmovel:groups-changed", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("erasmovel:groups-changed", load);
      window.removeEventListener("storage", load);
    };
  }, []);

  const persistGroups = (updater: (prev: CustomProjectGroup[]) => CustomProjectGroup[]) => {
    setGroups((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem("erasmovel_custom_groups_v1", JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      window.dispatchEvent(new Event("erasmovel:groups-changed"));
      return next;
    });
  };

  return { groups, loaded, persistGroups };
}

export function PersistentWorkspaceShell({
  children,
  backSlot,
}: {
  children: React.ReactNode;
  backSlot?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    locale,
    draft,
    versions,
    profile,
    colleagues,
    directoryUsers,
    inviteColleague,
    inviteDirectoryUser,
    acceptColleagueInvite,
    declineOrRemoveColleague,
    joinCollaborativeRoom,
    resetDraftToTemplate,
    updateDraft,
    incomingProjectInvites = [],
    respondToProjectInvite,
  } = useErasMoveL() as ReturnType<typeof useErasMoveL> &
    Partial<CollabSidebarExt>;
  const t = getUiStrings(locale);
  const { groups, persistGroups } = useSyncedGroups();

  const [calendarMonth, setCalendarMonth] = useState<"feb" | "may">("feb");
  const [socialModalOpen, setSocialModalOpen] = useState(false);
  const [socialModalMode, setSocialModalMode] = useState<SocialModalMode>("friends");
  const [mentorModalOpen, setMentorModalOpen] = useState(false);
  const [mobileDrawer, setMobileDrawer] = useState<"map" | "calendar" | null>(null);
  const [busyProjectInviteId, setBusyProjectInviteId] = useState<string | null>(null);

  const confirmedFriends = colleagues.filter(
    (c) => c.relationStatus === "connected"
  );
  const incomingFriendReqs = colleagues.filter(
    (c) => c.relationStatus === "pending_incoming"
  );
  const outgoingFriendReqs = colleagues.filter(
    (c) => c.relationStatus === "pending_outgoing"
  );

  const handleProjectInviteDecision = async (
    projectId: string,
    decision: "accepted" | "declined"
  ) => {
    if (!respondToProjectInvite || busyProjectInviteId === projectId) return;
    setBusyProjectInviteId(projectId);
    try {
      await respondToProjectInvite(projectId, decision);
      if (decision === "accepted") {
        router.push(
          `/gelistirme?mode=manual&room=${encodeURIComponent(projectId)}`
        );
      }
    } finally {
      setBusyProjectInviteId(null);
    }
  };

  const openModal = (mode: SocialModalMode) => {
    setSocialModalMode(mode);
    setSocialModalOpen(true);
  };

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<SocialModalMode>).detail || "friends";
      setSocialModalMode(detail);
      setSocialModalOpen(true);
    };
    window.addEventListener("erasmovel:open-social", onOpen);
    return () => window.removeEventListener("erasmovel:open-social", onOpen);
  }, []);

  const deadlines = [
    {
      date: "18 Şubat 2027",
      detail: "KA122-SCH & KA210 1. Tur",
      time: "14:00 TRT",
    },
    {
      date: "24 Şubat 2027",
      detail: "Ortak Yetki (Mandate) Sonu",
      time: "12:00 CET",
    },
    {
      date: "10–21 Mayıs 2027",
      detail: "Uzman Değerlendirme Süreci",
      time: "2027",
    },
  ];

  const handleOpenGroupInEditor = (grp: CustomProjectGroup) => {
    resetDraftToTemplate(grp.actionCode, 2027);
    updateDraft({ title: grp.title });
    router.push("/gelistirme?mode=manual&step=call_context");
  };

  return (
    <>
      <div className="flex-1 w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[248px_1fr_248px] xl:grid-cols-[276px_1fr_268px]">
        {/* SOL SABİT SÜTUN: Harita + Çalışma Alanı Menüsü */}
        <aside className="em-glass-sidebar hidden lg:flex flex-col justify-between border-r border-light-primary-container/45 p-gutter-md gap-gutter-md">
          <div className="flex flex-col gap-gutter-md sticky top-[132px]">
            <MiniEuropeMapCard />

            <nav
              aria-label="Çalışma Alanı"
              className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant"
            >
              <span className="px-gutter-sm pb-gutter-xs font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                {t.workspaceMenu}
              </span>

              <Link
                href="/studyo"
                className={`w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm transition-colors ${
                  pathname === "/studyo"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0 text-light-primary" aria-hidden="true" />
                <span className="font-label text-label-md">{t.createWithAi}</span>
              </Link>

              <Link
                href="/gelistirme?mode=manual"
                className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm transition-colors ${
                  pathname === "/gelistirme"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <Edit3 className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md">{t.devArea}</span>
              </Link>

              <Link
                href="/studyo?view=projects"
                className="w-full flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors"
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
              </Link>

              <Link
                href="/studyo?view=samples"
                className="w-full flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface hover:bg-light-surface-container transition-colors"
              >
                <span className="flex items-center gap-gutter-sm">
                  <FileText className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md">{t.sampleDrafts}</span>
                </span>
              </Link>

              <Link
                href="/mesajlar"
                className={`w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm transition-colors ${
                  pathname === "/mesajlar"
                    ? "text-light-primary bg-light-surface-container"
                    : "text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <MessageSquare className="w-4 h-4 text-light-tertiary shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md">{t.messages}</span>
              </Link>

              <button
                type="button"
                onClick={() => setMentorModalOpen(true)}
                className="w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm border border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-violet-50/70 text-amber-950 hover:from-amber-100/90 hover:to-violet-100/80 hover:border-amber-300 transition-colors text-left"
              >
                <GraduationCap className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md">Mentör Desteği</span>
              </button>

              <a
                href="https://erasmus-plus.ec.europa.eu/erasmus-programme-guide"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-xs mt-1 pt-2 border-t border-light-outline-variant/60 rounded-sm text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container transition-colors"
              >
                <span className="flex items-center gap-gutter-sm min-w-0">
                  <BookOpen className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-sm truncate">
                    Erasmus+ Program Rehberi
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
              </a>
            </nav>
          </div>
        </aside>

        {/* ORTA BÖLÜM + MOBİL HIZLI ERİŞİM ÇUBUĞU */}
        <div className="min-w-0 flex flex-col">
          {/* Mobil / Tablet Hızlı Erişim Çubuğu — her sayfada aktif! */}
          <div className="lg:hidden px-gutter-sm pt-2.5 flex flex-col gap-2">
            <div className="grid grid-cols-5 gap-1">
              <button
                type="button"
                onClick={() => setMobileDrawer(mobileDrawer === "map" ? null : "map")}
                className={`inline-flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-sm border text-[10.5px] font-label transition-colors ${
                  mobileDrawer === "map"
                    ? "bg-light-primary text-white border-light-primary"
                    : "bg-white/85 text-light-on-surface border-light-outline-variant"
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Harita</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawer(null);
                  openModal("friends");
                }}
                className="inline-flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-sm border bg-white/85 text-light-on-surface border-light-outline-variant text-[10.5px] font-label"
              >
                <Users className="w-3.5 h-3.5 text-light-primary" />
                <span>Arkadaş</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawer(null);
                  openModal("groups");
                }}
                className="inline-flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-sm border bg-white/85 text-light-on-surface border-light-outline-variant text-[10.5px] font-label"
              >
                <LogIn className="w-3.5 h-3.5 text-light-secondary" />
                <span>Gruplar</span>
              </button>
              <Link
                href="/mesajlar"
                className={`inline-flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-sm border text-[10.5px] font-label ${
                  pathname === "/mesajlar"
                    ? "bg-light-primary text-white border-light-primary"
                    : "bg-white/85 text-light-on-surface border-light-outline-variant"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Mesaj</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileDrawer(mobileDrawer === "calendar" ? null : "calendar")}
                className={`inline-flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-sm border text-[10.5px] font-label ${
                  mobileDrawer === "calendar"
                    ? "bg-light-primary text-white border-light-primary"
                    : "bg-white/85 text-light-on-surface border-light-outline-variant"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Takvim</span>
              </button>
            </div>

            {mobileDrawer === "map" && <MiniEuropeMapCard />}
            {mobileDrawer === "calendar" && (
              <div className="em-glass-card p-gutter-sm rounded-sm border border-light-primary-container flex flex-col gap-1.5">
                {deadlines.map((d, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between text-body-sm"
                  >
                    <span>
                      <strong>{d.date}</strong> · {d.detail}
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary">{d.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {backSlot}
          <div className="flex-1 flex flex-col min-w-0">{children}</div>
        </div>

        {/* SAĞ SABİT SÜTUN: Arkadaşlarım + Proje Gruplarım + Başvuru Takvimi */}
        <aside className="em-glass-sidebar hidden lg:flex flex-col border-l border-light-primary-container/45 p-gutter-md gap-gutter-lg">
          <div className="flex flex-col gap-gutter-lg sticky top-[132px]">
            {/* Arkadaşlarım */}
            <section className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  {t.myFriends}
                </span>
                <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                  {confirmedFriends.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openModal("add_friend")}
                className="em-btn-primary w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-2 rounded-sm font-label text-label-sm transition-all"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Arkadaş Ekle</span>
              </button>

              {/* Gelen Proje Davetleri Kutusu */}
              {incomingProjectInvites.length > 0 && (
                <div className="rounded-sm border-2 border-light-secondary/65 bg-gradient-to-br from-rose-50/90 via-white to-purple-50/75 p-2.5 flex flex-col gap-2 shadow-sm">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 font-label text-[11px] font-bold uppercase tracking-wide text-light-secondary">
                      <FolderKanban className="w-3.5 h-3.5 shrink-0" />
                      <span>Proje Davetleri ({incomingProjectInvites.length})</span>
                    </span>
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {incomingProjectInvites.map((inv) => {
                      const isBusy = busyProjectInviteId === inv.projectId;
                      return (
                        <li
                          key={inv.id}
                          className="p-2 rounded-sm bg-white border border-light-outline-variant/85 flex flex-col gap-1.5"
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="font-label text-label-sm text-light-on-surface leading-snug line-clamp-2">
                              {inv.projectTitle || inv.actionCode}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-light-primary/10 text-light-primary font-label text-[10px] shrink-0">
                              {formatRoleLabelTr(inv.role)}
                            </span>
                          </div>
                          <span className="text-[10.5px] text-light-on-surface-variant truncate">
                            Davet eden: <strong>{inv.inviterName}</strong> ({inv.inviterCountry})
                          </span>
                          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleProjectInviteDecision(
                                  inv.projectId,
                                  "accepted"
                                )
                              }
                              className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-label text-[11px] transition-colors"
                            >
                              <Check className="w-3 h-3" />
                              <span>Onayla</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleProjectInviteDecision(
                                  inv.projectId,
                                  "declined"
                                )
                              }
                              className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-sm border border-light-outline-variant bg-white hover:border-light-error text-light-error disabled:opacity-60 font-label text-[11px] transition-colors"
                            >
                              <X className="w-3 h-3" />
                              <span>Reddet</span>
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Gelen Arkadaşlık İstekleri Kutusu */}
              {incomingFriendReqs.length > 0 && (
                <div className="rounded-sm border-2 border-amber-400/80 bg-amber-50/85 p-2.5 flex flex-col gap-2 shadow-sm">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 font-label text-[11px] font-bold uppercase tracking-wide text-amber-900">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Arkadaşlık İstekleri ({incomingFriendReqs.length})</span>
                    </span>
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {incomingFriendReqs.map((req) => (
                      <li
                        key={req.id}
                        className="p-2 rounded-sm bg-white border border-amber-200 flex flex-col gap-1.5"
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {req.name} ({req.countryIso2})
                          </span>
                          <span className="text-[10.5px] text-light-on-surface-variant truncate">
                            {req.institution}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => acceptColleagueInvite(req.id)}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white font-label text-[11px] transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            <span>Onayla</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => declineOrRemoveColleague(req.id)}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-sm border border-light-outline-variant bg-white hover:border-light-error text-light-error font-label text-[11px] transition-colors"
                          >
                            <X className="w-3 h-3" />
                            <span>Reddet</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="em-glass-card border border-light-outline-variant/75 rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
                {confirmedFriends.length === 0 ? (
                  <p className="text-[11.5px] text-light-on-surface-variant text-center py-2">
                    Henüz onaylanmış arkadaşınız yok. İstekler karşılıklı onaylandığında burada yer alır.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-gutter-xs">
                    {confirmedFriends.slice(0, 4).map((col) => {
                      const initials = col.name
                        .split(" ")
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase();
                      return (
                        <li key={col.id}>
                          <Link
                            href={`/mesajlar?friend=${encodeURIComponent(col.id)}${col.peerUid ? `&uid=${encodeURIComponent(col.peerUid)}` : ""}&name=${encodeURIComponent(col.name)}`}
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
                                <span className="text-[10.5px] text-light-on-surface-variant truncate">
                                  {col.institution}
                                </span>
                              </div>
                            </div>
                            <MessageSquare className="w-3.5 h-3.5 text-light-primary shrink-0" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => openModal("friends")}
                  className="em-btn-subtle w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-1.5 rounded-sm font-label text-label-sm transition-all"
                >
                  <Users className="w-4 h-4" />
                  <span>{t.allFriends}</span>
                </button>
              </div>

              {/* Gönderilen Onay Bekleyen İstekler (Arkadaşlara Karıştırılmaz) */}
              {outgoingFriendReqs.length > 0 && (
                <div className="rounded-sm border border-dashed border-light-outline-variant bg-light-surface-container-low/65 p-2 flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1 font-label text-[10.5px] text-light-on-surface-variant">
                    <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>
                      Onay Bekleyen İstekler ({outgoingFriendReqs.length})
                    </span>
                  </span>
                  <ul className="flex flex-col gap-1">
                    {outgoingFriendReqs.map((out) => (
                      <li
                        key={out.id}
                        className="flex items-center justify-between gap-1.5 text-[11px] bg-white/80 px-2 py-1 rounded-sm border border-light-outline-variant/65"
                      >
                        <span className="truncate text-light-on-surface">
                          {out.name} ({out.countryIso2})
                        </span>
                        <button
                          type="button"
                          onClick={() => declineOrRemoveColleague(out.id)}
                          className="shrink-0 px-1.5 py-0.5 rounded-sm border border-light-outline-variant text-[10px] font-label text-light-error hover:bg-red-50 transition-colors"
                        >
                          İptal
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Proje Gruplarım */}
            <section className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  {t.myProjectGroups}
                </span>
                <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                  {groups.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openModal("join_group")}
                className="em-btn-secondary w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-2 rounded-sm font-label text-label-sm transition-all"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Gruba Katıl</span>
              </button>

              <div className="em-glass-card border border-light-outline-variant/75 rounded-sm p-gutter-sm flex flex-col gap-gutter-sm">
                {groups.length === 0 ? (
                  <p className="text-[11.5px] text-light-on-surface-variant text-center py-2">
                    Henüz bir proje grubunda değilsiniz. Yukarıdan gruba katılabilirsiniz.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-gutter-xs">
                    {groups.slice(0, 3).map((grp) => (
                      <li key={grp.id}>
                        <Link
                          href={`/gruplar/${encodeURIComponent(grp.id)}`}
                          className="w-full text-left p-2 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/70 hover:border-light-primary flex flex-col gap-0.5 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span className="font-label text-label-sm text-light-on-surface truncate">
                              {grp.title}
                            </span>
                            <span className="font-mono text-[10px] shrink-0 text-light-secondary">
                              {grp.actionCode.split("-")[0]}
                            </span>
                          </div>
                          <span className="text-[10.5px] text-light-on-surface-variant truncate">
                            {grp.summaryLine}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => openModal("groups")}
                  className="em-btn-subtle w-full inline-flex items-center justify-center gap-1.5 px-gutter-sm py-1.5 rounded-sm font-label text-label-sm transition-all"
                >
                  <Users className="w-4 h-4" />
                  <span>{t.allMyGroups}</span>
                </button>
              </div>
            </section>

            {/* Başvuru Takvimi · 2027+ */}
            <section className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  {t.applicationCalendar}
                </span>
                <Calendar className="w-4 h-4 text-light-primary" aria-hidden="true" />
              </div>
              <div className="em-glass-card border border-light-outline-variant/75 rounded-sm p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between pb-1 border-b border-light-outline-variant">
                  <span className="font-label text-label-md text-light-on-surface">
                    {calendarMonth === "feb" ? t.calendarMonthFeb : t.calendarMonthMay}
                  </span>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCalendarMonth("feb")}
                      className={`px-1.5 py-0.5 rounded-sm font-mono text-[11px] ${
                        calendarMonth === "feb"
                          ? "bg-light-primary text-light-on-primary"
                          : "text-light-on-surface-variant"
                      }`}
                    >
                      {t.calendarShortFeb}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalendarMonth("may")}
                      className={`px-1.5 py-0.5 rounded-sm font-mono text-[11px] ${
                        calendarMonth === "may"
                          ? "bg-light-primary text-light-on-primary"
                          : "text-light-on-surface-variant"
                      }`}
                    >
                      {t.calendarShortMay}
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-1 pt-1">
                  {deadlines.map((d, i) => (
                    <div key={i} className="text-[11px] flex flex-col py-0.5">
                      <strong className="text-light-on-surface">{d.date}</strong>
                      <span className="text-light-on-surface-variant">{d.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </aside>
      </div>

      <FriendsAndGroupsModal
        open={socialModalOpen}
        initialMode={socialModalMode}
        onClose={() => setSocialModalOpen(false)}
        currentUserName={profile.coordinatorName || "Koordinatör"}
        currentUserInstitution={profile.institutionName || "Kurum"}
        currentUserCountry={profile.countryIso2 || "TR"}
        colleagues={colleagues}
        directoryUsers={directoryUsers}
        onInviteDirectoryUser={inviteDirectoryUser}
        onInviteColleague={inviteColleague}
        onAcceptColleague={acceptColleagueInvite}
        onRemoveColleague={declineOrRemoveColleague}
        myGroups={groups}
        onJoinGroup={(grp) =>
          persistGroups((prev) =>
            prev.some((p) => p.code === grp.code) ? prev : [grp, ...prev]
          )
        }
        onUpdateGroup={(updated) =>
          persistGroups((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
        }
        onLeaveGroup={(id) =>
          persistGroups((prev) => prev.filter((p) => p.id !== id))
        }
        onCreateGroup={(grp) => persistGroups((prev) => [grp, ...prev])}
        onJoinRoomCode={(code) => joinCollaborativeRoom(code)}
        onOpenGroupInEditor={(grp) => {
          setSocialModalOpen(false);
          handleOpenGroupInEditor(grp);
        }}
      />

      <MentorDirectoryModal
        open={mentorModalOpen}
        onClose={() => setMentorModalOpen(false)}
        scopeKey={`project:${draft.id || "main"}`}
        scopeTitle={draft.title || draft.actionCode}
        scopeKind="project"
        defaultActionCode={draft.actionCode}
      />
    </>
  );
}
