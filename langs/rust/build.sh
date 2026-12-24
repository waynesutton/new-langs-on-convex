#!/bin/sh
# Rebuilds dist/todo.wasm from src/ with a clean target folder. OPT=s or z picks another level, FEATURES=+simd128 adds SIMD, OUT renames the output.
set -e
DIR="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$DIR/../.." && pwd -P)"
T="$ROOT/.tmp/rust"
rm -rf "$T"
mkdir -p "$T" "$DIR/dist"
cd "$DIR"
BOX_PATH="$ROOT/toolchains/rust/bin:/usr/bin:/bin" \
BOX_ENV="CARGO_HOME=$ROOT/toolchains/cargo-home CARGO_TARGET_DIR=$T CARGO_PROFILE_RELEASE_OPT_LEVEL=${OPT:-3} ${FEATURES:+RUSTFLAGS=-Ctarget-feature=$FEATURES}" \
  "$ROOT/scripts/box.sh" "$ROOT/toolchains/rust/bin/cargo" build --release --offline --quiet --target wasm32-unknown-unknown
cp "$T/wasm32-unknown-unknown/release/todo.wasm" "$DIR/dist/${OUT:-todo.wasm}"
