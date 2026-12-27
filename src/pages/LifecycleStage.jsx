import { use, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Blocks } from '../components/lifecycle/Notes';
import Review from '../components/lifecycle/Review';
import StageArt from '../components/lifecycle/StageArt';
import { STAGES, stageOf } from '../lib/lifecycle';
import { useDone } from '../lib/useDone';
import NotFound from './NotFound';
import '../components/lifecycle/lifecycle.css';

const files = import.meta.glob(['../data/lifecycle/*.js']);
const loaded = {};
const notesFor = (id) => (loaded[id] ??= files[`../data/lifecycle/${id}.js`]().then((m) => m.default));

const words = (v) => (typeof v === 'string' ? v.split(/\s+/).length : v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + words(x), 0) : 0);

/** The list of steps with a thread that fills while you read. */
const Thread = ({ stage, article }) => {
  const [active, setActive] = useState(0);
  const line = useRef(null);
  const stops = [...stage.steps, { id: 'review', name: 'Before you go on' }];

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const mark = window.innerHeight * 0.35;
      const boxes = [...article.current.querySelectorAll('[data-stop]')].map((el) => el.getBoundingClientRect());
      const i = Math.max(0, boxes.findLastIndex((b) => b.top <= mark));
      const part = Math.max(0, Math.min(1, (mark - boxes[i].top) / boxes[i].height));
      const read = Math.min(1, (i + part) / (boxes.length - 1));
      line.current.style.setProperty('--read', read);
      setActive(i);
    };
    const ask = () => { frame ||= requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
    };
  }, [article, stage]);

  return (
    <nav aria-label="Steps of this stage" className="lg:sticky lg:top-28 lg:self-start">
      <ol className="relative">
        <span aria-hidden="true" className="absolute bottom-[26px] left-[18px] top-[26px] w-1 rounded-full bg-line" />
        <span ref={line} aria-hidden="true" className="lc-thread absolute bottom-[26px] left-[18px] top-[26px] w-1 rounded-full bg-cobalt max-lg:hidden" />
        {stops.map((s, i) => (
          <li key={s.id}>
            <Link to={`#${s.id}`} aria-current={active === i ? 'step' : undefined} className="group relative flex min-h-[52px] items-center gap-4">
              <span className="lc-stop flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-line font-bold max-lg:bg-ink max-lg:text-white" data-lit={i <= active}>{i < 6 ? i + 1 : <Check size={20} strokeWidth={3} />}</span>
              <span className={`leading-tight underline-offset-4 group-hover:underline ${active === i ? 'lg:font-bold' : ''}`}>{s.name}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
};

const Stage = ({ stage }) => {
  const notes = use(notesFor(stage.id));
  const article = useRef(null);
  const [done, toggle] = useDone('mldlc-done');
  const n = STAGES.indexOf(stage);
  const next = STAGES[(n + 1) % STAGES.length];
  const finished = done.includes(stage.id);

  return (
    <>
      <div className="px-2 pt-2 sm:px-3">
        <header className="mx-auto grid max-w-[86rem] items-center gap-8 rounded-[2rem] px-[clamp(1.5rem,4vw,4rem)] py-10 md:grid-cols-[1fr_minmax(12rem,22rem)]" style={{ background: stage.phase.color }}>
          <div>
            <Link to="/mldlc" className="link"><ArrowLeft size={18} /> The whole life cycle</Link>
            <h1 className="h1 mt-5">{stage.name}</h1>
            <p className="mt-5 max-w-xl text-xl leading-snug">{stage.blurb}</p>
            <p className="mt-6">Stage {n + 1} of {STAGES.length}, about {Math.max(5, Math.round(words(notes) / 190))} minutes to read</p>
          </div>
          <StageArt id={stage.id} className="mx-auto w-full max-md:max-w-56" />
        </header>
      </div>

      <div className="wrap grid gap-x-14 gap-y-12 py-12 md:py-16 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:gap-x-20">
        <Thread stage={stage} article={article} />
        <article ref={article} className="min-w-0 text-[1.12rem] leading-relaxed">
          <p className="mb-14 max-w-[46rem] font-display text-2xl font-semibold leading-snug">{notes.goal}</p>
          {stage.steps.map((s, i) => (
            <section key={s.id} id={s.id} data-stop className="pb-20">
              <h2 className="h2 mb-7 flex items-baseline gap-4"><span aria-hidden="true" className="text-cobalt">{i + 1}</span>{s.name}</h2>
              <Blocks list={notes.steps[s.id]} />
            </section>
          ))}
          <div id="review" data-stop><Review stage={stage} notes={notes} /></div>
        </article>
      </div>

      <div className="px-2 pb-3 sm:px-3">
        <div className="mx-auto grid max-w-[86rem] gap-3 md:grid-cols-[1fr_1.6fr]">
          <button type="button" aria-pressed={finished} onClick={() => toggle(stage.id)} className={`tile flex min-h-44 flex-col items-start justify-between gap-6 text-left transition-colors ${finished ? 'bg-ink text-white' : 'bg-surface hover:bg-line'}`}>
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-current"><Check size={26} strokeWidth={3} className={finished ? '' : 'invisible'} aria-hidden="true" /></span>
            <span className="h3 text-2xl">{finished ? 'Stage finished' : 'Mark this stage as finished'}</span>
          </button>
          <Link to={next.to} className="tile group flex min-h-44 items-center justify-between gap-6" style={{ background: next.phase.color }}>
            <span className="flex h-full flex-col justify-between gap-6">
              <span>{n === 11 ? 'Round again, back to stage 1' : `Next, stage ${n + 2}`}</span>
              <span className="h2 flex items-center gap-4">{next.name}<ArrowRight size={34} className="shrink-0 transition-transform group-hover:translate-x-2" aria-hidden="true" /></span>
            </span>
            <StageArt id={next.id} className="w-28 shrink-0 max-sm:hidden" />
          </Link>
        </div>
      </div>
    </>
  );
};

const LifecycleStage = () => {
  const stage = stageOf(useParams().stage);
  return stage ? <Stage key={stage.id} stage={stage} /> : <NotFound />;
};

export default LifecycleStage;
