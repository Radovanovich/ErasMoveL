"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  getAlphabeticalErasmusCountries,
  getUiStrings,
} from "@/lib/i18n/translations";

interface CountryLanguageBarProps {
  variant?: "login" | "header";
}

export function CountryLanguageBar({
  variant = "header",
}: CountryLanguageBarProps) {
  const { locale, selectedCountryIso2, selectCountryLanguage } = useErasMoveL();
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
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const alphabeticalCountries = useMemo(
    () => getAlphabeticalErasmusCountries(locale),
    [locale]
  );

  const visibleCountries = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return alphabeticalCountries;
    return alphabeticalCountries.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.nativeCountryName.toLowerCase().includes(q) ||
        c.nativeLanguageName.toLowerCase().includes(q) ||
        c.countryIso2.toLowerCase().includes(q)
    );
  }, [alphabeticalCountries, filterText]);

  const activeEntry =
    alphabeticalCountries.find((c) => c.countryIso2 === selectedCountryIso2) ||
    alphabeticalCountries.find((c) => c.locale === locale);

  return (
    <div className="relative" ref={containerRef} translate="no">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.languagesTitle}
        onClick={() => setOpen((v) => !v)}
        className={
          variant === "login"
            ? "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest/95 backdrop-blur-md border-2 border-light-primary-container text-light-on-surface font-mono text-mono-sm shadow-md hover:border-light-primary transition-colors"
            : "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary text-light-on-surface font-mono text-mono-sm transition-colors duration-state-change"
        }
      >
        <Globe className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
        <span className="font-bold text-light-primary">
          {activeEntry ? `${activeEntry.countryIso2} · ${locale}` : locale}
        </span>
        <ChevronDown
          className="w-3.5 h-3.5 text-light-on-surface-variant shrink-0"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.languagesTitle}
          className="absolute right-0 mt-1.5 w-72 sm:w-80 bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-2 z-50 shadow-xl flex flex-col gap-1.5"
        >
          <div className="px-1.5 py-1 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
              {t.languagesTitle}
            </span>
            <span className="font-mono text-mono-sm text-light-primary font-bold">
              {t.languagesCount}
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

          {/* 33 Erasmus+ Ülkesi — Alfabetik (A→Z) Alt Alta Tek Sütun Liste */}
          <div className="flex flex-col gap-0.5 max-h-80 overflow-y-auto pr-0.5 text-body-sm">
            {visibleCountries.map((country) => {
              const isSelected =
                country.countryIso2 === selectedCountryIso2 ||
                (!selectedCountryIso2 && country.locale === locale);
              return (
                <button
                  key={country.countryIso2}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    selectCountryLanguage(country.countryIso2, country.locale);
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
                      {country.displayName}
                    </span>
                  </span>
                  <span
                    className={`font-mono text-[11px] shrink-0 ${
                      isSelected
                        ? "text-light-on-primary/90"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    {country.nativeLanguageName} · {country.locale}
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
