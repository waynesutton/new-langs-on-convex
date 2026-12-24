import { ConvexError } from "convex/values";
import { RateLimiter, MINUTE } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";

export const MAX_TODOS = 30;
export const MAX_TITLE_BYTES = 2000;

const limiter = new RateLimiter(components.rateLimiter, {
  write: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 20 },
  writeAll: { kind: "token bucket", rate: 1500, period: MINUTE, capacity: 300, shards: 5 },
  native: { kind: "token bucket", rate: 40, period: MINUTE, capacity: 20 },
  nativeAll: { kind: "token bucket", rate: 200, period: MINUTE, capacity: 40 },
});

// The list key is the only thing guarding a list, so refuse guessable ones.
export function checkKey(key: string) {
  if (!/^[0-9a-f]{32}$/.test(key)) throw new ConvexError("BAD_KEY");
}

// Limits key on the caller's IP. The list key comes from the client, so a
// script could mint a new one for every call.
export async function limitWrites(ctx: MutationCtx, kind: "write" | "native") {
  const { ip } = await ctx.meta.getRequestMetadata();
  const mine = await limiter.limit(ctx, kind, { key: ip ?? "unknown" });
  const all = mine.ok ? await limiter.limit(ctx, `${kind}All`) : mine;
  if (!all.ok) throw new ConvexError("SLOW_DOWN");
}
