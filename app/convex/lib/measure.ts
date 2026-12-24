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

export type Timed = "cleanNs" | "view10kNs" | "left10kNs";
export function timeOne(c: Core, fn: Timed) {
  // Warm up on varied input first. Without it V8 sometimes settles on slow code for the TypeScript loops.
  conform(c);
  if (fn === "cleanNs") {
    const title = new TextEncoder().encode(TITLE);
    return time(() => c.clean(title), 10);
  }
  const big = flags(10000, 1);
  return time(fn === "view10kNs" ? () => c.view(big, 0) : () => c.left(big), 10);
}
