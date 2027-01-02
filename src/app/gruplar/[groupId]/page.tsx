"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Ban,
  Check,
  ClipboardList,
  Copy,
  Crown,
  FolderPlus,
  GraduationCap,
  Layers,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useSyncedGroups } from "@/components/layout/PersistentSidebars";
import { MentorDirectoryModal } from "@/components/mentors/MentorDirectoryModal";
import {
  ERASMUS_GROUP_ROLES,
  GroupMemberEntry,
  GroupProjectEntry,
  GroupTaskEntry,
} from "@/components/social/FriendsAndGroupsModal";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ActionCode, CallYear } from "@/lib/erasmus/rules";
import { formatFeeEur, useAssignedMentors } from "@/lib/mentors/mentor-data";

type GroupTab = "projects" | "members" | "tasks" | "mentor";

const ACTION_CODES: ActionCode[] = [
  "KA122-SCH",
  "KA122-ADU",
  "KA121-VET",
  "KA210-SCH",
  "KA210-ADU",
  "KA210-YOU",
  "KA220-SCH",
];

export default function GroupWorkspacePage() {
  const params = useParams<{ groupId: string }>();
  const router = useRouter();
  const groupId = decodeURIComponent(String(params?.groupId || ""));
  const { groups, loaded, persistGroups } = useSyncedGroups();
  const {
    colleagues,
    directoryUsers,
    profile,
    resetDraftToTemplate,
    updateDraft,
  } = useErasMoveL();

  const [tab, setTab] = useState<GroupTab>("projects");
  const [mentorModalOpen, setMentorModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [memberQuery, setMemberQuery] = useState("");
  const { assigned: groupMentors, remove: removeGroupMentor } =
    useAssignedMentors(`group:${groupId}`);

  // New group project form (strictly separate from personal projects)
  const [projTitle, setProjTitle] = useState("");
  const [projAction, setProjAction] = useState<ActionCode>("KA220-SCH");
  const [projYear, setProjYear] = useState<CallYear>(2027);
  const [projSummary, setProjSummary] = useState("");

  // New task form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskRole, setTaskRole] = useState(ERASMUS_GROUP_ROLES[2]);
  const [taskDue, setTaskDue] = useState("Mart 2027");

  const group = useMemo(
    () => groups.find((g) => g.id === groupId) || null,
    [groups, groupId]
  );

  const members: GroupMemberEntry[] = useMemo(() => {
    if (!group) return [];
    if (group.members && group.members.length > 0) return group.members;
    return [
      {
        id: "m-owner",
        name: group.coordinatorName || profile.coordinatorName || "Koordinatör",
        institution: profile.institutionName || "Kurum",
        countryIso2: profile.countryIso2 || "TR",
        erasmusRole: ERASMUS_GROUP_ROLES[0],
        isCoordinator: true,
      },
    ];
  }, [group, profile]);

  const projects: GroupProjectEntry[] = group?.projects || [];
  const tasks: GroupTaskEntry[] = group?.tasks || [];
  const blocked = useMemo(() => group?.blockedMembers || [], [group?.blockedMembers]);

  const updateCurrentGroup = (
    updater: (g: NonNullable<typeof group>) => NonNullable<typeof group>
  ) => {
    if (!group) return;
    persistGroups((prev) =>
      prev.map((item) => (item.id === group.id ? updater(item) : item))
    );
  };

  const candidateUsers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    const pool = [
      ...colleagues.map((c) => ({
        id: c.peerUid || c.id,
        name: c.name,
        institution: c.institution,
        countryIso2: c.countryIso2,
      })),
      ...directoryUsers
        .filter(
          (u) =>
            !colleagues.some(
              (c) =>
                c.peerUid === u.uid ||
                c.name.toLowerCase() === u.displayName.toLowerCase()
            )
        )
        .map((u) => ({
          id: u.uid,
          name: u.displayName,
          institution: u.institutionName,
          countryIso2: u.countryIso2,
        })),
    ];

    return pool.filter((p) => {
      if (members.some((m) => m.name.toLowerCase() === p.name.toLowerCase())) {
        return false;
      }
      if (blocked.some((b) => b.name.toLowerCase() === p.name.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.institution.toLowerCase().includes(q) ||
        p.countryIso2.toLowerCase().includes(q)
      );
    });
  }, [colleagues, directoryUsers, members, blocked, memberQuery]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const handleCopyCode = () => {
    if (!group) return;
    void navigator.clipboard?.writeText(group.code);
    showToast(`Davet kodu kopyalandı: ${group.code}`);
  };

  const handleAddMember = (person: {
    id: string;
    name: string;
    institution: string;
    countryIso2: string;
  }) => {
    updateCurrentGroup((g) => {
      const baseMembers =
        g.members && g.members.length > 0 ? g.members : members;
      const nextMembers: GroupMemberEntry[] = [
        ...baseMembers,
        {
          id: `gm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: person.name,
          institution: person.institution,
          countryIso2: person.countryIso2,
          erasmusRole: ERASMUS_GROUP_ROLES[6],
          isCoordinator: false,
        },
      ];
      return {
        ...g,
        members: nextMembers,
        memberCount: nextMembers.length,
        summaryLine: `${nextMembers.length} Üye · ${(g.projects || []).length} Proje`,
      };
    });
    showToast(`${person.name} gruba eklendi.`);
  };

  const handleRoleChange = (memberId: string, erasmusRole: string) => {
    updateCurrentGroup((g) => ({
      ...g,
      members: (g.members && g.members.length > 0 ? g.members : members).map(
        (m) => (m.id === memberId ? { ...m, erasmusRole } : m)
      ),
    }));
    showToast("Üyenin Erasmus+ görevi güncellendi.");
  };

  const handleRemoveMember = (member: GroupMemberEntry) => {
    updateCurrentGroup((g) => {
      const nextMembers = (
        g.members && g.members.length > 0 ? g.members : members
      ).filter((m) => m.id !== member.id);
      return {
        ...g,
        members: nextMembers,
        memberCount: nextMembers.length,
        summaryLine: `${nextMembers.length} Üye · ${(g.projects || []).length} Proje`,
      };
    });
    showToast(`${member.name} gruptan çıkarıldı.`);
  };

  const handleBlockMember = (member: GroupMemberEntry) => {
    updateCurrentGroup((g) => {
      const nextMembers = (
        g.members && g.members.length > 0 ? g.members : members
      ).filter((m) => m.id !== member.id);
      const nextBlocked = [
        { id: member.id, name: member.name, institution: member.institution },
        ...(g.blockedMembers || []),
      ];
      return {
        ...g,
        members: nextMembers,
        blockedMembers: nextBlocked,
        memberCount: nextMembers.length,
        summaryLine: `${nextMembers.length} Üye · ${(g.projects || []).length} Proje`,
      };
    });
    showToast(`${member.name} engellendi ve gruptan çıkarıldı.`);
  };

  const handleUnblockMember = (name: string) => {
    updateCurrentGroup((g) => ({
      ...g,
      blockedMembers: (g.blockedMembers || []).filter((b) => b.name !== name),
    }));
    showToast(`${name} engel listesinden çıkarıldı.`);
  };

  const handleCreateGroupProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    const created: GroupProjectEntry = {
      id: `gp-${Date.now()}`,
      title: projTitle.trim(),
      actionCode: projAction,
      callYear: projYear,
      summary: projSummary.trim() || undefined,
      createdBy: profile.coordinatorName || "Koordinatör",
      createdAt: new Date().toLocaleDateString("tr-TR"),
      status: "draft",
    };
    updateCurrentGroup((g) => {
      const nextProjects = [created, ...(g.projects || [])];
      return {
        ...g,
        projects: nextProjects,
        summaryLine: `${members.length} Üye · ${nextProjects.length} Proje`,
      };
    });
    setProjTitle("");
    setProjSummary("");
    showToast(`"${created.title}" bu grubun projeleri arasına eklendi.`);
  };

  const handleDeleteGroupProject = (projectId: string) => {
    updateCurrentGroup((g) => {
      const nextProjects = (g.projects || []).filter((p) => p.id !== projectId);
      return {
        ...g,
        projects: nextProjects,
        summaryLine: `${members.length} Üye · ${nextProjects.length} Proje`,
      };
    });
    showToast("Grup projesi kaldırıldı.");
  };

  const handleOpenProjectInEditor = (proj: GroupProjectEntry) => {
    if (!group) return;
    resetDraftToTemplate(proj.actionCode, proj.callYear);
    updateDraft({
      title: `[${group.title}] ${proj.title}`,
    });
    router.push(
      `/gelistirme?mode=manual&group=${encodeURIComponent(group.id)}&project=${encodeURIComponent(proj.id)}`
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const assignee =
      taskAssignee || members[0]?.name || profile.coordinatorName || "Üye";
    const entry: GroupTaskEntry = {
      id: `gt-${Date.now()}`,
      title: taskTitle.trim(),
      assigneeName: assignee,
      erasmusRole: taskRole,
      dueLabel: taskDue.trim() || "Planlanıyor",
      completed: false,
    };
    updateCurrentGroup((g) => ({
      ...g,
      tasks: [entry, ...(g.tasks || [])],
    }));
    setTaskTitle("");
    showToast(`Görev "${assignee}" üyesine atandı.`);
  };

  return (
    <AppShell pageBadge="PROJE GRUBU">
      <main className="w-full max-w-[960px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-md sm:py-gutter-lg flex flex-col gap-gutter-md">
        {!loaded ? (
          <div className="em-glass-panel rounded-md p-gutter-xl text-center text-body-sm text-light-on-surface-variant">
            Grup bilgileri yükleniyor...
          </div>
        ) : !group ? (
          <div className="em-glass-panel rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
            <Users className="w-8 h-8 text-light-primary" />
            <h1 className="font-headline text-title-lg">
              Proje grubu bulunamadı
            </h1>
            <p className="text-body-sm text-light-on-surface-variant">
              Bu grup silinmiş olabilir veya henüz katılmamış olabilirsiniz.
            </p>
            <Link
              href="/gruplar"
              className="em-btn-primary px-4 py-2 rounded-sm font-label text-label-sm"
            >
              Tüm Gruplarıma Dön
            </Link>
          </div>
        ) : (
          <>
            {/* Sade Grup Başlık Kartı */}
            <header className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-sm bg-light-secondary text-white">
                      {group.actionCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded-sm bg-white border border-light-outline-variant hover:border-light-primary"
                    >
                      <span>{group.code}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                  <h1 className="font-headline text-headline-md text-light-on-surface">
                    {group.title}
                  </h1>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {group.detailLine} ·{" "}
                    <strong>Koordinatör:</strong>{" "}
                    {group.coordinatorName || profile.coordinatorName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMentorModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border border-amber-300 bg-gradient-to-r from-amber-50 to-violet-50 text-amber-950 hover:from-amber-100 hover:to-violet-100 hover:border-amber-400 transition-colors"
                  >
                    <GraduationCap className="w-4 h-4 text-amber-700" />
                    <span>Mentör Dahil Et</span>
                    {groupMentors.length > 0 && (
                      <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber-600 text-white font-mono text-[10px] leading-none">
                        {groupMentors.length}
                      </span>
                    )}
                  </button>
                  <Link
                    href={`/mesajlar?tab=group&group=${encodeURIComponent(group.id)}`}
                    className="em-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Grup Sohbeti</span>
                  </Link>
                  <Link
                    href="/gruplar"
                    className="em-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 rounded-sm font-label text-label-sm"
                  >
                    Tüm Gruplar
                  </Link>
                </div>
              </div>

              {toast && (
                <div className="px-3 py-2 rounded-sm bg-emerald-50 border border-emerald-400 text-emerald-900 text-body-sm">
                  {toast}
                </div>
              )}

              {/* 3 Sade Sekme */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-light-outline-variant/60">
                <button
                  type="button"
                  onClick={() => setTab("projects")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm border transition-colors ${
                    tab === "projects"
                      ? "bg-light-primary text-white border-light-primary"
                      : "bg-white/85 text-light-on-surface border-light-outline-variant hover:border-light-primary"
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Grup Projeleri ({projects.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("members")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm border transition-colors ${
                    tab === "members"
                      ? "bg-light-primary text-white border-light-primary"
                      : "bg-white/85 text-light-on-surface border-light-outline-variant hover:border-light-primary"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Üyeler &amp; Roller ({members.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("tasks")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm border transition-colors ${
                    tab === "tasks"
                      ? "bg-light-primary text-white border-light-primary"
                      : "bg-white/85 text-light-on-surface border-light-outline-variant hover:border-light-primary"
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>Görevler ({tasks.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("mentor")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm border transition-colors ${
                    tab === "mentor"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-white/85 text-amber-950 border-amber-300/80 hover:border-amber-500"
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Mentör ({groupMentors.length})</span>
                </button>
              </div>
            </header>

            {/* SEKME 1: GRUP PROJELERİ (Kişisel projelerden tamamen ayrı!) */}
            {tab === "projects" && (
              <section className="flex flex-col gap-gutter-md">
                <form
                  onSubmit={handleCreateGroupProject}
                  className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3"
                >
                  <div className="flex items-center gap-2">
                    <FolderPlus className="w-5 h-5 text-light-primary" />
                    <div>
                      <h2 className="font-title text-title-md text-light-on-surface">
                        Yeni Ortak Grup Projesi Başlat
                      </h2>
                      <p className="text-[12px] text-light-on-surface-variant">
                        Buradaki projeler kişisel projelerinizden ayrı tutulur; tüm grup üyeleriyle ortak yürütülür.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_100px] gap-2">
                    <input
                      type="text"
                      required
                      value={projTitle}
                      onChange={(e) => setProjTitle(e.target.value)}
                      placeholder="Grup proje başlığı (örn. Dijital Öğretmen Akademisi)..."
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                    />
                    <select
                      value={projAction}
                      onChange={(e) => setProjAction(e.target.value as ActionCode)}
                      aria-label="Proje eylem türü"
                      className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white font-mono text-[12px]"
                    >
                      {ACTION_CODES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={projYear}
                      onChange={(e) => setProjYear(Number(e.target.value) as CallYear)}
                      aria-label="Çağrı yılı"
                      className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white font-mono text-[12px]"
                    >
                      <option value={2026}>2026</option>
                      <option value={2027}>2027</option>
                    </select>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={projSummary}
                      onChange={(e) => setProjSummary(e.target.value)}
                      placeholder="Kısa amaç veya not (isteğe bağlı)..."
                      className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                    />
                    <button
                      type="submit"
                      className="em-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm font-label text-label-sm shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Grup Projesi Oluştur</span>
                    </button>
                  </div>
                </form>

                <div className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Bu Grubun Projeleri ({projects.length})
                  </h2>
                  {projects.length === 0 ? (
                    <p className="text-body-sm text-light-on-surface-variant text-center py-6">
                      Bu grupta henüz oluşturulmuş bir ortak proje yok. Yukarıdaki formdan ilk grup projesini başlatabilirsiniz.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {projects.map((p) => (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-sm bg-white/90 border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary">
                                {p.actionCode} · {p.callYear}
                              </span>
                              <span className="text-[11px] text-light-on-surface-variant">
                                {p.createdBy} · {p.createdAt}
                              </span>
                            </div>
                            <strong className="font-label text-label-md text-light-on-surface">
                              {p.title}
                            </strong>
                            {p.summary && (
                              <span className="text-body-sm text-light-on-surface-variant">
                                {p.summary}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenProjectInEditor(p)}
                              className="em-btn-primary px-3 py-1.5 rounded-sm font-label text-label-sm"
                            >
                              10 Adımlı Editörde Aç →
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGroupProject(p.id)}
                              aria-label={`${p.title} projesini sil`}
                              className="p-1.5 rounded-sm border border-light-outline-variant text-light-error hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* SEKME 2: ÜYELER & ROLLER (Ekle / Sil / Engelle / Erasmus+ Rolü) */}
            {tab === "members" && (
              <section className="flex flex-col gap-gutter-md">
                <div className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-light-primary" />
                    <h2 className="font-title text-title-md text-light-on-surface">
                      Gruba Üye Ekle
                    </h2>
                  </div>
                  <div className="relative flex items-center">
                    <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
                    <input
                      type="search"
                      value={memberQuery}
                      onChange={(e) => setMemberQuery(e.target.value)}
                      placeholder="Arkadaşlarınız veya kayıtlı kullanıcılar arasında ara..."
                      className="w-full pl-9 pr-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                    />
                  </div>
                  {candidateUsers.length === 0 ? (
                    <p className="text-body-sm text-light-on-surface-variant">
                      Eklenebilecek başka arkadaş veya kayıtlı kullanıcı bulunmuyor.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                      {candidateUsers.map((person) => (
                        <div
                          key={person.id}
                          className="p-2.5 rounded-sm bg-white/90 border border-light-outline-variant flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-label text-label-sm truncate">
                              {person.name} ({person.countryIso2})
                            </div>
                            <div className="text-[11px] text-light-on-surface-variant truncate">
                              {person.institution}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddMember(person)}
                            className="em-btn-primary px-2.5 py-1 rounded-sm font-label text-[11px] shrink-0"
                          >
                            + Ekle
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-3">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Mevcut Grup Üyeleri ({members.length})
                  </h2>
                  <div className="flex flex-col gap-2">
                    {members.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 rounded-sm bg-white/90 border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-label text-label-md flex items-center gap-1.5">
                            {m.isCoordinator && (
                              <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                            )}
                            <span>
                              {m.name} ({m.countryIso2})
                            </span>
                          </div>
                          <div className="text-[12px] text-light-on-surface-variant truncate">
                            {m.institution}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={m.erasmusRole}
                            onChange={(e) => handleRoleChange(m.id, e.target.value)}
                            aria-label={`${m.name} Erasmus görevi`}
                            className="px-2 py-1.5 rounded-sm border border-light-outline-variant bg-white text-[11.5px] max-w-[240px]"
                          >
                            {ERASMUS_GROUP_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                          {!m.isCoordinator && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(m)}
                                title="Gruptan çıkar"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-light-error hover:bg-red-50 text-[11px]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Çıkar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBlockMember(m)}
                                title="Engelle"
                                className="p-1.5 rounded-sm border border-red-200 bg-red-50 text-red-700"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {blocked.length > 0 && (
                    <details className="pt-2 border-t border-light-outline-variant">
                      <summary className="cursor-pointer text-[12px] font-label text-light-error">
                        Engellenen Üyeler ({blocked.length})
                      </summary>
                      <div className="pt-2 flex flex-col gap-1.5">
                        {blocked.map((b) => (
                          <div
                            key={b.id}
                            className="p-2 rounded-sm bg-red-50/70 border border-red-200 flex items-center justify-between text-[12px]"
                          >
                            <span>
                              {b.name} · {b.institution}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUnblockMember(b.name)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm border border-emerald-400 bg-white text-emerald-800 text-[11px]"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Engeli Kaldır</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </section>
            )}

            {/* SEKME 3: GÖREVLER */}
            {tab === "tasks" && (
              <section className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-4">
                <h2 className="font-title text-title-md text-light-on-surface">
                  Grup İçi Erasmus+ Görev Dağılımı
                </h2>

                <form
                  onSubmit={handleAddTask}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_160px_180px_110px_auto] gap-2"
                >
                  <input
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Görev açıklaması..."
                    className="px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                  />
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    aria-label="Sorumlu üye"
                    className="px-2 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                  >
                    <option value="">Üye seçin</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={taskRole}
                    onChange={(e) => setTaskRole(e.target.value)}
                    aria-label="Görev rolü"
                    className="px-2 py-2 rounded-sm border border-light-outline-variant bg-white text-[11.5px]"
                  >
                    {ERASMUS_GROUP_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    placeholder="Tarih"
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                  />
                  <button
                    type="submit"
                    className="em-btn-primary px-3.5 py-2 rounded-sm font-label text-label-sm"
                  >
                    Ata
                  </button>
                </form>

                {tasks.length === 0 ? (
                  <p className="text-body-sm text-light-on-surface-variant text-center py-6">
                    Henüz görev atanmadı.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {tasks.map((tk) => (
                      <div
                        key={tk.id}
                        className="p-3 rounded-sm bg-white/90 border border-light-outline-variant flex items-center justify-between gap-2 text-body-sm"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentGroup((g) => ({
                              ...g,
                              tasks: (g.tasks || []).map((x) =>
                                x.id === tk.id
                                  ? { ...x, completed: !x.completed }
                                  : x
                              ),
                            }))
                          }
                          className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 ${
                              tk.completed
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "border-light-outline-variant bg-white"
                            }`}
                          >
                            {tk.completed && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`block font-medium ${
                                tk.completed ? "line-through opacity-60" : ""
                              }`}
                            >
                              {tk.title}
                            </span>
                            <span className="text-[11px] text-light-on-surface-variant">
                              {tk.assigneeName} · {tk.erasmusRole} · {tk.dueLabel}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentGroup((g) => ({
                              ...g,
                              tasks: (g.tasks || []).filter((x) => x.id !== tk.id),
                            }))
                          }
                          className="p-1.5 rounded-sm text-light-error hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
            {/* SEKME 4: MENTÖR */}
            {tab === "mentor" && (
              <section className="em-glass-panel rounded-md p-gutter-md sm:p-gutter-lg flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-amber-700" />
                    <h2 className="font-title text-title-md text-light-on-surface">
                      Grup Mentör Desteği ({groupMentors.length})
                    </h2>
                  </div>
                  {groupMentors.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMentorModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Yeni Mentör Dahil Et</span>
                    </button>
                  )}
                </div>

                {groupMentors.length === 0 ? (
                  <div className="rounded-md border border-dashed border-amber-300 bg-gradient-to-br from-amber-50/70 via-white to-violet-50/50 p-gutter-lg text-center flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div className="max-w-lg flex flex-col gap-1">
                      <h3 className="font-title text-title-md text-light-on-surface">
                        Bu gruba henüz bir mentör dahil edilmedi
                      </h3>
                      <p className="text-body-sm text-light-on-surface-variant">
                        Proje grupları; başvuru metni yazımı, bütçe planlaması ve
                        kalite kontrol süreçlerinde rehberlik almak için ücretli
                        Erasmus+ mentörlerini gruba davet edebilir.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMentorModalOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-sm font-label text-label-sm bg-gradient-to-r from-amber-600 to-violet-600 text-white hover:from-amber-700 hover:to-violet-700 transition-colors shadow-sm"
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>Mentörleri İncele ve Dahil Et</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {groupMentors.map((m) => {
                      const statusLabel =
                        m.status === "active"
                          ? "Aktif"
                          : m.status === "completed"
                            ? "Tamamlandı"
                            : "Talep Gönderildi";
                      const statusClass =
                        m.status === "active"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : m.status === "completed"
                            ? "bg-slate-100 text-slate-700 border-slate-200"
                            : "bg-amber-50 text-amber-800 border-amber-200";

                      return (
                        <div
                          key={m.id}
                          className="p-4 rounded-md bg-white/95 border border-light-outline-variant shadow-sm flex flex-col gap-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <strong className="font-label text-label-md text-light-on-surface">
                                  {m.mentorName}
                                </strong>
                                <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                                  {m.mentorCountryIso2}
                                </span>
                              </div>
                              <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                                {m.mentorTitle}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full border font-label text-[10.5px] ${statusClass}`}
                            >
                              {statusLabel}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 p-2.5 rounded-sm bg-amber-50/50 border border-amber-200/60 text-[12px]">
                            <div className="flex flex-col">
                              <span className="text-[10.5px] text-light-on-surface-variant">
                                Çalışma Modeli
                              </span>
                              <span className="font-label text-light-on-surface">
                                {m.engagementType === "package"
                                  ? "Tam Proje Paketi"
                                  : "Saatlik Danışmanlık"}
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10.5px] text-light-on-surface-variant">
                                Anlaşılan Ücret
                              </span>
                              <span className="font-mono font-semibold text-amber-900">
                                {formatFeeEur(m.agreedFeeEur)}
                              </span>
                            </div>
                          </div>

                          {m.scopeNote && (
                            <p className="text-body-sm text-light-on-surface-variant bg-light-surface-container-low/70 p-2 rounded-sm border border-light-outline-variant/60">
                              {m.scopeNote}
                            </p>
                          )}

                          {typeof m.userRating === "number" && (
                            <div className="flex items-center gap-1.5 text-[12px] text-amber-700">
                              <div className="inline-flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3.5 h-3.5 ${
                                      star <= (m.userRating || 0)
                                        ? "fill-amber-500 text-amber-500"
                                        : "text-slate-300"
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="font-mono font-medium">
                                {m.userRating.toFixed(1)}
                              </span>
                              {m.userReview && (
                                <span className="text-light-on-surface-variant truncate">
                                  · {m.userReview}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant/60 mt-auto">
                            <button
                              type="button"
                              onClick={() => setMentorModalOpen(true)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm bg-light-primary text-white hover:opacity-95 transition-opacity"
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>Detay / Puan Ver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                removeGroupMentor(m.mentorId);
                                showToast(`${m.mentorName} gruptan çıkarıldı.`);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-light-outline-variant text-light-error hover:bg-red-50 font-label text-label-sm transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Mentörü Çıkar</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <MentorDirectoryModal
              open={mentorModalOpen}
              onClose={() => setMentorModalOpen(false)}
              scopeKey={`group:${groupId}`}
              scopeTitle={group.title}
              scopeKind="group"
              defaultActionCode={group.actionCode}
              onAssigned={(rec) =>
                showToast(`${rec.mentorName} gruba mentör olarak dahil edildi.`)
              }
            />
          </>
        )}
      </main>
    </AppShell>
  );
}
