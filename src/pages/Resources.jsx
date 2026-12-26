import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, FileText } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import PaperShelf from '../components/PaperShelf';
import ProjectIdeas from '../components/ProjectIdeas';
import SkillDemand from '../components/SkillDemand';
import SmartLink from '../components/SmartLink';
import { hasLink } from '../lib/links';
import { content } from '../lib/content';

const { resources } = content;

/** Notes without a link are not published yet, so they stay hidden. */
const notes = resources.sessionNotes.filter((n) => hasLink(n.link));

const Note = ({ note }) => (
  <SmartLink to={note.link} className="flex gap-4 py-6 transition-colors hover:text-cobalt">
    <FileText className="mt-1 shrink-0 text-cobalt" aria-hidden="true" />
    <span className="grow">
      <span className="block text-xl font-semibold">{note.title}</span>
      <span className="mt-1 block text-muted">{[note.date, note.fileType, note.size].filter(Boolean).join(', ')}</span>
    </span>
    <Download className="mt-1 shrink-0" aria-hidden="true" />
  </SmartLink>
);

const SECTIONS = [
  ['skills', 'Skills in demand'],
  ['projects', 'Projects'],
  ['papers', 'Papers'],
  ['research', 'Research'],
  ['courses', 'Free courses'],
  ['notes', 'Session notes'],
];

/** A linked title with one line of explanation. */
const Entry = ({ item, by }) => (
  <li className="border-t border-ink/25">
    <SmartLink to={item.link} className="group flex h-full justify-between gap-4 py-4">
      <span>
        <span className="block text-lg font-semibold underline-offset-4 group-hover:underline">{item.title}</span>
        <span className="block">{by ? `${by}. ` : ''}{item.about}</span>
      </span>
      <ArrowUpRight className="mt-1 shrink-0" aria-hidden="true" />
    </SmartLink>
  </li>
);

const Research = ({ data }) => (
  <>
    <h2 className="h2">Start doing research</h2>
    <h3 className="h3 mt-10">Read a paper in three passes</h3>
    <ol className="mt-4 grid gap-x-8 gap-y-6 md:grid-cols-3">
      {data.steps.map((s) => (
        <li key={s.title} className="border-t-2 border-ink pt-4">
          <p className="text-lg font-semibold">{s.title}</p>
          <p className="mt-1">{s.text}</p>
        </li>
      ))}
    </ol>
    <SmartLink to={data.stepsSource.link} className="link mt-4">{data.stepsSource.title} <ArrowUpRight size={18} /></SmartLink>
    <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
      <div>
        <h3 className="h3">Questions a student team could take on</h3>
        <ul className="mt-4">
          {data.questions.map((q) => <li key={q} className="border-t border-ink/25 py-4 text-lg">{q}</li>)}
        </ul>
      </div>
      <div>
        <h3 className="h3">Where to follow new work</h3>
        <ul className="mt-4">{data.places.map((p) => <Entry key={p.link} item={p} />)}</ul>
      </div>
    </div>
  </>
);

const Resources = () => (
  <>
    <PageHeader title="Knowledge base" region="resources">
      What employers ask for, projects that prove it, papers that explain it, and our own session notes.
    </PageHeader>
    <nav aria-label="On this page" className="wrap pt-6">
      <ul className="flex flex-wrap gap-x-6">
        {SECTIONS.map(([id, label]) => <li key={id}><Link to={`#${id}`} className="link">{label}</Link></li>)}
      </ul>
    </nav>

    <section id="skills" className="wrap py-16 md:py-20">
      <h2 className="h2 mb-10">Skills employers ask for</h2>
      <SkillDemand />
    </section>

    <div className="space-y-3 px-2 sm:px-3">
      <section id="projects" className="tile mx-auto max-w-[86rem] bg-sky"><ProjectIdeas /></section>
      <section id="papers" className="tile mx-auto max-w-[86rem] bg-ink text-white"><PaperShelf /></section>
      <section id="research" className="tile mx-auto max-w-[86rem] bg-mint"><Research data={resources.research} /></section>
    </div>

    <section id="courses" className="wrap pt-16 md:pt-24">
      <h2 className="h2">Free courses and books</h2>
      <ul className="mt-8 grid gap-x-10 md:grid-cols-2">
        {resources.courses.map((c) => <Entry key={c.link} item={c} by={c.by} />)}
      </ul>
    </section>

    <div id="notes" className="wrap grid gap-16 py-16 md:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
      <section>
        <h2 className="h2">Session notes</h2>
        {notes.length > 0 ? (
          <ul className="mt-8">
            {notes.map((n) => <li key={n.id} className="border-t border-line"><Note note={n} /></li>)}
          </ul>
        ) : (
          <p className="mt-6 max-w-md text-lg text-muted">Downloads will be listed here once they are published. Until then, use the notes repository.</p>
        )}
      </section>
      <section>
        <h2 className="h2">External links</h2>
        <ul className="mt-8 space-y-4">
          {resources.learning.filter((r) => hasLink(r.link)).map((r) => (
            <li key={r.id}>
              <SmartLink to={r.link} className="group flex min-h-56 flex-col justify-between rounded-[2rem] bg-cobalt p-7 text-white transition-colors hover:bg-ink md:p-9">
                <span className="flex justify-between">
                  {r.type}
                  <ArrowUpRight size={30} className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                </span>
                <span>
                  <span className="h2 block">{r.title}</span>
                  <span className="mt-2 block break-all">{r.link.replace('https://', '')}</span>
                </span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  </>
);

export default Resources;
