import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Github, RefreshCw } from 'lucide-react';
import { call, connectGitHub, syncGitHub } from '../../lib/supabase';
import { Activity, Project } from './ProfileCard';
import { content } from '../../lib/content';

const { projects: ideas } = content;

const field = 'mt-1 block min-h-13 w-full rounded-2xl border-2 border-ink bg-white px-4';

/** Connect GitHub, add repositories, and follow their milestones. */
const Projects = ({ student, onChange }) => {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [form, setForm] = useState({ title: '', repo: '' });

  const run = async (work) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage((await work()) ?? null);
      await onChange();
    } catch (e) {
      setMessage(e.message);
    }
    setBusy(false);
  };

  const add = (e) => {
    e.preventDefault();
    run(async () => {
      await call('add_project', { p_title: form.title, p_repo: form.repo });
      setForm({ title: '', repo: '' });
      return (await syncGitHub()).message;
    });
  };
  const remove = (p) => {
    if (window.confirm(`Stop tracking ${p.title}? Its milestones and counted commits will be removed.`)) {
      run(async () => { await call('remove_project', { p_id: p.id }); });
    }
  };

  if (!student.github) {
    return (
      <>
        <h2 className="h2">Projects</h2>
        <p className="mt-4 max-w-2xl text-lg">
          Connect your GitHub account to start. Signing in to GitHub proves the commits are yours. We only read public information.
        </p>
        <button type="button" className="btn btn-dark mt-6" disabled={busy} onClick={() => run(connectGitHub)}><Github size={20} /> Connect GitHub</button>
        <p role="status" className="mt-4 font-semibold">{message}</p>
      </>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="h2">Projects</h2>
          <p className="mt-3">
            {student.syncedAt
              ? `Checked ${new Date(student.syncedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`
              : 'Not checked yet'}
          </p>
        </div>
        <button type="button" className="btn btn-dark" disabled={busy || !student.projects.length} onClick={() => run(async () => (await syncGitHub()).message)}>
          <RefreshCw size={18} className={busy ? 'animate-spin motion-reduce:animate-none' : ''} /> {busy ? 'Checking' : 'Check GitHub now'}
        </button>
      </div>
      <p role="status" className="mt-4 text-lg font-semibold">{message}</p>
      {student.projects.length > 0 && (
        <>
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {student.projects.map((p) => (
              <Project key={p.id} project={p}>
                <button type="button" className="link mt-auto w-fit pt-3 font-normal text-muted" disabled={busy} onClick={() => remove(p)}>Stop tracking</button>
              </Project>
            ))}
          </ul>
          <div className="mt-10"><Activity days={student.days} /></div>
        </>
      )}
      {student.projects.length < 4 && (
        <form onSubmit={add} className="mt-10 border-t-2 border-ink pt-6">
          <h3 className="h3">{student.projects.length ? 'Add another project' : 'Add your first project'}</h3>
          <p className="mt-1">
            Use a public repository. Commits count from the day you add it. Need an idea? <Link to="/resources#projects" className="underline underline-offset-4">See the project list</Link>.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <label className="font-semibold">
              Project name
              <input required maxLength={80} list="project-ideas" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={field} />
            </label>
            <label className="font-semibold">
              GitHub repository
              <input required placeholder="github.com/you/project" value={form.repo} onChange={(e) => setForm({ ...form, repo: e.target.value })} className={field} />
            </label>
            <button className="btn btn-dark" disabled={busy}>Add project</button>
          </div>
          <datalist id="project-ideas">{ideas.projects.map((p) => <option key={p.title} value={p.title} />)}</datalist>
        </form>
      )}
    </>
  );
};

export default Projects;
