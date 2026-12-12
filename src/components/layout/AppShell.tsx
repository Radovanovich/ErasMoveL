"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  Building2,
  Compass,
  FileEdit,
  HelpCircle,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AmbientColorCloud } from "@/components/brand/AmbientColorCloud";
import { useErasMoveL } from "@/context/ErasMoveLContext";

const PRIMARY_NAV = [
  { href: "/stüdyo", match: "/studyo", labelTr: "Proje Stüdyosu", labelEn: "Project Studio", icon: Compass },
  { href: "/harita", match: "/harita", labelTr: "Avrupa Haritası", labelEn: "Europe Map", icon: MapPin },
  { href: "/gelistirme", match: "/gelistirme", labelTr: "Ortak Geliştirme", labelEn: "Co-Development", icon: FileEdit },
  { href: "/ortaklar", match: "/ortaklar", labelTr: "Kurum & Ağ", labelEn: "Partners & Network", icon: Users },
  { href: "/kaynaklar", match: "/kaynaklar", labelTr: "Çağrı Kaynakları", labelEn: "Call Library", icon: BookOpen },
];

// URL'lerde ASCII güvenli rota kullanımı (/studyo)
const SAFE_PRIMARY_NAV = [
  { href: "/studyo", labelTr: "Proje Stüdyosu", labelEn: "Project Studio", icon: Compass },
  { href: "/harita", labelTr: "Avrupa Haritası", labelEn: "Europe Map", icon: MapPin },
  { href: "/gelistirme", labelTr: "Ortak Geliştirme", labelEn: "Co-Development", icon: FileEdit },
  { href: "/ortaklar", labelTr: "Kurum & Ağ", labelEn: "Partners & Network", icon: Users },
  { href: "/kaynaklar", labelTr: "Çağrı Kaynakları", labelEn: "Call Library", icon: BookOpen },
];

