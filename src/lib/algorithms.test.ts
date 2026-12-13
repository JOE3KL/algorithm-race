import { describe, expect, it } from 'vitest';
import { ALGORITHMS, ALGORITHM_IDS } from './algorithms';
import { countOps, isCorrectSort, replay } from './replay';
import { clampSize, makeRandom, parseCustom } from './data';

function seeded(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
const cases: Record<string, number[]> = {
  normal: [5, 2, 9, 1, 7, 3],
  single: [4],
  empty: [],
  duplicates: [3, 1, 3, 2, 1, 3, 2],
  sorted: [1, 2, 3, 4, 5, 6],
  reversed: [6, 5, 4, 3, 2, 1],
  random: makeRandom(100, seeded(42)),
};

describe.each(ALGORITHM_IDS)('%s', (id) => {
  const info = ALGORITHMS[id];
  it.each(Object.entries(cases))('sorts correctly: %s', (_name, input) => {
    const copy = [...input];
    const steps = info.run(input);
    expect(input).toEqual(copy); // input is not mutated
    const final = replay(input, steps, steps.length);
    expect(isCorrectSort(input, final.array)).toBe(true);
    expect(final.sorted.every(Boolean)).toBe(true);
    for (const s of steps) {
      expect(s.i).toBeGreaterThanOrEqual(0);
      expect(s.i).toBeLessThan(input.length);
      expect(s.line).toBeLessThan(info.pseudocode.length);
    }
  });
  it('counts operations consistently with replay', () => {
    const steps = info.run(cases.normal);
    const f = replay(cases.normal, steps, steps.length);
    expect(countOps(steps)).toEqual({ comparisons: f.comparisons, swaps: f.swaps, writes: f.writes });
    expect(f.comparisons).toBeGreaterThan(0);
  });
});

describe('known operation counts', () => {
  it('bubble stops early on sorted input (n-1 comparisons)', () => {
    expect(countOps(ALGORITHMS.bubble.run(cases.sorted)).comparisons).toBe(5);
  });
  it('insertion needs n-1 comparisons on sorted input', () => {
    expect(countOps(ALGORITHMS.insertion.run(cases.sorted)).comparisons).toBe(5);
  });
  it('selection does n(n-1)/2 comparisons', () => {
    expect(countOps(ALGORITHMS.selection.run(cases.reversed)).comparisons).toBe(15);
  });
  it('empty input produces no steps', () => {
    for (const id of ALGORITHM_IDS) expect(ALGORITHMS[id].run([])).toEqual([]);
  });
});

describe('Merge Sort visualization steps', () => {
  it('records the actual values compared in the auxiliary array', () => {
    const steps = ALGORITHMS.merge.run([7, 2, 6, 1]);
    const comparisons = steps.filter((step) => step.kind === 'compare');
    expect(comparisons.length).toBeGreaterThan(0);
    for (const step of comparisons) {
      expect(step.leftValue).toEqual(expect.any(Number));
      expect(step.rightValue).toEqual(expect.any(Number));
    }
    const result = replay([7, 2, 6, 1], steps, steps.length);
    expect(isCorrectSort([7, 2, 6, 1], result.array)).toBe(true);
  });
});

describe('data helpers', () => {
  it('clamps size', () => {
    expect(clampSize(5)).toBe(10);
    expect(clampSize(500)).toBe(100);
    expect(clampSize(NaN)).toBe(10);
  });
  it('parses valid and invalid custom input', () => {
    expect(parseCustom('5, 3 ٩')).toEqual({ ok: true, data: [5, 3, 9] });
    expect(parseCustom('').ok).toBe(false);
    expect(parseCustom('a, 2').ok).toBe(false);
    expect(parseCustom('0, 2').ok).toBe(false);
  });
});
