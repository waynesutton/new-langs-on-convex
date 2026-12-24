// node scripts/bench-actions.mjs [--prod] [rounds]
// Times the languages that run in Convex actions, taking turns, and saves each one's median.
// One run isn't enough: the same program can land on a faster or slower machine.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile), cwd = new URL("../app/", import.meta.url);
const prod = process.argv.includes("--prod") ? ["--prod"] : [], rounds = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 7);
const convex = async (fn, args) => JSON.parse((await run("npx", ["convex", "run", ...prod, fn, JSON.stringify(args)], { cwd })).stdout || "null");
const langs = ["mk", "truss", "ship", "alang"], got = Object.fromEntries(langs.map((l) => [l, []]));
for (let i = 0; i < rounds; i++) for (const lang of langs) {
  try { got[lang].push(await convex("native:bench", { lang })); } catch (e) { console.log("failed", lang, e.message.split("\n")[1]); }
}
const mid = (xs) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
for (const lang of langs) {
  const rs = got[lang];
  if (rs.length < Math.ceil(rounds / 2) || rs.some((r) => r.passed !== r.total)) { console.log(lang, "not saved:", rs.length, "good runs"); continue; }
  const m = Object.fromEntries(["cleanNs", "view10kNs", "left10kNs", "spawnMicros"].map((k) => [k, mid(rs.map((r) => r[k]))]));
  await convex("bench:save", { lang, runtime: "node action", passed: rs[0].passed, total: rs[0].total, ...m });
  console.log(lang, m, "sort runs", rs.map((r) => r.view10kNs).join(" "), "count runs", rs.map((r) => r.left10kNs).join(" "));
}
