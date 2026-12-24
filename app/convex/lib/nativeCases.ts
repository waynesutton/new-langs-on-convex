import { all } from "./cases";
import type { Case } from "./measure";

type Async = {
  clean(b: Uint8Array): Promise<Uint8Array>;
  view(b: Uint8Array, f: number): Promise<ArrayLike<number>>;
  left(b: Uint8Array): Promise<number>;
};
export async function conform(c: Async) {
  const cases = all() as Case[];
  let passed = 0;
  for (const t of cases) {
    const got: any = t.fn === "view" ? await c.view(t.input, t.filter!) : await c[t.fn](t.input);
    if (typeof got === "number" ? got === t.want : got.length === (t.want as Uint8Array).length && Array.from(got).every((x, i) => x === (t.want as Uint8Array)[i])) passed++;
  }
  return { passed, total: cases.length };
}
