import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { ok } from './toast.js';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  inMemoryPersistence,
  setPersistence
} from 'firebase/auth';
import { api } from './api';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
// Lazy: a missing/invalid config must show a message on the login page, not crash the whole app (blank screen).
let fbAuth;
const getFb = async () => {
  // one-app hosting: the server gives these public values, so they are not needed when the admin is built
  if (!Object.values(cfg).every(Boolean)) {
    const res = await fetch('/api/public-config').catch(() => null);
    if (res?.ok) Object.assign(cfg, (await res.json()).firebase);
  }
  if (!Object.values(cfg).every(Boolean)) throw new Error('Firebase is not configured. Fill in the four VITE_FIREBASE_ settings and restart.');
  return (fbAuth ??= getAuth(initializeApp(cfg)));
};
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = signed out
  const refresh = useCallback(() => api('/me').then(setUser).catch(() => setUser(null)), []);
  useEffect(() => {
    refresh();
    const off = () => setUser(null);
    window.addEventListener('admin:unauth', off);
    return () => window.removeEventListener('admin:unauth', off);
  }, [refresh]);

  const login = async (email, password) => {
    const fb = await getFb();

    await setPersistence(fb, inMemoryPersistence);

    const cred = await signInWithEmailAndPassword(
      fb,
      email.trim().toLowerCase(),
      password
    );

    if (!cred.user.emailVerified) {
      await signOut(fb);
      throw new Error(
        'Please verify your email address before signing in.'
      );
    }
    let res;
    for (let attempt = 0; attempt < 2; attempt++) {
      const idToken = await cred.user.getIdToken(attempt > 0); // 2nd pass: fresh token carrying the new role claim
      res = await fetch('/api/admin/auth/session', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': await csrf() },
        body: JSON.stringify({ idToken }),
      });
      if (res.status !== 202) break;
    }
    await signOut(fb);
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Sign-in failed (server answered ${res.status}). Check that the backend is running and read its terminal.`);
    await refresh();
    ok('Signed in. Welcome back!');
  };
  const logout = async () => { try { await api('/auth/logout', { method: 'POST', toast: 'You are signed out.' }); } catch { } setUser(null); };

  // Sends a Firebase password-reset email. (Was referenced in the context value + Login.jsx but never defined.)
  const resetPassword = async (email) => {
    const fb = await getFb();
    await sendPasswordResetEmail(fb, email.trim().toLowerCase());
  };
  return (
    <Ctx.Provider value={{ user, login, logout, resetPassword }}>
      {children}
    </Ctx.Provider>
  );
}
async function csrf() { return (await (await fetch('/api/admin/csrf', { credentials: 'include' })).json()).token; }