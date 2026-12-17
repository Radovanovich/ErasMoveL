"use client";

import React, { useEffect, useRef } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  X,
} from "lucide-react";
import { ActionCode, CallYear, getActionRuleSpec } from "@/lib/erasmus/rules";
import {
  ExampleTargetKey,
  getStepExampleContent,
} from "@/lib/erasmus/form-workflow";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { getUiStrings } from "@/lib/i18n/translations";

interface StepExampleDrawerProps {
  open: boolean;
  stepKey: ExampleTargetKey | null;
  actionCode: ActionCode;
  callYear: CallYear;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}

export function StepExampleDrawer({
  open,
  stepKey,
  actionCode,
  callYear,
  triggerRef,
  onClose,
}: StepExampleDrawerProps) {
  const { locale } = useErasMoveL();
  const t = getUiStrings(locale);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const timer = window.setTimeout(() => {
        closeBtnRef.current?.focus({ preventScroll: true });
      }, 10);
      return () => window.clearTimeout(timer);
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = triggerRef.current;
      if (target) {
        window.setTimeout(() => {
          target.focus({ preventScroll: true });
        }, 10);
      }
    }
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open || !stepKey) return null;

  const content = getStepExampleContent(stepKey, actionCode, callYear);
  const spec = getActionRuleSpec(actionCode, callYear);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="presentation"
    >
      {/* Arka Plan Karartması (Form verisi ve scroll korunur) */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
      />

      {/* Yan Rehber ve Örnek Paneli */}
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="example-drawer-title"
        className="relative z-10 w-full max-w-md h-full bg-light-surface-container-lowest border-l-2 border-light-primary-container shadow-2xl flex flex-col overflow-hidden"
      >
        <header className="px-4 py-3.5 bg-light-surface-container-low border-b border-light-primary-container/70 flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary font-mono text-[11px] font-bold">
                <Info className="w-3 h-3" aria-hidden="true" />
                {actionCode}
              </span>
              <span className="px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface font-mono text-[11px]">
                {spec.sectorTr} · {callYear}
              </span>
            </div>
            <h2
              id="example-drawer-title"
              className="font-headline text-title-md text-light-on-surface"
            >
              {content.titleTr}
            </h2>
            <span className="font-mono text-[11px] text-light-on-surface-variant">
              AB Portal Bölümü: {content.portalSectionEn}
            </span>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Örnek ve rehber panelini kapat"
            className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 text-body-sm">
          {/* 1. Aşama Nedir / Tanım */}
          <section className="p-3.5 rounded-sm bg-light-surface-container-low/70 border border-light-outline-variant flex flex-col gap-1.5">
            <h3 className="font-label text-label-md text-light-primary flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="w-5 h-5 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center font-mono text-[11px] font-bold"
              >
                i
              </span>
              <span>{t.drawerWhatIsStep}</span>
            </h3>
            <p className="text-light-on-surface leading-relaxed">
              {content.tanimTr}
            </p>
          </section>

          {/* 2. Örnek Senaryo */}
          <section className="p-3.5 rounded-sm bg-green-50/70 border border-green-700/30 flex flex-col gap-1.5">
            <h3 className="font-label text-label-md text-green-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.drawerExampleScenario} ({actionCode})</span>
            </h3>
            <p className="text-green-950 leading-relaxed whitespace-pre-line">
              {content.iyiOrnekTr}
            </p>
          </section>

          {/* 3. Dikkat */}
          <section className="p-3.5 rounded-sm bg-amber-50/80 border border-amber-600/40 flex flex-col gap-1.5">
            <h3 className="font-label text-label-md text-amber-950 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.drawerEvaluatorNote}</span>
            </h3>
            <p className="text-amber-950 leading-relaxed">
              {content.dikkatTr}
            </p>
          </section>

          {/* 4. Kaynak */}
          <section className="p-3.5 rounded-sm bg-light-surface-container-lowest border border-light-primary-container/70 flex flex-col gap-2">
            <h3 className="font-label text-label-md text-light-on-surface flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-light-tertiary shrink-0" aria-hidden="true" />
              <span>{t.drawerOfficialSource}</span>
            </h3>
            <div className="text-[12px] text-light-on-surface-variant flex flex-col gap-0.5">
              <strong className="text-light-on-surface">
                {content.kaynak.guideTitle}
              </strong>
              <span>{content.kaynak.sectionRefTr}</span>
            </div>
            <ul className="flex flex-col gap-1.5 pt-1">
              {content.kaynak.links.map((lnk) => (
                <li key={lnk.url}>
                  <a
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-label-sm text-light-tertiary hover:underline break-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lnk.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="px-4 py-3 bg-light-surface-container-low border-t border-light-outline-variant flex items-center justify-between gap-2 text-[11px] text-light-on-surface-variant">
          <span>{t.drawerFooterHint}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-tertiary"
          >
            {t.drawerBackToForm}
          </button>
        </footer>
      </aside>
    </div>
  );
}
