"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MessageSquare, Send, UserPlus, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import type { CustomProjectGroup } from "@/components/social/FriendsAndGroupsModal";

type ChatCategory = "direct" | "group";

export default function MessagesPage() {
  const {
    colleagues,
    threads,
    startOrOpenDirectThread,
    startOrOpenGroupThread,
    sendMessageToThread,
    markThreadRead,
    profile,
  } = useErasMoveL();

  const [category, setCategory] = useState<ChatCategory>("direct");
  const [groups, setGroups] = useState<CustomProjectGroup[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string>("");
  const [draftMsg, setDraftMsg] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("erasmovel_custom_groups_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setGroups(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const connectedFriends = useMemo(
    () => colleagues.filter((c) => c.relationStatus === "connected"),
    [colleagues]
  );

  const directThreads = useMemo(
    () => threads.filter((t) => t.type === "direct"),
    [threads]
  );

  const groupThreads = useMemo(
    () => threads.filter((t) => t.type === "project_group"),
    [threads]
  );

  const activeThread = useMemo(() => {
    if (!selectedThreadId) return null;
    return threads.find((t) => t.id === selectedThreadId) || null;
  }, [threads, selectedThreadId]);

  const handleOpenFriendChat = async (friend: (typeof connectedFriends)[number]) => {
    const id = await startOrOpenDirectThread(friend);
    setSelectedThreadId(id);
    markThreadRead(id);
  };

  const handleOpenGroupChat = async (grp: CustomProjectGroup) => {
    const id = await startOrOpenGroupThread({
      id: grp.id,
      title: grp.title,
      actionCode: grp.actionCode,
      memberCount: grp.memberCount,
    });
    setSelectedThreadId(id);
    markThreadRead(id);
  };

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
    <AppShell pageBadge="MESAJLARIM">
      <main className="w-full max-w-[1160px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex-1 flex flex-col gap-gutter-md">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Mesajlarım
            </h1>
            <p className="text-body-sm text-light-on-surface-variant">
              Arkadaşlarınızla birebir ve dâhil olduğunuz proje gruplarıyla grup içi mesajlaşmalarınız.
            </p>
          </div>
          <div className="inline-flex rounded-sm border border-light-outline-variant bg-white/85 p-1 gap-1 self-start">
            <button
              type="button"
              onClick={() => {
                setCategory("direct");
                setSelectedThreadId("");
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
                category === "direct"
                  ? "bg-light-primary text-light-on-primary shadow-sm"
                  : "text-light-on-surface hover:bg-light-surface-container"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Kişi Mesajları ({connectedFriends.length + directThreads.filter((t) => !connectedFriends.some((f) => t.title.toLowerCase().includes(f.name.toLowerCase()))).length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCategory("group");
                setSelectedThreadId("");
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
                category === "group"
                  ? "bg-light-secondary text-light-on-secondary shadow-sm"
                  : "text-light-on-surface hover:bg-light-surface-container"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Grup Mesajları ({groups.length + groupThreads.filter((t) => !groups.some((g) => t.title.toLowerCase() === g.title.toLowerCase())).length})</span>
            </button>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-[310px_1fr] gap-gutter-md em-glass-panel rounded-md overflow-hidden min-h-[500px]">
          {/* Sol Liste: Kişiler veya Gruplar */}
          <aside className="border-b md:border-b-0 md:border-r border-light-outline-variant/70 bg-white/50 p-3 flex flex-col gap-2">
            {category === "direct" ? (
              <>
                <span className="px-1 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  Arkadaşlarım &amp; Kişi Sohbetleri
                </span>
                {connectedFriends.length === 0 && directThreads.length === 0 ? (
                  <div className="p-4 text-center flex flex-col items-center gap-2 rounded-sm bg-white/70 border border-light-outline-variant/70">
                    <UserPlus className="w-6 h-6 text-light-primary" />
                    <p className="text-body-sm text-light-on-surface-variant">
                      Henüz arkadaşınız veya birebir mesajınız yok.
                    </p>
                    <Link
                      href="/studyo"
                      className="px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Arkadaş Ekle
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {connectedFriends.map((friend) => {
                      const matchingThread = directThreads.find(
                        (t) =>
                          t.title.toLowerCase().includes(friend.name.toLowerCase()) ||
                          (friend.peerUid && t.id.includes(friend.peerUid))
                      );
                      const isActive =
                        matchingThread && activeThread?.id === matchingThread.id;
                      const initials = friend.name
                        .split(/\s+/)
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase();
                      return (
                        <button
                          key={friend.id}
                          type="button"
                          onClick={() => void handleOpenFriendChat(friend)}
                          className={`text-left p-2.5 rounded-sm border transition-colors flex items-center gap-2.5 ${
                            isActive
                              ? "bg-white border-2 border-light-primary shadow-sm"
                              : "bg-white/75 border-light-outline-variant/70 hover:border-light-primary"
                          }`}
                        >
                          <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-[11px] shrink-0">
                            {initials}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="font-label text-label-sm text-light-on-surface truncate">
                              {friend.name} ({friend.countryIso2})
                            </div>
                            <div className="text-[11px] text-light-on-surface-variant truncate">
                              {matchingThread?.messages.length
                                ? matchingThread.messages[
                                    matchingThread.messages.length - 1
                                  ].text
                                : friend.institution}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                    {directThreads
                      .filter(
                        (t) =>
                          !connectedFriends.some(
                            (f) =>
                              t.title.toLowerCase().includes(f.name.toLowerCase()) ||
                              (f.peerUid && t.id.includes(f.peerUid))
                          )
                      )
                      .map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => handleSelectThread(th.id)}
                          className={`text-left p-2.5 rounded-sm border transition-colors flex flex-col gap-0.5 ${
                            activeThread?.id === th.id
                              ? "bg-white border-2 border-light-primary shadow-sm"
                              : "bg-white/75 border-light-outline-variant/70 hover:border-light-primary"
                          }`}
                        >
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {th.title}
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant truncate">
                            {th.participantsLabel}
                          </span>
                        </button>
                      ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <span className="px-1 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  Dâhil Olduğum Proje Grupları
                </span>
                {groups.length === 0 && groupThreads.length === 0 ? (
                  <div className="p-4 text-center flex flex-col items-center gap-2 rounded-sm bg-white/70 border border-light-outline-variant/70">
                    <Users className="w-6 h-6 text-light-secondary" />
                    <p className="text-body-sm text-light-on-surface-variant">
                      Henüz dâhil olduğunuz bir proje grubu yok.
                    </p>
                    <Link
                      href="/studyo"
                      className="px-3 py-1.5 rounded-sm bg-light-secondary text-light-on-secondary font-label text-label-sm"
                    >
                      Proje / Grup Oluştur
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {groups.map((grp) => {
                      const matchingThread = groupThreads.find(
                        (t) =>
                          t.id === `grp_${grp.id}` ||
                          t.id === `grp-local-${grp.id}` ||
                          t.title.toLowerCase() === grp.title.toLowerCase()
                      );
                      const isActive =
                        matchingThread && activeThread?.id === matchingThread.id;
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => void handleOpenGroupChat(grp)}
                          className={`text-left p-2.5 rounded-sm border transition-colors flex flex-col gap-1 ${
                            isActive
                              ? "bg-white border-2 border-light-secondary shadow-sm"
                              : "bg-white/75 border-light-outline-variant/70 hover:border-light-secondary"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-light-on-surface truncate">
                              {grp.title}
                            </span>
                            <span className="font-mono text-[10px] text-light-secondary shrink-0">
                              {grp.actionCode}
                            </span>
                          </div>
                          <span className="text-[11px] text-light-on-surface-variant truncate">
                            {matchingThread?.messages.length
                              ? matchingThread.messages[
                                  matchingThread.messages.length - 1
                                ].text
                              : grp.summaryLine}
                          </span>
                        </button>
                      );
                    })}
                    {groupThreads
                      .filter(
                        (t) =>
                          !groups.some(
                            (g) =>
                              t.id === `grp_${g.id}` ||
                              t.id === `grp-local-${g.id}` ||
                              t.title.toLowerCase() === g.title.toLowerCase()
                          )
                      )
                      .map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => handleSelectThread(th.id)}
                          className={`text-left p-2.5 rounded-sm border transition-colors flex flex-col gap-0.5 ${
                            activeThread?.id === th.id
                              ? "bg-white border-2 border-light-secondary shadow-sm"
                              : "bg-white/75 border-light-outline-variant/70 hover:border-light-secondary"
                          }`}
                        >
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {th.title}
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant truncate">
                            {th.participantsLabel}
                          </span>
                        </button>
                      ))}
                  </div>
                )}
              </>
            )}
          </aside>

          {/* Sağ Sohbet Ekranı */}
          <div className="flex flex-col justify-between p-gutter-md min-h-[380px]">
            {!activeThread ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 text-light-on-surface-variant">
                <MessageSquare className="w-8 h-8 text-light-primary/60" />
                <span className="font-title text-title-md text-light-on-surface">
                  {category === "direct"
                    ? "Bir arkadaş seçerek mesajlaşmayı başlatın"
                    : "Bir proje grubu seçerek sohbeti açın"}
                </span>
              </div>
            ) : (
              <>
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
                    <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary/15 text-light-secondary font-bold">
                      {activeThread.actionBadge}
                    </span>
                  )}
                </div>

                <div className="flex-1 py-4 flex flex-col gap-3 max-h-[360px] overflow-y-auto pr-1">
                  {activeThread.messages.length === 0 ? (
                    <p className="text-body-sm text-light-on-surface-variant text-center py-8">
                      Henüz mesaj yok. İlk mesajı aşağıdan gönderebilirsiniz.
                    </p>
                  ) : (
                    activeThread.messages.map((msg) => {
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
                              ? "ml-auto bg-light-primary/[0.08] border-light-primary-container"
                              : "mr-auto bg-white/90 border-light-outline-variant"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 text-[11px]">
                            <span className="font-label font-semibold text-light-primary">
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
                    })
                  )}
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
                    className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm outline-none focus:border-light-primary"
                  />
                  <button
                    type="submit"
                    className="em-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-sm font-label text-label-md"
                  >
                    <Send className="w-4 h-4" />
                    <span>Gönder</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </main>
    </AppShell>
  );
}
