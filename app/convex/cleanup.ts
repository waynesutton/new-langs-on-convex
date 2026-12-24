import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

const BATCH = 100;

// Lists are throwaway demos, so every one is emptied on the hour. Open pages see it at once.
// A list goes in one piece, todos and saved order together, so no page shows half of it.
export const reset = internalMutation({
  args: { before: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const before = args.before ?? Date.now();
    const todos = await ctx.db.query("todos").withIndex("by_creation_time", (q) => q.lt("_creationTime", before)).take(BATCH);
    const orders = await ctx.db.query("orders").withIndex("by_creation_time", (q) => q.lt("_creationTime", before)).take(BATCH);
    const lists = new Map([...todos, ...orders].map((r) => [`${r.list} ${r.lang}`, r]));
    for (const { list, lang } of lists.values()) {
      for (const table of ["todos", "orders"] as const) {
        const rows = await ctx.db.query(table).withIndex("by_list_and_lang", (q) => q.eq("list", list).eq("lang", lang)).take(BATCH);
        for (const r of rows) await ctx.db.delete(table, r._id);
      }
    }
    if (todos.length === BATCH || orders.length === BATCH) await ctx.scheduler.runAfter(0, internal.cleanup.reset, { before });
    return null;
  },
});
