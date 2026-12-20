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
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { ActionCode, CallYear } from "@/lib/erasmus/rules";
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
  acceptColleagueInvite: (id: string) => void;
  declineOrRemoveColleague: (id: string) => void;
  inviteColleague: (
    name: string,
    institution: string,
    countryIso2: string,
    city: string
  ) => { ok: boolean; reason?: string };
  threads: ConversationThread[];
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

const INITIAL_COMMENTS: CollaborativeComment[] = [
  {
    id: "cm-1",
    author: "Marco Rossi",
    countryIso2: "IT",
    sectionLabel: "WP2 · Metodoloji",
    text: "Bologna laboratuvar testlerinde 12 öğrenci grupları en verimli sonucu verdi; göstergeyi en az 120 öğrenci olarak koruyalım.",
    createdAt: "Bugün 09:42",
  },
  {
    id: "cm-2",
    author: "Elena Puig",
    countryIso2: "ES",
    sectionLabel: "Bütçe Dağılımı",
    text: "120.000 EUR götürü hibe paketinde WP1 yönetim payının %15'te kalması değerlendirme ölçütleri açısından çok dengeli.",
    createdAt: "Bugün 10:18",
  },
];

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
  const [colleagues, setColleagues] =
    useState<ColleagueConnection[]>(INITIAL_COLLEAGUES);
  const [threads, setThreads] = useState<ConversationThread[]>(INITIAL_THREADS);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
        if (parsed.comments) setComments(parsed.comments);
        if (parsed.colleagues) setColleagues(parsed.colleagues);
        if (parsed.threads) setThreads(parsed.threads);
        if (parsed.notifications) setNotifications(parsed.notifications);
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
        } else if (msg.type === "COMMENTS_SYNC" && msg.payload) {
          setComments(msg.payload);
        } else if (msg.type === "TASKS_SYNC" && msg.payload) {
          setTasks(msg.payload);
        }
      };
      return () => {
        bc.close();
        channelRef.current = null;
      };
    }
  }, []);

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
          await setDoc(
            doc(fb.db, "users", user.uid),
            {
              uid: user.uid,
              displayName: user.displayName || "Koordinatör",
              email: user.email || "",
              photoURL: user.photoURL || "",
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch {
          // Firestore kuralları henüz deploy edilmemişse uygulamayı kırma
        }
      } else {
        setAuthUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsub();
  }, []);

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

    // 3b. Gerçek Zamanlı Ortak Proje Odası (projects/{activeRoomCode})
    let unsubProject: (() => void) | null = null;
    if (authUser?.isFirebaseAuth && activeRoomCode) {
      unsubProject = onSnapshot(
        doc(fb.db, "projects", activeRoomCode),
        (docSnap) => {
          if (!docSnap.exists()) return;
          const data = docSnap.data();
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
        () => {}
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
          if (snap.empty) return;
          const mapped: ColleagueConnection[] = snap.docs.map((d) => {
            const data = d.data();
            const isRequester = data.requesterUid === authUser.uid;
            return {
              id: d.id,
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
          setColleagues([...mapped, ...INITIAL_COLLEAGUES]);
        },
        () => {}
      );
    }

    return () => {
      unsubAnn();
      if (unsubProject) unsubProject();
      if (unsubFriends) unsubFriends();
    };
  }, [authUser, activeRoomCode]);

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
        void setDoc(
          doc(fb.db, "projects", cleaned),
          {
            ownerUid: authUser.uid,
            memberUids: arrayUnion(authUser.uid),
            title: draft.title,
            actionCode: draft.actionCode,
            callYear: draft.callYear,
            durationMonths: draft.durationMonths,
            draft,
            updatedByUid: authUser.uid,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {});
      }
    },
    [authUser, draft]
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
      }).catch(() => {});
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
          void setDoc(
            doc(fb.db, "projects", activeRoomCode),
            {
              ownerUid: authUser.uid,
              memberUids: arrayUnion(authUser.uid),
              title: next.title,
              actionCode: next.actionCode,
              callYear: next.callYear,
              durationMonths: next.durationMonths,
              draft: next,
              activeEditors: {
                [authUser.uid]: {
                  uid: authUser.uid,
                  name: profile.coordinatorName,
                  countryIso2: profile.countryIso2,
                  section: "Proje Düzenleme",
                  lastActiveIso: new Date().toISOString(),
                },
              },
              updatedByUid: authUser.uid,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          ).catch(() => {});
        }, 450);
      }
      return next;
    });
  };

  const resetDraftToTemplate = (actionCode: ActionCode, callYear: CallYear) => {
    if (actionCode === "KA121-VET") {
      updateDraft({
        ...INITIAL_PROJECT_DRAFT,
        actionCode: "KA121-VET",
        callYear,
        accreditationCode: "[Kullanıcı Doğrulaması Gerekli: KA120-VET Akreditasyon Numaranız]",
        title:
          "EuroSkills VET: Yeşil Enerji ve Dijital Üretim Akredite Staj Programı",
        titleEn:
          "EuroSkills VET: Accredited Learner & Staff Mobility in Green Energy",
        acronym: "EUROSKILLSVET",
        durationMonths: 15,
        targetAgeGroup: "16–19 Yaş Meslek Lisesi Öğrenicileri ve Alan Öğretmenleri",
        summary: `${profile.institutionName} (${profile.countryIso2}) akredite KA120-VET Erasmus Planı doğrultusunda mesleki eğitim öğrencilerinin Avrupa işletmelerinde kısa dönem ve ErasmusPro stajları ile teknik öğretmenlerin işbaşı gözlem faaliyetlerini içeren 15 aylık birim maliyetli hareketlilik projesi.`,
        summaryEn:
          "Annual accredited VET mobility grant request implementing short-term and ErasmusPro work-based placements alongside VET staff job shadowing aligned with the approved Erasmus Plan.",
        needsAnalysis:
          "Bölgesel sanayi ve okul öz değerlendirme taramasına göre mesleki eğitim öğrencilerimizin yenilenebilir enerji otomasyonu ve yeşil üretim standartlarında uygulamalı Avrupa işletmesi deneyimine ihtiyacı vardır.",
        objectives:
          "Onaylı Erasmus Planı hedefleri doğrultusunda 15 ayda en az 20 VET öğrencisinin işletme staj yeterliliklerini ve 6 alan öğretmeninin güncel sektör pedagojisi becerilerini belgelendirmek.",
        budgetJustification:
          "KA121-VET (2026) birim maliyet kurallarına uygun olarak mesafe bantları, yeşil seyahat, öğrenici/ErasmusPro/personel günlük bireysel destekleri ve kurumsal destek kalemleri planlanmıştır; kesin günlük oranlar Ulusal Ajans sözleşmesiyle doğrulanır.",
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
          {
            id: "p-de-host",
            orgName: "[Kullanıcı Doğrulaması Gerekli: Ev Sahibi Mesleki Kurum / İşletme (DE)]",
            oid: "E10092741",
            countryIso2: "DE",
            city: "Köln",
            role: "hosting_partner",
            assignedResponsibility:
              "Ev sahibi mesleki eğitim merkezi / işletme: Atölye staj mentorluğu ve işbaşı gözlem ev sahipliği.",
          },
        ],
        workPackages: [
          {
            id: "fa-1",
            code: "FA1",
            title: "VET Öğrenici Kısa Dönem & ErasmusPro Staj Hareketliliği",
            leadCountryIso2: "DE",
            startMonth: 3,
            endMonth: 12,
            indicators:
              "20 VET öğrencisi için Europass Hareketlilik Belgesi ve öğrenme çıktısı değerlendirmesi.",
            allocatedSharePercent: 70,
          },
          {
            id: "fa-2",
            code: "FA2",
            title: "Mesleki Alan Öğretmenleri İşbaşı Gözlem & Kurumsal Aktarım",
            leadCountryIso2: profile.countryIso2,
            startMonth: 4,
            endMonth: 15,
            indicators:
              "6 personel hareketliliği (mentor başına azami 2 eşzamanlı gözlem) ve atölye modül güncellemesi.",
            allocatedSharePercent: 30,
          },
        ],
      });
      return;
    }

    if (actionCode === "KA122-SCH") {
      updateDraft({
        ...INITIAL_PROJECT_DRAFT,
        actionCode: "KA122-SCH",
        callYear,
        title:
          "Yeşil ve Dijital Sınıflar: Öğrenci ve Öğretmen Kısa Dönemli Hareketliliği",
        durationMonths: 12,
        summary:
          "Atatürk Anadolu Lisesi öğrenci ve öğretmenlerinin Bologna ve Barcelona'daki ev sahibi okullarda yeşil STEM uygulamaları ve işbaşı gözlem (job shadowing) yürüteceği 12 aylık kısa dönemli öğrenme hareketliliği projesi.",
        partners: [
          {
            id: "p-tr",
            orgName: profile.institutionName,
            oid: profile.oid,
            countryIso2: profile.countryIso2,
            city: profile.city,
            role: "applicant_coordinator",
            assignedResponsibility:
              "Başvuru sahibi kurum: Katılımcı seçimi, pedagojik/dilsel hazırlık, hareketlilik sözleşmeleri ve okul içi yaygınlaştırma.",
          },
          {
            id: "p-it-host",
            orgName: "Liceo Scientifico Galileo Galilei",
            oid: "E10184320",
            countryIso2: "IT",
            city: "Bologna",
            role: "hosting_partner",
            assignedResponsibility:
              "Ev sahibi kurum 1: 12 öğrenci grup hareketliliği ve laboratuvar atölye programı.",
          },
          {
            id: "p-es-host",
            orgName: "IES Joan Miró",
            oid: "E10248912",
            countryIso2: "ES",
            city: "Barcelona",
            role: "hosting_partner",
            assignedResponsibility:
              "Ev sahibi kurum 2: Fen ve bilişim öğretmenleri için 5 günlük işbaşı gözlem (mentor başına en fazla 2 katılımcı).",
          },
        ],
        workPackages: [
          {
            id: "fa-1",
            code: "FA1",
            title: "Katılımcı Seçimi, Hazırlık ve Öğrenme Anlaşmaları",
            leadCountryIso2: "TR",
            startMonth: 1,
            endMonth: 3,
            indicators:
              "Şeffaf seçim tutanağı, OLS dil hazırlığı, %100 veli ve katılımcı bilgilendirmesi.",
            allocatedSharePercent: 20,
          },
          {
            id: "fa-2",
            code: "FA2",
            title: "Öğrenci Grup Hareketliliği ve Öğretmen İşbaşı Gözlemi",
            leadCountryIso2: "IT",
            startMonth: 4,
            endMonth: 9,
            indicators:
              "18 öğrenci + 6 personel hareketliliği, Europass Hareketlilik belgeleri.",
            allocatedSharePercent: 60,
          },
          {
            id: "fa-3",
            code: "FA3",
            title: "Öğrenme Çıktılarının Kuruma Aktarımı ve Yerel Paylaşım",
            leadCountryIso2: "TR",
            startMonth: 9,
            endMonth: 12,
            indicators:
              "Okul içi örnek ders uygulamaları, ilçe zümre paylaşım toplantısı.",
            allocatedSharePercent: 20,
          },
        ],
      });
      return;
    }

    if (actionCode === "KA210-SCH" || actionCode === "KA210-YOU") {
      const isYouth = actionCode === "KA210-YOU";
      updateDraft({
        ...INITIAL_PROJECT_DRAFT,
        actionCode,
        callYear,
        title: isYouth
          ? "Inclusive Youth Voices: Kapsayıcı Yerel Gençlik Katılımı"
          : "EcoBridge Schools: İlk Adım İklim ve Dijital Akran Ortaklığı",
        durationMonths: 15,
        selectedLumpSumEur: 60000,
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
              : "Zespół Szkół Ekologicznych",
            oid: isYouth ? "E10155290" : "E10277418",
            countryIso2: isYouth ? "FI" : "PL",
            city: isYouth ? "Helsinki" : "Kraków",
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
            leadCountryIso2: isYouth ? "FI" : "PL",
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
        ...snap,
        authorUid: authUser.uid,
        createdAt: serverTimestamp(),
      }).catch(() => {});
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
    setColleagues((prev) => prev.filter((c) => c.id !== id));
    const fb = getFirebaseClient();
    if (fb && authUser?.isFirebaseAuth && !id.startsWith("c-")) {
      void updateDoc(doc(fb.db, "friendships", id), {
        status: "declined",
        updatedAt: serverTimestamp(),
      }).catch(() => {});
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
    if (fb && authUser?.isFirebaseAuth && !threadId.startsWith("th-")) {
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
    setThreads((prev) =>
      prev.map((th) => (th.id === threadId ? { ...th, unreadCount: 0 } : th))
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
        versions,
        saveVersionSnapshot,
        restoreVersionSnapshot,
        tasks,
        toggleTask,
        addTask,
        comments,
        addComment,
        colleagues,
        acceptColleagueInvite,
        declineOrRemoveColleague,
        inviteColleague,
        threads,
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
