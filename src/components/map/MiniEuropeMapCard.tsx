"use client";

import React from "react";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { EuropeVectorMap } from "./EuropeVectorMap";
import { useErasMoveL } from "@/context/ErasMoveLContext";

export function MiniEuropeMapCard() {
  const { announcements, profile, draft } = useErasMoveL();

  const schoolCount = announcements.length > 0 ? announcements.length : 6;

  return (
    <section
      id="europe-partner-map-section"
      aria-label="Avrupa Birliği Ortak Haritası"
      className="flex flex-col gap-gutter-xs"
    >
      <div className="flex items-center justify-between px-1">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
          AVRUPA BİRLİĞİ ORTAK HARİTASI
        </span>
        <span className="font-mono text-mono-sm text-light-primary">
          {schoolCount} Okul
        </span>
      </div>

      <div className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-2 flex flex-col gap-gutter-xs">
        <Link
          href="/harita"
          aria-label="Tam ekran Avrupa Birliği ortaklık haritasını aç"
          className="group relative block w-full aspect-[4/3] rounded-sm bg-[#EEF2FB] border border-light-outline-variant overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          {announcements.length > 0 ? (
            <EuropeVectorMap
              mode="mini"
              actionCode={draft.actionCode}
              callYear={draft.callYear}
              announcements={announcements}
              userCoordinates={profile.coordinates}
              userCityLabel={profile.city}
              userCountryIso2={profile.countryIso2}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-light-surface-container-low">
              <span className="font-label text-label-md text-light-on-surface">
                Henüz kayıtlı konum verisi yok
              </span>
            </div>
          )}
        </Link>

        <div className="flex items-center justify-between gap-1 text-body-sm text-light-on-surface-variant px-0.5">
          <span>Okul detayları için pine tıklayın</span>
        </div>

        <Link
          href="/harita"
          className="w-full inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container hover:text-light-on-primary-container font-label text-label-sm transition-colors duration-state-change"
        >
          <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Duyuru Ver</span>
        </Link>
      </div>
    </section>
  );
}
