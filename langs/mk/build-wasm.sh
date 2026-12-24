#!/bin/sh
# UNOFFICIAL: Mk 0.15.0 has no wasm target. Mk emits LLVM IR for x86_64-freestanding
# (--emit-ll), then the bundled clang and wasm-ld rebuild that IR for wasm32.
set -e
D="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="$(cd "$D/../.." && pwd -P)"
W="$ROOT/.tmp/mk/wasm-build"
rm -rf "$W"; mkdir -p "$W/obj" "$W/pkg/src/core" "$D/wasm"
# A freestanding bin has no Main, so it gets its own throwaway package.
cp "$D/src/core/core.mk" "$W/pkg/src/core/core.mk"
cp "$D/wasm/src/main.mk" "$W/pkg/src/main.mk"
cp "$D/wasm/pkg.mk" "$W/pkg/pkg.mk"
# Mk's panic and runtime support IR holds x86 inline asm, so it is left out.
# A failed bounds or overflow check traps instead.
cat > "$W/obj/panic.ll" <<'LL'
target triple = "wasm32-unknown-unknown"
declare void @llvm.trap()
define hidden void @mk.std.free.PanicAt(i32 %code, ptr %pos) noreturn {
  call void @llvm.trap()
  unreachable
}
LL
exec "$ROOT/scripts/box.sh" /bin/sh -ec "
cd '$W/pkg'
T='$ROOT/toolchains/mk'
\$T/bin/mk build --release --lto off --bin todowasm --target x86_64-freestanding --emit-ll '$W/ll' -o '$W/todowasm.elf' .
for f in '$W'/ll/*/*.ll; do
  case \$f in */support.ll) continue ;; esac
  if grep -q '^define .*@mk\\.std\\.free\\.' \$f; then continue; fi
  n=\$(basename \$f .ll)
  sed -e '/^target datalayout/d' \
      -e 's/^target triple = .*/target triple = \"wasm32-unknown-unknown\"/' \
      -e 's/\"target-cpu\"=\"[^\"]*\"//g' -e 's/\"tune-cpu\"=\"[^\"]*\"//g' \
      -e 's/\"target-features\"=\"[^\"]*\"//g' -e 's/\"probe-stack\"=\"[^\"]*\"//g' \
      -e 's/@view_\([^A-Za-z0-9_.]\)/@view\1/g' \$f > '$W'/obj/\$n.ll
  \$T/llvm/bin/clang --target=wasm32-unknown-unknown -O3 -ffreestanding -c '$W'/obj/\$n.ll -o '$W'/obj/\$n.o
done
\$T/llvm/bin/clang --target=wasm32-unknown-unknown -O3 -c '$W'/obj/panic.ll -o '$W'/obj/panic.o
\$T/llvm/bin/wasm-ld --no-entry --gc-sections --strip-all --stack-first --export=clean --export=view --export=left -o '$D/wasm/todocore.wasm' '$W'/obj/*.o
"
