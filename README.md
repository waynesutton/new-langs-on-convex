# new-langs-on-convex

The same todo app written in ten programming languages, all running on one [Convex](https://convex.dev) deployment. Eight are new. TypeScript is the baseline, and Rust is there as a second familiar language to compare with.

**Live: https://tremendous-rook-16.convex.site**

[![One todo app, ten languages, all on Convex. The first line of the same function in each language.](app/public/og.png)](https://tremendous-rook-16.convex.site)

Convex queries and mutations can import a `.wasm` file and call it. Convex Node actions can start a Linux program. That covers both kinds of output these compilers produce, so each language gets a real app with a database behind it.

## Results

Timings are from the live Convex deployment. Mutation rows are timed inside real mutations. Every language passes the same 435 test cases.

| Language | Runs in | Sort 10,000 todos | Count 10,000 | Tidy one title | Size | Lines |
|---|---|---:|---:|---:|---:|---:|
| [zerolang](https://zerolang.ai) | mutation | 32.0 µs | 427 ns | 592 ns | 884 B | 350 |
| [Blood](https://blood-lang.org/) | mutation | 46.1 µs | 8.7 µs | 598 ns | 4.9 KB | 61 |
| [Rust](https://www.rust-lang.org/) | mutation | 50.4 µs | 6.7 µs | 574 ns | 16.8 KB | 63 |
| [Metal](https://metal-lang.org/) | mutation | 75.8 µs | 3.6 µs | 995 ns | 2.0 KB | 62 |
| TypeScript | mutation | 85.2 µs | 36.7 µs | 812 ns | in the bundle | 31 |
| [Ultra](https://ultra.leostera.dev/) | mutation | 145 µs | 25.6 µs | 824 ns | 3.0 KB | 90 |
| [Mk](https://zerodayokay.github.io/Mk-Lang/) | action | 19.3 µs | 3.0 µs | 46 ns | 92.8 KB | 73 |
| [Truss](https://github.com/finiteloop/truss) | action | 220 µs | 16.1 µs | 805 ns | 11.5 KB | 261 |
| [Ship](https://ship-lang.dev/) | action | 566 µs | 35.2 µs | 172 ns | 273 KB | 59 |
| [Alang](https://agentlanguage.github.io/alang/) | action | 36 ms | 975 ns | 51.6 µs | 21.2 MB | 28 |

[Rust and TypeScript side by side](https://tremendous-rook-16.convex.site/#rust), with the code for all three functions.

[Anthropic’s Rattle](https://github.com/anthropics/rattle) also passed all 435 cases in [Rattle Playground](https://rattleplayground.dev/), built by [Mabon Gwyn](https://x.com/mabon_gwyn/status/2136121652970700818). The compiler checked a proof for the open count. Rattle targets x86-64 Linux and our Convex actions use ARM64, so the table only includes the ten apps that run on Convex. [Test details and code](langs/rattle/NOTES.md) · [How Mabon built the playground](https://rattleplayground.dev/blog)

Mutation timings moved by up to about 25% between runs, so treat Metal and TypeScript as level on sorting. Don't rank action rows against mutation rows. They run on different machines. Action timings also moved up to 5x between sessions, and I haven't found out why. Mk sorted in 19 to 91 µs.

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
npx convex run bench:run                       # zerolang, Blood, Metal, Rust, Ultra and TypeScript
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

**In a mutation.** zerolang, Blood, Metal, Rust and Ultra compile to WebAssembly. [`app/convex/langs/index.ts`](app/convex/langs/index.ts) imports the modules, and [`app/convex/todos.ts`](app/convex/todos.ts) calls them in the same transaction that writes the todo.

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
5. Add an entry to `app/src/data/changelog.ts`. The [changelog](https://tremendous-rook-16.convex.site/changelog) covers languages tested, timing changes and fixes, and nothing else.

Most of these compilers are very new, so the build scripts run them through [`scripts/box.sh`](scripts/box.sh), which blocks the network and your home folder. It uses `sandbox-exec`, so those scripts need macOS. Ship and Metal build on x86-64 Linux instead. Ship's source is `src/todo.sexp`, and the site shows Ship's own printout of it, `dist/todo.surface.txt`.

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

Axiom and potetolang are on the site without an app. I found no public compiler for either one.

## License

[MIT](LICENSE) for the code in this repo. The compiled language runtimes, fonts and logos belong to their projects. [`licenses/`](licenses/README.md) lists them.
