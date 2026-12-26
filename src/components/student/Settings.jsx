import { useState } from 'react';
import { Link } from 'react-router-dom';
import { call, supabase } from '../../lib/supabase';

const field = 'mt-1 block min-h-13 w-full rounded-2xl border-2 border-edge bg-white px-4';

const Settings = ({ student, onChange }) => {
  const [form, setForm] = useState({
    name: student.name, branch: student.branch, batch: student.batch ?? '', bio: student.bio, isPublic: student.isPublic,
  });
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await call('save_profile', {
        p_name: form.name, p_branch: form.branch, p_batch: form.batch ? Number(form.batch) : null, p_bio: form.bio, p_public: form.isPublic,
      });
      await onChange();
      setMessage('Profile saved.');
    } catch (err) {
      setMessage(err.message);
    }
    setBusy(false);
  };

  const remove = async () => {
    if (!window.confirm('Delete your profile, projects, badges and test scores? This cannot be undone.')) return;
    try {
      await call('delete_my_account');
      await supabase.auth.signOut({ scope: 'local' });
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <>
      <h2 className="h2">Your details</h2>
      <p className="mt-3 text-muted">Signed in as {student.email}. Your email is never shown to others.</p>
      <form onSubmit={save} className="mt-8 grid max-w-4xl gap-5 md:grid-cols-3">
        <label className="font-semibold">Name<input required maxLength={60} autoComplete="name" value={form.name} onChange={set('name')} className={field} /></label>
        <label className="font-semibold">Branch<input maxLength={40} placeholder="CSE" value={form.branch} onChange={set('branch')} className={field} /></label>
        <label className="font-semibold">Graduation year<input type="number" min={2015} max={2100} value={form.batch} onChange={set('batch')} className={field} /></label>
        <label className="font-semibold md:col-span-3">About you, in a sentence or two
          <textarea maxLength={200} rows={2} value={form.bio} onChange={set('bio')} className={`${field} py-3`} />
        </label>
        <label className="flex items-start gap-3 md:col-span-3">
          <input type="checkbox" checked={form.isPublic} onChange={set('isPublic')} className="mt-1 h-5 w-5 shrink-0 accent-cobalt" />
          <span>
            <strong>Show my profile to everyone.</strong> Anyone on the internet can see your name, branch, year, GitHub, projects and best test scores.
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-4 md:col-span-3">
          <button className="btn btn-main" disabled={busy}>Save details</button>
          {student.isPublic && <Link to={`/students/${student.handle}`} className="link">See my public page</Link>}
          <p role="status">{message}</p>
        </div>
      </form>
      <div className="mt-12 flex flex-wrap gap-x-8 border-t border-line pt-4">
        <button type="button" className="link" onClick={() => supabase.auth.signOut({ scope: 'local' })}>Sign out</button>
        <button type="button" className="link font-normal text-muted" onClick={remove}>Delete my profile</button>
      </div>
    </>
  );
};

export default Settings;
