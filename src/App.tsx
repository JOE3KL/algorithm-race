import { useEffect, useMemo, useState } from 'react';
import Panel from './components/Panel';
import { ALGORITHMS, ALGORITHM_IDS, type AlgorithmId, type Step } from './lib/algorithms';
import { MAX_SIZE, MIN_SIZE, clampSize, makeRandom, parseCustom } from './lib/data';
import { countOps } from './lib/replay';
import { useRace } from './hooks/useRace';

const SPEEDS = [2, 5, 10, 20, 40, 80, 150, 300, 600, 1200];

export default function App() {
  const [data, setData] = useState<number[]>(() => makeRandom(30));
  const [mode, setMode] = useState<'single' | 'compare'>('single');
  const [algoA, setAlgoA] = useState<AlgorithmId>('bubble');
  const [algoB, setAlgoB] = useState<AlgorithmId>('quick');
  const [speed, setSpeed] = useState(5);
  const [custom, setCustom] = useState('');
  const [customError, setCustomError] = useState('');

  const ids = useMemo<AlgorithmId[]>(() => (mode === 'single' ? [algoA] : [algoA, algoB]), [mode, algoA, algoB]);
  const sameChoice = mode === 'compare' && algoA === algoB;

  const { plans, error } = useMemo(() => {
    if (sameChoice) return { plans: [], error: '' };
    try {
      const out = ids.map((id) => {
        const info = ALGORITHMS[id];
        let steps: Step[] = [];
        let best = Infinity;
        for (let r = 0; r < 5; r++) {
          const t = performance.now();
          steps = info.run(data);
          best = Math.min(best, performance.now() - t);
        }
        return { info, steps, timeMs: best };
      });
      return { plans: out, error: '' };
    } catch (e) {
      return { plans: [], error: e instanceof Error ? e.message : 'حدث خطأ غير متوقع أثناء تجهيز الخوارزمية.' };
    }
  }, [ids, data, sameChoice]);

  const stepLists = useMemo(() => plans.map((p) => p.steps), [plans]);
  const race = useRace(stepLists, SPEEDS[speed - 1]);
  const { status } = race;
  const locked = status === 'running';
  const canStart = plans.length > 0 && data.length > 0 && !error && status === 'idle';

  // Keyboard: Space = start/pause/resume, → = step, R = reset (ignored while a control is focused).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (['INPUT', 'SELECT', 'BUTTON', 'TEXTAREA'].includes(t.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (status === 'idle' || status === 'done') { if (plans.length && data.length) race.start(); }
        else if (status === 'running') race.pause();
        else race.resume();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if (status !== 'done' && plans.length) race.stepForward(); }
      else if (e.key.toLowerCase() === 'r') race.reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, plans.length, data.length, race]);

  const applyCustom = () => {
    const r = parseCustom(custom);
    if (r.ok) { setData(r.data); setCustomError(''); } else setCustomError(r.error);
  };

  const totals = status === 'done' ? plans.map((p) => ({ name: p.info.name, ...countOps(p.steps) })) : [];
  const chartMax = Math.max(1, ...totals.flatMap((t) => [t.comparisons, t.writes]));
  const statusLabel = { idle: 'جاهز', running: 'قيد التشغيل', paused: 'متوقف مؤقتًا', done: 'اكتمل' }[status];

  return (
    <main>
      <header>
        <h1>Algorithm Race <small>سباق خوارزميات الفرز</small></h1>
        <p>شغّل خوارزميات الفرز على نفس البيانات، وقارن عدد المقارنات والكتابات خطوة بخطوة.</p>
      </header>

      <section className="controls" aria-label="أدوات التحكم">
        <div className="row">
          <fieldset>
            <legend>الوضع</legend>
            <label><input type="radio" name="mode" checked={mode === 'single'} disabled={locked} onChange={() => setMode('single')} /> خوارزمية واحدة</label>
            <label><input type="radio" name="mode" checked={mode === 'compare'} disabled={locked} onChange={() => setMode('compare')} /> مقارنة جنبًا إلى جنب</label>
          </fieldset>
          <label>الخوارزمية {mode === 'compare' ? 'الأولى' : ''}
            <select value={algoA} disabled={locked} onChange={(e) => setAlgoA(e.target.value as AlgorithmId)}>
              {ALGORITHM_IDS.map((id) => <option key={id} value={id}>{ALGORITHMS[id].name} — {ALGORITHMS[id].arabic}</option>)}
            </select>
          </label>
          {mode === 'compare' && (
            <label>الخوارزمية الثانية
              <select value={algoB} disabled={locked} onChange={(e) => setAlgoB(e.target.value as AlgorithmId)}>
                {ALGORITHM_IDS.map((id) => <option key={id} value={id}>{ALGORITHMS[id].name} — {ALGORITHMS[id].arabic}</option>)}
              </select>
            </label>
          )}
        </div>
        {sameChoice && <p role="alert" className="bad">اختر خوارزميتين مختلفتين للمقارنة.</p>}
        {error && <p role="alert" className="bad">خطأ: {error}</p>}

        <div className="row">
          <button disabled={locked} onClick={() => setData(makeRandom(data.length))}>أرقام عشوائية</button>
          <button disabled={locked} onClick={() => setData((d) => [...d].sort((a, b) => a - b))}>ترتيب تصاعدي</button>
          <button disabled={locked} onClick={() => setData((d) => [...d].sort((a, b) => b - a))}>ترتيب تنازلي</button>
          <label>الحجم: {data.length}
            <input type="range" min={MIN_SIZE} max={MAX_SIZE} value={clampSize(data.length)} disabled={locked}
              onChange={(e) => setData(makeRandom(Number(e.target.value)))} />
          </label>
          <label>السرعة: ≈ {SPEEDS[speed - 1]} خطوة/ث
            <input type="range" min={1} max={SPEEDS.length} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
          </label>
        </div>

        <div className="row">
          <label>بياناتك الخاصة (أرقام مفصولة بفواصل)
            <input type="text" inputMode="numeric" value={custom} disabled={locked} placeholder="مثال: 8, 3, 5, 1"
              aria-invalid={!!customError} onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') applyCustom(); }} />
          </label>
          <button disabled={locked} onClick={applyCustom}>تطبيق</button>
          {customError && <span role="alert" className="bad">{customError}</span>}
        </div>

        <div className="row actions">
          <button className="primary" disabled={!canStart && status !== 'done'} onClick={race.start} aria-keyshortcuts="Space">بدء</button>
          <button disabled={status !== 'running'} onClick={race.pause}>إيقاف مؤقت</button>
          <button disabled={status !== 'paused'} onClick={race.resume}>استكمال</button>
          <button disabled={status === 'done' || plans.length === 0 || data.length === 0} onClick={race.stepForward} aria-keyshortcuts="ArrowRight">خطوة للأمام</button>
          <button disabled={status === 'idle'} onClick={race.reset} aria-keyshortcuts="R">إعادة ضبط</button>
          <span className="status" role="status">الحالة: {statusLabel}</span>
        </div>
        <p className="hint">{locked ? 'تغيير البيانات والخوارزميات معطّل أثناء التشغيل؛ أوقف مؤقتًا أولًا. تغييرها بعد ذلك يعيد الضبط.' : 'اختصارات: مسافة = بدء/إيقاف/استكمال، ← أو → = خطوة، R = إعادة ضبط.'}</p>
      </section>

      <section className="legend" aria-label="دليل الألوان والأنماط">
        <span><i className="sw compare" /> مقارنة (خطوط مائلة)</span>
        <span><i className="sw swap" /> تبديل (مربعات)</span>
        <span><i className="sw write" /> كتابة (نقاط)</span>
        <span><i className="sw sorted" /> مرتّب نهائيًا (✓ لون ثابت)</span>
        <span><i className="sw idle" /> لم يُعالج بعد</span>
      </section>

      <div className={`panels ${plans.length > 1 ? 'two' : ''}`}>
        {plans.map((p, k) => (
          <Panel key={p.info.id} info={p.info} initial={data} steps={p.steps} position={race.positions[k] ?? 0} timeMs={p.timeMs} />
        ))}
      </div>

      {totals.length > 0 && (
        <section className="chart" aria-label="مقارنة عدد العمليات">
          <h2>مقارنة العمليات بعد الاكتمال</h2>
          {totals.map((t) => (
            <div key={t.name} className="chart-row">
              <strong>{t.name}</strong>
              {([['المقارنات', t.comparisons, 'c'], ['الكتابات', t.writes, 'w']] as const).map(([label, v, cls]) => (
                <div key={label} className="bar-line">
                  <span>{label}</span>
                  <div className="track"><div className={`fill ${cls}`} style={{ width: `${(v / chartMax) * 100}%` }} /></div>
                  <span dir="ltr">{v}</span>
                </div>
              ))}
            </div>
          ))}
          {totals.length === 2 && (
            <p>{totals[0].name}: {totals[0].comparisons} مقارنة و{totals[0].writes} كتابة، مقابل {totals[1].name}: {totals[1].comparisons} مقارنة و{totals[1].writes} كتابة، على نفس {data.length} عنصرًا.</p>
          )}
        </section>
      )}

      <section className="explain">
        <h2>كيف تُحتسب المقاييس؟</h2>
        <ul>
          <li><strong>المقارنة:</strong> كل مرة تقارن الخوارزمية بين قيمتين (وهي خطوة «مقارنة» واحدة).</li>
          <li><strong>الكتابة:</strong> كل إسناد قيمة إلى موضع في المصفوفة. التبديل = كتابتان، وكتابة Merge Sort = كتابة واحدة. نسخ المصفوفة المساعدة في Merge لا يُحسب.</li>
          <li><strong>الزمن:</strong> أفضل 5 تشغيلات للخوارزمية بدون رسم، ويتأثر بالجهاز والمتصفح؛ لذا عدد العمليات هو الأنسب للمقارنة التعليمية.</li>
        </ul>
      </section>
    </main>
  );
}
