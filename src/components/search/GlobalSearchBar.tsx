"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Compass,
  FileEdit,
  FolderKanban,
  MapPin,
  MessageSquare,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  DirectoryUserProfile,
  DraftVersionSnapshot,
  useErasMoveL,
} from "@/context/ErasMoveLContext";
import {
  dispatchOpenSocialModal,
  useSyncedGroups,
} from "@/components/layout/PersistentSidebars";
import type { CustomProjectGroup } from "@/components/social/FriendsAndGroupsModal";
import type {
  ColleagueConnection,
  PartnerAnnouncement,
} from "@/lib/erasmus/demo-data";

export type SearchCategoryKey =
  | "all"
  | "people"
  | "groups"
  | "projects"
  | "announcements";

/**
 * Türkçe karakter duyarsız arama normalizasyonu:
 * İ/I/ı/i -> i, ş/Ş -> s, ğ/Ğ -> g, ü/Ü -> u, ö/Ö -> o, ç/Ç -> c
 */
export function normTr(v: string | number | undefined | null): string {
  return String(v ?? "")
    .replace(/[İIı]/g, "i")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function matchesTokens(tokens: string[], ...fields: Array<string | number | undefined | null>): boolean {
  if (tokens.length === 0) return true;
  const haystack = normTr(fields.filter(Boolean).join(" "));
  return tokens.every((tok) => haystack.includes(tok));
}

export interface GlobalSearchBarProps {
  id?: string;
  value?: string;
  onSearchChange?: (val: string) => void;
  placeholder?: string;
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
}

export function GlobalSearchBar({
  id = "workspace-search-input",
  value,
  onSearchChange,
  placeholder = "Kişi, arkadaş, grup, kurum, proje veya eylem kodu ara...",
  variant = "desktop",
  onNavigate,
}: GlobalSearchBarProps) {
  const router = useRouter();
  const {
    authUser,
    profile,
    colleagues,
    directoryUsers,
    inviteDirectoryUser,
    acceptColleagueInvite,
    declineOrRemoveColleague,
    startOrOpenDirectThread,
    startOrOpenGroupThread,
    draft,
    versions,
    restoreVersionSnapshot,
    announcements,
  } = useErasMoveL();
  const { groups } = useSyncedGroups();

  const [internalQuery, setInternalQuery] = useState(value ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<SearchCategoryKey>("all");
  const [inviteStates, setInviteStates] = useState<
    Record<string, "sending" | "sent" | "error">
  >({});
  const [inviteErrors, setInviteErrors] = useState<Record<string, string>>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const queryText = value !== undefined ? value : internalQuery;
  const normalizedQuery = useMemo(() => normTr(queryText), [queryText]);
  const queryTokens = useMemo(
    () => (normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : []),
    [normalizedQuery]
  );

  // Dış tıklama ve Escape ile temiz kapatma
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Kapandığında geçici davet rozetlerini bir sonraki açılış için sıfırla
  useEffect(() => {
    if (!isOpen) {
      setInviteStates({});
      setInviteErrors({});
    }
  }, [isOpen]);

  const handleInputChange = (nextVal: string) => {
    setInternalQuery(nextVal);
    onSearchChange?.(nextVal);
    if (!isOpen) setIsOpen(true);
  };

  const handleClear = () => {
    setInternalQuery("");
    onSearchChange?.("");
    setIsOpen(true);
    inputRef.current?.focus();
  };

  const closeAndFinish = () => {
    setIsOpen(false);
    onNavigate?.();
  };

  // a) Onaylanmış Arkadaşlarım & Bekleyen İstekler (colleagues)
  const matchedColleagues = useMemo(() => {
    return colleagues.filter((c) => {
      // Bu oturumda az önce Sistemdeki Kullanıcılar listesinden davet edildiyse yerinde kalsın
      if (c.peerUid && inviteStates[c.peerUid] === "sent") return false;
      return matchesTokens(
        queryTokens,
        c.name,
        c.institution,
        c.city,
        c.countryIso2,
        c.roleTitle
      );
    });
  }, [colleagues, queryTokens, inviteStates]);

  const matchedConfirmedFriends = useMemo(
    () => matchedColleagues.filter((c) => c.relationStatus === "connected"),
    [matchedColleagues]
  );

  const matchedPendingColleagues = useMemo(
    () => matchedColleagues.filter((c) => c.relationStatus !== "connected"),
    [matchedColleagues]
  );

  // b) Sistemdeki Kullanıcılar (directoryUsers) — mevcut kullanıcı ve ekli arkadaşlar hariç
  const matchedDirectoryUsers = useMemo(() => {
    const selfUid = authUser?.uid || "";
    const selfEmailNorm = normTr(authUser?.email || profile.coordinatorEmail);

    return directoryUsers.filter((u) => {
      if (selfUid && u.uid === selfUid) return false;
      if (!selfUid && selfEmailNorm && normTr(u.email) === selfEmailNorm) {
        return false;
      }

      const keepForInlineFeedback = Boolean(inviteStates[u.uid]);
      if (!keepForInlineFeedback) {
        const alreadyColleague = colleagues.some(
          (c) =>
            (c.peerUid && c.peerUid === u.uid) ||
            (normTr(c.name) === normTr(u.displayName) &&
              normTr(c.institution) === normTr(u.institutionName))
        );
        if (alreadyColleague) return false;
      }

      return matchesTokens(
        queryTokens,
        u.displayName,
        u.institutionName,
        u.city,
        u.district,
        u.email,
        u.countryIso2
      );
    });
  }, [
    directoryUsers,
    authUser,
    profile.coordinatorEmail,
    colleagues,
    queryTokens,
    inviteStates,
  ]);

  // c) Proje Gruplarım (useSyncedGroups)
  const matchedGroups = useMemo(() => {
    return groups.filter((g) => {
      const extraDesc = (g as CustomProjectGroup & { description?: string })
        .description;
      const membersBlob = (g.members || [])
        .map((m) => `${m.name} ${m.institution} ${m.countryIso2} ${m.erasmusRole}`)
        .join(" ");
      return matchesTokens(
        queryTokens,
        g.title,
        g.code,
        g.actionCode,
        extraDesc,
        g.summaryLine,
        g.detailLine,
        g.coordinatorName,
        membersBlob
      );
    });
  }, [groups, queryTokens]);

  // d) Projelerim & Taslaklar (draft + versions)
  const matchedProjects = useMemo(() => {
    const items: Array<
      | {
          kind: "draft";
          id: string;
          title: string;
          acronym: string;
          actionCode: string;
          subtitle: string;
        }
      | {
          kind: "version";
          id: string;
          versionId: string;
          title: string;
          acronym: string;
          actionCode: string;
          subtitle: string;
          version: DraftVersionSnapshot;
        }
    > = [];

    const draftTitle = draft.title?.trim() || "Adsız Aktif Proje Taslağı";
    if (
      matchesTokens(
        queryTokens,
        draftTitle,
        draft.titleEn,
        draft.acronym,
        draft.actionCode,
        draft.priorityTheme,
        draft.summary
      )
    ) {
      items.push({
        kind: "draft",
        id: "active-draft",
        title: draftTitle,
        acronym: draft.acronym || "",
        actionCode: draft.actionCode,
        subtitle: `Aktif Taslak · ${draft.callYear} Çağrısı${
          draft.acronym ? ` · ${draft.acronym}` : ""
        }`,
      });
    }

    for (const ver of versions) {
      const snapTitle =
        ver.title?.trim() ||
        ver.snapshotDraft?.title?.trim() ||
        ver.versionLabel;
      const snapAcronym = ver.snapshotDraft?.acronym || "";
      if (
        matchesTokens(
          queryTokens,
          snapTitle,
          ver.versionLabel,
          snapAcronym,
          ver.actionCode,
          ver.note,
          ver.author
        )
      ) {
        items.push({
          kind: "version",
          id: `ver-${ver.id}`,
          versionId: ver.id,
          title: snapTitle,
          acronym: snapAcronym,
          actionCode: ver.actionCode,
          subtitle: `${ver.versionLabel} · ${ver.note || ver.createdAt}`,
          version: ver,
        });
      }
    }

    return items;
  }, [draft, versions, queryTokens]);

  // e) Harita Duyuruları (announcements)
  const matchedAnnouncements = useMemo(() => {
    return announcements.filter((a) =>
      matchesTokens(
        queryTokens,
        a.institutionName,
        a.title,
        a.city,
        a.district,
        a.countryIso2,
        a.actionCode,
        a.topicTag,
        a.contactPerson
      )
    );
  }, [announcements, queryTokens]);

  const peopleCount = matchedColleagues.length + matchedDirectoryUsers.length;
  const groupsCount = matchedGroups.length;
  const projectsCount = matchedProjects.length;
  const announcementsCount = matchedAnnouncements.length;
  const totalCount =
    peopleCount + groupsCount + projectsCount + announcementsCount;

  const isDiscovery = queryTokens.length === 0;

  // Gösterilecek dilimler (boş sorguda kompakt keşif, aramada daha geniş limit)
  const visibleConfirmedFriends = useMemo(
    () =>
      matchedConfirmedFriends.slice(
        0,
        activeCategory === "people" ? 20 : isDiscovery ? 3 : 6
      ),
    [matchedConfirmedFriends, activeCategory, isDiscovery]
  );

  const visiblePendingColleagues = useMemo(
    () =>
      matchedPendingColleagues.slice(
        0,
        activeCategory === "people" ? 12 : isDiscovery ? 3 : 5
      ),
    [matchedPendingColleagues, activeCategory, isDiscovery]
  );

  const visibleDirectoryUsers = useMemo(
    () =>
      matchedDirectoryUsers.slice(
        0,
        activeCategory === "people" ? 20 : isDiscovery ? 3 : 6
      ),
    [matchedDirectoryUsers, activeCategory, isDiscovery]
  );

  const visibleGroups = useMemo(
    () =>
      matchedGroups.slice(
        0,
        activeCategory === "groups" ? 20 : isDiscovery ? 3 : 5
      ),
    [matchedGroups, activeCategory, isDiscovery]
  );

  const visibleProjects = useMemo(
    () =>
      matchedProjects.slice(
        0,
        activeCategory === "projects" ? 16 : isDiscovery ? 2 : 4
      ),
    [matchedProjects, activeCategory, isDiscovery]
  );

  const visibleAnnouncements = useMemo(
    () =>
      matchedAnnouncements.slice(
        0,
        activeCategory === "announcements" ? 16 : isDiscovery ? 3 : 5
      ),
    [matchedAnnouncements, activeCategory, isDiscovery]
  );

  const handleMessageColleague = (c: ColleagueConnection) => {
    void startOrOpenDirectThread(c);
    closeAndFinish();
    router.push(
      `/mesajlar?friend=${encodeURIComponent(c.id)}&uid=${encodeURIComponent(
        c.peerUid || ""
      )}&name=${encodeURIComponent(c.name)}`
    );
  };

  const handleInviteUser = async (
    e: React.MouseEvent,
    u: DirectoryUserProfile
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (inviteStates[u.uid] === "sending" || inviteStates[u.uid] === "sent") {
      return;
    }
    setInviteStates((prev) => ({ ...prev, [u.uid]: "sending" }));
    setInviteErrors((prev) => {
      const copy = { ...prev };
      delete copy[u.uid];
      return copy;
    });
    try {
      const res = await inviteDirectoryUser(u);
      if (res.ok) {
        setInviteStates((prev) => ({ ...prev, [u.uid]: "sent" }));
      } else {
        // Zaten bağlantı varsa da olumlu geri bildirim göster
        if (res.reason && normTr(res.reason).includes("zaten")) {
          setInviteStates((prev) => ({ ...prev, [u.uid]: "sent" }));
        } else {
          setInviteStates((prev) => ({ ...prev, [u.uid]: "error" }));
          setInviteErrors((prev) => ({
            ...prev,
            [u.uid]: res.reason || "İstek gönderilemedi.",
          }));
        }
      }
    } catch {
      setInviteStates((prev) => ({ ...prev, [u.uid]: "error" }));
      setInviteErrors((prev) => ({
        ...prev,
        [u.uid]: "İstek gönderilirken bir hata oluştu.",
      }));
    }
  };

  const handleOpenGroup = (g: CustomProjectGroup) => {
    closeAndFinish();
    router.push(`/gruplar/${encodeURIComponent(g.id)}`);
  };

  const handleOpenGroupChat = (
    e: React.MouseEvent,
    g: CustomProjectGroup
  ) => {
    e.preventDefault();
    e.stopPropagation();
    void startOrOpenGroupThread({
      id: g.id,
      title: g.title,
      actionCode: g.actionCode,
      memberCount: g.memberCount,
    });
    closeAndFinish();
    router.push(`/mesajlar?tab=group&group=${encodeURIComponent(g.id)}`);
  };

  const handleOpenProject = (
    item: (typeof matchedProjects)[number]
  ) => {
    if (item.kind === "version") {
      restoreVersionSnapshot(item.versionId);
    }
    closeAndFinish();
    router.push("/gelistirme?mode=manual");
  };

  const handleOpenAnnouncement = (a: PartnerAnnouncement) => {
    closeAndFinish();
    router.push(`/duyurular/${encodeURIComponent(a.id)}`);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSearchChange && queryText.trim()) {
      closeAndFinish();
      router.push(`/studyo?q=${encodeURIComponent(queryText.trim())}`);
    }
  };

  const categoryPills: Array<{
    key: SearchCategoryKey;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "Tümü", count: totalCount },
    { key: "people", label: "Kişiler & Arkadaşlar", count: peopleCount },
    { key: "groups", label: "Gruplarım", count: groupsCount },
    { key: "projects", label: "Projeler", count: projectsCount },
    { key: "announcements", label: "Duyurular", count: announcementsCount },
  ];

  const showPeople = activeCategory === "all" || activeCategory === "people";
  const showGroups = activeCategory === "all" || activeCategory === "groups";
  const showProjects = activeCategory === "all" || activeCategory === "projects";
  const showAnnouncements =
    activeCategory === "all" || activeCategory === "announcements";

  const activeCategoryHasMatches =
    (showPeople &&
      (visibleConfirmedFriends.length > 0 ||
        visiblePendingColleagues.length > 0 ||
        visibleDirectoryUsers.length > 0)) ||
    (showGroups && visibleGroups.length > 0) ||
    (showProjects && visibleProjects.length > 0) ||
    (showAnnouncements && visibleAnnouncements.length > 0);

  const relationBadge = (status: ColleagueConnection["relationStatus"]) => {
    if (status === "connected") {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-label shrink-0">
          <UserCheck className="w-2.5 h-2.5" aria-hidden="true" />
          Arkadaş
        </span>
      );
    }
    if (status === "pending_outgoing") {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-label shrink-0">
          <Clock className="w-2.5 h-2.5" aria-hidden="true" />
          Onay Bekliyor
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-label shrink-0">
        Gelen İstek
      </span>
    );
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${
        variant === "desktop" ? "max-w-[390px]" : ""
      }`}
    >
      <form
        onSubmit={handleFormSubmit}
        role="search"
        className="relative flex items-center w-full"
      >
        <label htmlFor={id} className="sr-only">
          {placeholder}
        </label>
        <Search
          className="w-[17px] h-[17px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen && queryText.trim().length > 0}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          autoComplete="off"
          value={queryText}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={placeholder}
          className={
            variant === "desktop"
              ? "w-full pl-10 pr-8 py-2 rounded-full border border-light-outline-variant/85 bg-white/90 hover:bg-white focus:bg-white shadow-sm text-body-sm sm:text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none transition-all duration-state-change"
              : "w-full pl-10 pr-8 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
          }
        />
        {queryText.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Aramayı temizle"
            className="absolute right-2.5 inline-flex items-center justify-center w-5 h-5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {/* Canlı Global Arama Açılır Paneli (yalnızca yazılmaya başlandığında açılır) */}
      {isOpen && queryText.trim().length > 0 && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label="Global arama sonuçları"
          className={`absolute left-0 mt-1.5 z-50 rounded-md border border-light-primary-container/90 bg-white/90 backdrop-blur-xl shadow-[0_18px_48px_-12px_rgba(38,35,53,0.32)] flex flex-col overflow-hidden ${
            variant === "desktop"
              ? "w-[min(490px,calc(100vw-24px))]"
              : "w-full"
          }`}
        >
          {/* Üst Kategori Filtre Hapları */}
          <div className="px-2.5 py-2 bg-light-surface-container-low/75 border-b border-light-outline-variant/70 flex flex-wrap items-center gap-1">
            {categoryPills.map((pill) => {
              const active = activeCategory === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setActiveCategory(pill.key)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-label transition-all ${
                    active
                      ? "bg-light-primary text-light-on-primary shadow-sm"
                      : "bg-white text-light-on-surface-variant border border-light-outline-variant/75 hover:border-light-primary hover:text-light-primary"
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`font-mono text-[10px] px-1 rounded-full tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-light-surface-container text-light-on-surface-variant"
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Boş Sorgu Keşif Başlığı */}
          {isDiscovery && (
            <div className="px-3 py-1.5 bg-gradient-to-r from-[#F5F0FF] via-[#FFF5F9] to-[#EFFCFE] border-b border-light-outline-variant/50 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-light-on-surface-variant">
                <Sparkles className="w-3.5 h-3.5 text-light-primary shrink-0" />
                <span>
                  Hızlı Keşif — kişi adı, kurum, grup, proje veya eylem kodu yazın
                </span>
              </span>
            </div>
          )}

          {/* Kaydırılabilir Sonuç Listesi */}
          <div className="max-h-[min(72vh,470px)] overflow-y-auto divide-y divide-light-outline-variant/60">
            {/* Sonuç Bulunamadı Durumu */}
            {!isDiscovery && !activeCategoryHasMatches && (
              <div className="px-4 py-6 text-center flex flex-col items-center gap-2">
                <p className="text-body-sm font-medium text-light-on-surface">
                  &ldquo;{queryText}&rdquo; için eşleşen kayıt bulunamadı.
                </p>
                <p className="text-[11.5px] text-light-on-surface-variant max-w-xs">
                  Farklı bir isim, kurum, şehir veya Erasmus+ eylem kodu (KA122, KA210, KA220) deneyebilir ya da manuel davet gönderebilirsiniz.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      closeAndFinish();
                      dispatchOpenSocialModal("add_friend");
                    }}
                    className="em-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-[11px]"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Yeni Arkadaş Davet Et</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeAndFinish();
                      dispatchOpenSocialModal("join_group");
                    }}
                    className="em-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-[11px]"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Gruba Katıl</span>
                  </button>
                </div>
              </div>
            )}

            {/* a1) Bekleyen Arkadaşlık İstekleri (Gelen / Gönderilen — henüz Arkadaş değil!) */}
            {showPeople && visiblePendingColleagues.length > 0 && (
              <section className="p-2.5 flex flex-col gap-1.5 bg-amber-50/35">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 font-label text-[11px] uppercase tracking-wider text-amber-900">
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                    <span>
                      Arkadaşlık İstekleri ({matchedPendingColleagues.length})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      closeAndFinish();
                      dispatchOpenSocialModal("friends");
                    }}
                    className="text-[11px] font-label text-light-primary hover:underline"
                  >
                    Yönet
                  </button>
                </div>

                <ul className="flex flex-col gap-1">
                  {visiblePendingColleagues.map((c) => {
                    const initials = c.name
                      .split(/\s+/)
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();
                    return (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-2 p-1.5 rounded-sm bg-white hover:bg-light-surface-container-low border border-amber-200/90 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-900 flex items-center justify-center font-label text-[11px] shrink-0">
                            {initials || "K"}
                          </span>
                          <span className="flex flex-col min-w-0">
                            <span className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-label text-label-sm text-light-on-surface truncate">
                                {c.name}
                              </span>
                              <span className="font-mono text-[10px] text-light-primary">
                                {c.countryIso2}
                              </span>
                              {relationBadge(c.relationStatus)}
                            </span>
                            <span className="text-[11px] text-light-on-surface-variant truncate">
                              {c.institution}
                              {c.city ? ` · ${c.city}` : ""}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {c.relationStatus === "pending_incoming" ? (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  acceptColleagueInvite(c.id);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-emerald-600 text-white font-label text-[10.5px] hover:bg-emerald-700 transition-colors"
                              >
                                <Check className="w-3 h-3" />
                                <span>Onayla</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  declineOrRemoveColleague(c.id);
                                }}
                                className="inline-flex items-center px-2 py-1 rounded-sm border border-light-outline-variant bg-white text-light-error font-label text-[10.5px] hover:border-light-error transition-colors"
                              >
                                Reddet
                              </button>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-amber-50 text-amber-800 border border-amber-200 font-label text-[10.5px]">
                              Onay Bekliyor
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* a2) Onaylanmış Arkadaşlarım (YALNIZCA relationStatus === "connected") */}
            {showPeople &&
              (visibleConfirmedFriends.length > 0 || isDiscovery) && (
                <section className="p-2.5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="inline-flex items-center gap-1.5 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                      <Users className="w-3.5 h-3.5 text-light-primary" />
                      <span>
                        Arkadaşlarım ({matchedConfirmedFriends.length})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        closeAndFinish();
                        dispatchOpenSocialModal("friends");
                      }}
                      className="text-[11px] font-label text-light-primary hover:underline"
                    >
                      Tümü
                    </button>
                  </div>

                  {visibleConfirmedFriends.length === 0 ? (
                    <div className="px-2 py-2 rounded-sm bg-light-surface-container-low/60 border border-dashed border-light-outline-variant flex items-center justify-between gap-2">
                      <span className="text-[11.5px] text-light-on-surface-variant">
                        Henüz onaylanmış arkadaşınız yok.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          closeAndFinish();
                          dispatchOpenSocialModal("add_friend");
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-light-primary text-white font-label text-[11px] shrink-0 hover:opacity-95"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>Arkadaş Ekle</span>
                      </button>
                    </div>
                  ) : (
                    <ul className="flex flex-col gap-1">
                      {visibleConfirmedFriends.map((c) => {
                        const initials = c.name
                          .split(/\s+/)
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase();
                        return (
                          <li
                            key={c.id}
                            className="flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/55 hover:bg-light-surface-container border border-light-outline-variant/65 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => handleMessageColleague(c)}
                              className="flex items-center gap-2 min-w-0 flex-1 text-left"
                            >
                              <span className="w-7 h-7 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center font-label text-[11px] shrink-0">
                                {initials || "K"}
                              </span>
                              <span className="flex flex-col min-w-0">
                                <span className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-label text-label-sm text-light-on-surface truncate">
                                    {c.name}
                                  </span>
                                  <span className="font-mono text-[10px] text-light-primary">
                                    {c.countryIso2}
                                  </span>
                                  {relationBadge("connected")}
                                </span>
                                <span className="text-[11px] text-light-on-surface-variant truncate">
                                  {c.institution}
                                  {c.city ? ` · ${c.city}` : ""}
                                </span>
                              </span>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMessageColleague(c)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-light-primary/10 text-light-primary hover:bg-light-primary hover:text-white font-label text-[11px] transition-colors"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>Mesaj</span>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              )}

            {/* b) Sistemdeki Kullanıcılar (directoryUsers) */}
            {showPeople && visibleDirectoryUsers.length > 0 && (
              <section className="p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                    <UserPlus className="w-3.5 h-3.5 text-light-secondary" />
                    <span>
                      Sistemdeki Kullanıcılar ({matchedDirectoryUsers.length})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      closeAndFinish();
                      dispatchOpenSocialModal("add_friend");
                    }}
                    className="text-[11px] font-label text-light-primary hover:underline"
                  >
                    Rehberi Aç
                  </button>
                </div>

                <ul className="flex flex-col gap-1">
                  {visibleDirectoryUsers.map((u) => {
                    const status = inviteStates[u.uid];
                    const errText = inviteErrors[u.uid];
                    const initials = u.displayName
                      .split(/\s+/)
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();
                    return (
                      <li
                        key={u.uid}
                        className="flex flex-col gap-1 p-1.5 rounded-sm bg-white hover:bg-light-surface-container-low border border-light-outline-variant/70 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center font-label text-[11px] shrink-0">
                              {initials || "U"}
                            </span>
                            <div className="flex flex-col min-w-0">
                              <span className="font-label text-label-sm text-light-on-surface truncate">
                                {u.displayName}{" "}
                                <span className="font-mono text-[10px] text-light-primary">
                                  ({u.countryIso2})
                                </span>
                              </span>
                              <span className="text-[11px] text-light-on-surface-variant truncate">
                                {u.institutionName}
                                {u.city ? ` · ${u.city}` : ""}
                              </span>
                            </div>
                          </div>

                          {status === "sent" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-amber-50 text-amber-800 border border-amber-200 font-label text-[11px] shrink-0">
                              <Clock className="w-3 h-3" />
                              <span>Onay Bekliyor</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={status === "sending"}
                              onClick={(e) => void handleInviteUser(e, u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary text-white hover:opacity-95 disabled:opacity-60 font-label text-[11px] shrink-0 transition-opacity"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>
                                {status === "sending"
                                  ? "Gönderiliyor..."
                                  : "Arkadaş Ekle"}
                              </span>
                            </button>
                          )}
                        </div>
                        {errText && (
                          <span className="text-[10.5px] text-light-error pl-9">
                            {errText}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* c) Proje Gruplarım */}
            {showGroups && (visibleGroups.length > 0 || isDiscovery) && (
              <section className="p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                    <FolderKanban className="w-3.5 h-3.5 text-light-secondary" />
                    <span>Proje Gruplarım ({matchedGroups.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      closeAndFinish();
                      dispatchOpenSocialModal("groups");
                    }}
                    className="text-[11px] font-label text-light-primary hover:underline"
                  >
                    Tümü
                  </button>
                </div>

                {visibleGroups.length === 0 ? (
                  <div className="px-2 py-2 rounded-sm bg-light-surface-container-low/60 border border-dashed border-light-outline-variant flex items-center justify-between gap-2">
                    <span className="text-[11.5px] text-light-on-surface-variant">
                      Henüz katıldığınız bir proje grubu yok.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        closeAndFinish();
                        dispatchOpenSocialModal("join_group");
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-light-secondary text-white font-label text-[11px] shrink-0 hover:opacity-95"
                    >
                      <Users className="w-3 h-3" />
                      <span>Gruba Katıl</span>
                    </button>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {visibleGroups.map((g) => (
                      <li
                        key={g.id}
                        className="flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/55 hover:bg-light-surface-container border border-light-outline-variant/65 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenGroup(g)}
                          className="flex flex-col min-w-0 flex-1 text-left"
                        >
                          <span className="flex items-center gap-1.5">
                            <span className="font-label text-label-sm text-light-on-surface truncate">
                              {g.title}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-light-secondary/10 text-light-secondary font-mono text-[10px] shrink-0">
                              {g.actionCode}
                            </span>
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant truncate">
                            {g.summaryLine || g.detailLine}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleOpenGroupChat(e, g)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-light-secondary/10 text-light-secondary hover:bg-light-secondary hover:text-white font-label text-[11px] shrink-0 transition-colors"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Sohbet</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* d) Projelerim & Taslaklar */}
            {showProjects && visibleProjects.length > 0 && (
              <section className="p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                    <FileEdit className="w-3.5 h-3.5 text-light-primary" />
                    <span>Projelerim &amp; Taslaklar ({matchedProjects.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      closeAndFinish();
                      router.push("/studyo?view=projects");
                    }}
                    className="text-[11px] font-label text-light-primary hover:underline"
                  >
                    Tüm Projeler
                  </button>
                </div>

                <ul className="flex flex-col gap-1">
                  {visibleProjects.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleOpenProject(item)}
                        className="w-full text-left flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/55 hover:bg-light-surface-container border border-light-outline-variant/65 transition-colors"
                      >
                        <span className="flex flex-col min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="font-label text-label-sm text-light-on-surface truncate">
                              {item.title}
                            </span>
                            {item.kind === "draft" && (
                              <span className="px-1.5 py-0.2 rounded-full bg-light-primary/10 text-light-primary text-[10px] font-label shrink-0">
                                Aktif
                              </span>
                            )}
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant truncate">
                            {item.subtitle}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-light-outline-variant/75 text-light-primary shrink-0">
                          {item.actionCode}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* e) Harita Duyuruları */}
            {showAnnouncements && visibleAnnouncements.length > 0 && (
              <section className="p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                    <MapPin className="w-3.5 h-3.5 text-light-tertiary" />
                    <span>
                      Harita Duyuruları ({matchedAnnouncements.length})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      closeAndFinish();
                      router.push("/harita");
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-label text-light-primary hover:underline"
                  >
                    <Compass className="w-3 h-3" />
                    <span>Harita</span>
                  </button>
                </div>

                <ul className="flex flex-col gap-1">
                  {visibleAnnouncements.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => handleOpenAnnouncement(a)}
                        className="w-full text-left flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/55 hover:bg-light-surface-container border border-light-outline-variant/65 transition-colors"
                      >
                        <span className="flex flex-col min-w-0">
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {a.institutionName}{" "}
                            <span className="font-normal text-light-on-surface-variant">
                              ({a.city}, {a.countryIso2})
                            </span>
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant truncate">
                            {a.title} · {a.topicTag}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-light-outline-variant/75 text-light-secondary shrink-0">
                          {a.actionCode}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Alt Hızlı Eylem Çubuğu */}
          <div className="px-3 py-1.5 bg-light-surface-container-low/85 border-t border-light-outline-variant/70 flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  closeAndFinish();
                  dispatchOpenSocialModal("add_friend");
                }}
                className="inline-flex items-center gap-1 font-label text-light-primary hover:underline"
              >
                <UserPlus className="w-3 h-3" />
                <span>Kişi Ara / Ekle</span>
              </button>
              <span className="text-light-outline-variant">·</span>
              <button
                type="button"
                onClick={() => {
                  closeAndFinish();
                  dispatchOpenSocialModal("join_group");
                }}
                className="inline-flex items-center gap-1 font-label text-light-secondary hover:underline"
              >
                <Users className="w-3 h-3" />
                <span>Oda / Grup Kodu</span>
              </button>
            </div>
            <span className="text-[10.5px] text-light-on-surface-variant hidden sm:inline">
              ESC ile kapat
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
