import measured from "./measured.json";

export type Fn = "view" | "left" | "clean";
export type Lang = {
  id: string;
  name: string;
  by: string;
  about: string;
  note: string;
  logo?: string;
  site?: string;
  docs?: string;
  repo?: string;
  run?: "mutation" | "action";
  where?: string;
  why?: string;
  source?: string;
  // First and last line of the counting function in the source file.
  peek?: [number, number];
  // The same, for each of the three functions. Only the side by side needs it.
  parts?: Record<Fn, [number, number]>;
  // Known to most readers, so it is a yardstick and not one of the new languages.
  familiar?: boolean;
  size?: number;
  buildMs?: number;
  lines?: number;
};

const IN_MUTATION = "Runs as WebAssembly inside Convex mutations and queries.";
const IN_ACTION = "Runs as a Linux program inside a Convex action.";

const list: Lang[] = [
  {
    id: "zerolang", name: "zerolang", by: "Vercel Labs", logo: "/logos/zerolang.png",
    about: "No source language at all. The author writes machine code as hex bytes and a verifier checks every one.",
    note: "Its verifier proved the loops end and memory stays in bounds. It doesn't prove the answers are right, so the tests do that.",
    site: "https://zerolang.ai", docs: "https://zerolang.ai/docs", repo: "https://github.com/vercel-labs/zerolang",
    run: "mutation", where: IN_MUTATION, source: "zerolang.hex", peek: [261, 365],
  },
  {
    id: "blood", name: "Blood", by: "anomalyco", logo: "/logos/blood.svg",
    about: "A systems language with ownership checks, no garbage collector and no lifetime parameters.",
    note: "Compiled to WebAssembly with no imports and no unsafe code. WebAssembly builds need a clang and wasm-ld of your own.",
    site: "https://blood-lang.org/", docs: "https://github.com/anomalyco/blood/blob/HEAD/docs/guide/README.md", repo: "https://github.com/anomalyco/blood",
    run: "mutation", where: IN_MUTATION, source: "blood.txt", peek: [64, 71],
  },
  {
    id: "ultra", name: "Ultra", by: "leostera", logo: "/logos/ultra.svg",
    about: "A self-hosted language with a model checker built in. The compiler emits WebAssembly with no outside tools.",
    note: "Its exports are always 64-bit, which JavaScript sees as BigInt. A small wrapper, also written in Ultra, makes them 32-bit.",
    site: "https://ultra.leostera.dev/", docs: "https://ultra.leostera.dev/", repo: "https://github.com/leostera/ultralang",
    run: "mutation", where: IN_MUTATION, source: "ultra.txt", peek: [82, 92],
  },
  {
    id: "metal", name: "Metal", by: "ParkerrDev", logo: "/logos/metal.svg",
    about: "Built for coding agents, one layer above assembly. You can write rules for a function and have the compiler prove them.",
    note: "Version 0.1.0, still experimental. I tested this code and didn’t write proofs for it. Metal keeps its memory private, so the timings include handing the bytes over eight at a time.",
    site: "https://metal-lang.org/", docs: "https://github.com/ParkerrDev/metal-lang/blob/master/docs/language.md", repo: "https://github.com/ParkerrDev/metal-lang",
    run: "mutation", where: IN_MUTATION, source: "metal.txt", peek: [70, 73],
  },
  {
    id: "mk", name: "Mk", by: "zerodayokay", logo: "/logos/mk.svg",
    about: "A native systems language where borrowing, allocation and errors all show in the function signature.",
    note: "It has no WebAssembly target, so Convex runs a static ARM Linux binary, cross-compiled from a Mac.",
    site: "https://zerodayokay.github.io/Mk-Lang/", docs: "https://zerodayokay.github.io/Mk-Lang/guide/quick-start", repo: "https://github.com/zerodayokay/Mk-Lang",
    run: "action", where: IN_ACTION, source: "mk.txt", peek: [76, 85],
  },
  {
    id: "truss", name: "Truss", by: "Bret Taylor",
    about: "Contracts first. Every package ships proofs that its code does what its contract says.",
    note: "Proved here: the open count is exact, a title never passes 120 bytes, and nothing crashes. List order is tested, not proved.",
    docs: "https://github.com/finiteloop/truss/tree/main/docs", repo: "https://github.com/finiteloop/truss",
    run: "action", where: IN_ACTION, source: "truss.txt", peek: [9, 26],
  },
  {
    id: "alang", name: "Alang", by: "agentlanguage", logo: "/logos/alang.svg",
    about: "A small, Python-like language for composing agents. This app uses none of the agent parts.",
    note: "It is interpreted, so Convex runs the whole interpreter. Its agent libraries come along too, unused, which makes it a 21 MB program.",
    site: "https://agentlanguage.github.io/alang/", docs: "https://github.com/agentlanguage/alang/blob/HEAD/SPEC.md", repo: "https://github.com/agentlanguage/alang",
    run: "action", where: IN_ACTION, source: "alang.txt", peek: [39, 40],
  },
  {
    id: "ship", name: "Ship", by: "ship-lang.dev", logo: "/logos/ship.svg",
    about: "One language for native apps, terminals and the browser, with typed SQLite and local-first sync.",
    note: "Ship saves code as S-expressions, and its book shows them in this syntax. This is Ship's own printout of the code that runs. The compiler needs x86-64 Linux, so there's no build time here.",
    site: "https://ship-lang.dev/", docs: "https://ship-lang.dev/book/",
    run: "action", where: IN_ACTION, source: "ship.txt", peek: [56, 65],
  },
  {
    id: "rust", name: "Rust", by: "The Rust Project", logo: "/logos/rust.svg", familiar: true,
    about: "The systems language you’ve probably heard of. Here to give you something familiar to measure the new ones against.",
    note: "Everyday Rust with the standard library and no crates, in a release build. Most of the 16.8 KB is the standard library: without it, the same code is about 1 KB.",
    site: "https://www.rust-lang.org/", docs: "https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html", repo: "https://github.com/rust-lang/rust",
    run: "mutation", where: IN_MUTATION, source: "rust.txt", peek: [55, 57],
    parts: { clean: [10, 37], view: [39, 53], left: [55, 57] },
  },
  {
    id: "typescript", name: "TypeScript", by: "The baseline", familiar: true,
    about: "The same todo core written the way you'd normally write a Convex function.",
    note: "It moves no bytes in or out of a module, which the others have to do on every call.",
    docs: "https://docs.convex.dev/understanding/best-practices/typescript",
    run: "mutation", where: "Runs as an ordinary Convex function. This is the baseline.", source: "typescript.txt", peek: [31, 35],
    parts: { clean: [5, 22], view: [24, 29], left: [31, 35] },
  },
  {
    id: "axiom", name: "Axiom", by: "Not public yet",
    about: "Known from a write-up that compares it with Blood. It asks what a compiler can prove before it rewrites code.",
    note: "There's no compiler to download, so there's nothing to run.",
    docs: "https://kristoferbaxter.com/post-axiom-vs-blood", why: "Not public",
  },
  {
    id: "potetolang", name: "potetolang", by: "Not public yet",
    about: "On the list, but I found no site, docs or repository for it.",
    note: "I'll add it when there's something to download.", why: "Not public",
  },
];

const extra = measured as Record<string, Partial<Lang>>;
export const LANGS: Lang[] = list.map((l) => ({ ...l, ...extra[l.id] }));
