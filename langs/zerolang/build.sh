#!/bin/sh
# Writes the authored bytes of src/todo.hex to dist/todo.wasm. Nothing is assembled or compiled.
set -e
DIR="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$DIR/../.." && pwd -P)"
mkdir -p "$DIR/dist"
"$ROOT/scripts/box.sh" "$ROOT/toolchains/zero/zero" pack --file "$DIR/src/todo.hex" --out "$DIR/dist/todo.wasm"
