"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileCheck2,
  History,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { runConsistencyChecks } from "@/lib/erasmus/consistency";
import type { ProjectReviewResult } from "@/app/api/ai/review-project/route";

type WorkspaceTab =
  | "canvas"
  | "ai_review"
  | "tasks_calendar"
  | "versions_approvals";

export default function CoDevelopmentPage() {
  const {
    draft,
    updateDraft,
    tasks,
    toggleTask,
    addTask,
    comments,
    addComment,
    versions,
    saveVersionSnapshot,
    activeRoomCode,
    joinCollaborativeRoom,
    activeEditors,
    firebaseEnabled,
  } = useErasMoveL();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("canvas");
  const [roomInput, setRoomInput] = useState(activeRoomCode);
  const [commentSection, setCommentSection] = useState("WP2 · Metodoloji");
  const [commentInput, setCommentInput] = useState("");
  const [versionNote, setVersionNote] = useState("");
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

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("completed") === "1") {
        setActiveTab("ai_review");
      }
    }
  }, []);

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

  const checks = useMemo(() => runConsistencyChecks(draft), [draft]);
  const okChecks = checks.filter((c) => c.severity === "ok").length;
  const progressPct = Math.round((okChecks / Math.max(1, checks.length)) * 100);
  const completedTasks = tasks.filter((t) => t.completed).length;

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    addComment(commentSection, commentInput);
    setCommentInput("");
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <AppShell pageBadge="ORTAK GELİŞTİRME ALANI">
      <main className="w-full max-w-[1320px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-md">
        {/* Üst Proje Panosu Şeridi + Çoklu Bilgisayar Ortak Çalışma Odası Kodu */}
        <header className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                  ORTAK ÇALIŞMA ALANI · {draft.actionCode} ({draft.callYear})
                </span>
                <span className="font-mono text-mono-sm text-light-primary">
                  {versions[0]?.versionLabel || "v1.0"}
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-green-50 border border-green-700/40 text-green-900">
                  {firebaseEnabled
                    ? "Firestore Canlı Eşitleme Aktif"
                    : "Çoklu Sekme Canlı Senkron · Firebase Hazır"}
                </span>
              </div>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                {draft.title}
              </h1>
              <p className="text-body-sm text-light-on-surface-variant">
                Aynı oda koduna katılan tüm proje ortakları kendi bilgisayarlarından bu belgeyi eş zamanlı düzenleyebilir.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/studyo"
                className="px-3.5 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm"
              >
                Stüdyo Sihirbazına Dön
              </Link>
              <button
                type="button"
                onClick={() => saveVersionSnapshot("Hızlı çalışma alanı kaydı")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
              >
                <Save className="w-4 h-4" />
                <span>Yeni Sürüm Kaydet</span>
              </button>
            </div>
          </div>

          <div className="pt-2.5 border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-body-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Ortak Proje Oda Kodu:
              </span>
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                aria-label="Ortak proje oda kodu"
                className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-sm w-44"
              />
              <button
                type="button"
                onClick={() => joinCollaborativeRoom(roomInput)}
                className="px-3 py-1 rounded-sm bg-light-primary/10 border border-light-primary text-light-primary font-label text-label-sm hover:bg-light-primary hover:text-light-on-primary transition-colors"
              >
                Odaya Katıl / Eşitle
              </button>
            </div>
            <span className="font-mono text-[11px] text-light-on-surface-variant">
              Aktif Oda: <strong className="text-light-primary">{activeRoomCode}</strong>
              {activeEditors.length > 0
                ? ` · Çevrimiçi Düzenleyiciler: ${activeEditors.map((e) => e.name).join(", ")}`
                : " · Değişiklikler anında eşitlenir"}
            </span>
          </div>
        </header>

        {/* 4'lü Pano Durum Göstergeleri (Bilgi hiyerarşisi için yatay özet şeridi) */}
        <section
          aria-label="Proje Durum Göstergeleri"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-3.5 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Teknik Uyumluluk
              </span>
              <span className="font-mono text-mono-sm text-light-primary font-bold">
                %{progressPct}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] text-light-on-surface-variant">
              {okChecks} / {checks.length} tutarlılık ölçütü tamam
            </span>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-3.5 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Görev Tamamlama
            </span>
            <span className="font-title text-title-lg text-light-on-surface">
              {completedTasks} / {tasks.length} Görev
            </span>
            <span className="text-[11px] text-light-on-surface-variant">
              Ortak kurum sorumluluk takibi
            </span>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-3.5 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Konsorsiyum / Ortaklar
            </span>
            <span className="font-title text-title-lg text-light-on-surface">
              {draft.partners.length} Kurum
            </span>
            <span className="text-[11px] text-light-on-surface-variant">
              {draft.partners.map((p) => p.countryIso2).join(" · ")}
            </span>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-3.5 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Kayıtlı Sürümler &amp; Yorumlar
            </span>
            <span className="font-title text-title-lg text-light-on-surface">
              {versions.length} Sürüm · {comments.length} Yorum
            </span>
            <span className="text-[11px] text-light-secondary">
              Yerel çalışma belleği etkin
            </span>
          </div>
        </section>

        {/* Çalışma Alanı Ana Bölgesi: Sol/Merkez Tuval + Sağ Ekip Yorumları */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-gutter-md items-start">
          <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm flex flex-col">
            {/* Sekmeler */}
            <div className="px-gutter-md pt-3 border-b border-light-outline-variant flex flex-wrap items-center gap-2 bg-light-surface-container-low/60">
              <button
                type="button"
                onClick={() => setActiveTab("canvas")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-label text-label-md transition-colors ${
                  activeTab === "canvas"
                    ? "border-light-primary text-light-primary"
                    : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Ortak Düzenleme Tuvali</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("ai_review")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-label text-label-md transition-colors ${
                  activeTab === "ai_review"
                    ? "border-light-secondary text-light-secondary"
                    : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Proje İnceleme &amp; Strateji</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tasks_calendar")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-label text-label-md transition-colors ${
                  activeTab === "tasks_calendar"
                    ? "border-light-primary text-light-primary"
                    : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <CheckSquare className="w-4 h-4" />
                <span>Görevler &amp; Son Tarihler</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("versions_approvals")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-label text-label-md transition-colors ${
                  activeTab === "versions_approvals"
                    ? "border-light-primary text-light-primary"
                    : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <History className="w-4 h-4" />
                <span>Sürümler &amp; Ortak Onayı</span>
              </button>
            </div>

            {/* SEKME 1: ORTAK DÜZENLEME TUVALİ */}
            {activeTab === "canvas" && (
              <div className="p-gutter-md sm:p-gutter-lg flex flex-col gap-4">
                <div className="p-3.5 rounded-sm border-l-4 border-l-light-primary bg-light-surface-container-low/50 border border-light-outline-variant flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-light-primary">
                      1. Amaçlar ve Avrupa Katma Değeri
                    </span>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      Koordinatör Bölümü
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={draft.objectives}
                    onChange={(e) => updateDraft({ objectives: e.target.value })}
                    className="w-full p-2.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                </div>

                <div className="p-3.5 rounded-sm border-l-4 border-l-light-tertiary bg-light-surface-container-low/50 border border-light-outline-variant flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-light-tertiary">
                      2. Metodoloji ve Faaliyet Kurgusu
                    </span>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      Ortak Düzenlemeye Açık
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={draft.activitiesAndMethodology}
                    onChange={(e) =>
                      updateDraft({ activitiesAndMethodology: e.target.value })
                    }
                    className="w-full p-2.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-sm border border-light-outline-variant bg-light-surface-container-low/30 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-secondary">
                      3. Yaygınlaştırma ve Açık Lisanslama (OER)
                    </span>
                    <textarea
                      rows={3}
                      value={draft.disseminationPlan}
                      onChange={(e) =>
                        updateDraft({ disseminationPlan: e.target.value })
                      }
                      className="w-full p-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </div>
                  <div className="p-3 rounded-sm border border-light-outline-variant bg-light-surface-container-low/30 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      4. Sürdürülebilirlik ve Kurumsal Kalıcılık
                    </span>
                    <textarea
                      rows={3}
                      value={draft.sustainabilityPlan}
                      onChange={(e) =>
                        updateDraft({ sustainabilityPlan: e.target.value })
                      }
                      className="w-full p-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SEKME 2: YAPAY ZEKÂ PROJE İNCELEME & KABUL/RET STRATEJİSİ */}
            {activeTab === "ai_review" && (
              <div className="p-gutter-md sm:p-gutter-lg flex flex-col gap-5">
                <div className="p-4 rounded-sm bg-light-surface-container-low border border-light-primary-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[11px] text-light-primary font-bold uppercase">
                      Kabul &amp; Ret Kalıplarına Dayalı Uzman Değerlendirme
                    </span>
                    <h2 className="font-headline text-title-lg text-light-on-surface">
                      Yapay Zekâ Destekli Proje İnceleme
                    </h2>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Projenizi geçmişte kabul edilen ve reddedilen Erasmus+ başvurularının değerlendirme stratejileriyle karşılaştırın; artıları, eksikleri ve tahmini hazırlık yüzdesini görün.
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
                    <p className="text-body-sm text-light-on-surface-variant max-w-lg">
                      Yukarıdaki <strong>&ldquo;Projeyi İncele&rdquo;</strong> düğmesine tıkladığınızda yapay zekâ, projenizin {draft.actionCode} ölçütlerine uyumunu, güçlü ve zayıf yönlerini ve kabul/ret strateji analizini hazırlar.
                    </p>
                  </div>
                )}

                {reviewResult && (
                  <div className="flex flex-col gap-5">
                    {/* Tahmini Kabul / Hazırlık Yüzdesi & Özet */}
                    <div className="p-4 rounded-sm bg-light-surface-container-lowest border-2 border-light-primary-container grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 items-center">
                      <div className="flex flex-col items-center justify-center p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-center">
                        <span className="font-mono text-[11px] uppercase text-light-on-surface-variant">
                          Tahmini Kabul Uyumu
                        </span>
                        <span
                          className={`font-headline text-4xl font-bold mt-1 ${
                            reviewResult.estimatedAcceptancePct >= 75
                              ? "text-green-700"
                              : reviewResult.estimatedAcceptancePct >= 55
                              ? "text-light-primary"
                              : "text-light-error"
                          }`}
                        >
                          %{reviewResult.estimatedAcceptancePct}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface mt-1">
                          {reviewResult.verdictLabelTr}
                        </span>
                        <span className="font-mono text-[10px] text-light-on-surface-variant mt-1">
                          {reviewResult.mode === "gemini_live"
                            ? "Gemini Canlı Analiz"
                            : "Kural Tabanlı Analiz"}
                        </span>
                      </div>

                      <div className="flex flex-col gap-3">
                        <p className="text-body-md text-light-on-surface">
                          {reviewResult.summaryTr}
                        </p>
                        {/* 100 Puanlık Ölçüt Dağılımı */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {reviewResult.criterionBreakdown.map((item, i) => {
                            const pct = Math.min(
                              100,
                              Math.round(
                                (item.estimatedPoints /
                                  Math.max(1, item.maxPoints)) *
                                  100
                              )
                            );
                            return (
                              <div
                                key={i}
                                className="p-2.5 rounded-sm bg-light-surface-container-low/70 border border-light-outline-variant flex flex-col gap-1"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-label text-label-sm text-light-on-surface">
                                    {item.criterionTr}
                                  </span>
                                  <span className="font-mono text-mono-sm font-bold text-light-primary shrink-0">
                                    {item.estimatedPoints}/{item.maxPoints}
                                  </span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
                                  <div
                                    className="h-full bg-light-primary rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="text-[11px] text-light-on-surface-variant">
                                  {item.commentTr}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Artılar & Eksikler */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-sm bg-green-50/60 border border-green-700/30 flex flex-col gap-2.5">
                        <div className="flex items-center gap-2 text-green-900">
                          <ThumbsUp className="w-4 h-4 shrink-0" />
                          <h3 className="font-headline text-title-md">
                            Artılar (Güçlü Yönler)
                          </h3>
                        </div>
                        <ul className="flex flex-col gap-2 text-body-sm text-green-950">
                          {reviewResult.pros.map((pro, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-sm bg-amber-50/70 border border-amber-600/40 flex flex-col gap-2.5">
                        <div className="flex items-center gap-2 text-amber-950">
                          <ThumbsDown className="w-4 h-4 shrink-0" />
                          <h3 className="font-headline text-title-md">
                            Eksikler &amp; Ret Riskleri
                          </h3>
                        </div>
                        <ul className="flex flex-col gap-2 text-body-sm text-amber-950">
                          {reviewResult.cons.map((con, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                              <span>{con}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Kabul Edilen vs Reddedilen Projeler Analiz Stratejisi */}
                    <div className="flex flex-col gap-2.5">
                      <h3 className="font-headline text-title-md text-light-on-surface">
                        Kabul Edilen ve Reddedilen Projelerden Çıkarılan Strateji
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {reviewResult.acceptedVsRejectedStrategy.map(
                          (st, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2 text-body-sm"
                            >
                              <span className="font-headline text-label-lg text-light-primary">
                                {st.patternTr}
                              </span>
                              <div className="text-[12px] text-green-900">
                                <strong>Kabul Edilenler:</strong>{" "}
                                {st.acceptedPracticeTr}
                              </div>
                              <div className="text-[12px] text-amber-950">
                                <strong>Reddedilenler:</strong>{" "}
                                {st.rejectedPitfallTr}
                              </div>
                              <div className="pt-2 mt-auto border-t border-light-outline-variant text-[12px] text-light-on-surface">
                                <strong className="text-light-secondary">
                                  Bu Proje İçin Öneri:
                                </strong>{" "}
                                {st.actionForThisProjectTr}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>

                    {/* Öncelikli Düzeltme Adımları */}
                    {reviewResult.priorityFixes.length > 0 && (
                      <div className="p-4 rounded-sm bg-light-surface-container-lowest border border-light-primary-container flex flex-col gap-2">
                        <h3 className="font-headline text-title-md text-light-on-surface">
                          Başvuru Öncesi Öncelikli Düzeltme Adımları
                        </h3>
                        <ol className="list-decimal list-inside flex flex-col gap-1.5 text-body-sm text-light-on-surface">
                          {reviewResult.priorityFixes.map((fix, idx) => (
                            <li key={idx}>{fix}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Şeffaflık Notu */}
                    <div className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-start gap-2 text-[12px] text-light-on-surface-variant">
                      <ShieldAlert className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" />
                      <span>{reviewResult.disclaimerTr}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SEKME 3: GÖREVLER VE SON TARİHLER */}
            {activeTab === "tasks_calendar" && (
              <div className="p-gutter-md sm:p-gutter-lg flex flex-col gap-4">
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
              </div>
            )}

            {/* SEKME 3: SÜRÜMLER VE ONAY GEÇMİŞİ */}
            {activeTab === "versions_approvals" && (
              <div className="p-gutter-md sm:p-gutter-lg flex flex-col gap-4">
                <form
                  onSubmit={handleSaveSnapshot}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={versionNote}
                    onChange={(e) => setVersionNote(e.target.value)}
                    placeholder="Bu sürümde yapılan değişikliği kısaca not edin..."
                    className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm shrink-0"
                  >
                    Anlık Sürüm Oluştur
                  </button>
                </form>

                <div className="flex flex-col gap-2">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-mono-sm font-bold text-light-primary">
                          {ver.versionLabel} · {ver.actionCode} ({ver.callYear})
                        </span>
                        <span className="text-[11px] text-light-on-surface-variant">
                          {ver.createdAt} · {ver.author}
                        </span>
                      </div>
                      <p className="text-body-sm text-light-on-surface">
                        {ver.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* SAĞ PANEL: BÖLÜM BAZLI İNCELEME YORUMLARI */}
          <aside className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-gutter-md flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
              <span className="font-headline text-title-md text-light-on-surface">
                İnceleme Notları &amp; Yorumlar
              </span>
              <span className="font-mono text-mono-sm text-light-primary">
                {comments.length}
              </span>
            </div>

            <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
              {comments.map((cm) => (
                <div
                  key={cm.id}
                  className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1 text-body-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-primary">
                      {cm.author} ({cm.countryIso2})
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      {cm.createdAt}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant w-fit">
                    {cm.sectionLabel}
                  </span>
                  <p className="text-light-on-surface">{cm.text}</p>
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
                <option value="Amaçlar & Katma Değer">Amaçlar &amp; Katma Değer</option>
                <option value="WP1 · Yönetim">WP1 · Yönetim</option>
                <option value="WP2 · Metodoloji">WP2 · Metodoloji</option>
                <option value="Bütçe Dağılımı">Bütçe Dağılımı</option>
                <option value="Yaygınlaştırma & OER">Yaygınlaştırma &amp; OER</option>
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
                <span>Yorumu Kaydet</span>
              </button>
            </form>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
