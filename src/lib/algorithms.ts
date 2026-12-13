/** Pure sorting logic. Each algorithm records its work as a list of steps; the UI only replays them. */
export type StepKind = 'compare' | 'swap' | 'write' | 'sorted';
export interface Step {
  kind: StepKind;
  /** First index (for 'sorted': start of the range). */
  i: number;
  /** Second index (for 'sorted': inclusive end of the range, defaults to i). */
  j?: number;
  /** Value for 'write' steps. */
  value?: number;
  /** Snapshot of values compared in an auxiliary array (Merge Sort). */
  leftValue?: number;
  rightValue?: number;
  /** Index of the related pseudocode line. */
  line: number;
}
export type AlgorithmId = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick';
export interface AlgorithmInfo {
  id: AlgorithmId;
  name: string;
  arabic: string;
  best: string;
  average: string;
  worst: string;
  space: string;
  summary: string;
  observe: string;
  pseudocode: string[];
  run: (input: readonly number[]) => Step[];
}

const bubble = (input: readonly number[]): Step[] => {
  const a = [...input], s: Step[] = [], n = a.length;
  for (let end = n - 1; end > 0; end--) {
    let swapped = false;
    for (let j = 0; j < end; j++) {
      s.push({ kind: 'compare', i: j, j: j + 1, line: 2 });
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        s.push({ kind: 'swap', i: j, j: j + 1, line: 3 });
        swapped = true;
      }
    }
    s.push({ kind: 'sorted', i: end, line: 4 });
    if (!swapped) {
      s.push({ kind: 'sorted', i: 0, j: end - 1, line: 5 });
      return s;
    }
  }
  if (n > 0) s.push({ kind: 'sorted', i: 0, line: 4 });
  return s;
};

const selection = (input: readonly number[]): Step[] => {
  const a = [...input], s: Step[] = [], n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      s.push({ kind: 'compare', i: min, j, line: 2 });
      if (a[j] < a[min]) min = j;
    }
    if (min !== i) {
      [a[i], a[min]] = [a[min], a[i]];
      s.push({ kind: 'swap', i, j: min, line: 4 });
    }
    s.push({ kind: 'sorted', i, line: 5 });
  }
  if (n > 0) s.push({ kind: 'sorted', i: n - 1, line: 5 });
  return s;
};

const insertion = (input: readonly number[]): Step[] => {
  const a = [...input], s: Step[] = [], n = a.length;
  for (let i = 1; i < n; i++) {
    for (let j = i; j > 0; j--) {
      s.push({ kind: 'compare', i: j - 1, j, line: 2 });
      if (a[j - 1] > a[j]) {
        [a[j - 1], a[j]] = [a[j], a[j - 1]];
        s.push({ kind: 'swap', i: j - 1, j, line: 3 });
      } else break;
    }
  }
  if (n > 0) s.push({ kind: 'sorted', i: 0, j: n - 1, line: 5 });
  return s;
};

const merge = (input: readonly number[]): Step[] => {
  const a = [...input], aux = [...input], s: Step[] = [], n = a.length;
  const sort = (lo: number, hi: number): void => {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid);
    sort(mid + 1, hi);
    for (let k = lo; k <= hi; k++) aux[k] = a[k];
    let i = lo, j = mid + 1;
    for (let k = lo; k <= hi; k++) {
      let line = 7;
      if (i > mid) a[k] = aux[j++];
      else if (j > hi) a[k] = aux[i++];
      else {
        s.push({ kind: 'compare', i, j, leftValue: aux[i], rightValue: aux[j], line: 5 });
        line = 6;
        a[k] = aux[j] < aux[i] ? aux[j++] : aux[i++];
      }
      s.push({ kind: 'write', i: k, value: a[k], line });
    }
  };
  sort(0, n - 1);
  if (n > 0) s.push({ kind: 'sorted', i: 0, j: n - 1, line: 7 });
  return s;
};

const quick = (input: readonly number[]): Step[] => {
  const a = [...input], s: Step[] = [], n = a.length;
  const sort = (lo: number, hi: number): void => {
    if (lo > hi) return;
    if (lo === hi) {
      s.push({ kind: 'sorted', i: lo, line: 6 });
      return;
    }
    const pivot = a[hi];
    let p = lo;
    for (let j = lo; j < hi; j++) {
      s.push({ kind: 'compare', i: j, j: hi, line: 3 });
      if (a[j] < pivot) {
        if (p !== j) {
          [a[p], a[j]] = [a[j], a[p]];
          s.push({ kind: 'swap', i: p, j, line: 4 });
        }
        p++;
      }
    }
    if (p !== hi) {
      [a[p], a[hi]] = [a[hi], a[p]];
      s.push({ kind: 'swap', i: p, j: hi, line: 5 });
    }
    s.push({ kind: 'sorted', i: p, line: 6 });
    sort(lo, p - 1);
    sort(p + 1, hi);
  };
  sort(0, n - 1);
  return s;
};

