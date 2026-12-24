# Alang todo core

Alang commit 020747d, a tree-walking interpreter written in Go, compiled to
WebAssembly with Go 1.27.5. No model or agent calls, no API keys.

## Layout
- `src/todo.al`: all the logic.
- `host-wasm/main.go`: glue only. Evaluates the embedded source once and exposes
  `alangCall(fn, inputUint8Array, filter)`.
- `check.mjs`, `wasm_exec.js` (copied from the Go toolchain).

## Mapping
Alang has no byte arrays, so both inputs are strings.
- `clean(title) -> str`
- `view(flags, filter) -> list of int` (host writes u32 little endian)
- `left(flags) -> int` (host writes one u32 little endian)

`alangCall` returns a Uint8Array, or a string holding the error message.

## Commands (ROOT = lang-bench)
One-time module download, the only step with network, run in `langs/alang/host-wasm`:

    BOX_NET=1 BOX_PATH=$ROOT/toolchains/go/bin:/usr/bin:/bin \
    BOX_ENV="GOROOT=$ROOT/toolchains/go GOPATH=$ROOT/toolchains/go-cache/path GOMODCACHE=$ROOT/toolchains/go-cache/mod GOCACHE=$ROOT/toolchains/go-cache/build GOTOOLCHAIN=local GOENV=off GOTELEMETRY=off" \
    $ROOT/scripts/box.sh go mod download

Build (offline):

    $ROOT/langs/alang/build.sh

Check:

    BOX_PATH=/opt/homebrew/opt/node@24/bin:/usr/bin:/bin $ROOT/scripts/box.sh node $ROOT/langs/alang/check.mjs

`node scripts/check.mjs alang` does not work: it has no `go-wasm` loader.

## Measured (Apple M5 Pro, Node 24.23.0)
- Conformance: 435/435 shared cases, 17/17 extra clean cases, 100,000 flags correct.
- Clean build (empty GOCACHE, modules already downloaded), 5 runs:
  13609, 18581, 13573, 20236, 24532 ms. Median 18581 ms. The spread was large.
- Cached rebuild: 325 ms.
- Size: 45,596,821 bytes raw, 8,137,345 gzip -9, 5,621,105 brotli. 25 imports.
- Start-up, median of 5 processes: compile 23.4 ms, instantiate and evaluate 64.6 ms,
  first call 3.1 ms, total 90.9 ms (file read not included).
- clean (54 byte title): 111 us.
- 1,000 flags: view 0.93 ms, left 13 us.
- 10,000 flags: view 11.1 ms, left 28 us.
- Lines (non-blank, non-comment): 29 Alang (one is a docstring), 55 Go glue.

## What was easy
- `replace`, `split(" ")`, `join`, comprehensions, `enumerate` over a string and
  `count` map directly onto the spec.
- The `lang` package is embeddable: `New`, `Eval`, `Globals.Get`, `Callable.Call`.

## What went wrong, and workarounds
- No byte length, `ord`, `chr` or bytes type. Strings compare in UTF-8 byte order
  (SPEC 4.3), so `width(c)` gets a character's byte size by comparing it with
  U+007F, U+07FF and U+FFFF. The 120 byte rule is therefore fully in Alang.
- No `\u` or `\x` escapes (SPEC 2.6), so those three characters are literal in the
  source and invisible or odd-looking in some editors. `"\x7f"` typed as an escape
  would stay four characters of text.
- `split()` and `strip()` without arguments follow Unicode whitespace, which would
  remove U+00A0. The code replaces tab, LF, CR with space and uses `split(" ")`.
- No `while` or `break`: `fit` loops over the first 120 characters.
- `go:embed` cannot reach `../src`, so build.sh copies `todo.al` into `host-wasm/`
  for the build and deletes the copy.
- `-trimpath` was added to the requested `-ldflags="-s -w"` so local paths are
  not embedded in the wasm.

## Limits
- Agent, MCP and network code could not be left out. They are in the same `lang`
  package (which imports `internal/llm`), so `go list -deps` still shows the
  Anthropic SDK, genai, the MCP SDK, `net/http` and `os/exec` (521 packages).
  Removing them means editing Alang's source. They are never called here.
  This is very likely most of the 45 MB, but that was not measured.
- Only valid UTF-8 titles are handled, as the spec states. Invalid bytes would be
  decoded as U+FFFD by character iteration.
- Timings are interpreter timings through JS to Go copies, not compiled code.

## Docs used
Read from the local copy at `toolchains/alang-src`: `SPEC.md` (sections 2.6, 4.3,
6, 15), `lang/value.go`, `lang/interp.go`, `lang/builtins.go`,
`cmd/playground/main.go`. No web pages were used.
