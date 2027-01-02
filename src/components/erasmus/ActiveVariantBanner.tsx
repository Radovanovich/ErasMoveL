"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileUp,
  GraduationCap,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ActionCode, CallYear } from "@/lib/erasmus/rules";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import { getUiStrings } from "@/lib/i18n/translations";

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
  overallPct?: number;
  lastSavedAt?: string | null;
  hasUnsavedDirty?: boolean;
  onChangeActionRulesOnly: (actionCode: ActionCode, callYear: CallYear) => void;
  onResetToActionTemplate: (actionCode: ActionCode, callYear: CallYear) => void;
  onClearDraftToBlank?: (actionCode: ActionCode, callYear: CallYear) => void;
  onSaveSnapshot: () => void;
  onOpenImport?: () => void;
  onSaveDraft?: () => void;
  onOpenShare?: () => void;
  onOpenMentor?: () => void;
  assignedMentorCount?: number;
}

export function ActiveVariantBanner({
  draft,
  onChangeActionRulesOnly,
  onResetToActionTemplate,
  onClearDraftToBlank,
  onSaveSnapshot,
  onOpenImport,
  onSaveDraft,
  onOpenShare,
  onOpenMentor,
  assignedMentorCount = 0,
}: ActiveVariantBannerProps) {
  const { locale } = useErasMoveL();
  const t = getUiStrings(locale);
  const importLabel =
    (t as unknown as Record<string, string>).importProjectBtn ||
    "Proje İçe Aktar";

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [wasResetBlank, setWasResetBlank] = useState(false);
  const [pendingVariant, setPendingVariant] = useState<{
    actionCode: ActionCode;
    callYear: CallYear;
  } | null>(null);

  const handleVariantRequest = (
    nextAction: ActionCode,
    nextYear: CallYear
  ) => {
    if (nextAction === draft.actionCode && nextYear === draft.callYear) return;
    setPendingVariant({ actionCode: nextAction, callYear: nextYear });
  };

  const handleSaveDraftClick = () => {
    if (onSaveDraft) {
      onSaveDraft();
    } else {
      onSaveSnapshot();
    }
  };

  return (
    <section
      aria-label="Proje Türü ve Araç Çubuğu"
      className="em-glass-panel bg-light-surface-container-lowest border border-light-primary-container rounded-md p-3 flex flex-col gap-2.5"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        {/* Sol Blok: Proje Türü + Çağrı Yılı + Şablonu Sıfırla */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Proje Türü"
            value={draft.actionCode}
            onChange={(e) =>
              handleVariantRequest(
                e.target.value as ActionCode,
                draft.callYear
              )
            }
            className="min-w-0 flex-1 sm:max-w-[380px] px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary outline-none"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.labelTr}
              </option>
            ))}
          </select>

          <select
            aria-label="Çağrı Yılı"
            value={draft.callYear}
            onChange={(e) =>
              handleVariantRequest(
                draft.actionCode,
                Number(e.target.value) as CallYear
              )
            }
            className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm text-light-on-surface focus:border-light-primary outline-none shrink-0"
          >
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setWasResetBlank(false);
              setConfirmResetOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-error hover:text-light-error font-label text-label-sm transition-colors shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Şablonu Sıfırla</span>
          </button>
        </div>

        {/* Sağ Blok: İçe Aktar + Taslak Kaydet + Projeye Dahil Et */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenImport?.()}
            title="PDF veya Word dokümanından projeyi içe aktar"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-primary/50 bg-light-primary/10 text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{importLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveDraftClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Projeyi Taslak Olarak Kaydet</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenShare?.()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-primary text-light-primary bg-white hover:bg-light-primary/5 font-label text-label-sm transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Projeye Dahil Et</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenMentor?.()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-amber-500/70 bg-amber-50/80 text-amber-900 hover:bg-amber-100 hover:border-amber-600 font-label text-label-sm transition-colors"
          >
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mentör Dahil Et</span>
            {assignedMentorCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white font-mono text-[10px] font-bold leading-none">
                {assignedMentorCount}
              </span>
            )}
          </button>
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
                handleSaveDraftClick();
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
