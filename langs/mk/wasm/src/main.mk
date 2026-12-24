// UNOFFICIAL wasm route: Mk has no wasm target. This builds for x86_64-freestanding
// only to get LLVM IR, which build-wasm.sh recompiles for wasm32.
// `view` is a keyword, so it is exported as view_ and renamed in the IR.
import src.core
import std.raw

export extern MkEntry(): never {
    for {}
}

export extern clean(p: *u8, len: i32, out: *u8): i32 {
    unsafe "the host passes len readable bytes at p and 121 writable bytes at out" {
        return Trunc[i32](core.Clean(raw.Slice(p, int(len)), raw.SliceMut(out, 121)))
    }
}

export extern view_(p: *u8, len: i32, filter: i32, out: *u8): i32 {
    unsafe "the host passes len readable bytes at p and 4*len writable bytes at out" {
        return Trunc[i32](core.View(raw.Slice(p, int(len)), int(filter), raw.SliceMut(out, int(len) * 4)))
    }
}

export extern left(p: *u8, len: i32): i32 {
    unsafe "the host passes len readable bytes at p" {
        return Trunc[i32](core.Left(raw.Slice(p, int(len))))
    }
}
