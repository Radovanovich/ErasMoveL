"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  LogIn,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ActionCode, ERASMUS_COUNTRIES } from "@/lib/erasmus/rules";
import { ColleagueConnection } from "@/lib/erasmus/demo-data";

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
}

export type SocialModalMode =
  | "friends"
  | "add_friend"
  | "groups"
  | "join_group";

const DISCOVER_EDUCATORS = [
  {
    name: "Elena Papadopoulou",
    institution: "2nd Lyceum of Thessaloniki",
    countryIso2: "GR",
    city: "Selanik",
  },
  {
    name: "Anders Lindholm",
    institution: "Uppsala Gymnasium",
    countryIso2: "SE",
    city: "Uppsala",
  },
  {
    name: "Katarína Nováková",
    institution: "Gymnázium Bratislava",
    countryIso2: "SK",
    city: "Bratislava",
  },
  {
    name: "João Ferreira",
    institution: "Agrupamento de Escolas do Porto",
    countryIso2: "PT",
    city: "Porto",
  },
  {
    name: "Hannah Vermeer",
    institution: "Utrecht College",
    countryIso2: "NL",
    city: "Utrecht",
  },
  {
    name: "Mateusz Nowak",
    institution: "Zespół Szkół Gdańsk",
    countryIso2: "PL",
    city: "Gdańsk",
  },
];

const DISCOVER_GROUPS: CustomProjectGroup[] = [
  {
    id: "disc-ka122-adu-zero",
    code: "KA122-ZERO-2027",
    title: "ZeroWaste Adults EU",
    actionCode: "KA122-ADU",
    summaryLine: "5 Ortak · Katılıma Açık",
    detailLine: "Yetişkin eğitiminde sıfır atık, geri dönüşüm ve yeşil beceri konsorsiyumu.",
    memberCount: 5,
    statusLabel: "Açık Grup",
    isJoined: false,
  },
  {
    id: "disc-ka210-sch-ai",
    code: "KA210-AI-2027",
    title: "AI Literacy Schools",
    actionCode: "KA210-SCH",
    summaryLine: "4 Ortak · Katılıma Açık",
    detailLine: "Okullarda güvenli yapay zeka okuryazarlığı ve dijital etik ortaklığı.",
    memberCount: 4,
    statusLabel: "Açık Grup",
    isJoined: false,
  },
  {
    id: "disc-ka220-sch-stem",
    code: "KA220-STEM-2027",
    title: "EuroSTEM Makerspace",
    actionCode: "KA220-SCH",
    summaryLine: "6 Ortak · Katılıma Açık",
    detailLine: "Uluslararası robotik, yenilenebilir enerji ve açık eğitim kaynakları ağı.",
    memberCount: 6,
    statusLabel: "Açık Grup",
    isJoined: false,
  },
  {
    id: "disc-ka210-adu-dig",
    code: "KA210-DIGI-2027",
    title: "DigiFinance Adults",
    actionCode: "KA210-ADU",
    summaryLine: "3 Ortak · Katılıma Açık",
    detailLine: "Yetişkinler için finansal ve siber güvenlik becerileri küçük ölçekli ortaklığı.",
    memberCount: 3,
    statusLabel: "Açık Grup",
    isJoined: false,
  },
];

interface FriendsAndGroupsModalProps {
  open: boolean;
  initialMode: SocialModalMode;
  onClose: () => void;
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
  onLeaveGroup: (groupId: string) => void;
  onCreateGroup: (group: CustomProjectGroup) => void;
  onJoinRoomCode: (code: string) => void;
  onOpenGroupInEditor: (group: CustomProjectGroup) => void;
  onOpenShareForProject: () => void;
}

const ACTION_CODES: ActionCode[] = [
  "KA122-SCH",
  "KA122-ADU",
  "KA121-VET",
  "KA210-SCH",
  "KA210-ADU",
  "KA210-YOU",
  "KA220-SCH",
];

