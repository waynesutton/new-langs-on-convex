import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // `list` is a random 128-bit key the visitor's browser holds. It is the only
  // way to reach a list, so it is never returned by any function.
  todos: defineTable({
    list: v.string(),
    lang: v.string(),
    title: v.string(),
    done: v.boolean(),
  }).index("by_list_and_lang", ["list", "lang"]),
  // Native programs can't run in a query, so the action that ran one saves the
  // order it returned. `order` holds indexes for all, open and done.
  orders: defineTable({
    list: v.string(),
    lang: v.string(),
    order: v.array(v.array(v.number())),
    left: v.number(),
    version: v.number(),
  }).index("by_list_and_lang", ["list", "lang"]),
  results: defineTable({
    lang: v.string(),
    runtime: v.string(),
    cleanNs: v.number(),
    view10kNs: v.number(),
    left10kNs: v.number(),
    passed: v.number(),
    total: v.number(),
    spawnMicros: v.optional(v.number()),
    measuredAt: v.number(),
  }).index("by_lang", ["lang"]),
});
