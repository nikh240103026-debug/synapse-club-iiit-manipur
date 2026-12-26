import { ArrowUpRight } from 'lucide-react';
import SmartLink from './SmartLink';
import { content } from '../lib/content';

const { skills: data } = content;

const top = Math.max(...data.skills.map((s) => s.share));

/** What job ads ask for, and how a student can show each skill. */
const SkillDemand = () => (
  <>
    <ul className="grid gap-x-8 gap-y-8 md:grid-cols-3">
      {data.stats.map((s) => (
        <li key={s.value} className="border-t-2 border-ink pt-4">
          <p className="h2">{s.value}</p>
          <p className="mt-2">{s.label}</p>
          <SmartLink to={s.link} className="link text-sm font-normal text-muted">{s.source}</SmartLink>
        </li>
      ))}
    </ul>
    <ul className="mt-14">
      {data.skills.map((s) => (
        <li key={s.name} className="grid gap-x-8 gap-y-2 border-t border-line py-5 md:grid-cols-[1.1fr_1.2fr] lg:grid-cols-[1.25fr_1.2fr_15rem] lg:items-center">
          <div>
            <p className="flex justify-between gap-4 text-lg font-semibold">
              {s.name} <span className="tabular-nums">{s.share}%</span>
            </p>
            <span className="mt-2 block h-3 rounded-r bg-surface" aria-hidden="true">
              <span className="block h-full rounded-r bg-cobalt" style={{ width: `${(s.share / top) * 100}%` }} />
            </span>
          </div>
          <p className="text-muted"><span className="font-semibold text-ink">Prove it:</span> {s.proof}</p>
          <SmartLink to={s.link} className="link w-fit md:col-start-2 lg:col-start-3">{s.learn} <ArrowUpRight size={18} /></SmartLink>
        </li>
      ))}
    </ul>
    <p className="border-t border-line pt-5 text-muted">
      {data.survey.text} Source: <SmartLink to={data.survey.link} className="underline underline-offset-4">{data.survey.source}</SmartLink>.
      Figures checked {data.checked}.
    </p>
  </>
);

export default SkillDemand;
