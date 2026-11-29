// The live parts of the instrument: the day line, the taps that say where a pane's data came from and when, the activity
// tail and its thirty-day plot, and the records for a repository, a request and the list of sources. Every sentence here is
// in p12-deck's [confirm] list (see the top of Cockpit.tsx). Nothing is shown that the relay did not return, and nothing that
// the PUBLIC settings switch off.
import * as React from "react";

import { clock, Ext, link, stamp } from "./content";
import {
  ago, type Commit, type Data, day, dayKey, daylight, type Ev, type Fetch, hm, hm12, type Langs, plural, type Post, type Repo,
  size, type SourceDef, type Src,
} from "./live";
import type { Public } from "../public";

export function K({ children }: { children: React.ReactNode }) { return <kbd className="k">{children}</kbd>; }

// ── The tap: where a pane's data came from, when, and what state the source is in. A shape and a word, never colour alone. ──

export function tapState(s: Src | undefined, has: boolean): "asking" | "ok" | "stale" | "down" | "idle" {
  if (!s) return "idle";
  if (!has) return s.state === "down" && !s.asking ? "down" : s.asking ? "asking" : "idle";
  return s.state === "stale" ? "stale" : "ok";
}
export function TapMark({ state }: { state: string }) {
  return (
    <svg className={`tapmark is-${state}`} viewBox="0 0 8 8" aria-hidden="true" focusable="false">
      {state === "ok" && <rect x="1" y="1" width="6" height="6" />}
      {state === "stale" && <><rect x="1.5" y="1.5" width="5" height="5" className="hollow" /><rect x="1" y="4" width="6" height="3" /></>}
      {(state === "asking" || state === "idle") && <rect x="1.5" y="1.5" width="5" height="5" className="hollow" />}
      {state === "down" && <path d="M1.5 1.5 6.5 6.5M6.5 1.5 1.5 6.5" className="hollow" />}
    </svg>
  );
}
/** "github 18:52:07", "github 18:52:07, stale", "asking github", "github unreachable". */
export function Tap({ s, has, name, onOpen }: { s: Src | undefined; has: boolean; name: string; onOpen?: () => void }) {
  const state = tapState(s, has);
  const text = state === "ok" ? <>{name} <span className="tnum">{stamp(new Date(s!.at!))}</span></>
    : state === "stale" ? <>{name} <span className="tnum">{stamp(new Date(s!.at!))}</span>, stale</>
      : state === "down" ? <>{name} unreachable</>
        : state === "asking" ? <>asking {name}</> : <>{name}, not asked yet</>;
  const inner = <><TapMark state={state} /><span>{text}</span></>;
  // The mark shows the accent for a moment when an answer has just landed, then settles.
  const cls = `tap is-${state}${state === "ok" && Date.now() - s!.at! < 2500 ? " just" : ""}`;
  return onOpen ? <button type="button" className={cls} onClick={onOpen}><span className="sr">Source: </span>{inner}<span className="sr">. Open the request.</span></button> : <span className={cls}>{inner}</span>;
}
/** What a pane says while it has nothing to show: asking, or unreachable with a way to ask again. Never a spinner. */
export function Wait({ s, what, onRetry, children }: { s: Src | undefined; what: string; onRetry: () => void; children?: React.ReactNode }) {
  const down = s?.state === "down" && !s.asking;
  return (
    <p className="wait">
      {down ? <>{what} is unreachable right now{s?.tried ? <> (tried <span className="tnum">{stamp(new Date(s.tried))}</span>: {s.why})</> : null}. </> : <>Asking for {what.toLowerCase()}. </>}
      {down && children}
      {down && <> <button type="button" className="lk" onClick={onRetry}>Ask again</button></>}
    </p>
  );
}

// ── The day line: today in Dallas–Fort Worth, midnight to midnight, with the daylight drawn and a tick where the day stands ──

