"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Send, Trash2, X } from "lucide-react";
import { FormSectionKey } from "@/lib/erasmus/form-workflow";

export interface StepNoteBubbleItem {
  id: string;
  projectKey: string;
  stepKey: FormSectionKey;
  stepLabel: string;
  authorName: string;
  authorCountry: string;
  targetUserName: string | null; // null = Genel (Tüm Ekip)
  text: string;
  createdAtLabel: string;
  readBy: { name: string; atLabel: string }[];
  dismissedBy?: string[];
}

export interface BubbleRecipientOption {
  id: string;
  name: string;
  subtitle?: string;
}

const BUBBLES_STORAGE_KEY = "erasmovel_note_bubbles_v1";
const BUBBLES_CHANNEL = "erasmovel_note_bubbles_bc_v1";

function normTr(value?: string | null): string {
  return (value || "").trim().toLocaleLowerCase("tr-TR");
}

function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "EK";
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase("tr-TR");
  return (
    parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
  ).toLocaleUpperCase("tr-TR");
}

export function loadStoredBubbles(): StepNoteBubbleItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BUBBLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StepNoteBubbleItem[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredBubbles(items: StepNoteBubbleItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BUBBLES_STORAGE_KEY, JSON.stringify(items));
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(BUBBLES_CHANNEL);
      bc.postMessage({ type: "BUBBLES_SYNC", payload: items });
      bc.close();
    }
  } catch {
    // ignore quota/channel errors
  }
}

export function subscribeBubblesChannel(
  onSync: (items: StepNoteBubbleItem[]) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === BUBBLES_STORAGE_KEY) onSync(loadStoredBubbles());
  };
  window.addEventListener("storage", onStorage);
  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    bc = new BroadcastChannel(BUBBLES_CHANNEL);
    bc.onmessage = (ev) => {
      if (ev.data?.type === "BUBBLES_SYNC" && Array.isArray(ev.data.payload)) {
        onSync(ev.data.payload as StepNoteBubbleItem[]);
      }
    };
  }
  return () => {
    window.removeEventListener("storage", onStorage);
    bc?.close();
  };
}

export function isBubbleVisibleToUser(
  item: StepNoteBubbleItem,
  projectKey: string,
  currentUserName: string
): boolean {
  if (item.projectKey !== projectKey) return false;
  const me = normTr(currentUserName);
  if ((item.dismissedBy || []).some((n) => normTr(n) === me)) {
    return false;
  }
  if (!item.targetUserName) return true; // Genel (tüm ekip)
  const target = normTr(item.targetUserName.replace(/^@/, ""));
  const author = normTr(item.authorName);
  return target === me || author === me;
}

export function isBubbleUnreadForUser(
  item: StepNoteBubbleItem,
  currentUserName: string
): boolean {
  const me = normTr(currentUserName);
  if (normTr(item.authorName) === me) return false;
  return !item.readBy.some((r) => normTr(r.name) === me);
}

/**
 * Firestore comments koleksiyonunda taşınan yapılandırılmış balon etiketlerini çözer.
 * Biçim: "[BALONCUK][STEP:<stepKey>][HEDEF:<target|GENEL>] <mesaj>"
 */
export function parseCommentToBubble(
  rawId: string,
  projectKey: string,
  author: string,
  countryIso2: string,
  sectionLabel: string,
  text: string,
  createdAtLabel: string,
  fallbackStep: FormSectionKey
): StepNoteBubbleItem | null {
  const match = text.match(
    /^\[BALONCUK\]\[STEP:([^\]]+)\]\[HEDEF:([^\]]+)\]\s*([\s\S]*)$/
  );
  if (!match) return null;
  const stepKey = match[1].trim() as FormSectionKey;
  const targetRaw = match[2].trim();
  const body = match[3].trim();
  if (!body) return null;
  return {
    id: rawId,
    projectKey,
    stepKey: stepKey || fallbackStep,
    stepLabel: sectionLabel,
    authorName: author,
    authorCountry: countryIso2,
    targetUserName:
      normTr(targetRaw) === "genel" ? null : targetRaw.replace(/^@/, "").trim(),
    text: body,
    createdAtLabel,
    readBy: [],
  };
}

interface StepNoteBubbleDrawerProps {
  open: boolean;
  stepKey: FormSectionKey;
  stepTitle: string;
  currentUserName: string;
  bubbles: StepNoteBubbleItem[];
  recipients: BubbleRecipientOption[];
  onClose: () => void;
  onCreate: (targetUserName: string | null, text: string) => void;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}

