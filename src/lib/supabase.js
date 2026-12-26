import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** False until the keys are added on Vercel. The student pages then say that sign-in opens soon. */
export const configured = Boolean(url && key);
export const supabase = configured ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;

/** Calls a database function and returns its result, or throws its message. */
export const call = async (name, args) => {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
};

const back = () => `${window.location.origin}/profile`;

export const signIn = async () => {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: back(), queryParams: { hd: 'iiitmanipur.ac.in', prompt: 'select_account' } },
  });
  if (error) throw error;
};

/** The student proves they own the GitHub account by signing in to it. */
export const connectGitHub = async () => {
  const { error } = await supabase.auth.linkIdentity({ provider: 'github', options: { redirectTo: back() } });
  if (error) throw error;
};

/** Asks the server to count new commits. Returns its message. */
export const syncGitHub = async () => {
  const { data } = await supabase.auth.getSession();
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { authorization: `Bearer ${data.session?.access_token}` },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, message: body.message ?? 'Could not update your progress. Try again later.' };
};