export function DayLine({ now }: { now: number }) {
  const d = daylight(now);
  const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
  return (
    <div className="dayline" role="img" aria-label={`Today in Dallas–Fort Worth, midnight to midnight. Sunrise ${hm12(d.rise)}, sunset ${hm12(d.set)}; it is ${d.up ? "day" : "night"} there now. Worked out on this page, not fetched.`}>
      <span className="dl-hours" aria-hidden="true">{Array.from({ length: 25 }, (_, i) => <i key={i} className={i % 6 === 0 ? "six" : ""} style={{ left: pct(i / 24) }} />)}</span>
      <span className="dl-day" aria-hidden="true" style={{ left: pct(d.riseAt), width: pct(d.setAt - d.riseAt) }} />
      <span className="dl-lab" aria-hidden="true" style={{ left: pct(d.riseAt) }}><span className="w">sunrise </span>{hm12(d.rise)}</span>
      <span className="dl-lab end" aria-hidden="true" style={{ right: pct(1 - d.setAt) }}><span className="w">sunset </span>{hm12(d.set)}</span>
      <span className="dl-now" aria-hidden="true" style={{ left: pct(d.now) }} />
    </div>
  );
}

// ── Activity: his public events, tailed, under a plot of the thirty days GitHub keeps ──────────────────────────────────────────

const DAYS = 30;
/** `small` is the first screen's: the marks and the count, without the axis words. */
export function Plot({ events, now, small = false }: { events: Ev[]; now: number; small?: boolean }) {
  const keys = Array.from({ length: DAYS }, (_, i) => dayKey(now - (DAYS - 1 - i) * 86400000));
  const count = new Map<string, number>();
  for (const e of events) { const k = dayKey(e.at); count.set(k, (count.get(k) || 0) + 1); }
  const vals = keys.map((k) => count.get(k) || 0);
  const max = Math.max(1, ...vals), per = Math.ceil(max / 8);
  const total = vals.reduce((a, b) => a + b, 0), active = vals.filter(Boolean).length;
  const first = now - (DAYS - 1) * 86400000;
  const monthAt = keys.findIndex((k, i) => i > 5 && i < DAYS - 7 && k.endsWith("-01"));
  const last = events.length ? events[events.length - 1].at : null;
  const quiet = last !== null && dayKey(last) !== dayKey(now);
  return (
    <figure className={"plot" + (small ? " small" : "")}>
      <div className="bars" role="img" aria-label={`Public events a day, ${day(first, now)} to today: ${plural(total, "event")} on ${plural(active, "day")}.`}>
        {vals.map((v, i) => (
          <span key={keys[i]} className="col">{Array.from({ length: Math.ceil(v / per) }, (_, j) => <i key={j} />)}</span>
        ))}
      </div>
      <div className="ruler" aria-hidden="true">
        {keys.map((k, i) => <i key={k} className={new Date(`${k}T12:00:00Z`).getUTCDay() === 1 ? "wk" : ""} style={{ left: `${(i / DAYS) * 100}%` }} />)}
        <b />
      </div>
      <div className="axis" aria-hidden="true" hidden={small}>
        <span>{day(first, now)}</span>
        {monthAt > 0 && <span className="mid" style={{ left: `${(monthAt / DAYS) * 100}%` }}>{day(now - (DAYS - 1 - monthAt) * 86400000, now)}</span>}
        <span className="end">today</span>
      </div>
      <figcaption>
        <span className="n tnum">{total}</span> public {total === 1 ? "event" : "events"} in {DAYS} days{per > 1 ? `; each mark is ${per}` : ""}.
        {quiet && <> None since {day(last!, now)}.</>} <span className="faint">Private work does not show here.</span>
      </figcaption>
    </figure>
  );
}

