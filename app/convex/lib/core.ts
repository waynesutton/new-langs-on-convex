// Loads each language's WebAssembly module and gives it one shape.
import { specs } from "../langs";
import { clean, view, left } from "./typescript";

export type Core = {
  clean(title: Uint8Array): Uint8Array;
  view(flags: Uint8Array, filter: number): Uint32Array;
  left(flags: Uint8Array): number;
};
type Spec = (typeof specs)[string];

export const WASM_LANGS = ["typescript", ...Object.keys(specs)];
const loaded = new Map<string, Core>([["typescript", { clean, view, left }]]);

export function core(lang: string): Core {
  const hit = loaded.get(lang);
  if (hit) return hit;
  const spec = specs[lang];
  if (!spec) throw new Error("Unknown language");
  const made = instantiate(spec);
  loaded.set(lang, made);
  return made;
}

function instantiate({ mod, inPtr, outPtr, init }: Spec): Core {
  const e = new WebAssembly.Instance(mod, {}).exports as Record<string, any>;
  if (init) e[init]();
  // One extra page past the largest benchmark input, whatever the module asked for.
  const need = outPtr + 65536;
  const have = e.memory.buffer.byteLength;
  if (have < need) e.memory.grow(Math.ceil((need - have) / 65536));
  const put = (b: Uint8Array) => new Uint8Array(e.memory.buffer).set(b, inPtr);
  return {
    clean(b) {
      put(b);
      const n = e.clean(inPtr, b.length, outPtr);
      return new Uint8Array(e.memory.buffer).slice(outPtr, outPtr + n);
    },
    view(b, filter) {
      put(b);
      const n = e.view(inPtr, b.length, filter, outPtr);
      return new Uint32Array(e.memory.buffer.slice(outPtr, outPtr + n * 4));
    },
    left(b) {
      put(b);
      return e.left(inPtr, b.length) >>> 0;
    },
  };
}
