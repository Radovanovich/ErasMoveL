"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCheck,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  MessageSquarePlus,
  Send,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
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
  const me = currentUserName.trim().toLowerCase();
  if ((item.dismissedBy || []).some((n) => n.trim().toLowerCase() === me)) {
    return false;
  }
  if (!item.targetUserName) return true; // Genel (tüm ekip)
  const target = item.targetUserName.trim().toLowerCase();
  const author = item.authorName.trim().toLowerCase();
  return target === me || author === me;
}

export function isBubbleUnreadForUser(
  item: StepNoteBubbleItem,
  currentUserName: string
): boolean {
  const me = currentUserName.trim().toLowerCase();
  if (item.authorName.trim().toLowerCase() === me) return false;
  return !item.readBy.some((r) => r.name.trim().toLowerCase() === me);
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
  const match = text.match(/^\[BALONCUK\]\[STEP:([^\]]+)\]\[HEDEF:([^\]]+)\]\s*([\s\S]*)$/);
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
    targetUserName: targetRaw === "GENEL" ? null : targetRaw,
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
  const [minimized, setMinimized] = useState(false);
  const [composerOpen, setComposerOpen] = useState(true);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const unreadCount = useMemo(
    () => bubbles.filter((b) => isBubbleUnreadForUser(b, currentUserName)).length,
    [bubbles, currentUserName]
  );

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    onCreate(target === "__GENEL__" ? null : target, noteText.trim());
    setNoteText("");
  };

  const toggleItem = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-label={`${stepTitle} düzenleme öneri baloncukları`}
      data-step-key={stepKey}
      className="em-glass-panel rounded-md border-2 border-light-secondary/40 shadow-lg overflow-hidden"
    >
      {/* Üst Başlık */}
      <header className="px-4 py-2.5 bg-gradient-to-r from-light-primary/10 via-white/90 to-light-secondary/10 border-b border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-primary text-white shrink-0">
            <MessageSquare className="w-3.5 h-3.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white font-mono text-[9.5px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </span>
          <div className="min-w-0">
            <h3 className="font-label text-label-md text-light-on-surface truncate">
              Düzenleme Önerileri &amp; Not Baloncukları
            </h3>
            <span className="text-[11px] text-light-on-surface-variant block truncate">
              {stepTitle} · {bubbles.length} not
              {unreadCount > 0 ? ` (${unreadCount} okunmamış)` : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!minimized && (
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary/10 text-light-primary hover:bg-light-primary hover:text-white font-label text-[11px] transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>{composerOpen ? "Formu Gizle" : "Yeni Öneri"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized((v) => !v)}
            title={minimized ? "Paneli genişlet" : "Küçült"}
            aria-label={minimized ? "Paneli genişlet" : "Küçült"}
            className="p-1.5 rounded-sm border border-light-outline-variant bg-white hover:border-light-primary text-light-on-surface"
          >
            {minimized ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Not baloncukları panelini kapat"
            title="Kapat"
            className="p-1.5 rounded-sm border border-light-outline-variant bg-white hover:border-light-error text-light-on-surface-variant hover:text-light-error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {!minimized && (
        <div className="p-3.5 flex flex-col gap-3">
          {/* Yeni Baloncuk Oluşturucu */}
          {composerOpen && (
            <form
              onSubmit={handleSubmit}
              className="p-3 rounded-sm bg-light-surface-container-low/75 border border-light-outline-variant flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11.5px] font-label text-light-on-surface">
                  <span>Kime:</span>
                  <select
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    aria-label="Not baloncuğu alıcısı"
                    className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-white text-[12px] outline-none focus:border-light-primary"
                  >
                    <option value="__GENEL__">Genel (Tüm Proje Ekibi)</option>
                    {recipients.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                        {r.subtitle ? ` (${r.subtitle})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="text-[11px] text-light-on-surface-variant">
                  {target === "__GENEL__"
                    ? "Bu bölümdeki tüm ekip üyeleri görebilir."
                    : `Yalnızca siz ve ${target} görür.`}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <textarea
                  rows={2}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Arkadaşınızın bu alanda düzenlemesini istediğiniz notu veya öneriyi yazın..."
                  aria-label="Düzenleme önerisi metni"
                  className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm outline-none focus:border-light-primary resize-y"
                />
                <button
                  type="submit"
                  className="em-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm font-label text-label-sm shrink-0 self-end sm:self-stretch"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Baloncuk Bırak</span>
                </button>
              </div>
            </form>
          )}

          {/* Mevcut Not Baloncukları */}
          {bubbles.length === 0 ? (
            <p className="text-body-sm text-light-on-surface-variant text-center py-4">
              Bu adım için henüz bir düzenleme önerisi veya not baloncuğu yok.
            </p>
          ) : (
            <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
              {bubbles.map((b) => {
                const unread = isBubbleUnreadForUser(b, currentUserName);
                const collapsed = Boolean(collapsedIds[b.id]);
                const myReceipt = b.readBy.find(
                  (r) =>
                    r.name.trim().toLowerCase() ===
                    currentUserName.trim().toLowerCase()
                );

                return (
                  <article
                    key={b.id}
                    className={`rounded-md border p-3 flex flex-col gap-1.5 transition-all ${
                      unread
                        ? "bg-rose-50/60 border-red-300 shadow-sm"
                        : "bg-white/95 border-light-outline-variant"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        {unread && (
                          <span
                            title="Okunmamış not"
                            className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0"
                          />
                        )}
                        <strong className="font-label text-[12px] text-light-on-surface">
                          {b.authorName} ({b.authorCountry})
                        </strong>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-label font-semibold ${
                            b.targetUserName
                              ? "bg-pink-100 text-pink-900 border border-pink-300"
                              : "bg-indigo-50 text-indigo-900 border border-indigo-200"
                          }`}
                        >
                          {b.targetUserName ? (
                            <>
                              <User className="w-2.5 h-2.5" />
                              <span>@{b.targetUserName}</span>
                            </>
                          ) : (
                            <>
                              <Users className="w-2.5 h-2.5" />
                              <span>Genel · Tüm Ekip</span>
                            </>
                          )}
                        </span>
                        <span className="text-[10.5px] text-light-on-surface-variant">
                          {b.createdAtLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {unread && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(b.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-emerald-600 text-white hover:bg-emerald-700 font-label text-[10.5px]"
                          >
                            <CheckCheck className="w-3 h-3" />
                            <span>Okundu</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleItem(b.id)}
                          title={collapsed ? "Genişlet" : "Küçült"}
                          className="px-2 py-0.5 rounded-sm border border-light-outline-variant bg-white text-[10.5px] font-label text-light-on-surface-variant hover:text-light-primary"
                        >
                          {collapsed ? "Aç" : "Küçült"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(b.id)}
                          title="Not baloncuğunu sil"
                          aria-label="Not baloncuğunu sil"
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-sm border border-red-200 bg-white text-red-700 hover:bg-red-50 text-[10.5px] font-label"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Sil</span>
                        </button>
                      </div>
                    </div>

                    {!collapsed && (
                      <>
                        <p className="text-body-sm text-light-on-surface leading-relaxed whitespace-pre-wrap">
                          {b.text}
                        </p>
                        {b.readBy.length > 0 && (
                          <div className="pt-1 border-t border-light-outline-variant/50 flex flex-wrap items-center gap-1.5 text-[10.5px] text-emerald-800">
                            <CheckCheck className="w-3 h-3 shrink-0" />
                            <span>
                              Okundu:{" "}
                              {b.readBy
                                .map((r) => `${r.name} (${r.atLabel})`)
                                .join(", ")}
                            </span>
                          </div>
                        )}
                        {!myReceipt && unread && (
                          <span className="text-[10.5px] text-red-700 font-medium">
                            Yeni · İncelediğinizde &ldquo;Okundu&rdquo; olarak işaretleyebilirsiniz.
                          </span>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
