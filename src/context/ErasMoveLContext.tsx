"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  ActionCode,
  CallYear,
  getActionRuleSpec,
  isKa1MobilityAction,
} from "@/lib/erasmus/rules";
import {
  resolveCountryAndLocaleFromCountryIso2,
  resolveCountryAndLocaleFromSignals,
  UiLocale,
} from "@/lib/i18n/translations";
import {
  healLocationCoordinates,
  resolveRealCoordinates,
} from "@/lib/geo/locations";
import { UiDomLocalizer } from "@/components/i18n/UiDomLocalizer";
export type { UiLocale };
import {
  createEmptyDraftDefaults,
  normalizeProjectDraft,
  ProjectPreparationDraft,
} from "@/lib/erasmus/consistency";
import {
  ColleagueConnection,
  ConversationThread,
  DEMO_PARTNER_ANNOUNCEMENTS,
  INITIAL_COLLEAGUES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECT_DRAFT,
  INITIAL_THREADS,
  INITIAL_USER_PROFILE,
  InstitutionProfile,
  NotificationItem,
  PartnerAnnouncement,
} from "@/lib/erasmus/demo-data";
import {
  extractFirebaseAuthErrorCode,
  formatFirebaseAuthError,
  getFirebaseClient,
  isFirebaseConfigured,
  resolveGoogleRedirectResult,
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  signOutFirebase,
} from "@/lib/firebase/client";

// UiLocale exported from @/lib/i18n/translations

export interface PartnershipRequestRecord {
  announcementId: string;
  institutionName: string;
  countryIso2: string;
  actionCode: ActionCode;
  note: string;
  sentAt: string;
  status: "sent" | "accepted";
}

export interface DraftVersionSnapshot {
  id: string;
  versionLabel: string;
  title?: string;
  author: string;
  createdAt: string;
  note: string;
  actionCode: ActionCode;
  callYear: CallYear;
  snapshotDraft?: ProjectPreparationDraft;
}

export interface CollaborativeTask {
  id: string;
  title: string;
  assignee: string;
  countryIso2: string;
  dueLabel: string;
  completed: boolean;
}

export interface CollaborativeComment {
  id: string;
  author: string;
  countryIso2: string;
  sectionLabel: string;
  text: string;
  createdAt: string;
}

export interface DirectoryUserProfile {
  uid: string;
  displayName: string;
  email: string;
  institutionName: string;
  countryIso2: string;
  city: string;
  district?: string;
}

const LEGACY_BOT_COLLEAGUE_IDS = new Set([
  "c-marco",
  "c-elena",
  "c-piotr",
  "c-lukas",
  "c-aino",
  "c-ingrid",
]);
const LEGACY_BOT_THREAD_IDS = new Set(["th-greenlab", "th-lukas"]);
const LEGACY_BOT_NOTIF_IDS = new Set(["n-1", "n-2", "n-3"]);

function normTr(value?: string | null): string {
  return (value || "").trim().toLocaleLowerCase("tr-TR");
}

const BUBBLE_COMMENT_REGEX =
  /^\[BALONCUK\]\[STEP:([^\]]+)\]\[HEDEF:([^\]]+)\]\s*([\s\S]*)$/;

export interface ActiveEditorPresence {
  uid: string;
  name: string;
  countryIso2: string;
  section: string;
  lastActiveIso: string;
}

interface ErasMoveLContextValue {
  hydrated: boolean;
  firebaseEnabled: boolean;
  authUser: {
    uid: string;
    displayName: string;
    email: string;
    photoURL: string | null;
    isFirebaseAuth: boolean;
  } | null;
  authLoading: boolean;
  signInGoogle: (options?: { preferRedirect?: boolean }) => Promise<{
    ok: boolean;
    error?: string;
    code?: string;
    redirecting?: boolean;
    suggestRedirect?: boolean;
  }>;
  signOutUser: () => Promise<void>;
  activeRoomCode: string;
  joinCollaborativeRoom: (roomCode: string) => void;
  activeEditors: ActiveEditorPresence[];
  locale: UiLocale;
  selectedCountryIso2: string;
  setLocale: (loc: UiLocale) => void;
  selectCountryLanguage: (countryIso2: string, nextLocale?: UiLocale) => void;
  profile: InstitutionProfile;
  updateProfile: (patch: Partial<InstitutionProfile>) => void;
  announcements: PartnerAnnouncement[];
  publishAnnouncement: (input: {
    actionCode: ActionCode;
    callYear: CallYear;
    announcementType: PartnerAnnouncement["announcementType"];
    topicTag: PartnerAnnouncement["topicTag"];
    title: string;
    summary: string;
    seekingPartnersCount: number;
    durationMonths: number;
    institutionName?: string;
    countryIso2?: string;
    city?: string;
    district?: string;
    coordinates?: [number, number];
    syncToProfile?: boolean;
  }) => PartnerAnnouncement;
  partnershipRequests: PartnershipRequestRecord[];
  sendPartnershipRequest: (announcement: PartnerAnnouncement, note: string) => void;
  draft: ProjectPreparationDraft;
  lastSavedAt: string | null;
  updateDraft: (patch: Partial<ProjectPreparationDraft>) => void;
  duplicateDraft: () => void;
  archiveAndResetDraft: () => void;
  clearDraftToBlank: (actionCode: ActionCode, callYear: CallYear) => void;
  resetDraftToTemplate: (actionCode: ActionCode, callYear: CallYear) => void;
  versions: DraftVersionSnapshot[];
  saveVersionSnapshot: (
    note: string,
    draftOverride?: ProjectPreparationDraft
  ) => void;
  restoreVersionSnapshot: (versionId: string) => boolean;
  tasks: CollaborativeTask[];
  toggleTask: (taskId: string) => void;
  addTask: (
    title: string,
    assignee: string,
    countryIso2: string,
    dueLabel: string
  ) => void;
  comments: CollaborativeComment[];
  addComment: (sectionLabel: string, text: string) => void;
  colleagues: ColleagueConnection[];
  directoryUsers: DirectoryUserProfile[];
  isFreshUser: boolean;
  resetSocialForNewUser: () => void;
  acceptColleagueInvite: (id: string) => void;
  declineOrRemoveColleague: (id: string) => void;
  inviteColleague: (
    name: string,
    institution: string,
    countryIso2: string,
    city: string
  ) => { ok: boolean; reason?: string };
  inviteDirectoryUser: (
    target: DirectoryUserProfile
  ) => Promise<{ ok: boolean; reason?: string }>;
  threads: ConversationThread[];
  unreadThreadIds: string[];
  startOrOpenDirectThread: (friend: ColleagueConnection) => Promise<string>;
  startOrOpenGroupThread: (group: {
    id: string;
    title: string;
    actionCode?: ActionCode;
    memberCount?: number;
  }) => Promise<string>;
  sendMessageToThread: (threadId: string, text: string) => void;
  markThreadRead: (threadId: string) => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
}

const STORAGE_KEY = "erasmovel_studio_state_v2";
const BROADCAST_CHANNEL_NAME = "erasmovel_realtime_sync_v1";

const INITIAL_TASKS: CollaborativeTask[] = [
  {
    id: "t-1",
    title: "4 ortak okulun OID ve yetki belgesi (Mandate) kontrolü",
    assignee: "Elif Yılmaz",
    countryIso2: "TR",
    dueLabel: "15 Ocak 2027",
    completed: true,
  },
  {
    id: "t-2",
    title: "WP2 sıfır atık laboratuvar kiti teknik göstergelerinin kesinleştirilmesi",
    assignee: "Marco Rossi",
    countryIso2: "IT",
    dueLabel: "22 Ocak 2027",
    completed: true,
  },
  {
    id: "t-3",
    title: "WP3 pilot uygulama rubriği ve açık lisans (CC BY-SA) metni",
    assignee: "Elena Puig",
    countryIso2: "ES",
    dueLabel: "29 Ocak 2027",
    completed: false,
  },
  {
    id: "t-4",
    title: "WP4 yerel çoğaltıcı etkinlik katılımcı hedeflerinin doğrulanması",
    assignee: "Piotr Kowalski",
    countryIso2: "PL",
    dueLabel: "05 Şubat 2027",
    completed: false,
  },
];

const INITIAL_COMMENTS: CollaborativeComment[] = [];

const INITIAL_VERSIONS: DraftVersionSnapshot[] = [
  {
    id: "v-1",
    versionLabel: "v1.0 · Kurucu Çerçeve",
    author: "Elif Yılmaz (TR)",
    createdAt: "10 Aralık 2026 · 14:20",
    note: "İhtiyaç analizi ve 4 ülke konsorsiyum yapısı oluşturuldu.",
    actionCode: "KA220-SCH",
    callYear: 2026,
  },
  {
    id: "v-2",
    versionLabel: "v1.1 · Ortak WP Onayı",
    author: "Marco Rossi (IT) & Elena Puig (ES)",
    createdAt: "11 Aralık 2026 · 18:05",
    note: "WP1–WP4 yüzde dağılımları %100 olacak biçimde eşitlendi.",
    actionCode: "KA220-SCH",
    callYear: 2026,
  },
];

const ErasMoveLContext = createContext<ErasMoveLContextValue | null>(null);

