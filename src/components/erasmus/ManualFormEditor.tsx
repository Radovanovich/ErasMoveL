"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  DraftPartnerEntry,
  DraftWorkPackageEntry,
  ProjectPreparationDraft,
  calculateKa122EstimatedTotalEur,
  runConsistencyChecks,
} from "@/lib/erasmus/consistency";
import {
  ACTION_ANNEX_ITEMS,
  ExampleTargetKey,
  FormSectionKey,
  OFFICIAL_VERIFICATION_ITEMS,
  StepCompletenessItem,
  getFormStepsForAction,
} from "@/lib/erasmus/form-workflow";
import {
  ERASMUS_COUNTRIES,
  evaluateCountryEligibility,
  getActionRuleSpec,
} from "@/lib/erasmus/rules";

interface ManualFormEditorProps {
  draft: ProjectPreparationDraft;
  activeStep: FormSectionKey;
  completenessSteps: StepCompletenessItem[];
  unresolvedPlaceholders: { fieldKey: string; placeholder: string }[];
  onSelectStep: (step: FormSectionKey) => void;
  onUpdateDraft: (patch: Partial<ProjectPreparationDraft>) => void;
  onOpenExample: (
    key: ExampleTargetKey,
    triggerRef: React.RefObject<HTMLElement | null>
  ) => void;
  onDraftStepWithAi: (step: FormSectionKey) => void;
}

const INPUT_CLASS =
  "w-full px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none";

const TEXTAREA_CLASS =
  "w-full px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-y";

