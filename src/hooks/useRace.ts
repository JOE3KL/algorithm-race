import { useCallback, useEffect, useRef, useState } from 'react';
import type { Step } from '../lib/algorithms';

export type Status = 'idle' | 'running' | 'paused' | 'done';

/**
 * Drives one or more step lists in lockstep with a single requestAnimationFrame loop.
 * The loop exists only while `running` is true and is cancelled in the effect cleanup,
 * so no timer can fire after pause, reset or unmount.
 */
export function useRace(stepLists: Step[][], stepsPerSecond: number) {
  const [positions, setPositions] = useState<number[]>(() => stepLists.map(() => 0));
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  const rate = useRef(stepsPerSecond);
  const lists = useRef(stepLists);
  rate.current = stepsPerSecond;
  lists.current = stepLists;

  // New data or algorithms => start from scratch.
  useEffect(() => {
    setPositions(stepLists.map(() => 0));
    setRunning(false);
    setStarted(false);
  }, [stepLists]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      acc += ((now - last) / 1000) * rate.current;
      last = now;
      const adv = Math.floor(acc);
      if (adv > 0) {
        acc -= adv;
        setPositions((p) => stepLists_clamp(p, lists.current, adv));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const clamped = stepLists.map((l, k) => Math.min(positions[k] ?? 0, l.length));
  const finished = started && clamped.every((v, k) => v >= stepLists[k].length);

  useEffect(() => {
    if (finished) setRunning(false);
  }, [finished]);

  const status: Status = finished ? 'done' : running ? 'running' : started ? 'paused' : 'idle';

  const reset = useCallback(() => {
    setPositions(lists.current.map(() => 0));
    setRunning(false);
    setStarted(false);
  }, []);
  const start = useCallback(() => {
    setPositions(lists.current.map(() => 0));
    setStarted(true);
    setRunning(true);
  }, []);
  const pause = useCallback(() => setRunning(false), []);
  const resume = useCallback(() => setRunning(true), []);
  const stepForward = useCallback(() => {
    setStarted(true);
    setRunning(false);
    setPositions((p) => stepLists_clamp(p, lists.current, 1));
  }, []);

  return { positions: clamped, status, start, pause, resume, stepForward, reset };
}

function stepLists_clamp(p: number[], lists: Step[][], adv: number): number[] {
  return lists.map((l, k) => Math.min((p[k] ?? 0) + adv, l.length));
}
