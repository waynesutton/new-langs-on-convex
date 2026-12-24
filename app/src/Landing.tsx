import { useLayoutEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { LANGS, type Lang } from "./data/languages";
import playground from "./data/rattle.json";
import { Race } from "./Race";
import { excerpt, useSource } from "./SourceView";
import { Versus } from "./Versus";
import { bytes, Link, Mark, ns, Out, Segments, ThemeSwitch, useParam } from "./ui";

type Metric = "view10kNs" | "left10kNs" | "cleanNs" | "size" | "buildMs" | "lines";
const METRICS: { value: Metric; label: string; about: string }[] = [
  { value: "view10kNs", label: "Sort 10k", about: "Time to put 10,000 todos in display order, on Convex." },
  { value: "left10kNs", label: "Count 10k", about: "Time to count the open todos in a list of 10,000, on Convex." },
  { value: "cleanNs", label: "Clean title", about: "Time to tidy one 56-byte title, on Convex." },
  { value: "size", label: "Size", about: "What ships to Convex for the todo core, before compression." },
  { value: "buildMs", label: "Build", about: "Median clean build on an Apple M5 Pro." },
  { value: "lines", label: "Lines", about: "Lines of source for the todo core, without blanks or comments." },
];
const fmt = (m: Metric, n: number) => (m === "size" ? bytes(n) : m === "lines" ? `${n}` : m === "buildMs" ? ns(n * 1e6) : ns(n));
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const MISSING: Partial<Record<Metric, string>> = {
  size: "TypeScript ships inside the app bundle.",
  buildMs: "Ship and Metal build on Linux. TypeScript has no build.",
};
// Plain words for the units on screen, because µs means nothing to most people.
const TIMES = "µs is a microsecond, a millionth of a second. 1,000\u00a0ns make 1\u00a0µs, and 1,000\u00a0µs make 1\u00a0ms.";
const UNITS: Record<Metric, string> = {
  view10kNs: TIMES, left10kNs: TIMES, cleanNs: TIMES,
  size: "1,000\u00a0B (bytes) make 1\u00a0KB, and 1,000\u00a0KB make 1\u00a0MB.",
  buildMs: "ms is a millisecond, a thousandth of a second.",
  lines: "",
};
const times = (n: number) => (n < 1.05 ? "about even" : `${n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString("en-US")}x`);
const HALF = Math.ceil(LANGS.filter((l) => l.run).length / 2);
const RUNNING = LANGS.filter((l) => l.run);
const NOT_RUNNING = LANGS.filter((l) => !l.run);

function Results() {
  const [metric, setMetric] = useParam<Metric>("by", METRICS.map((m) => m.value), "view10kNs");
  const live = useQuery(api.bench.latest);
  const onConvex = metric !== "size" && metric !== "buildMs" && metric !== "lines";
  const value = (l: Lang) => (onConvex ? live?.find((r) => r.lang === l.id)?.[metric] || undefined : l[metric]);
  const rows = RUNNING.map((l) => ({ l, n: value(l) })).sort((a, b) => (a.n ?? Infinity) - (b.n ?? Infinity));
  const known = rows.flatMap((r) => r.n ?? []);
  const min = Math.min(...known), max = Math.max(...known);
  // Results span three orders of magnitude, so the lanes use a log scale and say so.
  const place = (n?: number) => (n === undefined || max === min ? 0 : 100 - (100 * Math.log(n / min)) / Math.log(max / min));
  // Mutations and actions run on different machines, so their times never share a ranking.
  const groups = onConvex
    ? [
        { title: "Inside a mutation", about: "These move by up to about 25% between runs.", rows: rows.filter((r) => r.l.run === "mutation") },
        { title: "Inside an action", about: "These are rough. The same program moved up to 5x.", rows: rows.filter((r) => r.l.run === "action") },
      ]
    : [{ title: `First ${WORDS[HALF]}`, about: `Ranked across all ${WORDS[RUNNING.length]}.`, rows: rows.slice(0, HALF) }, { title: `The other ${WORDS[RUNNING.length - HALF]}`, about: MISSING[metric] ?? `Same scale as the first ${WORDS[HALF]}.`, rows: rows.slice(HALF) }];
  return (
    <section id="results" aria-labelledby="results-h">
      <div className="sectionhead">
        <h2 id="results-h">Results</h2>
        <Segments className="metrics" label="Measure" value={metric} onChange={setMetric} options={METRICS} />
      </div>
      <p className="about metricabout">{METRICS.find((m) => m.value === metric)!.about} Further right is better, on a log scale.</p>
      <div className="groups">
        {groups.map((g) => (
          <div key={g.title}>
            <h3>{g.title}</h3>
            <p className="about">{g.about}</p>
            <ol className="rows">
              {g.rows.map(({ l, n }) => (
                <li key={l.id} style={{ viewTransitionName: `row-${l.id}` }}>
                  <Link to={`/${l.id}`} className="result">
                    <span className="name" translate="no">{l.name}</span>
                    <span className="lane" aria-hidden="true">
                      <span className={n === undefined ? "runner" : "runner trail"} style={{ transform: `translateX(${place(n)}%)` }}><Mark lang={l} size={32} /></span>
                    </span>
                    <span className="num">
                      {n !== undefined ? fmt(metric, n) : onConvex && !live ? "…" : "n/a"}
                      {n !== undefined && <small> {n === (onConvex ? g.rows[0].n : min) ? "best" : times(n / (onConvex ? g.rows[0].n! : min))}</small>}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p className="about">
        {UNITS[metric]} {onConvex ? "2x means twice the time of the best in its group." : metric === "buildMs" ? "2x means twice the time of the best." : "2x means twice as much as the best."}
      </p>
      <p className="about">
        {onConvex && <>Compare within a group, not across: the two groups ran on different Convex machines. Between sessions Mk sorted in 19 to 91&nbsp;µs, and Ship in 112 to 585&nbsp;µs. </>}
        All {WORDS[RUNNING.length]} apps passed the same 435 checks. <a href="#rattle">See how Rattle did in the playground.</a>
      </p>
    </section>
  );
}

function Languages() {
  const [id, setId] = useParam("code", RUNNING.map((l) => l.id), "blood");
  const l = RUNNING.find((r) => r.id === id)!;
  const source = useSource(l.source);
  const code = excerpt(source, l.peek ?? [1, 1]);
  return (
    <section id="apps" aria-labelledby="apps-h">
      <h2 id="apps-h">Same function, {WORDS[RUNNING.length] ?? RUNNING.length} languages</h2>
      <p className="about">This one counts the todos you haven’t finished. Pick a language, read it, then open its app.</p>
      <div className="explorer">
        <div className="picker" role="group" aria-label="Language">
          {RUNNING.map((r) => (
            <button key={r.id} type="button" aria-pressed={r.id === id} onClick={() => setId(r.id)}>
              <Mark lang={r} size={36} /><span className="name" translate="no">{r.name}</span>
            </button>
          ))}
        </div>
        <div className="reading">
          <pre key={l.id} tabIndex={0} role="region" aria-label={`Counting function in ${l.name}`} translate="no"><code>{code}</code></pre>
          <div className="profile">
            <div>
              <h3 translate="no">{l.name}</h3>
              <p className="soft">{l.by}</p>
            </div>
            <div className="says">
              <p>{l.about}</p>
              <p className="soft">{l.note}</p>
            </div>
            <div className="actions">
              <Link to={`/${l.id}`} className="btn solid">Open the {l.name} app</Link>
              {l.docs && <Out href={l.docs} className="btn">Docs</Out>}
              {l.repo && <Out href={l.repo} className="btn">Repo</Out>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// The playground runs outside Convex, so its results never enter the speed rankings.
function Rattle() {
  return (
    <section id="rattle" aria-labelledby="rattle-h">
      <div className="rattle-copy">
        <h2 id="rattle-h">Rattle passed all 435 checks</h2>
        <p>I tested Anthropic’s Rattle in <Out href="https://rattleplayground.dev/">Rattle Playground</Out>, built by <Out href="https://x.com/mabon_gwyn">Mabon Gwyn</Out>. The compiler also verified a proof that the counter returns the exact number of open todos.</p>
        <p className="soft">Rattle targets x86-64 Linux. Our Convex actions run on ARM64, so Rattle has no app or timing here.</p>
        <div className="textlinks">
          <Out href="https://x.com/mabon_gwyn/status/2136121652970700818">Mabon’s post</Out>
          <Out href="https://rattleplayground.dev/blog">How he built it</Out>
          <Out href="https://github.com/anthropics/rattle/tree/main/rattle/docs">Rattle docs</Out>
          <Out href="https://github.com/anthropics/rattle">Rattle repo</Out>
        </div>
      </div>
      <div className="rattle-checks">
        <dl>
          <div><dt>Clean titles</dt><dd>224/224</dd></div>
          <div><dt>Sort and filter todos</dt><dd>110/110</dd></div>
          <div><dt>Count open todos</dt><dd>101/101</dd></div>
        </dl>
        <div className="actions">
          <Out href={playground.todo} className="btn solid">Try cleanup and sorting</Out>
          <Out href={playground.counter} className="btn">Try the counter proof</Out>
        </div>
      </div>
    </section>
  );
}

export function Landing() {
  // The page renders after the browser looked for the #section in the address, so go there now.
  useLayoutEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, []);
  const fresh = WORDS[RUNNING.filter((l) => !l.familiar).length];
  return (
    <div className="page">
      <a className="skip" href="#main">Skip to content</a>
      <header className="bar">
        <span className="brand"><img src="/favicon.svg" alt="" width="28" height="28" /><span>Lang bench</span></span>
        <nav aria-label="Page"><a href="#results">Results</a><a href="#rust">Rust vs TS</a><a href="#apps">Languages</a><a href="#rattle">Rattle</a><a href="#method">Method</a></nav>
        <ThemeSwitch />
      </header>
      <main id="main">
        <div className="hero">
          <div className="pitch">
            <h1>One&nbsp;todo&nbsp;app, {WORDS[RUNNING.length]} languages, all on Convex</h1>
            <p>I built the same todo app in {fresh} new languages, plus Rust and TypeScript. I timed how fast each could sort 10,000 todos and count the open ones.</p>
            <p><a href="#rattle">Rattle passed all 435 checks in the playground.</a></p>
          </div>
          <Race />
        </div>
        <Results />
        <Versus />
        <Languages />
        <Rattle />
        <section id="method" aria-labelledby="method-h">
          <h2 id="method-h">How it works</h2>
          <div className="method">
            <div><h3>One spec</h3><p>Three functions: tidy a title, put todos in order, count what’s left. No AI in the app.</p></div>
            <div><h3>One test set</h3><p>435 cases, including emoji sitting on the 120-byte cut. A language gets an app only if it passes all of them.</p></div>
            <div><h3>Two ways in</h3><p>WebAssembly modules run inside the mutation or query itself. Native programs run in a Convex action, which saves the result in one mutation.</p></div>
            <div><h3>Real timings</h3><p>Mutation rows are timed inside real mutations on this deployment, as the median of three runs of 21 batches. Action rows are the median of seven runs. The race runs in your browser.</p></div>
          </div>
          <div className="limits">
            <p>These are small kernels, so they measure tight loops and startup. They don’t tell you which language to build a company on. Several of these projects, including Blood, Ship and Rattle, say they aren’t ready for production.</p>
            <p>For a wider comparison, the <Out href="https://language-index.parkerhunt.me/">Agentic Language Index</Out> ranks 94 languages on 96 small programs. Metal’s author runs it, and Metal is first. It times whole programs on one laptop, so its numbers don’t line up with these.</p>
            <p>Lists belong to your browser, hold 30 todos, and are cleared every hour.</p>
          </div>
        </section>
        {NOT_RUNNING.length > 0 && (
          <section aria-labelledby="not-h">
            <h2 id="not-h">Not running yet</h2>
            <div className="waiting">
              {NOT_RUNNING.map((l) => (
                <div key={l.id}>
                  <h3 translate="no">{l.name}</h3>
                  <p className="soft">{l.why}</p>
                  <p>{l.about} {l.note}</p>
                  <p className="textlinks">
                    {l.docs && <Out href={l.docs}>{l.name} docs</Out>}
                    {l.repo && <Out href={l.repo}>{l.name} repo</Out>}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <footer>
        <nav className="textlinks" aria-label="Todo apps">{RUNNING.map((l) => <Link key={l.id} to={`/${l.id}`} translate="no">{l.name}</Link>)}</nav>
        <p>This site is in alpha testing, so expect changes. The code is <Out href="https://github.com/waynesutton/new-langs-on-convex">on GitHub</Out> under the <Out href="https://github.com/waynesutton/new-langs-on-convex/blob/main/LICENSE">MIT license</Out>. The <Link to="/changelog">changelog</Link> lists what I tested and fixed.</p>
        <p>Built on <Out href="https://docs.convex.dev/functions/runtimes#running-webassembly">Convex</Out> with <Out href="https://www.convex.dev/components/static-hosting">static hosting</Out> and the <Out href="https://www.convex.dev/components/rate-limiter">rate limiter</Out>. Logos belong to their projects.</p>
      </footer>
    </div>
  );
}
