"use client";

import React from "react";
import { GraduationCap, Plus, Save, UserPlus } from "lucide-react";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";

interface ActiveVariantBannerProps {
  draft: ProjectPreparationDraft;
  overallPct?: number;
  lastSavedAt?: string | null;
  hasUnsavedDirty?: boolean;
  onChangeActionRulesOnly?: (actionCode: string, callYear: number) => void;
  onResetToActionTemplate?: (actionCode: string, callYear: number) => void;
  onClearDraftToBlank?: (actionCode: string, callYear: number) => void;
  onSaveSnapshot: () => void;
  onOpenNewProject?: () => void;
  onOpenImport?: () => void;
  onSaveDraft?: () => void;
  onOpenShare?: () => void;
  onOpenMentor?: () => void;
  assignedMentorCount?: number;
}

export function ActiveVariantBanner({
  draft,
  onSaveSnapshot,
  onOpenNewProject,
  onSaveDraft,
  onOpenShare,
  onOpenMentor,
  assignedMentorCount = 0,
}: ActiveVariantBannerProps) {
  const handleSaveDraftClick = () => {
    if (onSaveDraft) {
      onSaveDraft();
    } else {
      onSaveSnapshot();
    }
  };

  return (
    <section
      aria-label="Aktif Proje İşlemleri"
      className="em-glass-panel bg-light-surface-container-lowest/95 border border-light-primary-container rounded-md px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
    >
      {/* Sol: Aktif proje adı ve kısa kategori rozeti (düzenleme dışı, sade) */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span className="shrink-0 font-mono text-[11px] font-bold px-2.5 py-1 rounded-sm bg-light-primary/10 text-light-primary border border-light-primary/25">
          {draft.actionCode}
        </span>
        <h1 className="font-headline text-title-md text-light-on-surface truncate">
          {draft.title?.trim() || "İsimsiz Proje Taslağı"}
        </h1>
      </div>

      {/* Sağ: Net, üst üste binmeyen 4 aksiyon */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onOpenNewProject && (
          <button
            type="button"
            onClick={onOpenNewProject}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yeni Proje</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleSaveDraftClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Projeyi Taslak Olarak Kaydet</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenShare?.()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-primary text-light-primary bg-white hover:bg-light-primary/5 font-label text-label-sm transition-colors whitespace-nowrap"
        >
          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Projeye Dahil Et</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenMentor?.()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-amber-500/70 bg-amber-50/90 text-amber-900 hover:bg-amber-100 hover:border-amber-600 font-label text-label-sm transition-colors whitespace-nowrap"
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
    </section>
  );
}
