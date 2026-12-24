#!/bin/sh
# Rebuilds todo.wasm (stripped, i32 ABI) and todo.full.wasm (same, capsule kept).
set -e
DIR="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$DIR/../.." && pwd -P)"
TC="$ROOT/toolchains/ultra"
T="$ROOT/.tmp/ultra/build"
mkdir -p "$T"
box() { BOX_ENV="ULTRA_LIB_PATH=$TC/lib" "$ROOT/scripts/box.sh" "$@"; }
box "$TC/bin/ultrac" build "$DIR/src/todo.ultra" --target wasm -o "$T/core.wasm"
box "$TC/bin/ultra" build "$DIR/src/abi32.ultra" -o "$T/abi32"
box "$T/abi32" "$T/core.wasm" "$DIR/todo.wasm" strip
box "$T/abi32" "$T/core.wasm" "$DIR/todo.full.wasm"
