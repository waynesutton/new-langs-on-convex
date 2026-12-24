// Copies built artifacts and the shared cases into the Convex app.
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)), out = root + "app/convex/langs/";
mkdirSync(out, { recursive: true });
const specs = [];
for (const id of ["blood", "metal", "rust", "ultra", "zerolang"]) {
  const d = `${root}langs/${id}/`;
  if (!existsSync(d + "manifest.json")) { console.log("skip", id); continue; }
  const m = JSON.parse(readFileSync(d + "manifest.json"));
  copyFileSync(d + m.artifact, `${out}${id}.wasm`);
  specs.push({ id, inPtr: m.inPtr, outPtr: m.outPtr, init: m.init, packed: m.kind === "wasm-batch" });
}
writeFileSync(out + "index.ts", `// Written by scripts/sync.mjs. Don't edit.\n${specs.map((s) => `import ${s.id} from "./${s.id}.wasm";`).join("\n")}\n
export const specs: Record<string, { mod: WebAssembly.Module; inPtr: number; outPtr: number; init?: string } | { mod: WebAssembly.Module; packed: true }> = {
${specs.map((s) => s.packed ? `  ${s.id}: { mod: ${s.id}, packed: true },` : `  ${s.id}: { mod: ${s.id}, inPtr: ${s.inPtr}, outPtr: ${s.outPtr}${s.init ? `, init: "${s.init}"` : ""} },`).join("\n")}
};\n`);
const native = [];
for (const id of ["mk", "alang", "truss", "ship"]) {
  const f = `${root}langs/${id}/dist/${{ mk: "todocore-aarch64-linux", alang: "todo-aarch64-linux", truss: "todo-aarch64-unknown-linux-gnu", ship: "todo-aarch64-linux" }[id]}`;
  if (!existsSync(f)) { console.log("skip", id); continue; }
  // gzip then base64: a Node action unpacks it to /tmp once per warm machine.
  writeFileSync(`${out}${id}_bin.ts`, `// Written by scripts/sync.mjs from langs/${id}/dist. Don't edit.\nexport default "${gzipSync(readFileSync(f), { level: 9 }).toString("base64")}";\n`);
  native.push(id);
}
writeFileSync(out + "bins.ts", `// Written by scripts/sync.mjs. Don't edit.\n${native.map((i) => `import ${i} from "./${i}_bin";`).join("\n")}\n\nexport const bins: Record<string, string> = { ${native.join(", ")} };\n`);
const strip = (s) => s.replace('from "./reference.mjs"', 'from "./typescript"');
writeFileSync(root + "app/convex/lib/cases.ts", "// @ts-nocheck\n// Copied from spec/cases.mjs by scripts/sync.mjs. Don't edit.\n" + strip(readFileSync(root + "spec/cases.mjs", "utf8")));
console.log("synced", specs.map((s) => s.id).join(", "));
// Shown source, plus sizes and line counts read from the real files.
const src = root + "app/src/sources/"; mkdirSync(src, { recursive: true });
const sources = { metal: ["langs/metal/src/todo.metl", "metal.txt", "#"], rust: ["langs/rust/src/lib.rs", "rust.txt", "//"], blood: ["langs/blood/src/todo.blood", "blood.txt", "//"], ultra: ["langs/ultra/src/todo.ultra", "ultra.txt", "#"], zerolang: ["langs/zerolang/src/todo.hex", "zerolang.hex", ";"],
  mk: ["langs/mk/src/core/core.mk", "mk.txt", "//"], alang: ["langs/alang/src/todo.al", "alang.txt", "#"], truss: ["langs/truss/src/core/core.truss", "truss.txt", "//"], ship: ["langs/ship/dist/todo.surface.txt", "ship.txt", "//"], typescript: ["app/convex/lib/typescript.ts", "typescript.txt", "//"] };
const art = { metal: "langs/metal/dist/todo.wasm", rust: "langs/rust/dist/todo.wasm", blood: "langs/blood/todo.wasm", ultra: "langs/ultra/todo.wasm", zerolang: "langs/zerolang/dist/todo.wasm", mk: "langs/mk/dist/todocore-aarch64-linux", alang: "langs/alang/dist/todo-aarch64-linux", truss: "langs/truss/dist/todo-aarch64-unknown-linux-gnu", ship: "langs/ship/dist/todo-aarch64-linux" };
const builds = existsSync(root + "spec/builds.json") ? JSON.parse(readFileSync(root + "spec/builds.json")) : {};
const measured = {};
for (const [id, [from, to, mark]] of Object.entries(sources)) {
  let text = readFileSync(root + from, "utf8");
  // Ultra keeps its tests in the same file. Show and count the core only.
  if (id === "ultra") text = text.split(/\n(?=test )/)[0] + "\n";
  writeFileSync(src + to, text);
  const lines = text.replace(/"""[\s\S]*?"""/g, "").split("\n").filter((l) => l.trim() && !l.trim().startsWith(mark)).length;
  measured[id] = { lines, ...(art[id] && { size: readFileSync(root + art[id]).length }), ...(builds[id] && { buildMs: builds[id] }) };
}
writeFileSync(root + "app/src/data/measured.json", JSON.stringify(measured, null, 2) + "\n");
console.log(measured);
