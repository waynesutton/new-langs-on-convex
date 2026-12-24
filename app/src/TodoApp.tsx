import { useEffect, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { LANGS, type Lang } from "./data/languages";
import { bytes, Link, Mark, ns, Out, Pop, Segments, ThemeSwitch } from "./ui";
import { SourceView } from "./SourceView";

// The browser holds the only key to its lists. No account, nothing to sign in to.
function listKey() {
  const saved = localStorage.getItem("lang-bench-key");
  if (saved && /^[0-9a-f]{32}$/.test(saved)) return saved;
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  localStorage.setItem("lang-bench-key", key);
  return key;
}

const ERRORS: Record<string, string> = {
  EMPTY: "That title is only spaces. Type something to do.",
  LIST_FULL: "This demo list holds 30 todos. Remove one first.",
  SLOW_DOWN: "Too many changes at once. Wait a few seconds and try again.",
  TOO_LONG: "That title is too long. Keep it under 2,000 bytes.",
  BUSY: "Another tab was writing at the same time. Try again.",
  NOT_FOUND: "That todo is already gone.",
};
const explain = (e: unknown) => (e instanceof ConvexError && ERRORS[String(e.data)]) || "That didn't save. Check your connection and try again.";

type Change = { kind: "add"; title: string } | { kind: "toggle"; id: Id<"todos"> } | { kind: "remove"; id: Id<"todos"> };

function useChange(lang: Lang, key: string) {
  const add = useMutation(api.todos.add);
  const toggle = useMutation(api.todos.toggle);
  const remove = useMutation(api.todos.remove);
  const act = useAction(api.native.act);
  return async (op: Change): Promise<{ title?: string | null }> => {
    if (lang.run === "action") return await act({ key, lang: lang.id, op });
    if (op.kind === "add") return await add({ key, lang: lang.id, title: op.title });
    await (op.kind === "toggle" ? toggle : remove)({ key, id: op.id });
    return {};
  };
}

// Every list is emptied on the hour, by the cron in convex/crons.ts.
function ClearsIn() {
  const left = () => 60 - new Date().getUTCMinutes();
  const [minutes, setMinutes] = useState(left);
  useEffect(() => {
    const t = setInterval(() => setMinutes(left()), 5000);
    return () => clearInterval(t);
  }, []);
  return <p className="clears">Lists clear every hour. Next in {minutes} {minutes === 1 ? "minute" : "minutes"}.</p>;
}

export function TodoApp({ lang }: { lang: Lang }) {
  const [key] = useState(listKey);
  const [filter, setFilter] = useState<0 | 1 | 2>(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [last, setLast] = useState<{ before?: string; after?: string | null; ms: number }>();
  const input = useRef<HTMLInputElement>(null);
  const change = useChange(lang, key);
  const live = useQuery(api.todos.list, { key, lang: lang.id, filter });
  const kept = useRef(live);
  if (live) kept.current = live;
  const data = live ?? kept.current;
  const result = useQuery(api.bench.latest)?.find((r) => r.lang === lang.id);
  // On a phone, focusing would throw the keyboard over the page.
  useEffect(() => { if (matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true }); }, []);

  async function run(op: Change) {
    setError("");
    const t = performance.now();
    try {
      const r = await change(op);
      setLast({ before: op.kind === "add" ? op.title : undefined, after: r.title, ms: performance.now() - t });
      return true;
    } catch (e) {
      setError(explain(e));
      return false;
    }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!text.trim()) return setError(ERRORS.EMPTY);
    setBusy(true);
    // Clear now, not after the save: a cold start takes seconds and the next todo may already be typed.
    setText("");
    if (!(await run({ kind: "add", title: text }))) setText((typed) => typed || text);
    setBusy(false);
    input.current?.focus();
  }

  const runnable = LANGS.filter((l) => l.run);
  const at = runnable.indexOf(lang);
  const next = runnable[(at + 1) % runnable.length];

  return (
    <div className="page app">
      <header className="bar">
        <Link to="/" className="brand"><img src="/favicon.svg" alt="" width="28" height="28" />All languages</Link>
        <nav aria-label="Languages"><Link to={`/${next.id}`}>Next: {next.name}</Link></nav>
        <ThemeSwitch />
      </header>
      <main>
        <div className="apphead">
          <Mark lang={lang} size={64} />
          <div>
            <h1>Todo in {lang.name}</h1>
            <p>{lang.where}</p>
          </div>
        </div>

        <section className="card todo" aria-label="Todo list">
          <form onSubmit={submit} className={error ? "add shake" : "add"} key={error ? "err" : "ok"}>
            <input ref={input} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} maxLength={500}
              placeholder="Try   some   messy    spacing" aria-label="New todo" name="todo" enterKeyHint="done" aria-invalid={!!error} aria-describedby="err" autoComplete="off" />
            <button className="btn solid" disabled={busy}>{busy ? "Adding…" : "Add"}</button>
          </form>
          <p id="err" className="err" role="alert">{error}</p>
          <div className="row">
            <Segments label="Show" value={filter} onChange={setFilter} options={[{ value: 0, label: "All" }, { value: 1, label: "Open" }, { value: 2, label: "Done" }]} />
            <span className="left"><Pop>{data?.left ?? 0}</Pop> left</span>
          </div>
          {!data ? (
            <ul className="items" aria-busy="true">{[0, 1, 2].map((i) => <li key={i} className="skeleton" />)}</ul>
          ) : data.todos.length === 0 ? (
            <p className="empty">{data.total === 0 ? `Nothing here yet. Your first todo goes through ${lang.name}.` : filter === 2 ? "Nothing done yet." : "All done."}</p>
          ) : (
            <ul className="items">
              {data.todos.map((t) => (
                <li key={t._id} className={t.done ? "done" : ""}>
                  <button className="check" role="checkbox" aria-checked={t.done} aria-label={t.title} onClick={() => run({ kind: "toggle", id: t._id })}>
                    <svg viewBox="0 0 20 20" aria-hidden><path d="m5 10.5 3.5 3.5L15 6.8" /></svg>
                  </button>
                  <span>{t.title}</span>
                  <button className="x" aria-label={`Remove ${t.title}`} onClick={() => run({ kind: "remove", id: t._id })}>
                    <svg viewBox="0 0 20 20" aria-hidden><path d="m6 6 8 8M14 6l-8 8" /></svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <ClearsIn />
        </section>

        <section className="card facts" aria-labelledby="ran-h">
          <h2 id="ran-h">What just ran</h2>
          {last?.after ? (
            <p className="cleaned"><code>{JSON.stringify(last.before)}</code> became <code>{JSON.stringify(last.after)}</code></p>
          ) : (
            <p>Add a todo with odd spacing. {lang.name} trims it, collapses the gaps and cuts it at 120 bytes without splitting a character.</p>
          )}
          <dl>
            <div><dt>Your round trip</dt><dd>{last ? <Pop>{ns(last.ms * 1e6)}</Pop> : "Add one"}</dd></div>
            <div><dt>Clean one title</dt><dd>{result ? ns(result.cleanNs) : "Not measured"}</dd></div>
            <div><dt>Shipped size</dt><dd>{lang.size ? bytes(lang.size) : "Part of the bundle"}</dd></div>
            <div><dt>Shared tests</dt><dd>{result ? `${result.passed}/${result.total}` : "Not run"}</dd></div>
          </dl>
        </section>

        <SourceView lang={lang} />
        <p className="textlinks">
          {lang.site && <Out href={lang.site}>Website</Out>}
          {lang.docs && <Out href={lang.docs}>Docs</Out>}
          {lang.repo && <Out href={lang.repo}>Repository</Out>}
        </p>
      </main>
    </div>
  );
}
