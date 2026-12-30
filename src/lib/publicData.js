import { useCallback, useEffect, useState } from 'react';
import { hasSession } from './access';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** Calls a database function that visitors may use. */
const load = async (name) => {
  if (!url || !key) return [];
  if (hasSession()) return (await import('./supabase')).call(name);
  // Visitors do not need the sign-in code, so ask the database directly.
  const res = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: '{}',
  });
  if (!res.ok) throw new Error('This could not be loaded.');
  return res.json();
};

/** A public list from the database. `list` is null until it loads. */
export const usePublicList = (name) => {
  const [state, setState] = useState({ list: null, failed: false });
  const reload = useCallback(
    () => load(name).then(
      (list) => setState({ list, failed: false }),
      () => setState((s) => ({ ...s, failed: true })),
    ),
    [name],
  );
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
};
