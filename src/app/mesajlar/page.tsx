"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  MessageSquare,
  Send,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  dispatchOpenSocialModal,
  useSyncedGroups,
} from "@/components/layout/PersistentSidebars";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import type { CustomProjectGroup } from "@/components/social/FriendsAndGroupsModal";

type ChatCategory = "direct" | "group";

function MessagesContent() {
  const searchParams = useSearchParams();
  const {
    colleagues,
    acceptColleagueInvite,
    declineOrRemoveColleague,
    threads,
    startOrOpenDirectThread,
    startOrOpenGroupThread,
    sendMessageToThread,
    markThreadRead,
    profile,
  } = useErasMoveL();
  const { groups } = useSyncedGroups();

  const confirmedFriends = useMemo(
    () => colleagues.filter((c) => c.relationStatus === "connected"),
    [colleagues]
  );

  const incomingFriendRequests = useMemo(
    () => colleagues.filter((c) => c.relationStatus === "pending_incoming"),
    [colleagues]
  );

  const [category, setCategory] = useState<ChatCategory>(
    searchParams.get("tab") === "group" ? "group" : "direct"
  );
  const [selectedThreadId, setSelectedThreadId] = useState<string>("");
  const [draftMsg, setDraftMsg] = useState("");
  const autoOpenedKeyRef = useRef<string>("");

  const directThreads = useMemo(
    () => threads.filter((t) => t.type === "direct"),
    [threads]
  );

  const groupThreads = useMemo(
    () => threads.filter((t) => t.type === "project_group"),
    [threads]
  );

  // URL parametrelerinden gelen arkadaş veya grup sohbetini otomatik aç
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    const friendId = searchParams.get("friend");
    const peerUid = searchParams.get("uid");
    const friendName = searchParams.get("name");
    const groupId = searchParams.get("group");

    if (tabParam === "group" || groupId) {
      setCategory("group");
      if (groupId && autoOpenedKeyRef.current !== `g:${groupId}`) {
        const foundGrp = groups.find((g) => g.id === groupId);
        if (foundGrp) {
          autoOpenedKeyRef.current = `g:${groupId}`;
          void startOrOpenGroupThread({
            id: foundGrp.id,
            title: foundGrp.title,
            actionCode: foundGrp.actionCode,
            memberCount: foundGrp.memberCount,
          }).then((id) => {
            setSelectedThreadId(id);
            markThreadRead(id);
          });
        }
      }
      return;
    }

    if (friendId || peerUid || friendName) {
      setCategory("direct");
      const key = `f:${friendId || ""}:${peerUid || ""}:${friendName || ""}`;
      if (autoOpenedKeyRef.current === key) return;

      const matched = confirmedFriends.find(
        (c) =>
          (friendId && c.id === friendId) ||
          (peerUid && c.peerUid === peerUid) ||
          (friendName && c.name.toLowerCase() === friendName.toLowerCase())
      );

      if (matched) {
        autoOpenedKeyRef.current = key;
        void startOrOpenDirectThread(matched).then((id) => {
          setSelectedThreadId(id);
          markThreadRead(id);
        });
      }
    }
  }, [searchParams, confirmedFriends, groups, startOrOpenDirectThread, startOrOpenGroupThread, markThreadRead]);

  const activeThread = useMemo(() => {
    if (!selectedThreadId) return null;
    return threads.find((t) => t.id === selectedThreadId) || null;
  }, [threads, selectedThreadId]);

  const handleOpenFriendChat = async (friend: (typeof colleagues)[number]) => {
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

  const orphanDirectThreads = useMemo(
    () =>
      directThreads.filter(
        (t) =>
          !colleagues.some(
            (f) =>
              t.title.toLowerCase().includes(f.name.toLowerCase()) ||
              (f.peerUid && t.id.includes(f.peerUid))
          )
      ),
    [directThreads, colleagues]
  );

  const orphanGroupThreads = useMemo(
    () =>
      groupThreads.filter(
        (t) =>
          !groups.some(
            (g) =>
              t.id === `grp_${g.id}` ||
              t.id === `grp-local-${g.id}` ||
              t.title.toLowerCase() === g.title.toLowerCase()
          )
      ),
    [groupThreads, groups]
  );

  return (
    <main className="w-full max-w-[960px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-md sm:py-gutter-lg flex-1 flex flex-col gap-gutter-md">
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
              category === "direct"
                ? "bg-light-primary text-light-on-primary shadow-sm"
                : "text-light-on-surface hover:bg-light-surface-container"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Kişi Mesajları ({confirmedFriends.length + orphanDirectThreads.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCategory("group");
              setSelectedThreadId("");
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
              category === "group"
                ? "bg-light-secondary text-light-on-secondary shadow-sm"
                : "text-light-on-surface hover:bg-light-surface-container"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Grup Mesajları ({groups.length + orphanGroupThreads.length})</span>
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-[270px_1fr] em-glass-panel rounded-md overflow-hidden min-h-[480px]">
        {/* Sol Liste: Mobilde aktif sohbet seçilince gizlenir */}
        <aside
          className={`${
            activeThread ? "hidden md:flex" : "flex"
          } border-b md:border-b-0 md:border-r border-light-outline-variant/70 bg-white/50 p-3 flex-col gap-2`}
        >
          {category === "direct" ? (
            <>
              {/* Gelen Arkadaşlık İstekleri Hızlı Onay Kutusu */}
              {incomingFriendRequests.length > 0 && (
                <div className="p-2.5 rounded-sm border-2 border-amber-400/80 bg-amber-50/85 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 font-label text-[10.5px] font-bold uppercase tracking-wide text-amber-950">
                      <UserCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>
                        Bekleyen İstek ({incomingFriendRequests.length})
                      </span>
                    </span>
                    <span className="text-[10px] text-amber-900">
                      Sohbet için onaylayın
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {incomingFriendRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-2 rounded-sm bg-white border border-amber-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-label text-[11.5px] text-light-on-surface truncate">
                            {req.name} ({req.countryIso2})
                          </div>
                          <div className="text-[10.5px] text-light-on-surface-variant truncate">
                            {req.institution}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => acceptColleagueInvite(req.id)}
                            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white font-label text-[10.5px] transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            <span>Onayla</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => declineOrRemoveColleague(req.id)}
                            title="İsteği reddet"
                            className="p-1 rounded-sm border border-light-outline-variant bg-white text-light-error hover:border-light-error transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between px-1">
                <span className="font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  Arkadaşlarım ({confirmedFriends.length})
                </span>
                <button
                  type="button"
                  onClick={() => dispatchOpenSocialModal("add_friend")}
                  className="text-[11px] font-label font-semibold text-light-primary hover:underline"
                >
                  + Arkadaş Ekle
                </button>
              </div>
              {confirmedFriends.length === 0 && orphanDirectThreads.length === 0 ? (
                <div className="p-4 text-center flex flex-col items-center gap-2 rounded-sm bg-white/70 border border-light-outline-variant/70">
                  <UserPlus className="w-6 h-6 text-light-primary" />
                  <p className="text-body-sm text-light-on-surface-variant">
                    Henüz onaylanmış arkadaşınız yok. İstek onaylandığında birebir mesajlaşabilirsiniz.
                  </p>
                  <button
                    type="button"
                    onClick={() => dispatchOpenSocialModal("add_friend")}
                    className="em-btn-primary px-3 py-1.5 rounded-sm font-label text-label-sm"
                  >
                    Arkadaş Ekle
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {confirmedFriends.map((friend) => {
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
                  {orphanDirectThreads.map((th) => (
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
                        {th.messages.length
                          ? th.messages[th.messages.length - 1].text
                          : th.participantsLabel}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between px-1">
                <span className="font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  Proje Gruplarım
                </span>
                <button
                  type="button"
                  onClick={() => dispatchOpenSocialModal("join_group")}
                  className="text-[11px] font-label font-semibold text-light-secondary hover:underline"
                >
                  + Grup Kur / Katıl
                </button>
              </div>
              {groups.length === 0 && orphanGroupThreads.length === 0 ? (
                <div className="p-4 text-center flex flex-col items-center gap-2 rounded-sm bg-white/70 border border-light-outline-variant/70">
                  <Users className="w-6 h-6 text-light-secondary" />
                  <p className="text-body-sm text-light-on-surface-variant">
                    Henüz dâhil olduğunuz bir proje grubu yok.
                  </p>
                  <button
                    type="button"
                    onClick={() => dispatchOpenSocialModal("join_group")}
                    className="em-btn-secondary px-3 py-1.5 rounded-sm font-label text-label-sm"
                  >
                    Proje / Grup Oluştur
                  </button>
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
                  {orphanGroupThreads.map((th) => (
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
        <div
          className={`${
            !activeThread ? "hidden md:flex" : "flex"
          } flex-col justify-between p-gutter-md min-h-[380px]`}
        >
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
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedThreadId("")}
                    aria-label="Sohbet listesine dön"
                    className="md:hidden p-1.5 rounded-sm border border-light-outline-variant bg-white text-light-on-surface"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <h2 className="font-title text-title-lg text-light-on-surface truncate">
                      {activeThread.title}
                    </h2>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {activeThread.participantsLabel}
                    </span>
                  </div>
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
  );
}

export default function MessagesPage() {
  return (
    <AppShell pageBadge="MESAJLARIM">
      <Suspense
        fallback={
          <div className="p-gutter-xl text-center text-body-sm text-light-on-surface-variant">
            Mesajlar yükleniyor...
          </div>
        }
      >
        <MessagesContent />
      </Suspense>
    </AppShell>
  );
}
