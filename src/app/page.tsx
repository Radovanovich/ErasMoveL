"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AmbientColorCloud } from "@/components/brand/AmbientColorCloud";
import { useErasMoveL } from "@/context/ErasMoveLContext";

/**
 * 6 sütunlu dinamik fotoğraf şelalesi (Mobil 3, Tablet 4, Masaüstü 6 sütun).
 * Görseller /public/cascade altında yerel JPEG olarak barındırılır.
 */
const CASCADE_COLUMNS: {
  animClass: string;
  offsetClass: string;
  visibilityClass: string;
  photos: { src: string; alt: string; heightClass: string; borderClass: string }[];
}[] = [
  {
    animClass: "animate-cascade-1",
    offsetClass: "",
    visibilityClass: "flex",
    photos: [
      { src: "/cascade/paris.jpg", alt: "Paris", heightClass: "h-44 sm:h-56", borderClass: "border-light-primary-container/75" },
      { src: "/cascade/stem_lab.jpg", alt: "STEM Atölyesi", heightClass: "h-56 sm:h-72", borderClass: "border-light-secondary-container/75" },
      { src: "/cascade/prague.jpg", alt: "Prag", heightClass: "h-40 sm:h-48", borderClass: "border-light-tertiary-container/75" },
      { src: "/cascade/teacher_workshop.jpg", alt: "Öğretmen Çalıştayı", heightClass: "h-52 sm:h-64", borderClass: "border-light-primary-container/75" },
    ],
  },
  {
    animClass: "animate-cascade-2",
    offsetClass: "-mt-10",
    visibilityClass: "flex",
    photos: [
      { src: "/cascade/campus_exchange.jpg", alt: "Kampüs Değişimi", heightClass: "h-56 sm:h-72", borderClass: "border-light-tertiary-container/75" },
      { src: "/cascade/rome.jpg", alt: "Roma", heightClass: "h-44 sm:h-52", borderClass: "border-light-secondary-container/75" },
      { src: "/cascade/amsterdam.jpg", alt: "Amsterdam", heightClass: "h-52 sm:h-64", borderClass: "border-light-primary-container/75" },
      { src: "/cascade/stem_lab.jpg", alt: "Proje Çalışması", heightClass: "h-44 sm:h-56", borderClass: "border-light-tertiary-container/75" },
    ],
  },
  {
    animClass: "animate-cascade-3",
    offsetClass: "-mt-6",
    visibilityClass: "flex",
    photos: [
      { src: "/cascade/barcelona.jpg", alt: "Barselona", heightClass: "h-48 sm:h-60", borderClass: "border-light-secondary-container/75" },
      { src: "/cascade/teacher_workshop.jpg", alt: "Seminer", heightClass: "h-52 sm:h-64", borderClass: "border-light-primary-container/75" },
      { src: "/cascade/paris.jpg", alt: "Sen Nehri", heightClass: "h-44 sm:h-56", borderClass: "border-light-tertiary-container/75" },
      { src: "/cascade/campus_exchange.jpg", alt: "Öğrenci Grubu", heightClass: "h-56 sm:h-72", borderClass: "border-light-secondary-container/75" },
    ],
  },
  {
    animClass: "animate-cascade-4",
    offsetClass: "-mt-16",
    visibilityClass: "hidden md:flex",
    photos: [
      { src: "/cascade/amsterdam.jpg", alt: "Amsterdam Kanalları", heightClass: "h-64", borderClass: "border-light-primary-container/75" },
      { src: "/cascade/stem_lab.jpg", alt: "Laboratuvar", heightClass: "h-56", borderClass: "border-light-tertiary-container/75" },
      { src: "/cascade/rome.jpg", alt: "Kolezyum", heightClass: "h-72", borderClass: "border-light-secondary-container/75" },
      { src: "/cascade/barcelona.jpg", alt: "Barselona Mimarisi", heightClass: "h-60", borderClass: "border-light-primary-container/75" },
    ],
  },
  {
    animClass: "animate-cascade-5",
    offsetClass: "-mt-8",
    visibilityClass: "hidden lg:flex",
    photos: [
      { src: "/cascade/teacher_workshop.jpg", alt: "Atölye", heightClass: "h-72", borderClass: "border-light-secondary-container/75" },
      { src: "/cascade/prague.jpg", alt: "Karl Köprüsü", heightClass: "h-56", borderClass: "border-light-primary-container/75" },
      { src: "/cascade/campus_exchange.jpg", alt: "Değişim Programı", heightClass: "h-64", borderClass: "border-light-tertiary-container/75" },
      { src: "/cascade/paris.jpg", alt: "Eyfel Kulesi", heightClass: "h-60", borderClass: "border-light-secondary-container/75" },
    ],
  },
  {
    animClass: "animate-cascade-6",
    offsetClass: "-mt-14",
    visibilityClass: "hidden lg:flex",
    photos: [
      { src: "/cascade/rome.jpg", alt: "Roma Akşamı", heightClass: "h-60", borderClass: "border-light-tertiary-container/75" },
      { src: "/cascade/barcelona.jpg", alt: "Barselona", heightClass: "h-72", borderClass: "border-light-primary-container/75" },
      { src: "/cascade/stem_lab.jpg", alt: "Ekip Çalışması", heightClass: "h-52", borderClass: "border-light-secondary-container/75" },
      { src: "/cascade/amsterdam.jpg", alt: "Amsterdam", heightClass: "h-64", borderClass: "border-light-tertiary-container/75" },
    ],
  },
];

