"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Eye, EyeOff, Globe, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AmbientColorCloud } from "@/components/brand/AmbientColorCloud";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  EU_ERASMUS_LANGUAGES,
  getUiStrings,
} from "@/lib/i18n/translations";

/**
 * Erasmus+ ortağı Avrupa ülkelerinin yüksek çözünürlüklü, canlı ve samimi
 * tarihi/turistik lokasyon fotoğrafları (yerel /public/cascade/).
 */
const HIGH_RES_LANDMARKS: { src: string; alt: string; posClass: string }[] = [
  { src: "/cascade/eu_paris.jpg", alt: "Paris · Eiffel & Seine", posClass: "object-center" },
  { src: "/cascade/eu_rome.jpg", alt: "Roma · Colosseum", posClass: "object-center" },
  { src: "/cascade/eu_barcelona.jpg", alt: "Barselona · Sagrada Família & Park Güell", posClass: "object-center" },
  { src: "/cascade/eu_prague.jpg", alt: "Prag · Karl Köprüsü", posClass: "object-center" },
  { src: "/cascade/eu_amsterdam.jpg", alt: "Amsterdam · Kanallar", posClass: "object-center" },
  { src: "/cascade/eu_istanbul.jpg", alt: "İstanbul · Galata & Boğaziçi", posClass: "object-center" },
  { src: "/cascade/athens_plaka_acropolis_students.jpg", alt: "Atina · Akropolis & Plaka", posClass: "object-center" },
  { src: "/cascade/lisbon_alfama_tram28_travelers.jpg", alt: "Lizbon · Alfama Tramvay 28", posClass: "object-center" },
  { src: "/cascade/vienna_schonbrunn_students.jpg", alt: "Viyana · Schönbrunn", posClass: "object-center" },
  { src: "/cascade/budapest_danube_golden_hour.jpg", alt: "Budapeşte · Tuna & Parlamento", posClass: "object-center" },
  { src: "/cascade/berlin_brandenburg_students.jpg", alt: "Berlin · Brandenburg Kapısı", posClass: "object-center" },
  { src: "/cascade/helsinki_cathedral_sunny_friends.jpg", alt: "Helsinki · Senato Meydanı", posClass: "object-center" },
  { src: "/cascade/copenhagen_nyhavn_travel.jpg", alt: "Kopenhag · Nyhavn", posClass: "object-center" },
  { src: "/cascade/eu_paris_full.jpg", alt: "Paris · Sen Nehri Akşamüstü", posClass: "object-top" },
];

const HEIGHT_CLASSES = [
  "h-44 sm:h-56",
  "h-56 sm:h-72",
  "h-40 sm:h-52",
  "h-52 sm:h-64",
  "h-48 sm:h-60",
];

const BORDER_CLASSES = [
  "border-light-primary-container/75",
  "border-light-secondary-container/75",
  "border-light-tertiary-container/75",
];

const CROP_POSITIONS = [
  "object-center",
  "object-top",
  "object-bottom",
  "object-left",
  "object-right",
];

const COLUMN_CONFIGS = [
  { animClass: "animate-cascade-1", offsetClass: "", visibilityClass: "flex", seed: 0 },
  { animClass: "animate-cascade-2", offsetClass: "-mt-10", visibilityClass: "flex", seed: 3 },
  { animClass: "animate-cascade-3", offsetClass: "-mt-6", visibilityClass: "flex", seed: 6 },
  { animClass: "animate-cascade-4", offsetClass: "-mt-16", visibilityClass: "hidden md:flex", seed: 9 },
  { animClass: "animate-cascade-5", offsetClass: "-mt-8", visibilityClass: "hidden lg:flex", seed: 2 },
  { animClass: "animate-cascade-6", offsetClass: "-mt-14", visibilityClass: "hidden lg:flex", seed: 5 },
];

