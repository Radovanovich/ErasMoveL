"use client";

import React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";

export default function NotificationsPage() {
  const { notifications, markAllNotificationsRead, markNotificationRead } =
    useErasMoveL();

  return (
    <AppShell pageBadge="BİLDİRİM MERKEZİ">
      <main className="w-full max-w-[920px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Bildirim Merkezi
            </h1>
            <p className="text-body-sm text-light-on-surface-variant">
              Ortaklık davetleri, ortak düzenleme yorumları ve kural sürümü güncellemeleri.
            </p>
          </div>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-sm"
          >
            <CheckCheck className="w-4 h-4 text-light-primary" />
            <span>Tümünü Okundu İşaretle</span>
          </button>
        </header>

        {notifications.length === 0 ? (
          <div className="p-gutter-xl rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-2">
            <Bell className="w-8 h-8 text-light-on-surface-variant" />
            <span className="font-title text-title-md">Yeni bildiriminiz yok</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {notifications.map((n) => (
              <article
                key={n.id}
                className={`p-gutter-md rounded-sm border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  n.read
                    ? "bg-light-surface-container-lowest border-light-outline-variant"
                    : "bg-light-surface-container-low border-2 border-light-primary-container"
                }`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-light-secondary" />
                    )}
                    <span className="font-title text-title-md text-light-on-surface">
                      {n.title}
                    </span>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      {n.timestamp}
                    </span>
                  </div>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {n.body}
                  </p>
                </div>

                <Link
                  href={n.href}
                  onClick={() => markNotificationRead(n.id)}
                  className="shrink-0 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm text-center"
                >
                  İlgili Ekranı Aç
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>
    </AppShell>
  );
}
