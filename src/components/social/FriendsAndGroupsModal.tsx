"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Ban,
  Check,
  ClipboardList,
  Crown,
  LogIn,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ActionCode } from "@/lib/erasmus/rules";
import { ColleagueConnection } from "@/lib/erasmus/demo-data";

export interface GroupMemberEntry {
  id: string;
  name: string;
  institution: string;
  countryIso2: string;
  erasmusRole: string;
  isCoordinator?: boolean;
}

export interface GroupTaskEntry {
  id: string;
  title: string;
  assigneeName: string;
  erasmusRole: string;
  dueLabel: string;
  completed: boolean;
}

export interface CustomProjectGroup {
  id: string;
  code: string;
  title: string;
  actionCode: ActionCode;
  summaryLine: string;
  detailLine: string;
  memberCount: number;
  statusLabel: string;
  isJoined: boolean;
  isCustom?: boolean;
  coordinatorName?: string;
  members?: GroupMemberEntry[];
  blockedMembers?: { id: string; name: string; institution: string }[];
  tasks?: GroupTaskEntry[];
}

export type SocialModalMode =
  | "friends"
  | "add_friend"
  | "groups"
  | "join_group";

export const ERASMUS_GROUP_ROLES: string[] = [
  "Proje Koordinatörü (Yönetim & UA İletişimi)",
  "Bütçe & Mali Yönetim Sorumlusu",
  "Hareketlilik & Lojistik Sorumlusu (Seyahat/Vize/Konaklama)",
  "Yaygınlaştırma & Görünürlük Sorumlusu (EPALE / ESEP / Sosyal Medya)",
  "Ölçme, Değerlendirme & Kalite Güvencesi Uzmanı",
  "Kapsayıcılık, Risk & Güvenlik Sorumlusu",
  "İçerik, Müfredat & Öğrenme Çıktıları Geliştirici",
  "Raporlama, Europass & Belgelendirme Sorumlusu",
];

const DIRECTORY_PROFILES = [
  {
    id: "dir-marco",
    name: "Marco Rossi",
    institution: "Liceo Galileo Galilei",
    countryIso2: "IT",
    city: "Bologna",
  },
  {
    id: "dir-sofia",
    name: "Sofia García",
    institution: "IES Joan Miró",
    countryIso2: "ES",
    city: "Barcelona",
  },
  {
    id: "dir-piotr",
    name: "Piotr Kowalski",
    institution: "Zespół Szkół Ekologicznych",
    countryIso2: "PL",
    city: "Kraków",
  },
  {
    id: "dir-elena",
    name: "Elena Papadopoulou",
    institution: "2nd Lyceum of Thessaloniki",
    countryIso2: "GR",
    city: "Selanik",
  },
  {
    id: "dir-anders",
    name: "Anders Lindholm",
    institution: "Uppsala Gymnasium",
    countryIso2: "SE",
    city: "Uppsala",
  },
  {
    id: "dir-katarina",
    name: "Katarína Nováková",
    institution: "Gymnázium Bratislava",
    countryIso2: "SK",
    city: "Bratislava",
  },
  {
    id: "dir-joao",
    name: "João Ferreira",
    institution: "Agrupamento de Escolas do Porto",
    countryIso2: "PT",
    city: "Porto",
  },
  {
    id: "dir-hannah",
    name: "Hannah Vermeer",
    institution: "Utrecht College",
    countryIso2: "NL",
    city: "Utrecht",
  },
  {
    id: "dir-lukas",
    name: "Lukas Weber",
    institution: "Gymnasium am Stadtpark",
    countryIso2: "DE",
    city: "Köln",
  },
  {
    id: "dir-claire",
    name: "Claire Dubois",
    institution: "Lycée Saint-Exupéry",
    countryIso2: "FR",
    city: "Lyon",
  },
];

const ACTION_CODES: ActionCode[] = [
  "KA122-SCH",
  "KA122-ADU",
  "KA121-VET",
  "KA210-SCH",
  "KA210-ADU",
  "KA210-YOU",
  "KA220-SCH",
];

interface BlockedPerson {
  id: string;
  name: string;
  institution: string;
  countryIso2: string;
}

