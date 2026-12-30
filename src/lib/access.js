import { useSyncExternalStore } from 'react';

/** What the signed-in person may do, and how many unread messages they have. */
const NOBODY = { signedIn: false, team: null, unread: 0 };
let state = NOBODY;
const listeners = new Set();
const set = (next) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useAccess = () => useSyncExternalStore(subscribe, () => state);

/** True when this browser holds a sign-in. Lets other visitors skip loading the sign-in code. */
export const hasSession = () => {
  try {
    return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k));
  } catch {
    return false;
  }
};

const rpc = async (name, args) => (await import('./supabase')).call(name, args);

export const refreshAccess = async () => {
  if (!hasSession()) {
    set(NOBODY);
    return;
  }
  try {
    set({ signedIn: true, ...(await rpc('my_access')) });
  } catch {
    set(NOBODY);
  }
};

/** Records a page opened by a signed-in student. Visitors without an account are never recorded. */
export const track = (page) => {
  if (hasSession() && !page.startsWith('/admin')) rpc('track', { p_page: page }).catch(() => {});
};

/** The signed-in student's classes, newest first. Empty for visitors, and if it cannot be loaded. */
export const loadAttendance = async () => (hasSession() ? rpc('my_attendance').catch(() => []) : []);

export const can = (team, access) => Boolean(team?.access.includes(access));
