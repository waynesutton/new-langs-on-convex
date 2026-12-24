# Mk 0.15.0 todo core

Status: native passes 435/435. Unofficial wasm build passes 435/435.

## Commands

    ROOT/langs/mk/build.sh              # aarch64-macos, aarch64-linux, x86_64-linux into dist/
    node ROOT/scripts/check.mjs mk
    printf B1 | ROOT/scripts/box.sh ROOT/langs/mk/dist/todocore-aarch64-macos
    ROOT/langs/mk/build-wasm.sh         # UNOFFICIAL, writes wasm/todocore.wasm
    node ROOT/scripts/check.mjs mk/wasm --bench

## Measured

Clean build wall time, `mk build --release --no-cache` through box.sh, median of 5, one target each:

| Target | Median ms | Runs |
|---|---|---|
| aarch64-macos | 1872 | 2301, 1984, 1756, 1872, 1550 |
| aarch64-linux | 2602 | 983, 1115, 2602, 5482, 3372 |
| x86_64-linux | 2093 | 2127, 1855, 2093, 2560, 1817 |

The spread is large (other work was probably running on the machine), so treat these as rough.

| Artifact | Bytes | gzip -9 |
|---|---|---|
| dist/todocore-aarch64-macos | 118416 | 42968 |
| dist/todocore-aarch64-linux | 92784 | 42341 |
| dist/todocore-x86_64-linux | 96248 | 44818 |
| wasm/todocore.wasm (unofficial) | 1693 | 817 |

B workloads on aarch64-macos, ns per call, median of 5 program runs (range):

| Workload | ns |
|---|---|
| 1 clean, 52 byte title | 32 (32 to 33) |
| 2 view all, 10,000 flags | 19418 (17019 to 21887; an earlier session of runs gave about 15900) |
| 3 left, 10,000 flags | 1398 (1397 to 1401; earlier about 1250) |

Unofficial wasm in Node (`--bench`, includes copying input into wasm memory), two runs:
clean 146 and 216, view10k 22882 and 28083, left10k 2712 and 4184.

Max RSS of one 'L' call on macOS (/usr/bin/time -l): 2 MB.

Source lines (non-blank, non-comment): src/core/core.mk 73, src/native/main.mk 99 (172 Mk total);
wasm/src/main.mk 20; build.sh 11; build-wasm.sh 34.

Rebuilding twice gave byte-identical dist/ files (shasum).

## Linux executables

Checked with `file` and by reading the ELF headers. They were not run.

- Both are ET_EXEC, statically linked, stripped. No PT_INTERP, no PT_DYNAMIC, no GLIBC version strings.
  No glibc is needed.
- macOS binary loads only /usr/lib/libSystem.B.dylib.
- x86_64 baseline CPU is x86-64-v2 (reference, "Targets" and CPU features).
- Untested: behaviour inside a Node server action (runtime memory reservations, kernel version needs).
- Mk's docs say aarch64-macos is "Preliminary: never run by the project". This port did run on it and passed.

## WebAssembly and LLVM IR

- No wasm target. The reference's target table lists x86_64 and aarch64 targets only.
- Mk does emit textual LLVM IR internally (doc/compiler.md). The only way to get it out is
  `--emit-ll <dir>`, a hidden flag that cmd/mk/build.go describes as "benchmark and tooling only".
- `x86_64-freestanding` (no OS) is official, but it is x86_64 only.

Unofficial route (build-wasm.sh), not supported by Mk and likely to break between versions:

1. Build wasm/src (exports over the same src/core) for x86_64-freestanding with `--emit-ll --lto off`.
2. sed the IR: target triple to wasm32, drop the datalayout and x86 function attributes.
3. Compile with the bundled clang, link with the bundled wasm-ld. No imports.

It works because the core passes pointers and i64 lengths as separate values, so retargeting from
64 bit to 32 bit pointers did not move anything the code depends on. That is not guaranteed for
other Mk programs: IR made for one target is not portable in general, and passing tests is the only
evidence here. Things that went wrong on the way:

- `view` is a Mk keyword, so the export is `view_` and the IR is renamed with sed.
- support.ll and std.free hold x86 inline asm and do not compile for wasm32. Both are left out, and a
  20 byte source stub in the script makes a failed bounds or overflow check trap. The stub is LLVM IR.
- A freestanding bin has no `Main`, and mk checks every .mk file of a package, so the wasm source
  cannot sit in the native package's src/. It lives in wasm/ with its own pkg.mk.

## What was easy

- Cross compiling: `--target aarch64-linux` or `x86_64-linux` from macOS with no SDK, static by default.
- Slices with bounds checks; the three functions are short and direct.
- Compiler errors named the fix.

## What went wrong, and workarounds

- Byte string literals are ASCII only, so the title is a `str` read with `.AsBytes()`.
- `runtime.MonotonicNanos` needs `import std.runtime`.
- Sorting a local array needs `(mut s[..]).Sort(...)`.
- No black box function was found in the std docs. 'B' reads the input length, input pointer and output
  pointer through `std.mmio.Load` (volatile) on every call and stores the result with `std.mmio.Store`,
  which needs `unsafe` and `unsafe_modules` in pkg.mk.

## Docs used

Read from the toolchain doc/ folder. These files are also in the repo, except std-api.md, which ships only with the toolchain.

- https://zerodayokay.github.io/Mk-Lang/
- https://github.com/zerodayokay/Mk-Lang/blob/HEAD/doc/overview.md
- https://github.com/zerodayokay/Mk-Lang/blob/HEAD/doc/reference.md
- https://github.com/zerodayokay/Mk-Lang/blob/HEAD/doc/tools.md
- https://github.com/zerodayokay/Mk-Lang/blob/HEAD/doc/compiler.md
- https://github.com/zerodayokay/Mk-Lang/blob/HEAD/doc/std/libc.md
- https://github.com/zerodayokay/Mk-Lang/blob/HEAD/doc/std/raw.md
- https://github.com/zerodayokay/Mk-Lang/blob/HEAD/cmd/mk/build.go
