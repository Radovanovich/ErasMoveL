"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import { useErasMoveL } from "@/context/ErasMoveLContext";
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

  const { colleagues } = useErasMoveL();
  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [inviteRole, setInviteRole] = useState<"viewer" | "commenter" | "editor">("editor");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // draft.id değiştiğinde önceki oda durumunu sıfırla
  useEffect(() => {
    setSession(existingShare);
    setProject(null);
    setToast(null);
    setError(null);
    setCopiedId(null);
  }, [draft.id, existingShare]);

  // Escape tuşu ile modalı kapat
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const init = async () => {
      setLoading(true);
      setError(null);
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
          // Yalnızca 404 durumunda yeni paylaşım odası oluştur; geçici hatalarda hata göster
          if (res.status !== 404) {
            let message = "Mevcut paylaşım odasına erişilemedi. Lütfen tekrar deneyin.";
            try {
              const errData = await res.json();
              if (errData?.messageTr) message = errData.messageTr;
            } catch {
              // ignore non-JSON error body
            }
            throw new Error(message);
          }
        }

        // Create new share room for this draft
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
          throw new Error(created.messageTr || "Paylaşım odası oluşturulamadı.");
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

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = colleagues.find((c) => c.id === selectedFriendId);
    if (!session || !chosen) return;
    setError(null);
    setToast(null);
    const derivedEmail = `${chosen.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "")}@${chosen.countryIso2.toLowerCase()}.erasmovel.local`;
    try {
      const res = await fetch(`/api/collab/projects/${encodeURIComponent(session.shareId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: session.ownerToken,
          action: "add_collaborator",
          collaborator: {
            name: chosen.name,
            email: derivedEmail,
            role: inviteRole,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.messageTr || "Katılımcı eklenemedi.");
        return;
      }
      setProject(data.project as PublicSharedProjectView);
      setSelectedFriendId("");
      setToast(`${chosen.name} "${ROLE_LABELS[inviteRole]}" olarak projeye dahil edildi.`);
    } catch {
      setError("Katılımcı eklenirken bağlantı hatası oluştu.");
    }
  };

  const handleRoleChange = async (
    collaboratorId: string,
    role: "viewer" | "commenter" | "editor"
  ) => {
    if (!session) return;
    setError(null);
    setToast(null);
    try {
      const res = await fetch(`/api/collab/projects/${encodeURIComponent(session.shareId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: session.ownerToken,
          action: "update_role",
          collaboratorId,
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.messageTr || "Üye yetkisi güncellenemedi.");
        return;
      }
      setProject(data.project as PublicSharedProjectView);
      setToast("Üye yetkisi güncellendi.");
    } catch {
      setError("Üye yetkisi güncellenirken bağlantı hatası oluştu.");
    }
  };

  const handleRemove = async (collaboratorId: string) => {
    if (!session) return;
    setError(null);
    setToast(null);
    try {
      const res = await fetch(`/api/collab/projects/${encodeURIComponent(session.shareId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: session.ownerToken,
          action: "remove_collaborator",
          collaboratorId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.messageTr || "Üye projeden çıkarılamadı.");
        return;
      }
      setProject(data.project as PublicSharedProjectView);
      setToast("Üye projeden çıkarıldı.");
    } catch {
      setError("Üye çıkarılırken bağlantı hatası oluştu.");
    }
  };

  const handleLinkAccess = async (linkAccess: LinkAccessMode) => {
    if (!session) return;
    setError(null);
    setToast(null);
    try {
      const res = await fetch(`/api/collab/projects/${encodeURIComponent(session.shareId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: session.ownerToken,
          action: "update_link_access",
          linkAccess,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.messageTr || "Genel bağlantı erişimi güncellenemedi.");
        return;
      }
      setProject(data.project as PublicSharedProjectView);
      setToast("Genel bağlantı erişimi güncellendi.");
    } catch {
      setError("Genel bağlantı erişimi güncellenirken bağlantı hatası oluştu.");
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
      <div className="w-full max-w-[600px] bg-light-surface-container-lowest border border-light-outline-variant rounded-sm shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <header className="px-5 py-3.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-headline text-title-md text-light-on-surface truncate">
                Projeye Dahil Et
              </h2>
              <p className="text-[11px] text-light-on-surface-variant truncate">
                {draft.title || "İsimsiz Proje"} · Google Docs / Canva tarzı uzaktan ortak düzenleme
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
          {loading && (
            <p className="text-body-sm text-light-on-surface-variant">
              Paylaşım odası hazırlanıyor…
            </p>
          )}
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

          {/* Arkadaşlardan Seçerek Projeye Dahil Et */}
          <form onSubmit={handleAddCollaborator} className="flex flex-col gap-2">
            <label className="font-label text-label-sm text-light-on-surface">
              Arkadaşlarınızdan Seçerek Projeye Katılımcı Ekle
            </label>
            {colleagues.length === 0 ? (
              <p className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-[12px] text-light-on-surface-variant">
                Henüz arkadaşınız bulunmuyor. Önce <strong>Arkadaşlarım</strong> bölümünden arkadaş ekleyin; eklediğiniz arkadaşlar burada seçilebilir olacaktır.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto] gap-2">
                <select
                  required
                  value={selectedFriendId}
                  onChange={(e) => setSelectedFriendId(e.target.value)}
                  aria-label="Arkadaş seçin"
                  className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                >
                  <option value="">Arkadaş seçin...</option>
                  {colleagues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.countryIso2}) — {c.institution}
                    </option>
                  ))}
                </select>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as "viewer" | "commenter" | "editor")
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
                  disabled={!session || loading || !selectedFriendId}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Dahil Et</span>
                </button>
              </div>
            )}
          </form>

          {/* Erişimi Olan Kişiler */}
          {project && (
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm text-light-on-surface">
                Erişimi Olan Kişiler ({project.collaborators.length + 1})
              </span>
              <div className="border border-light-outline-variant rounded-sm divide-y divide-light-outline-variant">
                <div className="px-3 py-2 flex items-center justify-between gap-2 bg-light-surface-container-low/40 text-[12.5px]">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{project.ownerName}</div>
                    <div className="text-[11px] text-light-on-surface-variant truncate">
                      {project.ownerEmail}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-sm bg-light-primary/15 text-light-primary font-mono text-[11px] shrink-0">
                    Sahip
                  </span>
                </div>

                {project.collaborators.map((member) => (
                  <div
                    key={member.id}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{member.name}</div>
                      <div className="text-[11px] text-light-on-surface-variant truncate">
                        {member.email}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={member.role}
                        onChange={(e) =>
                          handleRoleChange(
                            member.id,
                            e.target.value as "viewer" | "commenter" | "editor"
                          )
                        }
                        aria-label={`${member.name} yetkisi`}
                        className="px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-[11.5px]"
                      >
                        <option value="editor">Düzenleyici</option>
                        <option value="commenter">Yorumcu</option>
                        <option value="viewer">Okuyucu</option>
                      </select>
                      {member.inviteToken && (
                        <button
                          type="button"
                          onClick={() =>
                            copyText(buildUrl(member.inviteToken), member.id)
                          }
                          title="Kişisel davet bağlantısını kopyala"
                          className="p-1.5 rounded-sm border border-light-outline-variant bg-white hover:bg-light-surface-container text-light-on-surface"
                        >
                          {copiedId === member.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemove(member.id)}
                        title="Projeden çıkar"
                        className="p-1.5 rounded-sm border border-light-outline-variant bg-white hover:bg-red-50 text-light-error"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Genel Bağlantı Erişimi */}
          {project && (
            <div className="p-3 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12.5px] font-medium">
                  {project.linkAccess === "restricted" ? (
                    <Lock className="w-4 h-4 text-light-on-surface-variant" />
                  ) : (
                    <Globe className="w-4 h-4 text-emerald-700" />
                  )}
                  <span>Genel Erişim</span>
                </div>
                <select
                  value={project.linkAccess}
                  onChange={(e) =>
                    handleLinkAccess(e.target.value as LinkAccessMode)
                  }
                  aria-label="Genel bağlantı erişimi"
                  className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-white text-[12px]"
                >
                  <option value="restricted">Kısıtlı (Sadece davet edilenler)</option>
                  <option value="viewer_link">Bağlantıya sahip olan: Okuyucu</option>
                  <option value="editor_link">Bağlantıya sahip olan: Düzenleyici</option>
                </select>
              </div>
              <p className="text-[11px] text-light-on-surface-variant">
                {project.linkAccess === "restricted"
                  ? "Yalnızca yukarıdan dahil ettiğiniz kişiler kişisel bağlantılarıyla erişebilir."
                  : project.linkAccess === "viewer_link"
                  ? "Genel bağlantıyı açan herkes projeyi salt okunur görüntüleyebilir."
                  : "Genel bağlantıyı açan herkes projeyi uzaktan düzenleyebilir."}
              </p>
            </div>
          )}
        </div>

        <footer className="px-5 py-3 bg-light-surface-container-low border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!session}
            onClick={() =>
              copyText(
                buildUrl(),
                "general",
                project?.linkAccess === "restricted"
                  ? "Uyarı: Bağlantı kopyalandı ancak Genel Erişim 'Kısıtlı' olduğu için yalnızca davet edilen kişiler kişisel bağlantılarıyla açabilir."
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
