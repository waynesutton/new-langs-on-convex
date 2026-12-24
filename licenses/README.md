# Third-party work in this repo

The programs in `langs/*/dist` and `app/convex/langs` contain compiled code from each language's runtime.

| What | Where | License |
|---|---|---|
| Alang interpreter, built from commit 020747d with its Go dependencies | `langs/alang/dist`, `app/convex/langs/alang_bin.ts` | Apache-2.0, plus each dependency in `langs/alang/host-native/go.mod` |
| Go runtime and `wasm_exec.js` | `langs/alang` | BSD-3-Clause |
| Blood runtime | `langs/blood/todo.wasm` | MIT |
| Mk runtime | `langs/mk/dist` | MIT |
| Parts of the Rust standard library | `langs/rust/dist/todo.wasm`, `app/convex/langs/rust.wasm` | MIT or Apache-2.0 |
| Truss runtime, and a changed copy of its install script | `langs/truss` | Apache-2.0 |
| Ultra, Ship and Metal compiler output | `langs/ultra`, `langs/ship`, `langs/metal` | I found no license file for the compilers |
| Instrument Sans and Martian Mono | `video/public` | OFL-1.1 |

zerolang is Apache-2.0. Its module is hand-written bytes, so it has no runtime code in it.

Logos belong to their projects.
