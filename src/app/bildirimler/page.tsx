"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCheck,
  FolderKanban,
  UserCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import type { ActionCode, CallYear } from "@/lib/erasmus/rules";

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
interface CollabNotificationsExt {
  incomingProjectInvites: ProjectInviteLocal[];
  respondToProjectInvite: (
    projectId: string,
    decision: "accepted" | "declined"
  ) => Promise<{ ok: boolean; reason?: string }>;
}

function roleLabelTr(role: SharedRoleLocal): string {
  if (role === "editor") return "Düzenleyici";
  if (role === "commenter") return "Yorumcu";
  return "Okuyucu";
}

export default function NotificationsPage() {
  const router = useRouter();
  const {
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    colleagues,
    acceptColleagueInvite,
    declineOrRemoveColleague,
    incomingProjectInvites = [],
    respondToProjectInvite,
  } = useErasMoveL() as ReturnType<typeof useErasMoveL> &
    Partial<CollabNotificationsExt>;

  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);

  const pendingFriendRequests = useMemo(
    () => colleagues.filter((c) => c.relationStatus === "pending_incoming"),
    [colleagues]
  );

  // Üstte etkileşimli onay kartlarında hâlihazırda gösterilen proj-inv-* ve friend-req-* kayıtlarını çift göstermemek için süz
  const generalNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (n.id.startsWith("proj-inv-") && incomingProjectInvites.length > 0) {
        const shownAbove = incomingProjectInvites.some(
          (inv) =>
            n.id === `proj-inv-${inv.id}` ||
            n.id === `proj-inv-${inv.projectId}` ||
            n.id.includes(inv.projectId) ||
            n.href.includes(encodeURIComponent(inv.projectId)) ||
            n.href.includes(inv.projectId)
        );
        if (shownAbove) return false;
      }
      if (n.id.startsWith("friend-req-") && pendingFriendRequests.length > 0) {
        const shownAbove = pendingFriendRequests.some(
          (c) =>
            n.id === `friend-req-${c.id}` ||
            n.id.includes(c.id) ||
            (c.peerUid && n.id.includes(c.peerUid)) ||
            n.body.toLocaleLowerCase("tr-TR").includes(c.name.toLocaleLowerCase("tr-TR"))
        );
        if (shownAbove) return false;
      }
      return true;
    });
  }, [notifications, incomingProjectInvites, pendingFriendRequests]);

  const handleProjectDecision = async (
    projectId: string,
    decision: "accepted" | "declined"
  ) => {
    if (!respondToProjectInvite || busyProjectId === projectId) return;
    setBusyProjectId(projectId);
    try {
      await respondToProjectInvite(projectId, decision);
      if (decision === "accepted") {
        router.push(
          `/gelistirme?mode=manual&room=${encodeURIComponent(projectId)}`
        );
      }
    } finally {
      setBusyProjectId(null);
    }
  };

  const hasApprovalCards =
    incomingProjectInvites.length > 0 || pendingFriendRequests.length > 0;

  return (
    <AppShell pageBadge="BİLDİRİM MERKEZİ">
      <main className="w-full max-w-[920px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Bildirim ve Onay Merkezi
            </h1>
            <p className="text-body-sm text-light-on-surface-variant">
              Ortak proje davetleri, arkadaşlık istekleri, ortak düzenleme yorumları ve kural güncellemeleri.
            </p>
          </div>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-sm"
          >
            <CheckCheck className="w-4 h-4 text-light-primary" />
            <span>Tümünü Okundu İşaretle</span>
          </button>
        </header>

        {/* 1. BEKLEYEN PROJE DAVETLERİ */}
        {incomingProjectInvites.length > 0 && (
          <section
            aria-label="Bekleyen Proje Davetleri"
            className="p-gutter-md rounded-md border-2 border-light-secondary/70 bg-gradient-to-br from-rose-50/85 via-white to-purple-50/75 flex flex-col gap-3 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-light-secondary" />
                <h2 className="font-headline text-title-md text-light-on-surface">
                  Bekleyen Proje Davetleri ({incomingProjectInvites.length})
                </h2>
              </div>
              <span className="font-mono text-[11px] text-light-secondary font-semibold">
                Onayladığınızda ortak proje odasına katılırsınız
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {incomingProjectInvites.map((inv) => {
                const isBusy = busyProjectId === inv.projectId;
                return (
                  <article
                    key={inv.id}
                    className="p-3.5 rounded-sm bg-white border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-title text-title-md text-light-on-surface">
                          {inv.projectTitle || inv.actionCode}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-secondary/15 text-light-secondary font-bold">
                          {inv.actionCode} ({inv.callYear})
                        </span>
                        <span className="font-label text-[11px] px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary border border-light-primary/30">
                          Yetki: {roleLabelTr(inv.role)}
                        </span>
                      </div>
                      <p className="text-body-sm text-light-on-surface-variant">
                        Davet eden:{" "}
                        <strong className="text-light-on-surface">
                          {inv.inviterName}
                        </strong>{" "}
                        ({inv.inviterCountry})
                        {inv.inviterInstitution
                          ? ` · ${inv.inviterInstitution}`
                          : ""}
                        {inv.updatedAtLabel ? ` · ${inv.updatedAtLabel}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleProjectDecision(inv.projectId, "accepted")
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-label text-label-sm shadow-sm transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        <span>Onayla ve Projeyi Aç</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleProjectDecision(inv.projectId, "declined")
                        }
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-white hover:border-light-error text-light-error disabled:opacity-60 font-label text-label-sm transition-colors"
                      >
                        <X className="w-4 h-4" />
                        <span>Reddet</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. BEKLEYEN ARKADAŞLIK İSTEKLERİ */}
        {pendingFriendRequests.length > 0 && (
          <section
            aria-label="Bekleyen Arkadaşlık İstekleri"
            className="p-gutter-md rounded-md border-2 border-amber-400/80 bg-amber-50/75 flex flex-col gap-3 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-700" />
                <h2 className="font-headline text-title-md text-light-on-surface">
                  Bekleyen Arkadaşlık İstekleri ({pendingFriendRequests.length})
                </h2>
              </div>
              <span className="font-mono text-[11px] text-amber-900 font-semibold">
                Yalnızca onayladığınız kişiler Arkadaşlarım listesine eklenir
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {pendingFriendRequests.map((req) => (
                <article
                  key={req.id}
                  className="p-3.5 rounded-sm bg-white border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-title text-title-md text-light-on-surface">
                        {req.name}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-amber-100 text-amber-900 font-bold">
                        {req.countryIso2}
                      </span>
                    </div>
                    <p className="text-body-sm text-light-on-surface-variant">
                      {req.institution}
                      {req.city ? ` · ${req.city}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => acceptColleagueInvite(req.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white font-label text-label-sm shadow-sm transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Onayla</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => declineOrRemoveColleague(req.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-white hover:border-light-error text-light-error font-label text-label-sm transition-colors"
                    >
                      <X className="w-4 h-4" />
                      <span>Reddet</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 3. GENEL BİLDİRİM AKIŞI */}
        {generalNotifications.length === 0 && !hasApprovalCards ? (
          <div className="p-gutter-xl rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-2">
            <Bell className="w-8 h-8 text-light-on-surface-variant" />
            <span className="font-title text-title-md">Yeni bildiriminiz yok</span>
          </div>
        ) : generalNotifications.length > 0 ? (
          <div className="flex flex-col gap-2">
            {hasApprovalCards && (
              <h2 className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant pt-1">
                Diğer Bildirimler ({generalNotifications.length})
              </h2>
            )}
            {generalNotifications.map((n) => (
              <article
                key={n.id}
                className={`p-gutter-md rounded-sm border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  n.read
                    ? "bg-light-surface-container-lowest border-light-outline-variant"
                    : "bg-light-surface-container-low border-2 border-light-primary-container"
                }`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-light-secondary" />
                    )}
                    <span className="font-title text-title-md text-light-on-surface">
                      {n.title}
                    </span>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      {n.timestamp}
                    </span>
                  </div>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {n.body}
                  </p>
                </div>

                <Link
                  href={n.href}
                  onClick={() => markNotificationRead(n.id)}
                  className="shrink-0 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm text-center"
                >
                  İlgili Ekranı Aç
                </Link>
              </article>
            ))}
          </div>
        ) : null}
      </main>
    </AppShell>
  );
}