export function AppShell({
  children,
  pageBadge,
}: {
  children: React.ReactNode;
  pageBadge?: string;
}) {
  const pathname = usePathname();
  const { locale, setLocale, profile, notifications, threads } = useErasMoveL();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadMessages = threads.reduce((acc, t) => acc + t.unreadCount, 0);

  const initials = profile.coordinatorName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative min-h-screen flex flex-col bg-light-surface">
      <AmbientColorCloud intensity="subtle" />

      {/* Üst Başlık (Header) */}
      <header className="sticky top-0 z-40 bg-light-surface-container-lowest/95 backdrop-blur-sm border-b-2 border-light-primary-container px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-2">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Gezinme menüsünü aç/kapat"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link href="/studyo" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm">
              <BrandLogo size="md" showTagline={true} />
            </Link>

            {pageBadge && (
              <>
                <span className="hidden xl:inline-block h-5 w-px bg-light-outline-variant" />
                <span className="hidden xl:inline-block font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container text-light-primary border border-light-primary-container/60">
                  {pageBadge}
                </span>
              </>
            )}
          </div>

          {/* Masaüstü Birincil Gezinme */}
          <nav
            aria-label="Ana uygulama gezinmesi"
            className="hidden lg:flex items-center gap-1"
          >
            {SAFE_PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors duration-state-change ${
                    active
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface hover:bg-light-surface-container"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "TR" ? item.labelTr : item.labelEn}</span>
                </Link>
              );
            })}
          </nav>

          {/* Sağ Araçlar: Dil, Mesajlar, Bildirimler, Kurum & Kullanıcı Menüsü */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Çevrilebilir Dil Seçici (TR / EN aktif sözlük yapısı) */}
            <div
              role="group"
              aria-label="Arayüz Dili"
              className="hidden sm:inline-flex items-center rounded-sm border border-light-outline-variant bg-light-surface-container-low p-0.5 font-mono text-mono-sm"
            >
              <button
                type="button"
                onClick={() => setLocale("TR")}
                aria-pressed={locale === "TR"}
                className={`px-2 py-0.5 rounded-sm transition-colors ${
                  locale === "TR"
                    ? "bg-light-primary text-light-on-primary font-bold"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() => setLocale("EN")}
                aria-pressed={locale === "EN"}
                className={`px-2 py-0.5 rounded-sm transition-colors ${
                  locale === "EN"
                    ? "bg-light-primary text-light-on-primary font-bold"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                EN
              </button>
            </div>

            <Link
              href="/mesajlar"
              aria-label={`Mesaj kutusu${unreadMessages > 0 ? ` (${unreadMessages} okunmamış)` : ""}`}
              className={`relative inline-flex items-center justify-center w-9 h-9 rounded-sm border transition-colors ${
                pathname === "/mesajlar"
                  ? "bg-light-primary text-light-on-primary border-light-primary"
                  : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              {unreadMessages > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-light-secondary text-light-on-secondary font-mono text-[10px] font-bold flex items-center justify-center">
                  {unreadMessages}
                </span>
              )}
            </Link>

            <Link
              href="/bildirimler"
              aria-label={`Bildirim merkezi${unreadNotifs > 0 ? ` (${unreadNotifs} okunmamış)` : ""}`}
              className={`relative inline-flex items-center justify-center w-9 h-9 rounded-sm border transition-colors ${
                pathname === "/bildirimler"
                  ? "bg-light-primary text-light-on-primary border-light-primary"
                  : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary"
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-light-secondary text-light-on-secondary font-mono text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </Link>

            <Link
              href="/yardim"
              aria-label="Yardım ve Rehber"
              className={`hidden md:inline-flex items-center justify-center w-9 h-9 rounded-sm border transition-colors ${
                pathname === "/yardim"
                  ? "bg-light-primary text-light-on-primary border-light-primary"
                  : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
            </Link>

            {/* Kullanıcı & Kurum Açılır Menüsü */}
            <div className="relative pl-1.5 border-l border-light-outline-variant">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-sm px-1.5 py-1 hover:bg-light-surface-container transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center font-label text-label-md shrink-0">
                  {initials || "EY"}
                </span>
                <span className="hidden md:flex flex-col text-left leading-tight">
                  <span className="font-label text-label-md text-light-on-surface max-w-[130px] truncate">
                    {profile.coordinatorName}
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant max-w-[130px] truncate">
                    {profile.countryIso2} · {profile.oid}
                  </span>
                </span>
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-64 bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-1.5 z-50 shadow-lg flex flex-col gap-0.5"
                >
                  <div className="px-2.5 py-2 border-b border-light-outline-variant mb-1 flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-light-on-surface">
                      {profile.coordinatorName}
                    </span>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {profile.institutionName} ({profile.city}, {profile.countryIso2})
                    </span>
                  </div>
                  <Link
                    href="/kurulum"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <Building2 className="w-4 h-4 text-light-primary" />
                    <span>Kurum Profili &amp; Kurulum</span>
                  </Link>
                  <Link
                    href="/ayarlar"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <Settings className="w-4 h-4 text-light-tertiary" />
                    <span>Hesap, Gizlilik &amp; Veri</span>
                  </Link>
                  <Link
                    href="/yasal"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <ShieldCheck className="w-4 h-4 text-light-secondary" />
                    <span>Kullanım Koşulları &amp; KVKK/GDPR</span>
                  </Link>
                  <Link
                    href="/yardim"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <HelpCircle className="w-4 h-4 text-light-on-surface-variant" />
                    <span>Yardım, SSS &amp; Rehber</span>
                  </Link>
                  <div className="my-1 border-t border-light-outline-variant" />
                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-error hover:bg-light-error-container/50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Karşılama / Giriş Ekranına Dön</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobil ve Tablet Açılır Gezinme Çekmecesi */}
        {mobileOpen && (
          <nav
            aria-label="Mobil uygulama menüsü"
            className="lg:hidden mt-2 pt-2 border-t border-light-outline-variant flex flex-col gap-1"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {SAFE_PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-sm font-label text-label-md ${
                      active
                        ? "bg-light-primary text-light-on-primary"
                        : "bg-light-surface-container-low text-light-on-surface"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{locale === "TR" ? item.labelTr : item.labelEn}</span>
                  </Link>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-1 pt-1">
              <Link
                href="/kurulum"
                onClick={() => setMobileOpen(false)}
                className="text-center px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-label-sm font-label"
              >
                Kurum Profili
              </Link>
              <Link
                href="/yardim"
                onClick={() => setMobileOpen(false)}
                className="text-center px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-label-sm font-label"
              >
                Yardım &amp; SSS
              </Link>
              <Link
                href="/ayarlar"
                onClick={() => setMobileOpen(false)}
                className="text-center px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-label-sm font-label"
              >
                Ayarlar
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Sayfa İçeriği */}
      <div className="relative z-10 flex-1 flex flex-col">{children}</div>

      {/* Alt Bilgi (Footer) — Şeffaflık ve Sorumluluk Notu */}
      <footer className="relative z-10 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-md lg:px-gutter-lg py-3">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-body-sm text-light-on-surface-variant">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-headline font-bold text-light-on-surface">
              ErasMoveL
            </span>
            <span>·</span>
            <span>
              Bağımsız Erasmus+ proje hazırlık ve ortaklık çalışma ortamıdır; Avrupa Komisyonu veya Ulusal Ajans adına resmî başvuru otoritesi değildir.
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0 font-label text-label-sm">
            <Link href="/kaynaklar" className="hover:text-light-primary hover:underline">
              Sürümlü Rehberler
            </Link>
            <Link href="/yardim" className="hover:text-light-primary hover:underline">
              Yardım
            </Link>
            <Link href="/yasal" className="hover:text-light-primary hover:underline">
              Gizlilik &amp; Veri
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
