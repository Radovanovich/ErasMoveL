"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  Compass,
  FileEdit,
  HelpCircle,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  UserPlus,
  X,
} from "lucide-react";
import { AnimatedHeroLogo } from "@/components/brand/AnimatedHeroLogo";
import { AmbientColorCloud } from "@/components/brand/AmbientColorCloud";
import { InviteFriendsModal } from "@/components/collaboration/InviteFriendsModal";
import { CountryLanguageBar } from "@/components/layout/CountryLanguageBar";
import { PersistentWorkspaceShell } from "@/components/layout/PersistentSidebars";
import { GlobalSearchBar } from "@/components/search/GlobalSearchBar";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { getUiStrings } from "@/lib/i18n/translations";

export function AppShell({
  children,
  searchQuery,
  onSearchChange,
  hideSidebars = false,
}: {
  children: React.ReactNode;
  pageBadge?: string;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  hideSidebars?: boolean;
}) {
  const pathname = usePathname();
  const { locale, profile, authUser, notifications, unreadThreadIds } =
    useErasMoveL();
  const t = getUiStrings(locale);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const unreadSystemNotifs = notifications.filter(
    (n) => !n.read && !n.id.startsWith("msg-notif-")
  ).length;
  const unreadMessages = unreadThreadIds.length;
  const unreadNotifs = unreadSystemNotifs + unreadMessages;
  const avatarSrc = profile.avatarDataUrl || authUser?.photoURL || "";

  const initials = profile.coordinatorName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const primaryNav = [
    { href: "/studyo", label: t.navStudio, icon: Compass },
    { href: "/harita", label: t.navMap, icon: MapPin },
    { href: "/gelistirme", label: t.navCoDev, icon: FileEdit },
    { href: "/mesajlar", label: t.messages, icon: MessageSquare },
    { href: "/kaynaklar", label: t.navLibrary, icon: BookOpen },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-light-surface">
      <AmbientColorCloud intensity="subtle" fixed={true} variant="workspace" />

      {/* Üst Başlık (Header) — Sol: Kompakt Arama | Orta: Dinamik Logo | Sağ: Araçlar */}
      <header className="sticky top-0 z-40 bg-white/76 backdrop-blur-xl border-b border-light-primary-container/55 shadow-[0_6px_28px_-14px_rgba(112,51,213,0.18)]">
        <div aria-hidden="true" className="em-prism-bar w-full h-[3px]" />
        <div className="max-w-[1440px] mx-auto px-gutter-sm sm:px-gutter-md py-1.5 grid grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
          {/* Sol: Mobil Menü + Global Arama Çubuğu & Slogan */}
          <div className="flex items-center gap-2 min-w-0 justify-self-start w-full">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary shrink-0"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <div className="hidden lg:flex flex-col gap-1 w-full max-w-[390px] min-w-0">
              <GlobalSearchBar
                id="workspace-search-input"
                value={searchQuery}
                onSearchChange={onSearchChange}
                placeholder={t.searchPlaceholder}
                variant="desktop"
              />
              <p
                title={t.studioTagline}
                className="flex items-center gap-1.5 pl-3.5 pr-2 text-[11.5px] leading-tight font-medium text-light-on-surface-variant/90 tracking-tight truncate select-none"
              >
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full shrink-0 bg-gradient-to-r from-[#6D4AFF] via-[#C8105C] to-[#0097A7]"
                />
                <span className="truncate">{t.studioTagline}</span>
              </p>
            </div>
          </div>

          {/* Orta: Dinamik Animasyonlu ErasMoveL Logosu (tam merkezde — tıklayınca /studyo ana sayfaya döner) */}
          <div className="justify-self-center flex items-center justify-center">
            <AnimatedHeroLogo
              variant="header"
              onNavigateHome={() => {
                setMobileOpen(false);
                setUserMenuOpen(false);
              }}
            />
          </div>

          {/* Sağ Araçlar: Davet Et, Dil Seçici, Bildirim Rozeti, Kullanıcı */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 justify-self-end">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              aria-label="Arkadaşlarını Davet Et"
              title="Arkadaşlarını Davet Et"
              className="em-btn-secondary inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-9 sm:px-3 rounded-full font-label text-label-sm sm:text-label-md whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Davet Et</span>
            </button>

            <CountryLanguageBar variant="header" />

            <Link
              href="/bildirimler"
              aria-label={t.notifications}
              className={`relative inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-sm transition-colors ${
                pathname === "/bildirimler"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-primary"
              }`}
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadNotifs > 0 && (
                <span
                  aria-label={`${unreadNotifs} okunmamış bildirim`}
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-light-secondary text-white font-mono text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums"
                >
                  {unreadNotifs > 9 ? "9+" : unreadNotifs}
                </span>
              )}
            </Link>

            {/* Kullanıcı & Kurum Açılır Menüsü */}
            <div className="relative pl-2 sm:pl-2.5 border-l border-light-outline-variant" ref={userRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-sm px-1.5 py-1 hover:bg-light-surface-container transition-colors"
              >
                <span className="w-8 h-8 rounded-full overflow-hidden bg-light-secondary text-light-on-secondary flex items-center justify-center font-label text-label-md shrink-0">
                  {avatarSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarSrc}
                      alt={profile.coordinatorName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials || "EY"
                  )}
                </span>
                <span className="hidden md:flex flex-col text-left leading-tight">
                  <span className="font-label text-label-md text-light-on-surface max-w-[130px] truncate">
                    {profile.coordinatorName}
                  </span>
                  <span className="text-body-sm text-light-on-surface-variant max-w-[130px] truncate">
                    {t.coordinator}
                  </span>
                </span>
                <ChevronDown
                  className="hidden md:block w-4 h-4 text-light-on-surface-variant shrink-0"
                  aria-hidden="true"
                />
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
                    href="/mesajlar"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <span className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-light-primary" />
                      <span>{t.messages}</span>
                    </span>
                    {unreadMessages > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-mono text-[10px] font-bold">
                        {unreadMessages}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/kurulum"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <Building2 className="w-4 h-4 text-light-primary" />
                    <span>Kullanıcı &amp; Kurum Bilgilerini Düzenle</span>
                  </Link>
                  <Link
                    href="/yardim"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <HelpCircle className="w-4 h-4 text-light-on-surface-variant" />
                    <span>{t.helpGuide}</span>
                  </Link>
                  <div className="my-1 border-t border-light-outline-variant" />
                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-error hover:bg-light-error-container/50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.backToLogin}</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobil ve Tablet Açılır Gezinme Çekmecesi */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden px-gutter-sm sm:px-gutter-md pb-2.5 mt-1.5 pt-2 border-t border-light-outline-variant flex flex-col gap-2"
          >
            <div className="flex flex-col gap-1.5 w-full">
              <GlobalSearchBar
                id="workspace-mobile-search-input"
                value={searchQuery}
                onSearchChange={onSearchChange}
                placeholder={t.searchPlaceholder}
                variant="mobile"
                onNavigate={() => setMobileOpen(false)}
              />
              <p className="flex items-center gap-1.5 pl-3 pr-2 text-[11.5px] leading-tight font-medium text-light-on-surface-variant/90 tracking-tight truncate">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full shrink-0 bg-gradient-to-r from-[#6D4AFF] via-[#C8105C] to-[#0097A7]"
                />
                <span className="truncate">{t.studioTagline}</span>
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {primaryNav.map((item) => {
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
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Sayfa İçeriği — tüm sayfalarda kalıcı sol/sağ paneller + mobil hızlı çubuk */}
      <div className="relative z-10 flex-1 flex flex-col">
        {hideSidebars ? (
          <>
            {pathname !== "/studyo" && pathname !== "/" && (
              <div className="w-full max-w-[1440px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg pt-3">
                <Link
                  href="/studyo"
                  className="em-glass-card inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant/80 hover:border-light-primary hover:text-light-primary hover:-translate-y-[1px] text-light-on-surface font-label text-label-sm whitespace-nowrap transition-all duration-state-change"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.back}</span>
                </Link>
              </div>
            )}
            {children}
          </>
        ) : (
          <PersistentWorkspaceShell
            backSlot={
              pathname !== "/studyo" && pathname !== "/" ? (
                <div className="w-full px-gutter-sm sm:px-gutter-md lg:px-gutter-lg pt-3">
                  <Link
                    href="/studyo"
                    className="em-glass-card inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant/80 hover:border-light-primary hover:text-light-primary hover:-translate-y-[1px] text-light-on-surface font-label text-label-sm whitespace-nowrap transition-all duration-state-change"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.back}</span>
                  </Link>
                </div>
              ) : null
            }
          >
            {children}
          </PersistentWorkspaceShell>
        )}
      </div>

      {/* Alt Bilgi Barı (Footer) */}
      <footer className="relative z-10 bg-white/74 backdrop-blur-md border-t border-light-primary-container/45 px-gutter-md lg:px-gutter-lg py-3">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-body-sm text-light-on-surface-variant">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-headline font-bold text-light-on-surface" translate="no">
              © {new Date().getFullYear()} ErasMoveL
            </span>
            <span>·</span>
            <span>Tüm hakları saklıdır.</span>
            <span className="hidden md:inline">·</span>
            <span className="text-[11.5px]">{t.footerDisclaimer}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0 font-label text-label-sm">
            <Link href="/kaynaklar" className="hover:text-light-primary hover:underline">
              {t.footerGuides}
            </Link>
            <Link href="/yardim" className="hover:text-light-primary hover:underline">
              {t.help}
            </Link>
          </div>
        </div>
      </footer>
      <InviteFriendsModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        inviterName={profile.coordinatorName}
        institutionName={profile.institutionName}
      />
    </div>
  );
}
