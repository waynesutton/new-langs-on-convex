// node scripts/check.mjs <id> [--bench]   runs the shared cases against one language
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { all, flags } from "../spec/cases.mjs";
import * as ref from "../spec/reference.mjs";
const root = fileURLToPath(new URL("..", import.meta.url));
const id = process.argv[2], dir = `${root}langs/${id}/`;
export async function load(id) {
  if (id === "typescript") return { kind: "js", clean: ref.clean, view: ref.view, left: ref.left, size: 0 };
  const m = JSON.parse(readFileSync(`${root}langs/${id}/manifest.json`));
  if (m.kind === "wasm") {
    const bytes = readFileSync(dir + m.artifact);
    const mod = await WebAssembly.compile(bytes);
    const imports = existsSync(dir + "imports.mjs") ? (await import(dir + "imports.mjs")).default() : {};
    const inst = await WebAssembly.instantiate(mod, imports);
    const e = inst.exports, x = { clean: "clean", view: "view", left: "left", memory: "memory", ...m.exports };
    if (m.init) e[m.init]();
    const need = Math.max(m.inPtr + 100000, m.outPtr + 400000);
    const mem = () => new Uint8Array(e[x.memory].buffer);
    if (mem().length < need && !m.maxFlags) e[x.memory].grow(Math.ceil((need - mem().length) / 65536));
    const put = (b) => mem().set(b, m.inPtr);
    return { kind: "wasm", size: bytes.length, gz: gzipSync(bytes, { level: 9 }).length, imports: WebAssembly.Module.imports(mod).length,
      clean: (b) => { put(b); const n = e[x.clean](m.inPtr, b.length, m.outPtr); return mem().slice(m.outPtr, m.outPtr + n); },
      view: (b, f) => { put(b); const n = e[x.view](m.inPtr, b.length, f, m.outPtr); return new Uint32Array(mem().slice(m.outPtr, m.outPtr + n * 4).buffer); },
      left: (b) => { put(b); return e[x.left](m.inPtr, b.length) >>> 0; } };
  }
  // Metal keeps its own memory private. Input and output cross through a shared buffer, eight bytes per word.
  if (m.kind === "wasm-batch") {
    const bytes = readFileSync(dir + m.artifact), mod = new WebAssembly.Module(bytes), e = new WebAssembly.Instance(mod).exports;
    const room = (n) => { const short = n - e.memory.buffer.byteLength; if (short > 0) e.memory.grow(Math.ceil(short / 65536)); return new Uint8Array(e.memory.buffer); };
    const feed = (b) => { const words = (b.length + 7) >> 3; room(words * 8).set(b); e["map.feed"](words); };
    const pull = (n) => { const words = (n + 7) >> 3; room(words * 8); e["map.pull"](words); return new Uint8Array(e.memory.buffer).slice(0, n); };
    return { kind: "wasm-batch", size: bytes.length, gz: gzipSync(bytes, { level: 9 }).length, imports: WebAssembly.Module.imports(mod).length,
      clean: (b) => { feed(b); return pull(e.clean(b.length)); }, view: (b, f) => { feed(b); return new Uint32Array(pull(e.view(b.length, f) * 4).buffer); }, left: (b) => { feed(b); return e.left(b.length); } };
  }
  if (m.kind === "native") {
    const bytes = readFileSync(dir + m.artifact);
    const run = (head, b) => { const r = spawnSync(`${root}scripts/box.sh`, [dir + m.artifact], { input: Buffer.concat([Buffer.from(head), b]), maxBuffer: 1 << 26 });
      if (r.status !== 0) throw new Error(`exit ${r.status}: ${r.stderr}`); return new Uint8Array(r.stdout); };
    const u32 = (b) => new Uint32Array(b.slice().buffer);
    return { kind: "native", size: bytes.length, gz: gzipSync(bytes, { level: 9 }).length,
      clean: (b) => run("C", b), view: (b, f) => u32(run("V" + f, b)), left: (b) => u32(run("L", b))[0] };
  }
  throw new Error("unknown kind " + m.kind);
}
const same = (a, b) => (typeof a === "number" ? a === b : a.length === b.length && a.every((x, i) => x === b[i]));
export function conform(l) {
  let pass = 0; const fails = [];
  for (const c of all()) {
    let got; try { got = c.fn === "view" ? l.view(c.input, c.filter) : l[c.fn](c.input); } catch (e) { fails.push([c.fn, e.message]); continue; }
    if (same(got, c.want)) pass++; else fails.push([c.fn, new TextDecoder().decode(c.input).slice(0, 60), String(got).slice(0, 80), String(c.want).slice(0, 80)]);
  }
  return { pass, total: pass + fails.length, fails };
}
// Median of batches, after a warm-up, in nanoseconds per call.
export function time(fn, ms = 300) {
  const end = performance.now() + ms / 2; let n = 0; while (performance.now() < end) { fn(); n++; }
  const per = Math.max(1, Math.floor(n / 20)), s = [];
  for (let i = 0; i < 31; i++) { const t = performance.now(); for (let j = 0; j < per; j++) fn(); s.push(((performance.now() - t) * 1e6) / per); }
  return s.sort((a, b) => a - b)[15];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const l = await load(id), c = conform(l);
  console.log(`${id}: ${c.pass}/${c.total} cases`, l.kind, `${l.size} bytes, ${l.gz ?? 0} gzipped`, l.imports ? `${l.imports} imports` : "");
  for (const f of c.fails.slice(0, 5)) console.log("  FAIL", ...f);
  if (process.argv.includes("--bench") && l.kind !== "native") {
    const t = new TextEncoder().encode("  Ship   the \t benchmark  before  the café ☕ closes  "), big = flags(10000, 1);
    console.log({ clean_ns: Math.round(time(() => l.clean(t))), view10k_ns: Math.round(time(() => l.view(big, 0))), left10k_ns: Math.round(time(() => l.left(big))) });
  }
  process.exit(c.fails.length ? 1 : 0);
}