export function FriendsAndGroupsModal({
  open,
  initialMode,
  onClose,
  colleagues,
  onInviteColleague,
  onAcceptColleague,
  onRemoveColleague,
  onAddParticipant,
  myGroups,
  onJoinGroup,
  onLeaveGroup,
  onCreateGroup,
  onJoinRoomCode,
  onOpenGroupInEditor,
  onOpenShareForProject,
}: FriendsAndGroupsModalProps) {
  const [mode, setMode] = useState<SocialModalMode>(initialMode);
  const [searchTerm, setSearchTerm] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Add friend form
  const [friendName, setFriendName] = useState("");
  const [friendInstitution, setFriendInstitution] = useState("");
  const [friendCountry, setFriendCountry] = useState("IT");
  const [friendCity, setFriendCity] = useState("");

  // Join/create group form
  const [joinCode, setJoinCode] = useState("");
  const [newGroupTitle, setNewGroupTitle] = useState("");
  const [newGroupAction, setNewGroupAction] = useState<ActionCode>("KA122-ADU");
  const [newGroupDesc, setNewGroupDesc] = useState("");

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setSearchTerm("");
    setFeedback(null);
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

  const filteredColleagues = useMemo(
    () =>
      colleagues.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.institution.toLowerCase().includes(q) ||
          c.countryIso2.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
      ),
    [colleagues, q]
  );

  const filteredDiscoverEducators = useMemo(
    () =>
      DISCOVER_EDUCATORS.filter(
        (e) =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.institution.toLowerCase().includes(q) ||
          e.countryIso2.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q)
      ),
    [q]
  );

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

  const filteredDiscoverGroups = useMemo(
    () =>
      DISCOVER_GROUPS.filter(
        (g) =>
          !q ||
          g.title.toLowerCase().includes(q) ||
          g.code.toLowerCase().includes(q) ||
          g.actionCode.toLowerCase().includes(q) ||
          g.detailLine.toLowerCase().includes(q)
      ),
    [q]
  );

  if (!open) return null;

  const isFriendsArea = mode === "friends" || mode === "add_friend";

  const handleAddFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onInviteColleague(
      friendName.trim(),
      friendInstitution.trim(),
      friendCountry,
      friendCity.trim() || friendCountry
    );
    if (res.ok) {
      setFeedback({ type: "ok", text: `${friendName.trim()} arkadaş listenize eklendi.` });
      setFriendName("");
      setFriendInstitution("");
      setFriendCity("");
    } else {
      setFeedback({ type: "err", text: res.reason || "Arkadaş eklenemedi." });
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    onJoinRoomCode(clean);
    const exists = myGroups.some((g) => g.code.toUpperCase() === clean);
    if (!exists) {
      const matched = DISCOVER_GROUPS.find((g) => g.code.toUpperCase() === clean);
      onJoinGroup(
        matched || {
          id: `grp-${Date.now()}`,
          code: clean,
          title: `Oda: ${clean}`,
          actionCode: "KA122-ADU",
          summaryLine: "Ortak Oda · Katılındı",
          detailLine: `Davet kodu (${clean}) ile katılınan ortak Erasmus+ proje grubu.`,
          memberCount: 2,
          statusLabel: "Aktif Oda",
          isJoined: true,
          isCustom: true,
        }
      );
    }
    setFeedback({ type: "ok", text: `"${clean}" grubuna / odasına katıldınız.` });
    setJoinCode("");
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
      summaryLine: "1 Ortak · Yeni Grup",
      detailLine: newGroupDesc.trim() || `${newGroupAction} kapsamında oluşturulan ortak proje grubu.`,
      memberCount: 1,
      statusLabel: "Yeni Kuruldu",
      isJoined: true,
      isCustom: true,
    };
    onCreateGroup(created);
    setFeedback({ type: "ok", text: `"${cleanTitle}" proje grubu oluşturuldu.` });
    setNewGroupTitle("");
    setNewGroupDesc("");
    setMode("groups");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isFriendsArea ? "Arkadaşlarım ve Arkadaş Ekle" : "Proje Gruplarım ve Gruba Katıl"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[680px] max-h-[90vh] bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm shadow-xl flex flex-col overflow-hidden">
        <header className="px-5 py-3.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isFriendsArea ? (
              <Users className="w-5 h-5 text-light-primary" aria-hidden="true" />
            ) : (
              <LogIn className="w-5 h-5 text-light-secondary" aria-hidden="true" />
            )}
            <h2 className="font-headline text-title-md text-light-on-surface">
              {isFriendsArea ? "Arkadaşlarım & Bağlantılar" : "Proje Gruplarım & Ortak Odalar"}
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
                <span>Arkadaşlarım ({colleagues.length})</span>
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
                <span>Arkadaş Ekle &amp; Ara</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMode("groups")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border ${
                  mode === "groups"
                    ? "bg-light-secondary text-light-on-secondary border-light-secondary"
                    : "bg-white text-light-on-surface border-light-outline-variant hover:border-light-secondary"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Gruplarım ({myGroups.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("join_group")}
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
        <div className="px-5 pt-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                isFriendsArea
                  ? "İsim, kurum, şehir veya ülke ara..."
                  : "Grup adı, eylem kodu (KA122/KA210/KA220) veya konu ara..."
              }
              aria-label="Arama"
              className="w-full pl-9 pr-3 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px] focus:border-light-primary outline-none"
            />
          </div>
        </div>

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
            <div className="flex flex-col gap-2">
              {filteredColleagues.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant text-center py-6">
                  Eşleşen arkadaş bulunamadı. &ldquo;Arkadaş Ekle &amp; Ara&rdquo; sekmesinden yeni kişi ekleyebilirsiniz.
                </p>
              ) : (
                filteredColleagues.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-sm shrink-0">
                        {c.name
                          .split(" ")
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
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
                            className="px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-light-tertiary font-label text-[11px] hover:border-light-tertiary"
                          >
                            Mesaj
                          </Link>
                          <button
                            type="button"
                            onClick={() => onRemoveColleague(c.id)}
                            title="Arkadaşlıktan çıkar"
                            className="p-1 rounded-sm border border-light-outline-variant bg-white text-light-error hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ARKADAŞ EKLE & ARA */}
          {mode === "add_friend" && (
            <div className="flex flex-col gap-4">
              <form
                onSubmit={handleAddFriendSubmit}
                className="p-3.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-2.5"
              >
                <span className="font-label text-label-sm text-light-on-surface">
                  Manuel Arkadaş / Koordinatör Ekle
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    required
                    type="text"
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="Ad Soyad"
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                  />
                  <input
                    required
                    type="text"
                    value={friendInstitution}
                    onChange={(e) => setFriendInstitution(e.target.value)}
                    placeholder="Kurum / Okul Adı"
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                  />
                  <select
                    value={friendCountry}
                    onChange={(e) => setFriendCountry(e.target.value)}
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                  >
                    {ERASMUS_COUNTRIES.slice(0, 33).map((c) => (
                      <option key={c.iso2} value={c.iso2}>
                        {c.nameTr} ({c.iso2})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={friendCity}
                    onChange={(e) => setFriendCity(e.target.value)}
                    placeholder="Şehir"
                    className="px-2.5 py-2 rounded-sm border border-light-outline-variant bg-white text-[12.5px]"
                  />
                </div>
                <button
                  type="submit"
                  className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Arkadaş Ekle</span>
                </button>
              </form>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Avrupa Ağında Önerilen Koordinatörler
                </span>
                {filteredDiscoverEducators.length === 0 ? (
                  <p className="text-[12px] text-light-on-surface-variant">
                    Aramayla eşleşen öneri bulunamadı.
                  </p>
                ) : (
                  filteredDiscoverEducators.map((ed) => {
                    const alreadyAdded = colleagues.some(
                      (c) =>
                        c.name.toLowerCase() === ed.name.toLowerCase() &&
                        c.institution.toLowerCase() === ed.institution.toLowerCase()
                    );
                    return (
                      <div
                        key={ed.name}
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm font-label text-[11px] shrink-0 ${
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
                              <span>Ekle</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* PROJE GRUPLARIM */}
          {mode === "groups" && (
            <div className="flex flex-col gap-2">
              {filteredMyGroups.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant text-center py-6">
                  Eşleşen grup bulunamadı. &ldquo;Gruba Katıl / Grup Kur&rdquo; sekmesinden yeni grup ekleyebilirsiniz.
                </p>
              ) : (
                filteredMyGroups.map((g) => (
                  <div
                    key={g.id}
                    className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface">
                        {g.title}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-secondary/15 text-light-secondary">
                        {g.actionCode} · {g.code}
                      </span>
                    </div>
                    <p className="text-[12px] text-light-on-surface-variant">
                      {g.detailLine}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenGroupInEditor(g)}
                        className="px-2.5 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-[11px]"
                      >
                        Düzenleme Sayfasında Aç →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenShareForProject();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-primary text-light-primary bg-white hover:bg-light-primary/5 font-label text-[11px]"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>Katılımcı Ekle (Düzenleyici/Okuyucu)</span>
                      </button>
                      {g.isCustom && (
                        <button
                          type="button"
                          onClick={() => onLeaveGroup(g.id)}
                          className="ml-auto px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-light-error font-label text-[11px]"
                        >
                          Ayrıl
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* GRUBA KATIL / GRUP KUR */}
          {mode === "join_group" && (
            <div className="flex flex-col gap-4">
              {/* Oda / Davet Kodu ile Katıl */}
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

              {/* Açık Gruplar */}
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Katılıma Açık Erasmus+ Grupları
                </span>
                {filteredDiscoverGroups.length === 0 ? (
                  <p className="text-[12px] text-light-on-surface-variant">
                    Aramayla eşleşen açık grup bulunamadı.
                  </p>
                ) : (
                  filteredDiscoverGroups.map((dg) => {
                    const joined = myGroups.some((m) => m.code === dg.code);
                    return (
                      <div
                        key={dg.id}
                        className="p-2.5 rounded-sm bg-white border border-light-outline-variant flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-label text-label-sm text-light-on-surface">
                            {dg.title}{" "}
                            <span className="font-mono text-[10.5px] text-light-secondary">
                              · {dg.actionCode} ({dg.code})
                            </span>
                          </div>
                          <div className="text-[11px] text-light-on-surface-variant">
                            {dg.detailLine}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={joined}
                          onClick={() => {
                            onJoinGroup({ ...dg, isJoined: true, isCustom: true });
                            setFeedback({
                              type: "ok",
                              text: `"${dg.title}" grubuna katıldınız.`,
                            });
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm font-label text-[11px] shrink-0 ${
                            joined
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-300"
                              : "bg-light-secondary text-light-on-secondary"
                          }`}
                        >
                          {joined ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Katıldın</span>
                            </>
                          ) : (
                            <>
                              <LogIn className="w-3.5 h-3.5" />
                              <span>Gruba Katıl</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Yeni Proje Grubu Kur */}
              <form
                onSubmit={handleCreateGroupSubmit}
                className="p-3.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant flex flex-col gap-2.5"
              >
                <span className="font-label text-label-sm text-light-on-surface">
                  Yeni Proje Grubu Kur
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
