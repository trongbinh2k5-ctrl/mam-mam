import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

let app = null;
let auth = null;
let db = null;

function resolveFirebaseConfig() {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    return JSON.parse(__firebase_config);
  }
  const env = import.meta.env;
  if (env.VITE_FIREBASE_CONFIG) {
    return JSON.parse(env.VITE_FIREBASE_CONFIG);
  }
  if (env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID) {
    return {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    };
  }
  return null;
}

try {
  const firebaseConfig = resolveFirebaseConfig();
  if (firebaseConfig) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (err) {
  console.error('Lỗi khởi tạo Firebase:', err);
}

export const appId =
  (typeof __app_id !== 'undefined' && __app_id) ||
  import.meta.env.VITE_APP_ID ||
  'to-2-ky-niem-app';

export const envGroupPin = (import.meta.env.VITE_GROUP_PIN || '').trim();
export const envAdminPassword = (import.meta.env.VITE_ADMIN_PASSWORD || '').trim();
export const isFirebaseEnabled = Boolean(auth && db);
export { app, auth, db };
