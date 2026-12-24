# Ship todo core

Nightly e98ead44, published 2026-12-20. Archive SHA-256 checked against the one on ship-lang.dev/download.

## Two syntaxes
- Ship has two ways to write the same code: Tree (S-expressions) and Surface. Source files are Tree, including the starter app from `ship new`. `ship edit` refuses Surface: "ship edit expects Tree S-expressions like (fn ...), not Surface syntax".
- The Ship book shows Surface by default, with a switch for Tree under Display.
- `src/todo.sexp` is the source. `build.sh` runs `ship render` on it and saves `dist/todo.surface.txt`, which is what the site shows. Don't edit that file by hand.
- The book also hides the leading `Std.` by default. `ship render` prints it, and the compiler needs it on type names ("unknown type: Bytes").

## Status
- ARM Linux program: 435/435 in a Convex Node action. This is what the site runs.
- JavaScript (`shipc --target js`): 435/435 with `node langs/ship/check-js.mjs`. Not used by the site.
- x86-64 program: 435/435, plus 400 random inputs that matched `spec/reference.mjs`.

## Build
Needs x86-64 Linux. Last built on 2026-12-24 in an `archlinux:latest` container on a temporary InstaBox machine, since deleted. The build takes about 48 seconds on 4 vCPUs.

    pacman -Syu clang lld zig
    bash build.sh src dist

The 2026-12-24 source is tidier than the 2026-12-23 one (no `do` inside `while`, no empty `else`, a doc line on every function). Both native programs came out byte for byte the same.

## Limits found in this nightly
- The download page says glibc 2.39 or later. `ship` runs there, but `shipc` needs 2.44.
- The book describes `--target=wasm32`. This `shipc` rejects it, so there is no WebAssembly build.
- Native builds fail with "use of undefined value '@ship.names'" unless the package contains at least one `#expect` test.
- ship-serve keeps a deleted workspace in memory. Build in a new folder each time.
- The JavaScript target uses BigInt for every Int. In Node on an M5 Pro, on 2026-12-23: clean 5.3 us, view 10k 1.2 ms, left 10k 362 us.
- Convex timings are bimodal between sessions: view 10k took 112 to 117 us in one and 565 to 585 us in others. Cause not found.
- No build time is listed, because the others were timed on a different machine.
