"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";

const FALLBACK_ORIGIN = "https://erasmovel.vercel.app";

const DEFAULT_MESSAGE =
  "ErasMoveL ile Erasmus+ projelerini yapay zekâ ve ekip arkadaşlarınla 10 resmi adımda birlikte hazırla! Hemen katıl:";

const EMAIL_SUBJECT = "ErasMoveL Daveti — Erasmus+ Projelerini Birlikte Hazırlayalım";

export interface InviteFriendsModalProps {
  open: boolean;
  onClose: () => void;
  inviterName?: string;
  institutionName?: string;
}

type LinkMode = "personal" | "general";

function toSafeInviteSlug(raw?: string): string {
  if (!raw) return "";
  const map: Record<string, string> = {
    ç: "c",
    Ç: "c",
    ğ: "g",
    Ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    Ö: "o",
    ş: "s",
    Ş: "s",
    ü: "u",
    Ü: "u",
  };
  const ascii = raw
    .trim()
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .toLowerCase();

  return ascii
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .replace(/-+$/g, "");
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted clipboard contexts.
    }
  }

  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);

  try {
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export function InviteFriendsModal({
  open,
  onClose,
  inviterName,
  institutionName,
}: InviteFriendsModalProps) {
  const [mounted, setMounted] = useState(false);
  const [origin, setOrigin] = useState(FALLBACK_ORIGIN);
  const [canNativeShare, setCanNativeShare] = useState(false);

  const personalSlug = useMemo(
    () => toSafeInviteSlug(inviterName) || toSafeInviteSlug(institutionName),
    [inviterName, institutionName]
  );

  const [linkMode, setLinkMode] = useState<LinkMode>(
    personalSlug ? "personal" : "general"
  );
  const [customMessage, setCustomMessage] = useState(DEFAULT_MESSAGE);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [shareHint, setShareHint] = useState<string | null>(null);

  const linkTimerRef = useRef<number | null>(null);
  const messageTimerRef = useRef<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined" && window.location?.origin) {
      setOrigin(window.location.origin);
    }
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      setCanNativeShare(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setCopyError(null);
    setShareHint(null);
    setLinkMode(personalSlug ? "personal" : "general");

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, personalSlug]);

  useEffect(() => {
    return () => {
      if (linkTimerRef.current !== null) window.clearTimeout(linkTimerRef.current);
      if (messageTimerRef.current !== null)
        window.clearTimeout(messageTimerRef.current);
    };
  }, []);

  const inviteUrl = useMemo(() => {
    if (linkMode === "personal" && personalSlug) {
      return `${origin}/?invite=${encodeURIComponent(personalSlug)}`;
    }
    return origin;
  }, [origin, linkMode, personalSlug]);

  const trimmedMessage = customMessage.trim() || DEFAULT_MESSAGE;
  const fullMessage = useMemo(
    () => `${trimmedMessage}\n${inviteUrl}`,
    [trimmedMessage, inviteUrl]
  );

  const whatsappHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(fullMessage)}`,
    [fullMessage]
  );
  const telegramHref = useMemo(
    () =>
      `https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(trimmedMessage)}`,
    [inviteUrl, trimmedMessage]
  );
  const emailHref = useMemo(
    () =>
      `mailto:?subject=${encodeURIComponent(EMAIL_SUBJECT)}&body=${encodeURIComponent(fullMessage)}`,
    [fullMessage]
  );
  const smsHref = useMemo(
    () => `sms:?body=${encodeURIComponent(fullMessage)}`,
    [fullMessage]
  );

  const handleCopyLink = useCallback(async () => {
    setCopyError(null);
    const ok = await copyTextSafe(inviteUrl);
    if (ok) {
      setCopiedLink(true);
      if (linkTimerRef.current !== null) window.clearTimeout(linkTimerRef.current);
      linkTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2200);
    } else {
      setCopyError(
        "Bağlantı otomatik kopyalanamadı. Lütfen adres alanını seçip manuel kopyalayın."
      );
    }
  }, [inviteUrl]);

  const handleCopyMessage = useCallback(async () => {
    setCopyError(null);
    const ok = await copyTextSafe(fullMessage);
    if (ok) {
      setCopiedMessage(true);
      if (messageTimerRef.current !== null)
        window.clearTimeout(messageTimerRef.current);
      messageTimerRef.current = window.setTimeout(
        () => setCopiedMessage(false),
        2200
      );
    } else {
      setCopyError(
        "Mesaj otomatik kopyalanamadı. Lütfen metin alanını seçip manuel kopyalayın."
      );
    }
  }, [fullMessage]);

  const handleNativeShare = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      typeof navigator.share !== "function"
    ) {
      return;
    }
    setShareHint(null);
    try {
      await navigator.share({
        title: "ErasMoveL — Erasmus+ Proje Asistanı",
        text: trimmedMessage,
        url: inviteUrl,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setShareHint("Sistem paylaşım menüsü açılamadı. Yukarıdaki kanalları kullanabilirsiniz.");
    }
  }, [trimmedMessage, inviteUrl]);

  if (!open || !mounted) return null;

  const isDefaultMessage = customMessage.trim() === DEFAULT_MESSAGE;

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-light-inverse-surface/45 backdrop-blur-md"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-friends-modal-title"
        aria-describedby="invite-friends-modal-desc"
        className="em-glass-panel relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-lg"
      >
        <div aria-hidden="true" className="em-prism-bar w-full h-1" />

        {/* Başlık */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-light-primary-container/35">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-gradient-to-br from-light-primary to-light-secondary text-white flex items-center justify-center shrink-0 shadow-md">
              <UserPlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="invite-friends-modal-title"
                className="font-headline text-title-lg text-light-on-surface flex items-center gap-1.5"
              >
                <span>Arkadaşlarını Davet Et</span>
                <Sparkles
                  className="w-4 h-4 text-light-secondary shrink-0"
                  aria-hidden="true"
                />
              </h2>
              <p
                id="invite-friends-modal-desc"
                className="text-body-sm text-light-on-surface-variant mt-0.5"
              >
                Meslektaşlarını ve proje ortaklarını ErasMoveL&apos;e davet et;
                bağlantıyı kopyala ya da favori uygulamanla doğrudan gönder.
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-light-outline-variant/70 bg-white/80 text-light-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Gövde */}
        <div className="px-5 py-4 flex flex-col gap-4">
          {/* Bağlantı Türü Seçici */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Davet Bağlantısı Türü
            </span>
            <div
              role="radiogroup"
              aria-label="Davet Bağlantısı Türü"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2"
            >
              <button
                type="button"
                role="radio"
                aria-checked={linkMode === "general"}
                onClick={() => setLinkMode("general")}
                className={`flex items-center gap-2 px-3 py-2 rounded-md border text-left transition-all ${
                  linkMode === "general"
                    ? "bg-light-primary-container/25 border-light-primary text-light-on-primary-container shadow-sm"
                    : "bg-white/75 border-light-outline-variant/70 text-light-on-surface hover:border-light-primary/60"
                }`}
              >
                <Users
                  className={`w-4 h-4 shrink-0 ${
                    linkMode === "general"
                      ? "text-light-primary"
                      : "text-light-on-surface-variant"
                  }`}
                  aria-hidden="true"
                />
                <span className="flex flex-col min-w-0">
                  <span className="font-label text-label-md truncate">
                    Genel Platform Bağlantısı
                  </span>
                  <span className="text-[11px] text-light-on-surface-variant truncate">
                    Sade ana sayfa adresi
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={linkMode === "personal"}
                onClick={() => setLinkMode("personal")}
                className={`flex items-center gap-2 px-3 py-2 rounded-md border text-left transition-all ${
                  linkMode === "personal"
                    ? "bg-light-secondary-container/30 border-light-secondary text-light-on-secondary-container shadow-sm"
                    : "bg-white/75 border-light-outline-variant/70 text-light-on-surface hover:border-light-secondary/60"
                }`}
              >
                <Link2
                  className={`w-4 h-4 shrink-0 ${
                    linkMode === "personal"
                      ? "text-light-secondary"
                      : "text-light-on-surface-variant"
                  }`}
                  aria-hidden="true"
                />
                <span className="flex flex-col min-w-0">
                  <span className="font-label text-label-md truncate">
                    Kişisel Davet Bağlantısı
                  </span>
                  <span className="text-[11px] text-light-on-surface-variant truncate">
                    {personalSlug
                      ? `?invite=${personalSlug}`
                      : "Profil adı eklenince özelleşir"}
                  </span>
                </span>
              </button>
            </div>
          </div>

          {/* Kopyalanabilir URL Kutusu */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-md border border-light-outline-variant/80 bg-white/90 min-w-0">
              <Link2
                className="w-4 h-4 text-light-primary shrink-0"
                aria-hidden="true"
              />
              <input
                type="text"
                readOnly
                value={inviteUrl}
                aria-label="Davet bağlantısı"
                onFocus={(e) => e.currentTarget.select()}
                className="w-full bg-transparent font-mono text-mono-sm text-light-on-surface outline-none truncate"
              />
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md font-label text-label-md whitespace-nowrap shrink-0 transition-all ${
                copiedLink
                  ? "bg-emerald-600 text-white border border-emerald-700 shadow-sm"
                  : "em-btn-primary"
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Bağlantıyı Kopyala</span>
                </>
              )}
            </button>
          </div>

          {/* Düzenlenebilir Davet Mesajı */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="invite-message-textarea"
                className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant"
              >
                Davet Mesajı (Düzenlenebilir)
              </label>
              <div className="flex items-center gap-2">
                {!isDefaultMessage && (
                  <button
                    type="button"
                    onClick={() => setCustomMessage(DEFAULT_MESSAGE)}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Varsayılan</span>
                  </button>
                )}
                <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                  {fullMessage.length} karakter
                </span>
              </div>
            </div>

            <textarea
              id="invite-message-textarea"
              rows={3}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder={DEFAULT_MESSAGE}
              className="w-full rounded-md border border-light-outline-variant/85 bg-white/90 focus:bg-white px-3 py-2.5 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none resize-y"
            />

            {/* Canlı Önizleme + Mesajı Kopyala */}
            <div className="rounded-md bg-light-surface-container-low/90 border border-light-primary-container/40 px-3 py-2 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[11px] uppercase tracking-wider text-light-primary">
                  Gönderilecek Tam Metin Önizlemesi
                </span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-label-sm transition-all ${
                    copiedMessage
                      ? "bg-emerald-600 text-white"
                      : "em-btn-subtle"
                  }`}
                >
                  {copiedMessage ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mesaj Kopyalandı!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mesajı Kopyala</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-body-sm text-light-on-surface whitespace-pre-wrap break-words leading-relaxed">
                {trimmedMessage}
                {"\n"}
                <span className="font-mono text-[12px] text-light-primary">
                  {inviteUrl}
                </span>
              </p>
            </div>
          </div>

          {copyError && (
            <div
              role="alert"
              className="rounded-md border border-light-error/40 bg-light-error-container/60 px-3 py-2 text-body-sm text-light-on-error-container"
            >
              {copyError}
            </div>
          )}

          {/* Doğrudan Paylaşım Kanalları */}
          <div className="flex flex-col gap-2 pt-1 border-t border-light-outline-variant/45">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Doğrudan Paylaş
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-label text-label-md transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>

              <a
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 font-label text-label-md transition-colors"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Telegram</span>
              </a>

              <a
                href={emailHref}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md border border-light-primary-container/70 bg-light-surface-container-low hover:bg-light-surface-container text-light-primary font-label text-label-md transition-colors"
              >
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>E-posta</span>
              </a>

              <a
                href={smsHref}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md border border-light-secondary-container bg-light-secondary-container/25 hover:bg-light-secondary-container/45 text-light-secondary font-label text-label-md transition-colors"
              >
                <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>SMS / Mesaj</span>
              </a>
            </div>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md em-btn-secondary font-label text-label-md"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Diğer Uygulamalar</span>
              </button>
            )}

            {shareHint && (
              <p className="text-body-sm text-light-on-surface-variant">
                {shareHint}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
