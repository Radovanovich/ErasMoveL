import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  Auth,
  signInWithPopup,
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

export async function signInWithGooglePopup(): Promise<User> {
  const fb = getFirebaseClient();
  if (!fb) {
    throw new Error(
      "Firebase yapılandırması (.env.local) henüz eklenmedi. Kurulum rehberine göre NEXT_PUBLIC_FIREBASE_* anahtarlarını tanımlayın."
    );
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(fb.auth, provider);
  return cred.user;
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
