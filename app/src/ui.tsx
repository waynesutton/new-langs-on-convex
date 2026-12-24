import { useLayoutEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { go } from "./main";
import type { Lang } from "./data/languages";

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        go(to);
      }}
      {...rest}
    />
  );
}

export function Out({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <a className={className} href={href} target="_blank" rel="noreferrer">{children}</a>;
}

export function Mark({ lang, size = 36 }: { lang: Lang; size?: number }) {
  return (
    <span className="mark" style={{ width: size, height: size }}>
      {lang.logo ? <img src={lang.logo} alt="" width={size} height={size} /> : <span aria-hidden style={{ fontSize: size * 0.42 }}>{lang.name.slice(0, 2)}</span>}
    </span>
  );
}

type Option<T> = { value: T; label: string };

// A segmented control whose thumb slides to the picked option, on one row or several.
export function Segments<T extends string | number>(p: { label: string; value: T; options: readonly Option<T>[]; onChange: (v: T) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; y: number; w: number; h: number }>();
  useLayoutEffect(() => {
    const place = () => {
      const on = box.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (on) setThumb({ x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight });
    };
    place();
    const o = new ResizeObserver(place);
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, [p.value, p.options.length]);
  return (
    <div className={`segments ${p.className ?? ""}`} role="group" aria-label={p.label} ref={box}>
      {thumb && <span className="thumb" style={{ width: thumb.w, height: thumb.h, transform: `translate(${thumb.x}px, ${thumb.y}px)` }} />}
      {p.options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === p.value} onClick={() => p.onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

// State that lives in the address, so a picked view can be linked to.
export function useParam<T extends string>(name: string, allowed: readonly T[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    const got = new URLSearchParams(location.search).get(name) as T;
    return allowed.includes(got) ? got : fallback;
  });
  const set = (v: T) => {
    const url = new URL(location.href);
    if (v === fallback) url.searchParams.delete(name);
    else url.searchParams.set(name, v);
    history.replaceState(history.state, "", url);
    morph(() => setValue(v));
  };
  return [value, set] as const;
}

// Moved rows slide to their new place where the browser supports it.
export function morph(change: () => void) {
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => flushSync(change));
  else change();
}

// Digits pop in when the number changes.
export function Pop({ children }: { children: string | number }) {
  return <span className="pop" key={String(children)}>{children}</span>;
}

export function ns(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} s`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} ms`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1)} µs`;
  return `${Math.round(n)} ns`;
}
export function bytes(n: number) {
  return n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : n >= 1e3 ? `${(n / 1e3).toFixed(1)} KB` : `${n} B`;
}

type Theme = "light" | "dark";
const system = (): Theme => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
function paint(theme: Theme) {
  document.documentElement.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.documentElement).backgroundColor);
}
export function applySavedTheme() {
  const saved = localStorage.getItem("lang-bench-theme");
  paint(saved === "light" || saved === "dark" ? saved : system());
}
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.style.colorScheme as Theme) || system());
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="theme" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}
      onClick={() => { localStorage.setItem("lang-bench-theme", next); paint(next); setTheme(next); }}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        {next === "dark"
          ? <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
          : <path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />}
      </svg>
    </button>
  );
}
