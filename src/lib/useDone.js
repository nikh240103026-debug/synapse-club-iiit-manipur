import { useSyncExternalStore } from 'react';

/** Small lists kept in this browser: finished stages and ticked checklist items. */
const listeners = new Set();
const cache = {};

const read = (key) => {
  if (!cache[key]) {
    try { cache[key] = JSON.parse(localStorage.getItem(key)) ?? []; } catch { cache[key] = []; }
    if (!Array.isArray(cache[key])) cache[key] = [];
  }
  return cache[key];
};

const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export const useDone = (key) => {
  const list = useSyncExternalStore(subscribe, () => read(key));
  const toggle = (id) => {
    cache[key] = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    try { localStorage.setItem(key, JSON.stringify(cache[key])); } catch { /* private mode: keep it for this visit */ }
    listeners.forEach((notify) => notify());
  };
  return [list, toggle];
};
