// The TypeScript/JavaScript baseline. Also the oracle for generated cases.
const ws = (b) => b === 32 || b === 9 || b === 10 || b === 13;
export function clean(input) {
  const out = [];
  let gap = false;
  for (const b of input) {
    if (ws(b)) { gap = out.length > 0; continue; }
    if (gap) { out.push(32); gap = false; }
    out.push(b);
  }
  if (out.length <= 120) return Uint8Array.from(out);
  let cut = 120;
  while (cut > 0 && (out[cut] & 0xc0) === 0x80) cut--;
  if (cut > 0 && out[cut - 1] === 32) cut--;
  return Uint8Array.from(out.slice(0, cut));
}
export function view(flags, filter) {
  const out = [];
  if (filter !== 2) for (let i = 0; i < flags.length; i++) if (flags[i] === 48) out.push(i);
  if (filter !== 1) for (let i = 0; i < flags.length; i++) if (flags[i] === 49) out.push(i);
  return Uint32Array.from(out);
}
export function left(flags) { let n = 0; for (const f of flags) if (f === 48) n++; return n; }
