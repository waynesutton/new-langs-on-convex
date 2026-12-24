# new-langs-on-convex

The same todo app written in nine programming languages, all running on one [Convex](https://convex.dev) deployment. Seven are new. TypeScript is the baseline, and Rust is there as a second familiar language to compare with.

**Live: https://tremendous-rook-16.convex.site**

[![One todo app, nine languages, all on Convex. The first line of the same function in each language.](app/public/og.png)](https://tremendous-rook-16.convex.site)

Convex queries and mutations can import a `.wasm` file and call it. Convex Node actions can start a Linux program. That covers both kinds of output these compilers produce, so each language gets a real app with a database behind it.

## Results

Timings are from the live Convex deployment. Mutation rows are timed inside real mutations. Every language passes the same 435 test cases.

| Language | Runs in | Sort 10,000 todos | Count 10,000 | Tidy one title | Size | Lines |
|---|---|---:|---:|---:|---:|---:|
| [zerolang](https://zerolang.ai) | mutation | 33.0 µs | 424 ns | 592 ns | 884 B | 350 |
| [Blood](https://blood-lang.org/) | mutation | 44.9 µs | 8.7 µs | 589 ns | 4.9 KB | 61 |
| [Rust](https://www.rust-lang.org/) | mutation | 51.6 µs | 6.7 µs | 568 ns | 16.8 KB | 63 |
| TypeScript | mutation | 84.4 µs | 37.1 µs | 830 ns | in the bundle | 31 |
| [Ultra](https://ultra.leostera.dev/) | mutation | 145 µs | 25.4 µs | 824 ns | 3.0 KB | 90 |
| [Mk](https://zerodayokay.github.io/Mk-Lang/) | action | 19.3 µs | 3.0 µs | 46 ns | 92.8 KB | 73 |
| [Truss](https://github.com/finiteloop/truss) | action | 220 µs | 16.1 µs | 805 ns | 11.5 KB | 261 |
| [Ship](https://ship-lang.dev/) | action | 566 µs | 35.2 µs | 172 ns | 273 KB | 58 |
| [Alang](https://agentlanguage.github.io/alang/) | action | 36 ms | 975 ns | 51.6 µs | 21.2 MB | 28 |

[Rust and TypeScript side by side](https://tremendous-rook-16.convex.site/#rust), with the code for all three functions.

Don't rank action rows against mutation rows. They run on different machines. Action timings also moved up to 5x between sessions, and I haven't found out why. Mk sorted in 19 to 91 µs.

µs is a millionth of a second, and 1,000 ns make 1 µs. The timings leave out program startup and the database.

## Run it

You need Node and a Convex account.

```sh
git clone https://github.com/waynesutton/new-langs-on-convex.git
cd new-langs-on-convex/app
npm install
npx convex dev        # terminal 1: creates your deployment and pushes the functions
npm run dev           # terminal 2: prints the local address
```

The compiled programs are in the repo, so you don't need any of the compilers.

A new deployment has no results until you measure them:

```sh
npx convex run bench:run                       # zerolang, Blood, Rust, Ultra and TypeScript
node ../scripts/bench-actions.mjs 7            # Mk, Truss, Ship and Alang, median of 7 runs
```

## How it works

Each language implements three functions, defined in [`spec/SPEC.md`](spec/SPEC.md):

- `clean` trims a title, collapses the spaces and cuts it at 120 bytes without splitting a character.
- `view` puts open todos first, then done ones.
- `left` counts the open todos.

Here's `left` in Blood:

```rust
@export("left")
pub fn left(flags: [u8]) -> u32 {
    let n: u32 = 0
    for b in flags {
        if b == '0' { n += 1 }
    }
    n
}
```

**In a mutation.** zerolang, Blood, Rust and Ultra compile to WebAssembly. [`app/convex/langs/index.ts`](app/convex/langs/index.ts) imports the modules, and [`app/convex/todos.ts`](app/convex/todos.ts) calls them in the same transaction that writes the todo.

**In an action.** Mk, Truss, Ship and Alang are static ARM Linux programs, stored as gzipped base64. [`app/convex/native.ts`](app/convex/native.ts) unpacks one to `/tmp`, runs it, then saves the result in one mutation. If another tab wrote first, it recomputes from the fresh list.

A cron empties every list on the hour. Open pages clear by themselves, because Convex pushes the change to them.

## Test a language

From the repo root:

```sh
node scripts/check.mjs blood --bench           # 435 cases, then timings on your machine
cd app && npm test                             # checks your deployment from the outside
```

`check.mjs` runs the WebAssembly languages anywhere. The Mk and Truss builds in the repo are for Apple silicon Macs. Alang needs a local build first, and Ship only runs on Convex or Linux.

## Rebuild or add a language

1. Put the compiler in `toolchains/`. Each `langs/<id>/NOTES.md` has the version, the exact commands and what went wrong.
2. Write the three functions in `langs/<id>/src`, with a `build.sh` and a `manifest.json`.
3. Run `node scripts/check.mjs <id>` until it passes all 435 cases.
4. Add the language to `scripts/sync.mjs` and `app/src/data/languages.ts`, then run `node scripts/sync.mjs` to copy the build into the app.

Most of these compilers are very new, so the build scripts run them through [`scripts/box.sh`](scripts/box.sh), which blocks the network and your home folder. It uses `sandbox-exec`, so those scripts need macOS. Ship builds in an x86-64 Linux container instead.

## Deploy

```sh
cd app
npm run deploy                                 # goes straight to your production deployment
```

The site is served by Convex too, through [`@convex-dev/static-hosting`](https://www.convex.dev/components/static-hosting). `LIVE` in `app/vite.config.ts` is the one address search engines may index, so change it to yours.

## What's where

```text
spec/        the three functions, 435 cases and a reference version
langs/       one folder per language: source, build script, notes, compiled output
app/convex/  the backend
app/src/     the site and the todo apps
scripts/     checks, builds, benchmarks
video/       the 10 second video, made with Remotion
licenses/    licenses for the compiled code in this repo
```

## Before you rely on it

This measures small loops. It won't tell you which language to pick for a real project, and several of these say they aren't ready for production. The action programs read visitor text, so keep secrets out of that deployment. [`app/SECURITY.md`](app/SECURITY.md) has the rest.

Rattle, Axiom and potetolang are on the site without an app. Rattle's docs put its bootstrap at 4 to 6 hours on 12 cores with 32 GiB of memory, and I found nothing to download for the other two.

## License

[MIT](LICENSE) for the code in this repo. The compiled language runtimes, fonts and logos belong to their projects. [`licenses/`](licenses/README.md) lists them.
