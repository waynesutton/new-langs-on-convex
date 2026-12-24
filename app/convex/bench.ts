import { v } from "convex/values";
import { internalAction, internalMutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { core, WASM_LANGS } from "./lib/core";
import { conform, timeOne, type Timed } from "./lib/measure";

const row = {
  lang: v.string(),
  runtime: v.string(),
  cleanNs: v.number(),
  view10kNs: v.number(),
  left10kNs: v.number(),
  passed: v.number(),
  total: v.number(),
  spawnMicros: v.optional(v.number()),
};

export const save = internalMutation({
  args: row,
  returns: v.null(),
  handler: async (ctx, args) => {
    const old = await ctx.db
      .query("results")
      .withIndex("by_lang", (q) => q.eq("lang", args.lang))
      .unique();
    const next = { ...args, measuredAt: Date.now() };
    if (old) await ctx.db.replace("results", old._id, next);
    else await ctx.db.insert("results", next);
    return null;
  },
});

const timed = v.union(v.literal("cleanNs"), v.literal("view10kNs"), v.literal("left10kNs"));

// The clock moves inside mutations, so these are timed where the apps really run them.
// One function per mutation, because a mutation gets one second of compute.
export const timeInMutation = internalMutation({
  args: { lang: v.string(), fn: timed },
  returns: v.number(),
  handler: async (_ctx, { lang, fn }) => timeOne(core(lang), fn),
});

export const checkInMutation = internalMutation({
  args: { lang: v.string() },
  returns: v.object({ passed: v.number(), total: v.number() }),
  handler: async (_ctx, { lang }) => conform(core(lang)),
});

// npx convex run bench:run
export const run = internalAction({
  args: { lang: v.optional(v.string()) },
  returns: v.any(),
  handler: async (ctx, { lang }) => {
    const out: Record<string, unknown> = {};
    for (const id of lang ? [lang] : WASM_LANGS) {
      // Median of three, so one odd run can't set the number.
      const time = async (fn: Timed) => {
        const runs: number[] = [];
        for (let i = 0; i < 3; i++) runs.push(await ctx.runMutation(internal.bench.timeInMutation, { lang: id, fn }));
        return runs.sort((a, b) => a - b)[1];
      };
      const score: { passed: number; total: number } = await ctx.runMutation(internal.bench.checkInMutation, { lang: id });
      const r = { ...score, cleanNs: await time("cleanNs"), view10kNs: await time("view10kNs"), left10kNs: await time("left10kNs") };
      await ctx.runMutation(internal.bench.save, { lang: id, runtime: "mutation", ...r });
      out[id] = r;
    }
    return out;
  },
});

// sec-check: public. Benchmark numbers only.
export const latest = query({
  args: {},
  returns: v.array(v.object({ ...row, measuredAt: v.number() })),
  handler: async (ctx) =>
    (await ctx.db.query("results").take(50)).map(({ _id, _creationTime, ...r }) => r),
});
