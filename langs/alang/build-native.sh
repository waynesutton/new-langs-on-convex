#!/bin/sh
# Builds the Alang interpreter plus src/todo.al as native programs: Linux arm64
# for Convex's Node runtime, macOS arm64 for scripts/check.mjs.
set -e
cd "$(dirname "$0")/host-native"
ROOT="$(cd ../../.. && pwd -P)"
cp ../src/todo.al todo.al
trap 'rm -f todo.al' EXIT
mkdir -p ../dist
for os in linux darwin; do
  BOX_PATH="$ROOT/toolchains/go/bin:/usr/bin:/bin" \
  BOX_ENV="GOOS=$os GOARCH=arm64 CGO_ENABLED=0 GOTOOLCHAIN=local GOFLAGS=-mod=mod GOPROXY=off GOPATH=$ROOT/toolchains/go-cache GOMODCACHE=$ROOT/toolchains/go-cache/mod GOCACHE=$ROOT/toolchains/go-cache/build" \
  "$ROOT/scripts/box.sh" "$ROOT/toolchains/go/bin/go" build -trimpath -ldflags="-s -w" -o "../dist/todo-aarch64-$os" .
done
