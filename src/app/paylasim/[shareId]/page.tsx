"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  Save,
  UserPlus,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectShareModal } from "@/components/collaboration/ProjectShareModal";
import type {
  CollaboratorRole,
  PublicSharedProjectView,
} from "@/lib/collaboration/shared-projects";

const ROLE_META: Record<
  CollaboratorRole,
  { label: string; badgeClass: string; helper: string }
> = {
  owner: {
    label: "Sahip",
    badgeClass: "bg-light-primary text-light-on-primary",
    helper: "Tam yetkiye sahipsiniz: düzenleyebilir, yorum yapabilir ve kişi dahil edebilirsiniz.",
  },
  editor: {
    label: "Düzenleyici",
    badgeClass: "bg-emerald-700 text-white",
    helper: "Bu projeyi uzaktan düzenleyebilir ve yorum ekleyebilirsiniz.",
  },
  commenter: {
    label: "Yorumcu",
    badgeClass: "bg-amber-600 text-white",
    helper: "Proje metinleri salt okunurdur; sağdaki panelden yorum bırakabilirsiniz.",
  },
  viewer: {
    label: "Okuyucu",
    badgeClass: "bg-slate-600 text-white",
    helper: "Bu projeyi yalnızca okuyabilirsiniz (salt okunur mod).",
  },
};

