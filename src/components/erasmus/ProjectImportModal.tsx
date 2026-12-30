"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  FileText,
  FileUp,
  Info,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
  Wand2,
  X,
} from "lucide-react";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import { FormSectionKey } from "@/lib/erasmus/form-workflow";
import { ActionCode, CallYear } from "@/lib/erasmus/rules";

export interface ProjectImportSectionReport {
  stepKey: FormSectionKey;
  titleTr: string;
  filled: boolean;
  charCount: number;
  excerptTr: string;
  sourceHintTr: string;
}

export interface ProjectImportSuccessResponse {
  ok: true;
  mode: "gemini" | "heuristic_fallback";
  fileName: string;
  extractedCharCount: number;
  detectedActionCode: ActionCode;
  detectedCallYear: CallYear;
  detectedTitle: string;
  detectedAcronym: string;
  confidencePct: number;
  draftPatch: Partial<ProjectPreparationDraft>;
  sectionReports: ProjectImportSectionReport[];
  warnings: string[];
}

export interface ProjectImportErrorResponse {
  ok: false;
  messageTr: string;
}

export type ProjectImportApiResponse =
  | ProjectImportSuccessResponse
  | ProjectImportErrorResponse;

export interface ProjectImportMeta {
  fileName: string;
  mode: "gemini" | "heuristic_fallback";
  detectedActionCode: ActionCode;
  detectedCallYear: CallYear;
  detectedTitle: string;
  detectedAcronym: string;
  confidencePct: number;
  filledCount: number;
  totalCount: number;
  backupCurrentFirst: boolean;
}

interface ProjectImportModalProps {
  open: boolean;
  defaultActionCode: ActionCode;
  defaultCallYear: CallYear;
  onClose: () => void;
  onImportProject: (
    draftPatch: Partial<ProjectPreparationDraft>,
    meta: ProjectImportMeta
  ) => void;
}

type InputMode = "file" | "text";

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".doc", ".txt", ".md"];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const ACTION_CODE_OPTIONS: { code: ActionCode; labelTr: string }[] = [
  { code: "KA122-SCH", labelTr: "KA122-SCH · Okul Eğitimi Kısa Dönem Hareketlilik" },
  { code: "KA122-ADU", labelTr: "KA122-ADU · Yetişkin Eğitimi Kısa Dönem Hareketlilik" },
  { code: "KA121-VET", labelTr: "KA121-VET · Akredite Mesleki Eğitim Hareketliliği" },
  { code: "KA210-SCH", labelTr: "KA210-SCH · Okul Eğitimi Küçük Ölçekli Ortaklık" },
  { code: "KA210-ADU", labelTr: "KA210-ADU · Yetişkin Eğitimi Küçük Ölçekli Ortaklık" },
  { code: "KA210-YOU", labelTr: "KA210-YOU · Gençlik Küçük Ölçekli Ortaklık" },
  { code: "KA220-SCH", labelTr: "KA220-SCH · Okul Eğitimi İşbirliği Ortaklığı" },
];

