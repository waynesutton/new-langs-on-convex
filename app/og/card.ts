import "@fontsource-variable/instrument-sans/wdth.css";
import "@fontsource-variable/martian-mono/wdth.css";
import { LANGS } from "../src/data/languages";
// Each row is the real first line of that language's counting function.
const files = import.meta.glob("../src/sources/*", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
for (const l of LANGS.filter((l) => l.run && l.id !== "typescript")) {
  const lines = files[`../src/sources/${l.source}`].split("\n").slice(l.peek![0] - 1);
  const code = lines.find((s) => s.trim() && !/^\s*(;|@|\/\/)/.test(s))!.trim().replace(/\s{2,}/g, "  ");
  const li = document.createElement("li"), dot = document.createElement("i"), pre = document.createElement("code");
  if (l.logo) dot.append(Object.assign(new Image(), { src: l.logo }));
  else dot.textContent = l.name.slice(0, 2);
  pre.textContent = code;
  li.append(dot, l.name, pre);
  document.querySelector("ol")!.append(li);
}