// 6 sütun × 20 kart = 120 canlı görsel karosundan oluşan kesintisiz fotoğraf şelalesi
const CASCADE_COLUMNS = COLUMN_CONFIGS.map((col, cIdx) => {
  const photos = Array.from({ length: 20 }, (_, i) => {
    const landmark =
      HIGH_RES_LANDMARKS[(col.seed + i * 2 + cIdx) % HIGH_RES_LANDMARKS.length];
    return {
      src: landmark.src,
      alt: landmark.alt,
      heightClass: HEIGHT_CLASSES[(i + cIdx) % HEIGHT_CLASSES.length],
      borderClass: BORDER_CLASSES[(i + cIdx) % BORDER_CLASSES.length],
      posClass: CROP_POSITIONS[(i + cIdx) % CROP_POSITIONS.length],
    };
  });
  return { ...col, photos };
});

type AuthView = "login" | "signup" | "reset";

export default function WelcomeLoginPage() {
  const router = useRouter();
  const { locale, setLocale, profile, updateProfile, signInGoogle } =
    useErasMoveL();
  const t = getUiStrings(locale);

  const [view, setView] = useState<AuthView>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState(profile.coordinatorEmail || "");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      updateProfile({ coordinatorEmail: email.trim() });
    }
    router.push("/studyo");
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      updateProfile({
        coordinatorName: fullName.trim() || profile.coordinatorName,
        coordinatorEmail: email.trim(),
      });
    }
    router.push("/studyo");
  };

  const handleGoogleEntry = async () => {
    setAuthBusy(true);
    setStatusNote(null);
    const res = await signInGoogle();
    setAuthBusy(false);
    if (!res.ok && res.error) {
      setStatusNote(res.error);
      return;
    }
    router.push("/studyo");
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNote(`${resetEmail}`);
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden flex items-center justify-center bg-light-surface">
      {/* 1. Katman: Tam Ekran Yüksek Çözünürlüklü Avrupa Fotoğraf Şelalesi (120 Kart) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3 w-full px-2 sm:px-3 items-start">
          {CASCADE_COLUMNS.map((col, idx) => (
            <div
              key={idx}
              className={`${col.visibilityClass} flex-col ${col.offsetClass} ${col.animClass}`}
            >
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  className="flex flex-col gap-2 sm:gap-3 pb-2 sm:pb-3"
                >
                  {col.photos.map((photo, pIdx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${dup}-${pIdx}`}
                      src={photo.src}
                      alt={photo.alt}
                      loading={pIdx < 5 ? "eager" : "lazy"}
                      decoding="async"
                      className={`w-full ${photo.heightClass} object-cover ${photo.posClass} rounded-sm vivid-photo border-2 ${photo.borderClass} shadow-sm`}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-light-surface/15" />
      </div>

      {/* 2. Katman: Dinamik Renk Bulutu */}
      <AmbientColorCloud intensity="rich" fixed={true} />

      {/* Sağ Üst: 29 Dil Seçici (Tüm AB Üyeleri + Erasmus+) */}
      <div className="fixed top-4 right-4 z-30" ref={langRef}>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={langMenuOpen}
          onClick={() => setLangMenuOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-light-surface-container-lowest/95 backdrop-blur-md border-2 border-light-primary-container text-light-on-surface font-mono text-mono-sm shadow-md hover:border-light-primary transition-colors"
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

      {/* Merkez Giriş Kartı */}
      <main className="relative z-20 w-full max-w-[430px] max-h-[94dvh] px-4 flex items-center justify-center">
        <article className="w-full max-h-full overflow-y-auto bg-light-surface-container-lowest/95 backdrop-blur-md border-2 border-light-primary-container rounded-sm px-6 py-7 sm:px-8 sm:py-8 shadow-2xl flex flex-col gap-5">
          {/* Ortalanmış Resmi ErasMoveL Logosu (Tüm dillerde sabit) */}
          <div className="flex flex-col items-center text-center gap-2">
            <BrandLogo size="md" showTagline={true} />
          </div>

          {view === "login" && (
            <section className="flex flex-col gap-4">
              <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface text-center">
                {t.loginTitle}
              </h1>

              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleEntry}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface rounded-sm border border-light-primary-container hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span className="font-label text-label-lg">{t.googleLogin}</span>
              </button>

              {statusNote && (
                <div className="p-2.5 rounded-sm bg-light-error-container text-light-on-error-container text-body-sm">
                  {statusNote}
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-light-outline-variant" />
                <span className="text-body-sm text-light-on-surface-variant">
                  {t.orWithEmail}
                </span>
                <div className="h-px flex-1 bg-light-outline-variant" />
              </div>

              <form onSubmit={handleSignIn} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1.5 w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    {t.email}
                  </span>
                  <div className="relative flex items-center">
                    <Mail
                      aria-hidden="true"
                      className="w-4 h-4 text-light-primary absolute left-3 pointer-events-none"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="ad.soyad@kurum.edu.tr"
                      className="w-full pl-9 pr-3 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                </label>

                <div className="flex flex-col gap-1.5 w-full">
                  <label
                    htmlFor="login-password"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    {t.password}
                  </label>
                  <div className="relative flex items-center">
                    <Lock
                      aria-hidden="true"
                      className="w-4 h-4 text-light-primary absolute left-3 pointer-events-none"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="w-full pl-9 pr-10 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-1.5 inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-primary"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {/* Şifremi unuttum bağlantısı şifre alanının altında */}
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setView("reset");
                        setStatusNote(null);
                      }}
                      className="font-label text-label-sm text-light-tertiary hover:underline"
                    >
                      {t.forgotPassword}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] mt-1 inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-light-on-primary rounded-sm border border-light-primary hover:bg-light-tertiary hover:border-light-tertiary font-label text-label-lg transition-colors"
                >
                  {t.signIn}
                </button>
              </form>

              <p className="text-center text-body-sm text-light-on-surface-variant pt-1">
                {t.noAccount}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setView("signup");
                    setStatusNote(null);
                  }}
                  className="font-label text-light-secondary hover:underline"
                >
                  {t.signUpLink}
                </button>
              </p>
            </section>
          )}

          {view === "signup" && (
            <section className="flex flex-col gap-4">
              <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface text-center">
                {t.createAccountTitle}
              </h1>

              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleEntry}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface rounded-sm border border-light-primary-container hover:bg-light-surface-container-low transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span className="font-label text-label-lg">{t.googleSignup}</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-light-outline-variant" />
                <span className="text-body-sm text-light-on-surface-variant">
                  {t.orWithEmail}
                </span>
                <div className="h-px flex-1 bg-light-outline-variant" />
              </div>

              <form onSubmit={handleSignUp} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    {t.fullName}
                  </span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Elif Yılmaz"
                    className="w-full px-3 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    {t.email}
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ad.soyad@kurum.edu.tr"
                    className="w-full px-3 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    {t.password}
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary outline-none"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full min-h-[44px] mt-1 inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-light-on-primary rounded-sm hover:bg-light-tertiary font-label text-label-lg transition-colors"
                >
                  {t.signUp}
                </button>
              </form>

              <p className="text-center text-body-sm text-light-on-surface-variant pt-1">
                {t.hasAccount}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setView("login");
                    setStatusNote(null);
                  }}
                  className="font-label text-light-secondary hover:underline"
                >
                  {t.signInLink}
                </button>
              </p>
            </section>
          )}

          {view === "reset" && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h1 className="font-headline text-title-lg text-light-on-surface">
                  {t.resetTitle}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setView("login");
                    setStatusNote(null);
                  }}
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  {t.back}
                </button>
              </div>
              <form onSubmit={handleResetSubmit} className="flex flex-col gap-3">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="ad.soyad@kurum.edu.tr"
                  className="w-full px-3 py-2.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:border-light-primary outline-none"
                />
                {statusNote && (
                  <div className="p-2.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container text-body-sm">
                    {statusNote}
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full min-h-[44px] px-4 py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-tertiary transition-colors"
                >
                  {t.sendResetLink}
                </button>
              </form>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
