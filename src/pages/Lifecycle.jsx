import { Link } from 'react-router-dom';
import { ArrowUpRight, Download } from 'lucide-react';
import LifecycleFlow from '../components/lifecycle/LifecycleFlow';
import SmartLink from '../components/SmartLink';
import { STAGES, stageOf } from '../lib/lifecycle';
import { useDone } from '../lib/useDone';
import '../components/lifecycle/lifecycle.css';

const COLAB = 'https://colab.research.google.com/github/nikh240103026-debug/synapse-club-iiit-manipur/blob/main/public/files/rain/rain-in-imphal.ipynb';

const BACK = [
  ['The score looks too good to be true', 'split', 'leakage', 'Something in the inputs already knows the answer.'],
  ['No model beats the baseline', 'features', null, 'The signal is missing. Build better inputs, or collect other data.'],
  ['Good on training data, poor on new data', 'tune', 'balance', 'The model has memorised. Simplify it or add data.'],
  ['One group or season does badly', 'collect', 'sampling', 'It is often thin or missing in the data.'],
  ['Good offline, poor in real use', 'deploy', 'serve', 'Compare how features are calculated in both places.'],
  ['Accurate, but nobody uses it', 'frame', 'decision', 'The prediction does not help with a real decision.'],
];

const FILES = [
  ['rain-in-imphal.ipynb', 'Notebook with all the steps'],
  ['imphal-weather.csv', '4,018 days of weather'],
  ['rain_features.py', 'Features, shared by training and service'],
  ['app.py', 'The prediction service'],
  ['test_app.py', 'Its tests'],
];

const Lifecycle = () => {
  const [done] = useDone('mldlc-done');
  const count = STAGES.filter((s) => done.includes(s.id)).length;
  return (
    <>
      <header className="wrap animate-rise pb-10 pt-8 md:pt-12">
        <h1 className="h1 max-w-[20ch]">Machine learning development life cycle</h1>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
          <p className="max-w-2xl text-xl leading-snug text-muted">
            From a vague idea to a model that people rely on: 12 stages, 72 steps. <span className="[@media(hover:none)]:hidden">Point at a step for a preview, and select it for the full notes.</span><span className="hidden [@media(hover:none)]:inline">Tap a step for a preview, and tap again for the full notes.</span>
          </p>
          {count > 0 && <p className="font-semibold">{count} of {STAGES.length} stages finished</p>}
        </div>
      </header>

      <section aria-label="The life cycle" className="px-2 sm:px-3">
        <div className="mx-auto max-w-[86rem]"><LifecycleFlow /></div>
      </section>

      <section className="wrap py-16 md:py-24">
        <h2 className="h2">A loop, not a line</h2>
        <p className="mt-4 max-w-2xl text-lg text-muted">Real projects jump back all the time. What you see tells you where to go.</p>
        <ul className="mt-8 grid gap-x-12 md:grid-cols-2">
          {BACK.map(([sign, id, step, why]) => {
            const stage = stageOf(id);
            const target = stage.steps.find((s) => s.id === step) ?? stage;
            return (
              <li key={sign} className="border-t border-line">
                <Link to={target.to} className="group flex h-full items-start justify-between gap-6 py-5">
                  <span><span className="block text-xl font-semibold">{sign}</span><span className="mt-1 block text-muted">{why}</span></span>
                  <span className="shrink-0 rounded-xl px-3 py-1.5 font-semibold group-hover:underline" style={{ background: stage.phase.color }}>{stage.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="px-2 pb-3 sm:px-3">
        <div className="tile mx-auto grid max-w-[86rem] gap-x-16 gap-y-10 bg-ink text-white lg:grid-cols-2">
          <div>
            <h2 className="h2">One question runs through every stage</h2>
            <p className="mt-6 text-xl leading-snug">Will it rain in Imphal tomorrow? The notes follow this one project from the first idea to a live service, with eleven years of weather data.</p>
            <p className="mt-4 text-lg text-white/80">The numbers and outputs in the notes come from this code. Run it, change it, break it.</p>
            <SmartLink to={COLAB} className="btn mt-8 bg-white text-ink hover:bg-sun focus-visible:outline-white">Open the notebook in Colab <ArrowUpRight size={18} /></SmartLink>
          </div>
          <div>
            <h3 className="h3">Files</h3>
            <ul className="mt-3">
              {FILES.map(([name, about]) => (
                <li key={name} className="border-t border-white/25">
                  <a href={`/files/rain/${name}`} download className="group flex items-center justify-between gap-4 py-3.5 focus-visible:outline-white">
                    <span className="min-w-0"><span className="block break-words text-lg font-semibold underline-offset-4 group-hover:underline">{name}</span><span className="block text-white/80">{about}</span></span>
                    <Download className="shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-white/75">Weather data by <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>, based on ERA5 from the Copernicus Climate Change Service, <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Columns were renamed.</p>
          </div>
        </div>
      </section>
    </>
  );
};

export default Lifecycle;
