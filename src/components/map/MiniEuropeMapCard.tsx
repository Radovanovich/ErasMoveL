"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Info } from "lucide-react";
import { EuropeVectorMap } from "./EuropeVectorMap";
import { useErasMoveL } from "@/context/ErasMoveLContext";

export function MiniEuropeMapCard() {
  const { announcements, profile, draft } = useErasMoveL();

  const openCount = announcements.filter(
    (a) => a.partnerSearchStatus === "open"
  ).length;
  const hasDemoItems = announcements.some((a) => a.isDemoData);

  return (
    <section
      aria-label="Avrupa Ortaklık Haritası Özeti"
      className="flex flex-col gap-2"
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
          Avrupa Ortak Haritası
        </span>
        <span className="font-mono text-mono-sm text-light-primary">
          {openCount} Etkin İlan
        </span>
      </div>

      <div className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-2.5 flex flex-col gap-2">
        {/* Tıklanabilir Harita Ön İzlemesi */}
        <Link
          href="/harita"
          aria-label="Tam ekran Avrupa ortaklık haritasını aç"
          className="group relative block w-full aspect-[4/3] rounded-sm border border-light-outline-variant overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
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
              <span className="text-body-sm text-light-on-surface-variant">
                Haritayı açarak ilk ortaklık ilanını oluşturabilirsiniz.
              </span>
            </div>
          )}

          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-light-surface-container-lowest/95 border border-light-primary text-light-primary group-hover:bg-light-primary group-hover:text-light-on-primary font-label text-label-sm transition-colors shadow-sm">
            <span>Haritayı Aç</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        {/* Görsel Ayrım Lejantı */}
        <div className="grid grid-cols-3 gap-1 text-[11px] text-light-on-surface-variant pt-0.5">
          <span className="inline-flex items-center gap-1 truncate">
            <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] shrink-0" />
            <span className="truncate">Etkin İlan</span>
          </span>
          <span className="inline-flex items-center gap-1 truncate">
            <span className="w-2.5 h-2.5 rounded-full bg-light-tertiary shrink-0" />
            <span className="truncate">Ön Görüşme</span>
          </span>
          <span className="inline-flex items-center gap-1 truncate">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-light-secondary shrink-0" />
            <span className="truncate">Kurumunuz ({profile.countryIso2})</span>
          </span>
        </div>

        {/* Şeffaf Demo Veri Etiketi */}
        {hasDemoItems && (
          <div className="flex items-start gap-1.5 px-2 py-1.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant/70 text-[11px] text-light-on-surface-variant">
            <Info className="w-3.5 h-3.5 text-light-primary shrink-0 mt-0.5" />
            <span>
              Canlı veritabanı bağlı değil; örnek kurum kayıtları açıkça{" "}
              <strong className="text-light-on-surface">Demo Verisi</strong> olarak işaretlenmiştir.
            </span>
          </div>
        )}

        <Link
          href="/harita"
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors"
        >
          <span>Haritayı ve Ortak İlanlarını Aç</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}