export const ALGORITHMS: Record<AlgorithmId, AlgorithmInfo> = {
  bubble: {
    id: 'bubble', name: 'Bubble Sort', arabic: 'الفرز الفقاعي',
    best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    summary: 'بسيط جدًا ومستقر، ويتوقف مبكرًا إذا لم يحدث تبديل في جولة كاملة.',
    observe: 'عدد التبديلات كبير لأن كل تبديل يحرّك عنصرًا خطوة واحدة فقط. جرّب «تصاعدي» لترى توقفه المبكر.',
    pseudocode: [
      'for end from n-1 down to 1',
      '  swapped ← false',
      '  for j from 0 to end-1: compare a[j], a[j+1]',
      '    if a[j] > a[j+1]: swap; swapped ← true',
      '  a[end] is now in its final place',
      '  if not swapped: stop (already sorted)',
    ],
    run: bubble,
  },
  selection: {
    id: 'selection', name: 'Selection Sort', arabic: 'الفرز بالاختيار',
    best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    summary: 'يختار أصغر عنصر في كل جولة؛ عدد تبديلاته قليل (حدّه الأعلى n-1).',
    observe: 'عدد المقارنات ثابت تقريبًا مهما كانت البيانات، لكن الكتابات قليلة جدًا مقارنة بـ Bubble.',
    pseudocode: [
      'for i from 0 to n-2',
      '  min ← i',
      '  for j from i+1 to n-1: compare a[j], a[min]',
      '    if a[j] < a[min]: min ← j',
      '  if min ≠ i: swap a[i], a[min]',
      '  a[i] is now in its final place',
    ],
    run: selection,
  },
  insertion: {
    id: 'insertion', name: 'Insertion Sort', arabic: 'الفرز بالإدراج',
    best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    summary: 'ممتاز للبيانات الصغيرة أو شبه المرتبة، ومستقر.',
    observe: 'على بيانات مرتبة مسبقًا يحتاج n-1 مقارنة فقط؛ وعلى البيانات المعكوسة يصبح الأسوأ.',
    pseudocode: [
      'for i from 1 to n-1',
      '  j ← i',
      '  while j > 0: compare a[j-1], a[j]',
      '    if a[j-1] > a[j]: swap; j ← j-1',
      '    else: break',
      'the whole array is sorted',
    ],
    run: insertion,
  },
  merge: {
    id: 'merge', name: 'Merge Sort', arabic: 'الفرز بالدمج',
    best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)',
    summary: 'يقسم المصفوفة ثم يدمج النصفين المرتبين؛ أداؤه ثابت لكنه يحتاج مساحة إضافية.',
    observe: 'يستخدم كتابات من نسخة مساعدة بدل التبديل. تظهر القيم التي تُقارَن من النسخة المساعدة مع مواضعها في المصفوفة الأساسية.',
    pseudocode: [
      'mergeSort(lo, hi): if lo >= hi return',
      '  mid ← (lo + hi) / 2',
      '  mergeSort(lo, mid); mergeSort(mid+1, hi)',
      '  copy a[lo..hi] into aux',
      '  while both halves have elements:',
      '    compare aux[i], aux[j]',
      '    write the smaller one into a[k]',
      '  write the remaining elements into a[k]',
    ],
    run: merge,
  },
  quick: {
    id: 'quick', name: 'Quick Sort', arabic: 'الفرز السريع',
    best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)',
    summary: 'سريع عمليًا في المتوسط، لكن اختيار المحور (pivot) السيئ قد يجعله بطيئًا.',
    observe: 'هنا المحور هو آخر عنصر؛ لذلك البيانات المرتبة أو المعكوسة هي أسوأ حالة له (O(n²)).',
    pseudocode: [
      'quickSort(lo, hi): if lo >= hi return',
      '  pivot ← a[hi]; p ← lo',
      '  for j from lo to hi-1:',
      '    compare a[j], pivot',
      '    if a[j] < pivot: swap a[p], a[j]; p ← p+1',
      '  swap a[p], a[hi]',
      '  a[p] is now in its final place',
      '  quickSort(lo, p-1); quickSort(p+1, hi)',
    ],
    run: quick,
  },
};
export const ALGORITHM_IDS = Object.keys(ALGORITHMS) as AlgorithmId[];
