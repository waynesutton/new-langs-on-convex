#!/bin/sh
# Rebuilds alang.wasm from src/todo.al. Offline: needs toolchains/go-cache/mod
# filled once (see NOTES.md). GOCACHE can be overridden for clean timings.
set -e
DIR="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$DIR/../.." && pwd -P)"
C="$ROOT/toolchains/go-cache"
cp "$DIR/src/todo.al" "$DIR/host-wasm/todo.al"
trap 'rm -f "$DIR/host-wasm/todo.al"' EXIT
BOX_PATH="$ROOT/toolchains/go/bin:/usr/bin:/bin" \
BOX_ENV="GOROOT=$ROOT/toolchains/go GOPATH=$C/path GOMODCACHE=$C/mod GOCACHE=${GOCACHE:-$C/build} GOTOOLCHAIN=local GOPROXY=off GOENV=off GOTELEMETRY=off GOOS=js GOARCH=wasm CGO_ENABLED=0" \
  "$ROOT/scripts/box.sh" go -C "$DIR/host-wasm" build -trimpath -ldflags="-s -w" -o "$DIR/alang.wasm" .
