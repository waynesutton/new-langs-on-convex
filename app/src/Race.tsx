import { useEffect, useRef, useState } from "react";
import { LANGS } from "./data/languages";
import { Mark, ns, Pop } from "./ui";

const racers = LANGS.filter((l) => l.run === "mutation");
type State = "idle" | "timing" | "running" | "done";
const FASTEST_MS = 1400;

// Lanes move at the speed this browser just measured. Nothing is eased or faked.
export function Race() {
  const [state, setState] = useState<State>("idle");
  const [times, setTimes] = useState<Record<string, number>>({});
  const [failed, setFailed] = useState(false);
  const worker = useRef<Worker>(null);
  const timer = useRef(0);
  useEffect(() => () => { worker.current?.terminate(); clearTimeout(timer.current); }, []);

  function start() {
    worker.current?.terminate();
    clearTimeout(timer.current);
    setTimes({});
    setFailed(false);
    setState("timing");
    const got: Record<string, number> = {};
    const w = (worker.current = new Worker(new URL("./race.worker.ts", import.meta.url), { type: "module" }));
    w.onerror = () => { setFailed(true); setState("idle"); };
    w.onmessage = ({ data }) => {
      if (data.ns) got[data.id] = data.ns;
      if (!data.done) return;
      w.terminate();
      const all = Object.values(got);
      if (!all.length) { setFailed(true); return setState("idle"); }
      setTimes(got);
      setState("running");
      timer.current = window.setTimeout(() => setState("done"), (Math.max(...all) / Math.min(...all)) * FASTEST_MS);
    };
    w.postMessage(racers.map((r) => r.id));
  }

  const best = Math.min(...Object.values(times));
  const rank = [...racers].filter((r) => times[r.id]).sort((a, b) => times[a.id] - times[b.id]).map((r) => r.id);
  const moving = state === "running" || state === "done";
  return (
    <section className="race" aria-label="Race the languages in your browser">
      <ul className="lanes">
        {racers.map((r) => {
          const t = times[r.id];
          return (
            <li className="lane" key={r.id}>
              <span className="name" translate="no">{r.name}</span>
              <span className="time">{moving && t ? <Pop>{ns(t)}</Pop> : moving ? "Can’t run here" : ""}</span>
              <span className={moving && t ? "runner go" : "runner"} style={{ transitionDuration: moving && t ? `${(t / best) * FASTEST_MS}ms` : "300ms" }}>
                <span className={state === "timing" ? "bead wobble" : "bead"}><Mark lang={r} size={40} /></span>
              </span>
            </li>
          );
        })}
      </ul>
      <button className="btn solid big" onClick={start} disabled={state === "timing" || state === "running"}>
        {state === "idle" ? "Race them here" : state === "timing" ? "Timing…" : state === "running" ? "Running…" : "Race again"}
      </button>
      <p role="status">
        {failed ? "The race didn’t start. This browser may block WebAssembly."
          : state === "done" ? `${racers.find((r) => r.id === rank[0])!.name} won on your machine in ${(best / 1000).toFixed(1)} microseconds (millionths of a second), ${(times[rank[rank.length - 1]] / best).toFixed(1)}x ahead of last place.`
          : "Sorts a 10,000-todo list in your browser, with the same code Convex runs."}
      </p>
      <p className="absent">
        Only languages that run in a browser can race here. Mk, Truss, Ship and Alang run as Linux programs on Convex. <a href="#rattle">Rattle</a> needs an x86-64 machine, so I tested it in its playground.
      </p>
    </section>
  );
}
