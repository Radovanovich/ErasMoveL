"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import {
  ProjectCollaborationInvite,
  SharedProjectMemberRole,
  useErasMoveL,
} from "@/context/ErasMoveLContext";
import type {
  CollaboratorRole,
  LinkAccessMode,
  PublicSharedProjectView,
} from "@/lib/collaboration/shared-projects";

const ROLE_LABELS: Record<CollaboratorRole, string> = {
  owner: "Sahip",
  editor: "Düzenleyici",
  commenter: "Yorumcu",
  viewer: "Okuyucu",
};

interface ShareSession {
  shareId: string;
  ownerToken: string;
}

interface ProjectShareModalProps {
  open: boolean;
  onClose: () => void;
  draft: ProjectPreparationDraft;
  ownerName?: string;
  ownerEmail?: string;
  existingShare?: ShareSession | null;
  onShareReady?: (session: ShareSession) => void;
}

export function ProjectShareModal({
  open,
  onClose,
  draft,
  ownerName = "Proje Sahibi",
  ownerEmail = "owner@erasmovel.local",
  existingShare = null,
  onShareReady,
}: ProjectShareModalProps) {
  const [session, setSession] = useState<ShareSession | null>(existingShare);
  const [project, setProject] = useState<PublicSharedProjectView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const {
    authUser,
    activeRoomCode,
    colleagues,
    inviteFriendToProject,
    listProjectRoomInvites,
    updateProjectMemberRole,
    removeProjectMember,
  } = useErasMoveL();

  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [inviteRole, setInviteRole] =
    useState<SharedProjectMemberRole>("editor");
  const [submittingInvite, setSubmittingInvite] = useState(false);
  const [roomInvites, setRoomInvites] = useState<ProjectCollaborationInvite[]>(
    []
  );
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [busyMemberUid, setBusyMemberUid] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const confirmedFriends = useMemo(
    () =>
      colleagues.filter(
        (c) => c.relationStatus === "connected" && Boolean(c.peerUid)
      ),
    [colleagues]
  );

  const pendingFriendRequestsCount = useMemo(
    () =>
      colleagues.filter(
        (c) =>
          c.relationStatus === "pending_outgoing" ||
          c.relationStatus === "pending_incoming"
      ).length,
    [colleagues]
  );

  const targetProjectId = useMemo(() => {
    if (!authUser?.isFirebaseAuth) return "";
    const ownPrefix = `prj_${authUser.uid.slice(0, 8)}_`;
    if (activeRoomCode.startsWith(ownPrefix)) return activeRoomCode;
    const cleanDraftId =
      (draft.id || "main").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20) ||
      "main";
    return `${ownPrefix}${cleanDraftId}`;
  }, [activeRoomCode, authUser, draft.id]);

  const refreshRoomInvites = useCallback(
    async (projectIdOverride?: string, silent = false) => {
      const pid = projectIdOverride || targetProjectId;
      if (!pid || !authUser?.isFirebaseAuth) {
        setRoomInvites([]);
        return;
      }
      if (!silent) setInvitesLoading(true);
      try {
        const list = await listProjectRoomInvites(pid);
        setRoomInvites(list);
      } finally {
        if (!silent) setInvitesLoading(false);
      }
    },
    [authUser, listProjectRoomInvites, targetProjectId]
  );

  // draft.id değiştiğinde önceki oda durumunu sıfırla
  useEffect(() => {
    setSession(existingShare);
    setProject(null);
    setToast(null);
    setError(null);
    setCopiedId(null);
  }, [draft.id, existingShare]);

  // Modal açıldığında gerçek zamanlı Firestore proje davetlerini yükle
  useEffect(() => {
    if (!open || !authUser?.isFirebaseAuth || !targetProjectId) return;
    void refreshRoomInvites(targetProjectId);
  }, [open, authUser, targetProjectId, refreshRoomInvites]);

  // Bekleyen davet varken onay durumunu canlı tazele
  useEffect(() => {
    if (
      !open ||
      !authUser?.isFirebaseAuth ||
      !targetProjectId ||
      !roomInvites.some((inv) => inv.status === "pending")
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      void refreshRoomInvites(targetProjectId, true);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [open, authUser, targetProjectId, roomInvites, refreshRoomInvites]);

  // Escape tuşu ile modalı kapat
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Harici bağlantı (isteğe bağlı /paylasim/[shareId]) oturumunu hazırla
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const init = async () => {
      setLoading(true);
      try {
        const storageKey = `erasmovel_share_${draft.id}`;
        let active = existingShare;
        if (!active && typeof window !== "undefined") {
          const saved = window.localStorage.getItem(storageKey);
          if (saved) {
            try {
              active = JSON.parse(saved) as ShareSession;
            } catch {
              active = null;
            }
          }
        }

        if (active) {
          const res = await fetch(
            `/api/collab/projects/${encodeURIComponent(active.shareId)}?token=${encodeURIComponent(active.ownerToken)}`
          );
          if (res.ok) {
            const data = await res.json();
            if (!cancelled) {
              setSession(active);
              setProject(data.project as PublicSharedProjectView);
              setLoading(false);
            }
            return;
          }
          if (res.status !== 404) {
            let message =
              "Mevcut paylaşım odasına erişilemedi. Lütfen tekrar deneyin.";
            try {
              const errData = await res.json();
              if (errData?.messageTr) message = errData.messageTr;
            } catch {
              // ignore non-JSON error body
            }
            throw new Error(message);
          }
        }

        const createRes = await fetch("/api/collab/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draft,
            ownerName,
            ownerEmail,
            linkAccess: "restricted",
          }),
        });
        const created = await createRes.json();
        if (!createRes.ok) {
          throw new Error(
            created.messageTr || "Paylaşım odası oluşturulamadı."
          );
        }
        const nextSession: ShareSession = {
          shareId: created.shareId,
          ownerToken: created.ownerToken,
        };
        if (typeof window !== "undefined") {
          window.localStorage.setItem(storageKey, JSON.stringify(nextSession));
        }
        if (!cancelled) {
          setSession(nextSession);
          setProject(created.project as PublicSharedProjectView);
          onShareReady?.(nextSession);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Bağlantı hatası.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draft.id]);

  if (!open) return null;

  const copyText = async (text: string, id: string, customToast?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setToast(customToast || "Bağlantı panoya kopyalandı.");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setError("Bağlantı kopyalanamadı.");
    }
  };

  const buildUrl = (token?: string) => {
    if (!session || typeof window === "undefined") return "";
    const base = `${window.location.origin}/paylasim/${session.shareId}`;
    return token ? `${base}?token=${encodeURIComponent(token)}` : base;
  };

  const handleInviteConfirmedFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = confirmedFriends.find((c) => c.id === selectedFriendId);
    if (!chosen) return;
    setError(null);
    setToast(null);
    setSubmittingInvite(true);
    try {
      const res = await inviteFriendToProject(chosen, inviteRole, draft);
      if (!res.ok) {
        setError(res.reason || "Proje daveti gönderilemedi.");
        return;
      }
      setSelectedFriendId("");
      setToast(
        `${chosen.name} "${ROLE_LABELS[inviteRole]}" rolüyle projeye davet edildi. Projeyi görebilmesi için daveti onaylaması bekleniyor.`
      );
      await refreshRoomInvites(res.projectId);
    } catch {
      setError("Proje daveti gönderilirken bağlantı hatası oluştu.");
    } finally {
      setSubmittingInvite(false);
    }
  };

  const handleFirestoreRoleChange = async (
    invite: ProjectCollaborationInvite,
    nextRole: SharedProjectMemberRole
  ) => {
    setError(null);
    setToast(null);
    setBusyMemberUid(invite.recipientUid);
    try {
      const ok = await updateProjectMemberRole(
        invite.projectId,
        invite.recipientUid,
        nextRole
      );
      if (!ok) {
        setError("Üye rolü güncellenemedi.");
        return;
      }
      setRoomInvites((prev) =>
        prev.map((item) =>
          item.recipientUid === invite.recipientUid
            ? { ...item, role: nextRole }
            : item
        )
      );
      setToast(
        `${invite.recipientName} için proje rolü "${ROLE_LABELS[nextRole]}" olarak güncellendi.`
      );
    } finally {
      setBusyMemberUid(null);
    }
  };

  const handleFirestoreRemoveMember = async (
    invite: ProjectCollaborationInvite
  ) => {
    setError(null);
    setToast(null);
    setBusyMemberUid(invite.recipientUid);
    try {
      const ok = await removeProjectMember(
        invite.projectId,
        invite.recipientUid
      );
      if (!ok) {
        setError("Üye projeden çıkarılamadı.");
        return;
      }
      setRoomInvites((prev) =>
        prev.filter((item) => item.recipientUid !== invite.recipientUid)
      );
      setToast(`${invite.recipientName} proje davet/erişim listesinden çıkarıldı.`);
    } finally {
      setBusyMemberUid(null);
    }
  };

  const handleLinkAccess = async (linkAccess: LinkAccessMode) => {
    if (!session) return;
    setError(null);
    setToast(null);
    try {
      const res = await fetch(
        `/api/collab/projects/${encodeURIComponent(session.shareId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: session.ownerToken,
            action: "update_link_access",
            linkAccess,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.messageTr || "Genel bağlantı erişimi güncellenemedi.");
        return;
      }
      setProject(data.project as PublicSharedProjectView);
      setToast("Harici bağlantı erişimi güncellendi.");
    } catch {
      setError(
        "Harici bağlantı erişimi güncellenirken bağlantı hatası oluştu."
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Projeye Dahil Et ve Uzaktan Paylaşım"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[640px] bg-light-surface-container-lowest border border-light-outline-variant rounded-sm shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <header className="px-5 py-3.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Users
              className="w-5 h-5 text-light-primary shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-headline text-title-md text-light-on-surface truncate">
                Projeye Dahil Et
              </h2>
              <p className="text-[11px] text-light-on-surface-variant truncate">
                {draft.title || "İsimsiz Proje"} · Karşılıklı onaylı gerçek
                zamanlı ortak çalışma
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-error hover:bg-white"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {error && (
            <div className="p-2.5 rounded-sm bg-red-50 border border-red-300 text-[12px] text-red-900">
              {error}
            </div>
          )}
          {toast && (
            <div className="p-2.5 rounded-sm bg-emerald-50 border border-emerald-300 text-[12px] text-emerald-900">
              {toast}
            </div>
          )}

          {/* 1. BİRİNCİL: Arkadaşlarımdan Projeye Davet Et (Gerçek Firestore Daveti + Onay Kapısı) */}
          <form
            onSubmit={handleInviteConfirmedFriend}
            className="p-3.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low/30 flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <label className="font-label text-label-sm text-light-on-surface flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-light-primary" />
                <span>Arkadaşlarımdan Projeye Davet Et</span>
              </label>
              <span className="text-[11px] text-light-on-surface-variant">
                Davet onayı zorunludur
              </span>
            </div>

            {!authUser?.isFirebaseAuth ? (
              <p className="p-2.5 rounded-sm bg-amber-50 border border-amber-200 text-[12px] text-amber-900">
                Arkadaşlarınıza gerçek zamanlı proje daveti ve bildirim
                göndermek için Google hesabınızla oturum açın.
              </p>
            ) : confirmedFriends.length === 0 ? (
              <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-[12px] text-light-on-surface-variant flex flex-col gap-1">
                <p>
                  Henüz onaylanmış arkadaşınız bulunmuyor. Yalnızca arkadaşlık
                  isteğinizi onaylamış kişileri projeye davet edebilirsiniz.
                </p>
                {pendingFriendRequestsCount > 0 && (
                  <p className="text-amber-800 font-medium">
                    Onay bekleyen {pendingFriendRequestsCount} arkadaşlık
                    isteğiniz var; karşı taraf onayladığında bu listede
                    görünecektir.
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_136px_auto] gap-2">
                  <select
                    required
                    value={selectedFriendId}
                    onChange={(e) => setSelectedFriendId(e.target.value)}
                    aria-label="Onaylı arkadaş seçin"
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                  >
                    <option value="">Onaylı arkadaş seçin...</option>
                    {confirmedFriends.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.countryIso2}) — {c.institution}
                      </option>
                    ))}
                  </select>
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as SharedProjectMemberRole)
                    }
                    aria-label="Üye rolü"
                    className="px-2 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                  >
                    <option value="editor">Düzenleyici</option>
                    <option value="commenter">Yorumcu</option>
                    <option value="viewer">Okuyucu</option>
                  </select>
                  <button
                    type="submit"
                    disabled={submittingInvite || !selectedFriendId}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {submittingInvite ? "Gönderiliyor…" : "Davet Gönder"}
                    </span>
                  </button>
                </div>
                {pendingFriendRequestsCount > 0 && (
                  <p className="text-[11px] text-amber-800 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Onay bekleyen {pendingFriendRequestsCount} arkadaşlık
                      isteği bulunuyor. Arkadaşlık onaylandığında projeye davet
                      edilebilir.
                    </span>
                  </p>
                )}
              </>
            )}
          </form>

          {/* 2. CANLI LİSTE: Davet Edilen Arkadaşlar ve Onay Durumu */}
          {authUser?.isFirebaseAuth && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface">
                  Davet Edilen Arkadaşlar ve Onay Durumu ({roomInvites.length})
                </span>
                <button
                  type="button"
                  onClick={() => void refreshRoomInvites()}
                  disabled={invitesLoading}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-sm border border-light-outline-variant bg-white hover:bg-light-surface-container-low text-[11px] text-light-on-surface-variant disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${invitesLoading ? "animate-spin" : ""}`}
                  />
                  <span>Yenile</span>
                </button>
              </div>

              <div className="border border-light-outline-variant rounded-sm divide-y divide-light-outline-variant bg-white">
                <div className="px-3 py-2 flex items-center justify-between gap-2 bg-light-surface-container-low/40 text-[12.5px]">
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {authUser.displayName || ownerName}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant truncate">
                      {authUser.email || ownerEmail}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-sm bg-light-primary/15 text-light-primary font-mono text-[11px] shrink-0">
                    Sahip
                  </span>
                </div>

                {roomInvites.length === 0 ? (
                  <div className="px-3 py-3 text-[12px] text-light-on-surface-variant">
                    {invitesLoading
                      ? "Davet durumu yükleniyor…"
                      : "Bu projeye henüz arkadaş daveti gönderilmedi. Davet gönderilen kişiler onaylayana kadar projeyi görüntüleyemez."}
                  </div>
                ) : (
                  roomInvites.map((inv) => {
                    const isBusy = busyMemberUid === inv.recipientUid;
                    return (
                      <div
                        key={inv.id}
                        className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
                      >
                        <div className="min-w-0 flex flex-col gap-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium truncate">
                              {inv.recipientName}
                            </span>
                            {inv.status === "pending" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[10.5px] font-medium">
                                Onay Bekliyor
                              </span>
                            )}
                            {inv.status === "accepted" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-[10.5px] font-medium">
                                Onayladı · Katıldı ✓
                              </span>
                            )}
                            {inv.status === "declined" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-300 text-[10.5px] font-medium">
                                Reddetti
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-light-on-surface-variant">
                            Son güncelleme: {inv.updatedAtLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <select
                            value={inv.role}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleFirestoreRoleChange(
                                inv,
                                e.target.value as SharedProjectMemberRole
                              )
                            }
                            aria-label={`${inv.recipientName} rolü`}
                            className="px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-[11.5px] disabled:opacity-50"
                          >
                            <option value="viewer">Okuyucu</option>
                            <option value="commenter">Yorumcu</option>
                            <option value="editor">Düzenleyici</option>
                          </select>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleFirestoreRemoveMember(inv)}
                            title="Daveti / erişimi kaldır"
                            className="p-1.5 rounded-sm border border-light-outline-variant bg-white hover:bg-red-50 text-light-error disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 3. İKİNCİL: Harici Bağlantı ile Paylaş (İsteğe Bağlı) */}
          <div className="p-3.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-light-on-surface">
                <Link2 className="w-4 h-4 text-light-on-surface-variant" />
                <span>Harici Bağlantı ile Paylaş (İsteğe Bağlı)</span>
              </div>
              {loading && (
                <span className="text-[11px] text-light-on-surface-variant">
                  Hazırlanıyor…
                </span>
              )}
            </div>

            {project && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[12px]">
                    {project.linkAccess === "restricted" ? (
                      <Lock className="w-3.5 h-3.5 text-light-on-surface-variant" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-emerald-700" />
                    )}
                    <span>Genel Bağlantı Erişimi</span>
                  </div>
                  <select
                    value={project.linkAccess}
                    onChange={(e) =>
                      void handleLinkAccess(e.target.value as LinkAccessMode)
                    }
                    aria-label="Genel bağlantı erişimi"
                    className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-white text-[12px]"
                  >
                    <option value="restricted">
                      Kısıtlı (Kapalı)
                    </option>
                    <option value="viewer_link">
                      Bağlantıya sahip olan: Okuyucu
                    </option>
                    <option value="editor_link">
                      Bağlantıya sahip olan: Düzenleyici
                    </option>
                  </select>
                </div>
                <p className="text-[11px] text-light-on-surface-variant">
                  {project.linkAccess === "restricted"
                    ? "Harici bağlantı kapalıdır. Projeye yalnızca yukarıdan davet ettiğiniz ve daveti onaylayan arkadaşlarınız katılabilir."
                    : project.linkAccess === "viewer_link"
                    ? "Harici bağlantıyı açan kişiler projeyi salt okunur görüntüleyebilir."
                    : "Harici bağlantıyı açan kişiler projeyi uzaktan düzenleyebilir."}
                </p>
              </>
            )}
          </div>
        </div>

        <footer className="px-5 py-3 bg-light-surface-container-low border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!session}
            onClick={() =>
              void copyText(
                buildUrl(),
                "general",
                project?.linkAccess === "restricted"
                  ? "Uyarı: Harici bağlantı kopyalandı ancak erişim 'Kısıtlı' olduğu için bağlantı erişimi açılmadıkça görüntülenemez."
                  : undefined
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-primary text-light-primary bg-white hover:bg-light-primary/5 font-label text-label-sm disabled:opacity-50"
          >
            {copiedId === "general" ? (
              <Check className="w-4 h-4 text-emerald-700" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>Bağlantıyı Kopyala</span>
          </button>

          <div className="flex items-center gap-2">
            {session && (
              <a
                href={buildUrl(session.ownerToken)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Uzaktan Düzenleme Ekranını Aç</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-white text-light-on-surface font-label text-label-sm"
            >
              Tamam
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
