import type { Step } from './algorithms';

export interface Frame {
  array: number[];
  active: Step | null;
  sorted: boolean[];
  comparisons: number;
  swaps: number;
  /** A swap counts as 2 writes; a 'write' step counts as 1. */
  writes: number;
}
export interface Ops { comparisons: number; swaps: number; writes: number }

/** Rebuilds the state after the first `count` steps (pure; never mutates its inputs). */
export function replay(initial: readonly number[], steps: readonly Step[], count: number): Frame {
  const array = [...initial];
  const sorted = new Array<boolean>(array.length).fill(false);
  let comparisons = 0, swaps = 0, writes = 0;
  let active: Step | null = null;
  const end = Math.max(0, Math.min(count, steps.length));
  for (let k = 0; k < end; k++) {
    const st = steps[k];
    active = st;
    if (st.kind === 'compare') comparisons++;
    else if (st.kind === 'swap') {
      const j = st.j as number;
      [array[st.i], array[j]] = [array[j], array[st.i]];
      swaps++;
      writes += 2;
    } else if (st.kind === 'write') {
      array[st.i] = st.value as number;
      writes++;
    } else for (let x = st.i; x <= (st.j ?? st.i); x++) sorted[x] = true;
  }
  return { array, active, sorted, comparisons, swaps, writes };
}

export function countOps(steps: readonly Step[]): Ops {
  let comparisons = 0, swaps = 0, writes = 0;
  for (const s of steps) {
    if (s.kind === 'compare') comparisons++;
    else if (s.kind === 'swap') { swaps++; writes += 2; }
    else if (s.kind === 'write') writes++;
  }
  return { comparisons, swaps, writes };
}

/** True when `result` is exactly `initial` sorted ascending (same elements, correct order). */
export function isCorrectSort(initial: readonly number[], result: readonly number[]): boolean {
  const expected = [...initial].sort((a, b) => a - b);
  return expected.length === result.length && expected.every((v, i) => v === result[i]);
}
