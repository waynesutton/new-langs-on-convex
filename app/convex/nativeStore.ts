import { ConvexError, v } from "convex/values";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { checkKey, limitWrites, MAX_TODOS } from "./lib/guard";
import { readList } from "./todos";

const rows = v.array(v.object({ id: v.union(v.id("todos"), v.null()), done: v.boolean() }));
const snapshot = v.object({ version: v.number(), rows });

async function load(ctx: MutationCtx, key: string, lang: string) {
  const saved = await ctx.db
    .query("orders")
    .withIndex("by_list_and_lang", (q) => q.eq("list", key).eq("lang", lang))
    .unique();
  const todos = await readList(ctx, key, lang);
  return { saved, version: saved?.version ?? 0, rows: todos.map((t) => ({ id: t._id, done: t.done })) };
}

export const begin = internalMutation({
  args: { key: v.string(), lang: v.string() },
  returns: snapshot,
  handler: async (ctx, { key, lang }) => {
    checkKey(key);
    await limitWrites(ctx, "native");
    const { version, rows } = await load(ctx, key, lang);
    return { version, rows };
  },
});

// Returns null when saved, or a fresh snapshot when another write got in first.
export const commit = internalMutation({
  args: {
    key: v.string(), lang: v.string(), version: v.number(), order: v.array(v.array(v.number())), left: v.number(),
    op: v.union(
      v.object({ kind: v.literal("add"), title: v.string() }),
      v.object({ kind: v.literal("toggle"), id: v.id("todos") }),
      v.object({ kind: v.literal("remove"), id: v.id("todos") }),
    ),
  },
  returns: v.union(v.null(), snapshot),
  handler: async (ctx, { key, lang, version, order, left, op }) => {
    checkKey(key);
    const now = await load(ctx, key, lang);
    if (now.version !== version) return { version: now.version, rows: now.rows };
    if (op.kind === "add") {
      if (now.rows.length >= MAX_TODOS) throw new ConvexError("LIST_FULL");
      await ctx.db.insert("todos", { list: key, lang, title: op.title, done: false });
    } else {
      const row = await ctx.db.get("todos", op.id);
      if (!row || row.list !== key || row.lang !== lang) throw new ConvexError("NOT_FOUND");
      if (op.kind === "toggle") await ctx.db.patch("todos", op.id, { done: !row.done });
      else await ctx.db.delete("todos", op.id);
    }
    const next = { list: key, lang, order, left, version: version + 1 };
    if (now.saved) await ctx.db.replace("orders", now.saved._id, next);
    else await ctx.db.insert("orders", next);
    return null;
  },
});