type AuthView = "login" | "signup" | "reset";

export default function WelcomeLoginPage() {
  const router = useRouter();
  const { profile, updateProfile, firebaseEnabled, signInGoogle } = useErasMoveL();

  const [view, setView] = useState<AuthView>("login");
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState(profile.coordinatorEmail || "");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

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
    setStatusNote(`${resetEmail} adresine şifre yenileme bağlantısı gönderildi.`);
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden flex items-center justify-center bg-light-surface">
      {/* 1. Katman: Tam Ekran Fotoğraf Şelalesi */}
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
                      loading="eager"
                      className={`w-full ${photo.heightClass} object-cover rounded-sm vivid-photo border-2 ${photo.borderClass} shadow-sm`}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
        {/* Yumuşak optik dengeleme */}
        <div className="absolute inset-0 bg-light-surface/15" />
      </div>

      {/* 2. Katman: Yavaş Akan Dinamik Renk Bulutu */}
      <AmbientColorCloud intensity="rich" fixed={true} />

      {/* Merkez Giriş Kartı */}
      <main className="relative z-20 w-full max-w-[430px] max-h-[94dvh] px-4 flex items-center justify-center">
        <article className="w-full max-h-full overflow-y-auto bg-light-surface-container-lowest/95 backdrop-blur-md border-2 border-light-primary-container rounded-sm px-6 py-7 sm:px-8 sm:py-8 shadow-2xl flex flex-col gap-5">
          {/* Ortalanmış ErasMoveL Logosu */}
          <div className="flex flex-col items-center text-center gap-2">
            <BrandLogo size="md" showTagline={true} />
          </div>

          {view === "login" && (
            <section className="flex flex-col gap-4">
              <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface text-center">
                Erasmus+ Proje Stüdyosuna Giriş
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
                <span className="font-label text-label-lg">
                  {authBusy
                    ? "Google bağlantısı açılıyor..."
                    : firebaseEnabled
                    ? "Google ile Giriş Yap"
                    : "Google ile Giriş Yap"}
                </span>
              </button>

              {statusNote && (
                <div className="p-2.5 rounded-sm bg-light-error-container text-light-on-error-container text-body-sm">
                  {statusNote}
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-light-outline-variant" />
                <span className="text-body-sm text-light-on-surface-variant">
                  veya e-posta ile
                </span>
                <div className="h-px flex-1 bg-light-outline-variant" />
              </div>

              <form onSubmit={handleSignIn} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1.5 w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    E-posta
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
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="font-label text-label-md text-light-on-surface"
                    >
                      Şifre
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setView("reset");
                        setStatusNote(null);
                      }}
                      className="font-label text-label-sm text-light-tertiary hover:underline"
                    >
                      Şifremi unuttum
                    </button>
                  </div>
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
                      aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                      className="absolute right-1.5 inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-primary"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] mt-1 inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-light-on-primary rounded-sm border border-light-primary hover:bg-light-tertiary hover:border-light-tertiary font-label text-label-lg transition-colors"
                >
                  Giriş Yap
                </button>
              </form>

              <p className="text-center text-body-sm text-light-on-surface-variant pt-1">
                Üye değil misiniz?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setView("signup");
                    setStatusNote(null);
                  }}
                  className="font-label text-light-secondary hover:underline"
                >
                  Üye olun
                </button>
              </p>
            </section>
          )}

          {view === "signup" && (
            <section className="flex flex-col gap-4">
              <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface text-center">
                Yeni Hesap Oluştur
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
                <span className="font-label text-label-lg">Google ile Üye Ol</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-light-outline-variant" />
                <span className="text-body-sm text-light-on-surface-variant">
                  veya e-posta ile
                </span>
                <div className="h-px flex-1 bg-light-outline-variant" />
              </div>

              <form onSubmit={handleSignUp} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    Ad Soyad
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
                    E-posta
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
                    Şifre
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    className="w-full px-3 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary outline-none"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full min-h-[44px] mt-1 inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-light-on-primary rounded-sm hover:bg-light-tertiary font-label text-label-lg transition-colors"
                >
                  Üye Ol
                </button>
              </form>

              <p className="text-center text-body-sm text-light-on-surface-variant pt-1">
                Zaten hesabınız var mı?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setView("login");
                    setStatusNote(null);
                  }}
                  className="font-label text-light-secondary hover:underline"
                >
                  Giriş yapın
                </button>
              </p>
            </section>
          )}

          {view === "reset" && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h1 className="font-headline text-title-lg text-light-on-surface">
                  Şifre Sıfırlama
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setView("login");
                    setStatusNote(null);
                  }}
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  Girişe Dön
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
                  Sıfırlama Bağlantısı Gönder
                </button>
              </form>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
