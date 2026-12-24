import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { LANGS, type Fn, type Lang } from "./data/languages";
import { excerpt, useSource } from "./SourceView";
import { bytes, Link, Mark, ns, Out, Segments, useParam } from "./ui";

const FNS = [
  { value: "view", label: "Sort 10k", metric: "view10kNs", job: "sorted 10,000 todos" },
  { value: "left", label: "Count 10k", metric: "left10kNs", job: "counted 10,000 todos" },
  { value: "clean", label: "Clean title", metric: "cleanNs", job: "cleaned a title" },
] as const;
const rust = LANGS.find((l) => l.id === "rust")!, ts = LANGS.find((l) => l.id === "typescript")!;

function Side({ lang, how, fn, time }: { lang: Lang; how: string; fn: Fn; time?: number }) {
  const source = useSource(lang.source);
  return (
    <div className="side">
      <div className="sidehead">
        <Mark lang={lang} size={44} />
        <div>
          <h3 translate="no">{lang.name}</h3>
          <p className="soft">{how}</p>
        </div>
        <strong>{time ? ns(time) : "…"}</strong>
      </div>
      <pre key={fn} tabIndex={0} role="region" aria-label={`${lang.name} code`} translate="no"><code>{source && excerpt(source, lang.parts![fn])}</code></pre>
      <p className="soft">{lang.lines} lines for all three functions. {lang.size ? `Ships as a ${bytes(lang.size)} module.` : "Ships inside the app bundle."}</p>
      <div className="actions"><Link to={`/${lang.id}`} className="btn">Open the {lang.name} app</Link></div>
    </div>
  );
}

export function Versus() {
  const [fn, setFn] = useParam<Fn>("fn", FNS.map((f) => f.value), "view");
  const live = useQuery(api.bench.latest);
  const { metric, job } = FNS.find((f) => f.value === fn)!;
  const of = (l: Lang) => live?.find((r) => r.lang === l.id)?.[metric];
  const r = of(rust), t = of(ts);
  const gap = r && t ? Math.max(r, t) / Math.min(r, t) : 0;
  return (
    <section id="rust" aria-labelledby="rust-h">
      <div className="sectionhead">
        <h2 id="rust-h">Rust vs TypeScript</h2>
        <Segments label="Function" value={fn} onChange={setFn} options={FNS} />
      </div>
      <p className="about" role="status">
        {!r || !t ? "Loading the timings from Convex." : gap < 1.05 ? `On Convex, they ${job} in about the same time.` : `On Convex, ${r < t ? "Rust" : "TypeScript"} ${job} ${gap.toFixed(1)}x as fast as ${r < t ? "TypeScript" : "Rust"}.`}
      </p>
      <div className="versus">
        <Side lang={rust} how="WebAssembly in a mutation" fn={fn} time={r} />
        <Side lang={ts} how="Ordinary Convex function" fn={fn} time={t} />
      </div>
      <p className="about">Both are written the plain way, not tuned. Rust’s time includes copying the list into WebAssembly and the answer back out. To call your own module, start with the <Out href="https://docs.convex.dev/functions/runtimes#running-webassembly">Convex docs on WebAssembly</Out>.</p>
    </section>
  );
}
