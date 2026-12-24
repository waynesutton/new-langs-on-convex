# Metal 0.1.0

Built from commit cef6953ad8234e7e7a482bd587751843e0406476 of https://github.com/ParkerrDev/metal-lang on 2026-12-24.

## Commands
The compiler runs only on x86-64 Linux. Built on a temporary Debian 13 InstaBox machine, since deleted.

    git clone https://github.com/ParkerrDev/metal-lang.git && cd metal-lang
    git checkout cef6953ad8234e7e7a482bd587751843e0406476 && make metal     # needs make and binutils
    METAL=$PWD/metal sh build.sh SRC_DIR OUT_DIR                            # writes OUT_DIR/todo.wasm

Then, on any machine: `node scripts/check.mjs metal --bench`.

## Measured
- check.mjs: 435/435. No imports, 1,997 bytes.
- 32,000 random titles and lists matched `spec/reference.mjs`. 100,000 todos sort and count correctly.
- Five builds took 1.2 to 1.4 ms and gave identical files. The site lists no build time, because the others were timed on a different machine.

| Build, on an Apple M5 Pro | Bytes | clean ns | view10k ns | left10k ns |
|---|---|---|---|---|
| Named batch exports (shipped) | 1997 | 246 to 264 | 21157 to 22814 | 1187 to 1244 |
| Same, with `FLAGS=--simd` | 2452 | 249 | 21791 to 22142 | 707 to 723 |
| Stream task, a fresh instance per call | 1761 | 52740 to 57733 | 76041 to 79478 | 55135 to 58835 |

## How the bytes get in and out
Metal's memory is private and its procedures take numbers, so it can't use the pointers in `spec/SPEC.md`.
The host writes the input to the module's shared buffer, `map.feed` stores it eight bytes at a time, and
`map.pull` hands the result back the same way. All todo logic is in Metal.

- The module needs WebAssembly multi-memory. Convex, Node 24 and Bun 1.4 load it.
- A failed check inside Metal closes the instance for good. Convex caps titles and lists well below its buffers.
- `left` uses Metal's built-in `countbyte`. The sort and the title cleanup are plain loops.
- Metal's proofs cover pure functions. This code is a task, so it's tested and not proved.

## License
I found no license at the top of the Metal repo. Only its editor extension has one, MIT.

## Docs used
- https://github.com/ParkerrDev/metal-lang/blob/master/docs/web.md
- https://github.com/ParkerrDev/metal-lang/blob/master/docs/tasks.md
- https://docs.convex.dev/functions/runtimes#running-webassembly
