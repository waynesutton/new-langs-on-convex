"use node";
// sec-check: public. Same key rule as todos.ts. Runs a fixed binary that ships
// with the deployment: visitors choose its input, never the program or its flags.
import { ConvexError, v } from "convex/values";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, renameSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { action, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { bins } from "./langs/bins";
import { conform as conformAsync } from "./lib/nativeCases";

const hashes = new Map<string, string>();
function hash(lang: string, packed: string) {
  const known = hashes.get(lang) ?? createHash("sha256").update(packed).digest("hex").slice(0, 16);
  hashes.set(lang, known);
  return known;
}

function binary(lang: string) {
  const packed = bins[lang];
  // Named by content, so a warm machine never runs the previous deploy's program.
  const path = `/tmp/todo-${lang}-${hash(lang, packed)}`;
  if (!existsSync(path)) {
    const tmp = `${path}.${process.pid}.${Math.random().toString(36).slice(2)}`;
    writeFileSync(tmp, gunzipSync(Buffer.from(packed, "base64")), { mode: 0o755 });
    renameSync(tmp, path);
  }
  return path;
}

function run(lang: string, head: string, body: Uint8Array): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // Empty env: the program has no reason to see the deployment's variables.
    const p = spawn(binary(lang), [], { env: {}, timeout: 5000, stdio: ["pipe", "pipe", "ignore"] });
    const out: Buffer[] = [];
    p.stdout.on("data", (d) => out.push(d));
    p.on("error", reject);
    p.stdin.on("error", () => {});
    p.on("close", (code) => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`exit ${code}`))));
    p.stdin.end(Buffer.concat([Buffer.from(head), body]));
  });
}
const u32 = (b: Buffer) => Array.from({ length: b.length >> 2 }, (_, i) => b.readUInt32LE(i * 4));
const clean = (lang: string, b: Uint8Array) => run(lang, "C", b);
const view = async (lang: string, b: Uint8Array, f: number) => u32(await run(lang, `V${f}`, b));
const left = async (lang: string, b: Uint8Array) => u32(await run(lang, "L", b))[0];

export const act = action({
  args: {
    key: v.string(),
    lang: v.string(),
    op: v.union(
      v.object({ kind: v.literal("add"), title: v.string() }),
      v.object({ kind: v.literal("toggle"), id: v.id("todos") }),
      v.object({ kind: v.literal("remove"), id: v.id("todos") }),
    ),
  },
  returns: v.object({ title: v.union(v.string(), v.null()), micros: v.number() }),
  handler: async (ctx, { key, lang, op }): Promise<{ title: string | null; micros: number }> => {
    // hasOwn, because bins["constructor"] is truthy.
    if (!Object.hasOwn(bins, lang)) throw new ConvexError("UNKNOWN_LANGUAGE");
    if (op.kind === "add" && Buffer.byteLength(op.title) > 2000) throw new ConvexError("TOO_LONG");
    // Checks the key and the rate limit before anything is spawned.
    let snap = await ctx.runMutation(internal.nativeStore.begin, { key, lang });
    let title: string | null = null;
    let micros = 0;
    if (op.kind === "add") {
      const t = performance.now();
      title = (await clean(lang, Buffer.from(op.title))).toString("utf8");
      micros = (performance.now() - t) * 1000;
      if (!title) throw new ConvexError("EMPTY");
    }
    // Another tab may write in between, so recompute from fresh flags if it did.
    for (let attempt = 0; attempt < 3; attempt++) {
      const flags: { id: Id<"todos"> | null; done: boolean }[] = snap.rows.map((r) => ({ ...r }));
      if (op.kind === "add") flags.push({ id: null, done: false });
      else {
        const at = flags.findIndex((r) => r.id === op.id);
        if (at < 0) throw new ConvexError("NOT_FOUND");
        if (op.kind === "toggle") flags[at].done = !flags[at].done;
        else flags.splice(at, 1);
      }
      const bytes = Buffer.from(flags.map((f) => (f.done ? "1" : "0")).join(""));
      const [all, open, done, n] = await Promise.all([
        view(lang, bytes, 0), view(lang, bytes, 1), view(lang, bytes, 2), left(lang, bytes),
      ]);
      const next = await ctx.runMutation(internal.nativeStore.commit, {
        key, lang, version: snap.version, order: [all, open, done], left: n,
        op: op.kind === "add" ? { kind: "add" as const, title: title! } : op,
      });
      if (next === null) return { title, micros };
      snap = next;
    }
    throw new ConvexError("BUSY");
  },
});

// npx convex run native:bench '{"lang":"mk"}'
export const bench = internalAction({
  args: { lang: v.string() },
  returns: v.any(),
  handler: async (ctx, { lang }) => {
    const { TITLE } = await import("./lib/measure");
    const { flags } = await import("./lib/cases");
    const score = await conformAsync({
      clean: (b) => clean(lang, b), view: (b, f) => view(lang, b, f), left: (b) => left(lang, b),
    });
    const spawns: number[] = [];
    for (let i = 0; i < 31; i++) {
      const t = performance.now();
      await clean(lang, Buffer.from(TITLE));
      spawns.push((performance.now() - t) * 1000);
    }
    const spawnMicros = Math.round(spawns.sort((a, b) => a - b)[15]);
    // The program times itself, so process start-up is not in these numbers.
    const inner = async (d: string, b: Uint8Array) => Number((await run(lang, `B${d}`, b)).toString().trim());
    const big = Buffer.from(flags(10000, 1));
    const r = { ...score, cleanNs: await inner("1", Buffer.alloc(0)), view10kNs: await inner("2", big), left10kNs: await inner("3", big) };
    await ctx.runMutation(internal.bench.save, { lang, runtime: "node action", ...r, spawnMicros });
    return { ...r, spawnMicros };
  },
});
