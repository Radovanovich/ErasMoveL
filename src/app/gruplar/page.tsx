"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, LogIn, MessageSquare, Plus, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useSyncedGroups } from "@/components/layout/PersistentSidebars";
import {
  CustomProjectGroup,
  ERASMUS_GROUP_ROLES,
} from "@/components/social/FriendsAndGroupsModal";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ActionCode } from "@/lib/erasmus/rules";

const ACTION_CODES: ActionCode[] = [
  "KA122-SCH",
  "KA122-ADU",
  "KA121-VET",
  "KA210-SCH",
  "KA210-ADU",
  "KA210-YOU",
  "KA220-SCH",
];

export default function GroupsIndexPage() {
  const router = useRouter();
  const { groups, persistGroups } = useSyncedGroups();
  const { profile, joinCollaborativeRoom } = useErasMoveL();

  const [title, setTitle] = useState("");
  const [action, setAction] = useState<ActionCode>("KA220-SCH");
  const [desc, setDesc] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const code = `${action}-${clean.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "GRP"}-2027`;
    const created: CustomProjectGroup = {
      id: `grp-custom-${Date.now()}`,
      code,
      title: clean,
      actionCode: action,
      summaryLine: "1 Üye · 0 Proje",
      detailLine: desc.trim() || `${action} kapsamında kurulan ortak proje grubu.`,
      memberCount: 1,
      statusLabel: "Koordinatörsünüz",
      isJoined: true,
      isCustom: true,
      coordinatorName: profile.coordinatorName || "Koordinatör",
      members: [
        {
          id: "m-owner",
          name: profile.coordinatorName || "Koordinatör",
          institution: profile.institutionName || "Kurum",
          countryIso2: profile.countryIso2 || "TR",
          erasmusRole: ERASMUS_GROUP_ROLES[0],
          isCoordinator: true,
        },
      ],
      blockedMembers: [],
      tasks: [],
      projects: [],
    };
    persistGroups((prev) => [created, ...prev]);
    setTitle("");
    setDesc("");
    router.push(`/gruplar/${encodeURIComponent(created.id)}`);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    joinCollaborativeRoom(clean);
    const existing = groups.find((g) => g.code.toUpperCase() === clean);
    if (existing) {
      router.push(`/gruplar/${encodeURIComponent(existing.id)}`);
      return;
    }
    const created: CustomProjectGroup = {
      id: `grp-${Date.now()}`,
      code: clean,
      title: `Oda: ${clean}`,
      actionCode: "KA122-ADU",
      summaryLine: "1 Üye · 0 Proje",
      detailLine: `Davet kodu (${clean}) ile katılınan proje grubu.`,
      memberCount: 1,
      statusLabel: "Aktif",
      isJoined: true,
      isCustom: true,
      coordinatorName: profile.coordinatorName || "Koordinatör",
      members: [
        {
          id: "m-self",
          name: profile.coordinatorName || "Koordinatör",
          institution: profile.institutionName || "Kurum",
          countryIso2: profile.countryIso2 || "TR",
          erasmusRole: ERASMUS_GROUP_ROLES[0],
          isCoordinator: true,
        },
      ],
      blockedMembers: [],
      tasks: [],
      projects: [],
    };
    persistGroups((prev) => [created, ...prev]);
    setJoinCode("");
    router.push(`/gruplar/${encodeURIComponent(created.id)}`);
  };

  return (
    <AppShell pageBadge="PROJE GRUPLARIM">
      <main className="w-full max-w-[960px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-md sm:py-gutter-lg flex flex-col gap-gutter-md">
        <header>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Proje Gruplarım
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            Grup projelerinizi kişisel projelerinizden ayrı yönetin; üye ekleyin, roller ve görevler atayın.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <form
            onSubmit={handleCreate}
            className="em-glass-panel rounded-md p-gutter-md flex flex-col gap-2.5"
          >
            <h2 className="font-title text-title-md flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-light-primary" />
              <span>Yeni Proje Grubu Kur</span>
            </h2>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Grup adı..."
              className="px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
            />
            <div className="flex gap-2">
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as ActionCode)}
                className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white font-mono text-[12px]"
              >
                {ACTION_CODES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Kısa açıklama..."
                className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
              />
            </div>
            <button
              type="submit"
              className="em-btn-primary py-2 rounded-sm font-label text-label-sm"
            >
              Grup Oluştur
            </button>
          </form>

          <form
            onSubmit={handleJoin}
            className="em-glass-panel rounded-md p-gutter-md flex flex-col gap-2.5 justify-between"
          >
            <div className="flex flex-col gap-2.5">
              <h2 className="font-title text-title-md flex items-center gap-1.5">
                <LogIn className="w-4 h-4 text-light-secondary" />
                <span>Davet Koduyla Katıl</span>
              </h2>
              <p className="text-body-sm text-light-on-surface-variant">
                Ekip arkadaşınızdan aldığınız grup davet kodunu girerek ortak çalışma alanına katılın.
              </p>
              <input
                type="text"
                required
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Örn: KA220-OKUL-2027"
                className="px-3 py-2 rounded-sm border border-light-outline-variant bg-white font-mono text-body-sm"
              />
            </div>
            <button
              type="submit"
              className="em-btn-secondary py-2 rounded-sm font-label text-label-sm"
            >
              Gruba Katıl
            </button>
          </form>
        </div>

        <section className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
          <h2 className="font-title text-title-md">
            Dâhil Olduğum Gruplar ({groups.length})
          </h2>
          {groups.length === 0 ? (
            <p className="text-body-sm text-light-on-surface-variant text-center py-8">
              Henüz bir proje grubunda değilsiniz.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {groups.map((g) => (
                <div
                  key={g.id}
                  className="p-3.5 rounded-sm bg-white/90 border border-light-outline-variant flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md flex items-center gap-1.5 truncate">
                      <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="truncate">{g.title}</span>
                    </span>
                    <span className="font-mono text-[10.5px] text-light-secondary shrink-0">
                      {g.actionCode}
                    </span>
                  </div>
                  <p className="text-[12px] text-light-on-surface-variant line-clamp-2">
                    {g.detailLine}
                  </p>
                  <div className="text-[11px] font-mono text-light-primary">
                    {(g.members || []).length || g.memberCount} Üye ·{" "}
                    {(g.projects || []).length} Grup Projesi
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href={`/gruplar/${encodeURIComponent(g.id)}`}
                      className="em-btn-primary flex-1 text-center py-1.5 rounded-sm font-label text-[11.5px]"
                    >
                      <Users className="w-3.5 h-3.5 inline mr-1" />
                      Grup Alanını Aç
                    </Link>
                    <Link
                      href={`/mesajlar?tab=group&group=${encodeURIComponent(g.id)}`}
                      className="em-btn-subtle px-2.5 py-1.5 rounded-sm"
                      aria-label={`${g.title} grup sohbeti`}
                    >
                      <MessageSquare className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
}
