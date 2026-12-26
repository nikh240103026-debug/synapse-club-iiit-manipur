import { ArrowUpRight, Download, FileText } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SmartLink from '../components/SmartLink';
import resources from '../data/resources.json';
import { hasLink } from '../lib/links';

const Note = ({ note }) => {
  const ready = hasLink(note.link);
  const body = (
    <>
      <FileText className="mt-1 shrink-0 text-cobalt" aria-hidden="true" />
      <span className="grow">
        <span className="block text-xl font-semibold">{note.title}</span>
        <span className="mt-1 block text-muted">{[note.date, note.fileType, note.size].filter(Boolean).join(', ')}</span>
      </span>
      {ready && <Download className="mt-1 shrink-0" aria-hidden="true" />}
    </>
  );
  return ready ? (
    <SmartLink to={note.link} className="flex gap-4 py-6 transition-colors hover:text-cobalt">{body}</SmartLink>
  ) : (
    <div className="flex gap-4 py-6">{body}</div>
  );
};

const Resources = () => (
  <>
    <PageHeader title="Knowledge base" region="resources">
      Session notes, and the links worth keeping open while you learn.
    </PageHeader>
    <div className="wrap grid gap-16 py-16 md:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
      <section>
        <h2 className="h2">Session notes</h2>
        <ul className="mt-8">
          {resources.sessionNotes.map((n) => <li key={n.id} className="border-t border-line"><Note note={n} /></li>)}
        </ul>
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
