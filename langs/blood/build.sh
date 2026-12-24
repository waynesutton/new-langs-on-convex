#!/bin/sh
# Rebuilds todo.wasm from src/. OPT=z (or s, 3) picks another optimization level. OUT overrides the output name.
set -e
DIR="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$DIR/../.." && pwd -P)"
T="$ROOT/.tmp/blood"
rm -rf "$T/build" "$T/home"
mkdir -p "$T/build" "$T/home"
cp "$DIR"/src/*.blood "$T/build/"
cd "$T/build"
BOX_ENV="HOME=$T/home BLOOD_OBJ_CACHE=0 BLOOD_CC=$ROOT/toolchains/mk/llvm/bin/clang BLOOD_WASM_LD=$ROOT/toolchains/mk/llvm/bin/wasm-ld" \
  "$ROOT/scripts/box.sh" "$ROOT/toolchains/blood/blood" build . --release ${OPT:+--opt $OPT} \
  --target wasm32-unknown-unknown --emit cdylib -o "$T/build/todo.wasm"
cp "$T/build/todo.wasm" "$DIR/${OUT:-todo.wasm}"
