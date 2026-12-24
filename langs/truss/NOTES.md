# Truss notes

Truss 1.0.0, commit 281b961. Native ABI (Truss has no WebAssembly target).

## Commands

- Rebuild: `langs/truss/build.sh` (locks, checks every proof, links, copies to `dist/`).
- Linux: `TARGET=aarch64-unknown-linux-gnu langs/truss/build.sh`, or `x86_64-unknown-linux-gnu`.
- Test: `node scripts/check.mjs truss`
- Benchmark: `printf B1 | dist/todo-aarch64-apple-darwin` (B1 clean, B2 view of 10,000 flags, B3 left of 10,000 flags).
- Toolchain install, from ROOT, with `toolchains/truss.workspace` present:
  `BOX_PATH=$PWD/toolchains/rust/bin:/usr/bin:/bin:/usr/sbin:/sbin BOX_ENV="CARGO_HOME=$PWD/toolchains/cargo-home RUSTUP_HOME=$PWD/toolchains/rustup-home" scripts/box.sh /bin/sh langs/truss/install-truss-relative.sh $PWD/toolchains/truss`
  The run that succeeded used the same edits with a hard-coded source path. This saved copy was only syntax checked.

## Measured

- Tests: 435 of 435. Also 316 extra cases against the reference, no differences: 300 random byte
  titles including invalid UTF-8, and view and left at 0, 10,001, 100,000 and 1,048,574 flags.
- Clean build, median of 5: 673 ms (677, 676, 667, 658, 673). Includes checking all proofs. Output is byte for byte reproducible.
- Toolchain bootstrap: 104 s, offline, no crates needed. About 74 s is Cargo, the rest is Truss building itself twice and replaying its proofs.
- Artifact: 34,432 bytes on macOS, 11,548 on ARM64 Linux, 19,051 on x86-64 Linux.
- Source: 479 lines, not counting blanks and comments (contract 67, core 261, program 72, benchmark 73, manifests 6).
- Median ns per call, 5 runs: clean 443, view10k 99,881, left10k 6,988.
- Input limit: 1,048,576 bytes of stdin. More exits with status 3.

## What is proved

Checked at build time for every input by the self-hosted compiler. The Rust bootstrap checker accepts the same source.

- `left` returns exactly the number of '0' bytes.
- `view` with filter 1 returns exactly as many indexes as there are '0' bytes, and with filter 2 as many as '1' bytes.
- `view` never returns more indexes than there are flags, and every index it returns is inside the list.
- `clean` returns at most 120 bytes, does not start or end with a space, and contains no line feed or carriage return.
- All three always finish and never trap (bad index, overflow), when the caller gives a big enough buffer.

Five deliberate bugs (counting the wrong byte, cutting at 121, not trimming, letting CR through, wrong done flag) were each rejected by both checkers.

## What is not proved, only tested

- That `view` lists the right indexes in the right order.
- That `clean` keeps the right bytes, collapses each run to one space, removes tabs, and never splits a UTF-8 character.
- stdin, stdout, argument parsing and the little endian output in `todo/main.truss`, and the benchmark.
- The Linux binaries were built, not run.
- The proofs rest on the Truss checkers and code generator being right.

## What was easy

- The contract reads like the spec, and a wrong loop is reported with the exact clause it breaks.
- Cross-compiling to Linux is one flag, with no linker or SDK.
- Fast builds, small static binaries.

## What went wrong, and workarounds

- Sandbox and installer: the compiler lists every parent folder looking for `truss.workspace` ("could not read workspace
  source map"), then opens every parent of an absolute output path ("could not publish executable"). box.sh denies both
  above ROOT. Fixed without touching box.sh: a comment-only `toolchains/truss.workspace` ends the search, and the
  installer copy uses relative paths. `build.sh` does the same.
- Linker and rust-objcopy warnings during the Cargo step (xcrun cache denied, libLLVM.dylib missing) were harmless.
- The published proof format (`package.proof`) does not support these declarations, and an app that uses library
  packages needs one for every provider. So this port uses no library packages. It calls the host `read` and
  `monotonic_clock` operations directly, and `src/core/package.truss` leaves out its `requires` line.
- The two checkers differ in strength. The bootstrap also proved "no tab in the output". The self-hosted one ran out of
  proof-search budget, so that clause was dropped. Several small helpers in `core.truss` exist only to keep proofs small.
- `read_byte` does not compile for x86-64 Linux, so input uses the host `read`.

## Docs used

Read from the local source tree at toolchains/truss-src. Same pages online (links not opened):

- [docs/language/01-getting-started.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/01-getting-started.md)
- [docs/language/03-values-and-control-flow.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/03-values-and-control-flow.md)
- [docs/language/05-ownership-and-borrowing.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/05-ownership-and-borrowing.md)
- [docs/language/07-packages-and-providers.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/07-packages-and-providers.md)
- [docs/language/08-effects-and-host-interfaces.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/08-effects-and-host-interfaces.md)
- [docs/language/09-writing-contracts.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/09-writing-contracts.md)
- [docs/language/10-proving-a-contract.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/10-proving-a-contract.md)
- [docs/language/13-reusing-proofs.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/13-reusing-proofs.md)
- [docs/language/reference-language.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/reference-language.md)
- [docs/language/reference-toolchain.md](https://github.com/finiteloop/truss/blob/281b961/docs/language/reference-toolchain.md)
- [skills/truss-package-author/SKILL.md](https://github.com/finiteloop/truss/blob/281b961/skills/truss-package-author/SKILL.md)
