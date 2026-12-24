// @ts-nocheck
// Copied from spec/cases.mjs by scripts/sync.mjs. Don't edit.
import { clean, view, left } from "./typescript";
const enc = new TextEncoder();
// Hand-written expectations. These also check the reference itself.
export const hand = [
  ["", ""], ["   ", ""], ["\t\r\n ", ""], ["milk", "milk"], ["  milk  ", "milk"],
  ["buy \t\n  milk", "buy milk"], ["a b", "a b"], ["\nship  it\r\n", "ship it"],
  ["café  ☕ time", "café ☕ time"], ["\u00a0x", "\u00a0x"], ["<b>x</b>  &", "<b>x</b> &"],
  ["a".repeat(120), "a".repeat(120)], ["a".repeat(121), "a".repeat(120)],
  ["a".repeat(119) + "é", "a".repeat(119)], ["a".repeat(118) + "é", "a".repeat(118) + "é"],
  ["a".repeat(118) + "🚀", "a".repeat(118)], ["a".repeat(117) + "🚀z", "a".repeat(117)],
  ["a".repeat(116) + "🚀z", "a".repeat(116) + "🚀"],
  ["a".repeat(119) + " b", "a".repeat(119)], ["a".repeat(119) + "   ", "a".repeat(119)],
  ["é".repeat(100), "é".repeat(60)], ["🚀".repeat(1000), "🚀".repeat(30)],
  [" ".repeat(4000) + "x", "x"], ["x" + " ".repeat(4000) + "y", "x y"],
].map(([i, o]) => ({ fn: "clean", input: enc.encode(i), want: enc.encode(o) }));
export const handView = [
  ["", 0, []], ["0", 0, [0]], ["1", 0, [0]], ["10", 0, [1, 0]], ["0110", 0, [0, 3, 1, 2]],
  ["0110", 1, [0, 3]], ["0110", 2, [1, 2]], ["111", 1, []], ["000", 2, []],
].map(([f, filter, w]) => ({ fn: "view", input: enc.encode(f), filter, want: Uint32Array.from(w) }));
function rng(seed) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
export function generated() {
  const r = rng(42), out = [], bits = ["a", "Z", " ", "  ", "\t", "\n", "é", "☕", "🚀", "-", "\r\n", "todo"];
  for (let i = 0; i < 200; i++) {
    let s = ""; const n = Math.floor(r() * 120);
    for (let j = 0; j < n; j++) s += bits[Math.floor(r() * bits.length)];
    const input = enc.encode(s); out.push({ fn: "clean", input, want: clean(input) });
  }
  for (let i = 0; i < 100; i++) {
    const input = flags(Math.floor(r() * 300), i + 7);
    out.push({ fn: "view", input, filter: i % 3, want: view(input, i % 3) });
    out.push({ fn: "left", input, want: left(input) });
  }
  const big = flags(10000, 1);
  out.push({ fn: "view", input: big, filter: 0, want: view(big, 0) }, { fn: "left", input: big, want: left(big) });
  return out;
}
export function flags(n, seed) { const r = rng(seed); return Uint8Array.from({ length: n }, () => (r() < 0.4 ? 49 : 48)); }
export const all = () => [...hand, ...handView, ...generated()];
