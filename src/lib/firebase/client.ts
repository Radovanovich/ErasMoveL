import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  Auth,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile as updateFirebaseProfile,
  User,
} from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

/**
 * `.env.local` içinde gerçek Firebase proje bilgileri tanımlıysa true döner.
 * Tanımlı değilse uygulama kırılmadan yerel demo çalışma modunda (açık etiketli) devam eder.
 */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseClient(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
} | null {
  if (!isFirebaseConfigured()) return null;

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }

  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export async function signInWithGooglePopup(): Promise<User> {
  const fb = getFirebaseClient();
  if (!fb) {
    throw new Error(
      "Firebase yapılandırması (.env.local) henüz eklenmedi. Kurulum rehberine göre NEXT_PUBLIC_FIREBASE_* anahtarlarını tanımlayın."
    );
  }
  const cred = await signInWithPopup(fb.auth, createGoogleProvider());
  return cred.user;
}

export async function signInWithGoogleRedirect(): Promise<void> {
  const fb = getFirebaseClient();
  if (!fb) {
    throw new Error(
      "Firebase yapılandırması (.env.local) henüz eklenmedi. Kurulum rehberine göre NEXT_PUBLIC_FIREBASE_* anahtarlarını tanımlayın."
    );
  }
  await signInWithRedirect(fb.auth, createGoogleProvider());
}

export async function resolveGoogleRedirectResult(): Promise<User | null> {
  const fb = getFirebaseClient();
  if (!fb) return null;
  const result = await getRedirectResult(fb.auth);
  return result?.user ?? null;
}

export function extractFirebaseAuthErrorCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err && typeof err.code === "string") {
    return err.code;
  }
  if (err instanceof Error) {
    const match = err.message.match(/\((auth\/[^)]+)\)/);
    if (match?.[1]) return match[1];
  }
  return "";
}

export function formatFirebaseAuthError(err: unknown): {
  code: string;
  message: string;
  suggestRedirect: boolean;
} {
  const code = extractFirebaseAuthErrorCode(err);
  switch (code) {
    case "auth/popup-closed-by-user":
      return {
        code,
        message:
          "Google giriş penceresi tamamlanmadan kapandı. Tekrar deneyebilir veya tarayıcı popup engelini aşmak için yönlendirme ile giriş yapabilirsiniz.",
        suggestRedirect: true,
      };
    case "auth/cancelled-popup-request":
      return {
        code,
        message: "Önceki Google giriş penceresi iptal edildi. Lütfen tekrar deneyin.",
        suggestRedirect: true,
      };
    case "auth/popup-blocked":
      return {
        code,
        message: "Tarayıcı açılır pencereyi engelledi. Yönlendirme ile Google girişine geçiliyor.",
        suggestRedirect: true,
      };
    case "auth/unauthorized-domain":
      return {
        code,
        message:
          "Bu alan adı Firebase Authentication Yetkili Alan Adları listesinde tanımlı değil. Firebase Console > Authentication > Settings > Authorized domains bölümünden alan adını ekleyin.",
        suggestRedirect: false,
      };
    case "auth/network-request-failed":
      return {
        code,
        message: "Ağ bağlantısı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.",
        suggestRedirect: false,
      };
    case "auth/too-many-requests":
      return {
        code,
        message: "Çok fazla deneme yapıldı. Lütfen kısa bir süre bekleyip tekrar deneyin.",
        suggestRedirect: false,
      };
    default:
      return {
        code,
        message: err instanceof Error ? err.message : "Google ile giriş başarısız.",
        suggestRedirect: false,
      };
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const fb = getFirebaseClient();
  if (!fb) {
    throw new Error("Firebase Auth yapılandırılmamış.");
  }
  const cred = await signInWithEmailAndPassword(fb.auth, email, password);
  return cred.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const fb = getFirebaseClient();
  if (!fb) {
    throw new Error("Firebase Auth yapılandırılmamış.");
  }
  const cred = await createUserWithEmailAndPassword(fb.auth, email, password);
  if (displayName.trim()) {
    await updateFirebaseProfile(cred.user, { displayName: displayName.trim() });
  }
  return cred.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const fb = getFirebaseClient();
  if (!fb) {
    throw new Error("Firebase Auth yapılandırılmamış.");
  }
  await sendPasswordResetEmail(fb.auth, email);
}

export async function signOutFirebase(): Promise<void> {
  const fb = getFirebaseClient();
  if (!fb) return;
  await signOut(fb.auth);
}
