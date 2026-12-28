"use client";

import React, { useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";

export default function MessagesPage() {
  const { threads, sendMessageToThread, markThreadRead, profile } =
    useErasMoveL();

  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    threads[0]?.id || ""
  );
  const [draftMsg, setDraftMsg] = useState("");

  const activeThread =
    threads.find((t) => t.id === selectedThreadId) || threads[0] || null;

  const handleSelectThread = (id: string) => {
    setSelectedThreadId(id);
    markThreadRead(id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draftMsg.trim()) return;
    sendMessageToThread(activeThread.id, draftMsg);
    setDraftMsg("");
  };

  return (
    <AppShell pageBadge="MESAJ KUTUSU & PROJE ODALARI">
      <main className="w-full max-w-[1220px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex-1 flex flex-col gap-gutter-md">
        <header className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Mesaj Kutusu ve Konsorsiyum Konuşmaları
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            Harita üzerinden gönderdiğiniz ortaklık teklifleri ve aktif proje gruplarınızın yazışmaları burada toplanır.
          </p>
        </header>

        {threads.length === 0 ? (
          <div className="p-gutter-xl rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-2">
            <MessageSquare className="w-8 h-8 text-light-primary" />
            <span className="font-title text-title-md">
              Henüz açık bir görüşme bulunmuyor
            </span>
            <p className="text-body-sm text-light-on-surface-variant max-w-md">
              Avrupa haritasından veya kurum profillerinden ortaklık teklifi gönderdiğinizde konuşma dizisi otomatik açılır.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-gutter-md bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm overflow-hidden min-h-[520px]">
            {/* Sol Konuşma Listesi */}
            <aside className="border-b md:border-b-0 md:border-r border-light-outline-variant bg-light-surface-container-low/60 p-3 flex flex-col gap-1.5">
              {threads.map((th) => {
                const active = activeThread?.id === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => handleSelectThread(th.id)}
                    className={`text-left p-3 rounded-sm border transition-colors flex flex-col gap-1 ${
                      active
                        ? "bg-light-surface-container-lowest border-2 border-light-primary"
                        : "bg-light-surface-container-lowest/60 border-light-outline-variant hover:bg-light-surface-container"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface truncate">
                        {th.title}
                      </span>
                      {th.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-mono text-[10px] font-bold">
                          {th.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant">
                      <span className="truncate">{th.participantsLabel}</span>
                      {th.actionBadge && (
                        <span className="font-mono text-light-primary shrink-0">
                          {th.actionBadge}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Sağ Aktif Konuşma Alanı */}
            {activeThread && (
              <div className="flex flex-col justify-between p-gutter-md">
                <div className="pb-3 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      {activeThread.title}
                    </h2>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {activeThread.participantsLabel}
                    </span>
                  </div>
                  {activeThread.actionBadge && (
                    <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary font-bold">
                      {activeThread.actionBadge}
                    </span>
                  )}
                </div>

                <div className="flex-1 py-4 flex flex-col gap-3 max-h-[360px] overflow-y-auto pr-1">
                  {activeThread.messages.map((msg) => {
                    const senderNormalized = (msg.sender || "").trim();
                    const coordinatorNormalized = (
                      profile?.coordinatorName || ""
                    ).trim();
                    const isMe =
                      Boolean(senderNormalized) &&
                      (senderNormalized === "Siz" ||
                        (Boolean(coordinatorNormalized) &&
                          senderNormalized === coordinatorNormalized));
                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[85%] p-3 rounded-sm border flex flex-col gap-1 ${
                          isMe
                            ? "ml-auto bg-light-surface-container border-light-primary-container"
                            : "mr-auto bg-light-surface-container-low border-light-outline-variant"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px]">
                          <span className="font-label text-light-primary">
                            {msg.sender} ({msg.senderCountry})
                          </span>
                          <span className="text-light-on-surface-variant">
                            {msg.timestamp}
                          </span>
                        </div>
                        <p className="text-body-sm text-light-on-surface">
                          {msg.text}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSend}
                  className="pt-3 border-t border-light-outline-variant flex gap-2"
                >
                  <input
                    type="text"
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder="Mesajınızı yazın..."
                    aria-label="Mesaj metni"
                    className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    <Send className="w-4 h-4" />
                    <span>Gönder</span>
                  </button>
                </form>
              </div>
            )}
          </section>
        )}
      </main>
    </AppShell>
  );
}
