#!/bin/bash
# Builds Ship's todo core. Needs x86-64 Linux with glibc 2.44, clang, lld and zig 0.17, with Ship on PATH.
# Tested in an archlinux container. Usage: build.sh SRC_DIR OUT_DIR
set -e
SRC=$(cd "$1" && pwd); mkdir -p "$2"; OUT=$(cd "$2" && pwd)
export SHIP_ZIG=${SHIP_ZIG:-/usr/bin/zig}
# A new folder each time: ship-serve keeps a deleted workspace in memory and builds the old code.
workspace() {
  cd "$(mktemp -d)"; ship new todo >/dev/null; cd todo
  { echo '(mount Std)'; cat "$@"; } > apps/todo/todo.sexp
  ship check apps/todo -t @live
  commit=$(ship history apps/todo -t @live | head -1 | cut -d' ' -f1)
  compile="shipc --store $PWD/.ship/workspace.db --at $commit --package apps/todo"
}
workspace "$SRC/todo.sexp"
$compile --target js > "$OUT/core.js"
# Ship keeps source as Tree and its book shows Surface, so the site shows Ship's own Surface printout.
# The sed drops the (add ...) around the module, which is an edit command and not part of the code.
sed -e 1d -e '$ s/)$//' "$SRC/todo.sexp" | ship render - > "$OUT/todo.surface.txt"
workspace "$SRC/todo.sexp" "$SRC/main.sexp"
ship test apps/todo -t @live --mode=native
$compile --target aarch64-linux-musl --opt 2 -o "$OUT/todo-aarch64-linux"
$compile --opt 2 -o "$OUT/todo-x86_64-linux"
