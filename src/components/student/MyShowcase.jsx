import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { call } from '../../lib/supabase';

const field = 'mt-1 block min-h-13 w-full rounded-2xl border-2 border-ink bg-white px-4 font-normal';
const STATES = { pending: 'Waiting for the team', approved: 'On the showcase', declined: 'Needs a change' };

const ShowcaseForm = ({ project, name, onSent, onCancel }) => {
  const [form, setForm] = useState({
    title: project?.title ?? '', about: project?.about ?? '', makers: project?.makers ?? name,
    tools: project?.tools ?? '', repo: project?.repo ?? '', demo: project?.demo ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const send = async (e) => {
    e.preventDefault();
    if (project?.state === 'approved' && !window.confirm('Your project leaves the showcase until the team has checked the change. Send it?')) return;
    setBusy(true);
    try {
      await call('showcase_send', { p_id: project?.id ?? null, p_item: form });
      await onSent('Sent to the team. You get a message here once they decide.');
    } catch (err) {
      setMessage(err.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={send} className="mt-8 grid gap-4 border-t-2 border-ink pt-6 md:grid-cols-2">
      <h3 className="h3 md:col-span-2">{project ? `Change ${project.title}` : 'Send a finished project'}</h3>
      <label className="font-semibold">Project name<input required maxLength={80} value={form.title} onChange={set('title')} className={field} /></label>
      <label className="font-semibold">Made by<input required maxLength={200} placeholder="Everyone in the team" value={form.makers} onChange={set('makers')} className={field} /></label>
      <label className="font-semibold md:col-span-2">What it does<textarea required rows={3} maxLength={600} value={form.about} onChange={set('about')} className={`${field} py-3`} /></label>
      <label className="font-semibold md:col-span-2">Built with <span className="font-normal">(optional)</span><input maxLength={120} placeholder="Python, PyTorch" value={form.tools} onChange={set('tools')} className={field} /></label>
      <label className="font-semibold">GitHub link<input maxLength={300} required={!form.demo.trim()} placeholder="github.com/you/project" value={form.repo} onChange={set('repo')} className={field} /></label>
      <label className="font-semibold">Demo link<input maxLength={300} required={!form.repo.trim()} placeholder="A website or video" value={form.demo} onChange={set('demo')} className={field} /></label>
      <p className="md:col-span-2">Add at least one link. Once approved, all of this is public, so check that everyone named agrees.</p>
      {message && <p role="alert" className="font-semibold md:col-span-2">{message}</p>}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 md:col-span-2">
        <button className="btn btn-dark" disabled={busy}>{busy ? 'Sending' : 'Send to the team'}</button>
        <button type="button" className="link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

/** The student's projects for the public showcase, and what the team said about them. */
const MyShowcase = ({ name }) => {
  const [mine, setMine] = useState(null);
  const [editing, setEditing] = useState(null); // a project, or 'new'
  const [message, setMessage] = useState(null);
  const section = useRef(null);
  const { hash } = useLocation();
  const reload = useCallback(() => call('my_showcase').then(setMine, () => {}), []);
  useEffect(() => { reload(); }, [reload]);

  // The page builds this section after the address was handled, so scroll here once it exists.
  const ready = Boolean(mine);
  useEffect(() => { if (ready && hash === '#showcase') section.current.scrollIntoView(); }, [ready, hash]);

  if (!mine) return null;
  const sent = async (text) => {
    await reload();
    setEditing(null);
    setMessage(text);
  };
  const withdraw = async (p) => {
    if (!window.confirm(`Remove ${p.title} from the showcase? This cannot be undone.`)) return;
    try {
      await call('showcase_withdraw', { p_id: p.id });
      await sent(`${p.title} was removed.`);
    } catch (e) {
      setMessage(e.message);
    }
  };
  return (
    <section ref={section} id="showcase" className="tile bg-pink">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="h2">Project showcase</h2>
          <p className="mt-3 max-w-xl text-lg">Finished something? Send it to the team, and it joins the <Link to="/showcase" className="underline underline-offset-4">public showcase</Link> once they approve it.</p>
        </div>
        {!editing && mine.length < 5 && <button type="button" className="btn btn-dark" onClick={() => { setMessage(null); setEditing('new'); }}>Send a project</button>}
      </div>
      <p role="status" className="mt-4 font-semibold empty:hidden">{message}</p>
      <ul className="mt-6 empty:hidden">
        {mine.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-ink/25 py-3">
            <span className="min-w-0 grow basis-60">
              <span className="block font-semibold [overflow-wrap:anywhere]">{p.title}</span>
              <span className="block">{STATES[p.state]}</span>
              {p.note && <span className="block whitespace-pre-line [overflow-wrap:anywhere]">The team wrote: {p.note}</span>}
            </span>
            <button type="button" className="link" aria-label={`Change ${p.title}`} onClick={() => { setMessage(null); setEditing(p); }}>Change</button>
            <button type="button" className="link" aria-label={`Remove ${p.title}`} onClick={() => withdraw(p)}>Remove</button>
          </li>
        ))}
      </ul>
      {editing && <ShowcaseForm key={editing.id ?? 'new'} project={editing === 'new' ? null : editing} name={name} onSent={sent} onCancel={() => setEditing(null)} />}
    </section>
  );
};

export default MyShowcase;
