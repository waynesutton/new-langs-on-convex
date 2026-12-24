#!/bin/sh
# Runs an untrusted compiler with no network and no view of the home folder
# beyond this project. Pre-alpha binaries get only what they need.
ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
mkdir -p "$ROOT/.home" "$ROOT/.tmp"
NET='(deny network*)'
[ "$BOX_NET" = 1 ] && NET=''
PROFILE="(version 1)(allow default)$NET
(deny file-read* (subpath \"$HOME\"))
(allow file-read-metadata (subpath \"$HOME\"))
(allow file-read* (subpath \"$ROOT\"))
(deny file-write*)
(allow file-write* (subpath \"$ROOT\") (literal \"/dev/null\") (literal \"/dev/tty\") (literal \"/dev/dtracehelper\") (subpath \"/dev/fd\"))"
exec /usr/bin/env -i HOME="$ROOT/.home" TMPDIR="$ROOT/.tmp" LANG=en_US.UTF-8 TERM=dumb \
  PATH="${BOX_PATH:-/usr/bin:/bin:/usr/sbin:/sbin}" ${BOX_ENV:-A=1} /usr/bin/sandbox-exec -p "$PROFILE" "$@"
