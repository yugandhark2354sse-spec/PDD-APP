import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== 'your-firebase-api-key' &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'your-firebase-project-id'
);

let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function loginWithGoogle() {
  if (!auth) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* variables in web/.env');
  }
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err: any) {
    if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/cancelled-popup-request') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function completeGoogleRedirect() {
  if (!auth) return null;
  return getRedirectResult(auth);
}

export async function loginWithEmail(email: string, password: string) {
  if (!auth) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* variables in web/.env');
  }
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerWithEmail(email: string, password: string) {
  if (!auth) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* variables in web/.env');
  }
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function resetPassword(email: string) {
  if (!auth) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* variables in web/.env');
  }
  return sendPasswordResetEmail(auth, email);
}

export async function logoutFirebase() {
  if (auth) {
    await signOut(auth);
  }
}

export { auth, db };
