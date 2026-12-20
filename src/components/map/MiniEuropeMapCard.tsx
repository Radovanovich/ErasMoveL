"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ExternalLink, Megaphone, X } from "lucide-react";
import { EuropeVectorMap } from "./EuropeVectorMap";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { getUiStrings } from "@/lib/i18n/translations";

export function MiniEuropeMapCard() {
  const { announcements, profile, draft, locale } = useErasMoveL();
  const t = getUiStrings(locale);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  const schoolCount = announcements.length > 0 ? announcements.length : 6;
  const selectedSchool =
    announcements.find((a) => a.id === selectedPinId) ?? null;

  return (
    <section
      id="europe-partner-map-section"
      aria-label={t.euPartnerMap}
      className="flex flex-col gap-gutter-xs"
    >
      <div className="flex items-center justify-between px-1">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
          {t.euPartnerMap}
        </span>
        <span className="font-mono text-mono-sm text-light-primary">
          {schoolCount} {t.schoolsUnit}
        </span>
      </div>

      <div className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-2 flex flex-col gap-gutter-xs">
        <div className="relative block w-full aspect-[4/3] rounded-sm bg-[#EEF2FB] border border-light-outline-variant overflow-hidden">
          {announcements.length > 0 ? (
            <EuropeVectorMap
              mode="mini"
              actionCode={draft.actionCode}
              callYear={draft.callYear}
              announcements={announcements}
              userCoordinates={profile.coordinates}
              userCityLabel={profile.city}
              userDistrictLabel={profile.district}
              userCountryIso2={profile.countryIso2}
              selectedPinId={selectedPinId}
              onSelectPin={(pinId) =>
                setSelectedPinId((prev) => (prev === pinId ? null : pinId))
              }
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-light-surface-container-low">
              <span className="font-label text-label-md text-light-on-surface">
                {t.clickPinHint}
              </span>
            </div>
          )}
        </div>

        {selectedSchool ? (
          <div className="p-2 rounded-sm bg-light-surface-container-low border border-light-primary/40 flex flex-col gap-1 text-body-sm">
            <div className="flex items-start justify-between gap-1.5">
              <div className="min-w-0">
                <span className="font-mono text-[10px] text-light-primary font-bold block">
                  {selectedSchool.actionCode} ·{" "}
                  {selectedSchool.district
                    ? `${selectedSchool.district}, ${selectedSchool.city}`
                    : selectedSchool.city}{" "}
                  ({selectedSchool.countryIso2})
                </span>
                <strong className="font-label text-label-sm text-light-on-surface block truncate">
                  {selectedSchool.institutionName}
                </strong>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPinId(null)}
                aria-label={t.closeLabel}
                className="w-5 h-5 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container inline-flex items-center justify-center shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[11px] text-light-on-surface-variant line-clamp-2">
              {selectedSchool.title}
            </p>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <Link
                href={`/ortaklar?id=${selectedSchool.id}`}
                className="text-[11px] font-label text-light-primary hover:underline"
              >
                {t.institutionProfileLink}
              </Link>
              <Link
                href="/harita"
                className="inline-flex items-center gap-1 text-[11px] font-label text-light-tertiary hover:underline"
              >
                <span>{t.fullMap}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-1 text-body-sm text-light-on-surface-variant px-0.5">
            <span>{t.clickPinHint}</span>
            <Link
              href="/harita"
              className="text-[11px] font-label text-light-primary hover:underline shrink-0"
            >
              {t.fullMap}
            </Link>
          </div>
        )}

        <Link
          href="/harita"
          className="w-full inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container hover:text-light-on-primary-container font-label text-label-sm transition-colors duration-state-change"
        >
          <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.postAnnouncement}</span>
        </Link>
      </div>
    </section>
  );
}
