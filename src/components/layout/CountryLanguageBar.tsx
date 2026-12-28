"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  ERASMUS_PROGRAMME_COUNTRIES,
  EU_ERASMUS_LANGUAGES,
  getUiStrings,
  UiLocale,
} from "@/lib/i18n/translations";

interface CountryLanguageBarProps {
  variant?: "login" | "header";
}

function getPrimaryCountryForLocale(targetLocale: UiLocale): string {
  const exact = ERASMUS_PROGRAMME_COUNTRIES.find(
    (c) => c.countryIso2 === targetLocale && c.locale === targetLocale
  );
  if (exact) return exact.countryIso2;
  const first = ERASMUS_PROGRAMME_COUNTRIES.find(
    (c) => c.locale === targetLocale
  );
  return first?.countryIso2 || "TR";
}

export function CountryLanguageBar({
  variant = "header",
}: CountryLanguageBarProps) {
  const { locale, selectCountryLanguage } = useErasMoveL();
  const t = getUiStrings(locale);

  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setFilterText("");
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setFilterText("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const alphabeticalLanguages = useMemo(() => {
    const collator =
      typeof Intl !== "undefined" && typeof Intl.Collator === "function"
        ? new Intl.Collator("en", { sensitivity: "base" })
        : null;
    return [...EU_ERASMUS_LANGUAGES].sort((a, b) =>
      collator
        ? collator.compare(a.nativeName, b.nativeName)
        : a.nativeName.localeCompare(b.nativeName)
    );
  }, []);

  const visibleLanguages = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return alphabeticalLanguages;
    return alphabeticalLanguages.filter(
      (lang) =>
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q)
    );
  }, [alphabeticalLanguages, filterText]);

  return (
    <div className="relative" ref={containerRef} translate="no">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.languagesTitle}
        onClick={() =>
          setOpen((v) => {
            if (v) setFilterText("");
            return !v;
          })
        }
        className={
          variant === "login"
            ? "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest/95 backdrop-blur-md border-2 border-light-primary-container text-light-on-surface font-mono text-mono-sm shadow-md hover:border-light-primary transition-colors"
            : "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary text-light-on-surface font-mono text-mono-sm transition-colors duration-state-change"
        }
      >
        <Globe className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
        <span className="font-bold text-light-primary">{locale}</span>
        <ChevronDown
          className="w-3.5 h-3.5 text-light-on-surface-variant shrink-0"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.languagesTitle}
          className="absolute right-0 mt-1.5 w-60 sm:w-64 bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-2 z-50 shadow-xl flex flex-col gap-1.5"
        >
          <div className="px-1.5 py-1 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
              {t.languagesTitle}
            </span>
            <span className="font-mono text-mono-sm text-light-primary font-bold">
              {EU_ERASMUS_LANGUAGES.length}
            </span>
          </div>

          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="A–Z..."
            aria-label={t.languagesTitle}
            className="w-full px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm text-light-on-surface focus:border-light-primary outline-none"
          />

          {/* Erasmus+ Dilleri — Alfabetik (A→Z) Alt Alta Sadece Dil Adları */}
          <div className="flex flex-col gap-0.5 max-h-80 overflow-y-auto pr-0.5 text-body-sm">
            {visibleLanguages.map((lang) => {
              const isSelected = lang.code === locale;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    selectCountryLanguage(
                      getPrimaryCountryForLocale(lang.code),
                      lang.code
                    );
                    setOpen(false);
                    setFilterText("");
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-sm transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? "bg-light-primary text-light-on-primary font-medium"
                      : "text-light-on-surface hover:bg-light-surface-container"
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate font-medium">
                      {lang.nativeName}
                    </span>
                  </span>
                  <span
                    className={`font-mono text-[11px] shrink-0 ${
                      isSelected
                        ? "text-light-on-primary/90"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    {lang.code}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