const CALL_YEAR_OPTIONS: CallYear[] = [2026, 2027];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hasAllowedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function ProjectImportModal({
  open,
  defaultActionCode,
  defaultCallYear,
  onClose,
  onImportProject,
}: ProjectImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [inputMode, setInputMode] = useState<InputMode>("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [preferredActionCode, setPreferredActionCode] =
    useState<ActionCode>(defaultActionCode);
  const [preferredCallYear, setPreferredCallYear] =
    useState<CallYear>(defaultCallYear);
  const [isDragging, setIsDragging] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ProjectImportSuccessResponse | null>(
    null
  );

  const [editableTitle, setEditableTitle] = useState("");
  const [editableAcronym, setEditableAcronym] = useState("");
  const [backupCurrentFirst, setBackupCurrentFirst] = useState(true);

  // Modal açıldığında varsayılanları eşitle ve eski hata durumunu temizle
  useEffect(() => {
    if (!open) return;
    setPreferredActionCode(defaultActionCode);
    setPreferredCallYear(defaultCallYear);
    setErrorMsg(null);
    setIsDragging(false);
  }, [open, defaultActionCode, defaultCallYear]);

  // Escape tuşu ile modalı kapat
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !analyzing) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, analyzing, onClose]);

  // Önizleme adımına geçince başlık alanına odaklan
  useEffect(() => {
    if (result && titleInputRef.current) {
      titleInputRef.current.focus();
    }
  }, [result]);

  const filledCount = useMemo(
    () => (result ? result.sectionReports.filter((s) => s.filled).length : 0),
    [result]
  );

  const totalStages = result?.sectionReports.length || 10;
  const coveragePct =
    totalStages > 0 ? Math.round((filledCount / totalStages) * 100) : 0;

  if (!open) return null;

  const validateAndPickFile = (file: File | null) => {
    setErrorMsg(null);
    if (!file) return;
    if (!hasAllowedExtension(file.name)) {
      setErrorMsg(
        `Desteklenmeyen dosya türü: "${file.name}". Lütfen .pdf, .docx, .doc, .txt veya .md uzantılı bir dosya seçin.`
      );
      return;
    }
    if (file.size === 0) {
      setErrorMsg("Seçilen dosya boş görünüyor. Lütfen içeriği olan bir dosya yükleyin.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg(
        `Dosya boyutu çok büyük (${formatFileSize(file.size)}). En fazla 15 MB boyutunda dosya yükleyebilirsiniz.`
      );
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] || null;
    if (dropped) {
      setInputMode("file");
      validateAndPickFile(dropped);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] || null;
    validateAndPickFile(picked);
    e.target.value = "";
  };

  const canAnalyze =
    inputMode === "file"
      ? Boolean(selectedFile)
      : rawText.trim().length >= 30;

  const handleAnalyze = async () => {
    setErrorMsg(null);

    if (inputMode === "file" && !selectedFile) {
      setErrorMsg("Lütfen analiz edilecek bir PDF, Word veya metin dosyası seçin.");
      return;
    }
    if (inputMode === "text" && rawText.trim().length < 30) {
      setErrorMsg(
        "Lütfen ayrıştırma için en az 30 karakterlik bir proje metni yapıştırın."
      );
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      if (inputMode === "file" && selectedFile) {
        formData.append("file", selectedFile);
      } else {
        formData.append("rawText", rawText.trim());
      }
      formData.append("preferredActionCode", preferredActionCode);
      formData.append("preferredCallYear", String(preferredCallYear));

      const response = await fetch("/api/ai/import-project", {
        method: "POST",
        body: formData,
      });

      let payload: ProjectImportApiResponse | null = null;
      try {
        payload = (await response.json()) as ProjectImportApiResponse;
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !payload.ok) {
        const message =
          payload && "messageTr" in payload && payload.messageTr
            ? payload.messageTr
            : "Doküman analiz edilemedi. Lütfen dosya içeriğini kontrol edip tekrar deneyin.";
        setErrorMsg(message);
        return;
      }

      setResult(payload);
      setEditableTitle(
        payload.detectedTitle || payload.draftPatch?.title || ""
      );
      setEditableAcronym(
        payload.detectedAcronym || payload.draftPatch?.acronym || ""
      );
    } catch {
      setErrorMsg(
        "İçe aktarma servisine bağlanılamadı. Ağ bağlantınızı kontrol edip tekrar deneyin."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmImport = () => {
    if (!result) return;
    const finalTitle =
      editableTitle.trim() ||
      result.detectedTitle ||
      result.draftPatch?.title ||
      "İçe Aktarılan Proje Taslağı";
    const finalAcronym =
      editableAcronym.trim() ||
      result.detectedAcronym ||
      result.draftPatch?.acronym ||
      "";

    const mergedDraftPatch: Partial<ProjectPreparationDraft> = {
      ...result.draftPatch,
      title: finalTitle,
      acronym: finalAcronym,
      actionCode: result.detectedActionCode || preferredActionCode,
      callYear: result.detectedCallYear || preferredCallYear,
    };

    const meta: ProjectImportMeta = {
      fileName: result.fileName || selectedFile?.name || "Yapıştırılan Metin",
      mode: result.mode,
      detectedActionCode: result.detectedActionCode || preferredActionCode,
      detectedCallYear: result.detectedCallYear || preferredCallYear,
      detectedTitle: finalTitle,
      detectedAcronym: finalAcronym,
      confidencePct: result.confidencePct,
      filledCount,
      totalCount: totalStages,
      backupCurrentFirst,
    };

    onImportProject(mergedDraftPatch, meta);
    setResult(null);
    setSelectedFile(null);
    setRawText("");
    setErrorMsg(null);
  };

  const handleClose = () => {
    if (analyzing) return;
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-import-modal-title"
      aria-describedby="project-import-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="em-glass-panel w-full max-w-[820px] rounded-md overflow-hidden flex flex-col max-h-[92vh] bg-white/95">
        {/* Prizmatik üst çizgi */}
        <div className="h-1 w-full em-prism-bar shrink-0" aria-hidden="true" />

        {/* Başlık */}
        <header className="px-5 py-4 border-b border-light-outline-variant/70 bg-white/75 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-light-primary/10 border border-light-primary/30 text-light-primary flex items-center justify-center shrink-0">
              <FileUp className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="project-import-modal-title"
                className="font-headline text-title-md sm:text-title-lg text-light-on-surface"
              >
                {result
                  ? "Ayrıştırma Önizlemesi · 10 Aşama Dağılımı"
                  : "Proje Ekle · PDF, Word veya Metin İçe Aktar"}
              </h2>
              <p
                id="project-import-modal-desc"
                className="text-body-sm text-light-on-surface-variant"
              >
                {result
                  ? "Tespit edilen bilgileri kontrol edin, gerekirse başlığı düzenleyin ve doğrudan 10 adımlı editöre aktarın."
                  : "Mevcut Erasmus+ proje taslağınızı yükleyin; içerik 10 resmî başvuru aşamasına otomatik olarak dağıtılıp önizlensin."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={analyzing}
            aria-label="İçe aktarma penceresini kapat"
            className="p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-error hover:bg-light-surface-container-low disabled:opacity-50 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        {/* Gövde */}
        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-sm bg-red-50/95 border border-light-error/60 text-red-950 text-body-sm flex items-start gap-2.5"
            >
              <AlertTriangle
                className="w-4 h-4 text-light-error shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {!result ? (
            <>
              {/* Giriş Modu Sekmeleri */}
              <div
                role="tablist"
                aria-label="İçe aktarma yöntemi"
                className="grid grid-cols-2 gap-2 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant/80"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === "file"}
                  onClick={() => {
                    setInputMode("file");
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-sm font-label text-label-sm transition-colors ${
                    inputMode === "file"
                      ? "bg-white text-light-primary border border-light-primary/35 shadow-sm"
                      : "text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  <UploadCloud className="w-4 h-4" aria-hidden="true" />
                  <span>Dosya Yükle (PDF / Word / Metin)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === "text"}
                  onClick={() => {
                    setInputMode("text");
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-sm font-label text-label-sm transition-colors ${
                    inputMode === "text"
                      ? "bg-white text-light-primary border border-light-primary/35 shadow-sm"
                      : "text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Metin Yapıştır</span>
                </button>
              </div>

              {/* Dosya Yükleme Alanı */}
              {inputMode === "file" ? (
                <div className="flex flex-col gap-2.5">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="PDF, Word veya metin dosyasını sürükleyip bırakın ya da seçmek için tıklayın"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                    }}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`rounded-md border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2.5 ${
                      isDragging
                        ? "border-light-primary bg-light-primary/10 scale-[1.005]"
                        : selectedFile
                        ? "border-emerald-600/50 bg-emerald-50/45 hover:bg-emerald-50/70"
                        : "border-light-primary-container bg-light-surface-container-low/65 hover:border-light-primary hover:bg-light-primary/5"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.doc,.txt,.md"
                      onChange={handleFileChange}
                      className="sr-only"
                      aria-hidden="true"
                      tabIndex={-1}
                    />
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                        selectedFile
                          ? "bg-emerald-100 border-emerald-300 text-emerald-800"
                          : "bg-white border-light-primary/30 text-light-primary"
                      }`}
                    >
                      {selectedFile ? (
                        <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                      ) : (
                        <UploadCloud className="w-6 h-6" aria-hidden="true" />
                      )}
                    </div>

                    {selectedFile ? (
                      <div className="flex flex-col items-center gap-1">
                        <p className="font-label text-label-md text-light-on-surface break-all">
                          {selectedFile.name}
                        </p>
                        <p className="font-mono text-[11px] text-emerald-900">
                          {formatFileSize(selectedFile.size)} · Değiştirmek için tıklayın veya yeni dosya sürükleyin
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        <p className="font-headline text-title-md text-light-on-surface">
                          Dosyayı buraya sürükleyin veya bilgisayarınızdan seçin
                        </p>
                        <p className="text-body-sm text-light-on-surface-variant">
                          Desteklenen formatlar:{" "}
                          <span className="font-mono text-light-primary font-semibold">
                            .pdf, .docx, .doc, .txt, .md
                          </span>{" "}
                          (En fazla 15 MB)
                        </p>
                      </div>
                    )}
                  </div>

                  {selectedFile && (
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        className="inline-flex items-center gap-1.5 text-[12px] font-label text-light-secondary hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Seçili dosyayı kaldır</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="project-import-raw-text"
                      className="font-label text-label-sm text-light-on-surface"
                    >
                      Proje Taslağı Metni
                    </label>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      {rawText.trim().length.toLocaleString("tr-TR")} karakter
                    </span>
                  </div>
                  <textarea
                    id="project-import-raw-text"
                    rows={8}
                    value={rawText}
                    onChange={(e) => {
                      setRawText(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Projenizin başlığını, ihtiyaç analizini, hedeflerini, faaliyetlerini, bütçesini, yaygınlaştırma ve sürdürülebilirlik bölümlerini buraya yapıştırın..."
                    className="w-full p-3 rounded-sm border border-light-outline-variant bg-white text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 resize-y"
                  />
                  <p className="text-[11px] text-light-on-surface-variant">
                    İpucu: Başlıklar (ör. &ldquo;Hedefler&rdquo;, &ldquo;Faaliyetler&rdquo;, &ldquo;Bütçe&rdquo;, &ldquo;Objectives&rdquo;, &ldquo;WP1&rdquo;) ne kadar netse aşama eşleştirmesi o kadar isabetli olur.
                  </p>
                </div>
              )}

              {/* Opsiyonel Eylem Türü ve Çağrı Yılı Seçicileri */}
              <div className="grid grid-cols-1 sm:grid-cols-[1.6fr_0.9fr] gap-3 p-3.5 rounded-md bg-light-surface-container-low/80 border border-light-outline-variant/80">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="project-import-action"
                    className="font-label text-label-sm text-light-on-surface"
                  >
                    Tercih Edilen Eylem Türü{" "}
                    <span className="font-normal text-light-on-surface-variant">
                      (opsiyonel ipucu)
                    </span>
                  </label>
                  <select
                    id="project-import-action"
                    value={preferredActionCode}
                    onChange={(e) =>
                      setPreferredActionCode(e.target.value as ActionCode)
                    }
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  >
                    {ACTION_CODE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.labelTr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="project-import-year"
                    className="font-label text-label-sm text-light-on-surface"
                  >
                    Çağrı Yılı{" "}
                    <span className="font-normal text-light-on-surface-variant">
                      (opsiyonel)
                    </span>
                  </label>
                  <select
                    id="project-import-year"
                    value={preferredCallYear}
                    onChange={(e) =>
                      setPreferredCallYear(Number(e.target.value) as CallYear)
                    }
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  >
                    {CALL_YEAR_OPTIONS.map((year) => (
                      <option key={year} value={year}>
                        {year} Çağrısı
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Analiz Yükleniyor Bilgilendirmesi */}
              {analyzing && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-3.5 rounded-md bg-light-primary/8 border border-light-primary/35 text-light-primary flex items-center gap-3"
                >
                  <Loader2
                    className="w-5 h-5 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col">
                    <span className="font-label text-label-md">
                      Doküman okunuyor ve 10 aşamaya dağıtılıyor...
                    </span>
                    <span className="text-[12px] text-light-on-surface-variant">
                      Bölüm başlıkları, hedefler, faaliyetler, bütçe ve kurum bilgileri güvenli biçimde ayrıştırılıyor.
                    </span>
                  </div>
                </div>
              )}

              {/* Küçük Bilgi Notu */}
              <div className="flex items-start gap-2 text-[12px] text-light-on-surface-variant px-1">
                <Info
                  className="w-4 h-4 text-light-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Dosyanız yalnızca bu işlem sırasında ayrıştırılır; sahte OID veya e-posta üretilmez. Aktarım öncesinde tüm 10 aşamayı inceleyip düzenleyebilirsiniz.
                </span>
              </div>
            </>
          ) : (
            /* ÖNİZLEME ADIMI */
            <>
              {/* Tespit Özeti & Düzenlenebilir Başlık */}
              <div className="p-4 rounded-md bg-light-surface-container-low/85 border border-light-primary-container flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-[11px] border ${
                        result.mode === "gemini"
                          ? "bg-light-primary/10 border-light-primary/35 text-light-primary"
                          : "bg-light-secondary/10 border-light-secondary/35 text-light-secondary"
                      }`}
                    >
                      {result.mode === "gemini" ? (
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {result.mode === "gemini"
                          ? "YZ Destekli Analiz"
                          : "Akıllı Başlık Ayrıştırıcı"}
                      </span>
                    </span>

                    <span className="px-2 py-0.5 rounded-sm bg-white border border-light-outline-variant font-mono text-[11px] font-bold text-light-on-surface">
                      {result.detectedActionCode} · {result.detectedCallYear}
                    </span>

                    <span className="px-2 py-0.5 rounded-sm bg-white border border-light-outline-variant font-mono text-[11px] text-light-on-surface-variant">
                      Güven: %{Math.round(result.confidencePct)}
                    </span>
                  </div>

                  <span className="font-mono text-[11px] text-light-on-surface-variant truncate max-w-[260px]">
                    {result.fileName} ·{" "}
                    {result.extractedCharCount.toLocaleString("tr-TR")} karakter
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="import-preview-title"
                      className="font-label text-label-sm text-light-on-surface"
                    >
                      Tespit Edilen Proje Başlığı{" "}
                      <span className="font-normal text-light-on-surface-variant">
                        (aktarmadan önce düzenleyebilirsiniz)
                      </span>
                    </label>
                    <input
                      ref={titleInputRef}
                      id="import-preview-title"
                      type="text"
                      maxLength={250}
                      value={editableTitle}
                      onChange={(e) => setEditableTitle(e.target.value)}
                      placeholder="Proje başlığını girin..."
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm font-medium text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="import-preview-acronym"
                      className="font-label text-label-sm text-light-on-surface"
                    >
                      Kısaltma (Acronym)
                    </label>
                    <input
                      id="import-preview-acronym"
                      type="text"
                      maxLength={32}
                      value={editableAcronym}
                      onChange={(e) => setEditableAcronym(e.target.value)}
                      placeholder="Örn: GREENLAB"
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-white font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>
                </div>

                {/* Kapsam Çubuğu */}
                <div className="flex flex-col gap-1 pt-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-label text-light-on-surface">
                      Aşama Kapsamı:{" "}
                      <strong className="text-light-primary">
                        {filledCount}/{totalStages} aşama dolduruldu
                      </strong>
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary font-bold">
                      %{coveragePct}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white border border-light-outline-variant/60 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-light-primary to-light-secondary transition-all duration-300"
                      style={{ width: `${coveragePct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Uyarılar Kutusu */}
              {result.warnings.length > 0 && (
                <div className="p-3 rounded-sm bg-amber-50/90 border border-amber-500/45 text-amber-950 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 font-label text-label-sm">
                    <AlertTriangle
                      className="w-4 h-4 text-amber-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Kontrol Edilmesi Önerilen Notlar ({result.warnings.length})</span>
                  </div>
                  <ul className="list-disc pl-5 text-[12px] flex flex-col gap-0.5">
                    {result.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 10 Aşama Dağılım Kartları */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {result.sectionReports.map((sec, idx) => (
                  <article
                    key={sec.stepKey}
                    className={`p-3 rounded-sm border flex flex-col gap-1.5 transition-colors ${
                      sec.filled
                        ? "bg-white border-emerald-600/35 shadow-[0_1px_4px_rgba(16,185,129,0.08)]"
                        : "bg-light-surface-container-low/55 border-light-outline-variant/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {sec.filled ? (
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-700 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <CircleDashed
                            className="w-4 h-4 text-light-on-surface-variant/70 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <h3 className="font-label text-label-sm text-light-on-surface truncate">
                          {idx + 1}. {sec.titleTr}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[10px] px-1.5 py-0.5 rounded-sm border ${
                          sec.filled
                            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                            : "bg-light-surface-container text-light-on-surface-variant border-light-outline-variant"
                        }`}
                      >
                        {sec.charCount.toLocaleString("tr-TR")} krk
                      </span>
                    </div>

                    {sec.sourceHintTr && (
                      <span className="font-mono text-[10px] text-light-primary truncate">
                        Kaynak: {sec.sourceHintTr}
                      </span>
                    )}

                    <p
                      className={`text-[12px] leading-snug line-clamp-2 ${
                        sec.filled
                          ? "text-light-on-surface"
                          : "text-light-on-surface-variant italic"
                      }`}
                    >
                      {sec.excerptTr ||
                        "Dokümanda bu aşamaya karşılık gelen içerik bulunamadı; aktarım sonrası editörde elle tamamlayabilirsiniz."}
                    </p>
                  </article>
                ))}
              </div>

              {/* Mevcut Projeyi Yedekle Seçeneği */}
              <label className="flex items-start gap-2.5 p-3 rounded-sm bg-light-primary/5 border border-light-primary/25 cursor-pointer hover:bg-light-primary/10 transition-colors">
                <input
                  type="checkbox"
                  checked={backupCurrentFirst}
                  onChange={(e) => setBackupCurrentFirst(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-light-primary rounded-sm shrink-0"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Aktarırken mevcut aktif projeyi önce Projelerim&apos;e yedekle
                  </span>
                  <span className="text-[11px] text-light-on-surface-variant">
                    Önerilir: Şu an açık olan projeniz sürüm geçmişine kaydedilir; istediğiniz zaman tek tıkla geri yükleyebilirsiniz.
                  </span>
                </span>
              </label>
            </>
          )}
        </div>

        {/* Alt Aksiyon Çubuğu */}
        <footer className="px-5 py-3.5 border-t border-light-outline-variant/70 bg-white/80 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {!result ? (
            <>
              <button
                type="button"
                onClick={handleClose}
                disabled={analyzing}
                className="em-btn-subtle px-4 py-2 rounded-sm font-label text-label-sm disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing || !canAnalyze}
                className="em-btn-ai-cta inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm font-label text-label-md disabled:opacity-55 disabled:cursor-not-allowed"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Doküman okunuyor ve 10 aşamaya dağıtılıyor...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>İçeriği Analiz Et ve Aşamalara Böl</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setErrorMsg(null);
                }}
                className="em-btn-subtle inline-flex items-center gap-1.5 px-4 py-2 rounded-sm font-label text-label-sm"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Dosya / Metin Seçimine Dön</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="em-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm font-label text-label-md"
              >
                <span>Düzenleme Sayfasına Aktar ve Aç</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
