// sec-check: public. No sign-in by design: a list is reachable only with the
// random key held in the visitor's browser. Titles are private to that key.
import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { core, WASM_LANGS } from "./lib/core";
import { checkKey, limitWrites, MAX_TITLE_BYTES, MAX_TODOS } from "./lib/guard";

const enc = new TextEncoder();
const dec = new TextDecoder();
const filter = v.union(v.literal(0), v.literal(1), v.literal(2));

export async function readList(ctx: QueryCtx, list: string, lang: string) {
  return await ctx.db
    .query("todos")
    .withIndex("by_list_and_lang", (q) => q.eq("list", list).eq("lang", lang))
    .take(MAX_TODOS);
}
export const toFlags = (rows: { done: boolean }[]) =>
  Uint8Array.from(rows, (r) => (r.done ? 49 : 48));

function wasmOnly(lang: string) {
  if (!WASM_LANGS.includes(lang)) throw new ConvexError("UNKNOWN_LANGUAGE");
}

export const list = query({
  args: { key: v.string(), lang: v.string(), filter },
  returns: v.object({
    left: v.number(),
    total: v.number(),
    todos: v.array(v.object({ _id: v.id("todos"), title: v.string(), done: v.boolean() })),
  }),
  handler: async (ctx, { key, lang, filter }) => {
    checkKey(key);
    const rows = await readList(ctx, key, lang);
    let order: ArrayLike<number>, left: number;
    if (WASM_LANGS.includes(lang)) {
      const c = core(lang);
      const flags = toFlags(rows);
      order = c.view(flags, filter);
      left = c.left(flags);
    } else {
      const saved = await ctx.db
        .query("orders")
        .withIndex("by_list_and_lang", (q) => q.eq("list", key).eq("lang", lang))
        .unique();
      order = saved?.order[filter] ?? [];
      left = saved?.left ?? 0;
    }
    const todos = Array.from(order, (i) => rows[i])
      .filter((r) => r !== undefined)
      .map(({ _id, title, done }) => ({ _id, title, done }));
    return { left, total: rows.length, todos };
  },
});

export const add = mutation({
  args: { key: v.string(), lang: v.string(), title: v.string() },
  returns: v.object({ title: v.string() }),
  handler: async (ctx, { key, lang, title }) => {
    checkKey(key);
    wasmOnly(lang);
    await limitWrites(ctx, "write");
    const bytes = enc.encode(title);
    if (bytes.length > MAX_TITLE_BYTES) throw new ConvexError("TOO_LONG");
    if ((await readList(ctx, key, lang)).length >= MAX_TODOS) throw new ConvexError("LIST_FULL");
    const out = core(lang).clean(bytes);
    if (out.length === 0) throw new ConvexError("EMPTY");
    const clean = dec.decode(out);
    await ctx.db.insert("todos", { list: key, lang, title: clean, done: false });
    return { title: clean };
  },
});

export const toggle = mutation({
  args: { key: v.string(), id: v.id("todos") },
  returns: v.null(),
  handler: async (ctx, { key, id }) => {
    checkKey(key);
    const row = await ctx.db.get("todos", id);
    if (!row || row.list !== key) throw new ConvexError("NOT_FOUND");
    wasmOnly(row.lang);
    await limitWrites(ctx, "write");
    await ctx.db.patch("todos", id, { done: !row.done });
    return null;
  },
});

export const remove = mutation({
  args: { key: v.string(), id: v.id("todos") },
  returns: v.null(),
  handler: async (ctx, { key, id }) => {
    checkKey(key);
    const row = await ctx.db.get("todos", id);
    if (!row || row.list !== key) throw new ConvexError("NOT_FOUND");
    wasmOnly(row.lang);
    await limitWrites(ctx, "write");
    await ctx.db.delete("todos", id);
    return null;
  },
});
