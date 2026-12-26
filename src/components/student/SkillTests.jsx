import { useEffect, useRef, useState } from 'react';
import { call } from '../../lib/supabase';
import { PASS, SKILLS } from '../../lib/students';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const Sheet = ({ test, onDone }) => {
  const [answers, setAnswers] = useState(() => test.questions.map(() => null));
  const [endsAt] = useState(() => Date.now() + test.secondsLeft * 1000);
  const [left, setLeft] = useState(test.secondsLeft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const heading = useRef(null);
  const sent = useRef(false);

  const submit = async () => {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    setError(null);
    try {
      onDone(await call('submit_test', { p_id: test.id, p_answers: answers }));
    } catch (e) {
      sent.current = false;
      setBusy(false);
      setError(e.message);
    }
  };
  const latest = useRef(submit);
  useEffect(() => { latest.current = submit; });

  useEffect(() => {
    heading.current.focus();
    const timer = setInterval(() => {
      const s = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(timer);
        latest.current(); // time is up: send what is there
      }
    }, 500);
    return () => clearInterval(timer);
  }, [endsAt]);

  const open = answers.filter((a) => a === null).length;
  return (
    <div>
      <div className="sticky top-20 z-10 -mx-2 flex items-center justify-between gap-4 bg-sun px-2 py-4">
        <h2 ref={heading} tabIndex={-1} className="h2 outline-none">{SKILLS.find((s) => s.id === test.skill)?.name} test</h2>
        <p className="font-display text-3xl font-bold tabular-nums" aria-label="Time left">{clock(left)}</p>
      </div>
      <ol className="mt-4 grid gap-3 lg:grid-cols-2">
        {test.questions.map((q, i) => (
          <li key={q.prompt} className="rounded-3xl bg-white p-6">
            <fieldset disabled={busy}>
              <legend className="text-lg font-semibold">{i + 1}. {q.prompt}</legend>
              <div className="mt-3 space-y-1">
                {q.options.map((o, k) => (
                  <label key={o} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${answers[i] === k ? 'bg-ink text-white' : 'hover:bg-surface'}`}>
                    <input
                      type="radio"
                      name={`q${i}`}
                      checked={answers[i] === k}
                      onChange={() => setAnswers(answers.map((a, n) => (n === i ? k : a)))}
                      className="h-5 w-5 shrink-0 accent-cobalt"
                    />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" className="btn btn-dark" disabled={busy} onClick={submit}>{busy ? 'Checking' : 'Finish test'}</button>
        <p>{open ? `${open} unanswered` : 'All answered'}</p>
        {error && <p role="alert" className="font-semibold">{error}</p>}
      </div>
    </div>
  );
};

/** Lists the tests, runs one, and reports the score. */
const SkillTests = ({ tests, nextTest, onChange }) => {
  const [test, setTest] = useState(null);
  const [message, setMessage] = useState(null);
  const [starting, setStarting] = useState(false);

  const start = async (skill) => {
    setMessage(null);
    setStarting(true);
    try {
      setTest(await call('start_test', { p_skill: skill }));
    } catch (e) {
      setMessage(e.message);
    }
    setStarting(false);
  };

  if (test) {
    return (
      <Sheet
        test={test}
        onDone={(score) => {
          setTest(null);
          setMessage(`You scored ${score}%. ${score >= PASS ? 'It now counts towards your strength.' : `You need ${PASS}% to pass. Try again in 24 hours.`}`);
          onChange();
        }}
      />
    );
  }
  return (
    <>
      <h2 className="h2">Skill tests</h2>
      <p className="mt-4 max-w-2xl text-lg">8 questions, 10 minutes, one try per skill every 24 hours. The clock starts as soon as you open a test.</p>
      <p role="status" className="mt-4 text-lg font-semibold">{message}</p>
      <ul className="mt-4">
        {SKILLS.map((s) => {
          const next = nextTest[s.id];
          const best = tests[s.id];
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-ink/25 py-4">
              <div>
                <h3 className="h3">{s.name}</h3>
                <p>{best === undefined ? 'Not taken yet' : `Best score ${best}%${best >= PASS ? ', passed' : ''}`}</p>
              </div>
              {next ? (
                <p>Opens {new Date(next).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</p>
              ) : (
                <button type="button" className="btn btn-dark" disabled={starting} onClick={() => start(s.id)} aria-label={`Start the ${s.name} test`}>
                  Start test
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
};

export default SkillTests;
