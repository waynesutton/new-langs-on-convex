import { v } from "convex/values";
import { internalAction, internalMutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { core, WASM_LANGS } from "./lib/core";
import { measure } from "./lib/measure";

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

// npx convex run bench:run
export const run = internalAction({
  args: { lang: v.optional(v.string()) },
  returns: v.any(),
  handler: async (ctx, { lang }) => {
    const out: Record<string, unknown> = {};
    for (const id of lang ? [lang] : WASM_LANGS) {
      const r = measure(core(id));
      await ctx.runMutation(internal.bench.save, { lang: id, runtime: "convex", ...r });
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
