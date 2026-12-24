# Blood 0.0.20

## Commands
    ./build.sh                  # default --release build, writes todo.wasm
    OPT=s ./build.sh            # adds --opt s (OUT=name.wasm changes the output name)
    node scripts/check.mjs blood --bench   # from ROOT

build.sh copies src/ to .tmp/blood/build and runs, inside scripts/box.sh, with
BLOOD_CC and BLOOD_WASM_LD set to toolchains/mk/llvm/bin (LLVM 21.1.8):

    blood build . --release --target wasm32-unknown-unknown --emit cdylib -o todo.wasm

## Measured
- check.mjs: 435/435.
- Clean build (compiler HOME and store removed, BLOOD_OBJ_CACHE=0, prebuilt std-store), 5 runs:
  659, 664, 668, 657, 654 ms. Median 659 ms.
- Lines (non-blank, non-comment): 70 (todo.blood 61, package.blood 9).
- Imports: 0. No imports.mjs needed.

| Setting | Bytes | Gzip (check.mjs) | clean ns | view10k ns | left10k ns |
|---|---|---|---|---|---|
| --release (shipped) | 4920 | 2037 | 134 | 13949 | 5294 |
| --opt s (smallest) | 4148 | 1791 | 131 | 14026 | 5266 |
| --opt z | 4198 | 1823 | 132 | 16887 | 6765 |
| --opt 2 and --opt 3 | 4920 | 2037 | 131 to 134 | 14201 to 14454 | 5162 to 5352 |

Each bench row is one run, so treat small differences as noise.

## What was easy
- `[u8]` in an `@export` signature is (ptr, len), which matches the input side of the ABI.
- The whole port passed on the first build, with no imports and no allocator use.

## Workarounds and limits
- Exports cannot return slices, and a `mut [u8]` output would add a length argument the ABI
  does not have. The output is instead `mut out: Title` / `mut out: Indexes`, `@repr(C)` structs
  around a fixed array, which cross the C ABI as one pointer. No raw pointers or `std.Unsafe`.
  docs/guide/ffi.md describes `mut s: S` as `S *` under imports; it also works for exports here.
- The array sizes are fixed: view holds at most 100,000 indexes (more would trap with a bounds
  check), and clean's buffer is 4096 bytes, the spec's input limit.
- outPtr must be 4 byte aligned for view.
- The compiler trusts the host that each output pointer really has room for the whole struct.
- Integer overflow and bounds checks stay on in release builds (not disabled here).
- macOS Apple clang has no wasm32 backend, so the LLVM 21.1.8 clang and wasm-ld are required.
- The module also exports `__wasm_call_ctors` (set as manifest init), `blood_alloc`,
  `blood_free` and `__blood_last_trap_ptr`. Only the first is called.
- Blood calls itself early pre-alpha with no backward compatibility before 1.0.

## Docs used
- https://github.com/anomalyco/blood/blob/main/docs/targets.md
- https://github.com/anomalyco/blood/blob/main/docs/guide/ffi.md
- https://github.com/anomalyco/blood/blob/main/skills/blood/SKILL.md
- https://github.com/anomalyco/blood/tree/main/bench/wasm/blood
- Bundled: toolchains/blood/share/skill, `blood guide ffi`, `blood guide perf`
