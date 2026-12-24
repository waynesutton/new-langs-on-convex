# Rust 1.100.1

## Commands
    sh langs/rust/build.sh                    # release build, writes dist/todo.wasm
    FEATURES=+simd128 sh langs/rust/build.sh  # same, with SIMD (OUT=name.wasm changes the output name)
    node scripts/check.mjs rust --bench

Needs `rustc`, `cargo` and the `wasm32-unknown-unknown` target in `toolchains/rust`. No crates.
With rustup instead: `rustup target add wasm32-unknown-unknown`, then
`cargo build --release --target wasm32-unknown-unknown` in this folder.

## Measured on an Apple M5 Pro
- check.mjs: 435/435. No imports.
- Clean build, 5 runs: 357, 373, 397, 543, 879 ms. Median 397 ms.
- Lines (non-blank, non-comment): 63.

| Setting | Bytes | Gzip | clean ns | view10k ns | left10k ns |
|---|---|---|---|---|---|
| default (shipped) | 16799 | 6860 | 115 to 142 | 13961 to 16585 | 2620 to 2980 |
| +simd128 | 17315 | 7170 | 112 to 113 | 13500 to 13898 | 1284 to 1497 |
| opt-level s | 15573 | 6513 | 126 to 134 | 14396 to 14829 | 2790 to 2884 |
| opt-level z | 15582 | 6520 | 138 to 149 | 15254 to 16409 | 2975 to 3036 |

Three or four runs per row on a busy Mac, so treat small differences as noise.

## Size
The same code with `#![no_std]` and a panic handler that traps is 1006 bytes, so nearly all of the
shipped module is standard library code. The shipped build keeps the standard library, because
that is how most people write Rust.

## Unsafe
The three functions are safe Rust. Only the exports use `unsafe`, to turn an address and a length
into a slice. They trust the host to pass buffers that are big enough and don't overlap.

## Docs used
- https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html
- https://docs.convex.dev/functions/runtimes#running-webassembly
