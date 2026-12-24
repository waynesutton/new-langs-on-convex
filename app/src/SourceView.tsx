import { useEffect, useState } from "react";
import type { Lang } from "./data/languages";

const files = import.meta.glob("./sources/*", { query: "?raw", import: "default" }) as Record<string, () => Promise<string>>;

export function useSource(name?: string) {
  const [got, setGot] = useState<{ name: string; text: string }>();
  useEffect(() => {
    if (!name) return;
    let stale = false;
    files[`./sources/${name}`]?.().then((text) => { if (!stale) setGot({ name, text }); });
    return () => { stale = true; };
  }, [name]);
  return got && got.name === name ? got.text : "";
}

// Some lines of a file, without the indent they had inside their module.
export function excerpt(source: string, [from, to]: [number, number]) {
  const lines = source.split("\n").slice(from - 1, to);
  const indent = Math.min(...lines.filter((s) => s.trim()).map((s) => s.length - s.trimStart().length));
  return lines.map((s) => s.slice(indent)).join("\n");
}

export function SourceView({ lang }: { lang: Lang }) {
  const text = useSource(lang.source);
  const [open, setOpen] = useState(false);
  if (!lang.source) return null;
  return (
    <section className={open ? "card source open" : "card source"} aria-labelledby="source-h">
      <div className="row">
        <h2 id="source-h">The whole todo core in {lang.name}</h2>
        <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : "Show it all"}</button>
      </div>
      <pre tabIndex={0} role="region" aria-label={`${lang.name} source`} translate="no"><code>{text}</code></pre>
    </section>
  );
}
