'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';

// Firebase web config. These NEXT_PUBLIC_* values are not secrets — Firebase
// web keys are meant to ship in client code, and access is controlled by your
// Firebase Security Rules, not by hiding the key. Set the rules accordingly.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

// Initialise once. Next.js re-executes modules across routes and hot reloads,
// so initializeApp() on its own would throw "Firebase App named '[DEFAULT]'
// already exists".
export function getFirebaseApp() {
  if (!isFirebaseConfigured()) return null;
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

// Analytics only exists in the browser. Calling getAnalytics() during server
// rendering throws, and it also fails in browsers/environments that don't
// support it (no IndexedDB, some in-app webviews), so both are guarded.
export async function initAnalytics() {
  if (typeof window === 'undefined') return null;
  const app = getFirebaseApp();
  if (!app || !firebaseConfig.measurementId) return null;
  const { getAnalytics, isSupported } = await import('firebase/analytics');
  if (!(await isSupported())) return null;
  return getAnalytics(app);
}