export function ErasMoveLProvider({ children }: { children: React.ReactNode }) {
  const firebaseEnabled = isFirebaseConfigured();
  const [hydrated, setHydrated] = useState(false);
  const [authLoading, setAuthLoading] = useState(firebaseEnabled);
  const [authUser, setAuthUser] =
    useState<ErasMoveLContextValue["authUser"]>(null);
  const [activeRoomCode, setActiveRoomCode] = useState("greenlab-2026");
  const [activeEditors, setActiveEditors] = useState<ActiveEditorPresence[]>([]);

  const [locale, setLocaleState] = useState<UiLocale>("TR");
  const [selectedCountryIso2, setSelectedCountryIso2] = useState<string>("TR");
  const [userSelectedLocale, setUserSelectedLocale] = useState(false);
  const userSelectedLocaleRef = useRef(false);
  const [profile, setProfile] =
    useState<InstitutionProfile>(INITIAL_USER_PROFILE);
  const [announcements, setAnnouncements] = useState<PartnerAnnouncement[]>(
    DEMO_PARTNER_ANNOUNCEMENTS
  );
  const [partnershipRequests, setPartnershipRequests] = useState<
    PartnershipRequestRecord[]
  >([]);
  const [draft, setDraft] =
    useState<ProjectPreparationDraft>(INITIAL_PROJECT_DRAFT);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [versions, setVersions] =
    useState<DraftVersionSnapshot[]>(INITIAL_VERSIONS);
  const [tasks, setTasks] = useState<CollaborativeTask[]>(INITIAL_TASKS);
  const [comments, setComments] =
    useState<CollaborativeComment[]>(INITIAL_COMMENTS);
  const [colleagues, setColleagues] = useState<ColleagueConnection[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<DirectoryUserProfile[]>(
    []
  );
  const [isFreshUser, setIsFreshUser] = useState(true);
  const isFreshUserRef = useRef(true);

  const resetSocialForNewUser = useCallback(() => {
    isFreshUserRef.current = true;
    setIsFreshUser(true);
    setColleagues([]);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("erasmovel_fresh_user_v1", "1");
        window.localStorage.setItem("erasmovel_custom_groups_v1", "[]");
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem("erasmovel_fresh_user_v1") === "1") {
      isFreshUserRef.current = true;
      setIsFreshUser(true);
      setColleagues((prev) =>
        prev.filter((c) => !INITIAL_COLLEAGUES.some((ic) => ic.id === c.id))
      );
    }
  }, []);
  const [threads, setThreads] = useState<ConversationThread[]>(INITIAL_THREADS);
  const [unreadThreadIds, setUnreadThreadIds] = useState<string[]>([]);
  const threadReadsRef = useRef<Record<string, number>>({});
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const rawReads = window.localStorage.getItem("erasmovel_thread_reads_v1");
      if (rawReads) {
        threadReadsRef.current = JSON.parse(rawReads) as Record<string, number>;
      }
    } catch {
      // ignore
    }
  }, []);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removedColleagueIdsRef = useRef<Set<string>>(new Set());
  const activeProjectOwnerUidRef = useRef<string | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const authUserRef = useRef(authUser);
  authUserRef.current = authUser;
  const activeRoomCodeRef = useRef(activeRoomCode);
  activeRoomCodeRef.current = activeRoomCode;

  const notifyIncomingBubbleComments = useCallback(
    (
      incoming: Array<CollaborativeComment & { authorUid?: string }>,
      roomCodeOverride?: string
    ) => {
      if (!incoming.length) return;
      const room =
        roomCodeOverride || activeRoomCodeRef.current || "greenlab-2026";
      const myUid = authUserRef.current?.uid || "";
      const myNames = [
        normTr(profileRef.current.coordinatorName),
        normTr(authUserRef.current?.displayName),
      ].filter(Boolean);

      const toUpsert: NotificationItem[] = [];
      for (const cm of incoming) {
        const match = (cm.text || "").match(BUBBLE_COMMENT_REGEX);
        if (!match) continue;
        const stepKey = match[1].trim();
        const targetRaw = match[2].trim();
        const bodyText = match[3].trim();
        if (!stepKey || !bodyText) continue;

        if (cm.authorUid && myUid && cm.authorUid === myUid) continue;
        const authorNorm = normTr(cm.author);
        if (authorNorm && myNames.includes(authorNorm)) continue;

        const cleanTarget = targetRaw.replace(/^@/, "").trim();
        const isGeneral = normTr(cleanTarget) === "genel";
        const isTargeted = !isGeneral;

        if (isTargeted) {
          const targetNorm = normTr(cleanTarget);
          if (!targetNorm || !myNames.includes(targetNorm)) continue;
        }

        toUpsert.push({
          id: `bubble-notif-${cm.id}`,
          category: "comment",
          title: isTargeted
            ? `${cm.author} size özel düzenleme notu bıraktı`
            : `${cm.author} projeye düzenleme notu bıraktı`,
          body: `${cm.sectionLabel}: ${bodyText.slice(0, 110)}`,
          timestamp: cm.createdAt || "Az önce",
          read: false,
          href: `/gelistirme?mode=manual&step=${encodeURIComponent(stepKey)}&openBubbles=1&room=${encodeURIComponent(room)}`,
        });
      }

      if (toUpsert.length === 0) return;

      setNotifications((prev) => {
        let next = [...prev];
        let changed = false;
        for (const item of toUpsert) {
          const existingById = next.find((n) => n.id === item.id);
          if (existingById) {
            if (
              existingById.title !== item.title ||
              existingById.body !== item.body ||
              existingById.href !== item.href
            ) {
              next = next.map((n) =>
                n.id === item.id ? { ...item, read: existingById.read } : n
              );
              changed = true;
            }
            continue;
          }
          const duplicateContent = next.some(
            (n) =>
              n.id.startsWith("bubble-notif-") &&
              n.title === item.title &&
              n.body === item.body &&
              n.href === item.href
          );
          if (duplicateContent) continue;
          next = [item, ...next];
          changed = true;
        }
        return changed ? next : prev;
      });
    },
    []
  );

  // 1. Yerel kalıcılık + BroadcastChannel (aynı cihazda çoklu sekme gerçek zamanlı ortak düzenleme)
  useEffect(() => {
    let hasUserManualLocale = false;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.userSelectedLocale === true && parsed.locale) {
          hasUserManualLocale = true;
          userSelectedLocaleRef.current = true;
          setUserSelectedLocale(true);
          setLocaleState(parsed.locale);
          if (parsed.selectedCountryIso2) {
            setSelectedCountryIso2(parsed.selectedCountryIso2);
          } else {
            const matched = resolveCountryAndLocaleFromSignals({
              browserLanguages: [String(parsed.locale)],
            });
            setSelectedCountryIso2(matched.countryIso2);
          }
        }
        if (parsed.profile) {
          const healedProf = healLocationCoordinates({
            countryIso2: parsed.profile.countryIso2 || "TR",
            city: parsed.profile.city || "Ankara",
            district: parsed.profile.district,
            institutionName: parsed.profile.institutionName,
            coordinates: parsed.profile.coordinates,
          });
          setProfile({
            ...parsed.profile,
            city: healedProf.resolvedCity,
            district: parsed.profile.district || healedProf.resolvedDistrict,
            coordinates: healedProf.coordinates,
          });
        }
        if (Array.isArray(parsed.announcements)) {
          setAnnouncements(
            parsed.announcements.map((ann: PartnerAnnouncement) => {
              const healed = healLocationCoordinates({
                countryIso2: ann.countryIso2,
                city: ann.city,
                district: ann.district,
                institutionName: ann.institutionName,
                coordinates: ann.coordinates,
              });
              return {
                ...ann,
                city: healed.resolvedCity,
                district: ann.district || healed.resolvedDistrict,
                coordinates: healed.coordinates,
              };
            })
          );
        }
        if (parsed.partnershipRequests)
          setPartnershipRequests(parsed.partnershipRequests);
        if (parsed.draft) {
          setDraft(normalizeProjectDraft(parsed.draft, INITIAL_PROJECT_DRAFT));
        }
        if (parsed.versions) setVersions(parsed.versions);
        if (parsed.tasks) setTasks(parsed.tasks);
        if (Array.isArray(parsed.comments)) {
          setComments(
            (parsed.comments as CollaborativeComment[]).filter(
              (cm) => cm.id !== "cm-1" && cm.id !== "cm-2"
            )
          );
        }
        if (Array.isArray(parsed.colleagues)) {
          setColleagues(
            (parsed.colleagues as ColleagueConnection[]).filter(
              (c) => !LEGACY_BOT_COLLEAGUE_IDS.has(c.id)
            )
          );
        }
        if (Array.isArray(parsed.threads)) {
          setThreads(
            (parsed.threads as ConversationThread[]).filter(
              (th) => !LEGACY_BOT_THREAD_IDS.has(th.id)
            )
          );
        }
        if (Array.isArray(parsed.notifications)) {
          setNotifications(
            (parsed.notifications as NotificationItem[]).filter(
              (n) => !LEGACY_BOT_NOTIF_IDS.has(n.id)
            )
          );
        }
        if (parsed.activeRoomCode) setActiveRoomCode(parsed.activeRoomCode);
      }
    } catch {
      // Depolama erişilemezse bellek içi varsayılanlarla devam et
    } finally {
      setHydrated(true);
    }

    if (!hasUserManualLocale) {
      let tz = "";
      try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      } catch {
        tz = "";
      }
      const detectedLocal = resolveCountryAndLocaleFromSignals({
        timeZone: tz,
        browserLanguages:
          typeof navigator !== "undefined" ? navigator.languages : undefined,
      });
      setLocaleState(detectedLocal.locale);
      setSelectedCountryIso2(detectedLocal.countryIso2);

      fetch("/api/geo-locale")
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            geo: {
              countryIso2?: string;
              locale?: UiLocale;
              source?: string;
            } | null
          ) => {
            if (
              geo &&
              geo.source === "ip_header" &&
              geo.locale &&
              geo.countryIso2 &&
              !userSelectedLocaleRef.current
            ) {
              setLocaleState(geo.locale);
              setSelectedCountryIso2(geo.countryIso2);
            }
          }
        )
        .catch(() => {});
    }

    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channelRef.current = bc;
      bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || typeof msg !== "object") return;
        if (msg.type === "DRAFT_SYNC" && msg.payload) {
          setDraft(normalizeProjectDraft(msg.payload, INITIAL_PROJECT_DRAFT));
        } else if (msg.type === "ANNOUNCEMENTS_SYNC" && msg.payload) {
          setAnnouncements(msg.payload);
        } else if (msg.type === "THREADS_SYNC" && msg.payload) {
          setThreads(msg.payload);
        } else if (msg.type === "COMMENTS_SYNC" && Array.isArray(msg.payload)) {
          setComments(msg.payload);
          notifyIncomingBubbleComments(msg.payload as CollaborativeComment[]);
        } else if (msg.type === "TASKS_SYNC" && msg.payload) {
          setTasks(msg.payload);
        }
      };
      return () => {
        bc.close();
        channelRef.current = null;
      };
    }
  }, [notifyIncomingBubbleComments]);

  // 2. Firebase Auth oturum dinleyicisi (yapılandırılmışsa)
  useEffect(() => {
    const fb = getFirebaseClient();
    if (!fb) {
      setAuthLoading(false);
      return;
    }

    // Yönlendirme (signInWithRedirect) dönüşünü sessizce sonuçlandır
    void resolveGoogleRedirectResult().catch(() => {
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("erasmovel_google_redirect_pending");
      }
    });

    const unsub = onAuthStateChanged(fb.auth, async (user: User | null) => {
      if (user) {
        setAuthUser({
          uid: user.uid,
          displayName: user.displayName || "Koordinatör",
          email: user.email || "",
          photoURL: user.photoURL,
          isFirebaseAuth: true,
        });
        setProfile((prev) => ({
          ...prev,
          coordinatorName: user.displayName || prev.coordinatorName,
          coordinatorEmail: user.email || prev.coordinatorEmail,
        }));

        // Kullanıcı profilini Firestore users/{uid} belgesine işle
        try {
          const userRef = doc(fb.db, "users", user.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            resetSocialForNewUser();
            await setDoc(
              userRef,
              {
                uid: user.uid,
                displayName: user.displayName || "Koordinatör",
                email: user.email || "",
                photoURL: user.photoURL || "",
                institutionName: INITIAL_USER_PROFILE.institutionName,
                countryIso2: INITIAL_USER_PROFILE.countryIso2,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          } else {
            await setDoc(
              userRef,
              {
                uid: user.uid,
                displayName: user.displayName || "Koordinatör",
                email: user.email || "",
                photoURL: user.photoURL || "",
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        } catch (err) {
          console.warn(
            "[ErasMoveL] Failed to upsert user profile in Firestore:",
            err
          );
        }
      } else {
        setAuthUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsub();
  }, [resetSocialForNewUser]);

  // 3. Firebase Firestore Gerçek Zamanlı Dinleyicileri (Duyurular + Ortak Proje + Mesajlar)
  useEffect(() => {
    const fb = getFirebaseClient();
    if (!fb) return;

    // 3a. Canlı Avrupa Haritası Duyuruları (herkes okuyabilir)
    const annQ = query(
      collection(fb.db, "announcements"),
      orderBy("createdAt", "desc"),
      limit(60)
    );
    const unsubAnn = onSnapshot(
      annQ,
      (snap) => {
        if (snap.empty) return;
        const liveItems: PartnerAnnouncement[] = snap.docs.map((d) => {
          const data = d.data();
          const rawCountry = String(data.countryIso2 || "TR");
          const rawCity = String(data.city || "Ankara");
          const rawDistrict = data.district ? String(data.district) : undefined;
          const rawInstName = String(data.institutionName || "Kurum");
          const rawCoords: [number, number] | null = Array.isArray(data.coordinates)
            ? [Number(data.coordinates[0]), Number(data.coordinates[1])]
            : null;
          const healed = healLocationCoordinates({
            countryIso2: rawCountry,
            city: rawCity,
            district: rawDistrict,
            institutionName: rawInstName,
            coordinates: rawCoords,
          });
          const effectiveDistrict = rawDistrict || healed.resolvedDistrict;
          return {
            id: d.id,
            isDemoData: false,
            institutionId: String(data.authorUid || d.id),
            institutionName: rawInstName,
            oid: String(data.oid || "E10000000"),
            accredited: Boolean(data.accredited),
            countryIso2: rawCountry,
            city: healed.resolvedCity,
            district: effectiveDistrict,
            coordinates: healed.coordinates,
            actionCode: (data.actionCode || "KA122-SCH") as ActionCode,
            callYear: (Number(data.callYear) === 2027 ? 2027 : 2026) as CallYear,
            announcementType: data.announcementType || "partner_search",
            partnerSearchStatus: data.partnerSearchStatus || "open",
            topicTag: data.topicTag || "Yeşil Dönüşüm & İklim",
            title: String(data.title || ""),
            summary: String(data.summary || ""),
            targetAgeRange: String(data.targetAgeRange || "14–18 Yaş"),
            studentStaffRatio: String(data.studentStaffRatio || "Doğrulanmış Üye"),
            languages: Array.isArray(data.languages) ? data.languages : ["EN"],
            completedErasmusCount: Number(data.completedErasmusCount || 1),
            seekingPartnersCount: Number(data.seekingPartnersCount || 2),
            durationMonths: Number(data.durationMonths || 12),
            contactPerson: String(data.contactPerson || "Koordinatör"),
            contactRole: String(data.contactRole || "Erasmus+ Koordinatörü"),
            contactEmail: String(data.contactEmail || ""),
            contactPhone: String(data.contactPhone || "Uygulama içi mesajlaşma"),
            addressAndWeb: `${
              effectiveDistrict ? `${effectiveDistrict}, ` : ""
            }${healed.resolvedCity}, ${rawCountry}`,
            publishedLabelTr: "Canlı Firestore Yayını",
            openProposals: [
              {
                title: String(data.title || ""),
                meta: `${data.durationMonths || 12} Ay · ${
                  data.seekingPartnersCount || 2
                } Ortak Aranıyor`,
                description: String(data.summary || ""),
              },
            ],
          };
        });
        setAnnouncements([...liveItems, ...DEMO_PARTNER_ANNOUNCEMENTS]);
      },
      () => {
        // İzin veya çevrimdışı durumda mevcut listeyle devam et
      }
    );

    // 3b. Gerçek Zamanlı Ortak Proje Odası (projects/{activeRoomCode}) ve Yorum/Baloncuklar
    let unsubProject: (() => void) | null = null;
    let unsubComments: (() => void) | null = null;
    activeProjectOwnerUidRef.current = null;
    if (authUser?.isFirebaseAuth && activeRoomCode) {
      unsubProject = onSnapshot(
        doc(fb.db, "projects", activeRoomCode),
        (docSnap) => {
          if (!docSnap.exists()) {
            activeProjectOwnerUidRef.current = null;
            return;
          }
          const data = docSnap.data();
          activeProjectOwnerUidRef.current =
            typeof data.ownerUid === "string" ? data.ownerUid : null;
          if (data.draft && data.updatedByUid !== authUser.uid) {
            setDraft(
              normalizeProjectDraft(
                data.draft as Partial<ProjectPreparationDraft>,
                INITIAL_PROJECT_DRAFT
              )
            );
          }
          if (data.activeEditors && typeof data.activeEditors === "object") {
            const list = Object.values(
              data.activeEditors as Record<string, ActiveEditorPresence>
            );
            setActiveEditors(list);
          }
        },
        (err) => {
          console.warn(
            "[ErasMoveL] Failed to subscribe to project room:",
            err
          );
        }
      );

      const commentsQ = query(
        collection(fb.db, "projects", activeRoomCode, "comments"),
        orderBy("createdAt", "desc"),
        limit(80)
      );
      unsubComments = onSnapshot(
        commentsQ,
        (snap) => {
          const remoteWithUid: Array<
            CollaborativeComment & { authorUid?: string }
          > = snap.docs.map((d) => {
            const cData = d.data();
            const ts = cData.createdAt?.toDate
              ? cData.createdAt.toDate().toLocaleTimeString("tr-TR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Az önce";
            return {
              id: d.id,
              authorUid:
                typeof cData.authorUid === "string"
                  ? cData.authorUid
                  : undefined,
              author: String(cData.author || "Koordinatör"),
              countryIso2: String(cData.countryIso2 || "TR"),
              sectionLabel: String(cData.sectionLabel || "Genel"),
              text: String(cData.text || ""),
              createdAt: ts,
            };
          });
          const remoteComments: CollaborativeComment[] = remoteWithUid.map(
            ({ id, author, countryIso2, sectionLabel, text, createdAt }) => ({
              id,
              author,
              countryIso2,
              sectionLabel,
              text,
              createdAt,
            })
          );
          setComments((prev) => {
            const remoteSig = new Set(
              remoteComments.map(
                (rc) =>
                  `${normTr(rc.author)}::${rc.sectionLabel}::${rc.text.trim()}`
              )
            );
            const localPending = prev.filter(
              (lc) =>
                lc.id.startsWith("cm-") &&
                !remoteSig.has(
                  `${normTr(lc.author)}::${lc.sectionLabel}::${lc.text.trim()}`
                )
            );
            return [...localPending, ...remoteComments];
          });
          notifyIncomingBubbleComments(remoteWithUid, activeRoomCode);
        },
        (err) => {
          console.warn(
            "[ErasMoveL] Failed to subscribe to project comments:",
            err
          );
        }
      );
    }

    // 3c. Gerçek Zamanlı Arkadaşlık İstekleri (friendships)
    let unsubFriends: (() => void) | null = null;
    if (authUser?.isFirebaseAuth) {
      const fQ = query(
        collection(fb.db, "friendships"),
        where("users", "array-contains", authUser.uid)
      );
      unsubFriends = onSnapshot(
        fQ,
        (snap) => {
          const mapped: ColleagueConnection[] = snap.docs
            .filter((d) => d.data().status !== "declined")
            .map((d) => {
              const data = d.data();
              const isRequester = data.requesterUid === authUser.uid;
              return {
                id: d.id,
                peerUid: isRequester
                  ? String(data.recipientUid || "")
                  : String(data.requesterUid || ""),
                name: isRequester
                  ? String(data.recipientName || "Koordinatör")
                  : String(data.requesterName || "Koordinatör"),
                countryIso2: isRequester
                  ? String(data.recipientCountry || "EU")
                  : String(data.requesterCountry || "EU"),
                institution: isRequester
                  ? String(data.recipientOrg || "Ortak Kurum")
                  : String(data.requesterOrg || "Ortak Kurum"),
                city: "Avrupa",
                roleTitle: "Erasmus+ İrtibat Kişisi",
                availability: "online",
                relationStatus:
                  data.status === "accepted"
                    ? "connected"
                    : isRequester
                    ? "pending_outgoing"
                    : "pending_incoming",
              };
            });
          setColleagues((prev) => {
            const localInvites = prev.filter(
              (c) =>
                c.id.startsWith("c-") &&
                !removedColleagueIdsRef.current.has(c.id)
            );
            return [...mapped, ...localInvites];
          });
        },
        (err) => {
          console.warn(
            "[ErasMoveL] Failed to subscribe to friendships:",
            err
          );
        }
      );
    }

    // 3d. Gerçek Kayıtlı Kullanıcı Dizini (users) — Bot yok!
    let unsubDirectory: (() => void) | null = null;
    if (authUser?.isFirebaseAuth) {
      const usersQ = query(collection(fb.db, "users"), limit(100));
      unsubDirectory = onSnapshot(
        usersQ,
        (snap) => {
          const list: DirectoryUserProfile[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                uid: d.id,
                displayName: String(data.displayName || "Koordinatör").trim(),
                email: String(data.email || "").trim(),
                institutionName: String(data.institutionName || "Kurum belirtilmedi").trim(),
                countryIso2: String(data.countryIso2 || "TR").trim().toUpperCase(),
                city: String(data.city || "").trim(),
                district: String(data.district || "").trim() || undefined,
              };
            })
            .filter((u) => u.uid !== authUser.uid && u.displayName.length > 0);
          setDirectoryUsers(list);
        },
        (err) => {
          console.warn("[ErasMoveL] Failed to subscribe to users directory:", err);
        }
      );
    } else {
      setDirectoryUsers([]);
    }

    // 3e. Gerçek Zamanlı Mesaj Dizileri (conversations)
    let unsubConversations: (() => void) | null = null;
    const messageUnsubs: Array<() => void> = [];
    if (authUser?.isFirebaseAuth) {
      const convQ = query(
        collection(fb.db, "conversations"),
        where("participantUids", "array-contains", authUser.uid)
      );
      unsubConversations = onSnapshot(
        convQ,
        (snap) => {
          for (const u of messageUnsubs.splice(0, messageUnsubs.length)) u();
          const remoteThreads: ConversationThread[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || "Sohbet"),
              type: data.type === "project_group" ? "project_group" : "direct",
              actionBadge: data.actionBadge ? (String(data.actionBadge) as ActionCode) : undefined,
              participantsLabel: String(data.participantsLabel || ""),
              unreadCount: 0,
              messages: [],
            };
          });
          setThreads((prev) => {
            const byId = new Map(prev.map((t) => [t.id, t]));
            const localOnly = prev.filter(
              (t) => t.id.startsWith("dm-local-") || t.id.startsWith("grp-local-")
            );
            const merged = remoteThreads.map((rt) => ({
              ...rt,
              messages: byId.get(rt.id)?.messages || [],
            }));
            return [...merged, ...localOnly];
          });

          for (const rt of remoteThreads) {
            const mQ = query(
              collection(fb.db, "conversations", rt.id, "messages"),
              orderBy("createdAt", "asc"),
              limit(80)
            );
            const unsubMsg = onSnapshot(
              mQ,
              (mSnap) => {
                let latestFromOtherMs = 0;
                let latestFromOtherName = "";
                let latestFromOtherText = "";
                const msgs = mSnap.docs.map((md) => {
                  const mdData = md.data();
                  const ms = mdData.createdAt?.toMillis
                    ? Number(mdData.createdAt.toMillis())
                    : 0;
                  const ts = mdData.createdAt?.toDate
                    ? mdData.createdAt.toDate().toLocaleTimeString("tr-TR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Şimdi";
                  const senderUid = String(mdData.senderUid || "");
                  const senderName = String(mdData.senderName || "Kullanıcı");
                  const text = String(mdData.text || "");
                  if (senderUid && senderUid !== authUser.uid && ms >= latestFromOtherMs) {
                    latestFromOtherMs = ms;
                    latestFromOtherName = senderName;
                    latestFromOtherText = text;
                  }
                  return {
                    id: md.id,
                    sender: senderName,
                    senderCountry: String(mdData.senderCountry || "EU"),
                    timestamp: ts,
                    text,
                  };
                });

                const lastReadMs = threadReadsRef.current[rt.id] || 0;
                const hasUnreadFromOther =
                  latestFromOtherMs > 0 && latestFromOtherMs > lastReadMs;

                setThreads((prev) =>
                  prev.map((t) =>
                    t.id === rt.id
                      ? { ...t, messages: msgs, unreadCount: hasUnreadFromOther ? 1 : 0 }
                      : t
                  )
                );

                // Farklı her kullanıcı / sohbet için tek bir gruplanmış bildirim oluştur
                const notifId = `msg-notif-${rt.id}`;
                if (hasUnreadFromOther) {
                  setUnreadThreadIds((prev) =>
                    prev.includes(rt.id) ? prev : [...prev, rt.id]
                  );
                  setNotifications((prev) => {
                    const entry: NotificationItem = {
                      id: notifId,
                      category: "comment",
                      title: `${latestFromOtherName} size mesaj gönderdi`,
                      body: latestFromOtherText.slice(0, 140),
                      timestamp: "Yeni",
                      read: false,
                      href:
                        rt.type === "project_group"
                          ? `/mesajlar?tab=group&group=${encodeURIComponent(rt.id.replace(/^grp_/, ""))}`
                          : `/mesajlar?friend=${encodeURIComponent(rt.id)}&name=${encodeURIComponent(latestFromOtherName)}`,
                    };
                    const exists = prev.some((n) => n.id === notifId);
                    if (exists) {
                      return prev.map((n) => (n.id === notifId ? entry : n));
                    }
                    return [entry, ...prev];
                  });
                }
              },
              () => {}
            );
            messageUnsubs.push(unsubMsg);
          }
        },
        (err) => {
          console.warn("[ErasMoveL] Failed to subscribe to conversations:", err);
        }
      );
    }

    return () => {
      unsubAnn();
      if (unsubProject) unsubProject();
      if (unsubComments) unsubComments();
      if (unsubFriends) unsubFriends();
      if (unsubDirectory) unsubDirectory();
      if (unsubConversations) unsubConversations();
      for (const u of messageUnsubs) u();
    };
  }, [authUser, activeRoomCode, notifyIncomingBubbleComments]);

  // Yerel depolama kaydı
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          locale,
          selectedCountryIso2,
          userSelectedLocale,
          profile,
          announcements,
          partnershipRequests,
          draft,
          versions,
          tasks,
          comments,
          colleagues,
          threads,
          notifications,
          activeRoomCode,
        })
      );
      setLastSavedAt(
        new Date().toLocaleTimeString("tr-TR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch {
      // Depolama kotası aşılırsa geç
    }
  }, [
    hydrated,
    locale,
    selectedCountryIso2,
    userSelectedLocale,
    profile,
    announcements,
    partnershipRequests,
    draft,
    versions,
    tasks,
    comments,
    colleagues,
    threads,
    notifications,
    activeRoomCode,
  ]);

  const setLocale = useCallback((nextLocale: UiLocale) => {
    userSelectedLocaleRef.current = true;
    setUserSelectedLocale(true);
    setLocaleState(nextLocale);
    const resolved = resolveCountryAndLocaleFromSignals({
      browserLanguages: [nextLocale.toLowerCase()],
    });
    setSelectedCountryIso2(resolved.countryIso2);
  }, []);

  const selectCountryLanguage = useCallback(
    (countryIso2: string, nextLocale?: UiLocale) => {
      const upper = countryIso2.trim().toUpperCase();
      const mapped = resolveCountryAndLocaleFromCountryIso2(upper);
      const targetLocale = nextLocale || mapped?.locale || "EN";
      userSelectedLocaleRef.current = true;
      setUserSelectedLocale(true);
      setSelectedCountryIso2(mapped?.countryIso2 || upper);
      setLocaleState(targetLocale);
    },
    []
  );

  const signInGoogle = useCallback(
    async (options?: { preferRedirect?: boolean }) => {
      if (!firebaseEnabled) {
        return {
          ok: true,
        };
      }

      const startRedirect = async () => {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem("erasmovel_google_redirect_pending", "1");
        }
        await signInWithGoogleRedirect();
        return { ok: true, redirecting: true };
      };

      if (options?.preferRedirect) {
        try {
          return await startRedirect();
        } catch (err) {
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem("erasmovel_google_redirect_pending");
          }
          const formatted = formatFirebaseAuthError(err);
          return {
            ok: false,
            code: formatted.code,
            error: formatted.message,
            suggestRedirect: false,
          };
        }
      }

      try {
        await signInWithGooglePopup();
        return { ok: true };
      } catch (err) {
        const code = extractFirebaseAuthErrorCode(err);
        if (
          code === "auth/popup-blocked" ||
          code === "auth/operation-not-supported-in-this-environment"
        ) {
          try {
            return await startRedirect();
          } catch (redirectErr) {
            if (typeof window !== "undefined") {
              window.sessionStorage.removeItem("erasmovel_google_redirect_pending");
            }
            const formatted = formatFirebaseAuthError(redirectErr);
            return {
              ok: false,
              code: formatted.code,
              error: formatted.message,
              suggestRedirect: false,
            };
          }
        }
        const formatted = formatFirebaseAuthError(err);
        return {
          ok: false,
          code: formatted.code,
          error: formatted.message,
          suggestRedirect: formatted.suggestRedirect,
        };
      }
    },
    [firebaseEnabled]
  );

  const signOutUser = useCallback(async () => {
    await signOutFirebase();
    setAuthUser(null);
  }, []);

  const joinCollaborativeRoom = useCallback(
    (roomCode: string) => {
      const cleaned = roomCode
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "");
      if (!cleaned) return;
      setActiveRoomCode(cleaned);

      const fb = getFirebaseClient();
      if (fb && authUser?.isFirebaseAuth) {
        const projectRef = doc(fb.db, "projects", cleaned);
        void (async () => {
          try {
            const snap = await getDoc(projectRef);
            if (!snap.exists()) {
              activeProjectOwnerUidRef.current = authUser.uid;
              await setDoc(
                projectRef,
                {
                  ownerUid: authUser.uid,
                  memberUids: [authUser.uid],
                  title: draft.title.trim() || "Yeni Taslak",
                  actionCode: draft.actionCode,
                  callYear: draft.callYear,
                  durationMonths: draft.durationMonths,
                  draft,
                  updatedByUid: authUser.uid,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              );
            } else {
              const data = snap.data();
              const existingOwnerUid =
                typeof data.ownerUid === "string" ? data.ownerUid : null;
              activeProjectOwnerUidRef.current = existingOwnerUid;
              const isOwner = existingOwnerUid === authUser.uid;
              const isMember =
                Array.isArray(data.memberUids) &&
                data.memberUids.includes(authUser.uid);

              if (isOwner) {
                await updateDoc(projectRef, {
                  memberUids: arrayUnion(authUser.uid),
                  title: draft.title.trim() || "Yeni Taslak",
                  actionCode: draft.actionCode,
                  callYear: draft.callYear,
                  durationMonths: draft.durationMonths,
                  draft,
                  updatedByUid: authUser.uid,
                  updatedAt: serverTimestamp(),
                });
              } else if (isMember) {
                await updateDoc(projectRef, {
                  [`activeEditors.${authUser.uid}`]: {
                    uid: authUser.uid,
                    name: profile.coordinatorName || "Koordinatör",
                    countryIso2: profile.countryIso2 || "TR",
                    section: "Proje Düzenleme",
                    lastActiveIso: new Date().toISOString(),
                  },
                  updatedByUid: authUser.uid,
                  updatedAt: serverTimestamp(),
                });
              } else {
                console.warn(
                  `[ErasMoveL] Cannot join project room "${cleaned}" without being a member.`
                );
              }
            }
          } catch (err) {
            console.warn(
              "[ErasMoveL] Failed to join collaborative project room:",
              err
            );
          }
        })();
      }
    },
    [authUser, draft, profile.coordinatorName, profile.countryIso2]
  );

  const updateProfile = (patch: Partial<InstitutionProfile>) => {
    setProfile((prev) => {
      const merged = { ...prev, ...patch };
      let resolvedCoords = merged.coordinates;
      let resolvedCity = merged.city;
      let resolvedDistrict = merged.district;

      if (
        patch.coordinates === undefined &&
        (patch.city !== undefined ||
          patch.district !== undefined ||
          patch.countryIso2 !== undefined ||
          patch.institutionName !== undefined)
      ) {
        const loc = resolveRealCoordinates({
          countryIso2: merged.countryIso2,
          city: merged.city,
          district: merged.district,
          institutionName: merged.institutionName,
        });
        resolvedCoords = loc.coordinates;
        resolvedCity = loc.city;
        if (patch.district === undefined && loc.district) {
          resolvedDistrict = loc.district;
        }
      }

      const next: InstitutionProfile = {
        ...merged,
        city: resolvedCity,
        district: resolvedDistrict,
        coordinates: resolvedCoords,
      };
      const fb = getFirebaseClient();
      if (fb && authUser?.isFirebaseAuth) {
        void setDoc(
          doc(fb.db, "users", authUser.uid),
          {
            uid: authUser.uid,
            displayName: next.coordinatorName,
            email: next.coordinatorEmail,
            institutionName: next.institutionName,
            oid: next.oid,
            countryIso2: next.countryIso2,
            city: next.city,
            district: next.district || "",
            coordinates: next.coordinates,
            institutionType: next.institutionType,
            coordinatorTitle: next.coordinatorTitle,
            accredited: next.accredited,
            targetActions: next.targetActions,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {});
      }
      return next;
    });
  };

  const publishAnnouncement: ErasMoveLContextValue["publishAnnouncement"] = (
    input
  ) => {
    const targetCountry = (input.countryIso2 || profile.countryIso2 || "TR")
      .trim()
      .toUpperCase();
    const targetInstName = (
      input.institutionName || profile.institutionName
    ).trim();
    const targetCityRaw = (input.city || profile.city || "Ankara").trim();
    const targetDistrictRaw = (
      input.district !== undefined ? input.district : profile.district || ""
    ).trim();

    const resolvedLoc = input.coordinates
      ? {
          countryIso2: targetCountry,
          city: targetCityRaw,
          district: targetDistrictRaw || undefined,
          coordinates: input.coordinates,
        }
      : resolveRealCoordinates({
          countryIso2: targetCountry,
          city: targetCityRaw,
          district: targetDistrictRaw || undefined,
          institutionName: targetInstName,
        });

    if (input.syncToProfile !== false) {
      updateProfile({
        institutionName: targetInstName,
        countryIso2: resolvedLoc.countryIso2,
        city: resolvedLoc.city,
        district: resolvedLoc.district,
        coordinates: resolvedLoc.coordinates,
      });
    }

    const newItem: PartnerAnnouncement = {
      id: `user-ann-${Date.now()}`,
      isDemoData: false,
      institutionId: authUser?.uid || "ankara-user",
      institutionName: targetInstName,
      oid: profile.oid,
      accredited: profile.accredited,
      countryIso2: resolvedLoc.countryIso2,
      city: resolvedLoc.city,
      district: resolvedLoc.district,
      coordinates: resolvedLoc.coordinates,
      actionCode: input.actionCode,
      callYear: input.callYear,
      announcementType: input.announcementType,
      partnerSearchStatus: "open",
      topicTag: input.topicTag,
      title: input.title.trim(),
      summary: input.summary.trim(),
      targetAgeRange: "14–18 Yaş",
      studentStaffRatio: "Kurum Profili Kaydı",
      languages: [resolvedLoc.countryIso2, "EN"],
      completedErasmusCount: 2,
      seekingPartnersCount: input.seekingPartnersCount,
      durationMonths: input.durationMonths,
      contactPerson: profile.coordinatorName,
      contactRole: profile.coordinatorTitle,
      contactEmail: profile.coordinatorEmail,
      contactPhone: "Kurum profilinden doğrulanır",
      addressAndWeb: `${
        resolvedLoc.district ? `${resolvedLoc.district}, ` : ""
      }${resolvedLoc.city}, ${resolvedLoc.countryIso2}`,
      publishedLabelTr: `Canlı Duyuru · ${input.callYear} Çağrısı`,
      openProposals: [
        {
          title: input.title.trim(),
          meta: `${input.durationMonths} Ay · ${input.seekingPartnersCount} Ortak Aranıyor`,
          description: input.summary.trim(),
        },
      ],
    };

    setAnnouncements((prev) => {
      const next = [newItem, ...prev];
      channelRef.current?.postMessage({
        type: "ANNOUNCEMENTS_SYNC",
        payload: next,
      });
      return next;
    });

    // Firebase bağlı ve kullanıcı oturum açtıysa Firestore'a yaz
    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth) {
      void addDoc(collection(fb.db, "announcements"), {
        authorUid: authUser.uid,
        institutionName: newItem.institutionName,
        oid: newItem.oid,
        accredited: newItem.accredited,
        countryIso2: newItem.countryIso2,
        city: newItem.city,
        district: newItem.district || "",
        coordinates: newItem.coordinates,
        actionCode: newItem.actionCode,
        callYear: newItem.callYear,
        announcementType: newItem.announcementType,
        partnerSearchStatus: "open",
        topicTag: newItem.topicTag,
        title: newItem.title,
        summary: newItem.summary,
        seekingPartnersCount: newItem.seekingPartnersCount,
        durationMonths: newItem.durationMonths,
        contactPerson: newItem.contactPerson,
        contactEmail: newItem.contactEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        console.warn(
          "[ErasMoveL] Failed to publish announcement to Firestore:",
          err
        );
      });
    }

    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        category: "partnership",
        title: `Yeşil alarm duyurunuz haritada yayınlandı (${input.actionCode})`,
        body: `"${newItem.title}" başlıklı çağrınız Avrupa haritasında etkin duyuru olarak işaretlendi.`,
        timestamp: "Az önce",
        read: false,
        href: `/harita?pin=${newItem.id}`,
      },
      ...prev,
    ]);
    return newItem;
  };

  const sendPartnershipRequest = (
    announcement: PartnerAnnouncement,
    note: string
  ) => {
    setPartnershipRequests((prev) => {
      const exists = prev.some((r) => r.announcementId === announcement.id);
      if (exists) return prev;
      return [
        {
          announcementId: announcement.id,
          institutionName: announcement.institutionName,
          countryIso2: announcement.countryIso2,
          actionCode: announcement.actionCode,
          note:
            note.trim() ||
            `${profile.institutionName} (${profile.countryIso2}) olarak ${announcement.actionCode} çağrısında ortaklık görüşmesi talep ediyoruz.`,
          sentAt: "Az önce",
          status: "sent",
        },
        ...prev,
      ];
    });

    const threadId = `th-req-${announcement.id}`;
    setThreads((prev) => {
      if (prev.some((t) => t.id === threadId)) return prev;
      const next: ConversationThread[] = [
        {
          id: threadId,
          title: `${announcement.contactPerson} · ${announcement.institutionName}`,
          type: "direct",
          actionBadge: announcement.actionCode,
          participantsLabel: `${announcement.city}, ${announcement.countryIso2}`,
          unreadCount: 0,
          messages: [
            {
              id: `m-${Date.now()}`,
              sender: profile.coordinatorName,
              senderCountry: profile.countryIso2,
              timestamp: "Az önce",
              text:
                note.trim() ||
                `Merhaba ${announcement.contactPerson}, "${announcement.title}" ilanınız kapsamında kurumumuz (${profile.institutionName}, OID: ${profile.oid}) ile ortaklık kurmak isteriz.`,
            },
          ],
        },
        ...prev,
      ];
      channelRef.current?.postMessage({ type: "THREADS_SYNC", payload: next });
      return next;
    });
  };

  const updateDraft = (patch: Partial<ProjectPreparationDraft>) => {
    setDraft((prev) => {
      const next: ProjectPreparationDraft = {
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      channelRef.current?.postMessage({ type: "DRAFT_SYNC", payload: next });

      // Debounced Firestore gerçek zamanlı proje eşitlemesi
      const fb = getFirebaseClient();
      if (fb && authUser?.isFirebaseAuth && activeRoomCode) {
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
        syncTimerRef.current = setTimeout(() => {
          const projectRef = doc(fb.db, "projects", activeRoomCode);
          const editorEntry = {
            uid: authUser.uid,
            name: profile.coordinatorName,
            countryIso2: profile.countryIso2,
            section: "Proje Düzenleme",
            lastActiveIso: new Date().toISOString(),
          };
          const knownOwnerUid = activeProjectOwnerUidRef.current;

          const safeTitleForSync = next.title.trim() || "Yeni Taslak";
          if (knownOwnerUid && knownOwnerUid !== authUser.uid) {
            void updateDoc(projectRef, {
              title: safeTitleForSync,
              actionCode: next.actionCode,
              callYear: next.callYear,
              durationMonths: next.durationMonths,
              draft: next,
              [`activeEditors.${authUser.uid}`]: editorEntry,
              updatedByUid: authUser.uid,
              updatedAt: serverTimestamp(),
            }).catch((err) => {
              console.warn(
                "[ErasMoveL] Failed to update shared project draft:",
                err
              );
            });
          } else {
            void setDoc(
              projectRef,
              {
                ownerUid: authUser.uid,
                memberUids: arrayUnion(authUser.uid),
                title: safeTitleForSync,
                actionCode: next.actionCode,
                callYear: next.callYear,
                durationMonths: next.durationMonths,
                draft: next,
                activeEditors: {
                  [authUser.uid]: editorEntry,
                },
                updatedByUid: authUser.uid,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            ).catch((err) => {
              console.warn(
                "[ErasMoveL] Failed to sync project draft to Firestore:",
                err
              );
            });
          }
        }, 450);
      }
      return next;
    });
  };

  const resetDraftToTemplate = (actionCode: ActionCode, callYear: CallYear) => {
    if (actionCode === "KA122-ADU") {
      updateDraft({
        ...INITIAL_PROJECT_DRAFT,
        actionCode: "KA122-ADU",
        callYear,
        acronym: "",
        ka1ProjectType: "individual_organisation",
        hasSupportingOrganisations: false,
        supportingOrganisationsNote: "",
        title:
          "Yeşil Evlerde Bilinçli Yetişkinler: Sıfır Atık ve Elektronik Atık Ayrıştırma Eğitimi",
        titleEn:
          "Conscious Adults in Green Homes: Zero-Waste and E-Waste Sorting Education",
        durationMonths: 12,
        startDate: `${callYear}-06-01`,
        priorityTheme: "Environment and climate change",
        targetAgeGroup: "Yetişkin Kursiyerler ve Eğiticiler (ADU)",
        selectedTopics: ["Environment and climate change", "Green skills"],
        backgroundProfile: {
          isPublicBody: true,
          isNonProfit: true,
          organisationType: "School/Institute/Educational centre – Adult education",
          mainActivitiesAndProgrammes:
            "Kurumumuz yetişkin bireylere yönelik mesleki, teknik, dijital okuryazarlık, yabancı dil, aile eğitimi ve çevre farkındalığı kursları düzenleyen bir yaygın eğitim / halk eğitimi merkezidir.",
          learnerProfilesAndFewerOpportunities:
            "18–65+ yaş aralığındaki yetişkin kursiyerlerin önemli bölümü kadınlar, ev hanımları, göçmenler ve sosyo-ekonomik açıdan daha az imkâna sahip bireylerden oluşmaktadır.",
          yearsOfExperience: 25,
          numberOfLearners: 4200,
          numberOfTeachingStaff: 16,
          numberOfNonTeachingStaff: 4,
          isNewcomer: false,
          isLessExperienced: true,
          isFirstTimeApplicant: false,
          pastParticipationComments:
            "Kurumumuz yerel sıfır atık eğitimlerinde aktiftir; yetişkin eğitiminde uluslararası işbaşı gözlem ve kurs hareketliliği ile kapasitesini geliştirmeyi hedeflemektedir.",
        },
        needsAnalysis:
          "İlçe genelinde yürütülen ihtiyaç analizi anketlerine göre yetişkin kursiyerlerimizin evsel ve elektronik atıkların ayrıştırılması ve döngüsel ekonomi uygulamalarında pratik bilgi eksikliği bulunmaktadır. Avrupa'daki başarılı yetişkin eğitimi modellerini yerinde gözlemlemek kurumumuzun eğitim kalitesini doğrudan artıracaktır.",
        objectiveItems: [
          {
            id: "obj-1",
            title:
              "Yetişkin eğitmenlerinin evsel ve elektronik atık ayrıştırma pedagojisi yeterliliklerini geliştirmek",
            explanation:
              "Kurumumuzdaki uygulamalı çevre eğitimi materyali ve eğitmen deneyimi eksikliğini Belçika'daki iyi uygulama işbaşı gözlemiyle gidermek.",
            measuringSuccess:
              "Katılımcı eğitmenlerde ön-son testte en az %35 bilgi artışı ve kurum içinde 2 örnek yeşil dönüşüm atölyesi uygulanması.",
          },
          {
            id: "obj-2",
            title:
              "Kursiyerler için erişilebilir ve uygulamalı yeşil beceri modülleri oluşturmak",
            explanation:
              "Daha az imkânlı yetişkin öğrenicilerin günlük yaşamda geri dönüşüm ve enerji tasarrufu alışkanlıklarını güçlendirmek.",
            measuringSuccess:
              "12 ay sonunda 1 açık lisanslı kurs modülü ve en az 80 yetişkin kursiyerin eğitim tamamlama sertifikası alması.",
          },
        ],
        mobilityFlows: [
          {
            id: "flow-jobsh-01",
            flowCode: "JOBSH-01",
            activityType: "job_shadowing",
            destinationCountryIso2: "BE",
            participantsCount: 6,
            durationDays: 5,
            travelDays: 2,
            accompanyingPersonsCount: 0,
            accompanyingDurationDays: 0,
            fewerOpportunitiesCount: 1,
            blendedMobility: false,
            greenTravel: true,
            nonTeachingStaffCount: 1,
            travelDistanceBandId: "2000-2999",
            dailyIndividualRateEur: 144,
            language: "English",
            olsAvailableCount: 0,
            preparatoryVisitParticipants: 2,
            courseDaysPerParticipant: 0,
            inclusionSupportParticipantsEur: 0,
            inclusionSupportParticipantsNote: "",
            exceptionalExpensiveTravel: false,
            plannedContentAndProfiles:
              "Halk eğitimi merkezi yöneticisi ve çevre/bilişim/yaygın eğitim eğitmenlerinden oluşan 6 personel, Belçika'daki bir yetişkin eğitimi merkezinde sıfır atık atölyeleri ve yetişkin öğrenici katılım yöntemlerini gözlemleyecektir.",
            expectedLearningOutcomes:
              "Katılımcılar evsel ve elektronik atık yönetimi pedagojisi, uygulamalı yetişkin eğitimi teknikleri ve kapsayıcı eğitim tasarımı konularında somut beceriler kazanacaktır.",
            learningOutcomesEvaluation:
              "Günlük gözlem günlükleri, ön-son yeterlilik anketi ve Europass Hareketlilik Belgesi ile değerlendirme yapılacaktır.",
            linkedObjectiveIds: ["obj-1", "obj-2"],
            hostingOrgSearchAndProfile:
              "Ev sahibi kuruluşlar EPALE (Electronic Platform for Adult Learning in Europe) ortak arama modülü ve ulusal ajans ağları aracılığıyla yeşil beceriler alanında deneyimli yetişkin eğitimi kurumları arasından seçilecektir.",
          },
        ],
        exceptionalCosts: [],
        naRequestedFinancialGuarantee: false,
        qualityStandardsReadConfirmed: true,
        qualityStandardsEvaluationAgreed: true,
        followUp: {
          basicPrinciplesContribution:
            "Daha az imkânlı yetişkin kursiyerlerin sürece dahil edilmesi, yeşil seyahat tercihi, kâğıtsız dijital materyaller ve EPALE aktif katılımı ile Erasmus+ temel ilkeleri uygulanacaktır.",
          projectTeamAndDivisionOfTasks:
            "Kurum Müdürü (Yasal temsilci ve genel gözetim), Müdür Yardımcısı (seçim süreci, sözleşme ve bütçe yönetimi), Yetişkin Eğitimi ve Çevre Öğretmenleri (hazırlık, öğrenme çıktısı takibi ve modül geliştirme). Kişisel isim kullanılmamıştır.",
          integrationIntoRegularWork:
            "Hazırlanan sıfır atık ve yeşil beceri modülleri kurumumuzun yıllık kurs planlarına ve hayat boyu öğrenme kataloğuna kalıcı olarak eklenecektir.",
          shareWithinOrganisation:
            "Dönem içi öğretmen kurulları, uygulama örnekleri sunumu ve kurum içi dijital arşiv ile tüm eğitmenlere aktarılacaktır.",
          shareWithOtherOrgsAndPublic:
            "EPALE platformu, Erasmus+ Project Results Platform, yerel belediye iş birlikleri ve açık erişimli dijital rehber aracılığıyla paylaşılacaktır.",
          publiclyAcknowledgeEuFunding:
            "Tüm eğitim materyalleri, afiş, web haberi ve sunumlarda resmî AB bayrağı ve 'Avrupa Birliği tarafından finanse edilmiştir / Funded by the European Union' ibaresi kullanılacaktır.",
        },
        summaryParts: {
          backgroundTr:
            "Kurumumuz yetişkin öğrenicilere geniş yelpazede kurslar sunmaktadır; ancak evsel ve elektronik atık ayrıştırma konularında uygulamalı Avrupa iyi uygulamalarına ihtiyaç duyulmaktadır.",
          backgroundEn:
            "Our adult education centre offers wide-ranging lifelong learning courses, yet practical European best practices in household and e-waste sorting are needed.",
          objectivesTr:
            "6 yetişkin eğiticisinin işbaşı gözlem yoluyla yeşil pedagoji yetkinliğini geliştirmek ve yetişkin kursiyerler için uygulamalı sıfır atık eğitim modülü hazırlamak.",
          objectivesEn:
            "Enhance green pedagogy competences of 6 adult educators via job shadowing and develop an applied zero-waste module for adult learners.",
          resultsTr:
            "Güncellenmiş kurs müfredatı, açık erişimli eğitim rehberi, Europass belgeleri ve en az 80 yetişkin kursiyere ulaşan yerel uygulama atölyeleri.",
          resultsEn:
            "Updated course curriculum, open-access training guide, Europass Mobility documents, and local workshops reaching at least 80 adult learners.",
        },
        partners: [
          {
            id: "p-tr",
            orgName: profile.institutionName,
            oid: profile.oid,
            countryIso2: profile.countryIso2,
            city: profile.city,
            role: "applicant_coordinator",
            assignedResponsibility:
              "Başvuru sahibi kurum (KA122-ADU): Resmî webformda Participating organisations bölümünde yalnızca başvuru sahibi OID yer alır.",
          },
        ],
        workPackages: [],
      });
      return;
    }

    if (actionCode === "KA121-VET") {
      updateDraft({
        ...INITIAL_PROJECT_DRAFT,
        actionCode: "KA121-VET",
        callYear,
        acronym: "",
        ka1ProjectType: "individual_organisation",
        hasSupportingOrganisations: false,
        accreditationCode: "[Kullanıcı Doğrulaması Gerekli: KA120-VET Akreditasyon Numaranız]",
        title:
          "EuroSkills VET: Yeşil Enerji ve Dijital Üretim Akredite Staj Programı",
        titleEn:
          "EuroSkills VET: Accredited Learner & Staff Mobility in Green Energy",
        durationMonths: 15,
        targetAgeGroup: "16–19 Yaş Meslek Lisesi Öğrenicileri ve Alan Öğretmenleri",
        selectedTopics: ["Green skills", "Digital skills and competences"],
        summary: `${profile.institutionName} (${profile.countryIso2}) akredite KA120-VET Erasmus Planı doğrultusunda mesleki eğitim öğrencilerinin Avrupa işletmelerinde kısa dönem ve ErasmusPro stajları ile teknik öğretmenlerin işbaşı gözlem faaliyetlerini içeren 15 aylık birim maliyetli hareketlilik projesi.`,
        summaryEn:
          "Annual accredited VET mobility grant request implementing short-term and ErasmusPro work-based placements alongside VET staff job shadowing aligned with the approved Erasmus Plan.",
        needsAnalysis:
          "Bölgesel sanayi ve okul öz değerlendirme taramasına göre mesleki eğitim öğrencilerimizin yenilenebilir enerji otomasyonu ve yeşil üretim standartlarında uygulamalı Avrupa işletmesi deneyimine ihtiyacı vardır.",
        objectives:
          "Onaylı Erasmus Planı hedefleri doğrultusunda 15 ayda en az 20 VET öğrencisinin işletme staj yeterliliklerini ve 6 alan öğretmeninin güncel sektör pedagojisi becerilerini belgelendirmek.",
        budgetJustification:
          "KA121-VET birim maliyet kurallarına uygun olarak mesafe bantları, yeşil seyahat, öğrenici/ErasmusPro/personel günlük bireysel destekleri ve kurumsal destek (350 €/kişi) kalemleri planlanmıştır.",
        partners: [
          {
            id: "p-tr",
            orgName: profile.institutionName,
            oid: profile.oid,
            countryIso2: profile.countryIso2,
            city: profile.city,
            role: "applicant_coordinator",
            assignedResponsibility:
              "Akredite başvuru sahibi kurum: Yıllık Erasmus Planı uygulaması, öğrenme anlaşmaları, iş sağlığı-güvenliği ve Europass belgelendirme.",
          },
        ],
        mobilityFlows: [
          {
            id: "flow-vet-ind",
            flowCode: "IND-01",
            activityType: "individual_mobility_learners",
            destinationCountryIso2: "DE",
            participantsCount: 16,
            durationDays: 21,
            travelDays: 2,
            accompanyingPersonsCount: 2,
            accompanyingDurationDays: 21,
            fewerOpportunitiesCount: 4,
            blendedMobility: false,
            greenTravel: false,
            nonTeachingStaffCount: 0,
            travelDistanceBandId: "2000-2999",
            dailyIndividualRateEur: 90,
            language: "English",
            olsAvailableCount: 12,
            preparatoryVisitParticipants: 2,
            courseDaysPerParticipant: 0,
            inclusionSupportParticipantsEur: 0,
            inclusionSupportParticipantsNote: "",
            exceptionalExpensiveTravel: false,
            plannedContentAndProfiles:
              "11. ve 12. sınıf yenilenebilir enerji ve otomasyon alanı öğrencileri Almanya'daki partner işletmelerde 21 günlük uygulamalı staj gerçekleştirecektir.",
            expectedLearningOutcomes:
              "Güneş/rüzgâr enerji bakım prosedürleri, iş güvenliği standartları ve dijital ölçüm becerileri.",
            learningOutcomesEvaluation:
              "İş yeri mentor rubriği, uygulama sınavı ve Europass Hareketlilik Belgesi.",
            linkedObjectiveIds: ["obj-1"],
            hostingOrgSearchAndProfile:
              "Mevcut akredite sektör ortakları ve mesleki eğitim ağları üzerinden doğrulanmış işletmeler.",
          },
          {
            id: "flow-vet-jobsh",
            flowCode: "JOBSH-01",
            activityType: "job_shadowing",
            destinationCountryIso2: "DE",
            participantsCount: 4,
            durationDays: 5,
            travelDays: 2,
            accompanyingPersonsCount: 0,
            accompanyingDurationDays: 0,
            fewerOpportunitiesCount: 0,
            blendedMobility: false,
            greenTravel: true,
            nonTeachingStaffCount: 0,
            travelDistanceBandId: "2000-2999",
            dailyIndividualRateEur: 144,
            language: "English",
            olsAvailableCount: 0,
            preparatoryVisitParticipants: 0,
            courseDaysPerParticipant: 0,
            inclusionSupportParticipantsEur: 0,
            inclusionSupportParticipantsNote: "",
            exceptionalExpensiveTravel: false,
            plannedContentAndProfiles:
              "Teknik alan öğretmenleri ikili mesleki eğitim ve modern atölye değerlendirme yöntemlerini gözlemleyecektir.",
            expectedLearningOutcomes:
              "Uygulamalı atölye yönetimi ve dijital ölçme-değerlendirme yeterliliği.",
            learningOutcomesEvaluation:
              "Gözlem raporu ve okul içi atölye güncelleme çıktıları.",
            linkedObjectiveIds: ["obj-2"],
            hostingOrgSearchAndProfile:
              "Mesleki eğitim ağları ve önceki akreditasyon iş birlikleri.",
          },
        ],
        workPackages: [],
      });
      return;
    }

    if (actionCode === "KA122-SCH") {
      updateDraft({
        ...INITIAL_PROJECT_DRAFT,
        actionCode: "KA122-SCH",
        callYear,
        acronym: "",
        ka1ProjectType: "individual_organisation",
        hasSupportingOrganisations: false,
        title:
          "Yeşil ve Dijital Sınıflar: Öğrenci ve Öğretmen Kısa Dönemli Hareketliliği",
        titleEn:
          "Green and Digital Classrooms: Short-Term Pupil and Staff Mobility",
        durationMonths: 12,
        selectedTopics: ["Environment and climate change", "Digital skills and competences"],
        summary:
          "Öğrenci ve öğretmenlerin Avrupa'daki ev sahibi okullarda yeşil STEM uygulamaları ve işbaşı gözlem (job shadowing) yürüteceği 12 aylık kısa dönemli öğrenme hareketliliği projesi.",
        partners: [
          {
            id: "p-tr",
            orgName: profile.institutionName,
            oid: profile.oid,
            countryIso2: profile.countryIso2,
            city: profile.city,
            role: "applicant_coordinator",
            assignedResponsibility:
              "Başvuru sahibi kurum: Katılımcı seçimi, hazırlık, sözleşmeler ve okul içi yaygınlaştırma.",
          },
        ],
        mobilityFlows: [
          {
            id: "flow-sch-grp",
            flowCode: "GRP-01",
            activityType: "group_mobility_learners",
            destinationCountryIso2: "IT",
            participantsCount: 14,
            durationDays: 5,
            travelDays: 2,
            accompanyingPersonsCount: 2,
            accompanyingDurationDays: 5,
            fewerOpportunitiesCount: 3,
            blendedMobility: false,
            greenTravel: true,
            nonTeachingStaffCount: 0,
            travelDistanceBandId: "500-1999",
            dailyIndividualRateEur: 74,
            language: "English",
            olsAvailableCount: 14,
            preparatoryVisitParticipants: 1,
            courseDaysPerParticipant: 0,
            inclusionSupportParticipantsEur: 0,
            inclusionSupportParticipantsNote: "",
            exceptionalExpensiveTravel: false,
            plannedContentAndProfiles:
              "9–11. sınıf öğrencilerinden 14 öğrenci ve 2 refakatçi öğretmen İtalya'daki ev sahibi okulda sıfır atık STEM atölyelerine katılacaktır.",
            expectedLearningOutcomes:
              "İklim veri okuryazarlığı, İngilizce akran iletişimi ve takım çalışması.",
            learningOutcomesEvaluation:
              "Ön-son anket, öğrenci portfolyosu ve Europass belgesi.",
            linkedObjectiveIds: ["obj-1"],
            hostingOrgSearchAndProfile:
              "European School Education Platform (ESEP / eTwinning) ortak arama ağı üzerinden belirlenecektir.",
          },
          {
            id: "flow-sch-jobsh",
            flowCode: "JOBSH-01",
            activityType: "job_shadowing",
            destinationCountryIso2: "ES",
            participantsCount: 4,
            durationDays: 5,
            travelDays: 2,
            accompanyingPersonsCount: 0,
            accompanyingDurationDays: 0,
            fewerOpportunitiesCount: 0,
            blendedMobility: false,
            greenTravel: false,
            nonTeachingStaffCount: 0,
            travelDistanceBandId: "2000-2999",
            dailyIndividualRateEur: 128,
            language: "English",
            olsAvailableCount: 0,
            preparatoryVisitParticipants: 0,
            courseDaysPerParticipant: 0,
            inclusionSupportParticipantsEur: 0,
            inclusionSupportParticipantsNote: "",
            exceptionalExpensiveTravel: false,
            plannedContentAndProfiles:
              "Fen ve bilişim branşlarından 4 öğretmen İspanya'daki ev sahibi okulda dijital ölçme ve yeşil sınıf uygulamalarını gözlemleyecektir.",
            expectedLearningOutcomes:
              "Dijital ders tasarımı, proje tabanlı öğrenme ve kapsayıcı sınıf yönetimi.",
            learningOutcomesEvaluation:
              "Gözlem günlükleri, örnek ders planı ve okul içi zümre paylaşım tutanağı.",
            linkedObjectiveIds: ["obj-2"],
            hostingOrgSearchAndProfile:
              "ESEP üzerinden akredite veya deneyimli Avrupa okulları.",
          },
        ],
        workPackages: [],
      });
      return;
    }

    if (
      actionCode === "KA210-SCH" ||
      actionCode === "KA210-ADU" ||
      actionCode === "KA210-YOU"
    ) {
      const isYouth = actionCode === "KA210-YOU";
      const isAdult = actionCode === "KA210-ADU";
      updateDraft({
        ...INITIAL_PROJECT_DRAFT,
        actionCode,
        callYear,
        acronym: isYouth ? "YOUTHVOICE" : isAdult ? "GREENADULT" : "ECOBRIDGE",
        title: isYouth
          ? "Inclusive Youth Voices: Kapsayıcı Yerel Gençlik Katılımı"
          : isAdult
            ? "GreenAdult Bridge: Yetişkin Eğitiminde Dijital ve Yeşil Akran Ortaklığı"
            : "EcoBridge Schools: İlk Adım İklim ve Dijital Akran Ortaklığı",
        durationMonths: 15,
        selectedLumpSumEur: 60000,
        mobilityFlows: [],
        partners: [
          {
            id: "p-tr",
            orgName: profile.institutionName,
            oid: profile.oid,
            countryIso2: profile.countryIso2,
            city: profile.city,
            role: "applicant_coordinator",
            assignedResponsibility:
              "Koordinatör kurum: Eşgüdüm, yerel atölyeler ve iki dilli uygulama kitapçığı hazırlığı.",
          },
          {
            id: "p-fi",
            orgName: isYouth
              ? "Kallio Nuorisoverkosto & Lukio"
              : isAdult
                ? "Helsinki Adult Learning Centre (Örnek)"
                : "Zespół Szkół Ekologicznych",
            oid: isYouth ? "E10155290" : isAdult ? "E10184329" : "E10277418",
            countryIso2: isYouth || isAdult ? "FI" : "PL",
            city: isYouth || isAdult ? "Helsinki" : "Kraków",
            role: "full_partner",
            assignedResponsibility:
              "Tam ortak: Kapsayıcı akran öğrenmesi modülü, ortak çalışma ziyareti ev sahipliği ve yaygınlaştırma.",
          },
        ],
        workPackages: [
          {
            id: "act-1",
            code: "A1",
            title: "Proje Koordinasyonu ve Başlangıç Çalıştayı",
            leadCountryIso2: "TR",
            startMonth: 1,
            endMonth: 15,
            indicators:
              "Aylık çevrimiçi eşgüdüm kayıtları ve kalite öz değerlendirme formu.",
            allocatedSharePercent: 20,
          },
          {
            id: "act-2",
            code: "A2",
            title: "Ortak Uygulama Atölyeleri ve İyi Uygulama Değişimi",
            leadCountryIso2: isYouth || isAdult ? "FI" : "PL",
            startMonth: 3,
            endMonth: 12,
            indicators:
              "2 ulusötesi atölye, 4 yerel uygulama etkinliği, en az 60 doğrudan katılımcı.",
            allocatedSharePercent: 55,
          },
          {
            id: "act-3",
            code: "A3",
            title: "Açık Erişimli Uygulama Rehberi ve Yerel Paylaşım Günü",
            leadCountryIso2: "TR",
            startMonth: 11,
            endMonth: 15,
            indicators:
              "Dijital uygulama rehberi (TR/EN) ve 2 yerel yaygınlaştırma buluşması.",
            allocatedSharePercent: 25,
          },
        ],
      });
      return;
    }

    updateDraft({
      ...INITIAL_PROJECT_DRAFT,
      callYear,
      actionCode: "KA220-SCH",
    });
  };

  const duplicateDraft = () => {
    const copyId = `draft-copy-${Date.now()}`;
    const baseTitle = draft.title.replace(/\s*\(Kopya\)$/i, "");
    const copyTitle = `${baseTitle} (Kopya)`;
    updateDraft({
      id: copyId,
      title: copyTitle,
    });
    const snap: DraftVersionSnapshot = {
      id: `v-${Date.now()}`,
      versionLabel: `v1.0 · Kopya (${copyId.slice(-4)})`,
      author: `${profile.coordinatorName} (${profile.countryIso2})`,
      createdAt: new Date().toLocaleTimeString("tr-TR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      note: `"${draft.title}" taslağından yeni kimlik ve bağımsız sürümle kopyalandı.`,
      actionCode: draft.actionCode,
      callYear: draft.callYear,
    };
    setVersions([snap]);
  };

  const archiveAndResetDraft = () => {
    saveVersionSnapshot(`Arşivlendi: ${draft.title}`);
    resetDraftToTemplate(draft.actionCode, draft.callYear);
  };

  const clearDraftToBlank = (actionCode: ActionCode, callYear: CallYear) => {
    const emptyBase = createEmptyDraftDefaults();
    const spec = getActionRuleSpec(actionCode, callYear);
    const isKa1 = isKa1MobilityAction(actionCode);
    const blankDraft: ProjectPreparationDraft = {
      ...INITIAL_PROJECT_DRAFT,
      ...emptyBase,
      id: `draft-blank-${Date.now()}`,
      actionCode,
      callYear,
      callRound: "R1",
      title: "",
      titleEn: "",
      acronym: "",
      applicationLanguage: locale.toUpperCase(),
      nationalAgencyCode: "TR01",
      startDate: `${callYear}-06-01`,
      durationMonths: spec.durationMonths.min,
      priorityTheme: "",
      secondaryPriority: "",
      targetAgeGroup: "",
      summary: "",
      summaryEn: "",
      needsAnalysis: "",
      evidenceBaseline: "",
      participantProfile: "",
      barriersAndInclusion: "",
      consultedStakeholders: "",
      priorityAlignment: "",
      europeanAddedValue: "",
      objectives: "",
      smartIndicators: "",
      cooperationGovernance: "",
      activitiesAndMethodology: "",
      budgetJustification: "",
      specialCostsAndInclusionSupport: "",
      applicantProfileAndExperience: "",
      disseminationPlan: "",
      evaluationRecognition: "",
      sustainabilityPlan: "",
      riskMitigation: "",
      safeguardingAndDataProtection: "",
      greenAndDigitalPractices: "",
      supportingOrganisationsNote: "",
      hasSupportingOrganisations: false,
      accreditationCode: "",
      selectedTopics: [],
      objectiveItems: [],
      mobilityFlows: [],
      exceptionalCosts: [],
      partners: isKa1
        ? [
            {
              id: "p-applicant-blank",
              orgName: "",
              oid: "",
              countryIso2: profile.countryIso2 || "TR",
              city: "",
              role: "applicant_coordinator",
              assignedResponsibility: "",
            },
          ]
        : [],
      workPackages: [],
      qualityStandardsReadConfirmed: false,
      qualityStandardsEvaluationAgreed: false,
      backgroundProfile: {
        ...emptyBase.backgroundProfile,
      },
      summaryParts: {
        backgroundTr: "",
        backgroundEn: "",
        objectivesTr: "",
        objectivesEn: "",
        resultsTr: "",
        resultsEn: "",
      },
      followUp: {
        basicPrinciplesContribution: "",
        projectTeamAndDivisionOfTasks: "",
        integrationIntoRegularWork: "",
        shareWithinOrganisation: "",
        shareWithOtherOrgsAndPublic: "",
        publiclyAcknowledgeEuFunding: "",
      },
      applicationConditions: {
        ...emptyBase.applicationConditions,
      },
      preSubmissionChecklist: {},
      annexChecklist: {},
    };
    updateDraft(blankDraft);
  };

  const saveVersionSnapshot = (
    note: string,
    draftOverride?: ProjectPreparationDraft
  ) => {
    const sourceDraft = draftOverride ?? draft;
    const nextNum = versions.length + 1;
    const snap: DraftVersionSnapshot = {
      id: `v-${Date.now()}`,
      versionLabel: `v1.${nextNum - 1} · Kayıtlı Proje`,
      title: sourceDraft.title,
      author: `${profile.coordinatorName} (${profile.countryIso2})`,
      createdAt: new Date().toLocaleString("tr-TR", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
      note:
        note.trim() || "Taslak alanları ve tutarlılık kontrolleri güncellendi.",
      actionCode: sourceDraft.actionCode,
      callYear: sourceDraft.callYear,
      snapshotDraft: sourceDraft,
    };
    setVersions((prev) => [snap, ...prev]);

    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth && activeRoomCode) {
      void addDoc(collection(fb.db, "projects", activeRoomCode, "versions"), {
        versionLabel: snap.versionLabel,
        authorUid: authUser.uid,
        author: snap.author,
        note: snap.note,
        actionCode: snap.actionCode,
        callYear: snap.callYear,
        draftSnapshot: snap.snapshotDraft,
        createdAt: serverTimestamp(),
      }).catch((err) => {
        console.warn(
          "[ErasMoveL] Failed to save version snapshot to Firestore:",
          err
        );
      });
    }
  };

  const restoreVersionSnapshot = (versionId: string): boolean => {
    const target = versions.find((v) => v.id === versionId);
    if (!target) return false;
    if (target.snapshotDraft) {
      updateDraft(normalizeProjectDraft(target.snapshotDraft, INITIAL_PROJECT_DRAFT));
      return true;
    }
    resetDraftToTemplate(target.actionCode, target.callYear);
    if (target.title) {
      updateDraft({ title: target.title });
    }
    return true;
  };

  const toggleTask = (taskId: string) => {
    setTasks((prev) => {
      const next = prev.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      );
      channelRef.current?.postMessage({ type: "TASKS_SYNC", payload: next });
      return next;
    });
  };

  const addTask = (
    title: string,
    assignee: string,
    countryIso2: string,
    dueLabel: string
  ) => {
    if (!title.trim()) return;
    setTasks((prev) => {
      const next = [
        ...prev,
        {
          id: `t-${Date.now()}`,
          title: title.trim(),
          assignee: assignee.trim() || profile.coordinatorName,
          countryIso2,
          dueLabel: dueLabel.trim() || "Şubat 2027",
          completed: false,
        },
      ];
      channelRef.current?.postMessage({ type: "TASKS_SYNC", payload: next });
      return next;
    });
  };

  const addComment = (sectionLabel: string, text: string) => {
    if (!text.trim()) return;
    const newComment: CollaborativeComment = {
      id: `cm-${Date.now()}`,
      author: profile.coordinatorName,
      countryIso2: profile.countryIso2,
      sectionLabel,
      text: text.trim(),
      createdAt: "Az önce",
    };
    setComments((prev) => {
      const next = [newComment, ...prev];
      channelRef.current?.postMessage({ type: "COMMENTS_SYNC", payload: next });
      return next;
    });

    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth && activeRoomCode) {
      void addDoc(collection(fb.db, "projects", activeRoomCode, "comments"), {
        authorUid: authUser.uid,
        author: newComment.author,
        countryIso2: newComment.countryIso2,
        sectionLabel,
        text: newComment.text,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  const acceptColleagueInvite = (id: string) => {
    setColleagues((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, relationStatus: "connected" } : c
      )
    );
    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth && !id.startsWith("c-")) {
      void updateDoc(doc(fb.db, "friendships", id), {
        status: "accepted",
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  const declineOrRemoveColleague = (id: string) => {
    const target = colleagues.find((c) => c.id === id);
    removedColleagueIdsRef.current.add(id);
    setColleagues((prev) => prev.filter((c) => c.id !== id));
    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth && !id.startsWith("c-")) {
      if (target?.relationStatus === "pending_incoming") {
        void updateDoc(doc(fb.db, "friendships", id), {
          status: "declined",
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          console.warn("[ErasMoveL] Failed to decline friendship invite:", err);
        });
      } else {
        void deleteDoc(doc(fb.db, "friendships", id)).catch((err) => {
          console.warn("[ErasMoveL] Failed to delete friendship:", err);
        });
      }
    }
  };

  const inviteColleague = (
    name: string,
    institution: string,
    countryIso2: string,
    city: string
  ): { ok: boolean; reason?: string } => {
    const cleanName = name.trim();
    const cleanOrg = institution.trim();
    if (!cleanName || !cleanOrg) {
      return { ok: false, reason: "Ad ve kurum adı zorunludur." };
    }
    const duplicate = colleagues.some(
      (c) =>
        c.name.toLowerCase() === cleanName.toLowerCase() &&
        c.institution.toLowerCase() === cleanOrg.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        reason: `${cleanName} (${cleanOrg}) için zaten aktif bir bağlantı veya bekleyen davet mevcut.`,
      };
    }
    setColleagues((prev) => [
      {
        id: `c-${Date.now()}`,
        name: cleanName,
        institution: cleanOrg,
        countryIso2,
        city: city.trim() || "Avrupa",
        roleTitle: "Erasmus+ İrtibat Kişisi",
        availability: "ready",
        relationStatus: "pending_outgoing",
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const inviteDirectoryUser = async (
    target: DirectoryUserProfile
  ): Promise<{ ok: boolean; reason?: string }> => {
    const cleanName = target.displayName.trim();
    if (!cleanName) return { ok: false, reason: "Geçersiz kullanıcı." };

    const duplicate = colleagues.some(
      (c) =>
        (c.peerUid && c.peerUid === target.uid) ||
        (c.name.toLowerCase() === cleanName.toLowerCase() &&
          c.institution.toLowerCase() === target.institutionName.toLowerCase())
    );
    if (duplicate) {
      return {
        ok: false,
        reason: `${cleanName} ile zaten aktif bir bağlantınız veya bekleyen isteğiniz var.`,
      };
    }

    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth) {
      const sortedPair = [authUser.uid, target.uid].sort();
      const pairDocId = `${sortedPair[0]}__${sortedPair[1]}`;
      try {
        await setDoc(doc(fb.db, "friendships", pairDocId), {
          users: sortedPair,
          requesterUid: authUser.uid,
          recipientUid: target.uid,
          status: "pending",
          requesterName: profile.coordinatorName || authUser.displayName || "Koordinatör",
          requesterOrg: profile.institutionName || "Ortak Kurum",
          requesterCountry: (profile.countryIso2 || "TR").toUpperCase(),
          recipientName: cleanName,
          recipientOrg: target.institutionName || "Ortak Kurum",
          recipientCountry: (target.countryIso2 || "TR").toUpperCase(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (err) {
        console.warn("[ErasMoveL] Failed to create friendship request:", err);
        return {
          ok: false,
          reason: "Arkadaşlık isteği Firestore'a kaydedilemedi. Lütfen oturumunuzu kontrol edin.",
        };
      }
    }

    return inviteColleague(
      cleanName,
      target.institutionName,
      target.countryIso2,
      target.city || ""
    );
  };

  const startOrOpenDirectThread = async (
    friend: ColleagueConnection
  ): Promise<string> => {
    const existing = threads.find(
      (t) =>
        t.type === "direct" &&
        (t.title.toLowerCase().includes(friend.name.toLowerCase()) ||
          (friend.peerUid && t.id.includes(friend.peerUid)))
    );
    if (existing) return existing.id;

    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth && friend.peerUid) {
      const sortedPair = [authUser.uid, friend.peerUid].sort();
      const convId = `dm_${sortedPair[0]}_${sortedPair[1]}`;
      const convRef = doc(fb.db, "conversations", convId);
      try {
        const existingSnap = await getDoc(convRef);
        if (!existingSnap.exists()) {
          await setDoc(convRef, {
            participantUids: sortedPair,
            title: friend.name,
            type: "direct",
            participantsLabel: `${friend.institution} (${friend.countryIso2})`,
            createdBy: authUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setThreads((prev) =>
          prev.some((t) => t.id === convId)
            ? prev
            : [
                {
                  id: convId,
                  title: friend.name,
                  type: "direct",
                  participantsLabel: `${friend.institution} (${friend.countryIso2})`,
                  unreadCount: 0,
                  messages: [],
                },
                ...prev,
              ]
        );
        return convId;
      } catch {
        // Fallback to local thread below
      }
    }

    const localId = `dm-local-${friend.id}`;
    setThreads((prev) =>
      prev.some((t) => t.id === localId)
        ? prev
        : [
            {
              id: localId,
              title: friend.name,
              type: "direct",
              participantsLabel: `${friend.institution} (${friend.countryIso2})`,
              unreadCount: 0,
              messages: [],
            },
            ...prev,
          ]
    );
    return localId;
  };

  const startOrOpenGroupThread = async (group: {
    id: string;
    title: string;
    actionCode?: ActionCode;
    memberCount?: number;
  }): Promise<string> => {
    const existing = threads.find(
      (t) =>
        t.type === "project_group" &&
        (t.id === `grp_${group.id}` ||
          t.id === `grp-local-${group.id}` ||
          t.title.toLowerCase() === group.title.toLowerCase())
    );
    if (existing) return existing.id;

    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth) {
      const convId = `grp_${group.id}`;
      const convRef = doc(fb.db, "conversations", convId);
      try {
        const existingSnap = await getDoc(convRef);
        if (!existingSnap.exists()) {
          await setDoc(convRef, {
            participantUids: [authUser.uid],
            title: group.title,
            type: "project_group",
            actionBadge: group.actionCode || "KA122-SCH",
            participantsLabel: `${group.memberCount || 1} Üye`,
            createdBy: authUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setThreads((prev) =>
          prev.some((t) => t.id === convId)
            ? prev
            : [
                {
                  id: convId,
                  title: group.title,
                  type: "project_group",
                  actionBadge: group.actionCode,
                  participantsLabel: `${group.memberCount || 1} Üye`,
                  unreadCount: 0,
                  messages: [],
                },
                ...prev,
              ]
        );
        return convId;
      } catch {
        // Fallback to local thread below
      }
    }

    const localId = `grp-local-${group.id}`;
    setThreads((prev) =>
      prev.some((t) => t.id === localId)
        ? prev
        : [
            {
              id: localId,
              title: group.title,
              type: "project_group",
              actionBadge: group.actionCode,
              participantsLabel: `${group.memberCount || 1} Üye`,
              unreadCount: 0,
              messages: [],
            },
            ...prev,
          ]
    );
    return localId;
  };

  const sendMessageToThread = (threadId: string, text: string) => {
    if (!text.trim()) return;
    setThreads((prev) => {
      const next = prev.map((th) =>
        th.id === threadId
          ? {
              ...th,
              unreadCount: 0,
              messages: [
                ...th.messages,
                {
                  id: `m-${Date.now()}`,
                  sender: profile.coordinatorName,
                  senderCountry: profile.countryIso2,
                  timestamp: "Az önce",
                  text: text.trim(),
                },
              ],
            }
          : th
      );
      channelRef.current?.postMessage({ type: "THREADS_SYNC", payload: next });
      return next;
    });

    const fb = getFirebaseClient();
    if (
      fb &&
      authUser?.isFirebaseAuth &&
      !threadId.startsWith("th-") &&
      !threadId.startsWith("dm-local-") &&
      !threadId.startsWith("grp-local-")
    ) {
      void addDoc(collection(fb.db, "conversations", threadId, "messages"), {
        senderUid: authUser.uid,
        senderName: profile.coordinatorName,
        senderCountry: profile.countryIso2,
        text: text.trim(),
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  const markThreadRead = (threadId: string) => {
    const now = Date.now();
    threadReadsRef.current[threadId] = now;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          "erasmovel_thread_reads_v1",
          JSON.stringify(threadReadsRef.current)
        );
      } catch {
        // ignore
      }
    }
    setUnreadThreadIds((prev) => prev.filter((id) => id !== threadId));
    setThreads((prev) =>
      prev.map((th) => (th.id === threadId ? { ...th, unreadCount: 0 } : th))
    );
    const notifId = `msg-notif-${threadId}`;
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  return (
    <ErasMoveLContext.Provider
      value={{
        hydrated,
        firebaseEnabled,
        authUser,
        authLoading,
        signInGoogle,
        signOutUser,
        activeRoomCode,
        joinCollaborativeRoom,
        activeEditors,
        locale,
        selectedCountryIso2,
        setLocale,
        selectCountryLanguage,
        profile,
        updateProfile,
        announcements,
        publishAnnouncement,
        partnershipRequests,
        sendPartnershipRequest,
        draft,
        lastSavedAt,
        updateDraft,
        duplicateDraft,
        archiveAndResetDraft,
        resetDraftToTemplate,
        clearDraftToBlank,
        versions,
        saveVersionSnapshot,
        restoreVersionSnapshot,
        tasks,
        toggleTask,
        addTask,
        comments,
        addComment,
        colleagues,
        directoryUsers,
        isFreshUser,
        resetSocialForNewUser,
        acceptColleagueInvite,
        declineOrRemoveColleague,
        inviteColleague,
        inviteDirectoryUser,
        threads,
        unreadThreadIds,
        startOrOpenDirectThread,
        startOrOpenGroupThread,
        sendMessageToThread,
        markThreadRead,
        notifications,
        markAllNotificationsRead,
        markNotificationRead,
      }}
    >
      <UiDomLocalizer />
      {children}
    </ErasMoveLContext.Provider>
  );
}

export function useErasMoveL() {
  const ctx = useContext(ErasMoveLContext);
  if (!ctx) {
    throw new Error(
      "useErasMoveL yalnızca ErasMoveLProvider içinde kullanılabilir."
    );
  }
  return ctx;
}
