import { ArrowRight } from 'lucide-react';
import SmartLink from './SmartLink';
import { programmes, linkOf } from '../lib/programmes';

const ProgrammeList = ({ detailed = false }) => (
  <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
    {programmes.map((p) => (
      <li key={p.id} className="flex flex-col border-t-2 border-ink pb-8 pt-5">
        <h3 className="h3 text-2xl">{p.name}</h3>
        <p className={detailed ? 'mt-1 font-semibold' : 'mt-1'}>{p.tagline}</p>
        {detailed && <p className="mt-3 text-muted">{p.description}</p>}
        {p.link && (
          <SmartLink to={linkOf(p)} className="link mt-auto w-fit pt-2">
            {p.action} <ArrowRight size={18} />
          </SmartLink>
        )}
      </li>
    ))}
  </ul>
);

export default ProgrammeList;
