import { all, flags } from "./cases";
import type { Core } from "./core";

export type Case = {
  fn: "clean" | "view" | "left";
  input: Uint8Array;
  filter?: number;
  want: number | Uint8Array | Uint32Array;
};

export const TITLE = "  Ship   the \t benchmark  before  the café ☕ closes  ";

export function conform(c: Core) {
  const cases = all() as Case[];
  let passed = 0;
  for (const t of cases) {
    const got: any = t.fn === "view" ? c.view(t.input, t.filter!) : c[t.fn](t.input);
    const ok =
      typeof got === "number"
        ? got === t.want
        : got.length === (t.want as Uint8Array).length && got.every((x: number, i: number) => x === (t.want as Uint8Array)[i]);
    if (ok) passed++;
  }
  return { passed, total: cases.length };
}

// Median of 21 batches in nanoseconds per call. Batches are sized to be far
// longer than the clock's step, which is about 100 microseconds on Convex.
export function time(fn: () => void, batchMs = 15) {
  let per = 1;
  for (;;) {
    const t = performance.now();
    for (let i = 0; i < per; i++) fn();
    if (performance.now() - t >= batchMs || per > 5_000_000) break;
    per *= 2;
  }
  const s: number[] = [];
  for (let i = 0; i < 21; i++) {
    const t = performance.now();
    for (let j = 0; j < per; j++) fn();
    s.push(((performance.now() - t) * 1e6) / per);
  }
  return Math.round(s.sort((a, b) => a - b)[10]);
}

export function measure(c: Core) {
  const title = new TextEncoder().encode(TITLE);
  const big = flags(10000, 1);
  return {
    ...conform(c),
    cleanNs: time(() => c.clean(title)),
    view10kNs: time(() => c.view(big, 0)),
    left10kNs: time(() => c.left(big)),
  };
}
