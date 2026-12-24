// Times each language's real module in this browser, one after another.
import { core } from "../convex/lib/core";
import { flags } from "../convex/lib/cases";
import { time } from "../convex/lib/measure";

onmessage = (e: MessageEvent<string[]>) => {
  const big = flags(10000, 1);
  for (const id of e.data) {
    try {
      const c = core(id);
      postMessage({ id, ns: time(() => c.view(big, 0), 6) });
    } catch (err) {
      postMessage({ id, error: String(err) });
    }
  }
  postMessage({ done: true });
};
