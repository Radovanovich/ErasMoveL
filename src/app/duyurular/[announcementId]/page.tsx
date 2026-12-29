"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Globe,
  Handshake,
  Mail,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ActionPinIcon } from "@/components/map/ActionPinIcon";
import { getActionCodeColor } from "@/lib/erasmus/action-colors";
import { useErasMoveL } from "@/context/ErasMoveLContext";

export default function AnnouncementDetailPage() {
  const params = useParams<{ announcementId: string }>();
  const id = decodeURIComponent(String(params?.announcementId || ""));
  const { announcements, partnershipRequests, sendPartnershipRequest } =
    useErasMoveL();

  const [note, setNote] = useState("");

  const announcement = useMemo(
    () => announcements.find((a) => a.id === id) || null,
    [announcements, id]
  );

  const alreadySent = useMemo(
    () =>
      Boolean(
        announcement &&
          partnershipRequests.some((r) => r.announcementId === announcement.id)
      ),
    [announcement, partnershipRequests]
  );

  return (
    <AppShell pageBadge="DUYURU DETAYI">
      <main className="w-full max-w-[920px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-md sm:py-gutter-lg flex flex-col gap-gutter-md">
        {!announcement ? (
          <div className="em-glass-panel rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
            <MapPin className="w-8 h-8 text-light-primary" />
            <h1 className="font-headline text-title-lg">Duyuru bulunamadı</h1>
            <p className="text-body-sm text-light-on-surface-variant">
              Bu duyuru kaldırılmış olabilir veya bağlantı hatalı olabilir.
            </p>
            <Link
              href="/harita"
              className="em-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-sm font-label text-label-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Haritaya Dön</span>
            </Link>
          </div>
        ) : (
          (() => {
            const cat = getActionCodeColor(announcement.actionCode);
            const loc = announcement.district
              ? `${announcement.district}, ${announcement.city} (${announcement.countryIso2})`
              : `${announcement.city} (${announcement.countryIso2})`;

            return (
              <>
                <article
                  style={{ borderTopWidth: 5, borderTopColor: cat.color }}
                  className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        style={{ backgroundColor: cat.color, color: "#FFFFFF" }}
                        className="inline-flex items-center gap-1 font-mono text-mono-sm font-bold px-2.5 py-0.5 rounded-sm"
                      >
                        <ActionPinIcon color="#FFFFFF" size={12} />
                        <span>{announcement.actionCode}</span>
                      </span>
                      <span
                        style={{
                          backgroundColor: cat.softBg,
                          borderColor: cat.border,
                          color: cat.text,
                        }}
                        className="font-label text-[11px] font-semibold px-2.5 py-0.5 rounded-sm border"
                      >
                        {cat.shortLabelTr}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface">
                        OID: {announcement.oid}
                      </span>
                    </div>
                    <Link
                      href={`/harita?pin=${encodeURIComponent(announcement.id)}`}
                      className="em-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 rounded-sm font-label text-label-sm"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Haritada Göster</span>
                    </Link>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h1 className="font-headline text-headline-md text-light-on-surface">
                      {announcement.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-body-sm text-light-on-surface-variant">
                      <strong className="text-light-on-surface">
                        {announcement.institutionName}
                      </strong>
                      <span>·</span>
                      <span>{loc}</span>
                      <span>·</span>
                      <span>{announcement.topicTag}</span>
                    </div>
                    <span className="font-mono text-[11px] text-light-primary">
                      Koordinat: {announcement.coordinates[1].toFixed(4)}°K,{" "}
                      {announcement.coordinates[0].toFixed(4)}°D
                    </span>
                  </div>

                  <p className="text-body-md text-light-on-surface leading-relaxed">
                    {announcement.summary}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-light-outline-variant/60">
                    <div className="p-2.5 rounded-sm bg-white/85 border border-light-outline-variant/70">
                      <span className="text-[11px] text-light-on-surface-variant flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Süre
                      </span>
                      <strong className="font-label text-label-md">
                        {announcement.durationMonths} Ay
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-sm bg-white/85 border border-light-outline-variant/70">
                      <span className="text-[11px] text-light-on-surface-variant flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        Aranan Ortak
                      </span>
                      <strong className="font-label text-label-md">
                        {announcement.seekingPartnersCount} Kurum
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-sm bg-white/85 border border-light-outline-variant/70">
                      <span className="text-[11px] text-light-on-surface-variant flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" />
                        Diller
                      </span>
                      <strong className="font-label text-label-md">
                        {announcement.languages.join(", ")}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-sm bg-white/85 border border-light-outline-variant/70">
                      <span className="text-[11px] text-light-on-surface-variant">
                        Hedef Yaş
                      </span>
                      <strong className="font-label text-label-md block">
                        {announcement.targetAgeRange}
                      </strong>
                    </div>
                  </div>
                </article>

                {/* İletişim & Ortaklık İsteği */}
                <section className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    İletişim ve Ortaklık Başvurusu
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-body-sm text-light-on-surface-variant">
                    <span className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-light-primary shrink-0" />
                      <span>
                        {announcement.contactPerson} · {announcement.contactRole}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-light-primary shrink-0" />
                      <span className="truncate">{announcement.contactEmail}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-light-primary shrink-0" />
                      <span>{announcement.contactPhone}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-light-primary shrink-0" />
                      <span className="truncate">{announcement.addressAndWeb}</span>
                    </span>
                  </div>

                  {alreadySent ? (
                    <div className="p-3 rounded-sm bg-green-50 border border-green-700/40 text-green-900 text-body-sm flex flex-wrap items-center justify-between gap-2">
                      <span>Ortaklık isteğiniz gönderildi ve mesaj kutusuna eklendi.</span>
                      <Link
                        href="/mesajlar"
                        className="font-label text-label-sm underline"
                      >
                        Mesajlara Git
                      </Link>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-light-outline-variant/60">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Kısa ortaklık mesajınızı yazın..."
                        className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          sendPartnershipRequest(announcement, note);
                          setNote("");
                        }}
                        className="em-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm font-label text-label-sm shrink-0"
                      >
                        <Handshake className="w-4 h-4" />
                        <span>Ortaklık İsteği Gönder</span>
                      </button>
                    </div>
                  )}
                </section>

                {/* Açık Teklifler (varsa) */}
                {announcement.openProposals &&
                  announcement.openProposals.length > 0 && (
                    <section className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
                      <h2 className="font-title text-title-md text-light-on-surface">
                        Açık İş Birliği Teklifleri
                      </h2>
                      <div className="flex flex-col gap-2">
                        {announcement.openProposals.map((op, i) => (
                          <div
                            key={i}
                            className="p-3 rounded-sm bg-white/90 border border-light-outline-variant flex flex-col gap-0.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <strong className="font-label text-label-md text-light-primary">
                                {op.title}
                              </strong>
                              <span className="font-mono text-[11px] text-light-on-surface-variant">
                                {op.meta}
                              </span>
                            </div>
                            <p className="text-body-sm text-light-on-surface-variant">
                              {op.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
              </>
            );
          })()
        )}
      </main>
    </AppShell>
  );
}
