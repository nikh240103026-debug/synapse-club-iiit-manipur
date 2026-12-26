import { useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import SmartLink from './SmartLink';
import { content } from '../lib/content';

const { papers } = content;

const TOPICS = [...new Set(papers.map((p) => p.topic))];

/** Papers by topic. Typing searches every topic at once. */
const PaperShelf = () => {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = papers.filter((p) => {
    if (!words.length) return p.topic === topic;
    const text = Object.values(p).join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  });
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h2 className="h2">Papers worth your evening</h2>
          <p className="mt-4 text-lg text-white/85">{papers.length} papers, each with one line on why it matters. All free to read.</p>
        </div>
        <label className="flex min-h-13 w-full items-center gap-3 rounded-2xl border-2 border-white/40 px-4 focus-within:border-white sm:w-72">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search papers"
            aria-label="Search papers"
            className="w-full bg-transparent py-2 outline-none placeholder:text-white/70"
          />
        </label>
      </div>
      <div className="seg seg-dark mt-8" role="group" aria-label="Paper topic">
        {TOPICS.map((t) => (
          <button key={t} type="button" aria-pressed={!words.length && t === topic} onClick={() => { setTopic(t); setQuery(''); }}>{t}</button>
        ))}
      </div>
      <ul className="mt-8 grid content-start gap-x-10 lg:min-h-[27rem] lg:grid-cols-2" aria-live="polite">
        {shown.map((p) => (
          <li key={p.link} className="border-t border-white/20">
            <SmartLink to={p.link} className="group flex h-full gap-4 py-5">
              <span className="grow">
                <span className="block text-xl font-semibold leading-snug underline-offset-4 group-hover:underline">{p.title}</span>
                <span className="mt-1 block text-white/75">{p.authors}, {p.year}</span>
                <span className="mt-2 block">{p.why}</span>
                {p.award && <span className="mt-2 block font-semibold text-sun">{p.award}</span>}
              </span>
              <ArrowUpRight className="mt-1 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
            </SmartLink>
          </li>
        ))}
        {!shown.length && <li className="border-t border-white/20 py-5">No papers match that search. Try a topic such as “agents”.</li>}
      </ul>
    </>
  );
};

export default PaperShelf;