export default function SharedProjectRemotePage() {
  const params = useParams<{ shareId: string }>();
  const searchParams = useSearchParams();
  const shareId = params.shareId;
  const token = searchParams.get("token") || "";

  const [project, setProject] = useState<PublicSharedProjectView | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pollWarning, setPollWarning] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const [actorName, setActorName] = useState("");
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const projectRef = useRef<PublicSharedProjectView | null>(null);
  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [summary, setSummary] = useState("");
  const [needsAnalysis, setNeedsAnalysis] = useState("");
  const [objectives, setObjectives] = useState("");
  const [activitiesAndMethodology, setActivitiesAndMethodology] = useState("");
  const [disseminationPlan, setDisseminationPlan] = useState("");
  const [budgetJustification, setBudgetJustification] = useState("");

  const [commentSection, setCommentSection] = useState("Proje Özeti");
  const [commentBody, setCommentBody] = useState("");

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    projectRef.current = project;
  }, [project]);

  const applyServerProject = useCallback((p: PublicSharedProjectView, forceFields = false) => {
    setProject(p);
    projectRef.current = p;
    if (forceFields || !dirtyRef.current) {
      setTitle(p.draft.title || "");
      setTitleEn(p.draft.titleEn || "");
      setSummary(p.draft.summary || "");
      setNeedsAnalysis(p.draft.needsAnalysis || "");
      setObjectives(p.draft.objectives || "");
      setActivitiesAndMethodology(p.draft.activitiesAndMethodology || "");
      setDisseminationPlan(p.draft.disseminationPlan || "");
      setBudgetJustification(p.draft.budgetJustification || "");
    }
  }, []);

  const fetchLatest = useCallback(
    async (forceFields = false) => {
      try {
        const res = await fetch(
          `/api/collab/projects/${encodeURIComponent(shareId)}${
            token ? `?token=${encodeURIComponent(token)}` : ""
          }`,
          { cache: "no-store" }
        );
        let data: { project?: PublicSharedProjectView; messageTr?: string } = {};
        try {
          data = await res.json();
        } catch {
          // ignore non-JSON body
        }
        if (!res.ok) {
          if (res.status === 403 || res.status === 404) {
            setPollWarning(null);
            setErrorMsg(data.messageTr || "Bu projeye erişilemiyor.");
            setProject(null);
            projectRef.current = null;
          } else if (projectRef.current) {
            setPollWarning(
              data.messageTr ||
                "Canlı senkronizasyon geçici olarak aksadı. Mevcut veriler korunuyor."
            );
          } else {
            setErrorMsg(data.messageTr || "Bu projeye erişilemiyor.");
          }
          return;
        }
        setErrorMsg(null);
        setPollWarning(null);
        if (data.project) {
          applyServerProject(data.project, forceFields);
        }
      } catch {
        if (projectRef.current) {
          setPollWarning(
            "Sunucuya geçici olarak bağlanılamadı. Yeniden deneniyor…"
          );
        } else {
          setErrorMsg("Sunucuya bağlanılamadı.");
        }
      } finally {
        setLoading(false);
      }
    },
    [shareId, token, applyServerProject]
  );

  const fetchLatestRef = useRef(fetchLatest);
  useEffect(() => {
    fetchLatestRef.current = fetchLatest;
  }, [fetchLatest]);

  useEffect(() => {
    fetchLatest(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareId, token]);

  // Canlı senkronizasyon (Google Docs / Canva benzeri 4 saniyede bir kontrol)
  const hasProject = Boolean(project);
  useEffect(() => {
    if (!hasProject) return;
    const timer = setInterval(() => {
      fetchLatestRef.current(false);
    }, 4000);
    return () => clearInterval(timer);
  }, [hasProject, shareId, token]);

  const handleRefresh = () => {
    if (dirtyRef.current) {
      const confirmed = window.confirm(
        "Kaydedilmemiş değişiklikleriniz var. Yenilemek bu değişiklikleri silecek. Devam edilsin mi?"
      );
      if (!confirmed) return;
    }
    dirtyRef.current = false;
    setDirty(false);
    setStatusMsg(null);
    fetchLatest(true);
  };

  const handleSave = async () => {
    if (!project || !project.canEdit || saving) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/collab/projects/${encodeURIComponent(shareId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action: "update_draft",
          baseVersion: project.version,
          actorName: actorName.trim() || undefined,
          draftPatch: {
            title,
            titleEn,
            summary,
            needsAnalysis,
            objectives,
            activitiesAndMethodology,
            disseminationPlan,
            budgetJustification,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.messageTr || "Kaydedilemedi.");
        return;
      }
      dirtyRef.current = false;
      setDirty(false);
      applyServerProject(data.project as PublicSharedProjectView, true);
      setStatusMsg(`Değişiklikler kaydedildi (Sürüm v${data.project.version}) ✓`);
    } catch {
      setStatusMsg("Kayıt sırasında bağlantı hatası oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !project.canComment || !commentBody.trim() || commenting) return;
    setCommenting(true);
    try {
      const res = await fetch(`/api/collab/projects/${encodeURIComponent(shareId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action: "add_comment",
          actorName: actorName.trim() || undefined,
          sectionKey: commentSection,
          commentBody,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCommentBody("");
        applyServerProject(data.project as PublicSharedProjectView, false);
        setStatusMsg("Yorumunuz eklendi.");
      } else {
        setStatusMsg(data.messageTr || "Yorum eklenemedi.");
      }
    } catch {
      setStatusMsg("Yorum eklenirken bağlantı hatası oluştu.");
    } finally {
      setCommenting(false);
    }
  };

  const roleMeta = project ? ROLE_META[project.resolvedRole] : null;

  return (
    <AppShell pageBadge="Uzaktan Ortak Düzenleme">
      <main className="w-full max-w-[1280px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/gelistirme"
            className="inline-flex items-center gap-1.5 text-label-md text-light-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Geliştirme Alanına Dön</span>
          </Link>

          {project && roleMeta && (
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-1 rounded-sm font-mono text-[11px] font-bold ${roleMeta.badgeClass}`}>
                Rolünüz: {roleMeta.label}
              </span>
              <span className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-white font-mono text-[11px]">
                Sürüm v{project.version} · Son: {project.updatedBy}
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-outline-variant bg-white hover:bg-light-surface-container text-[12px]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Yenile</span>
              </button>
              {project.canManageMembers && (
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Projeye Dahil Et</span>
                </button>
              )}
            </div>
          )}
        </div>

        {loading && (
          <div className="p-8 rounded-sm border border-light-outline-variant bg-white text-center text-body-sm">
            Paylaşılan proje yükleniyor…
          </div>
        )}

        {!loading && errorMsg && (
          <div className="p-6 rounded-sm border border-red-300 bg-red-50 text-red-950 flex items-start gap-3">
            <Lock className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <strong className="font-headline text-title-sm">Erişim Kısıtlı</strong>
              <p className="text-body-sm">{errorMsg}</p>
            </div>
          </div>
        )}

        {!loading && project && roleMeta && (
          <>
            <div className="p-3 rounded-sm border border-light-primary-container bg-light-surface-container-low/50 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-light-primary shrink-0" />
                <span>{roleMeta.helper}</span>
              </div>
              <input
                type="text"
                value={actorName}
                onChange={(e) => setActorName(e.target.value)}
                placeholder="Görünen adınız (opsiyonel)"
                aria-label="Görünen adınız"
                className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-white text-[12px] w-52"
              />
            </div>

            {pollWarning && (
              <div className="p-2.5 rounded-sm border border-amber-300 bg-amber-50 text-amber-950 text-[12.5px]">
                {pollWarning}
              </div>
            )}

            {statusMsg && (
              <div className="p-2.5 rounded-sm border border-emerald-300 bg-emerald-50 text-emerald-950 text-[12.5px]">
                {statusMsg}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-start">
              {/* Sol: Uzaktan Düzenlenebilir Proje Belgesi */}
              <section className="p-4 sm:p-5 rounded-sm border border-light-outline-variant bg-white flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-2.5">
                  <div>
                    <span className="font-mono text-[11px] text-light-primary font-bold">
                      {project.draft.actionCode} · {project.draft.callYear} {project.draft.callRound}
                    </span>
                    <h1 className="font-headline text-title-lg text-light-on-surface">
                      Ortak Proje Belgesi
                    </h1>
                  </div>
                  {project.canEdit && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>
                        {saving ? "Kaydediliyor…" : "Değişiklikleri Kaydet"}
                      </span>
                    </button>
                  )}
                </div>

                {[
                  { label: "Proje Başlığı (TR)", val: title, set: setTitle, rows: 2 },
                  { label: "Project Title (EN)", val: titleEn, set: setTitleEn, rows: 2 },
                  { label: "Proje Özeti", val: summary, set: setSummary, rows: 4 },
                  { label: "İhtiyaç Analizi", val: needsAnalysis, set: setNeedsAnalysis, rows: 5 },
                  { label: "Amaçlar", val: objectives, set: setObjectives, rows: 4 },
                  { label: "Faaliyetler ve Metodoloji", val: activitiesAndMethodology, set: setActivitiesAndMethodology, rows: 4 },
                  { label: "Yaygınlaştırma Planı", val: disseminationPlan, set: setDisseminationPlan, rows: 3 },
                  { label: "Bütçe Gerekçesi", val: budgetJustification, set: setBudgetJustification, rows: 3 },
                ].map((field) => (
                  <label key={field.label} className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      {field.label}
                    </span>
                    <textarea
                      rows={field.rows}
                      readOnly={!project.canEdit}
                      value={field.val}
                      onChange={(e) => {
                        if (!project.canEdit) return;
                        dirtyRef.current = true;
                        setDirty(true);
                        field.set(e.target.value);
                      }}
                      className={`w-full px-3 py-2 rounded-sm border text-[13px] ${
                        project.canEdit
                          ? "border-light-outline-variant bg-white focus:border-light-primary outline-none"
                          : "border-light-outline-variant/60 bg-light-surface-container-low/50 text-light-on-surface-variant cursor-not-allowed"
                      }`}
                    />
                  </label>
                ))}
              </section>

              {/* Sağ: Canlı Yorumlar & Ekip Listesi */}
              <aside className="flex flex-col gap-4">
                <section className="p-4 rounded-sm border border-light-outline-variant bg-white flex flex-col gap-2">
                  <h2 className="font-headline text-title-sm text-light-on-surface">
                    Ekip ({project.collaborators.length + 1})
                  </h2>
                  <div className="flex flex-col gap-1.5 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium truncate">{project.ownerName}</span>
                      <span className="font-mono text-[10.5px] text-light-primary">Sahip</span>
                    </div>
                    {project.collaborators.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">{m.name}</span>
                        <span className="font-mono text-[10.5px] text-light-on-surface-variant">
                          {ROLE_META[m.role].label}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="p-4 rounded-sm border border-light-outline-variant bg-white flex flex-col gap-3">
                  <h2 className="font-headline text-title-sm text-light-on-surface">
                    Yorumlar ({project.comments.length})
                  </h2>

                  {project.canComment ? (
                    <form onSubmit={handleComment} className="flex flex-col gap-2">
                      <select
                        value={commentSection}
                        onChange={(e) => setCommentSection(e.target.value)}
                        aria-label="Yorum bölümü"
                        className="px-2 py-1.5 rounded-sm border border-light-outline-variant bg-white text-[12px]"
                      >
                        <option>Proje Özeti</option>
                        <option>İhtiyaç Analizi</option>
                        <option>Amaçlar</option>
                        <option>Faaliyetler</option>
                        <option>Bütçe</option>
                        <option>Yaygınlaştırma</option>
                      </select>
                      <textarea
                        rows={3}
                        value={commentBody}
                        onChange={(e) => setCommentBody(e.target.value)}
                        placeholder="Görüş veya revizyon öneriniz..."
                        className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-[12px]"
                      />
                      <button
                        type="submit"
                        disabled={commenting}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-sm bg-light-secondary text-light-on-secondary font-label text-label-sm disabled:opacity-50"
                      >
                        <MessageSquarePlus className="w-4 h-4" />
                        <span>{commenting ? "Ekleniyor…" : "Yorum Ekle"}</span>
                      </button>
                    </form>
                  ) : (
                    <p className="text-[11.5px] text-light-on-surface-variant">
                      Okuyucu rolü yorum ekleyemez.
                    </p>
                  )}

                  <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto">
                    {project.comments.length === 0 ? (
                      <p className="text-[12px] text-light-on-surface-variant">
                        Henüz yorum yok.
                      </p>
                    ) : (
                      project.comments.map((c) => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-sm bg-light-surface-container-low/50 border border-light-outline-variant text-[12px] flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <strong>{c.authorName}</strong>
                            <span className="font-mono text-[10px] text-light-primary">
                              {c.sectionKey} · {ROLE_META[c.authorRole].label}
                            </span>
                          </div>
                          <p className="leading-snug">{c.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>

      {project && project.canManageMembers && (
        <ProjectShareModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          draft={project.draft}
          ownerName={project.ownerName}
          ownerEmail={project.ownerEmail}
          existingShare={{ shareId: project.shareId, ownerToken: token }}
        />
      )}
    </AppShell>
  );
}
