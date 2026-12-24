import "@fontsource-variable/instrument-sans/wdth.css";
import "@fontsource-variable/martian-mono";
import "./styles.css";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { Changelog } from "./Changelog";
import { Landing } from "./Landing";
import { TodoApp } from "./TodoApp";
import { applySavedTheme } from "./ui";
import { LANGS } from "./data/languages";

applySavedTheme();
const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);

export function go(to: string) {
  const swap = () => {
    history.pushState(null, "", to);
    dispatchEvent(new PopStateEvent("popstate"));
    scrollTo(0, 0);
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (document.startViewTransition && !still) document.startViewTransition(swap);
  else swap();
}

function App() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const at = path.replace(/\/$/, "");
  const lang = LANGS.find((l) => l.run && `/${l.id}` === at);
  const log = at === "/changelog";
  useEffect(() => {
    document.title = lang ? `Todo in ${lang.name}, on Convex` : log ? "Changelog: new languages on Convex" : "New languages on Convex: one todo app, many compilers";
  }, [lang, log]);
  return lang ? <TodoApp key={lang.id} lang={lang} /> : log ? <Changelog /> : <Landing />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <App />
    </ConvexProvider>
  </StrictMode>,
);
