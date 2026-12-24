#!/bin/sh
# Builds Metal's todo core. Needs x86-64 Linux and a built Metal checkout.
# Usage: METAL=/path/to/metal build.sh SRC_DIR OUT_DIR. FLAGS=--simd turns on vector instructions.
set -e
mkdir -p "$2"
"${METAL:-metal}" build "$1/todo.metl" --target wasm32 --io --batch $FLAGS \
  --export feed --export pull --export clean:i32 --export view:i32 --export left:i32 -o "$2/todo.wasm"
