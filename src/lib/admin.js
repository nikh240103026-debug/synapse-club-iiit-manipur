import { useCallback, useEffect, useState } from 'react';
import { builtIn, remember } from './content';
import { SCHEMAS, problemIn, tidy } from './contentSchema';
import { call, supabase } from './supabase';

/** Keep in step with private.all_access in supabase/schema.sql. */
export const ACCESS = {
  'students.view': 'See students and their activity',
  'students.edit': 'Edit, suspend and restore students',
  'students.delete': 'Delete student accounts',
  messages: 'Read and send messages',
  calendar: 'Change the calendar',
  attendance: 'Mark attendance and see everyone’s record',
  events: 'Run events and see who registered',
  content: 'Change website content and approve showcase projects',
  team: 'Give designations and access',
  log: 'See the activity log',
};
const EDITOR = ['students.view', 'messages', 'calendar', 'attendance', 'events', 'content'];
export const ACCESS_LEVELS = [
  { name: 'Designation only', about: 'A title on their profile. No admin panel.', access: [] },
  { name: 'Viewer', about: 'Looks, but changes nothing.', access: ['students.view'] },
  { name: 'Editor', about: 'Runs the calendar, attendance, events, website and messages.', access: EDITOR },
  { name: 'Admin', about: 'Manages students and the team too.', access: Object.keys(ACCESS) },
  { name: 'Owner', about: 'Everything, always. Can manage other owners.', access: Object.keys(ACCESS) },
];

/** Calls a database function when the component opens, and again on reload(). */
export const useLoad = (name, args) => {
  const [state, setState] = useState({ data: null, error: null });
  const key = JSON.stringify(args ?? {});
  const reload = useCallback(
    () => call(name, JSON.parse(key)).then(
      (data) => setState({ data, error: null }),
      (e) => setState((s) => ({ ...s, error: e.message })),
    ),
    [name, key],
  );
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
};

/** Runs a change, and keeps its message and whether it is still running. */
export const useAction = () => {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const run = async (work) => {
    setBusy(true);
    setMessage(null);
    let ok = true;
    try {
      setMessage((await work()) ?? null);
    } catch (e) {
      ok = false;
      setMessage(e.message);
    }
    setBusy(false);
    return ok;
  };
  return { busy, message, run };
};

/** One part of the website: what is live, its earlier versions, and publishing a new one. */
export const useContent = (key) => {
  const { data, error, reload } = useLoad('admin_content', { p_key: key });
  const live = data?.[0];
  const publish = async (next) => {
    const value = next && tidy(SCHEMAS[key], next);
    const problem = value && problemIn(key, value);
    if (problem) throw new Error(problem);
    await call('admin_save_content', { p_key: key, p_value: value, p_base: live?.version ?? 0 });
    remember(key, value);
    await reload();
  };
  return { ready: Boolean(data), value: live?.value ?? builtIn[key], versions: data ?? [], error, reload, publish };
};

/** Asks before leaving with unsaved changes, for links on the page and for closing the tab. */
export const useUnsaved = (dirty) => {
  useEffect(() => {
    if (!dirty) return undefined;
    const onClick = (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a || a.target === '_blank' || window.confirm('Leave without saving your changes?')) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onUnload = (e) => e.preventDefault();
    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [dirty]);
};

/** Saves pictures again, small enough for phones. This also drops hidden details such as where a photo was taken. */
const shrink = async (file) => {
  const LONGEST = 1920;
  if (!file.type.startsWith('image/')) return file;
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) throw new Error(`${file.name} could not be read as a picture.`);
  const scale = Math.min(1, LONGEST / Math.max(image.width, image.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  // Browsers that cannot write WebP use JPEG, or PNG where the picture may be see-through.
  const save = (type) => new Promise((resolve) => { canvas.toBlob(resolve, type, 0.85); });
  const webp = await save('image/webp');
  return webp?.type === 'image/webp' ? webp : save(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png');
};

export const upload = async (original) => {
  const file = await shrink(original);
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose a file under 10 MB.');
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[file.type];
  if (!extension) throw new Error('Choose a JPG, PNG, WebP or PDF file.');
  const files = supabase.storage.from('site');
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await files.upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw new Error(`The file could not be uploaded. ${error.message}`);
  return files.getPublicUrl(path).data.publicUrl;
};

/** Saves rows as a spreadsheet file. Cells that a spreadsheet would run as a formula are made plain text. */
export const saveCsv = (name, rows) => {
  const cell = (v) => {
    const text = `${v ?? ''}`;
    return `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
