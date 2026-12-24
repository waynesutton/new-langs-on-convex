# zerolang 0.17.0

There is no source language. `src/todo.hex` is the program: WebAssembly bytes, one instruction per
line, with byte offsets and comments. `dist/todo.wasm` is those same bytes with the text removed.

## How the bytes were made
- An AI agent (Claude) chose and encoded every instruction, LEB128 constant, section size and slot
  size directly as hex. No wat2wasm, clang or other assembler was used.
- Text scripts did three clerical jobs: writing the runs of `00` slack lines, applying a few
  find-and-replace edits to the hex text, and counting lines. `zero fmt` wrote the offsets.
- `zero pack` turned the hex text into the file. It does not assemble anything.

## Commands (all through scripts/box.sh, ZERO = toolchains/zero/zero)
- Build: `./build.sh`, which runs `ZERO pack --file src/todo.hex --out dist/todo.wasm`
- `ZERO fmt --file src/todo.hex --target wasm32-browser`: ok, canonical
- `ZERO lint --file src/todo.hex --target wasm32-browser`: ok, `lint-clean`
- `ZERO lint-offsets --file src/todo.hex --target wasm32-browser`: ok, `offsets-match`
- `ZERO validate-wasm --wasm dist/todo.wasm --target wasm32-browser --require-padded`: ok, `valid`
- `ZERO verify-wasm-leaf --wasm dist/todo.wasm --target wasm32-browser`: ok, `verified`,
  3 functions, 6 of 6 loops bounded, 12 memory operations in bounds
- `ZERO fuzz --wasm dist/todo.wasm --invoke left --iterations 5000 --seed 2`: ok, `fuzz-clean`
- Same with `--invoke clean` and `--invoke view` (seeds 1 and 2): refused, `fuzz-crashed`, exit 1.
  Every trap was one of the deliberate entry checks (`unreachable` at 0x76, 0x81, 0x8c in clean and
  0x17b, 0x186, 0x191 in view), because the fuzzer passes random pointers and lengths. About 94% of
  cases stopped there, so fuzzing says little about the bodies of these two functions.
- `node scripts/check.mjs zerolang --bench`: 435/435 cases

The verifier proves loops end and memory stays in bounds. It does not prove the answers are right.
That rests on the shared cases plus a scratch comparison with spec/reference.mjs: 209,535 checks,
0 differences (every flag length 0 to 300, 100,000 and 131,072 flags, bytes other than 0 and 1,
200,000 random titles, unaligned pointers, no store past 4 * len, traps on bad arguments).

## Numbers
- Artifact: 884 bytes, 448 gzipped, no imports.
- Build: median 57.8 ms of 5 clean runs (279.0, 68.9, 40.4, 57.8, 56.2). This only packs bytes.
- 310 instruction lines: clean 133, view 83, left 94. They hold 581 authored bytes counting the
  local declarations. The other 303 bytes are module header, slot framing and `00` slack.
  The whole .hex file has 350 non-blank, non-comment lines.
- Bench, ns per call, five runs of the final bytes: clean 140 to 305, view 10k 10,536 to 29,903,
  left 10k 235 to 608. Other work was running on the machine, so treat these as rough.
  They include the harness copying data in and out.

## Limits
- Memory is fixed at 13 pages (851,968 bytes). The profile bans memory.grow.
- ptr and out up to 262,144, len up to 131,072. Anything else traps instead of returning.
- `left` uses SIMD, 64 bytes per step, with a scalar loop for the rest. The scalar version was not
  built or timed separately. `clean` and `view` are scalar.

## What was easy
- Wasm branches use nesting depth, so inserting bytes never meant recomputing a jump.
- The verifier names the exact byte it cannot prove. The first full draft was valid wasm.
- 256-byte slots keep the other functions at the same offsets while one is edited.

## What went wrong, and the workarounds
- `fmt` and `lint` without `--target wasm32-browser` read the file as native code and refuse it with
  `opcode-not-allowed` (opcode 6d, the "m" of "\0asm").
- `verify-wasm-leaf` refused two drafts with `memory-out-of-bounds`:
  - In `clean`, it lost the bound on the cut position inside the countdown loop. Two `k & 127` masks
    state it again. They never change the value, since k is at most 120 there.
  - In `left`, it could not relate `len & -64` to `len`. The loop now tests `i + 64 > len` directly.
- `lint` read repeated `; locals:` comments as labels and refused with `label-duplicate`. Reworded.
- `zero skills list` failed with `skills-not-found`: the single binary has no skills folder beside it.
- `<command> --help` is not supported (`validate-wasm has no flag --help`). Only `zero --help` works.
- `fuzz --wasm` needs `--invoke` for a module with several exports, else `no-export`.
- The project commands (`new`, `create`, `write`, `verify --project`) do not support wasm targets in
  this build according to the contract, so there is no receipt or revision history here.

## Sources used
- https://github.com/vercel-labs/zerolang/blob/main/docs/wasm-contract.md (profile, slots, padding)
- https://github.com/vercel-labs/zerolang/blob/main/examples/ocean-wasm/src/wasm32/ocean.hex (format)
- https://github.com/vercel-labs/zerolang/blob/main/src/wasm/verify-leaf.ts (loop and bounds rules)
- https://zerolang.ai/docs/wasm (overview for the same material)
