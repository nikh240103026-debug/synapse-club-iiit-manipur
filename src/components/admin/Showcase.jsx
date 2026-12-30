import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Plus } from 'lucide-react';
import { can } from '../../lib/access';
import { useAction, useLoad } from '../../lib/admin';
import { onDay } from '../../lib/dates';
import { call } from '../../lib/supabase';
import { Field } from './Form';
import { Dialog, Tag, Title, Waiting, danger, dark, input } from './ui';

const STATES = {
  pending: { name: 'Waiting', tone: 'bg-sun', choice: 'Waiting, not public' },
  approved: { name: 'Public', tone: 'bg-mint', choice: 'Approve and show to everyone' },
  declined: { name: 'Declined', tone: 'bg-coral', choice: 'Decline with a reply' },
};
const PICTURE = { type: 'text', label: 'Picture', max: 300, upload: 'image/jpeg,image/png,image/webp', hint: 'A wide screenshot looks best.' };
const BLANK = { title: '', about: '', makers: '', tools: '', repo: '', demo: '', image: '', featured: false, state: 'approved', note: '' };

const Out = ({ href }) => (/^https:\/\//.test(href)
  ? <a href={href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1.5 text-sm font-normal underline underline-offset-4">Open this link <ExternalLink size={14} /></a>
  : null);

/** Checks a project a student sent, or adds one when `project` is null. */
const Review = ({ project, onDone, onClose }) => {
  const [form, setForm] = useState(() => (project ? Object.fromEntries(Object.keys(BLANK).map((k) => [k, project[k]])) : BLANK));
  const { busy, message, run } = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const fromStudent = Boolean(project?.userId);
  const decided = fromStudent && form.state !== project.state && form.state !== 'pending';
  const save = async (e) => {
    e.preventDefault();
    if (await run(() => call('admin_save_showcase', { p_id: project?.id ?? null, p_item: form, p_base: project?.updatedAt ?? null }))) onDone('Saved.');
  };
  const remove = async () => {
    if (window.confirm(`Delete ${project.title}? This cannot be undone${fromStudent ? ', and the student is not told' : ''}.`)
      && await run(() => call('admin_delete_showcase', { p_id: project.id }))) onDone(`${project.title} was deleted.`);
  };
  return (
    <Dialog title={project ? 'Check project' : 'Add a project'} onClose={onClose}>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {fromStudent && <p className="text-muted [overflow-wrap:anywhere] sm:col-span-2">Sent by {project.sender}, {project.email}, {onDay(project.sentAt)}</p>}
        <label className="font-semibold">Project name<input required maxLength={80} value={form.title} onChange={set('title')} className={input} /></label>
        <label className="font-semibold">Made by<input required maxLength={200} value={form.makers} onChange={set('makers')} className={input} /></label>
        <label className="font-semibold sm:col-span-2">What it does<textarea required rows={5} maxLength={600} value={form.about} onChange={set('about')} className={input} /></label>
        <label className="font-semibold sm:col-span-2">Built with <span className="font-normal text-muted">optional</span><input maxLength={120} value={form.tools} onChange={set('tools')} className={input} /></label>
        <div><label className="font-semibold">GitHub link<input maxLength={300} required={!form.demo.trim()} value={form.repo} onChange={set('repo')} className={input} /></label><Out href={form.repo} /></div>
        <div><label className="font-semibold">Demo link<input maxLength={300} required={!form.repo.trim()} value={form.demo} onChange={set('demo')} className={input} /></label><Out href={form.demo} /></div>
        <div className="sm:col-span-2"><Field schema={PICTURE} value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} /></div>
        <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" checked={form.featured} onChange={set('featured')} className="h-5 w-5 accent-cobalt" /> Team pick, shown first</label>
        <label className="font-semibold sm:col-span-2">Decision
          <select value={form.state} onChange={set('state')} className={input}>{Object.entries(STATES).filter(([id]) => project || id !== 'declined').map(([id, s]) => <option key={id} value={id}>{s.choice}</option>)}</select>
        </label>
        {fromStudent && <label className="font-semibold sm:col-span-2">Reply to the student {form.state !== 'declined' && <span className="font-normal text-muted">optional</span>}<textarea rows={2} required={form.state === 'declined'} maxLength={300} value={form.note} onChange={set('note')} className={input} /></label>}
        {decided && <p className="text-muted sm:col-span-2">The student gets your decision and reply as a message on the site.</p>}
        {message && <p role="alert" className="font-semibold sm:col-span-2">{message}</p>}
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button className={dark} disabled={busy}>{busy ? 'Saving' : 'Save'}</button>
          {project && <button type="button" className={danger} disabled={busy} onClick={remove}>Delete</button>}
        </div>
      </form>
    </Dialog>
  );
};

/** Projects waiting for a decision, then the rest. */
const Showcase = ({ team }) => {
  const { data, error, reload } = useLoad('admin_showcase');
  const [open, setOpen] = useState(null); // a project, or 'new'
  const [message, setMessage] = useState(null);
  const done = async (text) => {
    setOpen(null);
    await reload();
    setMessage(text);
  };
  const show = (what) => { setMessage(null); setOpen(what); };
  const row = (p) => (
    <li key={p.id} className="border-b border-line">
      <button type="button" onClick={() => show(p)} className="flex min-h-14 w-full flex-wrap items-center gap-x-6 gap-y-1 py-3 text-left hover:bg-surface">
        <span className="min-w-0 grow basis-60"><span className="block font-semibold [overflow-wrap:anywhere]">{p.title}</span><span className="block text-sm text-muted [overflow-wrap:anywhere]">By {p.makers}, {p.userId ? 'sent' : 'added'} {onDay(p.sentAt)}</span></span>
        {p.featured && <Tag className="bg-sky">Team pick</Tag>}
        <Tag className={STATES[p.state].tone}>{STATES[p.state].name}</Tag>
      </button>
    </li>
  );
  const waiting = data?.filter((p) => p.state === 'pending') ?? [];
  const rest = data?.filter((p) => p.state !== 'pending') ?? [];
  return (
    <>
      <Title about="Finished projects sent by students. Open the links and check the text before you approve one." actions={<button type="button" className={dark} onClick={() => show('new')}><Plus size={17} /> Add project</button>}>Showcase</Title>
      <p role="status" className="mb-4 font-semibold empty:hidden">{message}</p>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <>
          {error && <p role="alert" className="mb-4 font-semibold">{error}</p>}
          <h2 className="h3">Waiting for you</h2>
          {waiting.length ? <ul className="mt-2">{waiting.map(row)}</ul> : <p className="mt-2 text-muted">Nothing to check.</p>}
          <h2 className="h3 mt-10">Decided</h2>
          {rest.length ? <ul className="mt-2">{rest.map(row)}</ul> : <p className="mt-2 text-muted">No projects yet.</p>}
          <p className="mt-6"><Link to="/showcase" className="link">See the public page</Link>{can(team, 'messages') && <Link to="/admin/messages" className="link ml-6">Messages</Link>}</p>
        </>
      )}
      {open && <Review project={open === 'new' ? null : open} onDone={done} onClose={() => setOpen(null)} />}
    </>
  );
};

export default Showcase;
