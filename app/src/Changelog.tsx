import { CHANGES } from "./data/changelog";
import { LANGS } from "./data/languages";
import { Link, Mark, Out, ThemeSwitch } from "./ui";

// The days are plain dates, so format them in UTC or they slip back one in the Americas.
const day = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function Changelog() {
  return (
    <div className="page log">
      <a className="skip" href="#main">Skip to content</a>
      <header className="bar">
        <Link to="/" className="brand"><img src="/favicon.svg" alt="" width="28" height="28" />Lang bench</Link>
        <nav aria-label="Page"><Link to="/">Results</Link></nav>
        <ThemeSwitch />
      </header>
      <main id="main">
        <div className="loghead">
          <h1>Changelog</h1>
          <p className="about">Which languages I tested, what changed in how I time them, and what I fixed. Newest first.</p>
        </div>
        {CHANGES.map((d) => (
          <section key={d.day} className="day" aria-labelledby={`d-${d.day}`}>
            <h2 id={`d-${d.day}`}><time dateTime={d.day}>{day.format(new Date(d.day))}</time></h2>
            <ul>
              {d.changes.map((c) => (
                <li key={c.title}>
                  <p className="soft">{c.kind}</p>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                  {c.langs && <p className="marks">{LANGS.filter((l) => c.langs!.includes(l.id)).map((l) => <Link key={l.id} to={`/${l.id}`} aria-label={`${l.name} app`} title={l.name}><Mark lang={l} size={32} /></Link>)}</p>}
                  {c.links && <p className="textlinks">{c.links.map((k) => k.href.startsWith("/") ? <a key={k.href} href={k.href}>{k.label}</a> : <Out key={k.href} href={k.href}>{k.label}</Out>)}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