export function Activity({ data, src, now, seenAt, fresh, pub, onLeave, onRetry, onSource, record = false }: {
  data: Data; src: Record<string, Src>; now: number; seenAt: number | null; fresh: Set<string>; pub: Public;
  onLeave: (to: string, href: string) => void; onRetry: () => void; onSource: () => void;
  /** As a record it reads newest first and scrolls with the page; as a pane it is a log, oldest first, following its tail. */
  record?: boolean;
}) {
  const all = data.events;
  const events = React.useMemo(() => (all && record ? [...all].reverse() : all), [all, record]);
  const [at, setAt] = React.useState(-1);
  const ref = React.useRef<HTMLDivElement>(null);
  // The tail follows its newest line; a returning visitor is put at the line where they left off instead.
  React.useEffect(() => {
    const el = ref.current;
    if (!el || record) return;
    const mark = el.querySelector(".rule.last") as HTMLElement | null;
    el.scrollTop = mark ? mark.offsetTop - el.offsetTop : el.scrollHeight;
  }, [events?.length, seenAt, src.events?.state, record]);
  if (!events || !all) return <Wait s={src.events} what="His public activity" onRetry={onRetry}> <span>It is also at <Ext href={link("github").href} text={link("github").text} onLeave={onLeave} />.</span></Wait>;
  const subjects = new Map<string, string>();
  if (pub.show.commitMessages) for (const list of Object.values(data.commits)) for (const c of list as Commit[]) subjects.set(c.sha, c.subject);
  const cur = at < 0 || at >= events.length ? (record ? 0 : events.length - 1) : at;
  const go = (i: number) => {
    const n = Math.min(events.length - 1, Math.max(0, i));
    setAt(n);
    (ref.current?.querySelector(`[data-i="${n}"]`) as HTMLElement | null)?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "ArrowDown" || k === "j") { e.preventDefault(); e.stopPropagation(); go(cur + 1); }
    else if (k === "ArrowUp" || k === "k") { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
    else if (k === "Home" || k === "g") { e.preventDefault(); e.stopPropagation(); go(0); }
    else if (k === "End" || k === "G") { e.preventDefault(); e.stopPropagation(); go(events.length - 1); }
    else if (k === "Enter" || k === " ") e.stopPropagation();
  };
  let lastDay = "";
  const firstNew = seenAt === null || record ? -1 : events.findIndex((e) => e.at > seenAt);
  const firstFresh = events.findIndex((e) => fresh.has(e.id));
  return (
    <>
      <Plot events={all} now={now} />
      <div className={"tail etail print" + (record ? " flow" : "")} ref={ref} role="list" aria-label={`His public events on GitHub, ${record ? "newest" : "oldest"} first. Each opens on GitHub.`} onKeyDown={onKey}>
        {!events.length && <p className="wait">Nothing public in the thirty days GitHub keeps.</p>}
        {events.map((e, i) => {
          const k = dayKey(e.at), showDay = k !== lastDay, lastOfDay = i === events.length - 1 || dayKey(events[i + 1].at) !== k;
          lastDay = k;
          const subject = e.sha ? subjects.get(e.sha) : undefined;
          const what = e.kind === "push" || e.kind === "branch" || e.kind === "tag" ? `${e.repo}${e.ref ? ` ${e.ref}` : ""}` : `${e.repo}${e.num ? ` #${e.num}` : ""}`;
          const detail = e.kind === "push" ? subject ?? (e.sha ? e.sha.slice(0, 7) : "") : pub.show.commitMessages ? e.title ?? "" : "";
          return (
            <React.Fragment key={e.id}>
              {i === firstNew && i > 0 && <p className="rule last" role="listitem"><span>you were last here {day(seenAt!, now)}, <span className="tnum">{hm12(seenAt!)}</span></span></p>}
              {i === firstFresh && <p className="rule" role="listitem"><span>new since you arrived</span></p>}
              <div role="listitem" className="ev-li">
                <a
                  className={"ln ev" + (fresh.has(e.id) ? " fresh" : "")}
                  href={e.href} target="_blank" rel="noreferrer" data-i={i} tabIndex={i === cur ? 0 : -1}
                  onClick={() => { setAt(i); onLeave(`github.com/${e.own ? "bmjcoding/" : ""}${e.repo}`, e.href); }}
                  onFocus={() => setAt(i)}
                >
                  <time className="ts" dateTime={new Date(e.at).toISOString()}>{(showDay || lastOfDay) && <span className={"d" + (showDay ? " d-first" : "") + (lastOfDay ? " d-last" : "")}>{day(e.at, now)} </span>}{hm(e.at)}</time>
                  <span className="tx"><span className="verb">{e.verb}</span> <span className="obj">{what}</span>{detail && <span className="more">{detail}</span>}<span className="sr"> (opens on GitHub in a new tab)</span></span>
                </a>
              </div>
            </React.Fragment>
          );
        })}
        <p className="rule end" role="listitem"><span>end of what is public</span>{record && <Tap s={src.events} has name="github" onOpen={onSource} />}</p>
      </div>
    </>
  );
}

