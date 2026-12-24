# Rattle in the playground

On December 24, 2026, I ran the shared [todo cases](../../spec/cases.mjs) in [Rattle Playground](https://rattleplayground.dev/). [Mabon Gwyn](https://x.com/mabon_gwyn/status/2136121652970700818) built the playground and [explained how it runs edited programs](https://rattleplayground.dev/blog). The compiler comes from [Anthropic](https://github.com/anthropics/rattle).

| Function | Passed | What matched |
| --- | ---: | --- |
| `clean` | 224/224 | Every UTF-8 byte, including titles cut at 120 bytes |
| `view` | 110/110 | Every index in order, including all 10,000 entries in the largest list |
| `left` | 101/101 | Every count, including 5,941 open todos in the largest list |

The compiler checked the proof for `left` with **Prove + run**. I adapted the playground’s loop example to count ASCII zero bytes. I checked the 101 outputs separately against the reference. The other two functions ran with **Run**, which skips proofs.

The playground runs on AWS Lambda. [Rattle targets x86-64 Linux](https://github.com/anthropics/rattle#open-questions), and this project’s native Convex actions use ARM64. There’s no Rattle binary or Convex timing in this repo.

## Reproduce the 334 title and sorting checks

Each command prints one Rattle program with a different `main` and the same [two functions](src/todo.rt). They can run in any order.

1. Agent: Generate each batch from the repo root.

   ```sh
   node langs/rattle/cases.mjs clean 1 112
   node langs/rattle/cases.mjs clean 113 224
   node langs/rattle/cases.mjs view 1 109
   node langs/rattle/cases.mjs view 110 110
   ```

2. Agent: For each batch, replace `src/main.rt` in the [Rust dialect example](https://rattleplayground.dev/#bank) with the program and press **Run**. The playground replays saved answers for unchanged examples.
3. Agent: Check that each requested case number appears once with `true`. The four batches print 112, 112, 109 and 1 results respectively. The last program compares the whole 10,000-item list.

The [two playground links](../../app/src/data/rattle.json) on the site open short examples. The counter link includes its AnTT specification and loop invariant. The links contain only example code.
