// The same content as an ordinary document: for anyone who would rather read than operate, and for print. p12-deck's plain page
// (it shows what the cockpit already fetched, and only what the PUBLIC settings allow), with the mail by the sealed route.
// [confirm] Its own lines: "Back to the instrument", "Now", "Work", "Writing", "Contact", and "Write to Bailey" (p9-run's label; the
// address itself is never printed).
// New here: "Lately", "Last public push:", "Latest essays", "From GitHub, <time>." "From Substack, <time>." and the sentences it
// says while a source is being asked or cannot be reached. It shows only what the instrument already fetched.
import * as React from "react";

import { clock, countdown, Ext, isExternal, ITEMS, link, LINKS, PLACE, ROLE, stamp, THESIS, WORK } from "./content";
import { ago, type Data, day, type Src } from "./live";
import type { Public } from "../public";

export function Plain({ now, data, src, pub, onBack, onMail }: { now: number; data: Data; src: Record<string, Src>; pub: Public; onBack: () => void; onMail: () => void }) {
  const newest = data.repos?.find((r) => !r.fork && !r.archived) ?? data.repos?.[0];
  const commit = newest && pub.show.commitMessages ? (data.commits[newest.name]?.find((c) => c.own) ?? data.commits[newest.name]?.[0]) : undefined;
  const down = (k: string) => src[k]?.state === "down" && !src[k]?.asking;
  const writing = ITEMS.find((i) => i.id === "writing")!;
  const cd = countdown(now);
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <main className="plain" ref={ref} tabIndex={-1} aria-labelledby="plain-h">
      <p className="plain-back"><button type="button" className="lk" onClick={onBack}>Back to the instrument</button></p>
      <h1 id="plain-h">Bailey M. Jones</h1>
      <p className="p-role">{ROLE}</p>
      <p className="p-thesis">{THESIS}</p>
      <p className="p-meta">{PLACE} · <time className="tnum" dateTime={new Date(now).toISOString()}>{clock(new Date(now))}</time></p>

      <h2>Now</h2>
      <ul className="p-list">
        <li><strong>Building</strong> Blacksand: the secure ground AI agents run on.</li>
        <li><strong>Running</strong> SRA Syndicate, his company. Built to Adapt. Engineered to Endure.</li>
        <li><strong>Designing</strong> N1, which reads what your devices record and explains the numbers in plain words.</li>
        <li><strong>Writing</strong> Stoic Technologist: engineering, leadership and discipline, on LinkedIn and Substack.</li>
      </ul>

      {pub.show.repos && <h2>Lately</h2>}
      {!pub.show.repos ? null : newest ? (
        <>
          <p>Last public push: <strong>{newest.name}</strong>, {day(newest.pushed, now)} ({ago(newest.pushed, now)}).{commit ? <> “{commit.subject}”</> : null}</p>
          <p className="p-meta">From GitHub, <span className="tnum">{stamp(new Date(src.repos?.at ?? now))}</span>. Private work does not show.</p>
        </>
      ) : <p className="p-dim">{down("repos") ? <>GitHub is unreachable right now. His public code is at <Ext href={link("github").href} text={link("github").text} />.</> : "Asking GitHub for his latest public push."}</p>}

      <h2>Work</h2>
      {WORK.map((w) => (
        <section key={w.id} className="p-work" aria-labelledby={`p-${w.id}`}>
          <h3 id={`p-${w.id}`}>{w.name}</h3>
          <p>{w.line}</p>
          <p className="p-dim">
            {w.fields.filter(([k]) => k !== "what it is" || w.fields.find(([kk]) => kk === "what it is")?.[1] !== w.line).map(([k, v], i) => (
              <React.Fragment key={k}>
                {i > 0 && " "}
                {isExternal(v) ? <Ext href={v.href} text={v.text} /> : v}
              </React.Fragment>
            ))}
            {w.state === "countdown" && cd.days > 0 && <> {cd.long}</>}
          </p>
        </section>
      ))}

      <h2>Writing</h2>
      <p><strong>{writing.name}</strong>, on LinkedIn and Substack. AI operations; leadership without a title; discipline and deep work.</p>
      <p><Ext href={link("substack").href} text={link("substack").text} /></p>
      {data.posts && data.posts.length > 0 && (
        <>
          <h3>Latest essays</h3>
          <ul className="p-list p-posts">
            {data.posts.map((p) => <li key={p.href}><Ext href={p.href} text={p.title} /> <span className="p-date">{day(p.at, now)}</span></li>)}
          </ul>
          <p className="p-meta">From Substack, <span className="tnum">{stamp(new Date(src.feed?.at ?? now))}</span>.</p>
        </>
      )}
      {!data.posts && down("feed") && <p className="p-dim">The list of posts is unreachable right now.</p>}

      <h2>Contact</h2>
      <p><button type="button" className="lk" onClick={onMail}>Write to Bailey</button></p>
      <ul className="p-links">
        {LINKS.map((l) => <li key={l.key}><Ext href={l.href} text={l.text} /></li>)}
      </ul>
    </main>
  );
}