interface FriendsAndGroupsModalProps {
  open: boolean;
  initialMode: SocialModalMode;
  onClose: () => void;
  currentUserName: string;
  currentUserInstitution: string;
  currentUserCountry: string;
  colleagues: ColleagueConnection[];
  onInviteColleague: (
    name: string,
    institution: string,
    countryIso2: string,
    city: string
  ) => { ok: boolean; reason?: string };
  onAcceptColleague: (id: string) => void;
  onRemoveColleague: (id: string) => void;
  onAddParticipant: (p: { name: string; country: string; role: string }) => void;
  myGroups: CustomProjectGroup[];
  onJoinGroup: (group: CustomProjectGroup) => void;
  onUpdateGroup: (group: CustomProjectGroup) => void;
  onLeaveGroup: (groupId: string) => void;
  onCreateGroup: (group: CustomProjectGroup) => void;
  onJoinRoomCode: (code: string) => void;
  onOpenGroupInEditor: (group: CustomProjectGroup) => void;
  onOpenShareForProject: () => void;
}

export function FriendsAndGroupsModal({
  open,
  initialMode,
  onClose,
  currentUserName,
  currentUserInstitution,
  currentUserCountry,
  colleagues,
  onInviteColleague,
  onAcceptColleague,
  onRemoveColleague,
  onAddParticipant,
  myGroups,
  onJoinGroup,
  onUpdateGroup,
  onLeaveGroup,
  onCreateGroup,
  onJoinRoomCode,
  onOpenGroupInEditor,
  onOpenShareForProject,
}: FriendsAndGroupsModalProps) {
  const [mode, setMode] = useState<SocialModalMode>(initialMode);
  const [searchTerm, setSearchTerm] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Blocked friends (persisted)
  const [blockedPeople, setBlockedPeople] = useState<BlockedPerson[]>([]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("erasmovel_blocked_friends_v1");
      if (raw) setBlockedPeople(JSON.parse(raw) as BlockedPerson[]);
    } catch {
      // ignore
    }
  }, []);

  const persistBlocked = (next: BlockedPerson[]) => {
    setBlockedPeople(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("erasmovel_blocked_friends_v1", JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  };

  // Group management panel
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState("");
  const [newTaskRole, setNewTaskRole] = useState(ERASMUS_GROUP_ROLES[2]);
  const [newTaskDue, setNewTaskDue] = useState("Mart 2027");
  const [memberSearch, setMemberSearch] = useState("");

  // Join / Create group
  const [joinCode, setJoinCode] = useState("");
  const [newGroupTitle, setNewGroupTitle] = useState("");
  const [newGroupAction, setNewGroupAction] = useState<ActionCode>("KA122-ADU");
  const [newGroupDesc, setNewGroupDesc] = useState("");

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setSearchTerm("");
    setFeedback(null);
    setActiveGroupId(null);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const q = searchTerm.trim().toLowerCase();

  const isBlocked = (name: string) =>
    blockedPeople.some((b) => b.name.toLowerCase() === name.toLowerCase());

  const filteredColleagues = useMemo(
    () =>
      colleagues.filter(
        (c) =>
          !blockedPeople.some((b) => b.name.toLowerCase() === c.name.toLowerCase()) &&
          (!q ||
            c.name.toLowerCase().includes(q) ||
            c.institution.toLowerCase().includes(q) ||
            c.countryIso2.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q))
      ),
    [colleagues, blockedPeople, q]
  );

  // Search-by-name directory (manual add form intentionally removed)
  const searchDirectoryResults = useMemo(() => {
    if (!q) return [];
    return DIRECTORY_PROFILES.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.institution.toLowerCase().includes(q) ||
        p.countryIso2.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredMyGroups = useMemo(
    () =>
      myGroups.filter(
        (g) =>
          !q ||
          g.title.toLowerCase().includes(q) ||
          g.code.toLowerCase().includes(q) ||
          g.actionCode.toLowerCase().includes(q) ||
          g.detailLine.toLowerCase().includes(q)
      ),
    [myGroups, q]
  );

  if (!open) return null;

  const isFriendsArea = mode === "friends" || mode === "add_friend";
  const activeGroup = myGroups.find((g) => g.id === activeGroupId) || null;

  const handleBlockFriend = (c: { id: string; name: string; institution: string; countryIso2: string }) => {
    onRemoveColleague(c.id);
    if (!isBlocked(c.name)) {
      persistBlocked([
        { id: `blk-${Date.now()}`, name: c.name, institution: c.institution, countryIso2: c.countryIso2 },
        ...blockedPeople,
      ]);
    }
    setFeedback({ type: "ok", text: `${c.name} engellendi.` });
  };

  const handleUnblockFriend = (name: string) => {
    persistBlocked(blockedPeople.filter((b) => b.name.toLowerCase() !== name.toLowerCase()));
    setFeedback({ type: "ok", text: `${name} engel listesinden çıkarıldı.` });
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    onJoinRoomCode(clean);
    const exists = myGroups.some((g) => g.code.toUpperCase() === clean);
    if (!exists) {
      onJoinGroup({
        id: `grp-${Date.now()}`,
        code: clean,
        title: `Oda: ${clean}`,
        actionCode: "KA122-ADU",
        summaryLine: "1 Üye · Katılındı",
        detailLine: `Davet kodu (${clean}) ile katılınan ortak Erasmus+ proje grubu.`,
        memberCount: 1,
        statusLabel: "Aktif Oda",
        isJoined: true,
        isCustom: true,
        coordinatorName: currentUserName,
        members: [
          {
            id: "m-self",
            name: currentUserName,
            institution: currentUserInstitution,
            countryIso2: currentUserCountry,
            erasmusRole: ERASMUS_GROUP_ROLES[0],
            isCoordinator: true,
          },
        ],
        blockedMembers: [],
        tasks: [],
      });
    }
    setFeedback({ type: "ok", text: `"${clean}" grubuna / odasına katıldınız.` });
    setJoinCode("");
    setMode("groups");
  };

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newGroupTitle.trim();
    if (!cleanTitle) return;
    const code = `${newGroupAction}-${cleanTitle.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "GRP"}-2027`;
    const created: CustomProjectGroup = {
      id: `grp-custom-${Date.now()}`,
      code,
      title: cleanTitle,
      actionCode: newGroupAction,
      summaryLine: "1 Üye · Koordinatör: " + currentUserName,
      detailLine: newGroupDesc.trim() || `${newGroupAction} kapsamında oluşturulan ortak proje grubu.`,
      memberCount: 1,
      statusLabel: "Koordinatörsünüz",
      isJoined: true,
      isCustom: true,
      coordinatorName: currentUserName,
      members: [
        {
          id: "m-owner",
          name: currentUserName,
          institution: currentUserInstitution,
          countryIso2: currentUserCountry,
          erasmusRole: ERASMUS_GROUP_ROLES[0],
          isCoordinator: true,
        },
      ],
      blockedMembers: [],
      tasks: [],
    };
    onCreateGroup(created);
    setFeedback({ type: "ok", text: `"${cleanTitle}" grubu kuruldu. Grup Koordinatörü olarak üye ve görev atayabilirsiniz.` });
    setNewGroupTitle("");
    setNewGroupDesc("");
    setActiveGroupId(created.id);
    setMode("groups");
  };

  const addMemberToGroup = (group: CustomProjectGroup, person: { id: string; name: string; institution: string; countryIso2: string }) => {
    const members = group.members || [];
    const blocked = group.blockedMembers || [];
    if (blocked.some((b) => b.name.toLowerCase() === person.name.toLowerCase())) {
      setFeedback({ type: "err", text: `${person.name} bu grupta engellenmiş durumda.` });
      return;
    }
    if (members.some((m) => m.name.toLowerCase() === person.name.toLowerCase())) {
      setFeedback({ type: "err", text: `${person.name} zaten bu grupta.` });
      return;
    }
    const nextMembers: GroupMemberEntry[] = [
      ...members,
      {
        id: `gm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: person.name,
        institution: person.institution,
        countryIso2: person.countryIso2,
        erasmusRole: ERASMUS_GROUP_ROLES[6],
        isCoordinator: false,
      },
    ];
    onUpdateGroup({
      ...group,
      members: nextMembers,
      memberCount: nextMembers.length,
      summaryLine: `${nextMembers.length} Üye · ${(group.tasks || []).length} Görev`,
    });
    setFeedback({ type: "ok", text: `${person.name} gruba eklendi.` });
  };

  const updateMemberRole = (group: CustomProjectGroup, memberId: string, erasmusRole: string) => {
    const nextMembers = (group.members || []).map((m) =>
      m.id === memberId ? { ...m, erasmusRole } : m
    );
    onUpdateGroup({ ...group, members: nextMembers });
    setFeedback({ type: "ok", text: "Üyenin Erasmus+ görev rolü güncellendi." });
  };

  const removeMemberFromGroup = (group: CustomProjectGroup, memberId: string) => {
    const nextMembers = (group.members || []).filter((m) => m.id !== memberId);
    onUpdateGroup({
      ...group,
      members: nextMembers,
      memberCount: nextMembers.length,
      summaryLine: `${nextMembers.length} Üye · ${(group.tasks || []).length} Görev`,
    });
    setFeedback({ type: "ok", text: "Üye gruptan çıkarıldı." });
  };

  const blockMemberInGroup = (group: CustomProjectGroup, member: GroupMemberEntry) => {
    const nextMembers = (group.members || []).filter((m) => m.id !== member.id);
    const nextBlocked = [
      { id: member.id, name: member.name, institution: member.institution },
      ...(group.blockedMembers || []),
    ];
    onUpdateGroup({
      ...group,
      members: nextMembers,
      blockedMembers: nextBlocked,
      memberCount: nextMembers.length,
      summaryLine: `${nextMembers.length} Üye · ${(group.tasks || []).length} Görev`,
    });
    setFeedback({ type: "ok", text: `${member.name} gruptan çıkarıldı ve engellendi.` });
  };

  const unblockMemberInGroup = (group: CustomProjectGroup, name: string) => {
    onUpdateGroup({
      ...group,
      blockedMembers: (group.blockedMembers || []).filter((b) => b.name !== name),
    });
    setFeedback({ type: "ok", text: `${name} grubun engel listesinden çıkarıldı.` });
  };

  const handleAssignTask = (e: React.FormEvent, group: CustomProjectGroup) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskAssignee) return;
    const nextTasks: GroupTaskEntry[] = [
      {
        id: `gt-${Date.now()}`,
        title: newTaskTitle.trim(),
        assigneeName: newTaskAssignee,
        erasmusRole: newTaskRole,
        dueLabel: newTaskDue.trim() || "Planlanıyor",
        completed: false,
      },
      ...(group.tasks || []),
    ];
    onUpdateGroup({
      ...group,
      tasks: nextTasks,
      summaryLine: `${(group.members || []).length} Üye · ${nextTasks.length} Görev`,
    });
    setNewTaskTitle("");
    setFeedback({ type: "ok", text: `Görev "${newTaskAssignee}" üyesine atandı.` });
  };

  const toggleGroupTask = (group: CustomProjectGroup, taskId: string) => {
    onUpdateGroup({
      ...group,
      tasks: (group.tasks || []).map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    });
  };

  const deleteGroupTask = (group: CustomProjectGroup, taskId: string) => {
    const nextTasks = (group.tasks || []).filter((t) => t.id !== taskId);
    onUpdateGroup({
      ...group,
      tasks: nextTasks,
      summaryLine: `${(group.members || []).length} Üye · ${nextTasks.length} Görev`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isFriendsArea ? "Arkadaşlarım ve Arkadaş Ara" : "Proje Gruplarım ve Görev Dağılımı"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[740px] max-h-[90vh] bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm shadow-xl flex flex-col overflow-hidden">
        <header className="px-5 py-3.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isFriendsArea ? (
              <Users className="w-5 h-5 text-light-primary" aria-hidden="true" />
            ) : (
              <LogIn className="w-5 h-5 text-light-secondary" aria-hidden="true" />
            )}
            <h2 className="font-headline text-title-md text-light-on-surface">
              {isFriendsArea
                ? "Arkadaşlarım & Kişi Arama"
                : activeGroup
                ? `${activeGroup.title} — Koordinatör Paneli`
                : "Proje Gruplarım & Koordinatörlük"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-error hover:bg-white"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Sekmeler */}
        <div className="px-5 pt-3 flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
          {isFriendsArea ? (
            <>
              <button
                type="button"
                onClick={() => setMode("friends")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border ${
                  mode === "friends"
                    ? "bg-light-primary text-light-on-primary border-light-primary"
                    : "bg-white text-light-on-surface border-light-outline-variant hover:border-light-primary"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Arkadaşlarım ({filteredColleagues.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("add_friend")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border ${
                  mode === "add_friend"
                    ? "bg-light-primary text-light-on-primary border-light-primary"
                    : "bg-white text-light-on-surface border-light-outline-variant hover:border-light-primary"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>İsme Göre Arkadaş Ara</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveGroupId(null);
                  setMode("groups");
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border ${
                  mode === "groups" && !activeGroup
                    ? "bg-light-secondary text-light-on-secondary border-light-secondary"
                    : "bg-white text-light-on-surface border-light-outline-variant hover:border-light-secondary"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Gruplarım ({myGroups.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveGroupId(null);
                  setMode("join_group");
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border ${
                  mode === "join_group"
                    ? "bg-light-secondary text-light-on-secondary border-light-secondary"
                    : "bg-white text-light-on-surface border-light-outline-variant hover:border-light-secondary"
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Gruba Katıl / Grup Kur</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShareForProject();
            }}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-primary text-light-primary bg-light-primary/5 hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Projeye Katılımcı Ekle</span>
          </button>
        </div>

        {/* Arama Çubuğu */}
        {!activeGroup && (
          <div className="px-5 pt-3">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
              <input
                type="search"
                autoFocus={mode === "add_friend"}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  mode === "add_friend"
                    ? "Arkadaş eklemek için isim yazın (örn: Marco, Sofia, Elena)..."
                    : isFriendsArea
                    ? "Arkadaşlarınızda isim, kurum veya ülke ara..."
                    : "Grup adı veya eylem kodu (KA122/KA210/KA220) ara..."
                }
                aria-label="Arama"
                className="w-full pl-9 pr-3 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px] focus:border-light-primary outline-none"
              />
            </div>
          </div>
        )}

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {feedback && (
            <div
              className={`p-2.5 rounded-sm border text-[12px] ${
                feedback.type === "ok"
                  ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                  : "bg-red-50 border-red-300 text-red-950"
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* ARKADAŞLARIM */}
          {mode === "friends" && (
            <div className="flex flex-col gap-3">
              {filteredColleagues.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant text-center py-6">
                  Henüz arkadaşınız yok. &ldquo;İsme Göre Arkadaş Ara&rdquo; sekmesinden isim yazarak kişi ekleyebilirsiniz.
                </p>
              ) : (
                filteredColleagues.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-sm shrink-0">
                        {c.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="font-label text-label-md text-light-on-surface truncate">
                          {c.name} ({c.countryIso2})
                        </div>
                        <div className="text-[11.5px] text-light-on-surface-variant truncate">
                          {c.institution} · {c.city}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {c.relationStatus === "pending_incoming" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onAcceptColleague(c.id)}
                            className="px-2 py-1 rounded-sm bg-emerald-700 text-white font-label text-[11px]"
                          >
                            Kabul Et
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveColleague(c.id)}
                            className="px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-light-error font-label text-[11px]"
                          >
                            Reddet
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onAddParticipant({
                                name: c.name,
                                country: c.countryIso2,
                                role: "Teacher / Öğretmen",
                              });
                              setFeedback({
                                type: "ok",
                                text: `${c.name} proje katılımcı ekibine eklendi.`,
                              });
                            }}
                            className="px-2 py-1 rounded-sm bg-light-primary/10 text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-[11px]"
                          >
                            + Katılımcı
                          </button>
                          <Link
                            href="/mesajlar"
                            onClick={onClose}
                            className="px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-light-tertiary font-label text-[11px]"
                          >
                            Mesaj
                          </Link>
                          <button
                            type="button"
                            onClick={() => onRemoveColleague(c.id)}
                            title="Arkadaşlıktan çıkar"
                            className="p-1 rounded-sm border border-light-outline-variant bg-white text-light-on-surface-variant hover:text-light-error"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBlockFriend(c)}
                            title="Engelle"
                            className="p-1 rounded-sm border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {blockedPeople.length > 0 && (
                <details className="p-3 rounded-sm border border-red-200 bg-red-50/40 text-[12px]">
                  <summary className="cursor-pointer font-label text-red-900">
                    Engellenen Kişiler ({blockedPeople.length})
                  </summary>
                  <div className="pt-2 flex flex-col gap-1.5">
                    {blockedPeople.map((b) => (
                      <div key={b.id} className="flex items-center justify-between gap-2 bg-white p-2 rounded-sm border border-red-200">
                        <span>{b.name} ({b.countryIso2}) · {b.institution}</span>
                        <button
                          type="button"
                          onClick={() => handleUnblockFriend(b.name)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-sm border border-emerald-400 text-emerald-800 text-[11px]"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          <span>Engeli Kaldır</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          )}

          {/* İSME GÖRE ARKADAŞ ARA (Manuel form kaldırıldı!) */}
          {mode === "add_friend" && (
            <div className="flex flex-col gap-2.5">
              {!q ? (
                <p className="text-body-sm text-light-on-surface-variant text-center py-8">
                  Yukarıdaki arama kutusuna bir <strong>isim, kurum veya şehir</strong> yazarak arkadaş arayıp ekleyebilirsiniz.
                </p>
              ) : searchDirectoryResults.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant text-center py-8">
                  &ldquo;{searchTerm}&rdquo; ile eşleşen kayıtlı kullanıcı bulunamadı.
                </p>
              ) : (
                searchDirectoryResults.map((ed) => {
                  const blocked = isBlocked(ed.name);
                  const alreadyAdded = colleagues.some(
                    (c) =>
                      c.name.toLowerCase() === ed.name.toLowerCase() &&
                      c.institution.toLowerCase() === ed.institution.toLowerCase()
                  );
                  return (
                    <div
                      key={ed.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-sm bg-white border border-light-outline-variant"
                    >
                      <div className="min-w-0">
                        <div className="font-label text-label-sm text-light-on-surface truncate">
                          {ed.name} ({ed.countryIso2})
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant truncate">
                          {ed.institution} · {ed.city}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {blocked ? (
                          <button
                            type="button"
                            onClick={() => handleUnblockFriend(ed.name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-emerald-400 text-emerald-800 text-[11px]"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Engeli Kaldır</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={alreadyAdded}
                              onClick={() => {
                                const r = onInviteColleague(
                                  ed.name,
                                  ed.institution,
                                  ed.countryIso2,
                                  ed.city
                                );
                                if (r.ok) {
                                  setFeedback({
                                    type: "ok",
                                    text: `${ed.name} arkadaşlarınıza eklendi.`,
                                  });
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm font-label text-[11px] ${
                                alreadyAdded
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-300"
                                  : "bg-light-primary text-light-on-primary hover:bg-light-tertiary"
                              }`}
                            >
                              {alreadyAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Eklendi</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-3.5 h-3.5" />
                                  <span>Arkadaş Ekle</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleBlockFriend({
                                  id: ed.id,
                                  name: ed.name,
                                  institution: ed.institution,
                                  countryIso2: ed.countryIso2,
                                })
                              }
                              title="Engelle"
                              className="p-1.5 rounded-sm border border-red-200 bg-red-50 text-red-700"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* PROJE GRUPLARIM (Liste) */}
          {mode === "groups" && !activeGroup && (
            <div className="flex flex-col gap-2">
              {filteredMyGroups.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant text-center py-8">
                  Henüz bir proje grubunda değilsiniz. &ldquo;Gruba Katıl / Grup Kur&rdquo; sekmesinden yeni bir grup oluşturabilir veya davet koduyla katılabilirsiniz.
                </p>
              ) : (
                filteredMyGroups.map((g) => (
                  <div
                    key={g.id}
                    className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface inline-flex items-center gap-1.5">
                        <Crown className="w-4 h-4 text-amber-600" aria-hidden="true" />
                        <span>{g.title}</span>
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-secondary/15 text-light-secondary">
                        {g.actionCode} · {g.code}
                      </span>
                    </div>
                    <p className="text-[12px] text-light-on-surface-variant">
                      {g.detailLine} · <strong>Koordinatör:</strong> {g.coordinatorName || currentUserName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveGroupId(g.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-secondary text-light-on-secondary font-label text-[11px]"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Üyeler &amp; Erasmus+ Görevleri ({(g.members || []).length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenGroupInEditor(g)}
                        className="px-2.5 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-[11px]"
                      >
                        Düzenle →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenShareForProject();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-primary text-light-primary bg-white font-label text-[11px]"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>Düzenleyici/Okuyucu Ekle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLeaveGroup(g.id)}
                        className="ml-auto px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-light-error font-label text-[11px]"
                      >
                        Grubu Sil / Ayrıl
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* AKTİF GRUP: KOORDİNATÖR PANELİ (Üye Ekle/Çıkar/Engelle + Erasmus+ Görev Atama) */}
          {mode === "groups" && activeGroup && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setActiveGroupId(null)}
                  className="text-label-sm text-light-primary hover:underline"
                >
                  ← Gruplarıma Dön
                </button>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-amber-100 text-amber-900 font-mono text-[11px]">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Grup Koordinatörü: {activeGroup.coordinatorName || currentUserName}</span>
                </span>
              </div>

              {/* Üye Ekleme (İsme göre arama) */}
              <div className="p-3 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-2">
                <span className="font-label text-label-sm">Gruba Üye Ekle (İsme Göre Ara)</span>
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Kişi adı yazın..."
                  className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-white text-[12px]"
                />
                {memberSearch.trim() && (
                  <div className="flex flex-col gap-1">
                    {DIRECTORY_PROFILES.filter((p) =>
                      p.name.toLowerCase().includes(memberSearch.trim().toLowerCase()) ||
                      p.institution.toLowerCase().includes(memberSearch.trim().toLowerCase())
                    ).map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-[12px]">
                        <span>{p.name} ({p.countryIso2}) · {p.institution}</span>
                        <button
                          type="button"
                          onClick={() => addMemberToGroup(activeGroup, p)}
                          className="px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary text-[11px]"
                        >
                          + Ekle
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Grup Üyeleri & Erasmus+ Rol Atama */}
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm">
                  Grup Üyeleri ve Erasmus+ Görev Rolleri ({(activeGroup.members || []).length})
                </span>
                {(activeGroup.members || []).map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-sm bg-white border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]"
                  >
                    <div className="min-w-0">
                      <div className="font-medium flex items-center gap-1">
                        {m.isCoordinator && <Crown className="w-3.5 h-3.5 text-amber-600" />}
                        <span>{m.name} ({m.countryIso2})</span>
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant">{m.institution}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={m.erasmusRole}
                        onChange={(e) => updateMemberRole(activeGroup, m.id, e.target.value)}
                        aria-label={`${m.name} Erasmus görevi`}
                        className="px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-[11px] max-w-[230px]"
                      >
                        {ERASMUS_GROUP_ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                      {!m.isCoordinator && (
                        <>
                          <button
                            type="button"
                            onClick={() => removeMemberFromGroup(activeGroup, m.id)}
                            title="Gruptan çıkar"
                            className="p-1 rounded-sm border border-light-outline-variant text-light-error"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => blockMemberInGroup(activeGroup, m)}
                            title="Gruptan engelle"
                            className="p-1 rounded-sm border border-red-200 bg-red-50 text-red-700"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}

                {(activeGroup.blockedMembers || []).length > 0 && (
                  <div className="p-2.5 rounded-sm bg-red-50/50 border border-red-200 text-[11.5px] flex flex-col gap-1">
                    <strong>Grupta Engellenenler ({(activeGroup.blockedMembers || []).length}):</strong>
                    {(activeGroup.blockedMembers || []).map((bm) => (
                      <div key={bm.id} className="flex items-center justify-between gap-2">
                        <span>{bm.name} ({bm.institution})</span>
                        <button
                          type="button"
                          onClick={() => unblockMemberInGroup(activeGroup, bm.name)}
                          className="text-emerald-800 underline text-[11px]"
                        >
                          Engeli Kaldır
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Koordinatör Görev Atama Formu */}
              <form
                onSubmit={(e) => handleAssignTask(e, activeGroup)}
                className="p-3 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-2"
              >
                <span className="font-label text-label-sm">Üyeye Erasmus+ Görevi Ver</span>
                <input
                  required
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Örn: Ortak okullarla seyahat/yeşil ulaşım planının hazırlanması"
                  className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-white text-[12px]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    required
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    className="px-2 py-1.5 rounded-sm border border-light-outline-variant bg-white text-[12px]"
                  >
                    <option value="">Üye seçin...</option>
                    {(activeGroup.members || []).map((m) => (
                      <option key={m.id} value={m.name}>{m.name}</option>
                    ))}
                  </select>
                  <select
                    value={newTaskRole}
                    onChange={(e) => setNewTaskRole(e.target.value)}
                    className="px-2 py-1.5 rounded-sm border border-light-outline-variant bg-white text-[11.5px]"
                  >
                    {ERASMUS_GROUP_ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newTaskDue}
                    onChange={(e) => setNewTaskDue(e.target.value)}
                    placeholder="Teslim (Örn: Mart 2027)"
                    className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-white text-[12px]"
                  />
                </div>
                <button
                  type="submit"
                  className="self-start inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-[12px]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Görev Ata</span>
                </button>
              </form>

              {/* Atanan Görev Listesi */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm">
                  Atanan Görevler ({(activeGroup.tasks || []).length})
                </span>
                {(activeGroup.tasks || []).length === 0 ? (
                  <p className="text-[12px] text-light-on-surface-variant">Henüz görev atanmadı.</p>
                ) : (
                  (activeGroup.tasks || []).map((tk) => (
                    <div
                      key={tk.id}
                      className="p-2.5 rounded-sm bg-white border border-light-outline-variant flex items-start justify-between gap-2 text-[12px]"
                    >
                      <label className="flex items-start gap-2 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={tk.completed}
                          onChange={() => toggleGroupTask(activeGroup, tk.id)}
                          className="mt-0.5"
                        />
                        <div>
                          <div className={tk.completed ? "line-through text-light-on-surface-variant" : "font-medium"}>
                            {tk.title}
                          </div>
                          <div className="text-[11px] text-light-on-surface-variant">
                            <strong>{tk.assigneeName}</strong> · {tk.erasmusRole} · Teslim: {tk.dueLabel}
                          </div>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteGroupTask(activeGroup, tk.id)}
                        className="p-1 text-light-error"
                        title="Görevi sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* GRUBA KATIL / GRUP KUR */}
          {mode === "join_group" && (
            <div className="flex flex-col gap-4">
              <form
                onSubmit={handleJoinByCode}
                className="p-3.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col sm:flex-row gap-2 sm:items-end"
              >
                <label className="flex-1 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Grup / Oda Davet Kodu ile Katıl
                  </span>
                  <input
                    type="text"
                    required
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="Örn: KA122-ZERO-2027"
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white font-mono text-[12.5px]"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm bg-light-secondary text-light-on-secondary font-label text-label-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Katıl</span>
                </button>
              </form>

              <form
                onSubmit={handleCreateGroupSubmit}
                className="p-3.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-2.5"
              >
                <span className="font-label text-label-sm text-light-on-surface">
                  Yeni Proje Grubu Kur (Grup Koordinatörü Olun)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2">
                  <input
                    required
                    type="text"
                    value={newGroupTitle}
                    onChange={(e) => setNewGroupTitle(e.target.value)}
                    placeholder="Grup / Konsorsiyum Adı"
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                  />
                  <select
                    value={newGroupAction}
                    onChange={(e) => setNewGroupAction(e.target.value as ActionCode)}
                    className="px-2 py-2 rounded-sm border border-light-outline-variant bg-white font-mono text-[12px]"
                  >
                    {ACTION_CODES.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  placeholder="Kısa amaç / açıklama (opsiyonel)"
                  className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                />
                <button
                  type="submit"
                  className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Grup Kur</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
