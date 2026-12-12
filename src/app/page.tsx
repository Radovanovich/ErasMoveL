"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AmbientColorCloud } from "@/components/brand/AmbientColorCloud";
import { useErasMoveL } from "@/context/ErasMoveLContext";

/**
 * ZIP referansında (giri_ekran_elale_tasar_m_eurocraft, tablet ve mobil) kullanılan
 * 6 sütunlu fotoğraf şeridi yerleşimi. Görseller /public/cascade altına yerel olarak
 * önbelleklenmiştir; kaynak ve lisans belirsizliği docs/ASSET_PROVENANCE.md'de belgelenir.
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
      { src: "/cascade/paris.jpg", alt: "Paris kültürel miras durağı", heightClass: "h-44 sm:h-56", borderClass: "border-light-primary-container/70" },
      { src: "/cascade/stem_lab.jpg", alt: "Öğrenci STEM laboratuvarı", heightClass: "h-56 sm:h-72", borderClass: "border-light-secondary-container/70" },
      { src: "/cascade/prague.jpg", alt: "Prag Karl Köprüsü", heightClass: "h-40 sm:h-48", borderClass: "border-light-tertiary-container/70" },
      { src: "/cascade/teacher_workshop.jpg", alt: "Öğretmen eğitimi atölyesi", heightClass: "h-52 sm:h-64", borderClass: "border-light-primary-container/70" },
    ],
  },
  {
    animClass: "animate-cascade-2",
    offsetClass: "-mt-10",
    visibilityClass: "flex",
    photos: [
      { src: "/cascade/campus_exchange.jpg", alt: "Kampüste öğrenci değişimi", heightClass: "h-56 sm:h-72", borderClass: "border-light-tertiary-container/70" },
      { src: "/cascade/rome.jpg", alt: "Roma tarihî meydan", heightClass: "h-44 sm:h-52", borderClass: "border-light-secondary-container/70" },
      { src: "/cascade/amsterdam.jpg", alt: "Amsterdam kanalları", heightClass: "h-52 sm:h-64", borderClass: "border-light-primary-container/70" },
      { src: "/cascade/stem_lab.jpg", alt: "Erasmus+ proje çalışması", heightClass: "h-44 sm:h-56", borderClass: "border-light-tertiary-container/70" },
    ],
  },
  {
    animClass: "animate-cascade-3",
    offsetClass: "-mt-6",
    visibilityClass: "flex",
    photos: [
      { src: "/cascade/barcelona.jpg", alt: "Barselona kültür durağı", heightClass: "h-48 sm:h-60", borderClass: "border-light-secondary-container/70" },
      { src: "/cascade/teacher_workshop.jpg", alt: "Eğitimciler semineri", heightClass: "h-52 sm:h-64", borderClass: "border-light-primary-container/70" },
      { src: "/cascade/paris.jpg", alt: "Paris Sen Nehri", heightClass: "h-44 sm:h-56", borderClass: "border-light-tertiary-container/70" },
      { src: "/cascade/campus_exchange.jpg", alt: "Uluslararası öğrenci grubu", heightClass: "h-56 sm:h-72", borderClass: "border-light-secondary-container/70" },
    ],
  },
  {
    animClass: "animate-cascade-4",
    offsetClass: "-mt-16",
    visibilityClass: "hidden md:flex",
    photos: [
      { src: "/cascade/amsterdam.jpg", alt: "Amsterdam tarihi evler", heightClass: "h-64", borderClass: "border-light-primary-container/70" },
      { src: "/cascade/stem_lab.jpg", alt: "Öğrenci laboratuvar çalışması", heightClass: "h-56", borderClass: "border-light-tertiary-container/70" },
      { src: "/cascade/rome.jpg", alt: "Roma antik meydan", heightClass: "h-72", borderClass: "border-light-secondary-container/70" },
      { src: "/cascade/barcelona.jpg", alt: "Barselona mimarisi", heightClass: "h-60", borderClass: "border-light-primary-container/70" },
    ],
  },
  {
    animClass: "animate-cascade-5",
    offsetClass: "-mt-8",
    visibilityClass: "hidden lg:flex",
    photos: [
      { src: "/cascade/teacher_workshop.jpg", alt: "Öğretmen çalıştayı", heightClass: "h-72", borderClass: "border-light-secondary-container/70" },
      { src: "/cascade/prague.jpg", alt: "Prag manzarası", heightClass: "h-56", borderClass: "border-light-primary-container/70" },
      { src: "/cascade/campus_exchange.jpg", alt: "Öğrenci değişim programı", heightClass: "h-64", borderClass: "border-light-tertiary-container/70" },
      { src: "/cascade/paris.jpg", alt: "Paris sokakları", heightClass: "h-60", borderClass: "border-light-secondary-container/70" },
    ],
  },
  {
    animClass: "animate-cascade-6",
    offsetClass: "-mt-14",
    visibilityClass: "hidden lg:flex",
    photos: [
      { src: "/cascade/rome.jpg", alt: "Roma gün batımı", heightClass: "h-60", borderClass: "border-light-tertiary-container/70" },
      { src: "/cascade/barcelona.jpg", alt: "Barselona caddesi", heightClass: "h-72", borderClass: "border-light-primary-container/70" },
      { src: "/cascade/stem_lab.jpg", alt: "Eğitim süreci", heightClass: "h-52", borderClass: "border-light-secondary-container/70" },
      { src: "/cascade/amsterdam.jpg", alt: "Amsterdam köprüleri", heightClass: "h-64", borderClass: "border-light-tertiary-container/70" },
    ],
  },
];

type AuthTab = "login" | "register" | "reset" | "programs";

export default function WelcomeLoginPage() {
  const router = useRouter();
  const {
    locale,
    setLocale,
    profile,
    updateProfile,
    firebaseEnabled,
    signInGoogle,
  } = useErasMoveL();

  const [tab, setTab] = useState<AuthTab>("login");
  const [showPassword, setShowPassword] = useState(false);

  // Giriş alanları
  const [email, setEmail] = useState(profile.coordinatorEmail);
  const [password, setPassword] = useState("••••••••••••");
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Kurum kaydı alanları
  const [regOrg, setRegOrg] = useState("");
  const [regOid, setRegOid] = useState("");
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");

  // Şifre sıfırlama alanı
  const [resetEmail, setResetEmail] = useState("");

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      updateProfile({ coordinatorEmail: email.trim() });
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

  const handleInstitutionSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (regOrg.trim() && regName.trim() && regEmail.trim()) {
      updateProfile({
        institutionName: regOrg.trim(),
        oid: regOid.trim().toUpperCase() || "E10293847",
        coordinatorName: regName.trim(),
        coordinatorEmail: regEmail.trim(),
        onboardingCompleted: false,
      });
      router.push("/kurulum");
    }
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNote(
      `${resetEmail} adresine şifre yenileme yönergesi kuyruğa alındı (demo oturumu).`
    );
  };

  return (
    /* Normal ekran boyutlarında sayfanın kendisinde dikey kaydırma yoktur: h-dvh overflow-hidden */
    <div className="relative h-dvh w-full overflow-hidden flex flex-col justify-between bg-light-surface">
      {/* 1. Katman: Şelale Fotoğraf Şeridi (Mobil 3, Tablet 4, Masaüstü 6 Sütun) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5 sm:gap-3 w-full px-1.5 sm:px-3 items-start opacity-90">
          {CASCADE_COLUMNS.map((col, idx) => (
            <div
              key={idx}
              className={`${col.visibilityClass} flex-col ${col.offsetClass} ${col.animClass}`}
            >
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  className="flex flex-col gap-1.5 sm:gap-3 pb-1.5 sm:pb-3"
                >
                  {col.photos.map((photo, pIdx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${dup}-${pIdx}`}
                      src={photo.src}
                      alt={photo.alt}
                      loading="eager"
                      className={`w-full ${photo.heightClass} object-cover rounded-sm vivid-photo border-2 ${photo.borderClass}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
        {/* İçerik okunabilirliği için hafif optik perdeleme (efekti kapatmaz) */}
        <div className="absolute inset-0 bg-light-surface/35" />
      </div>

      {/* 2. Katman: Yavaş Akan Dinamik Renk Bulutu (Şelale üzerinde, giriş kartının arkasında) */}
      <AmbientColorCloud intensity="rich" fixed={true} />

      {/* Üst İnce Durum Çubuğu */}
      <header className="relative z-20 w-full px-3 sm:px-6 py-2 bg-light-surface-container-lowest/90 backdrop-blur-md border-b-2 border-light-primary-container flex items-center justify-between gap-2 shrink-0">
        <BrandLogo size="sm" showTagline={true} />

        <div className="flex items-center gap-2">
          <Link
            href="/harita"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary text-light-on-surface font-label text-label-sm transition-colors"
          >
            <span>Avrupa Haritası</span>
          </Link>
          <Link
            href="/kaynaklar"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary text-light-on-surface font-label text-label-sm transition-colors"
          >
            <span>2026 Çağrı Rehberi</span>
          </Link>
          <div
            role="group"
            aria-label="Dil Seçimi"
            className="inline-flex items-center rounded-sm border border-light-outline-variant bg-light-surface-container-low p-0.5 font-mono text-mono-sm"
          >
            <button
              type="button"
              onClick={() => setLocale("TR")}
              aria-pressed={locale === "TR"}
              className={`px-2 py-0.5 rounded-sm ${
                locale === "TR"
                  ? "bg-light-primary text-light-on-primary font-bold"
                  : "text-light-on-surface-variant"
              }`}
            >
              TR
            </button>
            <button
              type="button"
              onClick={() => setLocale("EN")}
              aria-pressed={locale === "EN"}
              className={`px-2 py-0.5 rounded-sm ${
                locale === "EN"
                  ? "bg-light-primary text-light-on-primary font-bold"
                  : "text-light-on-surface-variant"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* Merkez Giriş / Kayıt Kartı (Küçük dikey ekranlarda yalnızca kart içi kontrollü kayar, sayfa kaymaz) */}
      <main className="relative z-20 flex-1 min-h-0 w-full flex items-center justify-center px-3 py-2 sm:p-4">
        <article className="w-full max-w-[440px] md:max-w-[470px] max-h-full overflow-y-auto bg-light-surface-container-lowest/95 backdrop-blur-md border-2 border-light-primary-container rounded-sm p-4 sm:p-6 shadow-xl flex flex-col gap-3.5 sm:gap-4">
          {/* Kart Üst Marka Başlığı */}
          <div className="flex items-center justify-between gap-2">
            <BrandLogo size="md" showTagline={true} />
            <span className="font-mono text-mono-sm text-light-on-secondary-container bg-light-secondary-container px-2 py-0.5 rounded-sm shrink-0">
              ERASMUS+ 2026
            </span>
          </div>

          {/* Sekme Seçici (Mobil/Tablet/Masaüstü uyumlu dokunmatik hedefler) */}
          <nav
            aria-label="Karşılama Bölümleri"
            className="grid grid-cols-3 gap-1 p-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant"
          >
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setStatusNote(null);
              }}
              aria-pressed={tab === "login"}
              className={`min-h-[36px] px-2 py-1 rounded-sm font-label text-label-sm transition-colors ${
                tab === "login"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface hover:bg-light-surface-container"
              }`}
            >
              {locale === "TR" ? "Giriş Yap" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setStatusNote(null);
              }}
              aria-pressed={tab === "register"}
              className={`min-h-[36px] px-2 py-1 rounded-sm font-label text-label-sm transition-colors ${
                tab === "register"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface hover:bg-light-surface-container"
              }`}
            >
              {locale === "TR" ? "Kurum Kaydı" : "Register Org"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("programs");
                setStatusNote(null);
              }}
              aria-pressed={tab === "programs"}
              className={`min-h-[36px] px-2 py-1 rounded-sm font-label text-label-sm transition-colors ${
                tab === "programs"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface hover:bg-light-surface-container"
              }`}
            >
              {locale === "TR" ? "Eylemler" : "Key Actions"}
            </button>
          </nav>

          {/* SEKME 1: Giriş Yap */}
          {tab === "login" && (
            <section className="flex flex-col gap-3">
              <div>
                <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface">
                  {locale === "TR"
                    ? "ErasMoveL Proje Stüdyosuna Giriş"
                    : "Sign in to ErasMoveL Project Studio"}
                </h1>
                <p className="text-body-sm text-light-on-surface-variant mt-0.5">
                  {locale === "TR"
                    ? "Doğrulanmış çağrı kurallarıyla başvuru hazırlık taslağınızı oluşturun ve Avrupa ortaklarıyla eşleşin."
                    : "Draft rule-checked Erasmus+ preparation files and connect with European partner institutions."}
                </p>
              </div>

              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleEntry}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-light-surface-container-lowest text-light-on-surface rounded-sm border border-light-primary-container hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary transition-colors disabled:opacity-60"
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
                    ? locale === "TR"
                      ? "Google ile Giriş Yap / Üye Ol"
                      : "Sign in / Sign up with Google"
                    : locale === "TR"
                    ? "Google ile Giriş Yap (Yerel Demo Modu)"
                    : "Sign in with Google (Local Demo Mode)"}
                </span>
              </button>

              {statusNote && (
                <div className="p-2 rounded-sm bg-light-error-container text-light-on-error-container text-body-sm">
                  {statusNote}
                </div>
              )}

              <div className="flex items-center gap-2">
                <div className="h-px flex-1 bg-light-outline-variant" />
                <span className="text-body-sm text-light-on-surface-variant">
                  {locale === "TR" ? "veya e-posta ile" : "or via email"}
                </span>
                <div className="h-px flex-1 bg-light-outline-variant" />
              </div>

              <form onSubmit={handleSignIn} className="flex flex-col gap-2.5">
                <label className="flex flex-col gap-1 w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    {locale === "TR" ? "Kurumsal E-posta" : "Institutional Email"}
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
                      className="w-full pl-9 pr-3 py-2 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                </label>

                <div className="flex flex-col gap-1 w-full">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="font-label text-label-md text-light-on-surface"
                    >
                      {locale === "TR" ? "Şifre" : "Password"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setTab("reset")}
                      className="font-label text-label-md text-light-tertiary hover:underline"
                    >
                      {locale === "TR" ? "Şifremi unuttum" : "Forgot password"}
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
                      className="w-full pl-9 pr-10 py-2 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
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
                  className="w-full min-h-[42px] mt-0.5 inline-flex items-center justify-center gap-2 px-5 py-2 bg-light-primary text-light-on-primary rounded-sm border border-light-primary hover:bg-light-tertiary hover:border-light-tertiary font-label text-label-lg transition-colors"
                >
                  <span>{locale === "TR" ? "Stüdyoya Giriş Yap" : "Enter Studio"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between text-body-sm">
                <span className="text-light-on-surface-variant">
                  {locale === "TR" ? "Yeni kurum musunuz?" : "New institution?"}
                </span>
                <button
                  type="button"
                  onClick={() => setTab("register")}
                  className="font-label text-label-md text-light-secondary hover:underline"
                >
                  {locale === "TR"
                    ? "OID koduyla kurum profili açın"
                    : "Set up institution profile"}
                </button>
              </div>
            </section>
          )}

          {/* SEKME 2: Kurum Kaydı & İlk Kurulum Geçişi */}
          {tab === "register" && (
            <section className="flex flex-col gap-2.5">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface">
                  Kurum &amp; Koordinatör Kaydı
                </h2>
                <p className="text-body-sm text-light-on-surface-variant">
                  Kurum OID (Organisation ID) kodunuzla proje çalışma alanınızı başlatın.
                </p>
              </div>

              <form onSubmit={handleInstitutionSignup} className="flex flex-col gap-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Kurum Adı
                    </span>
                    <input
                      type="text"
                      required
                      value={regOrg}
                      onChange={(e) => setRegOrg(e.target.value)}
                      placeholder="Örn. İzmir Fen Lisesi"
                      className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm focus:border-light-primary outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      OID Kodu (E + 8 rakam)
                    </span>
                    <input
                      type="text"
                      required
                      value={regOid}
                      onChange={(e) => setRegOid(e.target.value)}
                      placeholder="E10293847"
                      className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm focus:border-light-primary outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Koordinatör Ad Soyad
                    </span>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Ayşe Kaya"
                      className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm focus:border-light-primary outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Kurumsal E-posta
                    </span>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="proje@okul.meb.k12.tr"
                      className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm focus:border-light-primary outline-none"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[40px] mt-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-tertiary transition-colors"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Kurum Kurulumuna Devam Et</span>
                </button>
              </form>
            </section>
          )}

          {/* SEKME 3: Şifre Sıfırlama */}
          {tab === "reset" && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-light-on-surface">
                  Şifre Sıfırlama
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("login")}
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  Girişe Dön
                </button>
              </div>
              <p className="text-body-sm text-light-on-surface-variant">
                Kayıtlı kurumsal e-posta adresinizi girin; yenileme bağlantısı iletilsin.
              </p>
              <form onSubmit={handleResetSubmit} className="flex flex-col gap-2.5">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="ad.soyad@kurum.edu.tr"
                  className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:border-light-primary outline-none"
                />
                {statusNote && (
                  <div className="p-2 rounded-sm bg-light-secondary-container text-light-on-secondary-container text-body-sm">
                    {statusNote}
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full min-h-[40px] px-4 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg"
                >
                  Sıfırlama Bağlantısı Gönder
                </button>
              </form>
            </section>
          )}

          {/* SEKME 4: Desteklenen Erasmus+ Eylemleri Özeti */}
          {tab === "programs" && (
            <section className="flex flex-col gap-2">
              <div className="p-2.5 rounded-sm border border-light-primary-container bg-light-surface-container-low flex flex-col gap-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-primary font-bold">
                    KA122-SCH
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">
                    6–18 Ay · Birim Maliyet
                  </span>
                </div>
                <span className="font-label text-label-md text-light-on-surface">
                  Okul Eğitimi Kısa Dönemli Hareketlilik
                </span>
                <p className="text-body-sm text-light-on-surface-variant">
                  Tek başvuru sahibi okul + yurt dışı ev sahibi kurumlar; azami 30 katılımcı.
                </p>
              </div>

              <div className="p-2.5 rounded-sm border border-light-secondary-container bg-light-surface-container-low flex flex-col gap-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-secondary font-bold">
                    KA210-SCH / KA210-YOU
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">
                    6–24 Ay · 30k / 60k EUR
                  </span>
                </div>
                <span className="font-label text-label-md text-light-on-surface">
                  Küçük Ölçekli Ortaklıklar (Okul &amp; Gençlik)
                </span>
                <p className="text-body-sm text-light-on-surface-variant">
                  En az 2 farklı Program Ülkesinden 2 kurum; sabit götürü hibe modeli.
                </p>
              </div>

              <div className="p-2.5 rounded-sm border border-light-tertiary-container bg-light-surface-container-low flex flex-col gap-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-tertiary font-bold">
                    KA220-SCH
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">
                    12–36 Ay · 120k / 250k / 400k EUR
                  </span>
                </div>
                <span className="font-label text-label-md text-light-on-surface">
                  Okul Eğitiminde İş Birliği Ortaklıkları
                </span>
                <p className="text-body-sm text-light-on-surface-variant">
                  En az 3 farklı Program Ülkesinden 3 kurum; iş paketi (WP) tabanlı kurgu.
                </p>
              </div>
            </section>
          )}
        </article>
      </main>

      {/* Alt Şeffaflık & Hızlı Bağlantı Çubuğu */}
      <footer className="relative z-20 w-full px-3 sm:px-6 py-1.5 bg-light-surface-container-lowest/90 backdrop-blur-md border-t border-light-primary-container flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant shrink-0">
        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-body-sm">
          <ShieldCheck className="w-3.5 h-3.5 text-light-primary shrink-0" />
          <span>
            ErasMoveL başvuru hazırlık yardımcısıdır; hibe veya kabul garantisi vermez.
          </span>
        </span>
        <div className="flex items-center gap-3 text-[11px] sm:text-label-sm font-label">
          <Link href="/yardim" className="inline-flex items-center gap-1 hover:text-light-primary">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Yardım &amp; SSS</span>
          </Link>
          <Link href="/yasal" className="hover:text-light-primary">
            Gizlilik &amp; Görsel Kaynakçası
          </Link>
        </div>
      </footer>
    </div>
  );
}
