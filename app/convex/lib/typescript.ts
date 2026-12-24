// The baseline: the same todo core in plain TypeScript.
const isSpace = (b: number) => b === 32 || b === 9 || b === 10 || b === 13;
const LIMIT = 120;

export function clean(title: Uint8Array): Uint8Array {
  const out: number[] = [];
  let gap = false;
  for (const b of title) {
    if (isSpace(b)) {
      gap = out.length > 0;
      continue;
    }
    if (gap) out.push(32);
    gap = false;
    out.push(b);
  }
  if (out.length <= LIMIT) return Uint8Array.from(out);
  let cut = LIMIT;
  while (cut > 0 && (out[cut] & 0xc0) === 0x80) cut--;
  if (cut > 0 && out[cut - 1] === 32) cut--;
  return Uint8Array.from(out.slice(0, cut));
}

export function view(flags: Uint8Array, filter: number): Uint32Array {
  const out: number[] = [];
  if (filter !== 2) for (let i = 0; i < flags.length; i++) if (flags[i] === 48) out.push(i);
  if (filter !== 1) for (let i = 0; i < flags.length; i++) if (flags[i] === 49) out.push(i);
  return Uint32Array.from(out);
}

export function left(flags: Uint8Array): number {
  let n = 0;
  for (const f of flags) if (f === 48) n++;
  return n;
}
