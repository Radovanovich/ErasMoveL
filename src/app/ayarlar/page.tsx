"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, RotateCcw, Settings, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";

export default function AccountSettingsPage() {
  const { locale, setLocale, profile, draft, announcements, versions } =
    useErasMoveL();

  const [publicListingOptIn, setPublicListingOptIn] = useState(true);
  const [emailAlertsOptIn, setEmailAlertsOptIn] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleExportAllData = () => {
    const payload = {
      exportedBy: "ErasMoveL Veri Taşınabilirliği Aracı",
      exportedAt: new Date().toISOString(),
      profile,
      draft,
      userAnnouncements: announcements.filter((a) => !a.isDemoData),
      versions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ErasMoveL_Veri_Yedegi_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Tüm yerel çalışma ve profil verileriniz JSON olarak dışa aktarıldı.");
  };

  const handleClearLocalData = () => {
    try {
      window.localStorage.removeItem("erasmovel_studio_state_v2");
      window.localStorage.removeItem("erasmovel_studio_state_v1");
      setStatusMsg(
        "Tarayıcı yerel verileri temizlendi. Sayfayı yenilediğinizde varsayılan demo durumuna dönülecektir."
      );
    } catch {
      setStatusMsg("Yerel depolama temizlenemedi.");
    }
  };

  return (
    <AppShell pageBadge="HESAP, GİZLİLİK & VERİ YÖNETİMİ">
      <main className="w-full max-w-[860px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-light-primary">
            <Settings className="w-5 h-5" />
            <span className="font-mono text-mono-sm uppercase">
              Ayarlar &amp; Veri Denetimi
            </span>
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Hesap, Gizlilik ve Veri Yönetimi
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            Dil tercihlerinizi, kurum görünürlüğünüzü ve KVKK / GDPR kapsamındaki yerel veri taşınabilirliği seçeneklerinizi yönetin.
          </p>
        </header>

        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <div>
              <span className="font-title text-title-md block">
                Arayüz ve Çeviri Dili Yapısı
              </span>
              <span className="text-body-sm text-light-on-surface-variant">
                Metin anahtarları çok dilli genişlemeye hazır yapılandırılmıştır.
              </span>
            </div>
            <div className="inline-flex rounded-sm border border-light-outline-variant p-0.5 bg-light-surface-container-low font-mono text-mono-sm">
              <button
                type="button"
                onClick={() => setLocale("TR")}
                className={`px-3 py-1 rounded-sm ${
                  locale === "TR"
                    ? "bg-light-primary text-light-on-primary font-bold"
                    : ""
                }`}
              >
                TR · Türkçe
              </button>
              <button
                type="button"
                onClick={() => setLocale("EN")}
                className={`px-3 py-1 rounded-sm ${
                  locale === "EN"
                    ? "bg-light-primary text-light-on-primary font-bold"
                    : ""
                }`}
              >
                EN · English
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 text-body-sm">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <span className="font-label text-label-md block">
                  Ortaklık Haritasında Kurum Görünürlüğü
                </span>
                <span className="text-light-on-surface-variant">
                  Yalnızca kendi yayınladığınız ortak arama ilanlarında şehir düzeyinde kurum bilginiz gösterilir; cihazınızın anlık GPS konumu asla toplanmaz.
                </span>
              </div>
              <input
                type="checkbox"
                checked={publicListingOptIn}
                onChange={(e) => setPublicListingOptIn(e.target.checked)}
                className="w-4 h-4 mt-1 accent-light-primary"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <span className="font-label text-label-md block">
                  Çağrı Takvimi ve İnceleme Bildirimleri
                </span>
                <span className="text-light-on-surface-variant">
                  Ortak yorumları ve kural sürümü değişiklikleri için uygulama içi bildirim üret.
                </span>
              </div>
              <input
                type="checkbox"
                checked={emailAlertsOptIn}
                onChange={(e) => setEmailAlertsOptIn(e.target.checked)}
                className="w-4 h-4 mt-1 accent-light-primary"
              />
            </label>
          </div>
        </section>

        <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-light-primary" />
            <h2 className="font-title text-title-md">
              Veri Taşınabilirliği ve Sıfırlama
            </h2>
          </div>
          <p className="text-body-sm text-light-on-surface-variant">
            Çalışma taslaklarınız tarayıcınızın yerel depolama alanında tutulmaktadır. İstediğiniz zaman tüm verilerinizi indirebilir veya sıfırlayabilirsiniz.
          </p>

          {statusMsg && (
            <div className="p-2.5 rounded-sm bg-light-surface-container text-body-sm">
              {statusMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleExportAllData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              <Download className="w-4 h-4" />
              <span>Tüm Verilerimi İndir (.JSON)</span>
            </button>
            <button
              type="button"
              onClick={handleClearLocalData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-light-error text-light-error hover:bg-light-error-container/40 font-label text-label-sm"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Yerel Çalışma Verilerini Sıfırla</span>
            </button>
            <Link
              href="/kurulum"
              className="px-4 py-2 rounded-sm border border-light-outline-variant font-label text-label-sm"
            >
              Kurum Profilini Düzenle
            </Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
