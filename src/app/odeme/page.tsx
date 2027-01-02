"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Info,
  Landmark,
  Lock,
  ShieldCheck,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  MENTOR_DIRECTORY,
  MentorEngagementType,
  assignMentorToScope,
  formatFeeEur,
} from "@/lib/mentors/mentor-data";

type PaymentMethod = "card" | "transfer" | "invoice";

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const mentorId = searchParams.get("mentorId") || "";
  const scopeKey = searchParams.get("scopeKey") || "project:main";
  const scopeTitle = searchParams.get("scopeTitle") || "Erasmus+ Projesi";
  const scopeKind = searchParams.get("scopeKind") === "group" ? "group" : "project";
  const engagementType: MentorEngagementType =
    searchParams.get("type") === "hourly" ? "hourly" : "package";
  const initialNote = searchParams.get("note") || "";
  const returnTo =
    searchParams.get("returnTo") ||
    (scopeKind === "group"
      ? `/gruplar/${encodeURIComponent(scopeKey.replace(/^group:/, ""))}`
      : "/gelistirme?mode=manual");

  const mentor = useMemo(
    () => MENTOR_DIRECTORY.find((m) => m.id === mentorId) || MENTOR_DIRECTORY[0],
    [mentorId]
  );

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [hours, setHours] = useState<number>(2);
  const [scopeNote, setScopeNote] = useState(initialNote);

  // Önizleme kart alanları (asla saklanmaz veya sunucuya gönderilmez)
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");

  // Kurumsal fatura alanları
  const [instName, setInstName] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [billingEmail, setBillingEmail] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [receiptCode, setReceiptCode] = useState<string | null>(null);

  const unitFee =
    engagementType === "hourly" ? mentor.hourlyFeeEur : mentor.fullProjectFeeEur;
  const subtotalEur =
    engagementType === "hourly" ? unitFee * Math.max(1, hours) : unitFee;
  const vatEur = Math.round(subtotalEur * 0.2);
  const totalEur = subtotalEur + vatEur;

  const handleCompletePayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (paymentMethod === "card") {
      if (cardName.trim().length < 3) {
        setFormError("Lütfen kart üzerindeki ad soyadı girin (örnek test adı yazabilirsiniz).");
        return;
      }
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length < 16) {
        setFormError("Lütfen 16 haneli örnek kart numarası girin (ör: 4242 4242 4242 4242).");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setFormError("Son kullanma tarihini AA/YY biçiminde girin.");
        return;
      }
      if (cardCvc.replace(/\D/g, "").length < 3) {
        setFormError("Lütfen 3 haneli örnek güvenlik kodu (CVC) girin.");
        return;
      }
    }

    if (paymentMethod === "invoice") {
      if (!instName.trim() || !billingEmail.trim()) {
        setFormError("Kurumsal fatura için kurum adı ve e-posta adresi gereklidir.");
        return;
      }
    }

    setSubmitting(true);
    window.setTimeout(() => {
      // Kart bilgilerini hiçbir yere kaydetmeden yalnızca mentör atamasını etkinleştir
      assignMentorToScope({
        scopeKey,
        mentorId: mentor.id,
        mentorName: mentor.name,
        mentorTitle: mentor.title,
        mentorCountryIso2: mentor.countryIso2,
        engagementType,
        agreedFeeEur: subtotalEur,
        scopeNote: scopeNote.trim(),
        status: "active",
      });

      const ref = `EM-PAY-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      setReceiptCode(ref);
      setCardNumber("");
      setCardCvc("");
      setSubmitting(false);
    }, 650);
  };

  if (receiptCode) {
    return (
      <main className="w-full max-w-[760px] mx-auto px-4 py-10">
        <section className="em-glass-panel bg-white/95 border-2 border-emerald-400/80 rounded-xl p-6 sm:p-8 flex flex-col items-center text-center gap-4 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="font-headline text-headline-md text-slate-900">
            Mentör Ödemesi Onaylandı
          </h1>
          <p className="text-body-md text-slate-600 max-w-[520px]">
            <strong>{mentor.name}</strong> ({engagementType === "hourly" ? `${hours} saatlik danışmanlık` : "Tam Proje Paketi"}) <strong>{scopeTitle}</strong> {scopeKind === "group" ? "grubuna" : "projesine"} aktif mentör olarak dahil edildi.
          </p>

          <div className="w-full max-w-[440px] rounded-lg border border-slate-200 bg-slate-50 p-4 text-left flex flex-col gap-2 text-body-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">İşlem Referansı</span>
              <span className="font-mono font-bold text-slate-900">{receiptCode}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Yöntem</span>
              <span className="font-medium text-slate-800">
                {paymentMethod === "card"
                  ? "Kredi / Banka Kartı (Önizleme)"
                  : paymentMethod === "transfer"
                  ? "Havale / EFT (Önizleme)"
                  : "Kurumsal Fatura (Önizleme)"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2">
              <span className="font-semibold text-slate-700">Toplam (KDV dahil)</span>
              <span className="font-mono text-lg font-bold text-emerald-700">
                {formatFeeEur(totalEur)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push(returnTo)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-light-primary hover:bg-light-tertiary text-white font-label text-label-md transition-colors"
            >
              <span>{scopeKind === "group" ? "Proje Grubuna Dön" : "Projeye Dön"}</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="w-full max-w-[1060px] mx-auto px-4 py-6 sm:py-8 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={returnTo}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-white hover:border-light-primary text-body-sm font-label text-light-on-surface-variant hover:text-light-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Geri Dön</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-[11.5px] font-label font-medium">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Önizleme Ödeme Ekranı · Gerçek kartınızdan ücret çekilmez</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-5 items-start">
        {/* Sol: Ödeme Yöntemi ve Form */}
        <form
          onSubmit={handleCompletePayment}
          className="em-glass-panel bg-white/95 border border-light-primary-container rounded-xl p-5 sm:p-6 flex flex-col gap-5 shadow-lg"
        >
          <div>
            <h1 className="font-headline text-title-lg text-slate-900">
              Mentör Hizmet Ödemesi
            </h1>
            <p className="text-body-sm text-slate-500 mt-0.5">
              Ödeme yöntemini seçerek mentörlük hizmetini onaylayın.
            </p>
          </div>

          {/* Ödeme Yöntemi Sekmeleri */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod("card")}
              className={`p-3 rounded-lg border text-left flex items-center gap-2 transition-all ${
                paymentMethod === "card"
                  ? "border-2 border-light-primary bg-light-primary/[0.06] text-light-primary font-semibold"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span className="text-xs">Kredi / Banka Kartı</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("transfer")}
              className={`p-3 rounded-lg border text-left flex items-center gap-2 transition-all ${
                paymentMethod === "transfer"
                  ? "border-2 border-light-primary bg-light-primary/[0.06] text-light-primary font-semibold"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              <Landmark className="w-4 h-4 shrink-0" />
              <span className="text-xs">Havale / EFT</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("invoice")}
              className={`p-3 rounded-lg border text-left flex items-center gap-2 transition-all ${
                paymentMethod === "invoice"
                  ? "border-2 border-light-primary bg-light-primary/[0.06] text-light-primary font-semibold"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              <Building2 className="w-4 h-4 shrink-0" />
              <span className="text-xs">Kurumsal Fatura</span>
            </button>
          </div>

          {paymentMethod === "card" && (
            <div className="flex flex-col gap-3.5">
              {/* Görsel Kart Önizlemesi */}
              <div className="rounded-xl p-4 sm:p-5 bg-gradient-to-br from-[#2B1D52] via-[#5B21B6] to-[#00899A] text-white shadow-md flex flex-col gap-4">
                <div className="flex items-center justify-between text-[11px] opacity-85">
                  <span className="font-mono uppercase tracking-wider">ErasMoveL Pay · Önizleme</span>
                  <Lock className="w-4 h-4" />
                </div>
                <div className="font-mono text-lg sm:text-xl tracking-widest">
                  {cardNumber || "4242 4242 4242 4242"}
                </div>
                <div className="flex items-end justify-between text-xs">
                  <div className="flex flex-col">
                    <span className="text-[10px] opacity-70 uppercase">Kart Sahibi</span>
                    <span className="font-semibold tracking-wide uppercase">
                      {cardName || "AD SOYAD"}
                    </span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-[10px] opacity-70 uppercase">SKT</span>
                    <span className="font-mono font-semibold">{cardExpiry || "12/28"}</span>
                  </div>
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-label text-slate-700">Kart Üzerindeki Ad Soyad</span>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Örn: Ahmet Yılmaz"
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-label text-slate-700">
                  Örnek Kart Numarası <span className="text-slate-400 font-normal">(Gerçek kart girmeyin)</span>
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                  placeholder="4242 4242 4242 4242"
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-label text-slate-700">Son Kullanma (AA/YY)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                    placeholder="12/28"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-label text-slate-700">CVC</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="123"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                  />
                </label>
              </div>
            </div>
          )}

          {paymentMethod === "transfer" && (
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col gap-2 text-body-sm">
              <strong className="text-slate-900">Örnek Havale / EFT Talimatı</strong>
              <p className="text-slate-600 text-xs">
                Bu ekran önizleme modundadır. Gerçek ödeme entegrasyonu aktif edildiğinde IBAN bilgileri burada listelenir.
              </p>
              <div className="p-3 rounded bg-white border border-slate-200 font-mono text-xs flex flex-col gap-1">
                <span>Alıcı: ErasMoveL Mentörlük Hizmetleri (Örnek)</span>
                <span>IBAN: TR00 0000 0000 0000 0000 0000 00</span>
                <span>Açıklama: {mentor.id.toUpperCase()}</span>
              </div>
            </div>
          )}

          {paymentMethod === "invoice" && (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-label text-slate-700">Kurum / Okul Adı</span>
                <input
                  type="text"
                  value={instName}
                  onChange={(e) => setInstName(e.target.value)}
                  placeholder="Örn: Atatürk Anadolu Lisesi"
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:border-light-primary"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-label text-slate-700">Vergi No / OID</span>
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="İsteğe bağlı"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm outline-none focus:border-light-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-label text-slate-700">Fatura E-posta</span>
                  <input
                    type="email"
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    placeholder="muhasebe@kurum.edu.tr"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:border-light-primary"
                  />
                </label>
              </div>
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="text-xs font-label text-slate-700">Mentöre Kısa Not (İsteğe bağlı)</span>
            <textarea
              rows={2}
              value={scopeNote}
              onChange={(e) => setScopeNote(e.target.value)}
              placeholder="Hangi aşamalarda destek beklediğinizi kısaca belirtin..."
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs outline-none focus:border-light-primary resize-none"
            />
          </label>

          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary hover:bg-light-tertiary disabled:opacity-60 text-white font-label text-label-md shadow-md transition-colors"
          >
            <Lock className="w-4 h-4" />
            <span>
              {submitting
                ? "Ödeme işleniyor..."
                : `${formatFeeEur(totalEur)} Ödemeyi Tamamla`}
            </span>
          </button>
        </form>

        {/* Sağ: Sipariş Özeti */}
        <aside className="em-glass-panel bg-white/95 border border-slate-200 rounded-xl p-5 flex flex-col gap-4 shadow-md sticky top-24">
          <h2 className="font-headline text-title-md text-slate-900 border-b border-slate-200 pb-2">
            Sipariş Özeti
          </h2>

          <div className="flex items-start gap-3">
            <div
              className="w-12 h-12 rounded-xl text-white font-bold flex items-center justify-center shrink-0"
              style={{ backgroundColor: mentor.avatarColor }}
            >
              {getInitials(mentor.name)}
            </div>
            <div className="min-w-0">
              <strong className="text-sm text-slate-900 block truncate">
                {mentor.name}
              </strong>
              <span className="text-xs text-slate-500 block">{mentor.title}</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 mt-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {mentor.satisfactionScore.toFixed(1)} ({mentor.reviewCount})
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex flex-col gap-1 text-xs">
            <span className="text-slate-500">
              {scopeKind === "group" ? "Proje Grubu" : "Proje"}
            </span>
            <strong className="text-slate-900">{scopeTitle}</strong>
            <span className="text-light-primary font-semibold mt-1">
              {engagementType === "hourly"
                ? "Saatlik Danışmanlık"
                : "Tam Proje Mentörlük Paketi"}
            </span>
          </div>

          {engagementType === "hourly" && (
            <div className="flex items-center justify-between text-xs border border-slate-200 rounded-lg p-2.5">
              <span className="font-label text-slate-700">Saat Sayısı</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHours((h) => Math.max(1, h - 1))}
                  className="w-7 h-7 rounded border border-slate-300 bg-white font-bold hover:border-light-primary"
                >
                  -
                </button>
                <span className="font-mono font-bold w-6 text-center">{hours}</span>
                <button
                  type="button"
                  onClick={() => setHours((h) => Math.min(20, h + 1))}
                  className="w-7 h-7 rounded border border-slate-300 bg-white font-bold hover:border-light-primary"
                >
                  +
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 text-sm border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between text-slate-600">
              <span>Ara Toplam</span>
              <span className="font-mono">{formatFeeEur(subtotalEur)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>KDV (%20)</span>
              <span className="font-mono">{formatFeeEur(vatEur)}</span>
            </div>
            <div className="flex items-center justify-between font-bold text-slate-900 border-t border-slate-200 pt-2 text-base">
              <span>Toplam</span>
              <span className="font-mono text-light-primary">
                {formatFeeEur(totalEur)}
              </span>
            </div>
          </div>

          <ul className="flex flex-col gap-1.5 text-[11.5px] text-slate-600 border-t border-slate-200 pt-3">
            {mentor.servicesIncluded.slice(0, 4).map((s) => (
              <li key={s} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{s}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Önizleme modu · Gerçek kart bilgisi işlenmez ve saklanmaz.</span>
          </div>
        </aside>
      </div>
    </main>
  );
}

export default function PaymentPage() {
  return (
    <AppShell pageBadge="MENTÖR ÖDEME">
      <Suspense
        fallback={
          <div className="max-w-[960px] mx-auto p-10 text-center text-body-sm text-light-on-surface-variant">
            Ödeme ekranı yükleniyor...
          </div>
        }
      >
        <CheckoutContent />
      </Suspense>
    </AppShell>
  );
}
