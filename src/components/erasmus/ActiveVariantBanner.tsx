"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  ActionCode,
  CallYear,
  CALL_SOURCES,
  getActionRuleSpec,
} from "@/lib/erasmus/rules";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";

const ACTION_OPTIONS: { code: ActionCode; labelTr: string }[] = [
  { code: "KA122-ADU", labelTr: "KA122-ADU · Yetişkin Eğitimi Hareketliliği (KA1)" },
  { code: "KA122-SCH", labelTr: "KA122-SCH · Okul Hareketliliği (KA1)" },
  { code: "KA121-VET", labelTr: "KA121-VET · Akredite Mesleki (KA1)" },
  { code: "KA210-ADU", labelTr: "KA210-ADU · Küçük Ölçekli Yetişkin Eğitimi (KA2)" },
  { code: "KA210-SCH", labelTr: "KA210-SCH · Küçük Ölçekli Okul (KA2)" },
  { code: "KA210-YOU", labelTr: "KA210-YOU · Küçük Ölçekli Gençlik (KA2)" },
  { code: "KA220-SCH", labelTr: "KA220-SCH · İş Birliği Ortaklıkları (KA2)" },
];

interface ActiveVariantBannerProps {
  draft: ProjectPreparationDraft;
  overallPct: number;
  lastSavedAt: string | null;
  hasUnsavedDirty: boolean;
  onChangeActionRulesOnly: (actionCode: ActionCode, callYear: CallYear) => void;
  onResetToActionTemplate: (actionCode: ActionCode, callYear: CallYear) => void;
  onClearDraftToBlank?: (actionCode: ActionCode, callYear: CallYear) => void;
  onSaveSnapshot: () => void;
}