export function ManualFormEditor({
  draft,
  activeStep,
  completenessSteps,
  unresolvedPlaceholders,
  onSelectStep,
  onUpdateDraft,
  onOpenExample,
  onDraftStepWithAi,
}: ManualFormEditorProps) {
  const exampleBtnRef = useRef<HTMLButtonElement>(null);

  // Adım 5 (Ortak ekleme formu)
  const [newPartnerOrg, setNewPartnerOrg] = useState("");
  const [newPartnerOid, setNewPartnerOid] = useState("");
  const [newPartnerCountry, setNewPartnerCountry] = useState("IT");
  const [newPartnerCity, setNewPartnerCity] = useState("");
  const defaultNewPartnerRole: DraftPartnerEntry["role"] =
    draft.actionCode === "KA122-SCH" || draft.actionCode === "KA121-VET"
      ? "hosting_partner"
      : "full_partner";
  const [newPartnerResp, setNewPartnerResp] = useState("");

  // Adım 6 (Yeni faaliyet / iş paketi ekleme formu)
  const [newWpTitle, setNewWpTitle] = useState("");
  const [newWpCountry, setNewWpCountry] = useState("TR");
  const [newWpStart, setNewWpStart] = useState(1);
  const [newWpShare, setNewWpShare] = useState(10);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const isKa1 = spec.keyAction === "KA1";
  const stepSpecs = useMemo(
    () => getFormStepsForAction(draft.actionCode, draft.callYear),
    [draft.actionCode, draft.callYear]
  );
  const currentStepIndex = Math.max(
    0,
    stepSpecs.findIndex((s) => s.key === activeStep)
  );
  const currentStep = stepSpecs[currentStepIndex] || stepSpecs[0];
  const consistency = useMemo(() => runConsistencyChecks(draft), [draft]);
  const ka1Budget = useMemo(
    () => calculateKa122EstimatedTotalEur(draft),
    [draft]
  );

  const totalWpShare = draft.workPackages.reduce(
    (acc, w) => acc + (Number(w.allocatedSharePercent) || 0),
    0
  );

  const computedEndDate = useMemo(() => {
    if (!draft.startDate) return "-";
    const d = new Date(`${draft.startDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return "-";
    d.setMonth(d.getMonth() + Math.max(1, Number(draft.durationMonths) || 12));
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }, [draft.startDate, draft.durationMonths]);

  const renderFieldHeader = (
    label: string,
    portalHint: string,
    required: boolean,
    value: string | number,
    minChars?: number,
    maxCharsHint?: number,
    verificationNoteTr?: string
  ) => {
    const strLen = typeof value === "string" ? value.trim().length : 0;
    const tooShort =
      required && minChars && typeof value === "string" && strLen < minChars;
    const overMax =
      maxCharsHint && typeof value === "string" && strLen > maxCharsHint;

    return (
      <div className="flex flex-col gap-0.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-md text-light-on-surface">
            {label}{" "}
            {required ? (
              <span className="text-light-error" aria-label="Zorunlu">
                *
              </span>
            ) : (
              <span className="text-[11px] font-normal text-light-on-surface-variant">
                (İsteğe bağlı)
              </span>
            )}
          </span>
          <span className="font-mono text-[11px] text-light-on-surface-variant">
            Portal: {portalHint}
            {typeof value === "string" && maxCharsHint
              ? ` · ${strLen}/${maxCharsHint}`
              : typeof value === "string"
              ? ` · ${strLen} krk`
              : ""}
          </span>
        </div>
        {verificationNoteTr && (
          <span className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-500/30 px-2 py-0.5 rounded-sm w-fit">
            Doğrulama Gerekli: {verificationNoteTr}
          </span>
        )}
        {tooShort && (
          <span className="text-[11px] text-light-error">
            Önerilen asgari açıklama uzunluğu: {minChars} karakter (şu an{" "}
            {strLen}).
          </span>
        )}
        {overMax && (
          <span className="text-[11px] text-light-secondary">
            Dikkat: Canlı AB Webformunda yaklaşık {maxCharsHint} karakter sınırı
            bulunabilir; portal sayacını kontrol edin.
          </span>
        )}
      </div>
    );
  };

  const handleAddPartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartnerOrg.trim()) return;
    const nextPartner: DraftPartnerEntry = {
      id: `p-${Date.now()}`,
      orgName: newPartnerOrg.trim(),
      oid: newPartnerOid.trim().toUpperCase() || "E00000000",
      countryIso2: newPartnerCountry,
      city: newPartnerCity.trim() || "Şehir belirtilmedi",
      role: defaultNewPartnerRole,
      assignedResponsibility:
        newPartnerResp.trim() ||
        "Görev ve uzmanlık tanımı eklenecek.",
    };
    onUpdateDraft({ partners: [...draft.partners, nextPartner] });
    setNewPartnerOrg("");
    setNewPartnerOid("");
    setNewPartnerCity("");
    setNewPartnerResp("");
  };

  const handleAddWorkPackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWpTitle.trim()) return;
    const prefix = isKa1 ? "FA" : "WP";
    const nextItem: DraftWorkPackageEntry = {
      id: `wp-${Date.now()}`,
      code: `${prefix}${draft.workPackages.length + 1}`,
      title: newWpTitle.trim(),
      leadCountryIso2: newWpCountry,
      startMonth: Math.max(1, Math.min(draft.durationMonths, newWpStart)),
      endMonth: draft.durationMonths,
      indicators:
        "Ölçülebilir nicel/nitel başarı göstergeleri ve teslimat eklenecek.",
      allocatedSharePercent: Math.max(0, Math.min(100, newWpShare)),
    };
    onUpdateDraft({ workPackages: [...draft.workPackages, nextItem] });
    setNewWpTitle("");
  };

  const handleDownloadExport = (format: "md" | "txt" | "json") => {
    const budgetText = isKa1
      ? `Tahmini Birim Maliyet Toplam (KA1): ${ka1Budget.totalEur.toLocaleString(
          "tr-TR"
        )} EUR (Seyahat: ${ka1Budget.travelEur}€, Bireysel Destek: ${
          ka1Budget.individualSupportEur
        }€, Kurumsal/Hazırlık: ${ka1Budget.orgSupportEur}€, Dil: ${
          ka1Budget.linguisticEur
        }€, Kapsayıcılık: ${ka1Budget.inclusionEur}€)`
      : `Seçilen Götürü Hibe (KA2 Lump Sum): ${draft.selectedLumpSumEur.toLocaleString(
          "tr-TR"
        )} EUR (WP Pay Toplamı: %${totalWpShare})`;

    let content = "";
    let mime = "text/plain;charset=utf-8";
    if (format === "json") {
      content = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          notice:
            "ErasMoveL Başvuru Hazırlık Taslağı — AB portalına otomatik gönderilmez; webgate.ec.europa.eu/erasmus-esc üzerinden kontrol edilerek aktarılmalıdır.",
          draft,
          consistencyChecks: consistency,
        },
        null,
        2
      );
      mime = "application/json;charset=utf-8";
    } else {
      const h = format === "md" ? "# " : "";
      const h2 = format === "md" ? "## " : "\n--- ";
      content = [
        `${h}${draft.title}`,
        `İngilizce Başlık: ${draft.titleEn || "-"}`,
        `Kısaltma: ${draft.acronym || "-"} | Eylem: ${draft.actionCode} (${draft.callYear} · ${draft.callRound}) | Ulusal Ajans: ${draft.nationalAgencyCode}`,
        `Süre: ${draft.durationMonths} ay | Başlangıç: ${draft.startDate} | Dil: ${draft.applicationLanguage}`,
        draft.actionCode === "KA121-VET"
          ? `KA120-VET Akreditasyon Kodu: ${draft.accreditationCode}`
          : "",
        `${h2}Proje Özeti`,
        draft.summary,
        draft.summaryEn ? `\n[EN Summary]\n${draft.summaryEn}` : "",
        `${h2}İhtiyaç Analizi, Kurum Arka Planı ve Hedef Gruplar`,
        `Kurum Profili & Deneyim: ${draft.applicantProfileAndExperience}`,
        draft.needsAnalysis,
        `Kanıt/Baseline: ${draft.evidenceBaseline}`,
        `Katılımcılar: ${draft.participantProfile}`,
        `Kapsayıcılık/Engeller: ${draft.barriersAndInclusion}`,
        `Danışılan Paydaşlar: ${draft.consultedStakeholders}`,
        `${h2}Öncelikler ve Avrupa Katma Değeri`,
        `Birincil Öncelik: ${draft.priorityTheme}`,
        draft.priorityAlignment,
        draft.europeanAddedValue,
        `${h2}SMART Amaçlar ve Göstergeler`,
        draft.objectives,
        `Göstergeler: ${draft.smartIndicators}`,
        `${h2}Ortaklık (${draft.partners.length} Kurum)`,
        ...draft.partners.map(
          (p) =>
            `- ${p.orgName} (${p.countryIso2}, ${p.city}) · OID: ${p.oid} · Rol: ${p.role}\n  Görev: ${p.assignedResponsibility}`
        ),
        `Eşgüdüm: ${draft.cooperationGovernance}`,
        `${h2}${isKa1 ? "Hareketlilik Faaliyetleri" : "İş Paketleri"}`,
        draft.activitiesAndMethodology,
        ...draft.workPackages.map(
          (w) =>
            `- ${w.code}: ${w.title} (${w.leadCountryIso2}, Ay ${w.startMonth}-${w.endMonth}, %${w.allocatedSharePercent}) | Gösterge: ${w.indicators}`
        ),
        `${h2}Bütçe Özeti`,
        budgetText,
        draft.budgetJustification,
        draft.specialCostsAndInclusionSupport
          ? `Özel Maliyetler (Special Costs): ${draft.specialCostsAndInclusionSupport}`
          : "",
        `${h2}Etki, Değerlendirme, Yaygınlaştırma ve Sürdürülebilirlik`,
        draft.evaluationRecognition,
        draft.disseminationPlan,
        draft.sustainabilityPlan,
        `${h2}Risk, Güvenlik ve Yeşil/Dijital Uygulamalar`,
        draft.riskMitigation,
        draft.safeguardingAndDataProtection,
        draft.greenAndDigitalPractices,
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ErasMoveL_${draft.actionCode}_${draft.callYear}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    setExportFeedback(
      `${format.toUpperCase()} dosyası indirildi. AB Webform'a aktarmadan önce açık doğrulama maddelerini kontrol edin.`
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[272px_1fr] gap-4 items-start min-w-0">
      {/* Sol Adım Listesi (Masaüstünde dikey liste, mobil/tablette kaydırmasız sarılan kompakt adımlar) */}
      <nav
        aria-label="10 Adımlı Resmî Form Bölümleri"
        className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-2.5 flex flex-row lg:flex-col flex-wrap lg:flex-nowrap gap-1.5 min-w-0"
      >
        {stepSpecs.map((step) => {
          const comp = completenessSteps.find((c) => c.key === step.key);
          const isActive = step.key === currentStep.key;
          const status = comp?.status || "empty";
          return (
            <div
              key={step.key}
              className={`px-2 py-1.5 rounded-sm border flex items-center justify-between gap-1.5 transition-colors min-w-0 ${
                isActive
                  ? "bg-light-primary text-light-on-primary border-light-primary font-medium"
                  : "bg-light-surface-container-low/60 border-light-outline-variant text-light-on-surface hover:border-light-primary"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectStep(step.key)}
                aria-current={isActive ? "step" : undefined}
                className="flex-1 text-left min-w-0 py-0.5"
              >
                <span className="text-[12px] leading-snug truncate block">
                  <span className="hidden lg:inline">{step.titleTr}</span>
                  <span className="lg:hidden">
                    {step.stepNumber}. {step.shortTitleTr}
                  </span>
                </span>
              </button>
              <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[10px]">
                {comp && comp.placeholderCount > 0 && (
                  <span
                    title="Doğrulama bekleyen YZ yer tutucusu"
                    className={`px-1 rounded-sm ${
                      isActive
                        ? "bg-amber-300 text-amber-950"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    ?{comp.placeholderCount}
                  </span>
                )}
                {status === "has_error" ? (
                  <AlertCircle
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-white" : "text-light-error"
                    }`}
                    aria-label="Hata var"
                  />
                ) : status === "complete" ? (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-white" : "text-green-700"
                    }`}
                    aria-label="Tamamlandı"
                  />
                ) : null}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenExample(step.key, { current: e.currentTarget });
                  }}
                  title={`${step.titleTr} — Aşama açıklaması ve örnek senaryo`}
                  aria-label={`${step.titleTr} aşama açıklaması ve örnek senaryo panelini aç`}
                  className={`w-5 h-5 rounded-full inline-flex items-center justify-center font-mono text-[11px] font-bold border transition-colors ${
                    isActive
                      ? "bg-white/20 border-white/60 text-white hover:bg-white hover:text-light-primary"
                      : "bg-light-tertiary/10 border-light-tertiary/50 text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary"
                  }`}
                >
                  i
                </button>
              </span>
            </div>
          );
        })}
      </nav>

      {/* Ana Form Adımı Alanı */}
      <section
        aria-label={currentStep.titleTr}
        className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-4 sm:p-6 flex flex-col gap-5 min-w-0"
      >
        {/* Adım Üst Başlığı + Zorunlu Örnek / i Butonu */}
        <header className="pb-3.5 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                ADIM {currentStep.stepNumber} / 10
              </span>
              <span className="font-mono text-[11px] text-light-on-surface-variant">
                AB Webform: {currentStep.portalSectionEn}
              </span>
            </div>
            <h2 className="font-headline text-title-lg text-light-on-surface">
              {currentStep.titleTr}
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              {currentStep.actionApplicabilityTr}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              ref={exampleBtnRef}
              type="button"
              onClick={() => onOpenExample(currentStep.key, exampleBtnRef)}
              aria-label={`${currentStep.titleTr} için aşama açıklaması ve örnek senaryo panelini aç`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-tertiary bg-light-surface-container-low text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary font-label text-label-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <span
                aria-hidden="true"
                className="w-4 h-4 rounded-full bg-light-tertiary text-light-on-tertiary inline-flex items-center justify-center font-mono text-[10px] font-bold"
              >
                i
              </span>
              <span>Aşama &amp; Örnek Senaryo</span>
            </button>

            <button
              type="button"
              onClick={() => onDraftStepWithAi(currentStep.key)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-primary bg-light-primary/10 text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>YZ ile Taslakla</span>
            </button>
          </div>
        </header>

        {/* ADIM 1: Çağrı ve Proje Bilgileri */}
        {currentStep.key === "call_context" && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Proje Başlığı (Başvuru Dili)",
                "Project Title",
                true,
                draft.title,
                8,
                250
              )}
              <input
                type="text"
                value={draft.title}
                onChange={(e) => onUpdateDraft({ title: e.target.value })}
                className={INPUT_CLASS}
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                {renderFieldHeader(
                  "Proje İngilizce Başlığı",
                  "Project Title in English",
                  draft.actionCode !== "KA121-VET",
                  draft.titleEn,
                  8,
                  250
                )}
                <input
                  type="text"
                  value={draft.titleEn}
                  onChange={(e) => onUpdateDraft({ titleEn: e.target.value })}
                  placeholder="English title for EU Portal..."
                  className={INPUT_CLASS}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                {renderFieldHeader(
                  "Proje Kısaltması (Acronym)",
                  "Project Acronym",
                  draft.actionCode === "KA220-SCH",
                  draft.acronym,
                  undefined,
                  24
                )}
                <input
                  type="text"
                  value={draft.acronym}
                  onChange={(e) =>
                    onUpdateDraft({ acronym: e.target.value.toUpperCase() })
                  }
                  placeholder="Örn: GREENLAB"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>
            </div>

            {draft.actionCode === "KA121-VET" && (
              <label className="flex flex-col gap-1.5">
                {renderFieldHeader(
                  "KA120-VET Erasmus Akreditasyon Kodu",
                  "Accreditation Reference",
                  true,
                  draft.accreditationCode,
                  6,
                  60,
                  "Resmî Webform'daki onaylı KA120-VET akreditasyon numaranızı girin."
                )}
                <input
                  type="text"
                  value={draft.accreditationCode}
                  onChange={(e) =>
                    onUpdateDraft({ accreditationCode: e.target.value })
                  }
                  placeholder="Örn: 2024-1-TR01-KA120-VET-000123456"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Ulusal Ajans Kodu *
                </span>
                <input
                  type="text"
                  value={draft.nationalAgencyCode}
                  onChange={(e) =>
                    onUpdateDraft({
                      nationalAgencyCode: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="TR01"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Başvuru Dili *
                </span>
                <select
                  value={draft.applicationLanguage}
                  onChange={(e) =>
                    onUpdateDraft({ applicationLanguage: e.target.value })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="TR">Türkçe (TR)</option>
                  <option value="EN">İngilizce (EN)</option>
                  <option value="DE">Almanca (DE)</option>
                  <option value="FR">Fransızca (FR)</option>
                  <option value="ES">İspanyolca (ES)</option>
                  <option value="IT">İtalyanca (IT)</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Başlangıç Tarihi *
                </span>
                <input
                  type="date"
                  value={draft.startDate}
                  onChange={(e) =>
                    onUpdateDraft({ startDate: e.target.value })
                  }
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Süre ({spec.durationMonths.min}–{spec.durationMonths.max} ay) *
                </span>
                <input
                  type="number"
                  min={spec.durationMonths.min}
                  max={spec.durationMonths.max}
                  value={draft.durationMonths}
                  onChange={(e) =>
                    onUpdateDraft({
                      durationMonths: Math.max(1, Number(e.target.value) || 12),
                    })
                  }
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>

              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Bitiş Tarihi (Otomatik · Webform)
                </span>
                <div className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-low font-mono text-body-sm text-light-on-surface">
                  {computedEndDate}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Çağrı Turu (Doğrulama Gerekli: kesin kapanış tarihi UA duyurusundan kontrol edilmelidir)
                </span>
                <select
                  value={draft.callRound}
                  onChange={(e) =>
                    onUpdateDraft({
                      callRound: e.target.value === "R2" ? "R2" : "R1",
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="R1">Round 1 (1. Başvuru Turu)</option>
                  <option value="R2">
                    Round 2 (Ulusal Ajansça açılmışsa 2. Tur)
                  </option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Hedef Yaş / Katılımcı Kitlesi
                </span>
                <input
                  type="text"
                  value={draft.targetAgeGroup}
                  onChange={(e) =>
                    onUpdateDraft({ targetAgeGroup: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </div>
        )}

        {/* ADIM 2: İhtiyaç Analizi ve Hedef Gruplar */}
        {currentStep.key === "needs_target_groups" && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Kurum Profili, Geçmiş Deneyim ve Kilit Personel",
                "Background — Organisation Profile & Key Staff",
                true,
                draft.applicantProfileAndExperience,
                50,
                2500
              )}
              <textarea
                rows={3}
                value={draft.applicantProfileAndExperience}
                onChange={(e) =>
                  onUpdateDraft({
                    applicantProfileAndExperience: e.target.value,
                  })
                }
                placeholder="Kurumunuzun türü, öğrenci/personel profili, geçmiş eTwinning/Erasmus+ deneyimi ve projeyi yürütecek kilit kişiler..."
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Tespit Edilen İhtiyaç ve Kurumsal Sorun Alanı",
                "Needs & Challenges",
                true,
                draft.needsAnalysis,
                80,
                3000
              )}
              <textarea
                rows={4}
                value={draft.needsAnalysis}
                onChange={(e) =>
                  onUpdateDraft({ needsAnalysis: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Dayanak Kanıt / Mevcut Durum Verisi (Baseline)",
                "Evidence & Baseline",
                true,
                draft.evidenceBaseline,
                40,
                1500
              )}
              <textarea
                rows={2}
                value={draft.evidenceBaseline}
                onChange={(e) =>
                  onUpdateDraft({ evidenceBaseline: e.target.value })
                }
                placeholder="Örn: 2025–2026 öğrenci/öğretmen anketi (n=...), zümre tutanağı veya beceri tarama verisi..."
                className={TEXTAREA_CLASS}
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                {renderFieldHeader(
                  "Hedef Gruplar ve Katılımcı Profili",
                  "Target Groups",
                  true,
                  draft.participantProfile,
                  40,
                  1500
                )}
                <textarea
                  rows={3}
                  value={draft.participantProfile}
                  onChange={(e) =>
                    onUpdateDraft({ participantProfile: e.target.value })
                  }
                  className={TEXTAREA_CLASS}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                {renderFieldHeader(
                  "Katılım Engelleri ve Kapsayıcılık İhtiyaçları",
                  "Inclusion & Barriers",
                  true,
                  draft.barriersAndInclusion,
                  40,
                  1500
                )}
                <textarea
                  rows={3}
                  value={draft.barriersAndInclusion}
                  onChange={(e) =>
                    onUpdateDraft({ barriersAndInclusion: e.target.value })
                  }
                  className={TEXTAREA_CLASS}
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "İhtiyaç Analizinde Kimlere Danışıldı?",
                "Consulted Stakeholders",
                false,
                draft.consultedStakeholders,
                undefined,
                1000
              )}
              <input
                type="text"
                value={draft.consultedStakeholders}
                onChange={(e) =>
                  onUpdateDraft({ consultedStakeholders: e.target.value })
                }
                placeholder="Örn: Okul zümre başkanları, öğrenci meclisi, sektör danışma kurulu..."
                className={INPUT_CLASS}
              />
            </label>
          </div>
        )}

        {/* ADIM 3: Uygunluk, Öncelikler ve Avrupa Katma Değeri */}
        {currentStep.key === "relevance_eu_value" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Birincil Erasmus+ Önceliği *
                </span>
                <select
                  value={draft.priorityTheme}
                  onChange={(e) =>
                    onUpdateDraft({ priorityTheme: e.target.value })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="Çevre ve İklim Değişikliğiyle Mücadele (Yatay Öncelik)">
                    Çevre ve İklim Değişikliğiyle Mücadele (Yatay)
                  </option>
                  <option value="Dijital Dönüşüm (Yatay Öncelik)">
                    Dijital Dönüşüm ve Hazırlık (Yatay)
                  </option>
                  <option value="Kapsayıcılık ve Çeşitlilik (Yatay Öncelik)">
                    Kapsayıcılık ve Çeşitlilik (Yatay)
                  </option>
                  <option value="Demokratik Yaşama Katılım ve Aktif Vatandaşlık">
                    Demokratik Katılım &amp; Ortak Değerler (Yatay)
                  </option>
                  <option value="Temel Beceriler, STEM ve Mesleki Mükemmeliyet (Sektörel)">
                    Temel Beceriler, STEM &amp; Sektörel Kalite
                  </option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  İkincil / Destekleyici Öncelik
                </span>
                <input
                  type="text"
                  value={draft.secondaryPriority}
                  onChange={(e) =>
                    onUpdateDraft({ secondaryPriority: e.target.value })
                  }
                  placeholder="Örn: Öğretmenlerin mesleki gelişimi..."
                  className={INPUT_CLASS}
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "İhtiyaç ve Amaçların Seçilen Önceliklerle Doğrudan Bağı",
                "Priority Alignment",
                true,
                draft.priorityAlignment,
                60,
                2500
              )}
              <textarea
                rows={4}
                value={draft.priorityAlignment}
                onChange={(e) =>
                  onUpdateDraft({ priorityAlignment: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Avrupa Katma Değeri (Ulusötesi İş Birliği Gerekçesi)",
                "European Added Value",
                true,
                draft.europeanAddedValue,
                60,
                2500
              )}
              <textarea
                rows={4}
                value={draft.europeanAddedValue}
                onChange={(e) =>
                  onUpdateDraft({ europeanAddedValue: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>
          </div>
        )}

        {/* ADIM 4: Proje Özeti ve SMART Amaçlar */}
        {currentStep.key === "summary_smart_objectives" && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Kısa Proje Özeti (Başvuru Dili)",
                "Project Summary",
                true,
                draft.summary,
                80,
                2000
              )}
              <textarea
                rows={4}
                value={draft.summary}
                onChange={(e) => onUpdateDraft({ summary: e.target.value })}
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Kısa Proje Özeti (İngilizce — AB Portal Yayını)",
                "Project Summary in English",
                draft.actionCode !== "KA121-VET",
                draft.summaryEn,
                undefined,
                2000
              )}
              <textarea
                rows={3}
                value={draft.summaryEn}
                onChange={(e) => onUpdateDraft({ summaryEn: e.target.value })}
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Ölçülebilir Proje Amaçları (SMART)",
                "Project Objectives",
                true,
                draft.objectives,
                80,
                3000
              )}
              <textarea
                rows={4}
                value={draft.objectives}
                onChange={(e) => onUpdateDraft({ objectives: e.target.value })}
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Temel Değer (Baseline), Hedef Değerler ve Göstergeler",
                "Indicators & Targets",
                true,
                draft.smartIndicators,
                40,
                1500
              )}
              <textarea
                rows={3}
                value={draft.smartIndicators}
                onChange={(e) =>
                  onUpdateDraft({ smartIndicators: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>
          </div>
        )}

        {/* ADIM 5: Ortaklık ve Görev Dağılımı */}
        {currentStep.key === "partnership_tasks" && (
          <div className="flex flex-col gap-4">
            <div className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-[12px]">
              <strong>{draft.actionCode} Ortaklık Kuralı:</strong>{" "}
              {spec.partnershipRule.ruleSummaryTr}
            </div>

            <div className="flex flex-col gap-2.5">
              {draft.partners.map((partner) => {
                const oidValid = /^E\d{8}$/i.test(partner.oid.trim());
                const elig = evaluateCountryEligibility(
                  partner.countryIso2,
                  draft.actionCode,
                  draft.callYear
                );
                return (
                  <div
                    key={partner.id}
                    className="p-3.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40 flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary">
                          {partner.countryIso2}
                        </span>
                        <strong className="text-body-md text-light-on-surface truncate">
                          {partner.orgName}
                        </strong>
                        <span
                          className={`font-mono text-[11px] px-1.5 py-0.5 rounded-sm ${
                            oidValid
                              ? "bg-green-50 text-green-800 border border-green-700/30"
                              : "bg-red-50 text-light-error border border-light-error/40"
                          }`}
                        >
                          OID: {partner.oid} {oidValid ? "✓" : "(E+8 rakam gerekli)"}
                        </span>
                      </div>

                      {partner.role !== "applicant_coordinator" && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraft({
                              partners: draft.partners.filter(
                                (p) => p.id !== partner.id
                              ),
                            })
                          }
                          aria-label={`${partner.orgName} kurumunu çıkar`}
                          className="inline-flex items-center gap-1 text-[11px] text-light-error hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Çıkar</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-2">
                      <select
                        aria-label={`${partner.orgName} rolü`}
                        value={partner.role}
                        onChange={(e) =>
                          onUpdateDraft({
                            partners: draft.partners.map((p) =>
                              p.id === partner.id
                                ? {
                                    ...p,
                                    role: e.target.value as DraftPartnerEntry["role"],
                                  }
                                : p
                            ),
                          })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="applicant_coordinator">
                          Başvuru Sahibi / Koordinatör
                        </option>
                        <option value="full_partner">Tam Ortak (KA2)</option>
                        <option value="hosting_partner">
                          Ev Sahibi Kurum (KA1)
                        </option>
                      </select>

                      <input
                        type="text"
                        aria-label={`${partner.orgName} görev ve uzmanlık tanımı`}
                        value={partner.assignedResponsibility}
                        onChange={(e) =>
                          onUpdateDraft({
                            partners: draft.partners.map((p) =>
                              p.id === partner.id
                                ? { ...p, assignedResponsibility: e.target.value }
                                : p
                            ),
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>

                    {elig && (
                      <span className="text-[11px] text-light-on-surface-variant">
                        Ülke Statüsü ({draft.callYear}): <strong>{elig.statusLabelTr}</strong>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Ortak / Ev Sahibi Ekleme Formu */}
            <form
              onSubmit={handleAddPartner}
              className="p-3.5 rounded-sm border border-dashed border-light-primary-container bg-light-surface-container-low/30 flex flex-col gap-2.5"
            >
              <span className="font-label text-label-sm text-light-primary">
                Yeni {isKa1 ? "Ev Sahibi Kurum" : "Ortak Kurum"} Ekle
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  value={newPartnerOrg}
                  onChange={(e) => setNewPartnerOrg(e.target.value)}
                  placeholder="Kurum adı *"
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={newPartnerOid}
                  onChange={(e) => setNewPartnerOid(e.target.value)}
                  placeholder="OID (örn. E10248912)"
                  className={`${INPUT_CLASS} font-mono`}
                />
                <select
                  value={newPartnerCountry}
                  onChange={(e) => setNewPartnerCountry(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {ERASMUS_COUNTRIES.slice(0, 33).map((c) => (
                    <option key={c.iso2} value={c.iso2}>
                      {c.iso2} · {c.nameTr}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newPartnerCity}
                  onChange={(e) => setNewPartnerCity(e.target.value)}
                  placeholder="Şehir"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newPartnerResp}
                  onChange={(e) => setNewPartnerResp(e.target.value)}
                  placeholder="Tamamlayıcı uzmanlık ve proje sorumluluğu..."
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-tertiary"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Kurumu Ekle</span>
                </button>
              </div>
            </form>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Eşgüdüm, İletişim ve Karar Alma Düzeni",
                "Cooperation Arrangements",
                true,
                draft.cooperationGovernance,
                50,
                2000
              )}
              <textarea
                rows={3}
                value={draft.cooperationGovernance}
                onChange={(e) =>
                  onUpdateDraft({ cooperationGovernance: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>
          </div>
        )}

        {/* ADIM 6: Faaliyetler / İş Paketleri */}
        {currentStep.key === "activities_work_packages" && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                isKa1
                  ? "Hareketlilik Faaliyetleri Akışı, Öğrenme Çıktıları ve Seçim"
                  : "İş Paketleri Metodolojisi, Teslimatlar ve Kalite Kontrolleri",
                isKa1 ? "Activities & Selection" : "Work Packages & Methodology",
                true,
                draft.activitiesAndMethodology,
                80,
                3000
              )}
              <textarea
                rows={4}
                value={draft.activitiesAndMethodology}
                onChange={(e) =>
                  onUpdateDraft({ activitiesAndMethodology: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface">
                  {isKa1
                    ? "Planlanan Hareketlilik Blokları (FA)"
                    : "İş Paketleri Tablosu (WP1–WPn)"}
                </span>
                {!isKa1 && (
                  <span
                    className={`font-mono text-mono-sm font-bold ${
                      Math.abs(totalWpShare - 100) <= 1
                        ? "text-green-700"
                        : "text-light-error"
                    }`}
                  >
                    Toplam Bütçe Payı: %{totalWpShare} (Hedef: %100)
                  </span>
                )}
              </div>

              {draft.workPackages.map((wp) => (
                <div
                  key={wp.id}
                  className="p-3.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm font-bold text-light-primary">
                      {wp.code} · {wp.leadCountryIso2}
                    </span>
                    {draft.workPackages.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDraft({
                            workPackages: draft.workPackages.filter(
                              (w) => w.id !== wp.id
                            ),
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-light-error hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sil</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1fr_90px_90px_90px] gap-2">
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-light-on-surface-variant">
                        Başlık
                      </span>
                      <input
                        type="text"
                        value={wp.title}
                        onChange={(e) =>
                          onUpdateDraft({
                            workPackages: draft.workPackages.map((w) =>
                              w.id === wp.id
                                ? { ...w, title: e.target.value }
                                : w
                            ),
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-light-on-surface-variant">
                        Baş. Ay
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={draft.durationMonths}
                        value={wp.startMonth}
                        onChange={(e) =>
                          onUpdateDraft({
                            workPackages: draft.workPackages.map((w) =>
                              w.id === wp.id
                                ? {
                                    ...w,
                                    startMonth: Number(e.target.value) || 1,
                                  }
                                : w
                            ),
                          })
                        }
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-light-on-surface-variant">
                        Bitiş Ay
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={draft.durationMonths}
                        value={wp.endMonth}
                        onChange={(e) =>
                          onUpdateDraft({
                            workPackages: draft.workPackages.map((w) =>
                              w.id === wp.id
                                ? {
                                    ...w,
                                    endMonth: Number(e.target.value) || 1,
                                  }
                                : w
                            ),
                          })
                        }
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-light-on-surface-variant">
                        Pay (%)
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={wp.allocatedSharePercent}
                        onChange={(e) =>
                          onUpdateDraft({
                            workPackages: draft.workPackages.map((w) =>
                              w.id === wp.id
                                ? {
                                    ...w,
                                    allocatedSharePercent:
                                      Number(e.target.value) || 0,
                                  }
                                : w
                            ),
                          })
                        }
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-light-on-surface-variant">
                      Teslimatlar, Öğrenme Çıktıları &amp; Başarı Göstergeleri
                    </span>
                    <input
                      type="text"
                      value={wp.indicators}
                      onChange={(e) =>
                        onUpdateDraft({
                          workPackages: draft.workPackages.map((w) =>
                            w.id === wp.id
                              ? { ...w, indicators: e.target.value }
                              : w
                          ),
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddWorkPackage}
              className="p-3 rounded-sm border border-dashed border-light-primary-container grid grid-cols-1 sm:grid-cols-[1fr_80px_80px_80px_auto] gap-2 items-end"
            >
              <label className="flex flex-col gap-0.5">
                <span className="text-[11px] font-label">
                  Yeni {isKa1 ? "Faaliyet" : "İş Paketi"} Başlığı
                </span>
                <input
                  type="text"
                  required
                  value={newWpTitle}
                  onChange={(e) => setNewWpTitle(e.target.value)}
                  placeholder="Örn: Öğrenme Çıktıları Pilot Testi"
                  className={INPUT_CLASS}
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[11px]">Lider</span>
                <input
                  type="text"
                  maxLength={2}
                  value={newWpCountry}
                  onChange={(e) =>
                    setNewWpCountry(e.target.value.toUpperCase())
                  }
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[11px]">Ay Baş.</span>
                <input
                  type="number"
                  min={1}
                  max={draft.durationMonths}
                  value={newWpStart}
                  onChange={(e) => setNewWpStart(Number(e.target.value) || 1)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[11px]">Pay %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newWpShare}
                  onChange={(e) => setNewWpShare(Number(e.target.value) || 0)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Ekle</span>
              </button>
            </form>
          </div>
        )}

        {/* ADIM 7: Bütçe ve Hareketlilik (KA1 Birim Maliyet vs KA2 Götürü Hibe KESİN AYRIM) */}
        {currentStep.key === "budget_mobility" && (
          <div className="flex flex-col gap-4">
            {isKa1 ? (
              <>
                <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-primary flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-light-primary uppercase">
                      {draft.actionCode} · BİRİM MALİYET (UNIT COST) HESAPLAYICISI
                    </span>
                    <p className="text-[12px] text-light-on-surface-variant">
                      {spec.unitCostReference?.noteTr}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-light-on-surface-variant block">
                      Tahminî Taslak Bütçe
                    </span>
                    <span className="font-mono text-title-lg font-bold text-light-primary tabular-nums">
                      {ka1Budget.totalEur.toLocaleString("tr-TR")} EUR
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      EC Mesafe Bandı
                    </span>
                    <select
                      value={draft.ka122UnitParams.travelDistanceBandId}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            travelDistanceBandId: e.target.value,
                          },
                        })
                      }
                      className={INPUT_CLASS}
                    >
                      {spec.unitCostReference?.travelBands.map((b) => (
                        <option key={b.bandId} value={b.bandId}>
                          {b.label} (Std: {b.standardEur}€ · Yeşil: {b.greenEur}€)
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Öğrenci / Öğrenici Sayısı
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft.ka122UnitParams.learnerParticipants}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            learnerParticipants: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Personel / Öğretmen Sayısı
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft.ka122UnitParams.staffParticipants}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            staffParticipants: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Ortalama Faaliyet Günü
                    </span>
                    <input
                      type="number"
                      min={2}
                      value={draft.ka122UnitParams.avgDurationDays}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            avgDurationDays: Math.max(
                              2,
                              Number(e.target.value) || 2
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Tahmini Günlük Bireysel Destek (€ — Doğrulama Gerekli)
                    </span>
                    <input
                      type="number"
                      min={40}
                      value={draft.ka122UnitParams.estimatedDailySupportEur}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            estimatedDailySupportEur: Math.max(
                              40,
                              Number(e.target.value) || 40
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Eşzamanlı Job Shadowing / Mentor (Azami 2)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft.ka122UnitParams.jobShadowingSameMentorConcurrent}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            jobShadowingSameMentorConcurrent: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Dil Desteği Kişi (150€)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft.ka122UnitParams.linguisticSupportCount}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            linguisticSupportCount: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Hazırlık Ziyareti Kişi (680€)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft.ka122UnitParams.preparatoryVisitParticipants}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            preparatoryVisitParticipants: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Kapsayıcılık Kurumsal Destek (125€)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft.ka122UnitParams.inclusionParticipants}
                      onChange={(e) =>
                        onUpdateDraft({
                          ka122UnitParams: {
                            ...draft.ka122UnitParams,
                            inclusionParticipants: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </label>
                </div>

                <label className="inline-flex items-center gap-2 text-body-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.ka122UnitParams.isGreenTravel}
                    onChange={(e) =>
                      onUpdateDraft({
                        ka122UnitParams: {
                          ...draft.ka122UnitParams,
                          isGreenTravel: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-light-primary"
                  />
                  <span>
                    Yeşil Seyahat uygula (yüksek birim tutar + 2 ek seyahat günü)
                  </span>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-[12px]">
                  <div>
                    <span className="text-light-on-surface-variant block">
                      Seyahat
                    </span>
                    <strong>{ka1Budget.travelEur.toLocaleString("tr-TR")}€</strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant block">
                      Bireysel Destek
                    </span>
                    <strong>
                      {ka1Budget.individualSupportEur.toLocaleString("tr-TR")}€
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant block">
                      Kurumsal/Hazırlık
                    </span>
                    <strong>
                      {ka1Budget.orgSupportEur.toLocaleString("tr-TR")}€
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant block">
                      Dil Desteği
                    </span>
                    <strong>
                      {ka1Budget.linguisticEur.toLocaleString("tr-TR")}€
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant block">
                      Kapsayıcılık
                    </span>
                    <strong>
                      {ka1Budget.inclusionEur.toLocaleString("tr-TR")}€
                    </strong>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-secondary flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-light-secondary uppercase">
                      {draft.actionCode} · SABİT GÖTÜRÜ HİBE (LUMP SUM) MODELİ
                    </span>
                    <p className="text-[12px] text-light-on-surface-variant">
                      KA2 ortaklıklarında KA1 mesafe bandı/günlük birim maliyet hesabı yapılmaz; sabit götürü hibe paketi seçilip iş paketlerine %100 paylaştırılır.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-light-on-surface-variant block">
                      Seçilen Hibe
                    </span>
                    <span className="font-mono text-title-lg font-bold text-light-secondary tabular-nums">
                      {draft.selectedLumpSumEur.toLocaleString("tr-TR")} EUR
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(spec.lumpSumTiersEur || []).map((tier) => {
                    const active = draft.selectedLumpSumEur === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateDraft({ selectedLumpSumEur: tier })
                        }
                        className={`px-4 py-2.5 rounded-sm border font-mono text-mono-sm transition-colors ${
                          active
                            ? "bg-light-secondary text-light-on-secondary border-light-secondary font-bold"
                            : "bg-light-surface-container-lowest border-light-outline-variant hover:border-light-primary"
                        }`}
                      >
                        {tier.toLocaleString("tr-TR")} EUR Götürü Hibe
                      </button>
                    );
                  })}
                </div>

                <div className="border border-light-outline-variant rounded-sm divide-y divide-light-outline-variant">
                  {draft.workPackages.map((wp) => {
                    const eur = Math.round(
                      (draft.selectedLumpSumEur * wp.allocatedSharePercent) / 100
                    );
                    return (
                      <div
                        key={wp.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-body-sm"
                      >
                        <span className="truncate">
                          <strong className="font-mono text-light-primary mr-1.5">
                            {wp.code}
                          </strong>
                          {wp.title}
                        </span>
                        <span className="font-mono text-mono-sm shrink-0">
                          %{wp.allocatedSharePercent} ·{" "}
                          <strong>{eur.toLocaleString("tr-TR")} €</strong>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Bütçe Varsayımları ve Maliyet-Etkinlik Gerekçesi",
                "Budget Narrative",
                true,
                draft.budgetJustification,
                60,
                2000
              )}
              <textarea
                rows={3}
                value={draft.budgetJustification}
                onChange={(e) =>
                  onUpdateDraft({ budgetJustification: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            {isKa1 && (
              <label className="flex flex-col gap-1.5">
                {renderFieldHeader(
                  "Özel Maliyetler (Special Costs): Kapsayıcılık Katılımcı Desteği & İstisnai Maliyetler",
                  "Special Costs — Inclusion Support & Exceptional Costs",
                  false,
                  draft.specialCostsAndInclusionSupport,
                  undefined,
                  1500
                )}
                <textarea
                  rows={2}
                  value={draft.specialCostsAndInclusionSupport}
                  onChange={(e) =>
                    onUpdateDraft({
                      specialCostsAndInclusionSupport: e.target.value,
                    })
                  }
                  placeholder="Varsa özel gereksinimli katılımcılar için gerçek maliyetli destek, vize veya uzak bölge pahalı seyahat taleplerinizi yazın..."
                  className={TEXTAREA_CLASS}
                />
              </label>
            )}
          </div>
        )}

        {/* ADIM 8: Etki, Değerlendirme ve Yaygınlaştırma */}
        {currentStep.key === "impact_dissemination" && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Değerlendirme Ölçütleri ve Öğrenme Çıktılarının Tanınması (Europass vb.)",
                "Evaluation & Recognition",
                true,
                draft.evaluationRecognition,
                50,
                2000
              )}
              <textarea
                rows={3}
                value={draft.evaluationRecognition}
                onChange={(e) =>
                  onUpdateDraft({ evaluationRecognition: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Yaygınlaştırma Planı, Açık Erişim (OER) ve Kanallar",
                "Dissemination & Open Licences",
                true,
                draft.disseminationPlan,
                70,
                2500
              )}
              <textarea
                rows={3}
                value={draft.disseminationPlan}
                onChange={(e) =>
                  onUpdateDraft({ disseminationPlan: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Hibe Sonrası Sürdürülebilirlik ve Kurumsal Kalıcılık",
                "Sustainability Plan",
                true,
                draft.sustainabilityPlan,
                70,
                2500
              )}
              <textarea
                rows={3}
                value={draft.sustainabilityPlan}
                onChange={(e) =>
                  onUpdateDraft({ sustainabilityPlan: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>
          </div>
        )}

        {/* ADIM 9: Risk, Güvenlik ve Kapsayıcılık */}
        {currentStep.key === "risk_safety_inclusion" && (
          <div className="flex flex-col gap-4">
            <div className="p-3.5 rounded-sm bg-light-surface-container-low/70 border border-light-primary-container flex flex-col gap-2">
              <span className="font-label text-label-md text-light-primary">
                AB Webform · Erasmus Kalite Standartları Taahhüdü (Erasmus Quality Standards)
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-body-sm">
                {[
                  {
                    id: "basic_principles_inclusion_green_digital",
                    label:
                      "I. Temel İlkeler: Kapsayıcılık ve çeşitlilik, yeşil sürdürülebilirlik ve dijital eğitim",
                  },
                  {
                    id: "good_management_and_transparency",
                    label:
                      "II. İyi Yönetim: Kurumsal sahiplik, şeffaf katılımcı seçimi ve görev paylaşımı",
                  },
                  {
                    id: "quality_and_participant_support",
                    label:
                      "III. Katılımcı Desteği: Hazırlık, mentorluk, güvenlik (safeguarding) ve Europass tanınma",
                  },
                  {
                    id: "sharing_results_and_knowledge",
                    label:
                      "IV. Sonuçların Paylaşımı: Öğrenme çıktılarının kuruma aktarımı ve AB görünürlüğü",
                  },
                ].map((qs) => (
                  <label
                    key={qs.id}
                    className="p-2.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-start gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(draft.qualityStandardsChecklist?.[qs.id])}
                      onChange={(e) =>
                        onUpdateDraft({
                          qualityStandardsChecklist: {
                            ...draft.qualityStandardsChecklist,
                            [qs.id]: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 mt-0.5 accent-light-primary"
                    />
                    <span className="text-[12px] text-light-on-surface">
                      {qs.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Pratik Risk Matrisi ve Azaltma Önlemleri",
                "Risk Mitigation",
                true,
                draft.riskMitigation,
                60,
                2000
              )}
              <textarea
                rows={3}
                value={draft.riskMitigation}
                onChange={(e) =>
                  onUpdateDraft({ riskMitigation: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Katılımcı Güvenliği (Safeguarding), Refakat ve KVKK/GDPR",
                "Safety & Data Protection",
                true,
                draft.safeguardingAndDataProtection,
                50,
                1500
              )}
              <textarea
                rows={3}
                value={draft.safeguardingAndDataProtection}
                onChange={(e) =>
                  onUpdateDraft({ safeguardingAndDataProtection: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              {renderFieldHeader(
                "Yeşil Seyahat, Erişilebilirlik ve Dijital Uygulamalar",
                "Green & Digital Practice",
                true,
                draft.greenAndDigitalPractices,
                40,
                1500
              )}
              <textarea
                rows={3}
                value={draft.greenAndDigitalPractices}
                onChange={(e) =>
                  onUpdateDraft({ greenAndDigitalPractices: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>
          </div>
        )}

        {/* ADIM 10: Kontrol, Birleştirme ve Başvuruya Hazırlık */}
        {currentStep.key === "checklist_consolidation" && (
          <div className="flex flex-col gap-5">
            {/* Açık YZ Yer Tutucuları Uyarısı */}
            {unresolvedPlaceholders.length > 0 && (
              <div className="p-3.5 rounded-sm bg-amber-50 border border-amber-600/40 flex flex-col gap-1.5">
                <strong className="font-label text-label-md text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Doldurulması Beklenen {unresolvedPlaceholders.length} Yer Tutucu Var
                  </span>
                </strong>
                <ul className="text-[12px] text-amber-950 list-disc list-inside flex flex-col gap-0.5">
                  {unresolvedPlaceholders.map((p, idx) => (
                    <li key={idx}>
                      <span className="font-mono">{p.fieldKey}:</span>{" "}
                      {p.placeholder}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tutarlılık Denetim Özeti */}
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-title-md text-light-on-surface">
                Kural &amp; Tutarlılık Denetimi ({draft.actionCode})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {consistency.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-sm border text-body-sm flex items-start gap-2 ${
                      item.severity === "error"
                        ? "bg-red-50 border-light-error text-red-950"
                        : item.severity === "warning"
                        ? "bg-amber-50/70 border-amber-500/40 text-amber-950"
                        : "bg-green-50/60 border-green-700/30 text-green-950"
                    }`}
                  >
                    {item.severity === "error" ? (
                      <AlertCircle className="w-4 h-4 text-light-error shrink-0 mt-0.5" />
                    ) : item.severity === "warning" ? (
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                    )}
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label text-label-sm">
                        {item.titleTr}
                      </span>
                      <span className="text-[12px]">{item.detailTr}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Zorunlu Ekler ve Beyanlar Kontrol Listesi */}
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-title-md text-light-on-surface">
                Resmî Ekler ve Beyanlar Kontrol Listesi
              </h3>
              <div className="border border-light-outline-variant rounded-sm divide-y divide-light-outline-variant">
                {ACTION_ANNEX_ITEMS[draft.actionCode].map((annex) => {
                  const checked = Boolean(draft.annexChecklist?.[annex.id]);
                  return (
                    <label
                      key={annex.id}
                      className="p-3 flex items-start gap-2.5 cursor-pointer hover:bg-light-surface-container-low/50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          onUpdateDraft({
                            annexChecklist: {
                              ...draft.annexChecklist,
                              [annex.id]: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 mt-0.5 accent-light-primary"
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="font-label text-label-md text-light-on-surface">
                          {annex.labelTr}{" "}
                          {annex.required && (
                            <span className="text-light-error">*</span>
                          )}
                        </span>
                        <span className="text-[12px] text-light-on-surface-variant">
                          {annex.noteTr}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Resmî Gönderim Öncesi Kontrol Listesi (Webform: Checklist & Sharing) */}
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-title-md text-light-on-surface">
                Resmî Webform Gönderim Öncesi Kontrol Listesi (Checklist &amp; Sharing)
              </h3>
              <div className="border border-light-outline-variant rounded-sm divide-y divide-light-outline-variant">
                {[
                  {
                    id: "eligibility_criteria_met",
                    label:
                      "Başvuru, 2026 Erasmus+ Program Rehberi uygunluk (eligibility) kriterlerinin tamamını karşılıyor.",
                  },
                  {
                    id: "all_mandatory_fields_completed",
                    label:
                      "Formdaki tüm zorunlu alanlar kontrol edildi ve [Kullanıcı Doğrulaması Gerekli] yer tutucuları gerçek verilerle güncellendi.",
                  },
                  {
                    id: "no_double_eu_funding",
                    label:
                      "Aynı faaliyetler için başka bir Avrupa Birliği fonundan çifte finansman (double funding) alınmadığı teyit edildi.",
                  },
                  {
                    id: "data_protection_notice_accepted",
                    label:
                      "AB Veri Koruma Bildirimi (GDPR / Specific Privacy Statement) ve ortak paylaşım (Sharing) yetkileri kontrol edildi.",
                  },
                ].map((chk) => (
                  <label
                    key={chk.id}
                    className="p-3 flex items-start gap-2.5 cursor-pointer hover:bg-light-surface-container-low/50"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(draft.preSubmissionChecklist?.[chk.id])}
                      onChange={(e) =>
                        onUpdateDraft({
                          preSubmissionChecklist: {
                            ...draft.preSubmissionChecklist,
                            [chk.id]: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 mt-0.5 accent-light-primary"
                    />
                    <span className="text-body-sm text-light-on-surface">
                      {chk.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Resmî Portalda Doğrulanması Gereken Noktalar */}
            <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
              <h3 className="font-label text-label-md text-light-on-surface">
                AB Portalına Geçmeden Önce Doğrulanması Gereken Resmî Kalemler
              </h3>
              <ul className="flex flex-col gap-1.5 text-[12px] text-light-on-surface-variant">
                {OFFICIAL_VERIFICATION_ITEMS.map((v) => (
                  <li key={v.id}>
                    <strong className="text-light-on-surface">{v.labelTr}:</strong>{" "}
                    {v.noteTr}
                  </li>
                ))}
              </ul>
              <a
                href="https://webgate.ec.europa.eu/erasmus-esc"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-label-sm text-light-tertiary hover:underline w-fit pt-1"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Resmî Erasmus+ Webforms Portalını Aç (Otomatik gönderim yapılmaz)
                </span>
              </a>
            </div>

            {/* Belge Dışa Aktarma */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleDownloadExport("md")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Markdown Dışa Aktar (.md)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadExport("txt")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-light-primary text-light-primary bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-sm"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Metin Taslağı (.txt)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadExport("json")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Yapılandırılmış Veri (.json)</span>
              </button>
            </div>
            {exportFeedback && (
              <div className="p-2.5 rounded-sm bg-green-50 border border-green-700/30 text-green-900 text-body-sm">
                {exportFeedback}
              </div>
            )}
          </div>
        )}

        {/* Alt Önceki / Sonraki Adım Gezinmesi */}
        <footer className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={currentStepIndex === 0}
            onClick={() => {
              if (currentStepIndex > 0) {
                onSelectStep(stepSpecs[currentStepIndex - 1].key);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary disabled:opacity-45 font-label text-label-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Önceki Adım</span>
          </button>

          <button
            type="button"
            disabled={currentStepIndex >= stepSpecs.length - 1}
            onClick={() => {
              if (currentStepIndex < stepSpecs.length - 1) {
                onSelectStep(stepSpecs[currentStepIndex + 1].key);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary disabled:opacity-45 font-label text-label-sm"
          >
            <span>Sonraki Adım</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </footer>
      </section>
    </div>
  );
}
