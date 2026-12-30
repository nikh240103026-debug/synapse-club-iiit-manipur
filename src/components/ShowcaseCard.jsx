import { ArrowUpRight, Github } from 'lucide-react';

/** One finished project, as visitors see it. */
const ShowcaseCard = ({ project: p }) => (
  <article className={`tile flex h-full flex-col ${p.featured ? 'bg-sun' : 'bg-surface'}`}>
    {p.image && <img src={p.image} alt={`Screenshot of ${p.title}`} loading="lazy" className="mb-6 aspect-video w-full rounded-2xl bg-line object-cover" />}
    {p.featured && <p className="mb-3 w-fit rounded-xl bg-white px-3 py-1 font-semibold">Team pick</p>}
    <h2 className="h3 text-3xl [overflow-wrap:anywhere]">{p.title}</h2>
    <p className="mt-1 font-semibold [overflow-wrap:anywhere]">By {p.makers}</p>
    <p className="mt-4 whitespace-pre-line [overflow-wrap:anywhere]">{p.about}</p>
    {p.tools && <p className="mt-4 [overflow-wrap:anywhere]"><strong>Built with</strong> {p.tools}</p>}
    <p className="mt-auto flex flex-wrap gap-x-6 pt-5">
      {p.demo && <a href={p.demo} target="_blank" rel="noopener noreferrer" className="link" aria-label={`Open the demo of ${p.title}`}>Open demo <ArrowUpRight size={18} /></a>}
      {p.repo && <a href={p.repo} target="_blank" rel="noopener noreferrer" className="link" aria-label={`${p.title} on GitHub`}><Github size={18} /> Code</a>}
    </p>
  </article>
);

export default ShowcaseCard;
