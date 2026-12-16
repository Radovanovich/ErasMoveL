"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  Compass,
  FileEdit,
  Globe,
  HelpCircle,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AmbientColorCloud } from "@/components/brand/AmbientColorCloud";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  EU_ERASMUS_LANGUAGES,
  getUiStrings,
} from "@/lib/i18n/translations";

export function AppShell({
  children,
  searchQuery,
  onSearchChange,
}: {
  children: React.ReactNode;
  pageBadge?: string;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, profile, notifications, threads } = useErasMoveL();
  const t = getUiStrings(locale);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");

  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadMessages = threads.reduce((acc, th) => acc + th.unreadCount, 0);

  const initials = profile.coordinatorName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const currentSearchValue = searchQuery !== undefined ? searchQuery : localSearch;
  const handleSearchInput = (val: string) => {
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setLocalSearch(val);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSearchChange && localSearch.trim()) {
      router.push(`/studyo?q=${encodeURIComponent(localSearch.trim())}`);
    }
  };

  const primaryNav = [
    { href: "/studyo", label: t.navStudio, icon: Compass },
    { href: "/harita", label: t.navMap, icon: MapPin },
    { href: "/gelistirme", label: t.navCoDev, icon: FileEdit },
    { href: "/ortaklar", label: t.navPartners, icon: Users },
    { href: "/kaynaklar", label: t.navLibrary, icon: BookOpen },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-light-surface">
      <AmbientColorCloud intensity="subtle" />

      {/* Üst Başlık (Header) — Stitch HTML ile uyumlu: Geri Dön, Logo, Orta Arama Çubuğu, 29 Dil Seçici, Bildirimler, Kullanıcı */}
      <header className="sticky top-0 z-40 min-h-14 bg-light-surface-container-lowest/95 backdrop-blur-sm border-b-2 border-light-primary-container px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-2">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-x-gutter-sm gap-y-2">
          {/* Sol: Mobil Menü + Geri Dön + Resmi Logo */}
          <div className="flex items-center gap-gutter-xs sm:gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link
              href={pathname === "/studyo" ? "/" : "/studyo"}
              className="hidden sm:inline-flex shrink-0 items-center gap-1 px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface font-label text-label-sm whitespace-nowrap transition-colors duration-state-change"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.back}</span>
            </Link>

            <Link
              href="/studyo"
              className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm"
            >
              <BrandLogo size="md" showTagline={true} />
            </Link>
          </div>

          {/* Orta: Üst Arama Çubuğu */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden lg:flex items-center justify-center flex-1 max-w-md mx-gutter-md"
          >
            <label htmlFor="workspace-search-input" className="sr-only">
              {locale === "TR" ? "Ara: proje, ortak..." : t.searchPlaceholder}
            </label>
            <div className="relative flex items-center w-full">
              <Search
                className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="workspace-search-input"
                type="search"
                value={currentSearchValue}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={locale === "TR" ? "Ara: proje, ortak..." : t.searchPlaceholder}
                className="w-full pl-9 pr-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none transition-colors duration-state-change"
              />
            </div>
          </form>

          {/* Sağ Araçlar: AB & Erasmus+ 29 Dil Seçici, Mesajlar, Bildirimler, Kullanıcı */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 29 Dil Açılır Menüsü (Tüm AB Üyeleri + Erasmus+) */}
            <div className="relative" ref={langRef}>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
                onClick={() => setLangMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary text-light-on-surface font-mono text-mono-sm transition-colors duration-state-change"
              >
                <Globe className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <span className="font-bold text-light-primary">{locale}</span>
                <ChevronDown className="w-3.5 h-3.5 text-light-on-surface-variant" aria-hidden="true" />
              </button>

              {langMenuOpen && (
                <div
                  role="listbox"
                  aria-label={t.languagesTitle}
                  className="absolute right-0 mt-1.5 w-64 sm:w-72 bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-1.5 z-50 shadow-xl"
                >
                  <div className="px-2 py-1 border-b border-light-outline-variant mb-1 flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                      {t.languagesTitle}
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary">
                      {t.languagesCount}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-0.5 max-h-64 overflow-y-auto text-body-sm">
                    {EU_ERASMUS_LANGUAGES.map((lang) => {
                      const active = locale === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setLocale(lang.code);
                            setLangMenuOpen(false);
                          }}
                          className={`text-left px-2 py-1 rounded-sm transition-colors truncate ${
                            active
                              ? "bg-light-primary text-light-on-primary font-medium"
                              : "text-light-on-surface hover:bg-light-surface-container"
                          }`}
                        >
                          {lang.code} · {lang.nativeName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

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
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-secondary ring-2 ring-light-surface-container-lowest" />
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
                <span className="w-8 h-8 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center font-label text-label-md shrink-0">
                  {initials || "EY"}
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
                    href="/ortaklar"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <Users className="w-4 h-4 text-light-tertiary" />
                    <span>{t.navPartners}</span>
                  </Link>
                  <Link
                    href="/kurulum"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <Building2 className="w-4 h-4 text-light-primary" />
                    <span>{t.institutionProfile}</span>
                  </Link>
                  <Link
                    href="/ayarlar"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <Settings className="w-4 h-4 text-light-tertiary" />
                    <span>{t.accountPrivacy}</span>
                  </Link>
                  <Link
                    href="/yasal"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-body-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <ShieldCheck className="w-4 h-4 text-light-secondary" />
                    <span>{t.legalTerms}</span>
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
            className="lg:hidden mt-2 pt-2 border-t border-light-outline-variant flex flex-col gap-2"
          >
            <form onSubmit={handleSearchSubmit} className="relative flex items-center w-full">
              <Search
                className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={currentSearchValue}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface outline-none"
              />
            </form>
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

      {/* Sayfa İçeriği */}
      <div className="relative z-10 flex-1 flex flex-col">{children}</div>

      {/* Alt Bilgi Barı (Footer) */}
      <footer className="relative z-10 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-md lg:px-gutter-lg py-3">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-body-sm text-light-on-surface-variant">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-headline font-bold text-light-on-surface" translate="no">
              ErasMoveL
            </span>
            <span>·</span>
            <span>{t.footerDisclaimer}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0 font-label text-label-sm">
            <Link href="/kaynaklar" className="hover:text-light-primary hover:underline">
              {t.footerGuides}
            </Link>
            <Link href="/yardim" className="hover:text-light-primary hover:underline">
              {t.help}
            </Link>
            <Link href="/yasal" className="hover:text-light-primary hover:underline">
              {t.footerPrivacy}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
