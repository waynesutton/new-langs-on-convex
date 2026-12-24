# UltraLang 0.83.0 port of the todo core

Result: `node scripts/check.mjs ultra --bench` gives 435/435, but only because
`src/abi32.ultra` rewrites the module. The compiler's own output scores 0/435.

## Commands

    ./build.sh

which runs, all through `scripts/box.sh` with `ULTRA_LIB_PATH` set:

    ultrac build src/todo.ultra --target wasm -o core.wasm
    ultra build src/abi32.ultra -o abi32
    abi32 core.wasm todo.wasm strip
    abi32 core.wasm todo.full.wasm
    ultra test src/todo.ultra          (6 passed)
    ultra check src/todo.ultra         (OK, no invariants in this file)
    ultra check src/model.ultra        (1 invariant, 28 states, exhaustive:true)

The last three are not part of build.sh.

## Sizes

| module | bytes | gzip -9 |
| --- | --- | --- |
| core.wasm, raw ultrac output, i64 ABI, 0/435 | 6050 | 2389 |
| todo.full.wasm, i32 wrappers, source capsule kept | 6119 | 2429 |
| todo.wasm, i32 wrappers, capsule dropped (shipped) | 3044 | 1525 |

No imports. Exports a memory.

## Time and lines

- `build.sh`, clean, median of 5: 277 ms (287, 277, 271, 277, 331).
- `ultrac build` of todo.ultra alone, median of 5: 19 ms.
- Non-blank, non-comment lines: todo.ultra 148 (82 before the tests),
  abi32.ultra 139, model.ultra 25.

## ABI findings

- Every exported parameter and result is i64 (BigInt in JS), even when the
  source says `i32`. The host's numbers throw "Cannot convert ... to a BigInt".
- Memory is exported as `memory`, 1 MiB initial. `ptr_read_u8`, `ptr_write_u8`,
  `ptr_read_i32` and `ptr_write_i32` work on host-chosen addresses.
- The heap pointer starts low in the same memory. The three functions do not
  allocate, so inPtr 131072 and outPtr 262144 are safe here. A host that also
  called allocating code would need to reserve its buffers.
- The module embeds its full source, comments included, in a custom section
  named `ultralang`.

## Workarounds

- `ultra build --target wasm` did not produce wasm: with the path first it wrote
  a 12 MB Mach-O file, and with `--target` first it failed. `ultrac` is used.
- Neither binary has `--strip` (`ultrac` rejects it). abi32 drops custom
  sections itself.
- abi32 appends three i32 wrapper functions (zero-extend, call, wrap) and points
  the exports at them. It is written in UltraLang, but it emits wasm bytes by
  hand (using `binfmt/wasm` helpers), so it is ABI glue outside the language's
  own export support. It rejects modules with imports.
- `ultra run abi32.ultra` fails in the sandbox because it binds a control
  socket, so build.sh compiles abi32 with `ultra build` first.
- `ultrac test` fails in the sandbox (it writes to /tmp). `ultra test` works.
- `file_write path data` with two variables needs the path as a `bytes` value.
- `arg_count` cannot be used inside a larger expression; bind it first.

## What was easy

The core is short: raw pointer reads and writes, `while`, and helper `fn`s all
compiled to wasm on the first try. `test` blocks and `check` run quickly.

## Limits

- `model.ultra` checks todo counts only. It says nothing about titles, order or
  the wasm code.
- No proof of the three exported functions; they are `io`, not model checked.

## Docs

- `ultra spec`
- https://ultra.leostera.dev/
- https://github.com/leostera/ultralang/blob/main/.agents/AGENTS.md
- https://github.com/leostera/ultralang/blob/main/evals/lib/wasm-worker.ts
