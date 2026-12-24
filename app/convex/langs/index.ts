// Written by scripts/sync.mjs. Don't edit.
import blood from "./blood.wasm";
import metal from "./metal.wasm";
import rust from "./rust.wasm";
import ultra from "./ultra.wasm";
import zerolang from "./zerolang.wasm";

export const specs: Record<string, { mod: WebAssembly.Module; inPtr: number; outPtr: number; init?: string } | { mod: WebAssembly.Module; packed: true }> = {
  blood: { mod: blood, inPtr: 2097152, outPtr: 4194304, init: "__wasm_call_ctors" },
  metal: { mod: metal, packed: true },
  rust: { mod: rust, inPtr: 2097152, outPtr: 4194304 },
  ultra: { mod: ultra, inPtr: 131072, outPtr: 262144 },
  zerolang: { mod: zerolang, inPtr: 65536, outPtr: 262144 },
};
