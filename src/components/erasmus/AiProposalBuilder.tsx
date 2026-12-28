"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import {
  ALL_FORM_SECTION_KEYS,
  ExampleTargetKey,
  FormSectionKey,
  getFormStepsForAction,
} from "@/lib/erasmus/form-workflow";
import type {
  ClarificationQuestion,
  ProposalWorkflowResponse,
  SectionProposal,
} from "@/app/api/ai/generate-project/route";

interface AiProposalBuilderProps {
  draft: ProjectPreparationDraft;
  initialFocusSection?: FormSectionKey | null;
  onApplyDraftPatch: (patch: Partial<ProjectPreparationDraft>) => void;
  onOpenExample: (
    key: ExampleTargetKey,
    triggerRef: React.RefObject<HTMLElement | null>
  ) => void;
  onOpenManualStep: (step: FormSectionKey) => void;
  onDirtyStateChange?: (hasPendingProposals: boolean) => void;
}

const SECTION_LABELS: Record<FormSectionKey, string> = {
  call_context: "1. Çağrı ve Proje Bilgileri",
  needs_target_groups: "2. İhtiyaç Analizi ve Hedef Gruplar",
  relevance_eu_value: "3. Uygunluk, Öncelikler ve Avrupa Katma Değeri",
  summary_smart_objectives: "4. Proje Özeti ve SMART Amaçlar",
  partnership_tasks: "5. Ortaklık ve Görev Dağılımı",
  activities_work_packages: "6. Faaliyetler / İş Paketleri",
  budget_mobility: "7. Bütçe ve Hareketlilik",
  impact_dissemination: "8. Etki, Değerlendirme ve Yaygınlaştırma",
  risk_safety_inclusion: "9. Risk, Güvenlik ve Kapsayıcılık",
  checklist_consolidation: "10. Kontrol ve Başvuruya Hazırlık",
};

const EDITABLE_DRAFT_KEYS = new Set<string>([
  "title",
  "titleEn",
  "acronym",
  "accreditationCode",
  "needsAnalysis",
  "evidenceBaseline",
  "participantProfile",
  "barriersAndInclusion",
  "consultedStakeholders",
  "priorityAlignment",
  "europeanAddedValue",
  "summary",
  "summaryEn",
  "objectives",
  "smartIndicators",
  "cooperationGovernance",
  "activitiesAndMethodology",
  "budgetJustification",
  "evaluationRecognition",
  "disseminationPlan",
  "sustainabilityPlan",
  "riskMitigation",
  "safeguardingAndDataProtection",
  "greenAndDigitalPractices",
  "applicantProfileAndExperience",
  "specialCostsAndInclusionSupport",
]);