// ── Records ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function LangBar({ langs }: { langs: Langs }) {
  const total = langs.reduce((a, [, v]) => a + v, 0) || 1;
  const shown = langs.slice(0, 5);
  const pct = (v: number) => { const p = (v / total) * 100; return p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : "under 1"; };
  return (
    <div className="langs">
      <span className="langbar" aria-hidden="true">{shown.map(([n, v], i) => <i key={n} className={`s${i}`} style={{ flexGrow: Math.max(v / total, 0.012) }} />)}</span>
      <span className="langnames">{shown.map(([n, v], i) => <span key={n} className={`s${i}`}><i aria-hidden="true" />{n} <span className="tnum faint">{pct(v)}%</span></span>)}{langs.length > shown.length && <span className="faint">and {langs.length - shown.length} more</span>}</span>
    </div>
  );
}

export function RepoRecord({ repo, data, src, now, pub, onLeave, onRetry, onSource }: {
  repo: Repo; data: Data; src: Record<string, Src>; now: number; pub: Public; onLeave: (to: string, href: string) => void; onRetry: () => void; onSource: (key: string) => void;
}) {
  const commits = data.commits[repo.name], langs = data.langs[repo.name];
  const cs = src[`commits:${repo.name}`], ls = src[`langs:${repo.name}`];
  const flags = [repo.fork ? "A fork: the original is someone else’s." : "", repo.archived ? "Archived: read-only on GitHub." : ""].filter(Boolean).join(" ");
  return (
    <div className="rec repo-rec">
      <p className="dh">{repo.name}</p>
      <p className="lede">{repo.description ?? <span className="faint">No description on GitHub.</span>}{flags && <> <span className="faint">{flags}</span></>}</p>
      <dl className="fields">
        <div className="f">
          <dt>languages</dt>
          <dd>{langs ? (langs.length ? <LangBar langs={langs} /> : <span className="faint">None GitHub can name.</span>)
            : ls?.state === "down" && !ls.asking ? <span className="faint">Unreachable ({ls.why}). <button type="button" className="lk" onClick={onRetry}>Ask again</button></span>
              : <span className="faint">Asking GitHub.</span>}</dd>
        </div>
        <div className="f"><dt>last push</dt><dd>{day(repo.pushed, now, true)} <span className="faint">· {ago(repo.pushed, now)}</span></dd></div>
        <div className="f"><dt>created</dt><dd>{day(repo.created, now, true)}</dd></div>
        <div className="f"><dt>license</dt><dd>{repo.license ?? <span className="faint">None stated on GitHub.</span>}</dd></div>
        <div className="f"><dt>where</dt><dd><Ext href={repo.url} text={repo.url.replace(/^https:\/\//, "")} onLeave={onLeave} /></dd></div>
      </dl>
      <h3 className="sub">Last commits on {repo.branch}</h3>
      {commits ? (
        commits.length ? (
          <ol className="commits print">
            {commits.map((c) => (
              <li key={c.sha}>
                <a className="commit" href={c.href} target="_blank" rel="noreferrer" onClick={() => onLeave(`github.com/bmjcoding/${repo.name}`, c.href)}>
                  <span className="sha">{c.sha.slice(0, 7)}</span>
                  <time className="cd" dateTime={new Date(c.at).toISOString()}>{day(c.at, now)}</time>
                  <span className="cs">{pub.show.commitMessages ? <>{c.subject}{!c.own && c.author && <span className="faint"> · {c.author}</span>}</> : null}<span className="sr"> (opens on GitHub in a new tab)</span></span>
                </a>
              </li>
            ))}
          </ol>
        ) : <p className="wait">No commits.</p>
      ) : cs?.state === "down" && !cs.asking ? <p className="wait">Unreachable right now ({cs.why}). <button type="button" className="lk" onClick={onRetry}>Ask again</button></p>
        : <p className="wait">Asking GitHub.</p>}
      <p className="prov">
        <Tap s={src.repos} has name="github/repos" onOpen={() => onSource("repos")} />
        <Tap s={cs} has={!!commits} name="commits" onOpen={cs?.n ? () => onSource(`commits:${repo.name}`) : undefined} />
        <Tap s={ls} has={!!langs} name="languages" onOpen={ls?.n ? () => onSource(`langs:${repo.name}`) : undefined} />
      </p>
    </div>
  );
}

/** The posts the feed really holds, newest first. */
export function Posts({ posts, src, now, onLeave, onRetry, onSource }: { posts: Post[] | null; src: Src | undefined; now: number; onLeave: (to: string, href: string) => void; onRetry: () => void; onSource: () => void }) {
  return (
    <>
      <h4 className="sub">Essays</h4>
      {posts ? (
        posts.length ? (
          <ol className="posts print">
            {posts.map((p) => (
              <li key={p.href}>
                <time className="cd" dateTime={new Date(p.at).toISOString()}>{day(p.at, now, true)}</time>
                <span><Ext href={p.href} text={p.title} onLeave={onLeave} />{p.sub && <span className="psub">{p.sub}</span>}</span>
              </li>
            ))}
          </ol>
        ) : <p className="wait">Nothing public yet.</p>
      ) : <Wait s={src} what="The Substack feed" onRetry={onRetry}> <span>The essays are at <Ext href={link("substack").href} text={link("substack").text} onLeave={onLeave} />.</span></Wait>}
      <p className="prov"><Tap s={src} has={!!posts} name="substack/feed" onOpen={src?.n ? onSource : undefined} /></p>
    </>
  );
}

const OUT: Record<Fetch["outcome"], string> = { asking: "asking", accept: "accept", deny: "deny", error: "error", unreachable: "no answer" };

/** One request in the session log: the verb, what was asked for, and how it went. It rewrites itself when the answer lands. */
export function WireText({ f }: { f: Fetch }) {
  return (
    <>
      <span className={`verb v-${f.outcome}`}>{OUT[f.outcome]}</span> <span className="obj">{f.label}</span>
      <span className="more">
        {f.outcome === "asking" ? "waiting for the relay"
          : f.outcome === "unreachable" ? f.why
            : <>{f.status}{f.outcome === "accept" ? <> · {size(f.bytes)}</> : <> · {f.why}</>} · <span className="tnum">{f.ms} ms</span></>}
      </span>
    </>
  );
}

export function FetchRecord({ f, onAgain, onSources }: { f: Fetch; onAgain: () => void; onSources: () => void }) {
  return (
    <div className="rec fetch-rec">
      <p className={`dh out-${f.outcome}`}><span className="outw">{OUT[f.outcome]}</span></p>
      <p className="lede req">GET /api/{f.path}</p>
      <dl className="fields">
        <div className="f"><dt>asked by</dt><dd>{f.by === "visitor" ? "You, from the command line." : "The page."}</dd></div>
        <div className="f"><dt>asked at</dt><dd><span className="tnum">{clock(new Date(f.at))}</span></dd></div>
        <div className="f"><dt>goes to</dt><dd>{f.host || <span className="faint">Nothing on the list.</span>}</dd></div>
        <div className="f">
          <dt>answer</dt>
          <dd>
            {f.outcome === "asking" ? <span className="faint">Waiting.</span>
              : f.outcome === "unreachable" ? <>No answer: {f.why}.</>
                : <><span className="tnum">{f.status}</span>{f.bytes !== null && <> · {size(f.bytes)}</>} · <span className="tnum">{f.ms} ms</span>{f.outcome !== "accept" && f.why ? <> · {f.why}</> : null}</>}
          </dd>
        </div>
        {f.note && <div className="f"><dt>it held</dt><dd>{f.note}</dd></div>}
        {f.body && <div className="f"><dt>body</dt><dd><code className="body-raw">{f.body}</code></dd></div>}
      </dl>
      {f.outcome === "deny" && <p className="say">That refusal is real. The relay behind this page reaches an exact list and answers nothing else, which is how Blacksand treats an agent.</p>}
      {f.outcome === "unreachable" && <p className="say">The page keeps what it last had, marks it stale, and asks again in ten minutes.</p>}
      <div className="acts">
        <button type="button" className="lk" onClick={onAgain} disabled={f.outcome === "asking"}>Ask again</button>
        <button type="button" className="lk" onClick={onSources}>Every source</button>
      </div>
    </div>
  );
}

/** The state of every source in one word, for the status line: how many answered, when, and whether any is failing. */
export function health(defs: SourceDef[], src: Record<string, Src>, data: Data) {
  const has: Record<string, boolean> = { repos: !!data.repos, events: !!data.events, feed: !!data.posts, weather: !!data.weather };
  const st = defs.map((d) => tapState(src[d.key], has[d.key]));
  const ok = st.filter((x) => x === "ok").length, stale = st.filter((x) => x === "stale").length, down = st.filter((x) => x === "down").length;
  const at = Math.max(0, ...defs.map((d) => src[d.key]?.at ?? 0));
  const state = down ? "down" : stale ? "stale" : ok === defs.length && defs.length ? "ok" : st.some((x) => x === "asking") ? "asking" : "idle";
  return { n: defs.length, ok, stale, down, at, state, just: state === "ok" && Date.now() - at < 2500 };
}

/** The sources as the drawer shows them: one line each, its state in a shape and a word, and when it last answered. */
export function SourcesShort({ defs, src, data, fetches, nextAt, onOpen, onRefresh, onRefuse, onAll }: {
  defs: SourceDef[]; src: Record<string, Src>; data: Data; fetches: Fetch[]; nextAt: number | null;
  onOpen: (n: number) => void; onRefresh: () => void; onRefuse: () => void; onAll: () => void;
}) {
  const has: Record<string, boolean> = { repos: !!data.repos, events: !!data.events, feed: !!data.posts, weather: !!data.weather };
  const ok = fetches.filter((f) => f.outcome === "accept").length, no = fetches.filter((f) => f.outcome === "deny").length;
  const lost = fetches.filter((f) => f.outcome === "error" || f.outcome === "unreachable").length;
  const say = (st: string) => (st === "ok" ? "answered" : st === "stale" ? "stale" : st === "down" ? "unreachable" : st === "asking" ? "asking" : "not asked yet");
  return (
    <div className="srcs-short">
      <ul className="ss" aria-label="Sources">
        {defs.map((d) => {
          const s = src[d.key], st = tapState(s, has[d.key]);
          return (
            <li key={d.key} className={`ss-row is-${st}`}>
              {s?.n ? <button type="button" className="open" onClick={() => onOpen(s.n!)}>{d.label}<span className="sr">: open its last request</span></button> : <span>{d.label}</span>}
              <span className={`tap is-${st}`}><TapMark state={st} /><span className={`st st-${st}`}>{say(st)}</span></span>
              <span className="tnum when">{s?.at ? <>{stamp(new Date(s.at))} · {s.ms} ms</> : s?.tried ? <>tried {stamp(new Date(s.tried))}</> : ""}</span>
            </li>
          );
        })}
        <li className="ss-row">
          <span>anything else</span>
          <span><span className="verb v-deny">deny</span></span>
          <span className="tnum when">403 · not-allowlisted</span>
        </li>
      </ul>
      <p className="tally">egress: <span className="tnum">{ok}</span> allowed, <span className="tnum">{no}</span> denied{lost ? <>, <span className="tnum">{lost}</span> unanswered</> : null}{nextAt ? <span className="faint"> · asks again at <span className="tnum">{hm(nextAt)}</span></span> : null}</p>
      <div className="acts">
        <button type="button" className="lk" onClick={onRefresh}>Ask them all again</button>
        <button type="button" className="lk" onClick={onRefuse}>Ask for something off the list</button>
        <button type="button" className="lk" onClick={onAll}>Every source</button>
      </div>
    </div>
  );
}

export function SourcesRecord({ defs, src, data, fetches, nextAt, onOpen, onRefresh, onRefuse }: {
  defs: SourceDef[]; src: Record<string, Src>; data: Data; fetches: Fetch[]; nextAt: number | null;
  onOpen: (n: number) => void; onRefresh: () => void; onRefuse: () => void;
}) {
  const has: Record<string, boolean> = { repos: !!data.repos, events: !!data.events, feed: !!data.posts, weather: !!data.weather };
  const per = fetches.filter((f) => /^(commits|langs):/.test(f.key));
  const ok = fetches.filter((f) => f.outcome === "accept").length, no = fetches.filter((f) => f.outcome === "deny").length;
  const lost = fetches.filter((f) => f.outcome === "error" || f.outcome === "unreachable").length;
  const say = (s: Src | undefined, got: boolean) => {
    const st = tapState(s, got);
    return st === "ok" ? "answered" : st === "stale" ? "stale" : st === "down" ? "unreachable" : st === "asking" ? "asking" : "not asked yet";
  };
  return (
    <div className="rec src-rec">
      <p className="dh">One way in</p>
      <p className="lede">Everything live on this page comes through one relay with an exact list. Nothing was asked for until the first screen was up.</p>
      <div className="srcs" role="table" aria-label="Sources">
        <div className="sr-row head" role="row"><span role="columnheader">source</span><span role="columnheader">fills</span><span role="columnheader">state</span><span role="columnheader">last answer</span></div>
        {defs.map((d) => {
          const s = src[d.key];
          return (
            <div key={d.key} className="sr-row" role="row">
              <span role="rowheader">{s?.n ? <button type="button" className="open" onClick={() => onOpen(s.n!)}>{d.label}</button> : d.label}</span>
              <span role="cell" className="dim">{d.feeds}</span>
              <span role="cell" className={`tap is-${tapState(s, has[d.key])}`}><TapMark state={tapState(s, has[d.key])} /><span className={`st st-${tapState(s, has[d.key])}`}>{say(s, has[d.key])}</span></span>
              <span role="cell" className="tnum dim">{s?.at ? <>{stamp(new Date(s.at))} · {s.ms} ms</> : s?.tried ? <>tried {stamp(new Date(s.tried))}</> : ""}</span>
            </div>
          );
        })}
        <div className="sr-row" role="row">
          <span role="rowheader">github/NAME/…</span>
          <span role="cell" className="dim">A repository’s commits and languages, when its record is opened</span>
          <span role="cell" className="dim">{per.length ? `${per.length} asked` : "none asked yet"}</span>
          <span role="cell" />
        </div>
        <div className="sr-row" role="row">
          <span role="rowheader">daylight</span>
          <span role="cell" className="dim">The day line</span>
          <span role="cell" className="dim">worked out here</span>
          <span role="cell" className="dim">not fetched</span>
        </div>
        <div className="sr-row" role="row">
          <span role="rowheader">anything else</span>
          <span role="cell" className="dim">Nothing</span>
          <span role="cell"><span className="verb v-deny">deny</span></span>
          <span role="cell" className="tnum dim">403 · not-allowlisted</span>
        </div>
      </div>
      <p className="tally">egress: <span className="tnum">{ok}</span> allowed, <span className="tnum">{no}</span> denied{lost ? <>, <span className="tnum">{lost}</span> unanswered</> : null}{nextAt ? <span className="faint"> · asks again at <span className="tnum">{hm(nextAt)}</span> while this page is in view</span> : null}</p>
      <div className="acts">
        <button type="button" className="lk" onClick={onRefresh}>Ask them all again</button>
        <button type="button" className="lk" onClick={onRefuse}>Ask for something off the list</button>
      </div>
    </div>
  );
}
