#!/bin/sh
# Rebuilds every artifact from src through scripts/box.sh.
set -e
D="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$D/../.." && pwd -P)"
mkdir -p "$D/dist"
exec "$ROOT/scripts/box.sh" /bin/sh -ec "
cd '$D'
MK='$ROOT/toolchains/mk/bin/mk'
\$MK build --release --bin todocore -o dist/todocore-aarch64-macos .
\$MK build --release --bin todocore --target aarch64-linux -o dist/todocore-aarch64-linux .
\$MK build --release --bin todocore --target x86_64-linux -o dist/todocore-x86_64-linux .
"