export function AiProposalBuilder({
  draft,
  initialFocusSection,
  onApplyDraftPatch,
  onOpenExample,
  onOpenManualStep,
  onDirtyStateChange,
}: AiProposalBuilderProps) {
  const intakeExampleBtnRef = useRef<HTMLButtonElement>(null);
  const sectionExampleRefs = useRef<
    Partial<Record<FormSectionKey, HTMLButtonElement | null>>
  >({});
  const batchRequestSeqRef = useRef(0);
  const sectionRequestSeqRef = useRef<Partial<Record<FormSectionKey, number>>>({});
  const prevActionYearRef = useRef(`${draft.actionCode}:${draft.callYear}`);

  const [ideaPrompt, setIdeaPrompt] = useState(
    draft.title ? `${draft.title} — ${draft.priorityTheme}` : ""
  );
  const [selectedSections, setSelectedSections] = useState<FormSectionKey[]>(
    initialFocusSection ? [initialFocusSection] : ALL_FORM_SECTION_KEYS
  );
  const [loading, setLoading] = useState(false);
  const [regeneratingKeys, setRegeneratingKeys] = useState<
    Partial<Record<FormSectionKey, boolean>>
  >({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [clarificationQuestions, setClarificationQuestions] = useState<
    ClarificationQuestion[]
  >([]);
  const [clarificationAnswers, setClarificationAnswers] = useState<
    Record<string, string>
  >({});

  const [sourceVersion, setSourceVersion] = useState<string | null>(null);
  const [disclaimerTr, setDisclaimerTr] = useState<string | null>(null);
  const [modeLabel, setModeLabel] = useState<string | null>(null);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [proposals, setProposals] = useState<
    Partial<Record<FormSectionKey, SectionProposal>>
  >({});
  const [acceptedKeys, setAcceptedKeys] = useState<
    Partial<Record<FormSectionKey, boolean>>
  >({});
  const [confirmOverwriteKey, setConfirmOverwriteKey] =
    useState<FormSectionKey | null>(null);

  useEffect(() => {
    if (initialFocusSection) {
      setSelectedSections([initialFocusSection]);
    }
  }, [initialFocusSection]);

  useEffect(() => {
    const key = `${draft.actionCode}:${draft.callYear}`;
    if (prevActionYearRef.current === key) return;
    prevActionYearRef.current = key;
    batchRequestSeqRef.current += 1;
    sectionRequestSeqRef.current = {};
    setProposals({});
    setClarificationQuestions([]);
    setAcceptedKeys({});
    setConfirmOverwriteKey(null);
    setRegeneratingKeys({});
    setLoading(false);
    setErrorMsg(null);
    setSourceVersion(null);
    setDisclaimerTr(null);
    setModeLabel(null);
    setAssumptions([]);
  }, [draft.actionCode, draft.callYear]);

  useEffect(() => {
    const hasPending = Object.keys(proposals).some(
      (k) => !acceptedKeys[k as FormSectionKey]
    );
    onDirtyStateChange?.(hasPending);
  }, [proposals, acceptedKeys, onDirtyStateChange]);

  const stepSpecs = getFormStepsForAction(draft.actionCode, draft.callYear);
  const orderedSectionKeys = stepSpecs.map((s) => s.key);
  const getSectionLabel = (key: FormSectionKey) =>
    stepSpecs.find((s) => s.key === key)?.titleTr || SECTION_LABELS[key];

  const toggleSection = (key: FormSectionKey) => {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const runGeneration = async (opts?: {
    skipClarification?: boolean;
    targetSectionsOverride?: FormSectionKey[];
  }) => {
    const targetSections =
      opts?.targetSectionsOverride ||
      (selectedSections.length > 0 ? selectedSections : ALL_FORM_SECTION_KEYS);

    const isSingle = Boolean(opts?.targetSectionsOverride?.length === 1);
    const singleKey =
      isSingle && opts?.targetSectionsOverride
        ? opts.targetSectionsOverride[0]
        : null;
    const reqId = ++batchRequestSeqRef.current;

    if (singleKey) {
      sectionRequestSeqRef.current[singleKey] = reqId;
      setRegeneratingKeys((prev) => ({ ...prev, [singleKey]: true }));
    } else {
      setLoading(true);
    }
    setErrorMsg(null);

    try {
      const res = await fetch("/api/ai/generate-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "proposal_workflow",
          draft,
          ideaPrompt,
          targetSections,
          clarificationAnswers,
          skipClarification: Boolean(opts?.skipClarification),
        }),
      });
      const data = await res.json();

      if (singleKey) {
        if (sectionRequestSeqRef.current[singleKey] !== reqId) return;
      } else if (batchRequestSeqRef.current !== reqId) {
        return;
      }

      if (!res.ok) {
        setErrorMsg(
          data.messageTr || "Yapay zekâ önerileri şu anda üretilemedi."
        );
        return;
      }

      const payload = data as ProposalWorkflowResponse;
      if (payload.status === "clarification_needed") {
        setClarificationQuestions(payload.questions);
        return;
      }

      setClarificationQuestions([]);
      setSourceVersion(payload.sourceVersion);
      setDisclaimerTr(payload.disclaimerTr);
      setModeLabel(
        payload.mode === "gemini_live"
          ? "Gemini Canlı Öneri"
          : "2026 Doğrulanmış Kural Şablonu"
      );
      setAssumptions(payload.assumptions || []);
      setProposals((prev) =>
        singleKey
          ? { ...prev, ...payload.proposals }
          : payload.proposals
      );
      if (singleKey) {
        setAcceptedKeys((prev) => ({ ...prev, [singleKey]: false }));
      } else {
        setAcceptedKeys({});
      }
    } catch {
      if (singleKey) {
        if (sectionRequestSeqRef.current[singleKey] !== reqId) return;
      } else if (batchRequestSeqRef.current !== reqId) {
        return;
      }
      setErrorMsg("Öneri servisine bağlanılamadı.");
    } finally {
      if (singleKey) {
        if (sectionRequestSeqRef.current[singleKey] === reqId) {
          setRegeneratingKeys((prev) => ({ ...prev, [singleKey]: false }));
        }
      } else if (batchRequestSeqRef.current === reqId) {
        setLoading(false);
      }
    }
  };

  const applySectionProposal = (
    key: FormSectionKey,
    strategy: "replace" | "append"
  ) => {
    const prop = proposals[key];
    if (!prop) return;

    const patch: Record<string, string> = {};
    for (const [fieldKey, val] of Object.entries(prop.fieldProposals)) {
      if (!EDITABLE_DRAFT_KEYS.has(fieldKey)) continue;
      const existingRaw = draft[fieldKey as keyof ProjectPreparationDraft];
      const existingStr =
        typeof existingRaw === "string" ? existingRaw.trim() : "";

      if (strategy === "append" && existingStr) {
        patch[fieldKey] = `${existingStr}\n\n${val}`;
      } else {
        patch[fieldKey] = val;
      }
    }

    if (Object.keys(patch).length > 0) {
      onApplyDraftPatch(patch as Partial<ProjectPreparationDraft>);
    }
    setAcceptedKeys((prev) => ({ ...prev, [key]: true }));
    setConfirmOverwriteKey(null);
  };

  const handleRequestAccept = (key: FormSectionKey) => {
    const prop = proposals[key];
    if (!prop) return;
    const hasExistingContent = Object.keys(prop.fieldProposals).some((fk) => {
      if (!EDITABLE_DRAFT_KEYS.has(fk)) return false;
      const existing = draft[fk as keyof ProjectPreparationDraft];
      return typeof existing === "string" && existing.trim().length > 0;
    });

    if (hasExistingContent) {
      setConfirmOverwriteKey(key);
    } else {
      applySectionProposal(key, "replace");
    }
  };

  const handleEditProposalField = (
    sectionKey: FormSectionKey,
    fieldKey: string,
    nextVal: string
  ) => {
    setProposals((prev) => {
      const current = prev[sectionKey];
      if (!current) return prev;
      const updatedFields = { ...current.fieldProposals, [fieldKey]: nextVal };
      return {
        ...prev,
        [sectionKey]: {
          ...current,
          fieldProposals: updatedFields,
          proposedText: Object.values(updatedFields).join("\n\n"),
        },
      };
    });
  };

  const proposalList = orderedSectionKeys.map((k) => proposals[k]).filter(
    Boolean
  ) as SectionProposal[];

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* Adım A: Bağlam Toplama ve Bölüm Seçimi Kartı (Örnek butonlu) */}
      <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[11px] font-bold text-light-primary uppercase">
              YZ DESTEKLİ BÖLÜM TASLAĞI · {draft.actionCode} ({draft.callYear})
            </span>
            <h2 className="font-headline text-title-lg text-light-on-surface">
              Proje Bağlamı ve Bölüm Bazlı Öneri Üretimi
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Yapay zekâ, aynı proje veri modelini okur; mevcut yazılarınızın üzerine asla sessizce yazmaz. Üretilen taslakları tek tek inceleyip düzenleyebilir ve onayladığınız bölümleri forma aktarabilirsiniz.
            </p>
          </div>

          <button
            ref={intakeExampleBtnRef}
            type="button"
            onClick={() => onOpenExample("ai_intake", intakeExampleBtnRef)}
            aria-label="Yapay zeka bağlam adımı için aşama açıklaması ve örnek senaryo panelini aç"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-tertiary bg-light-surface-container-low text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary font-label text-label-sm transition-colors"
          >
            <span
              aria-hidden="true"
              className="w-4 h-4 rounded-full bg-light-tertiary text-light-on-tertiary inline-flex items-center justify-center font-mono text-[10px] font-bold"
            >
              i
            </span>
            <span>Aşama &amp; Örnek</span>
          </button>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-light-on-surface">
            Kurumunuzun Proje Fikri, Hedef Kitlesi ve Somut İhtiyacı
          </span>
          <textarea
            rows={3}
            value={ideaPrompt}
            onChange={(e) => setIdeaPrompt(e.target.value)}
            placeholder="Örn: Meslek lisemizde yenilenebilir enerji atölyesi öğrencilerinin %65'i pratik saha eksikliği yaşıyor. 18 öğrenci ve 4 öğretmenle Almanya'daki işletmelerde staj ve işbaşı gözlem planlıyoruz..."
            className="w-full px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-y"
          />
        </label>

        {/* Taslaklanacak Resmî Form Bölümleri */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-sm text-light-on-surface">
              Öneri Üretilecek Resmî Form Bölümleri ({selectedSections.length}/10 seçili)
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedSections(
                  selectedSections.length === orderedSectionKeys.length
                    ? ["needs_target_groups", "summary_smart_objectives"]
                    : orderedSectionKeys
                )
              }
              className="text-label-sm text-light-primary hover:underline font-label"
            >
              {selectedSections.length === orderedSectionKeys.length
                ? "Yalnızca Temel Bölümleri Seç"
                : "Tüm 10 Bölümü Seç"}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {orderedSectionKeys.map((key) => {
              const checked = selectedSections.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleSection(key)}
                  className={`px-2.5 py-1 rounded-sm border text-[12px] font-label transition-colors ${
                    checked
                      ? "bg-light-primary text-light-on-primary border-light-primary"
                      : "bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant hover:border-light-primary"
                  }`}
                >
                  {getSectionLabel(key)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Eksik Bağlam Soruları (Clarification Gate) */}
        {clarificationQuestions.length > 0 && (
          <div className="p-4 rounded-sm bg-amber-50/80 border-2 border-amber-500/50 flex flex-col gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="font-label text-label-md text-amber-950">
                  Uydurma Varsayım Üretmemek İçin Eksik Bağlam Soruları
                </strong>
                <p className="text-[12px] text-amber-950">
                  Aşağıdaki bilgileri yanıtlarsanız öneriler doğrudan kurumunuza özel hazırlanır; isterseniz yer tutucularla devam edebilirsiniz.
                </p>
              </div>
            </div>

            {clarificationQuestions.map((q) => (
              <label key={q.id} className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-amber-950">
                  {q.questionTr}
                </span>
                <input
                  type="text"
                  value={clarificationAnswers[q.id] || ""}
                  onChange={(e) =>
                    setClarificationAnswers((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  placeholder={q.placeholderHint}
                  className="w-full px-3 py-1.5 rounded-sm border border-amber-600/40 bg-white text-body-sm outline-none focus:border-light-primary"
                />
              </label>
            ))}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={() => runGeneration({ skipClarification: true })}
                className="px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-tertiary"
              >
                Yanıtlarla Önerileri Üret
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => runGeneration({ skipClarification: true })}
                className="px-4 py-2 rounded-sm border border-amber-700/40 bg-white text-amber-950 font-label text-label-sm"
              >
                Yer Tutucularla Taslak Üret
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-sm bg-red-50 border border-light-error text-red-950 text-body-sm flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-light-on-surface-variant">
            AB portalına otomatik gönderim yapılmaz; tüm alanlar manuel editörde düzenlenebilir kalır.
          </span>
          <button
            type="button"
            disabled={loading || selectedSections.length === 0}
            onClick={() => runGeneration()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-md disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Öneriler Hazırlanıyor...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Seçili Bölümler İçin Öneri Üret</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Boş Durum veya Öneri Listesi */}
      {proposalList.length === 0 && !loading && (
        <div className="p-6 rounded-sm border border-dashed border-light-outline-variant bg-light-surface-container-lowest text-center flex flex-col items-center gap-2">
          <Sparkles className="w-6 h-6 text-light-primary" aria-hidden="true" />
          <p className="font-headline text-title-md text-light-on-surface">
            Henüz incelemeye hazır YZ bölüm önerisi yok
          </p>
          <p className="text-body-sm text-light-on-surface-variant max-w-lg">
            Yukarıdan proje bağlamınızı yazıp{" "}
            <strong>&ldquo;Seçili Bölümler İçin Öneri Üret&rdquo;</strong> düğmesine tıkladığınızda, her resmî form adımı için gerekçeli taslak önerileri burada kartlar hâlinde açılır.
          </p>
        </div>
      )}

      {/* Varsayımlar & Öneri Kartları */}
      {proposalList.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="p-4 rounded-sm bg-light-surface-container-low border border-light-primary-container flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-md text-light-primary">
                Yapay Zekâ Varsayımları &amp; Şeffaflık Notu ({modeLabel})
              </span>
              {sourceVersion && (
                <span className="font-mono text-[11px] text-light-on-surface-variant">
                  Kaynak: {sourceVersion}
                </span>
              )}
            </div>
            {assumptions.length > 0 && (
              <ul className="list-disc list-inside text-[12px] text-light-on-surface flex flex-col gap-0.5">
                {assumptions.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            )}
            {disclaimerTr && (
              <p className="text-[12px] text-light-on-surface-variant border-t border-light-outline-variant pt-2">
                {disclaimerTr}
              </p>
            )}
          </div>

          {proposalList.map((prop) => {
            const accepted = Boolean(acceptedKeys[prop.sectionKey]);
            const stepMeta = stepSpecs.find((s) => s.key === prop.sectionKey);
            const isRegen = Boolean(regeneratingKeys[prop.sectionKey]);

            return (
              <article
                key={prop.sectionKey}
                className={`bg-light-surface-container-lowest border-2 rounded-sm p-4 sm:p-5 flex flex-col gap-3.5 ${
                  accepted
                    ? "border-green-700/50"
                    : "border-light-primary-container"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-headline text-title-md text-light-on-surface">
                        {getSectionLabel(prop.sectionKey)}
                      </h3>
                      {accepted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-green-100 text-green-900 font-mono text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Forma Uygulandı
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      AB Portal: {stepMeta?.portalSectionEn}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      ref={(el) => {
                        sectionExampleRefs.current[prop.sectionKey] = el;
                      }}
                      type="button"
                      onClick={() =>
                        onOpenExample(prop.sectionKey, {
                          current: sectionExampleRefs.current[prop.sectionKey] ?? null,
                        })
                      }
                      aria-label={`${getSectionLabel(prop.sectionKey)} için aşama açıklaması ve örnek senaryo panelini aç`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-tertiary text-light-tertiary bg-light-surface-container-low hover:bg-light-tertiary hover:text-light-on-tertiary font-label text-label-sm"
                    >
                      <span
                        aria-hidden="true"
                        className="w-4 h-4 rounded-full bg-light-tertiary text-light-on-tertiary inline-flex items-center justify-center font-mono text-[10px] font-bold"
                      >
                        i
                      </span>
                      <span>Örnek Senaryo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenManualStep(prop.sectionKey)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-outline-variant text-light-on-surface hover:border-light-primary font-label text-label-sm"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Manuel Editörde Aç</span>
                    </button>
                  </div>
                </div>

                {/* Alan bazlı düzenlenebilir öneri kutuları + mevcut değer karşılaştırması */}
                <div className="flex flex-col gap-3">
                  {Object.entries(prop.fieldProposals).map(([fk, fval]) => {
                    const existingVal = EDITABLE_DRAFT_KEYS.has(fk)
                      ? draft[fk as keyof ProjectPreparationDraft]
                      : undefined;
                    const existingStr =
                      typeof existingVal === "string" ? existingVal.trim() : "";

                    return (
                      <div
                        key={fk}
                        className="p-3 rounded-sm bg-light-surface-container-low/50 border border-light-outline-variant flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-light-primary">
                            Alan: {fk}
                          </span>
                          {existingStr && (
                            <span className="text-[11px] text-amber-800">
                              Mevcut kullanıcı verisi korunuyor (kabul edince sorulur)
                            </span>
                          )}
                        </div>

                        {existingStr && (
                          <div className="p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-[12px] text-light-on-surface-variant">
                            <strong className="text-light-on-surface">
                              Mevcut Taslak Metni:
                            </strong>{" "}
                            {existingStr}
                          </div>
                        )}

                        <textarea
                          rows={3}
                          aria-label={`${fk} için önerilen metin`}
                          value={fval}
                          onChange={(e) =>
                            handleEditProposalField(
                              prop.sectionKey,
                              fk,
                              e.target.value
                            )
                          }
                          className="w-full p-2.5 rounded-sm border border-light-primary/40 bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary outline-none resize-y"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Gerekçe, Resmî Kaynak & Açık Yer Tutucular */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[12px]">
                  <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant">
                    <strong className="text-light-primary block mb-0.5">
                      Neden Önerildi?
                    </strong>
                    <span className="text-light-on-surface">
                      {prop.rationaleTr}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant">
                    <strong className="text-light-tertiary block mb-0.5">
                      Dayanılan Resmî Kural / Kaynak
                    </strong>
                    <span className="text-light-on-surface break-words">
                      {prop.officialSourceRef}
                    </span>
                  </div>
                </div>

                {prop.placeholders.length > 0 && (
                  <div className="p-2.5 rounded-sm bg-amber-50/70 border border-amber-500/40 text-[12px] text-amber-950">
                    <strong>Doğrulanması Gereken Yer Tutucular:</strong>{" "}
                    {prop.placeholders.join(" · ")}
                  </div>
                )}

                {/* Mevcut Kullanıcı Metninin Üzerine Yazma Onayı */}
                {confirmOverwriteKey === prop.sectionKey && (
                  <div
                    role="alertdialog"
                    className="p-3 rounded-sm bg-amber-50 border border-amber-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-body-sm"
                  >
                    <span className="text-amber-950">
                      Bu bölümde zaten yazdığınız metin var. Mevcut metni değiştirin mi yoksa öneriyi sonuna ekleyin mi?
                    </span>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          applySectionProposal(prop.sectionKey, "replace")
                        }
                        className="px-3 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                      >
                        Üzerine Yaz
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applySectionProposal(prop.sectionKey, "append")
                        }
                        className="px-3 py-1 rounded-sm border border-light-primary text-light-primary bg-white font-label text-label-sm"
                      >
                        Sonuna Ekle
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmOverwriteKey(null)}
                        className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-white font-label text-label-sm"
                      >
                        İptal
                      </button>
                    </div>
                  </div>
                )}

                {/* Bölüm İşlem Düğmeleri */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRequestAccept(prop.sectionKey)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {accepted
                          ? "Değişikliği Yeniden Uygula"
                          : "Öneriyi Kabul Et ve Uygula"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isRegen}
                      onClick={() =>
                        runGeneration({
                          skipClarification: true,
                          targetSectionsOverride: [prop.sectionKey],
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isRegen ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      <span>Yeniden Üret</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setProposals((prev) => {
                        const copy = { ...prev };
                        delete copy[prop.sectionKey];
                        return copy;
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm text-light-on-surface-variant hover:text-light-error font-label text-label-sm"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Öneriyi Kapat</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