export function ActiveVariantBanner({
  draft,
  overallPct,
  lastSavedAt,
  hasUnsavedDirty,
  onChangeActionRulesOnly,
  onResetToActionTemplate,
  onClearDraftToBlank,
  onSaveSnapshot,
}: ActiveVariantBannerProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [wasResetBlank, setWasResetBlank] = useState(false);
  const [pendingVariant, setPendingVariant] = useState<{
    actionCode: ActionCode;
    callYear: CallYear;
  } | null>(null);

  const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const callSource = CALL_SOURCES[draft.callYear];
  const isUnverified =
    callSource.verificationState === "needs_official_verification";

  const handleVariantRequest = (
    nextAction: ActionCode,
    nextYear: CallYear
  ) => {
    if (nextAction === draft.actionCode && nextYear === draft.callYear) return;
    setPendingVariant({ actionCode: nextAction, callYear: nextYear });
  };

  return (
    <section
      aria-label="Aktif Eylem Kuralı ve Çağrı Durumu"
      className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-4 sm:p-5 flex flex-col gap-3.5"
    >
      {/* Üst Satır: Form Varyantı Seçici + Kayıt Durumu */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary">
              {spec.code} · {spec.keyAction}
            </span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
              {spec.sectorTr}
            </span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface border border-light-outline-variant">
              {spec.budgetModel === "unit_cost"
                ? "Bütçe Modeli: KA1 Birim Maliyet (Unit Cost)"
                : `Bütçe Modeli: KA2 Götürü Hibe (${spec.lumpSumTiersEur
                    ?.map((t) => t.toLocaleString("tr-TR") + "€")
                    .join(" / ")})`}
            </span>
          </div>

          <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface break-words">
            {draft.title || "İsimsiz Erasmus+ Taslağı"}
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            {spec.titleTr} — Süre: <strong>{spec.durationMonths.min}–{spec.durationMonths.max} ay</strong> · Ortaklık:{" "}
            {spec.partnershipRule.isSingleApplicantWithHostingPartners
              ? "Tek başvuru sahibi + ev sahibi kurum(lar)"
              : `En az ${spec.partnershipRule.minProgrammeCountries} Program Ülkesinden ${spec.partnershipRule.minOrganizations} kurum`}
          </p>
        </div>

        {/* Sağ Kontrol Bloğu */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Tamamlanma
            </span>
            <span className="font-mono text-mono-sm font-bold text-light-primary">
              %{overallPct}
            </span>
          </div>

          <button
            type="button"
            onClick={onSaveSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Sürüm Kaydet</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWasResetBlank(false);
              setConfirmResetOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-error hover:text-light-error font-label text-label-sm transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Şablonu Sıfırla</span>
          </button>
        </div>
      </div>

      {/* Eylem Türü ve Çağrı Yılı Seçici Satırı */}
      <div className="pt-3 border-t border-light-outline-variant grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-2.5 items-end">
        <label className="flex flex-col gap-1 min-w-0">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Aktif Form Varyantı (Eylem &amp; Sektör)
          </span>
          <select
            value={draft.actionCode}
            onChange={(e) =>
              handleVariantRequest(
                e.target.value as ActionCode,
                draft.callYear
              )
            }
            className="w-full px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary outline-none"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.labelTr}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Çağrı Yılı
          </span>
          <select
            value={draft.callYear}
            onChange={(e) =>
              handleVariantRequest(
                draft.actionCode,
                Number(e.target.value) as CallYear
              )
            }
            className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface focus:border-light-primary outline-none"
          >
            <option value={2026}>2026 (Doğrulandı)</option>
            <option value={2027}>2027 (Doğrulama Bekliyor)</option>
          </select>
        </label>

        <div className="flex flex-col items-start md:items-end justify-center text-[11px] font-mono text-light-on-surface-variant pb-1">
          <span>
            {hasUnsavedDirty
              ? "Taslak güncelleniyor..."
              : lastSavedAt
              ? `Tarayıcıda kayıtlı · ${lastSavedAt}`
              : "Yerel depolama etkin"}
          </span>
          <span className="text-light-primary">
            Manuel ↔ YZ Tek Veri Modeli
          </span>
        </div>
      </div>

      {/* Resmî Rehber Doğrulama & Kaynak Çubuğu */}
      <div
        className={`p-3 rounded-sm border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-body-sm ${
          isUnverified
            ? "bg-amber-50/80 border-amber-600/40 text-amber-950"
            : "bg-light-surface-container-low border-light-outline-variant text-light-on-surface"
        }`}
      >
        <div className="flex items-start gap-2">
          {isUnverified ? (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm">
              {callSource.versionLabel}
            </span>
            {callSource.missingOrPendingNote && (
              <span className="text-[12px] text-light-on-surface-variant">
                {callSource.missingOrPendingNote}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 text-[12px] font-label">
          <a
            href={callSource.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-light-tertiary hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Programme Guide</span>
          </a>
          <a
            href={callSource.nationalAgencyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-light-tertiary hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ua.gov.tr</span>
          </a>
          <a
            href="https://webgate.ec.europa.eu/erasmus-esc"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-light-tertiary hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>AB Portalı</span>
          </a>
        </div>
      </div>

      {/* Eylem Varyantı Değiştirilirken Yazılı İçeriği Korumalı Onay Şeridi */}
      {pendingVariant && (
        <div
          role="alertdialog"
          aria-label="Form varyantı değişikliği onayı"
          className="p-3.5 rounded-sm bg-light-secondary-container/40 border-2 border-light-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-body-sm"
        >
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-light-on-surface">
                {pendingVariant.actionCode} ({pendingVariant.callYear}) form varyantına geçiliyor
              </strong>
              <p className="text-[12px] text-light-on-surface-variant">
                Mevcut metinlerinizi koruyarak yalnızca kuralları/bütçe modelini mi güncelleyelim, yoksa temiz eylem şablonuna mı geçelim?
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onChangeActionRulesOnly(
                  pendingVariant.actionCode,
                  pendingVariant.callYear
                );
                setPendingVariant(null);
              }}
              className="px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Metinlerimi Koru, Kuralı Değiştir
            </button>
            <button
              type="button"
              onClick={() => {
                onResetToActionTemplate(
                  pendingVariant.actionCode,
                  pendingVariant.callYear
                );
                setPendingVariant(null);
              }}
              className="px-3 py-1.5 rounded-sm border border-light-secondary text-light-secondary bg-light-surface-container-lowest font-label text-label-sm"
            >
              Yeni Şablona Sıfırla
            </button>
            <button
              type="button"
              onClick={() => setPendingVariant(null)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-light-on-surface font-label text-label-sm"
            >
              Vazgeç
            </button>
          </div>
        </div>
      )}

      {/* Taslağı Sıfırlamadan Önce Güvenli Onay: Kaydet veya Kaydetmeden Sıfırla */}
      {confirmResetOpen && (
        <div
          role="alertdialog"
          aria-label="Şablonu sıfırlama onayı"
          className="p-3.5 rounded-sm bg-red-50 border border-light-error flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-body-sm"
        >
          <span className="text-red-950 font-medium">
            Mevcut taslak sıfırlansın mı? Sıfırlandıktan sonra tüm alanlar boş kalır. İsterseniz önce taslak olarak kaydedebilirsiniz.
          </span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onSaveSnapshot();
                if (onClearDraftToBlank) {
                  onClearDraftToBlank(draft.actionCode, draft.callYear);
                } else {
                  onResetToActionTemplate(draft.actionCode, draft.callYear);
                }
                setConfirmResetOpen(false);
                setWasResetBlank(true);
              }}
              className="px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Taslak Olarak Kaydet ve Sıfırla
            </button>
            <button
              type="button"
              onClick={() => {
                if (onClearDraftToBlank) {
                  onClearDraftToBlank(draft.actionCode, draft.callYear);
                } else {
                  onResetToActionTemplate(draft.actionCode, draft.callYear);
                }
                setConfirmResetOpen(false);
                setWasResetBlank(true);
              }}
              className="px-3 py-1.5 rounded-sm bg-light-error text-white font-label text-label-sm"
            >
              Kaydetmeden Sıfırla
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-white font-label text-label-sm"
            >
              İptal
            </button>
          </div>
        </div>
      )}

      {/* Sıfırlama Sonrası Boş Şablon & Yapay Zeka ile Yeni Proje Üret */}
      {wasResetBlank && (
        <div className="p-3.5 rounded-sm bg-light-primary-container/35 border border-light-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-body-sm">
          <span className="text-light-on-surface font-medium">
            Şablon temizlendi ve tüm alanlar boş bırakıldı. Sıfırdan doldurabilir veya yapay zeka ile yeni bir proje üretebilirsiniz.
          </span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/studyo"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yapay Zeka ile Yeni Proje Üret</span>
            </Link>
            <button
              type="button"
              onClick={() => setWasResetBlank(false)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-white font-label text-label-sm"
            >
              Kapat
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
