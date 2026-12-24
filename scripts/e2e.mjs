// npm test: checks a live deployment (dev, or CONVEX_URL) the way a stranger's browser reaches it.
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { ConvexHttpClient } from "../app/node_modules/convex/dist/esm/browser/index-node.js";
const url = process.env.CONVEX_URL ?? readFileSync(new URL("../app/.env.local", import.meta.url), "utf8").match(/VITE_CONVEX_URL=(\S+)/)[1];
const c = new ConvexHttpClient(url), key = () => randomBytes(16).toString("hex");
let bad = 0;
const ok = (name, pass, got) => { if (!pass) bad++; console.log(pass ? "ok  " : "FAIL", name, pass ? "" : JSON.stringify(got)); };
const code = async (p) => { try { await p; return "no error"; } catch (e) { return e.data ?? e.message; } };
const mine = key(), other = key();
const add = (k, title, lang = "blood") => c.mutation("todos:add", { key: k, lang, title });
const list = (k, lang = "blood", filter = 0) => c.query("todos:list", { key: k, lang, filter });
ok("title is cleaned", (await add(mine, " a   b ")).title === "a b");
await add(mine, "a".repeat(118) + "🚀");
let l = await list(mine);
ok("cut keeps characters whole", l.todos[1].title === "a".repeat(118), l);
ok("list returns no key", !JSON.stringify(l).includes(mine));
ok("another key sees nothing", (await list(other)).total === 0);
ok("another key can't toggle", (await code(c.mutation("todos:toggle", { key: other, id: l.todos[0]._id }))) === "NOT_FOUND");
ok("another key can't remove", (await code(c.mutation("todos:remove", { key: other, id: l.todos[0]._id }))) === "NOT_FOUND");
ok("another key can't toggle through the action", (await code(c.action("native:act", { key: other, lang: "mk", op: { kind: "toggle", id: l.todos[0]._id } }))) === "NOT_FOUND");
ok("short keys refused", (await code(list("abc"))) === "BAD_KEY");
ok("unknown language refused", (await code(add(mine, "x", "nope"))) === "UNKNOWN_LANGUAGE");
ok("prototype name refused by the action", (await code(c.action("native:act", { key: mine, lang: "constructor", op: { kind: "add", title: "x" } }))) === "UNKNOWN_LANGUAGE");
ok("blank refused", (await code(add(mine, " \t "))) === "EMPTY");
ok("long title refused", (await code(add(mine, "x".repeat(2001)))) === "TOO_LONG");
ok("native-only write refused by the mutation", (await code(add(mine, "x", "mk"))) === "UNKNOWN_LANGUAGE");
await c.mutation("todos:toggle", { key: mine, id: l.todos[0]._id });
l = await list(mine);
ok("done sorts last", l.left === 1 && l.todos[1].title === "a b", l);
// Production hides error text, so ask the deployment which functions are public.
const name = new URL(url).hostname.split(".")[0];
const spec = JSON.parse(execFileSync("npx", ["convex", "function-spec", "--deployment", name], { cwd: new URL("../app/", import.meta.url), encoding: "utf8", maxBuffer: 1e8 }));
const open = spec.functions.filter((f) => f.visibility?.kind !== "internal").map((f) => f.identifier ?? f.path).sort();
ok("only the six intended functions are public", open.join() === "bench.js:latest,native.js:act,todos.js:add,todos.js:list,todos.js:remove,todos.js:toggle", open);
for (const p of ["bench:run", "bench:save", "bench:timeInMutation", "bench:checkInMutation", "native:bench", "nativeStore:commit", "nativeStore:begin", "cleanup:old"]) {
  const got = await code(c.action(p, {}));
  ok(`${p} refuses the public`, /Could not find|not find public|Server Error/i.test(got), got);
}
const same = " x \t y ";
for (const lang of ["typescript", "rust", "zerolang", "blood", "ultra", "metal"]) {
  const k = key(); const t = (await add(k, same, lang)).title; ok(`${lang} saves a todo`, t === "x y" && (await list(k, lang)).todos[0]?.title === "x y", t);
}
await Promise.all(["mk", "truss", "alang", "ship"].map(async (lang) => {
  const k = key(); const r = await c.action("native:act", { key: k, lang, op: { kind: "add", title: same } }); const got = await list(k, lang);
  ok(`${lang} saves a todo`, r.title === "x y" && got.todos[0]?.title === "x y" && got.left === 1, got);
}));
ok("benchmarks are public", (await c.query("bench:latest", {})).length > 0);
process.exit(bad ? 1 : 0);
