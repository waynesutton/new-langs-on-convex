#!/bin/sh
# Rebuilds the native binary from src/: checks every contract and proof, then links.
# TARGET=aarch64-unknown-linux-gnu or x86_64-unknown-linux-gnu cross-builds into dist/.
set -e
DIR="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$DIR/../.." && pwd -P)"
TARGET="${TARGET:-aarch64-apple-darwin}"
W="$ROOT/.tmp/truss/build-$TARGET"
rm -rf "$W"
mkdir -p "$W" "$DIR/dist"
cp -R "$DIR/src/." "$W/"
# The compiler lists every parent folder looking for truss.workspace, which the
# sandbox denies above ROOT. An empty map here ends the search. For the same
# reason all paths given to the compiler are relative.
echo "# empty map" > "$W/truss.workspace"
cd "$W"
truss() { "$ROOT/scripts/box.sh" "$ROOT/toolchains/truss/bin/truss" "$@"; }
truss lock --offline --target "$TARGET" todo
truss build --target "$TARGET" todo -o out/todo
cp out/todo "$DIR/dist/todo-$TARGET"
