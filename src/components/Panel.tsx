import { useMemo } from 'react';
import type { AlgorithmInfo, Step } from '../lib/algorithms';
import { isCorrectSort, replay } from '../lib/replay';

interface Props {
  info: AlgorithmInfo;
  initial: readonly number[];
  steps: Step[];
  position: number;
  timeMs: number;
}

const KIND_LABEL = { compare: 'مقارنة (Compare)', swap: 'تبديل (Swap)', write: 'كتابة (Write)', sorted: 'تثبيت (Sorted)' } as const;

function describe(step: Step | null): string {
  if (!step) return 'جاهز للبدء. اضغط «بدء» أو «خطوة للأمام».';
  const pos = (n: number) => n + 1;
  switch (step.kind) {
    case 'compare': return step.leftValue !== undefined && step.rightValue !== undefined
      ? `نقارن في النسخة المساعدة القيمة ${step.leftValue} (من الموضع ${pos(step.i)}) مع القيمة ${step.rightValue} (من الموضع ${pos(step.j as number)}).`
      : `نقارن العنصر في الموضع ${pos(step.i)} مع العنصر في الموضع ${pos(step.j as number)}.`;
    case 'swap': return `نبدّل العنصرين في الموضعين ${pos(step.i)} و${pos(step.j as number)} لأن ترتيبهما خاطئ.`;
    case 'write': return `نكتب القيمة ${step.value} في الموضع ${pos(step.i)} من المصفوفة.`;
    default: return step.j === undefined || step.j === step.i
      ? `العنصر في الموضع ${pos(step.i)} أصبح في مكانه النهائي.`
      : `العناصر من الموضع ${pos(step.i)} إلى ${pos(step.j)} أصبحت مرتبة نهائيًا.`;
  }
}

export default function Panel({ info, initial, steps, position, timeMs }: Props) {
  const frame = useMemo(() => replay(initial, steps, position), [initial, steps, position]);
  const done = position >= steps.length && position > 0 || (initial.length === 0);
  const ok = done ? isCorrectSort(initial, frame.array) : null;
  const max = Math.max(1, ...frame.array);
  const a = frame.active;
  const stateOf = (idx: number): string => {
    if (a && a.kind !== 'sorted' && (idx === a.i || idx === a.j)) return a.kind;
    return frame.sorted[idx] ? 'sorted' : 'idle';
  };
  const pct = steps.length ? Math.round((position / steps.length) * 100) : 100;

  return (
    <section className="panel" aria-label={`لوحة ${info.name}`}>
      <h2>{info.name} <small>— {info.arabic}</small></h2>
      <label className="progress">
        <span>التقدم: {pct}% ({position}/{steps.length} خطوة)</span>
        <progress value={position} max={Math.max(1, steps.length)} aria-label={`تقدم ${info.name}`} />
      </label>

      {frame.array.length === 0 ? (
        <p className="empty">لا توجد بيانات للفرز.</p>
      ) : (
        <div className="bars" dir="ltr" role="img" aria-label={`أعمدة ${info.name}: ${frame.array.length} عنصرًا`}>
          {frame.array.map((v, idx) => (
            <div key={idx} className={`bar ${stateOf(idx)}`} style={{ height: `${(v / max) * 100}%` }} aria-hidden="true" />
          ))}
        </div>
      )}

      <p className="step-text" aria-live="polite">
        <strong>{a ? KIND_LABEL[a.kind] : 'الخطوة الحالية'}: </strong>{describe(a)}
      </p>
      {done && (
        <p className={ok ? 'ok' : 'bad'} role={ok ? 'status' : 'alert'}>
          {ok ? '✓ اكتمل الفرز، وتم التحقق أن المخرجات مرتبة فعلًا.' : '✗ خطأ: المخرجات غير مرتبة!'}
        </p>
      )}

      <dl className="metrics">
        <div><dt>المقارنات</dt><dd>{frame.comparisons}</dd></div>
        <div><dt>التبديلات</dt><dd>{frame.swaps}</dd></div>
        <div><dt>الكتابات</dt><dd>{frame.writes}</dd></div>
        <div title="زمن تشغيل الخوارزمية دون عرض، وهو يتأثر بالجهاز والمتصفح. للمقارنة التعليمية اعتمد على عدد العمليات.">
          <dt>الزمن المقاس ≈</dt><dd>{timeMs < 0.01 ? '<0.01' : timeMs.toFixed(2)} ms</dd>
        </div>
      </dl>

      <div className="info">
        <p>{info.summary}</p>
        <table>
          <thead><tr><th>أفضل</th><th>متوسط</th><th>أسوأ</th><th>مساحة</th></tr></thead>
          <tbody><tr dir="ltr"><td>{info.best}</td><td>{info.average}</td><td>{info.worst}</td><td>{info.space}</td></tr></tbody>
        </table>
        <h3>Pseudocode</h3>
        <ol className="pseudo" dir="ltr">
          {info.pseudocode.map((l, k) => (
            <li key={k} className={a && a.line === k ? 'hl' : ''}><code>{l}</code></li>
          ))}
        </ol>
        <h3>ماذا ألاحظ؟</h3>
        <p>{info.observe}</p>
      </div>
    </section>
  );
}
