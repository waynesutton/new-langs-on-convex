// node langs/alang/check.mjs             conformance, sizes, start-up, timings
// node langs/alang/check.mjs --startup   one start-up sample (used internally)
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { gzipSync, brotliCompressSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import "./wasm_exec.js";
import { time, conform } from "../../scripts/check.mjs";
import { flags } from "../../spec/cases.mjs";
import * as ref from "../../spec/reference.mjs";

const enc = new TextEncoder(), sample = enc.encode("  Ship   the \t benchmark  before  the café ☕ closes  ");
const t0 = performance.now();
const bytes = readFileSync(new URL("./alang.wasm", import.meta.url));
const t1 = performance.now();
const mod = await WebAssembly.compile(bytes);
const t2 = performance.now();
const go = new globalThis.Go();
go.run(await WebAssembly.instantiate(mod, go.importObject)); // returns once main blocks
const t3 = performance.now();
const call = (fn, b, f = 0) => {
  const out = globalThis.alangCall(fn, b, f);
  if (typeof out === "string") throw new Error(out);
  return out;
};
call("clean", sample);
const t4 = performance.now();
if (process.argv.includes("--startup")) {
  console.log(JSON.stringify({ compile: t2 - t1, init: t3 - t2, first: t4 - t3, total: t4 - t1, read: t1 - t0 }));
  process.exit(0);
}

const u32 = (b) => new Uint32Array(b.slice().buffer);
const l = { clean: (b) => call("clean", b), view: (b, f) => u32(call("view", b, f)), left: (b) => u32(call("left", b))[0] };
const c = conform(l);
console.log(`alang: ${c.pass}/${c.total} cases`);
for (const f of c.fails.slice(0, 5)) console.log("  FAIL", ...f);

// Extra: characters that Unicode calls spaces but the spec does not, and size-class edges.
const extra = ["\u000bx\u000c", "\u0085a\u2003b\u3000", "a\u0000b", ...["\u007f", "\u0080", "\u07ff", "\u0800", "\uffff", "\u{10000}", "\u{10ffff}"].flatMap((ch) => [ch.repeat(130), "a" + ch.repeat(130)])];
const bad = extra.filter((s) => String(l.clean(enc.encode(s))) !== String(ref.clean(enc.encode(s))));
console.log(`extra clean cases: ${extra.length - bad.length}/${extra.length}`);
const many = flags(100000, 3);
console.log("100,000 flags ok:", String(l.view(many, 0)) === String(ref.view(many, 0)) && l.left(many) === ref.left(many));

console.log({ wasm_bytes: bytes.length, gzip9: gzipSync(bytes, { level: 9 }).length, brotli: brotliCompressSync(bytes).length, imports: WebAssembly.Module.imports(mod).length });

const runs = Array.from({ length: 5 }, () => JSON.parse(spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--startup"], { encoding: "utf8" }).stdout));
const med = (k) => Math.round(runs.map((r) => r[k]).sort((a, b) => a - b)[2] * 10) / 10;
console.log("start-up ms, median of 5 processes:", { compile: med("compile"), instantiate_and_eval: med("init"), first_call: med("first"), total: med("total") });

const big = flags(10000, 1), mid = flags(1000, 1);
console.log({
  clean_ns: Math.round(time(() => l.clean(sample))),
  view1k_ns: Math.round(time(() => l.view(mid, 0))), left1k_ns: Math.round(time(() => l.left(mid))),
  view10k_ns: Math.round(time(() => l.view(big, 0))), left10k_ns: Math.round(time(() => l.left(big))),
});
process.exit(c.fails.length || bad.length ? 1 : 0);