export function StepNoteBubbleDrawer({
  open,
  stepKey,
  stepTitle,
  currentUserName,
  bubbles,
  recipients,
  onClose,
  onCreate,
  onMarkRead,
  onDelete,
}: StepNoteBubbleDrawerProps) {
  const [target, setTarget] = useState<string>("__GENEL__");
  const [noteText, setNoteText] = useState("");

  const unreadCount = useMemo(
    () =>
      bubbles.filter((b) => isBubbleUnreadForUser(b, currentUserName)).length,
    [bubbles, currentUserName]
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const submitCurrentNote = () => {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onCreate(target === "__GENEL__" ? null : target, trimmed);
    setNoteText("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCurrentNote();
  };

  const currentInitials = getAuthorInitials(currentUserName);

  return (
    <aside
      aria-label={`${stepTitle} yorum kutusu`}
      data-step-key={stepKey}
      className="relative w-full sm:w-[340px] lg:w-[340px] sm:ml-auto"
    >
      {/* Word konuşma baloncuğu üst işaretçisi */}
      <span
        aria-hidden="true"
        className="hidden sm:block absolute -top-1.5 right-6 w-3 h-3 bg-amber-50 border-t border-l border-amber-300/90 rotate-45 z-10 pointer-events-none"
      />

      <div className="rounded-lg bg-white border border-amber-300/90 border-l-4 border-l-amber-400 shadow-xl overflow-hidden flex flex-col">
        {/* Kompakt Word Yorum Üst Çubuğu */}
        <div className="px-3 py-2 bg-amber-50/80 border-b border-amber-200/80 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <span
              title={currentUserName}
              className="w-6 h-6 rounded-full bg-amber-500 text-white font-label text-[10px] font-bold inline-flex items-center justify-center shrink-0 shadow-xs"
            >
              {currentInitials}
            </span>

            <label className="inline-flex items-center gap-1 min-w-0 flex-1">
              <span className="text-[11px] font-label text-amber-950/80 shrink-0">
                Kime:
              </span>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                aria-label="Yorum alıcısı"
                className="min-w-0 max-w-[195px] px-2 py-0.5 rounded-full border border-amber-300 bg-white text-[11.5px] font-medium text-light-on-surface outline-none focus:border-light-primary truncate cursor-pointer"
              >
                <option value="__GENEL__">Tüm Ekip</option>
                {recipients.map((r) => (
                  <option key={r.id} value={r.name}>
                    @{r.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {unreadCount > 0 && (
              <span
                title={`${unreadCount} okunmamış yorum`}
                className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white font-mono text-[9.5px] font-bold inline-flex items-center justify-center"
              >
                {unreadCount}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Yorum kutusunu kapat"
              title="Kapat"
              className="w-6 h-6 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-amber-200/60 hover:text-light-on-surface transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 2 Satırlık Kompakt Not Girişi */}
        <form
          onSubmit={handleSubmit}
          className="p-2.5 bg-stone-50/50 border-b border-light-outline-variant/60 flex flex-col gap-1.5"
        >
          <textarea
            rows={2}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submitCurrentNote();
              }
            }}
            placeholder="Düzenleme notu ekleyin..."
            aria-label="Düzenleme notu"
            className="w-full px-2.5 py-1.5 rounded-md border border-light-outline-variant bg-white text-[12.5px] leading-snug text-light-on-surface placeholder:text-light-on-surface-variant/70 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-400/40 resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-light-on-surface-variant truncate">
              {target === "__GENEL__"
                ? "Tüm ekip bildirim alır"
                : `Sadece @${target} bildirim alır`}
            </span>
            <button
              type="submit"
              disabled={!noteText.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-light-primary text-white hover:bg-light-tertiary disabled:opacity-45 font-label text-[11px] font-medium transition-colors shrink-0"
            >
              <Send className="w-3 h-3" aria-hidden="true" />
              <span>Gönder</span>
            </button>
          </div>
        </form>

        {/* Mevcut Word Yorum Kartları */}
        {bubbles.length === 0 ? (
          <div className="px-3 py-2.5 text-[11.5px] text-light-on-surface-variant text-center">
            Bu aşamada henüz düzenleme notu yok.
          </div>
        ) : (
          <div className="max-h-[270px] overflow-y-auto divide-y divide-light-outline-variant/60">
            {bubbles.map((b) => {
              const unread = isBubbleUnreadForUser(b, currentUserName);
              const readerSummary =
                b.readBy.length > 0
                  ? `Okuyanlar: ${b.readBy
                      .map((r) => `${r.name} (${r.atLabel})`)
                      .join(", ")}`
                  : "";

              return (
                <article
                  key={b.id}
                  className={`px-3 py-2.5 flex flex-col gap-1 transition-colors ${
                    unread ? "bg-amber-50/55" : "bg-white hover:bg-stone-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-light-primary/15 text-light-primary font-label text-[9.5px] font-bold inline-flex items-center justify-center shrink-0">
                        {getAuthorInitials(b.authorName)}
                      </span>
                      <strong className="text-[12px] font-semibold text-light-on-surface truncate">
                        {b.authorName}
                      </strong>
                      <span className="text-[10px] text-light-on-surface-variant shrink-0">
                        {b.createdAtLabel}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded-full text-[9.5px] font-label font-semibold ${
                        b.targetUserName
                          ? "bg-amber-100 text-amber-950 border border-amber-300/80"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {b.targetUserName ? `@${b.targetUserName}` : "Genel"}
                    </span>
                  </div>

                  <p className="pl-[26px] text-[12.5px] leading-snug text-light-on-surface whitespace-pre-wrap break-words">
                    {b.text}
                  </p>

                  <div className="pl-[26px] pt-0.5 flex items-center justify-between gap-2">
                    {b.readBy.length > 0 ? (
                      <span
                        title={readerSummary}
                        className="inline-flex items-center gap-1 text-[10px] text-emerald-700 truncate"
                      >
                        <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {b.readBy.map((r) => r.name).join(", ")}
                        </span>
                      </span>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-1 shrink-0">
                      {unread ? (
                        <button
                          type="button"
                          onClick={() => onMarkRead(b.id)}
                          title={readerSummary || "Okundu olarak işaretle"}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white font-label text-[10px] font-medium transition-colors"
                        >
                          <Check className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Okundu</span>
                        </button>
                      ) : b.readBy.length > 0 ? (
                        <span
                          title={readerSummary}
                          className="inline-flex items-center gap-0.5 px-1 py-0.5 text-[10px] text-emerald-700/80 font-label"
                        >
                          <Check className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Okundu</span>
                        </span>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => onDelete(b.id)}
                        title="Sil"
                        aria-label="Yorumu sil"
                        className="p-1 rounded text-light-on-surface-variant hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
