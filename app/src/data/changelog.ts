// Shown at /changelog, newest first. Only testing goes in here: languages tested, changes to how
// results are measured, and fixes to a language or a result. Leave out design, copy, share images,
// hosting and repo news. Every number has to come from a run or a langs/<id>/NOTES.md.
export type Change = {
  kind: "Tested" | "Timing" | "Fixed";
  title: string;
  text: string;
  // Ids from languages.ts, for the logos.
  langs?: string[];
  links?: { label: string; href: string }[];
};

export const CHANGES: { day: string; changes: Change[] }[] = [
  {
    day: "2026-12-24",
    changes: [
      {
        kind: "Tested", title: "Metal passed all 435 cases", langs: ["metal"],
        text: "It compiles to WebAssembly and runs in a mutation. My first build needed a fresh copy of the module for every call, which made tidying one title about 200x slower on my machine. The version here keeps one copy running, like the other WebAssembly languages.",
        links: [{ label: "Metal app", href: "/metal" }],
      },
      {
        kind: "Fixed", title: "Ship’s code now looks like Ship’s docs", langs: ["ship"],
        text: "Ryan Winchester said the Ship examples looked wrong. I was showing the S-expressions Ship saves, while its book shows a different syntax by default. The site now shows Ship’s own printout in that syntax. I also removed some clutter from the source. It compiles to the same program, byte for byte, so the timings stand.",
        links: [{ label: "Ship source", href: "/ship" }, { label: "The Ship book", href: "https://ship-lang.dev/book/introduction/simple-cli/" }],
      },
      {
        kind: "Tested", title: "Rattle passed all 435 cases",
        text: "I ran it in Rattle Playground, built by Mabon Gwyn. Rattle targets x86‑64 Linux and our Convex actions run on ARM64, so it has no app or timing here.",
        links: [{ label: "Rattle results", href: "/#rattle" }, { label: "Rattle Playground", href: "https://rattleplayground.dev/" }],
      },
    ],
  },
  {
    day: "2026-12-23",
    changes: [
      {
        kind: "Timing", title: "Mutation timings now run inside real mutations", langs: ["typescript"],
        text: "They used to run in an action on the same runtime. Every language also gets the same warm-up first. Without one, TypeScript’s count jumped between about 37 and 159 µs.",
      },
      {
        kind: "Tested", title: "Rust passed all 435 cases", langs: ["rust"],
        text: "It compiles to WebAssembly and runs in a mutation. All three functions sit side by side with the TypeScript versions.",
        links: [{ label: "Rust vs TypeScript", href: "/#rust" }],
      },
      {
        kind: "Timing", title: "Mutations and actions no longer share a ranking",
        text: "They run on different Convex machines, so ranking one against the other wasn’t fair.",
      },
      {
        kind: "Fixed", title: "Action timings are now the median of seven runs", langs: ["mk", "truss", "alang", "ship"],
        text: "The page said these timings move about 2x between sessions. They can move up to 5x, and I haven’t found out why.",
      },
      {
        kind: "Tested", title: "Ship passed all 435 cases", langs: ["ship"],
        text: "The published compiler turns down the WebAssembly target its book describes, so Ship runs as an ARM Linux program in an action.",
      },
      {
        kind: "Tested", title: "The first six languages passed all 435 cases", langs: ["zerolang", "blood", "ultra", "mk", "truss", "alang"],
        text: "zerolang, Blood and Ultra run as WebAssembly in mutations. Mk, Truss and Alang run as Linux programs in actions. TypeScript is the baseline. Ultra’s module failed every case until a small wrapper, also written in Ultra, made its 64-bit numbers 32-bit.",
      },
      {
        kind: "Tested", title: "Axiom and potetolang had nothing to run",
        text: "I looked for a compiler to download and found none for either.",
      },
    ],
  },
];
