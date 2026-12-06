// The cockpit, reorganised (round seven, p17-deck). A prototype: not shipped, not reviewed by the council. It leaves Basalt
// behind on purpose, except inside Basalt's own specimen. The sandbox front page (App.tsx, run.css, commands.tsx) is p16-run's,
// untouched.
//
// What p16-run's cockpit could do, this one can: nothing was taken out. What changed is what is on the screen at rest.
//   The owner on p16-run's cockpit: "a bit hard to tell what I am looking at at first glance, but super powerful."
//
// The organising rule. The default is one column in the form of htop: who he is and what is happening now on top, one table of
// everything that opens underneath, and a status line at the foot. Things are grouped by what they are, and the group's rank is
// its type size: his name, then the work, the writing and the way to reach him (his own words, the large rows), then his public
// code (the wire's words, the small grid). The instrument's own machinery (the session log, the sources and their health, the
// requests) is about the visit, not about him, so it is shut in a drawer under the column, one key away (i), and summed up in
// one button on the status line.
//
// What moved where:
//   - His name: from a double-height banner in the header to the first line of the first screen, at three times the cell.
//   - His clock, the place, the weather and the day line: from the header to "now" on the first screen. A record's header keeps
//     the place and the time to the minute.
//   - "Last push", and the thirty-day plot that was the Activity pane's head: into "now". The tail of events is a record of its
//     own ("activity"), newest first, one press away.
//   - Contents: it is the first screen's table. The "Now" row is gone because the first screen is Now. Moving the cursor no
//     longer opens what it passes; Enter opens, esc comes back to the same row.
//   - The newest post: under the writing's row. The links: under "Write to him".
//   - The session pane, and the list of sources (which was only a record): the drawer. "this visit" and its count: the drawer.
//   - The legend of keys on the status line: gone. The first screen names four keys; the manual (?) has the rest.
//   - The "try" commands on Now: the manual already lists them under "Things to try".
//   - Layouts: "column" is new and is the default. "deck" and "split" are p16-run's panes, without their corner brackets,
//     column rulers and index numbers. p16-run's "focus" (the record alone) is what the column is, so that name still works,
//     in a command and in an old link, and means the column.
//   - Source stamps: one per live block on the first screen (two: "now" and "code"), not one per pane and per record line. The
//     status line says how all the sources stand. A block whose source is failing says so in words, where it is.
//
// What tells a visitor what they are looking at:
//   - live or written: what the wire fetched sits under a square mark with the source's name and the time it answered; a
//     hollow, half or crossed mark and a word say when it is still being asked, stale or unreachable. His own words carry no mark.
//   - what opens: a row that opens ends in what it opens into and a chevron; a link that leaves ends in an arrow.
//   - where they are: the header's path (his name, the group, the thing), with esc beside it; the cursor's row on the way back.
//   - nothing on the first screen moves when the wire answers, fails, or the table is filtered (test.mjs measures it).
//
// The base is p13-deck, the workspace: everything a visitor can change about what they are looking at is one value (state.ts),
// so undo, a shared link, the session log and replay always agree. Into it comes what p12-deck added, the wire: his public
// activity as a live pane, his public repositories in Contents with the record each one opens, the real posts in the Writing
// reader, and in the header his local time, the day line and the weather. A repository, a request and the list of sources are
// views like any other, so they too can be undone, shared (a request excepted: it belongs to its visit) and replayed.
//
// It is the other room of the run that began on the front page (App.tsx hands it a bridge):
//   - what the visitor read and followed in the sandbox is already in the session log, in the sandbox's own log words;
//   - Blacksand's instrument is that same run: the same id, list and record. A request sent in it is written down in the sandbox;
//   - every answer the relay gives is written into the run too, so a refusal made here is in the sandbox's record;
//   - "exit" (q, or the Sandbox button) goes back to the sandbox and the run goes on; "end" (or the instrument's "End the run")
//     ends it in both rooms and leaves the front page's one record.
//
// The wire keeps p12-deck's rules: nothing is asked for until the cockpit has been opened and painted; every pane says where its
// data came from and when; a slow or failed source says so in words and keeps what it last had, marked stale; every request is
// a line in the session log that opens its own record; anything not on the relay's list gets the relay's real 403.
// Nothing is kept beyond the tab: no cookie, no local or session storage. Pane widths, the layout, the command history and a
// drafted message live in this component, for the run. (So p12-deck's "you were last here" line is gone: it needed storage.)
//
// Colour: one, the sandbox's (--no), used as the sandbox uses it. It is on what was refused, and for a moment on what has just
// changed (a source that has just answered, an event that is new since you arrived). Focus, the cursor and "now" are ink.
// The one place another hue can appear is inside Basalt's specimen board, where Basalt's own components show Basalt's own status
// colours: that board is the product shown as itself, not the cockpit's chrome.
//
// Where the two cockpits disagreed, p13-deck's meaning won, since it is the base: s shares the view, l cycles layouts, r replays
// (in the session pane). p12-deck's "ask every source again" is r while focus is in Activity, the command "refresh", and a
// button wherever a source has failed; "sources" is a command and the place any source mark opens.
//
// [confirm] Every line of copy is a draft. The owner approves every word before it goes live.
//
// Kept from p13-deck and p12-deck, already [confirm] in their own files (apps/p13-deck/App.tsx, apps/p12-deck/App.tsx): every
// label, sentence, log line, hint and help row that is not listed below.
//
// New or changed in p17-deck, every one [confirm]:
//   - First screen: "This site works like a terminal application, and every part of it also works by pointer." (p16-run's
//     sentence, its second half dropped: "Pick anything on the left, or press : and type. ? is the manual."). On touch:
//     "Tap anything to open it." (was "Tap anything in the bar below to open it."). The labels "now", "activity", and in the
//     margin "work", "writing", "reach", "code". "last push" and "last post" are p16-run's. The button "All activity". The
//     keys line: "move", "opens", "takes a command", "is the manual". Castle Nutrition's state reads "opens in <countdown>".
//     Each row ends in what it opens into, in p16-run's words: run, curve, week, specimen, reader, compose; and "record" for
//     what opens into a plain record. The filter's count ("5 of 17") and "clear".
//   - Dropped from Now: the "try" row of commands, and the hint under Contents, "⏎ goes in · space marks to compare" (both
//     are in the manual). "Rather read an ordinary page? Open the plain page" now shows only on a phone, at the foot of the
//     first screen, where the header has no room for the button.
//   - Header: the layout's three names as buttons ("column", "deck", "split"); "esc back"; the path "Bailey M. Jones / work /
//     Blacksand". "Plain page" lost its key chip (p is in the manual).
//   - Status line: "<n> of <n> sources answered <time>", "<n> of <n> sources stale", "<n> of <n> sources unreachable", "asking
//     <n> sources"; "session <m:ss>"; "command". On a phone the drawer's button reads "Session".
//   - The drawer: the titles "Session" and "Sources"; "close". Its sources are p16-run's words, one line each.
//   - Commands, with their hints: "inspect" ("Show the session and the sources. Again to put them away."), "activity" ("His
//     public activity on GitHub."), "home" ("Back to the first screen."); "layout" now reads "<column|deck|split>", "One
//     column, or the panes.".
//   - Log lines: "Opened the session and the sources.", "Closed the session and the sources.", "Opened the activity.",
//     "Switched to the column layout.". The message for z with nothing to zoom: "The record already has the window. l brings
//     the panes."
//   - Help: "Move the cursor on the first screen. j and k too."; "Open the row the cursor is on. On a record, go into it: its
//     first control, ready for keys."; "Come back out, to the first screen. Also closes a comparison, a zoom or a filter.";
//     "The next control, or the next pane."; "Cycle the layouts: column, deck, split."; the rows for i and p; "Any name on the
//     first screen is a command too."; and one thing to try changed: "layout deck", "everything at once, in panes".
//   - The activity's record is headed "Activity".
//
// New or changed in p16-run, every one [confirm]:
//   - Header: the button "Sandbox" (a back chevron before it, q its key). The place now sits over the time and the weather.
//   - Commands, with their hints: "exit" ("Back to the sandbox. The run goes on."), "end" ("End the run and delete the
//     sandbox.", p9-run's own line), "get" ("Ask the relay for anything."), "sources" ("Show every source and the state it is
//     in.") and "refresh" ("Ask every source again."), the last three from p12-deck's help. "zoom" also takes "activity".
//   - Help: the row for q ("Back to the sandbox. The run goes on."), the row for r in Activity ("In Activity, ask every source
//     again."), the five commands above in the command list, and one more thing to try: "get example.com", "ask for something
//     off the list" (p12-deck's button label).
//   - Header and status line: "Share view" left the header to make room, and is "share" in the status line's legend, where
//     "help" was (Help stays in the header). The status line's run reads "run <id> <n> allowed, <n> denied" and opens the run.
//     Now's "try" row gains ":get example.com".
//   - Layouts: "deck" is now the four panes (contents, record, activity over session); "split" is p13-deck's own first layout
//     (contents over session, the record wide); "focus" is unchanged.
//   - His address is not printed anywhere in the cockpit, because the front page says "You are not handed his address." So:
//     Contact's second line in Contents is its own "Email is the way to reach him."; Contact's head is "Write to him" over
//     p9-run's "You are not handed his address. The proxy adds it on the way out, and your mail app opens with it filled in.";
//     the "reach" row on Now is a button, "Write to him"; the message's "to" line reads "Bailey M. Jones, the proxy adds his
//     address"; the plain page says "Write to Bailey" (p9-run's label) as a button.
//   - The session log's lines for what happened in the sandbox use the sandbox's log words: "read <file>", "accept <host>",
//     "deny <host> · 403 · not-allowlisted", "accept mail, key added", "ok <step>". The instrument no longer adds "Allowed …" /
//     "Refused …" sentences for the same thing. "Session started." carries the time the run began, on the front page.
//   - Blacksand's instrument: "ls" lists the sandbox's five files; reading one (cat now, or now) opens its record; rm deletes
//     the visitor's copy, with p9-run's sentences ("It was your copy. His is untouched, …"), since it is the same sandbox.
//   - Contents: the note under "public code" is worked out, not written: "<names> are private." / "<name> is private.", from
//     the work that names a repository GitHub does not list. It is left out when there is nothing to say.
//   - Dropped from p13-deck: the instrument's own ended state ("Start a new run", "Copy the record") and "Started Blacksand
//     run <id>."; the front page's record is the one record. Dropped from p12-deck: its "Session ended" dialog and its own
//     session id; "you were last here …"; the Reach pane (the same links are on Contact and Now).
import * as React from "react";
import { flushSync } from "react-dom";
import { BrandSvg, isComposingKey, useMediaQuery } from "@srasyndicate/basalt";
import { breakpoint } from "@srasyndicate/basalt-tokens/breakpoints";
import { XCircleIcon } from "@phosphor-icons/react/dist/csr/XCircle";

import sraMark from "brand/sra-syndicate/mark.svg?raw";
import type { Public } from "../public";
import { BOOT, type Entry as RunEntry, judge, type Net, sealedAddress, tally } from "../run";
import {
  byId, clock, countdown, Ext, haystack, isExternal, ITEMS, type Item, LINKS, PLACE, ROLE, short, stamp, THESIS, WORK, WORK_FIELDS,
  type Value,
} from "./content";
import { Compose, type Draft } from "./inst/Compose";
import { Curve } from "./inst/Curve";
import { Reader } from "./inst/Reader";
import { interpret, RunInst, type Turn } from "./inst/Run";
import { Week } from "./inst/Week";
import {
  ago, agoShort, ask as askRelay, BASE, commitsOf, type Data, day, digest, EMPTY, EVERY, type Fetch, guessHost, langsOf, plural, readCommits,
  readEvents, readFeed, readLangs, readRepos, readWeather, relayPath, type Repo, type SourceDef, type Src,
} from "./live";
import { Activity, DayLine, FetchRecord, health, K, Plot, Posts, RepoRecord, SourcesRecord, SourcesShort, Tap, TapMark, tapState, Wait, WireText } from "./panes";
import { Plain } from "./Plain";
import { base, DAYS, describe, fromHash, type Layout, layoutOf, LAYOUTS, type LogFilter, LOGS, type Pane, phaseAt, same, type Theme, toHash, type View, WEEKS } from "./state";

/** The run, as the cockpit is handed it. One run, two rooms: this is the door between them. */
export interface Bridge {
  id: string;
  entries: RunEntry[];
  phase: "running" | "frozen" | "wiping" | "gone" | "ended";
  /** What the visitor has deleted from their copy of the sandbox. */
  deleted: ReadonlySet<string>;
  startedAt: number;
  /** How the page arrived, measured once on the front page. */
  ready: { at: number; ms: number; files: number; away: number } | null;
  theme: Theme;
  setTheme: (t: Theme) => void;
  pub: Public;
  /** Whether the cockpit is the room on show. */
  active: boolean;
  /** Write an egress down in the run, and get the line back. */
  net: (e: Omit<Net, "t" | "id">) => Net;
  read: (file: string) => void;
  remove: (files: string[]) => void;
  /** Back to the sandbox. The run goes on. */
  leave: () => void;
  /** End the run, in both rooms. */
  end: () => void;
}

type Kind = "sys" | "tick" | "view" | "run" | "cmd" | "egress" | "act" | "wire";
interface Entry { n: number; at: number; text: string; kind: Kind; to?: View; fetch?: number; run?: RunEntry }

const DEF = { nav: 46, log: 44 };
const LIM = { nav: [38, 64], log: [36, 56] } as const;

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Under Basalt's md breakpoint (720): the cockpit is one column, as on a phone. */
const PHONE = `(max-width: ${breakpoint.md - 1}px)`;
const phone = () => typeof matchMedia === "function" && matchMedia(PHONE).matches;
/** The specimen board, and with it Basalt's stylesheet and the kit's lit figure: loaded when the cockpit is first entered, not on the front page. */
let specimenModule: typeof import("./inst/Specimen") | undefined;
const loadSpecimen = () => import("./inst/Specimen").then((m) => (specimenModule = m));
const LazySpecimen = React.lazy(() => loadSpecimen().then((m) => ({ default: m.Specimen })));
/** Once the board's code is in, it is drawn at once: a lazy component would still suspend for a frame, and a phone would scroll to where the empty board was. */
function Specimen(props: React.ComponentProps<typeof LazySpecimen>) {
  const Loaded = specimenModule?.Specimen;
  return Loaded ? <Loaded {...props} /> : <React.Suspense fallback={null}><LazySpecimen {...props} /></React.Suspense>;
}
const INST: Record<string, string> = { blacksand: "run", basalt: "specimen", n1: "week", "sra-syndicate": "curve", writing: "reader", contact: "compose" };
/** Which of the sandbox's files a record in the cockpit is. Opening one is reading it, and the run's record counts it. */
const FILE_OF = (i: Item): string | null => (i.group === "now" ? "now" : i.group === "work" ? "work" : i.group === "writing" ? "writing" : i.group === "contact" ? "contact" : null);

/** A layout change runs as a view transition, so panes slide to their new edges. Instant under reduced motion. */
function morph(fn: () => void) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!d.startViewTransition || reduced()) { fn(); return; }
  d.startViewTransition(() => flushSync(fn));
}
const repoItem = (r: Repo, now: number): Item => ({ id: `repo:${r.name}`, group: "code", name: r.name, part: r.language ?? "", state: agoShort(r.pushed, now), line: r.description ?? "", fields: [] });
const hay = (i: Item) => (i.group === "code" ? `${i.name} ${i.part} ${i.line}`.toLowerCase() : haystack(i));

// ── Small parts ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

function Chevron({ className = "chev" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 6 10" aria-hidden="true" focusable="false"><path d="M1.25 1.75 4.5 5 1.25 8.25" /></svg>;
}
function Mark({ on }: { on: boolean }) {
  return <svg className={"mark" + (on ? " on" : "")} viewBox="0 0 10 10" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" width="7" height="7" rx="1" /></svg>;
}
function Hit({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const at = text.toLowerCase().indexOf(q);
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<mark className="hit">{text.slice(at, at + q.length)}</mark>{text.slice(at + q.length)}</>;
}
function V({ v, onLeave }: { v: Value; onLeave: (to: string, href: string) => void }) {
  return isExternal(v) ? <Ext href={v.href} text={v.text} onLeave={onLeave} /> : <>{v}</>;
}
function uptime(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** What was written down in the sandbox, in the sandbox's own log words: the event, what it was about, and how it went. */
function runWords(e: RunEntry): [string, string, string] {
  if (e.t === "read") return ["read", e.file === "work" ? "work/" : e.file, ""];
  if (e.t === "step") return [e.state, e.text, ""];
  return [e.event, e.kind === "mail" ? "mail, key added" : e.authority, e.event === "deny" ? `${e.status} · ${e.reason}` : ""];
}
function RunText({ e }: { e: RunEntry }) {
  const [verb, obj, more] = runWords(e);
  return <><span className="verb">{verb}</span> <span className="obj">{obj}</span>{more && <span className="more">{more}</span>}</>;
}

/** The visit, minute by minute: one bar a minute, its height the things done in it. Nothing moves until something is done. */
function Trace({ log, started, now }: { log: Entry[]; started: number; now: number }) {
  const mins = Math.max(1, Math.floor((now - started) / 60000) + 1);
  const from = Math.max(0, mins - 24);
  const counts = Array.from({ length: mins - from }, () => 0);
  let total = 0;
  for (const e of log) {
    if (e.kind === "tick" || e.kind === "sys") continue;
    total += 1;
    const m = Math.floor((e.at - started) / 60000) - from;
    if (m >= 0 && m < counts.length) counts[m] += 1;
  }
  const max = Math.max(6, ...counts);
  return (
    <p className="trace">
      <span className="dim">this visit</span>
      <svg viewBox={`0 0 ${24 * 7} 18`} aria-hidden="true" focusable="false">
        <line className="floor" x1={0} x2={24 * 7} y1={17.5} y2={17.5} />
        {counts.map((c, i) => { const h = Math.max(1, (c / max) * 17); return <rect key={i} className={i === counts.length - 1 ? "now" : ""} x={i * 7} y={18 - h} width={5} height={h} />; })}
      </svg>
      <span className="tnum">{total} {total === 1 ? "action" : "actions"}</span>
    </p>
  );
}

// ── The application ────────────────────────────────────────────────────────────────────────────────────────────────────────────

export function Cockpit({ bridge }: { bridge: Bridge }) {
  const pub = bridge.pub;
  const [plain, setPlain] = React.useState(() => location.hash === "#plain");
  const [v, setV] = React.useState<View>(() => fromHash(location.hash, bridge.theme) ?? base(bridge.theme));
  const [now, setNow] = React.useState(() => Date.now());
  const [marked, setMarked] = React.useState<string[]>(() => (v.cmp ? [...v.cmp] : []));
  const [widths, setWidths] = React.useState({ ...DEF });
  const [log, setLog] = React.useState<Entry[]>([]);
  const [logAt, setLogAt] = React.useState(-1);
  const [drag, setDrag] = React.useState<"nav" | "log" | null>(null);
  /** Where the cursor sits on the first screen. It is a place, not a view: moving it changes nothing, and Enter opens it. */
  const [cur, setCur] = React.useState("blacksand");
  const isPhone = useMediaQuery(PHONE);
  const [turns, setTurns] = React.useState<Turn[]>([]);
  const [rhist, setRhist] = React.useState<string[]>([]);
  const [draft, setDraft] = React.useState<Draft>({ subject: "", body: "" });
  const [cmd, setCmd] = React.useState<{ text: string; sel: number; hAt: number; stem?: string } | null>(null);
  const [msg, setMsg] = React.useState<{ text: string; bad?: boolean } | null>(null);
  const [replay, setReplay] = React.useState<{ i: number; list: number[]; home: View; paused: boolean } | null>(null);
  // The wire.
  const [fetches, setFetches] = React.useState<Fetch[]>([]);
  const [data, setData] = React.useState<Data>(EMPTY);
  const [src, setSrc] = React.useState<Record<string, Src>>({});
  const [nextAt, setNextAt] = React.useState<number | null>(null);
  const [fresh, setFresh] = React.useState<Set<string>>(() => new Set());
  const [, bump] = React.useReducer((x: number) => x + 1, 0);

  const seq = React.useRef(0);
  const fseq = React.useRef(0);
  const vRef = React.useRef(v);
  vRef.current = v;
  const bridgeRef = React.useRef(bridge);
  bridgeRef.current = bridge;
  const srcRef = React.useRef(src);
  srcRef.current = src;
  const fetchesRef = React.useRef(fetches);
  fetchesRef.current = fetches;
  const dataRef = React.useRef(data);
  dataRef.current = data;
  const inflight = React.useRef(new Set<string>());
  const known = React.useRef<Set<string> | null>(null);
  const mirrored = React.useRef(0);
  const asked = React.useRef(false);
  const undoS = React.useRef<{ v: View; label: string }[]>([]);
  const redoS = React.useRef<{ v: View; label: string }[]>([]);
  const lastMerge = React.useRef<{ key: string; at: number } | null>(null);
  const hist = React.useRef<string[]>([]);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const navRef = React.useRef<HTMLDivElement>(null);
  const homeRef = React.useRef<HTMLDivElement>(null);
  const mainRef = React.useRef<HTMLElement>(null);
  const logRef = React.useRef<HTMLDivElement>(null);
  const filterRef = React.useRef<HTMLInputElement>(null);
  const cmdRef = React.useRef<HTMLInputElement>(null);
  const helpRef = React.useRef<HTMLDialogElement>(null);
  const runInput = React.useRef<HTMLInputElement>(null);
  const subjectRef = React.useRef<HTMLInputElement>(null);
  const probe = React.useRef<HTMLSpanElement>(null);
  const msgTimer = React.useRef(0);
  /** The last record that was open: where closing the sources or a request goes back to. */
  const lastOpen = React.useRef(v.open === "sources" || v.open.startsWith("req:") ? "now" : v.open);
  if (v.open !== "sources" && !v.open.startsWith("req:")) lastOpen.current = v.open;

  const running = bridge.phase === "running";
  const hidden = (name: string) => pub.hide.includes(name.toLowerCase());
  /** Whether a source may be asked for and drawn, by the PUBLIC settings. */
  const enabled = (key: string) =>
    key === "repos" ? pub.show.repos : key === "feed" ? pub.show.posts
      : key.startsWith("commits:") ? pub.show.repos && !hidden(key.slice(8)) : key.startsWith("langs:") ? pub.show.repos && !hidden(key.slice(6))
        : key === "events" || key === "weather";
  const defs = React.useMemo(() => BASE.filter((d) => (d.key === "repos" ? pub.show.repos : d.key === "feed" ? pub.show.posts : true)), [pub]);

  // Everything the list can hold: what is written, then what GitHub returned.
  const repos = pub.show.repos ? data.repos : null;
  const posts = pub.show.posts ? data.posts : null;
  const all: Item[] = React.useMemo(() => (repos ? [...ITEMS, ...repos.map((r) => repoItem(r, now))] : ITEMS), [repos, Math.floor(now / 3600000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const fetchOf = (n: number) => fetchesRef.current.find((f) => f.n === n);
  const special = (id: string) => id === "sources" || id.startsWith("req:");
  /** What an id is: something written, a repository, or (for the sources and a request) a stand-in that carries its name. */
  const by = (id: string): Item => {
    const hit = all.find((i) => i.id === id);
    if (hit) return hit;
    if (id === "sources") return { id, group: "wire", name: "the sources", part: "", state: "", line: "", fields: [] };
    if (id === "activity") return { id, group: "wire", name: "the activity", part: "", state: "", line: "", fields: [] };
    if (id.startsWith("req:")) return { id, group: "wire", name: `the request for ${fetchOf(Number(id.slice(4)))?.label ?? "that"}`, part: "", state: "", line: "", fields: [] };
    if (id.startsWith("repo:")) return { id, group: "code", name: id.slice(5), part: "", state: "", line: "", fields: [] };
    return byId("now");
  };
  const nameOf = (id: string) => by(id).name;
  const repoOf = (id: string) => (id.startsWith("repo:") ? repos?.find((r) => r.name === id.slice(5)) ?? null : null);

  // ── The log ──
  const push = React.useCallback((text: string, extra: Partial<Entry> = {}, replaceLast = false) => {
    setLog((l) => {
      const e: Entry = { n: ++seq.current, at: Date.now(), text, kind: "act", ...extra };
      if (replaceLast && l.length && l[l.length - 1].kind === e.kind) return [...l.slice(0, -1), e];
      return [...l, e].slice(-500);
    });
  }, []);
  const say = (text: string, bad = false) => {
    setMsg({ text, bad });
    window.clearTimeout(msgTimer.current);
    msgTimer.current = window.setTimeout(() => setMsg(null), 4200);
  };
  /** What was written down in the run since this was last called goes into the session log, at the time it happened. */
  const mirror = React.useCallback(() => {
    const entries = bridgeRef.current.entries;
    for (let i = mirrored.current; i < entries.length; i++) {
      const e = entries[i];
      if (e.t === "step" && BOOT.some((x) => x.t === "step" && x.text === e.text)) continue; // the run's start-up is drawn on the sandbox's wall
      if (e.t === "net" && e.kind === "relay") continue; // the wire writes its own, fuller line
      push(runWords(e).filter(Boolean).join(" "), { kind: "run", run: e, at: e.at ?? Date.now() });
    }
    mirrored.current = entries.length;
  }, [push]);
  /** A link was followed. If it leaves by a host on the run's list, the proxy writes it down, as it does in the sandbox. */
  const leave = React.useCallback((to: string, href?: string) => {
    let authority = "";
    try { if (href) { const u = new URL(href); if (u.protocol === "https:") authority = `${u.hostname}:443`; } } catch { /* not an address */ }
    if (authority && judge(authority).host && bridgeRef.current.phase === "running") bridgeRef.current.net({ kind: "connect", authority, event: "accept" });
    else push(`Left for ${to}.`, { kind: "egress" });
  }, [push]);

  // ── Changing the view: one way in, so undo, the log and the address always agree ──
  const apply = (next: View, animate: boolean) => { vRef.current = next; if (animate) morph(() => setV(next)); else setV(next); };
  const commit = (fn: (v: View) => View, o: { merge?: string; label?: string } = {}) => {
    const prev = vRef.current;
    const next = fn(prev);
    if (same(prev, next)) return;
    const label = o.label ?? describe(prev, next, nameOf);
    const t = Date.now();
    const merging = !!o.merge && lastMerge.current?.key === o.merge && t - lastMerge.current.at < 1600 && undoS.current.length > 0;
    if (merging) undoS.current[undoS.current.length - 1].label = label;
    else { undoS.current.push({ v: prev, label }); if (undoS.current.length > 200) undoS.current.shift(); }
    redoS.current = [];
    lastMerge.current = o.merge ? { key: o.merge, at: t } : null;
    const animate = prev.layout !== next.layout || prev.zoom !== next.zoom || prev.insp !== next.insp || JSON.stringify(prev.cmp) !== JSON.stringify(next.cmp);
    apply(next, animate);
    if (JSON.stringify(prev.cmp) !== JSON.stringify(next.cmp)) setMarked(next.cmp ? [...next.cmp] : []);
    push(label, { kind: "view", to: next }, merging);
    bump();
  };
  const step = (from: typeof undoS, to: typeof undoS, verb: string, none: string) => {
    const s = from.current.pop();
    if (!s) { say(none); return; }
    to.current.push({ v: vRef.current, label: s.label });
    lastMerge.current = null;
    apply(s.v, true);
    setMarked(s.v.cmp ? [...s.v.cmp] : []);
    push(`${verb}: ${s.label.replace(/\.$/, "")}.`, { kind: "view", to: s.v });
    bump();
  };
  const undo = () => step(undoS, redoS, "Undid", "Nothing to undo.");
  const redo = () => step(redoS, undoS, "Redid", "Nothing to redo.");

  // ── The wire: one request, kept as a record and written into the session as a line that fills in when the answer lands ──
  const start = React.useCallback((def: SourceDef, by_: "page" | "visitor" = "page") => {
    if (bridgeRef.current.phase !== "running" || inflight.current.has(def.key)) return null;
    inflight.current.add(def.key);
    const n = ++fseq.current;
    const f0: Fetch = { n, key: def.key, label: def.label, path: def.path, host: def.host, by: by_, at: Date.now(), ms: null, status: null, bytes: null, outcome: "asking" };
    setFetches((l) => [...l, f0]);
    setSrc((s) => ({ ...s, [def.key]: { ...(s[def.key] ?? { state: "idle" }), asking: true, n } }));
    push("", { kind: "wire", fetch: n, to: { ...vRef.current, open: `req:${n}`, cmp: null, zoom: vRef.current.zoom === "main" ? "main" : null } });
    const done = askRelay(def.path).then((a) => {
      const k = def.key;
      const use = enabled(k);
      let outcome = a.outcome, why = a.why, note: string | undefined, body: string | undefined;
      let got: unknown = null;
      if (a.outcome === "accept") {
        try {
          // A source the PUBLIC settings switch off is never read, even when a visitor asks for it by hand: only its size is said.
          got = !use ? null : k === "repos" ? readRepos(a.text).filter((r) => !hidden(r.name))
            : k === "events" ? readEvents(a.text).filter((e) => (e.own ? pub.show.repos && !hidden(e.repo) : pub.show.othersRepos))
              : k === "feed" ? readFeed(a.text) : k === "weather" ? readWeather(a.text)
                : k.startsWith("commits:") ? readCommits(a.text) : k.startsWith("langs:") ? readLangs(a.text) : null;
          note = digest(got === null ? "" : k, got, a.type, a.bytes);
        } catch { outcome = "error"; why = "the answer could not be read"; }
      } else if (a.text) body = a.text.slice(0, 480);
      if (outcome === "accept" && got !== null) {
        setData((d) => (k === "repos" ? { ...d, repos: got as Data["repos"] } : k === "events" ? { ...d, events: got as Data["events"] } : k === "feed" ? { ...d, posts: got as Data["posts"] }
          : k === "weather" ? { ...d, weather: got as Data["weather"] } : k.startsWith("commits:") ? { ...d, commits: { ...d.commits, [k.slice(8)]: got as Data["commits"][string] } }
            : { ...d, langs: { ...d.langs, [k.slice(6)]: got as Data["langs"][string] } }));
      }
      setSrc((s) => {
        const prev = s[k] ?? { state: "idle" as const };
        return { ...s, [k]: outcome === "accept" ? { state: "ok", at: Date.now(), ms: a.ms, n, asking: false } : { ...prev, state: prev.at ? "stale" : "down", tried: Date.now(), why, n, asking: false } };
      });
      const f: Fetch = { ...f0, ms: a.ms, status: a.status, bytes: a.bytes, outcome, why, note, body };
      setFetches((l) => l.map((x) => (x.n === n ? f : x)));
      inflight.current.delete(k);
      // The relay's answer is an egress of this run. What it allowed and what it refused are written into the run's record, in
      // its own words; a request that got no answer was neither, and is counted only here.
      const b = bridgeRef.current;
      if (b.phase === "running") {
        if (a.outcome === "accept") b.net({ kind: "relay", authority: def.label, path: def.path, event: "accept" });
        else if (a.outcome === "deny") b.net({ kind: "relay", authority: def.label, path: def.path, event: "deny", reason: a.why, status: a.status ?? 403 });
      }
      return f;
    });
    return { n, done };
  }, [push, pub]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Asks every source again, and the open repository's own two if they failed. */
  const refresh = React.useCallback(() => {
    for (const d of defs) start(d);
    setNextAt(Date.now() + EVERY);
    const c = vRef.current.open;
    if (c.startsWith("repo:") && enabled(`commits:${c.slice(5)}`)) for (const d of [commitsOf(c.slice(5)), langsOf(c.slice(5))]) { const s = srcRef.current[d.key]; if (s && s.state !== "ok") start(d); }
  }, [start, defs]); // eslint-disable-line react-hooks/exhaustive-deps

  // The session's first lines: when the run began, how the page arrived, what was written down in the sandbox, and the door.
  React.useEffect(() => {
    const b = bridgeRef.current;
    push("Session started.", { kind: "sys", at: b.startedAt });
    if (b.ready) push(`Page ready in ${b.ready.ms} ms: ${b.ready.files} ${b.ready.files === 1 ? "file" : "files"}, ${b.ready.away ? `${b.ready.away} from elsewhere` : b.ready.files === 1 ? "from this site" : "all from this site"}.`, { kind: "sys", at: b.ready.at });
    mirror();
    push(`${short(new Date())} in Dallas–Fort Worth.`, { kind: "tick" });
    if (location.hash.startsWith("#/") && location.hash.length > 2) push(`Opened a shared view: ${describeArrival(vRef.current, nameOf)}`, { kind: "view", to: vRef.current });
    else push(`Opened ${nameOf(vRef.current.open)}.`, { kind: "view", to: vRef.current });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { mirror(); }, [bridge.entries.length, mirror]);

  // The wire is asked only once the cockpit is open and has been painted, and again every ten minutes while it is on show.
  React.useEffect(() => {
    if (!bridge.active || !running) return;
    let gone = false;
    const first = () => { if (gone) return; if (!asked.current) { asked.current = true; refresh(); } else if (nextAt !== null && Date.now() > nextAt) refresh(); };
    requestAnimationFrame(() => requestAnimationFrame(first));
    const t = window.setTimeout(first, 500);
    const again = window.setInterval(() => { if (document.visibilityState === "visible") refresh(); else setNextAt(Date.now() + EVERY); }, EVERY);
    return () => { gone = true; window.clearTimeout(t); window.clearInterval(again); };
  }, [bridge.active, running, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  // The newest repository of his own gets its commits fetched, so the last push can be named by what it said.
  const newest = repos?.find((r) => !r.fork && !r.archived) ?? repos?.[0] ?? null;
  const newestKey = newest ? `${newest.name}:${newest.pushed}` : "";
  React.useEffect(() => { if (newest && pub.show.commitMessages) start(commitsOf(newest.name)); }, [newestKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // A repository's own two sources are asked for once its record has been open for a moment, not for every row passed.
  const openRepo = !v.cmp && v.open.startsWith("repo:") ? v.open.slice(5) : "";
  React.useEffect(() => {
    if (!openRepo || !enabled(`commits:${openRepo}`) || !repos?.some((r) => r.name === openRepo)) return;
    const t = window.setTimeout(() => { for (const d of [commitsOf(openRepo), langsOf(openRepo)]) if (!srcRef.current[d.key]) start(d); }, 450);
    return () => window.clearTimeout(t);
  }, [openRepo, !!repos, start]); // eslint-disable-line react-hooks/exhaustive-deps

  // What changed since the visitor arrived.
  React.useEffect(() => {
    const ev = data.events;
    if (!ev) return;
    if (!known.current) { known.current = new Set(ev.map((e) => e.id)); return; }
    const add = ev.filter((e) => !known.current!.has(e.id));
    for (const e of add) known.current.add(e.id);
    if (add.length) { setFresh((s) => new Set([...s, ...add.map((e) => e.id)])); push(`${plural(add.length, "new public event")} since you arrived.`, { kind: "sys" }); }
    else push("Asked again: nothing new.", { kind: "sys" });
  }, [data.events]); // eslint-disable-line react-hooks/exhaustive-deps

  // The clock: one tick a second; a log line each new minute in Dallas–Fort Worth.
  React.useEffect(() => {
    let last = short(new Date());
    const id = window.setInterval(() => {
      const d = new Date();
      setNow(d.getTime());
      const m = short(d);
      if (m !== last) { last = m; if (bridgeRef.current.active) push(`${m} in Dallas–Fort Worth.`, { kind: "tick" }); }
    }, 1000);
    return () => window.clearInterval(id);
  }, [push]);

  // The theme belongs to the run: the sandbox and the cockpit show the same one, and nothing is stored.
  React.useEffect(() => { if (bridge.theme !== v.theme) bridge.setTheme(v.theme); }, [v.theme]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (bridge.theme !== vRef.current.theme) apply({ ...vRef.current, theme: bridge.theme }, false); }, [bridge.theme]); // eslint-disable-line react-hooks/exhaustive-deps
  // The view writes itself into the address while the cockpit is on show.
  React.useEffect(() => {
    if (plain || !bridge.active || !running) return;
    const h = toHash(v);
    if (location.hash !== h) history.replaceState(null, "", h);
  }, [v, plain, bridge.active, running]);

  // The log follows its tail unless the reader has moved up it.
  React.useEffect(() => {
    const el = logRef.current;
    if (el && (logAt === -1 || logAt >= log.length - 2) && !replay) el.scrollTop = el.scrollHeight;
  }, [log.length, fetches, bridge.active]); // eslint-disable-line react-hooks/exhaustive-deps

  // On arrival, and each time the visitor comes back in, the contents take focus so the keys work at once. Not on a phone.
  React.useEffect(() => { if (bridge.active && !phone() && !plain) rest(); }, [bridge.active]); // eslint-disable-line react-hooks/exhaustive-deps
  // The specimen board's code and Basalt's stylesheet come in the first time the visitor enters the cockpit, so the board is ready when it is opened.
  React.useEffect(() => { if (bridge.active) void loadSpecimen(); }, [bridge.active]);
  // When what is on show changes and focus was on something that is gone, it comes to rest where the keys work.
  React.useEffect(() => {
    if (!bridge.active || plain || phone()) return;
    const a = document.activeElement;
    if (!a || a === document.body) rest();
  }, [v.open, v.cmp, v.layout, v.zoom, v.insp]); // eslint-disable-line react-hooks/exhaustive-deps
  // Coming back to the first screen, the cursor is on what was just open.
  React.useEffect(() => { if (homeIds.includes(v.open)) setCur(v.open); }, [v.open]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const onHash = () => {
      setPlain(location.hash === "#plain");
      if (!bridgeRef.current.active || !location.hash.startsWith("#/") || location.hash.length <= 2) return;
      const to = fromHash(location.hash, vRef.current.theme);
      if (to && !same(to, vRef.current)) commit(() => to, { label: `Followed a link to ${describeArrival(to, nameOf)}` });
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }); // re-bound each render, so it always commits against the current view
  // Frozen with the run: once it is ending, nothing in here can be operated (it can still be read, for the moment it is there).
  React.useEffect(() => { if (!running) { helpRef.current?.close(); setCmd(null); } }, [running]);
  const frozen = (e: React.SyntheticEvent) => { if (bridgeRef.current.phase !== "running") { e.preventDefault(); e.stopPropagation(); } };

  // Every record opened in the cockpit is a file the visitor read: the run's "read: N files" counts them.
  // (On a shared link the cockpit is up before the run has finished starting; reading waits for the agent to have started.)
  const booted = bridge.entries.length >= BOOT.length;
  React.useEffect(() => {
    if (!bridge.active || !running || !booted) return;
    for (const id of v.cmp ?? [v.open]) { const f = FILE_OF(by(id)); if (f) bridge.read(f); }
  }, [v.open, v.cmp, bridge.active, booted]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── The run: Blacksand's instrument is the sandbox the visitor is already in ──
  const ask = (c: string) => {
    const b = bridgeRef.current;
    if (b.phase !== "running") return;
    const a = interpret(c, { entries: b.entries, net: b.net, deleted: b.deleted });
    if (a.end) { b.end(); return; }
    if (a.remove?.length) b.remove(a.remove);
    setRhist((h) => [...h, c].slice(-50));
    if (a.out !== null || !a.open) setTurns((t) => [...t, { n: t.length + 1, cmd: c, out: a.out, status: a.status, exit: a.exit, at: Date.now() }]);
    if (a.say) push(a.say, { kind: "run" });
    if (a.open) open(a.open);
  };
  const n = tally(bridge.entries);

  // ── Derived ──
  const q = v.q.trim().toLowerCase();
  const rows = q ? all.filter((i) => hay(i).includes(q)) : all;
  const at = Math.max(0, rows.findIndex((r) => r.id === v.open));
  const cd = countdown(now);
  const item = by(v.open);
  const repo = repoOf(v.open);
  const theFetch = v.open.startsWith("req:") ? fetches.find((f) => f.n === Number(v.open.slice(4))) : undefined;
  const shown = log.filter((e) => v.log === "all" || (v.log === "views" && e.kind === "view") || (v.log === "run" && (e.kind === "run" || e.kind === "wire")) || (v.log === "typed" && e.kind === "cmd"));
  const touched = React.useMemo(() => new Set(log.filter((e) => e.kind === "view" && e.to).flatMap((e) => [e.to!.open, ...(e.to!.cmp ?? [])])), [log]);

  // ── Actions ──
  const open = (id: string, merge?: string, label?: string) => commit((x) => ({ ...x, open: id, cmp: null, insp: phone() ? false : x.insp, zoom: x.zoom && x.zoom !== "main" && (id === "sources" || id.startsWith("req:")) ? null : x.zoom }), { ...(merge ? { merge } : {}), ...(label ? { label } : {}) });
  const goHome = () => { open("now"); restSoon(); };
  /** The first screen's rows, in the order the cursor walks them: the work, the writing, the way to reach him, then the code. */
  const homeIds = [...WORK.map((w) => w.id), "writing", "contact", ...(repos ?? []).map((r) => `repo:${r.name}`)];
  const match = new Set(q ? all.filter((i) => hay(i).includes(q)).map((i) => i.id) : []);
  const moveCur = (d: number | "top" | "end") => {
    const ids = q ? homeIds.filter((id) => match.has(id)) : homeIds;
    if (!ids.length) return;
    const i0 = ids.indexOf(cur);
    const i = d === "top" ? 0 : d === "end" ? ids.length - 1 : i0 < 0 ? 0 : Math.min(ids.length - 1, Math.max(0, i0 + d));
    setCur(ids[i]);
    requestAnimationFrame(() => document.getElementById(`h-${ids[i]}`)?.focus());
  };
  /** Where focus rests, so the keys work: the contents when there are panes; on the column, the cursor's row or the record. */
  function rest() {
    if (navRef.current) { navRef.current.focus({ preventScroll: true }); return; }
    const x = vRef.current;
    const row = x.open === "now" && !x.cmp ? homeRef.current?.querySelector<HTMLElement>('.hopen[tabindex="0"]') : null;
    (row ?? mainRef.current?.querySelector<HTMLElement>(".scroll"))?.focus({ preventScroll: true });
  }
  const restSoon = () => requestAnimationFrame(() => requestAnimationFrame(rest));
  const toggleInsp = () => {
    const to = !vRef.current.insp;
    commit((x) => ({ ...x, insp: to, zoom: null }));
    requestAnimationFrame(() => requestAnimationFrame(() => { if (to) logRef.current?.focus({ preventScroll: true }); else rest(); }));
  };
  const move = (d: number | "top" | "end") => {
    if (!rows.length) return;
    const i = d === "top" ? 0 : d === "end" ? rows.length - 1 : Math.min(rows.length - 1, Math.max(0, at + d));
    open(rows[i].id, "move");
    document.getElementById(`row-${rows[i].id}`)?.scrollIntoView({ block: "nearest" });
  };
  const columnNow = () => phone() || (vRef.current.layout === "column" && !vRef.current.zoom);
  const toggleMark = (id: string) => {
    if (by(id).group !== "work") return;
    const has = marked.includes(id);
    const next = has ? marked.filter((m) => m !== id) : [...marked, id].slice(-2);
    setMarked(next);
    push(`${has ? "Unmarked" : "Marked"} ${by(id).name}.`);
    if (!has && next.length === 2) commit((x) => ({ ...x, cmp: [next[0], next[1]] }));
    if (has && vRef.current.cmp) commit((x) => ({ ...x, cmp: null }));
  };
  const compareWith = (other: string, id: string) => { setMarked([other, id]); commit((x) => ({ ...x, cmp: [other, id], open: id })); };
  const closeCompare = () => { const c = vRef.current.cmp; if (c) commit((x) => ({ ...x, cmp: null, open: c[1] })); };
  const swap = () => commit((x) => (x.cmp ? { ...x, cmp: [x.cmp[1], x.cmp[0]] } : x), { label: "Swapped the two sides." });
  const setLayout = (l: Layout) => commit((x) => ({ ...x, layout: l, zoom: null }));
  const cycleLayout = () => setLayout(LAYOUTS[(LAYOUTS.indexOf(vRef.current.layout) + 1) % LAYOUTS.length]);
  const toggleZoom = (p: Pane) => commit((x) => ({ ...x, zoom: x.zoom === p ? null : p }));
  const toggleTheme = () => commit((x) => ({ ...x, theme: x.theme === "dark" ? "light" : "dark" }));
  const setFilter = (text: string) => {
    const qq = text.trim().toLowerCase();
    const rs = qq ? all.filter((i) => hay(i).includes(qq)) : all;
    // With panes, the contents follow the filter to its first match. On the column nothing opens: the cursor goes there instead.
    const col = columnNow();
    commit((x) => {
      const o = !col && rs.length && !special(x.open) && x.open !== "activity" && !rs.some((r) => r.id === x.open) ? rs[0].id : x.open;
      return { ...x, q: text, open: o, cmp: o !== x.open ? null : x.cmp };
    }, { merge: "q", label: qq ? `Filtered for “${text.trim()}”: ${rs.length} of ${all.length}.` : "Cleared the filter." });
    if (col && qq) { const first = homeIds.find((id) => rs.some((r) => r.id === id)); if (first && !rs.some((r) => r.id === cur)) setCur(first); }
  };
  const setLogFilter = (f: LogFilter) => commit((x) => ({ ...x, log: f }));
  const openPlain = () => { history.pushState(null, "", "#plain"); setPlain(true); scrollTo(0, 0); };
  const closePlain = () => { history.pushState(null, "", toHash(vRef.current)); setPlain(false); restSoon(); };
  const openHelp = () => { const d = helpRef.current; if (d && !d.open) { d.showModal(); push("Opened the help."); } };
  const openSources = () => open("sources");
  const closeSpecial = () => open(lastOpen.current);
  const openFetch = (num: number, label = fetchOf(num)?.label) => open(`req:${num}`, undefined, label ? `Opened the request for ${label}.` : undefined);
  const openSource = (key: string) => { const num = srcRef.current[key]?.n; if (num) openFetch(num); else openSources(); };
  const share = () => {
    const url = location.href.split("#")[0] + toHash(vRef.current);
    // Said once the clipboard has answered: when the browser refuses, the line says so and writes the link out to select.
    const hash = toHash(vRef.current);
    const wrote = navigator.clipboard ? navigator.clipboard.writeText(url).then(() => true, () => false) : Promise.resolve(false);
    void wrote.then((ok) => {
      if (ok) { say(`Copied a link to this view: ${hash}`); push("Copied a link to this view."); }
      else { say(`Not copied: this browser didn't allow it. The link is ${url}`); push("Tried to copy a link to this view. The browser didn't allow it."); }
    });
  };
  const focusFilter = () => {
    if (vRef.current.zoom && vRef.current.zoom !== "nav") commit((x) => ({ ...x, zoom: null }));
    // On the column the filter is on the first screen, so that is where it goes.
    if (columnNow() && (vRef.current.open !== "now" || vRef.current.cmp)) goHome();
    requestAnimationFrame(() => requestAnimationFrame(() => filterRef.current?.focus()));
  };
  const rewind = (e: Entry) => {
    if (!e.to || same(e.to, vRef.current)) return;
    const to = e.to;
    if (e.kind === "wire") { open(to.open); return; }
    commit(() => to, { label: `Back to the view at ${stamp(new Date(e.at))}.` });
  };
  /** Into the open thing: its first control, so the keyboard lands where the work is. */
  const enter = () => {
    const id = vRef.current.cmp ? null : vRef.current.open;
    requestAnimationFrame(() => {
      if (id === "blacksand" && runInput.current) { runInput.current.focus(); return; }
      if (id === "contact" && subjectRef.current) { subjectRef.current.focus(); return; }
      const target = mainRef.current?.querySelector<HTMLElement>(".wk-col.on, .cv-plot, .spec-bar .seg, .rd-bar .seg, .open, .commit, .lk");
      (target ?? mainRef.current?.querySelector<HTMLElement>(".scroll"))?.focus();
    });
  };
  /** Asks the relay for whatever was typed. On the list, it answers; off it, the refusal is the relay's own. */
  const get = (typed: string) => {
    const path = relayPath(typed);
    if (!path) { say("get needs something to ask for, such as: get example.com", true); return; }
    const knownDef = BASE.find((d) => d.path === path || d.path.split("?")[0] === path);
    const def: SourceDef = knownDef ?? { key: `get:${fseq.current + 1}`, path, host: guessHost(path), label: path.length > 30 ? `${path.slice(0, 29)}…` : path, feeds: "" };
    const r = start(def, "visitor");
    if (r) openFetch(r.n, def.label);
  };
  const mailSent = (subject: string) => { if (bridgeRef.current.phase === "running") bridgeRef.current.net({ kind: "mail", authority: "mail", event: "accept" }); push(subject ? `Handed a message to the mail app: “${subject.slice(0, 40)}”.` : "Handed a message to the mail app.", { kind: "egress" }); };

  // ── Replay: every line that changed the view, again, in order; then back to where you were ──
  const startReplay = () => {
    const list = log.map((e, i) => (e.to && e.kind !== "wire" ? i : -1)).filter((i) => i >= 0);
    if (list.length < 2) { say("Nothing to replay yet: change the view a few times first."); return; }
    setReplay({ i: 0, list, home: vRef.current, paused: false });
  };
  const stopReplay = (done = false) => {
    const r = replay;
    if (!r) return;
    setReplay(null);
    apply(r.home, true);
    setMarked(r.home.cmp ? [...r.home.cmp] : []);
    setLogAt(-1);
    push(done ? `Replayed ${r.list.length} views.` : `Stopped the replay at ${r.i} of ${r.list.length}.`);
  };
  React.useEffect(() => {
    if (!replay || replay.paused) return;
    const id = window.setTimeout(() => {
      if (replay.i >= replay.list.length) { stopReplay(true); return; }
      const e = log[replay.list[replay.i]];
      if (e?.to) { apply(e.to, false); setMarked(e.to.cmp ? [...e.to.cmp] : []); }
      setLogAt(replay.list[replay.i]);
      document.getElementById(`log-${e?.n}`)?.scrollIntoView({ block: "nearest" });
      setReplay({ ...replay, i: replay.i + 1 });
    }, replay.i === 0 ? 150 : 900);
    return () => window.clearTimeout(id);
  }, [replay]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── The command line ──
  interface Command { name: string; args?: string; opts?: () => string[]; hint: string; go: (a: string[]) => void }
  const workIds = WORK.map((w) => w.id);
  const findItem = (s: string): Item | undefined => {
    const raw = s.trim().toLowerCase();
    const t = raw.replace(/\s+/g, "-");
    if (!t) return undefined;
    return all.find((i) => i.id === t) ?? all.find((i) => i.name.toLowerCase().replace(/\s+/g, "-") === t)
      ?? all.find((i) => i.id.startsWith(t) || i.name.toLowerCase().startsWith(raw))
      ?? (t === "stoic" || t === "substack" ? byId("writing") : t === "sra" ? byId("sra-syndicate") : t === "castle" ? byId("castle-nutrition") : t === "home" ? byId("now") : t === "activity" ? by("activity") : undefined);
  };
  const COMMANDS: Command[] = [
    { name: "open", args: "<anything>", opts: () => all.map((i) => (i.group === "code" ? i.name.toLowerCase() : i.id)), hint: "Open something by name.", go: (a) => { const it = findItem(a.join(" ")); if (it) open(it.id); else say(`Nothing called “${a.join(" ")}”.`, true); } },
    { name: "compare", args: "<work> <work>", opts: () => workIds, hint: "Set two pieces of work side by side.", go: (a) => { const [x, y] = a.map((s) => findItem(s)); if (x && y && x.group === "work" && y.group === "work" && x !== y) compareWith(x.id, y.id); else say("compare: name two pieces of work.", true); } },
    { name: "layout", args: "<column|deck|split>", opts: () => LAYOUTS, hint: "One column, or the panes.", go: (a) => { const l = layoutOf(a[0]); if (l) setLayout(l); else cycleLayout(); } },
    { name: "inspect", hint: "Show the session and the sources. Again to put them away.", go: () => { if (columnNow()) toggleInsp(); else requestAnimationFrame(() => logRef.current?.focus()); } },
    { name: "activity", hint: "His public activity on GitHub.", go: () => open("activity") },
    { name: "home", hint: "Back to the first screen.", go: () => goHome() },
    { name: "zoom", args: "[contents|record|activity|session]", opts: () => ["contents", "record", "activity", "session"], hint: "Give one pane the window. Again to restore.", go: (a) => toggleZoom(({ contents: "nav", record: "main", session: "log", activity: "act" } as Record<string, Pane>)[a[0]] ?? "main") },
    { name: "filter", args: "[text]", hint: "Filter the contents by what they say.", go: (a) => setFilter(a.join(" ")) },
    { name: "log", args: "<all|views|run|typed>", opts: () => LOGS, hint: "Show only some of the session.", go: (a) => { const f = a[0] as LogFilter; if ((LOGS as string[]).includes(f)) setLogFilter(f); else say("log: all, views, run or typed.", true); } },
    { name: "run", args: "[request]", hint: "Open Blacksand’s run, or send it a request.", go: (a) => { open("blacksand"); if (a.length) ask(a.join(" ")); else requestAnimationFrame(() => runInput.current?.focus()); } },
    { name: "curl", args: "<host>", opts: () => ["pastebin.com", "github.com", "x.com"], hint: "Ask the sandbox’s proxy for a host.", go: (a) => { open("blacksand"); ask(`curl ${a.join(" ")}`); } },
    { name: "get", args: "<anything>", opts: () => ["example.com", ...defs.map((d) => d.path.split("?")[0])], hint: "Ask the relay for anything.", go: (a) => get(a.join(" ")) },
    { name: "sources", hint: "Show every source and the state it is in.", go: () => openSources() },
    { name: "refresh", hint: "Ask every source again.", go: () => refresh() },
    { name: "mail", hint: "Write to him.", go: () => { open("contact"); requestAnimationFrame(() => subjectRef.current?.focus()); } },
    { name: "week", args: "<1|2>", opts: () => ["1", "2"], hint: "Turn N1 to its first or second week.", go: (a) => commit((x) => ({ ...x, open: "n1", cmp: null, week: a[0] === "2" ? 1 : 0 })) },
    { name: "day", args: "<mon…sun>", opts: () => ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], hint: "Read one day of N1’s week.", go: (a) => { const w = (a[0] ?? "").toLowerCase().slice(0, 3); const d = w ? DAYS.findIndex((x) => x.toLowerCase().startsWith(w)) : -1; if (d >= 0) commit((x) => ({ ...x, open: "n1", cmp: null, day: d })); else say("day: mon to sun.", true); } },
    { name: "load", hint: "Load SRA’s curve for another cycle.", go: () => commit((x) => ({ ...x, open: "sra-syndicate", cmp: null, load: Math.min(4, x.load + 1), t: Math.min(100, Math.round((x.load / Math.min(4, x.load + 1)) * 100) + 4) })) },
    { name: "theme", args: "[dark|light]", opts: () => ["dark", "light"], hint: "Dark or light.", go: (a) => { if (a[0] === "dark" || a[0] === "light") commit((x) => ({ ...x, theme: a[0] as Theme })); else toggleTheme(); } },
    { name: "undo", hint: "Take back the last change to the view.", go: () => undo() },
    { name: "redo", hint: "Put it back.", go: () => redo() },
    { name: "share", hint: "Copy a link that opens exactly this view.", go: () => share() },
    { name: "replay", hint: "Play every view of this visit again, in order.", go: () => startReplay() },
    { name: "time", hint: "The time where he is.", go: () => say(`${clock(new Date())} in Dallas–Fort Worth.`) },
    { name: "plain", hint: "Read everything as an ordinary page.", go: () => openPlain() },
    { name: "help", hint: "Every key and command.", go: () => openHelp() },
    { name: "exit", hint: "Back to the sandbox. The run goes on.", go: () => bridge.leave() },
    { name: "end", hint: "End the run and delete the sandbox.", go: () => bridge.end() },
  ];
  const findCommand = (name: string) => COMMANDS.find((c) => c.name === name);
  const complete = (text: string): string[] => {
    const t = text.replace(/^\s+/, "").toLowerCase();
    const sp = t.indexOf(" ");
    if (sp < 0) return [...new Set([...COMMANDS.map((c) => c.name), ...ITEMS.map((i) => i.id)])].filter((x) => x.startsWith(t) && x !== t);
    const c = findCommand(t.slice(0, sp));
    if (!c?.opts) return [];
    const parts = t.slice(sp + 1).split(/\s+/);
    if (parts.length > (c.name === "compare" ? 2 : 1)) return [];
    const cur = parts[parts.length - 1];
    const before = parts.slice(0, -1);
    return c.opts().filter((o) => o.startsWith(cur) && o !== cur && !before.includes(o)).map((o) => [c.name, ...before, o].join(" "));
  };
  const openCmd = (text = "") => { setCmd({ text, sel: -1, hAt: -1 }); requestAnimationFrame(() => cmdRef.current?.focus()); };
  const closeCmd = () => { setCmd(null); restSoon(); };
  const runCmd = (raw: string) => {
    const text = raw.trim().replace(/^:/, "");
    setCmd(null);
    if (!text) { restSoon(); return; }
    hist.current = [...hist.current.filter((h) => h !== text), text].slice(-40);
    push(`:${text}`, { kind: "cmd" });
    const [name, ...args] = text.split(/\s+/);
    const c = findCommand(name.toLowerCase());
    const direct = !c && findItem(text);
    if (c) c.go(args);
    else if (direct) open(direct.id);
    else if (/[./]/.test(text) && !/\s/.test(text)) get(text);
    else say(`Not a command: ${name.slice(0, 24)}. :help lists them.`, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { const a = document.activeElement; if (bridgeRef.current.active && (!a || a === document.body || a === cmdRef.current)) rest(); }));
  };
  // While Tab cycles, the list is the one for the text as it was typed (the stem), not for the completion it is showing.
  const listCands = cmd ? complete(cmd.sel >= 0 && cmd.stem != null ? cmd.stem : cmd.text).slice(0, 8) : [];
  const cmdKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!cmd) return;
    e.stopPropagation();
    // A key an input method is composing with (Enter confirming a candidate, for one) is the input method's, not the command line's.
    if (isComposingKey(e.nativeEvent)) return;
    if (e.key === "Escape") { e.preventDefault(); closeCmd(); return; }
    if (e.key === "Enter") { e.preventDefault(); runCmd(cmd.text); return; }
    if (e.key === "Tab") {
      e.preventDefault();
      if (!listCands.length) return;
      const sel = (cmd.sel + (e.shiftKey ? -1 : 1) + listCands.length) % listCands.length;
      setCmd({ ...cmd, sel, text: listCands[sel], stem: cmd.sel >= 0 ? cmd.stem : cmd.text });
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const h = hist.current;
      if (!h.length) return;
      let i = cmd.hAt < 0 ? h.length : cmd.hAt;
      i = e.key === "ArrowUp" ? Math.max(0, i - 1) : i + 1;
      if (i >= h.length) setCmd({ text: "", sel: -1, hAt: -1 });
      else setCmd({ text: h[i], sel: -1, hAt: i });
    }
  };
  const cmdHint = (() => {
    if (!cmd) return "";
    const first = (listCands[Math.max(0, cmd.sel)] ?? cmd.text).trim().split(/\s+/)[0]?.toLowerCase() ?? "";
    const c = findCommand(first);
    if (c) return `${c.name}${c.args ? " " + c.args : ""} · ${c.hint}`;
    const it = first ? ITEMS.find((i) => i.id === first) : undefined;
    return it ? `Open ${it.name}.` : "Tab completes · ↑ ↓ history · ⏎ runs · esc closes";
  })();

  // ── Keys: only while the cockpit has focus, never with a modifier, never while typing ──
  const paneOf = (el: Element | null): Pane | "home" | null => (el?.closest("[data-pane]")?.getAttribute("data-pane") as Pane | "home") ?? null;
  const onKey = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || helpRef.current?.open || !running) return;
    const t = e.target as HTMLElement;
    if (replay) {
      if (e.key === "Escape") { e.preventDefault(); stopReplay(); return; }
      if (e.key === " ") { e.preventDefault(); setReplay({ ...replay, paused: !replay.paused }); return; }
    }
    if (t.closest("[data-own-keys]")) return;
    if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") {
      if (e.key === "Escape") {
        e.preventDefault();
        if (t === filterRef.current && vRef.current.q) setFilter("");
        if (t === filterRef.current) restSoon(); else mainRef.current?.querySelector<HTMLElement>(".scroll")?.focus();
      }
      if (t === filterRef.current && (e.key === "Enter" || e.key === "ArrowDown")) { e.preventDefault(); rest(); }
      return;
    }
    const atHome = columnNow() && vRef.current.open === "now" && !vRef.current.cmp;
    const at0 = paneOf(t);
    const pane = atHome && (at0 === "main" || at0 === null) && t.tagName !== "BUTTON" && t.tagName !== "A" ? "home" : at0;
    const onControl = t.tagName === "A" || t.tagName === "BUTTON" || t.getAttribute("role") === "separator" || t.getAttribute("role") === "slider";
    const k = e.key;
    const done = () => e.preventDefault();
    if (k === ":") { done(); openCmd(); return; }
    if (k === "?") { done(); openHelp(); return; }
    if (k === "/") { done(); focusFilter(); return; }
    if (k === "q") { done(); bridge.leave(); return; }
    if (k === "u") { done(); undo(); return; }
    if (k === "U") { done(); redo(); return; }
    if (k === "p") { done(); openPlain(); return; }
    if (k === "t") { done(); toggleTheme(); return; }
    if (k === "l") { done(); cycleLayout(); return; }
    if (k === "s") { done(); share(); return; }
    if (k === "i") { done(); if (columnNow()) toggleInsp(); else logRef.current?.focus(); return; }
    if (k === "z") {
      done();
      const pz: Pane = !pane || pane === "home" ? "main" : pane;
      // On the column the record already has the window, unless the drawer is open under it.
      if (columnNow() && pz === "main" && !vRef.current.insp) { say("The record already has the window. l brings the panes."); return; }
      toggleZoom(pz);
      return;
    }
    if (k === "x") { if (vRef.current.cmp) { done(); swap(); } return; }
    if (k === "c") {
      done();
      if (vRef.current.cmp) { closeCompare(); return; }
      const other = marked.find((m) => m !== v.open);
      if (other && item.group === "work") compareWith(other, v.open);
      else if (marked.length === 2) commit((x) => ({ ...x, cmp: [marked[0], marked[1]] }));
      return;
    }
    if (k === "Escape") {
      if (vRef.current.cmp) { done(); closeCompare(); return; }
      if (vRef.current.zoom) { done(); toggleZoom(vRef.current.zoom); return; }
      if (pane === "log" && columnNow() && vRef.current.insp) { done(); toggleInsp(); return; }
      if (special(vRef.current.open)) { done(); closeSpecial(); return; }
      if (vRef.current.q) { done(); setFilter(""); return; }
      if (columnNow()) { if (vRef.current.open !== "now") { done(); goHome(); } return; }
      if (pane === "main") { done(); navRef.current?.focus(); }
      return;
    }
    if (/^[1-4]$/.test(k)) { done(); open(["now", "blacksand", "writing", "contact"][Number(k) - 1]); restSoon(); return; }
    if (pane === "home") {
      const rowId = t.closest("[data-row]")?.getAttribute("data-row") ?? null;
      if (k === "ArrowDown" || k === "j") { done(); moveCur(1); return; }
      if (k === "ArrowUp" || k === "k") { done(); moveCur(-1); return; }
      if (k === "Home" || k === "g") { done(); moveCur("top"); return; }
      if (k === "End" || k === "G") { done(); moveCur("end"); return; }
      if ((k === " " || k === "m") && rowId && by(rowId).group === "work") { done(); toggleMark(rowId); return; }
      if ((k === "ArrowRight" && rowId) || ((k === "Enter" || k === "ArrowRight") && !rowId && at0 !== "home")) { done(); open(rowId ?? cur); return; }
      return;
    }
    if (pane === "nav") {
      if (k === "ArrowDown" || k === "j") { done(); move(1); return; }
      if (k === "ArrowUp" || k === "k") { done(); move(-1); return; }
      if (k === "Home" || k === "g") { done(); move("top"); return; }
      if (k === "End" || k === "G") { done(); move("end"); return; }
      if ((k === " " || k === "m") && !onControl) { done(); toggleMark(v.open); return; }
      if ((k === "Enter" || k === "ArrowRight") && !onControl) { done(); enter(); return; }
    }
    if (pane === "main" && !onControl) {
      const el = mainRef.current?.querySelector(".scroll");
      if (k === "ArrowDown" || k === "j") { done(); el?.scrollBy({ top: 22 }); return; }
      if (k === "ArrowUp" || k === "k") { done(); el?.scrollBy({ top: -22 }); return; }
      if (k === "ArrowLeft" || k === "h") { done(); if (columnNow()) { if (vRef.current.open !== "now" || vRef.current.cmp) goHome(); } else navRef.current?.focus(); return; }
      if (k === "Enter") { done(); enter(); return; }
    }
    if (pane === "act" && k === "r") { done(); refresh(); return; }
    if (pane === "log") {
      if (k === "f") { done(); setLogFilter(LOGS[(LOGS.indexOf(vRef.current.log) + 1) % LOGS.length]); return; }
      if (k === "r") { done(); startReplay(); return; }
      if (onControl) return;
      const stops = shown.map((x) => log.indexOf(x)).filter((i) => i >= 0 && !!log[i].to);
      if (!stops.length) return;
      const cur = logAt < 0 || !stops.includes(logAt) ? stops[stops.length - 1] : logAt;
      const go = (i: number) => { setLogAt(i); document.getElementById(`log-${log[i]?.n}`)?.scrollIntoView({ block: "nearest" }); };
      const prev = [...stops].reverse().find((i) => i < cur) ?? stops[0];
      const next = stops.find((i) => i > cur) ?? stops[stops.length - 1];
      if (k === "ArrowDown" || k === "j") { done(); go(next); return; }
      if (k === "ArrowUp" || k === "k") { done(); go(prev); return; }
      if (k === "Home" || k === "g") { done(); go(stops[0]); return; }
      if (k === "End" || k === "G") { done(); go(stops[stops.length - 1]); return; }
      if (k === "Enter") { done(); const en = log[cur]; if (en) rewind(en); }
    }
  };

  // ── Resizing: the edge snaps to whole character cells ──
  const chPx = () => (probe.current ? probe.current.getBoundingClientRect().width / 10 : 8.4);
  const resize = (which: "nav" | "log", cols: number) => {
    const [lo, hi] = LIM[which];
    const w = Math.min(hi, Math.max(lo, Math.round(cols)));
    setWidths((x) => (x[which] === w ? x : { ...x, [which]: w }));
    return w;
  };
  const dragStart = (which: "nav" | "log") => (e: React.PointerEvent) => {
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX, w0 = widths[which], cw = chPx();
    setDrag(which);
    let last = w0;
    const onMove = (ev: PointerEvent) => { last = resize(which, w0 + ((ev.clientX - x0) / cw) * (which === "nav" ? 1 : -1)); };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerup", onUp); el.removeEventListener("pointercancel", onUp);
      setDrag(null);
      if (last !== w0) push(`Resized the ${which === "nav" ? "contents" : "session"} to ${last} columns.`);
    };
    el.addEventListener("pointermove", onMove); el.addEventListener("pointerup", onUp); el.addEventListener("pointercancel", onUp);
  };
  const sepKey = (which: "nav" | "log") => (e: React.KeyboardEvent) => {
    const stepN = e.shiftKey ? 4 : 1;
    const grow = which === "nav" ? 1 : -1;
    let w: number | null = null;
    if (e.key === "ArrowRight") w = resize(which, widths[which] + stepN * grow);
    else if (e.key === "ArrowLeft") w = resize(which, widths[which] - stepN * grow);
    else if (e.key === "Home") w = resize(which, LIM[which][0]);
    else if (e.key === "End") w = resize(which, LIM[which][1]);
    else if (e.key === "Enter") w = resize(which, DEF[which]);
    if (w !== null) { e.preventDefault(); e.stopPropagation(); }
  };

  // ── Rendering ──
  // A phone has one layout, the column, whatever the view says; the panes need a window's width.
  const layout: Layout = isPhone ? "column" : v.layout;
  const zoom = isPhone ? null : v.zoom;
  const column = layout === "column" && !zoom;
  const home = !v.cmp && v.open === "now";
  const lay = zoom ? `zoom-${zoom}` : `lay-${layout}`;
  const cls = ["app", lay, column && v.insp ? "insp" : "", home ? "at-home" : "", drag ? "dragging" : "", replay ? "replaying" : "", running ? "" : "frozen"].join(" ");
  const style = { "--nav": widths.nav, "--log": widths.log } as React.CSSProperties;
  const showNav = zoom ? zoom === "nav" : layout !== "column";
  const showMain = isPhone ? !v.insp : zoom ? zoom === "main" : true;
  const showLog = zoom ? zoom === "log" : layout === "column" ? v.insp : true;
  const showAct = zoom ? zoom === "act" : layout === "deck";
  const crumb: string[] = v.cmp ? ["compare", `${by(v.cmp[0]).name} · ${by(v.cmp[1]).name}`] : v.open === "sources" ? ["sources"] : v.open === "activity" ? ["activity"] : v.open.startsWith("req:") ? ["request", v.open.slice(4)]
    : item.group === "work" ? ["work", item.name] : item.group === "code" ? ["code", item.name] : [item.name];

  /** A row's second line: what its instrument is doing now, once it has been opened; its own line before that. */
  const live = (i: Item): string => {
    if (i.id === "blacksand" && touched.has("blacksand")) return `run ${bridge.id.slice(0, 6)} · ${n.allowed} allowed, ${n.denied} denied`;
    if (i.id === "n1" && touched.has("n1")) return `${WEEKS[v.week].replace("the week of ", "week of ")} · ${DAYS[v.day]}`;
    if (i.id === "sra-syndicate" && touched.has("sra-syndicate")) { const p = phaseAt(v.t, v.load); return `cycle ${p.cycle} of ${v.load} · ${p.phase}`; }
    if (i.id === "basalt" && touched.has("basalt")) return `specimen: ${v.spec}${v.stheme ? `, ${v.stheme}` : ""}${v.dense ? ", compact" : ""}`;
    if (i.id === "now") return "Who he is, and what he is working on.";
    return i.line;
  };
  const stateCell = (i: Item, long = false) =>
    i.state === "countdown" ? <span className="tnum" aria-label={`opens in ${cd.short}`}>{long && cd.days > 0 ? "opens in " : ""}{cd.short}</span>
      : i.state === "clock" ? <span className="tnum">{short(new Date(now))}</span>
        : i.id === "blacksand" && touched.has("blacksand") ? <span className="run-on">running</span>
          : i.state;

  // The contents, for the layouts that have panes: the same list p16-run had.
  let lastGroup = "";
  const navRows: React.ReactNode[] = [];
  const reposState = tapState(src.repos, !!repos);
  const codeHead = (
    <div key="h-code" className="row head code-head" role="presentation">
      <span /><span>public code</span><span className="pt">lang</span><span className="st">pushed</span>
    </div>
  );
  if (showNav) for (const i of rows) {
    if (i.group !== lastGroup) {
      if (i.group === "work") navRows.push(<div key="h-work" className="row head" role="presentation"><span /><span>name</span><span className="pt">part</span><span className="st">state</span></div>);
      else if (i.group === "code") navRows.push(codeHead);
      else if (lastGroup === "work" || lastGroup === "now") navRows.push(<div key={`gap-${i.group}`} className="row gap" role="presentation" />);
    }
    lastGroup = i.group;
    const sel = i.id === v.open && !v.cmp;
    const inCmp = !!v.cmp?.includes(i.id);
    const code = i.group === "code";
    const r = code ? repoOf(i.id) : null;
    navRows.push(
      <div
        key={i.id}
        id={`row-${i.id}`}
        role="option"
        aria-selected={sel || inCmp}
        className={"row item" + (marked.includes(i.id) ? " marked" : "") + (sel ? " sel" : "") + (inCmp ? " cmp" : "") + (i.group === "work" ? " work" : "") + (code ? " repo" : "")}
        onClick={() => { open(i.id); navRef.current?.focus({ preventScroll: true }); }}
      >
        <span className="gut">{(sel || inCmp) && <Chevron />}</span>
        <span className="nm"><span className="nmt"><Hit text={i.name} q={q} /></span>{r?.fork && <span className="flag">fork</span>}{r?.archived && <span className="flag">archived</span>}{i.group === "work" && <><Mark on={marked.includes(i.id)} />{marked.includes(i.id) && <span className="sr">, marked</span>}</>}</span>
        <span className="pt">{i.part}</span>
        <span className="st">{code ? <><span aria-hidden="true">{i.state}</span><span className="sr">pushed {r ? ago(r.pushed, now) : ""}</span></> : stateCell(i)}</span>
        {!code && <span className="ds">{live(i)}</span>}
      </div>,
    );
  }
  // The code group's foot: which of his work is not there because it is private, or that the list could not be had.
  const priv = repos ? ITEMS.filter((i) => i.repo && !hidden(i.repo) && !repos.some((r) => r.name.toLowerCase() === i.repo)).map((i) => i.name) : [];
  const codeNote = !pub.show.repos ? "" : repos ? (priv.length ? `${priv.length > 1 ? `${priv.slice(0, -1).join(", ")} and ${priv[priv.length - 1]} are` : `${priv[0]} is`} private.` : "") : reposState === "down" ? "Nothing to list right now." : "Asking GitHub.";
  if (showNav && !q && pub.show.repos) {
    if (!repos) navRows.push(codeHead);
    if (codeNote) navRows.push(<div key="code-note" className="row note" role="presentation"><span /><span className="note-t">{codeNote}</span></div>);
  }

  const wx = data.weather;
  const wxState = tapState(src.weather, !!wx);
  const postsNode = pub.show.posts ? <Posts posts={posts} src={src.feed} now={now} onLeave={leave} onRetry={refresh} onSource={() => openSource("feed")} /> : undefined;
  const hs = health(defs, src, data);
  const hsText = hs.state === "ok" ? <>{hs.ok} of {hs.n} sources answered <span className="tnum">{stamp(new Date(hs.at))}</span></>
    : hs.down ? <>{hs.down} of {hs.n} sources unreachable{hs.stale ? `, ${hs.stale} stale` : ""}</>
      : hs.stale ? <>{hs.stale} of {hs.n} sources stale</>
      : <>asking {hs.n} sources</>;

  // ── The first screen: who he is, what is happening now, and one table of everything that opens. The live lines sit in the
  //    answer they belong to: his last push and his activity under "now", a post under the writing, the code after the work. ──
  const lastCommits = newest && pub.show.commitMessages ? data.commits[newest.name] : undefined;
  const lastCommit = lastCommits?.find((c) => c.own) ?? lastCommits?.[0];
  const post = posts?.[0];
  const feedState = tapState(src.feed, !!posts);
  const rowCls = (id: string, kind: string) => `hrow ${kind}` + (column && cur === id ? " cur" : "") + (q && !match.has(id) ? " off" : "") + (marked.includes(id) ? " marked" : "");
  /** What sits under a row's own line: the state its instrument is in once it has been opened, or what the wire knows about it. */
  const under = (i: Item): React.ReactNode => {
    if (i.id === "writing") {
      if (!pub.show.posts) return null;
      if (!posts) return <span className="faint">{feedState === "down" ? "Substack is unreachable right now." : "Asking Substack."}</span>;
      return post ? <><span className="lb">last essay</span><Ext href={post.href} text={post.title} onLeave={leave} /><span className="faint when">{day(post.at, now)}</span></> : <span className="faint">Nothing public yet.</span>;
    }
    if (i.id === "contact") return LINKS.map((l) => <Ext key={l.key} href={l.href} text={l.label} onLeave={(_, href) => leave(l.text, href)} />);
    const t = live(i);
    if (t !== i.line) return <span className="faint">{t}</span>;
    const pr = i.repo && repos && !hidden(i.repo) ? repos.find((r) => r.name.toLowerCase() === i.repo) : undefined;
    return pr ? <><span className="lb">last push</span><span className="faint">{day(pr.pushed, now)} · {ago(pr.pushed, now)}</span></> : null;
  };
  const prim = (i: Item) => {
    const u = under(i);
    const into = INST[i.id] ?? "record";
    return (
      <li key={i.id} className={rowCls(i.id, "prim")}>
        <span className="gut">{column && cur === i.id && <Chevron />}</span>
        <span className="nm">
          <button id={`h-${i.id}`} type="button" className="hopen" data-row={i.id} tabIndex={!column || cur === i.id ? 0 : -1} onClick={() => open(i.id)} onFocus={() => setCur(i.id)}>
            <Hit text={i.id === "contact" ? "Write to him" : i.name} q={q} /><span className="sr">: opens its {into}</span>
          </button>
          {i.group === "work" && marked.includes(i.id) && <><Mark on /><span className="sr">marked</span></>}
        </span>
        <span className="pt">{i.part}</span>
        <span className="st">{stateCell(i, true)}</span>
        <span className="tell"><span className="ds">{i.line}</span>{u && <span className="un">{u}</span>}</span>
        <span className="into" aria-hidden="true">{column && cur === i.id && <K>⏎</K>}<span>{into}</span><Chevron /></span>
      </li>
    );
  };
  const brief = (
    <div className="rec now-rec brief">
      <div className="band">
        <div className="lead">
          <p className="nmx" aria-hidden="true">Bailey M. Jones</p>
          <p className="role">{ROLE}</p>
          <p className="lede">{THESIS}</p>
          <p className="what for-keys">This site works like a terminal application, and every part of it also works by pointer.</p>
          <p className="what for-touch">Tap anything to open it.</p>
        </div>
        <dl className="nowb">
          <div className="nb">
            <dt>now</dt>
            <dd>
              <p className="nb-clock">
                <time className="tnum clock" dateTime={new Date(now).toISOString()}>{clock(new Date(now))}</time>
                <button type="button" className={`wx is-${wxState}`} onClick={() => openSource("weather")}>
                  <span className="sr">Weather there: </span><span>{wx ? <><span className="tnum">{wx.temp}°F</span>{wx.words && <> {wx.words}</>}{wxState === "stale" && <span className="faint">, stale</span>}</> : wxState === "down" ? "weather unreachable" : "asking the weather"}</span><span className="sr">. Open the request.</span>
                </button>
              </p>
              <p className="place">{PLACE}</p>
              <DayLine now={now} />
            </dd>
          </div>
          {pub.show.repos && (
            <div className="nb">
              <dt>last push</dt>
              {newest ? (
                <dd className="print">
                  <p className="nb-l"><button type="button" className="open" onClick={() => open(`repo:${newest.name}`)}>{newest.name}<Chevron /></button><span className="faint">{day(newest.pushed, now)} · {ago(newest.pushed, now)}</span></p>
                  {lastCommit && <p className="dim clip">{lastCommit.subject}</p>}
                </dd>
              ) : <dd><p className="faint">{reposState === "down" ? "GitHub is unreachable right now." : "Asking GitHub."}</p></dd>}
            </div>
          )}
          <div className="nb">
            <dt>activity</dt>
            <dd>
              {data.events ? <Plot events={data.events} now={now} small /> : <Wait s={src.events} what="His public activity" onRetry={refresh} />}
              <p className="nb-foot">
                <Tap s={src.events} has={!!data.events} name="github" onOpen={() => openSource("events")} />
                {data.events && <button type="button" className="open" onClick={() => open("activity")}>All activity<Chevron /></button>}
              </p>
            </dd>
          </div>
        </dl>
      </div>
      {column && (
        <>
          <div className="hbar">
            <label className="filter">
              <span className="slash" aria-hidden="true">/</span>
              <span className="sr">Filter</span>
              <input ref={filterRef} value={v.q} onChange={(e) => setFilter(e.target.value)} placeholder="filter" spellCheck={false} autoComplete="off" />
            </label>
            {v.q ? (
              <p className="hb-say" role="status">
                <span className="tnum">{homeIds.filter((id) => match.has(id)).length} of {homeIds.length}</span>
                <button type="button" className="lk" onClick={() => { setFilter(""); restSoon(); }}><K>esc</K> clear<span className="sr"> the filter</span></button>
              </p>
            ) : marked.length ? (
              <p className="hb-say">
                <span className="dim">{marked.length} marked</span>
                {marked.length === 2 && !v.cmp && <button type="button" className="lk" onClick={() => commit((x) => ({ ...x, cmp: [marked[0], marked[1]] }))}>compare <K>c</K></button>}
                <button type="button" className="lk" onClick={() => { setMarked([]); if (v.cmp) commit((x) => ({ ...x, cmp: null })); }}>clear</button>
              </p>
            ) : (
              <p className="hb-say for-keys" aria-hidden="true"><span><K>↑</K><K>↓</K> move</span><span><K>⏎</K> opens</span><span><K>:</K> takes a command</span><span><K>?</K> is the manual</span></p>
            )}
          </div>
          <div className="home" data-pane="home" ref={homeRef}>
            <section className="grp" aria-labelledby="g-work">
              <h3 className="gl" id="g-work">work</h3>
              <ul className="prims">{WORK.map(prim)}</ul>
            </section>
            <section className="grp" aria-labelledby="g-writing">
              <h3 className="gl" id="g-writing">writing</h3>
              <ul className="prims">{prim(byId("writing"))}</ul>
            </section>
            <section className="grp" aria-labelledby="g-reach">
              <h3 className="gl" id="g-reach">reach</h3>
              <ul className="prims">{prim(byId("contact"))}</ul>
            </section>
            {pub.show.repos && (
              <section className="grp code" aria-labelledby="g-code">
                <h3 className="gl" id="g-code">code</h3>
                <p className="grp-foot">
                  <Tap s={src.repos} has={!!repos} name="github" onOpen={() => openSource("repos")} />
                  {codeNote && !(reposState === "asking" || reposState === "idle") && <span className="note-t">{codeNote}</span>}
                  {!repos && reposState === "down" && <button type="button" className="lk" onClick={refresh}>Ask again</button>}
                </p>
                {repos && (
                  <ul className="repos print" style={{ "--r3": Math.ceil(repos.length / 3), "--r2": Math.ceil(repos.length / 2) } as React.CSSProperties}>
                    {repos.map((r) => {
                      const id = `repo:${r.name}`;
                      return (
                        <li key={id} className={rowCls(id, "repo")}>
                          <span className="gut">{cur === id && <Chevron />}</span>
                          <span className="nm">
                            <button id={`h-${id}`} type="button" className="hopen" data-row={id} tabIndex={cur === id ? 0 : -1} onClick={() => open(id)} onFocus={() => setCur(id)}><Hit text={r.name} q={q} /><span className="sr">: opens its record</span></button>
                            {r.fork && <span className="flag">fork</span>}{r.archived && <span className="flag">archived</span>}
                          </span>
                          <span className="pt">{r.language ?? ""}</span>
                          <span className="st"><span aria-hidden="true">{agoShort(r.pushed, now)}</span><span className="sr">pushed {ago(r.pushed, now)}</span></span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}
          </div>
          <p className="plain-way">Rather read an ordinary page? <button type="button" className="lk" onClick={openPlain}>Open the plain page</button></p>
        </>
      )}
    </div>
  );

  const body = v.cmp
    ? <Compare a={by(v.cmp[0])} b={by(v.cmp[1])} cd={cd.short} onLeave={leave} onClose={closeCompare} onSwap={swap} />
    : v.open === "sources" ? <SourcesRecord defs={defs} src={src} data={data} fetches={fetches} nextAt={nextAt} onOpen={openFetch} onRefresh={refresh} onRefuse={() => get("example.com")} />
      : v.open.startsWith("req:") ? (theFetch ? <FetchRecord f={theFetch} onAgain={() => { const r = start({ key: theFetch.key, path: theFetch.path, host: theFetch.host, label: theFetch.label, feeds: "" }, theFetch.by); if (r) openFetch(r.n, theFetch.label); }} onSources={openSources} /> : <p className="wait">That request was made in another visit.</p>)
        : v.open === "activity" ? <div className="rec act-rec"><p className="dh">Activity</p><Activity record data={data} src={src} now={now} seenAt={null} fresh={fresh} pub={pub} onLeave={leave} onRetry={refresh} onSource={() => openSource("events")} /></div>
          : item.id === "now" ? brief
            : item.group === "code" ? (repo ? <RepoRecord repo={repo} data={data} src={src} now={now} pub={pub} onLeave={leave} onRetry={refresh} onSource={openSource} />
              : <div className="rec"><p className="dh">{item.name}</p><p className="wait">{!pub.show.repos || repos ? "Not among his public repositories." : reposState === "down" ? "GitHub is unreachable right now." : "Asking GitHub."}</p></div>)
              : item.id === "writing" ? <Reader face={v.face} size={v.size} set={(p) => commit((x) => ({ ...x, ...p }))} onLeave={leave} posts={postsNode} />
                : (
                  <Record item={item} cd={cd.short} marked={marked} repos={repos} src={src} now={now} hidden={hidden} countable={!pub.hide.length} onLeave={leave} onMark={() => toggleMark(item.id)} onCompare={compareWith} onSource={openSource} inst={INST[item.id]}>
                    {item.id === "blacksand" && <RunInst id={bridge.id} entries={bridge.entries} turns={turns} hist={rhist} ask={ask} end={bridge.end} inputRef={runInput} />}
                    {item.id === "n1" && <Week week={v.week} day={v.day} setWeek={(w) => commit((x) => ({ ...x, week: w }))} setDay={(d) => commit((x) => ({ ...x, day: d }), { merge: "day" })} />}
                    {item.id === "sra-syndicate" && <Curve t={v.t} load={v.load} setT={(t, m) => commit((x) => ({ ...x, t }), m ? { merge: "t" } : {})} setLoad={(c) => commit((x) => { const l = Math.max(1, Math.min(4, c)); return { ...x, load: l, t: l > x.load ? Math.min(100, Math.round((x.load / l) * 100) + 4) : Math.min(x.t, 100) }; })} />}
                    {item.id === "basalt" && <Specimen spec={v.spec} stheme={v.stheme} dense={v.dense} page={v.theme} set={(p) => commit((x) => ({ ...x, ...p }))} did={(text) => push(text)} />}
                    {item.id === "contact" && <Compose draft={draft} setDraft={setDraft} subjectRef={subjectRef} onLeave={leave} onSent={mailSent} />}
                  </Record>
                );
  const mainTitle = v.cmp ? <><span className="tt">Compare</span><span className="dim">{by(v.cmp[0]).name} · {by(v.cmp[1]).name}</span></>
    : v.open === "sources" ? <span className="tt">sources</span>
      : v.open === "activity" ? <span className="tt">activity</span>
        : v.open.startsWith("req:") ? <><span className="tt">request</span><span className="dim tnum">{v.open.slice(4)}</span></>
          : <><span className="tt">{item.group === "work" ? "work / " : item.group === "code" ? "code / " : ""}{item.group === "code" ? item.name : item.id}</span>{INST[item.id] && <span className="dim">{INST[item.id]}</span>}</>;
  const back = () => (special(v.open) ? closeSpecial() : v.cmp ? closeCompare() : goHome());

  return (
    <div className="ck" hidden={!bridge.active} ref={rootRef} onClickCapture={frozen} onKeyDownCapture={frozen} onInputCapture={frozen}>
      <span ref={probe} className="probe" aria-hidden="true">0000000000</span>
      {plain && <Plain now={now} data={{ ...data, repos, posts }} src={src} pub={pub} onBack={closePlain} onMail={() => { mailSent(""); window.location.href = sealedAddress(); }} />}
      <div className={cls} style={style} onKeyDown={onKey} hidden={plain}>
        {/* The header keeps four things: the way back to the sandbox, where you are, the layout, and the two ways out of the
            instrument's manner (the plain page, the manual). His name, clock, weather and day are on the first screen now. */}
        <header className="top">
          <h1 className="sr">Bailey M. Jones</h1>
          <button type="button" className="skip" onClick={openPlain}>Read as a plain page</button>
          <button type="button" className="tbtn backbtn" onClick={bridge.leave} aria-keyshortcuts="q"><Chevron className="chev back" /><span><span className="sr">Back to the </span>Sandbox</span> <K>q</K></button>
          {!home && (
            <nav className="path" aria-label="Where you are">
              <button type="button" className="path-home" onClick={goHome}>Bailey M. Jones</button>
              {crumb.map((b, i) => <React.Fragment key={i}><span className="sl" aria-hidden="true">/</span><span className={i === crumb.length - 1 ? "here" : "up"} aria-current={i === crumb.length - 1 ? "page" : undefined}>{b}</span></React.Fragment>)}
            </nav>
          )}
          {!home && column && <button type="button" className="tbtn escbtn" onClick={back}><K>esc</K> back</button>}
          <span className="sp" />
          <p className="hclock" hidden={home}><span className="place">{PLACE}</span> <time className="tnum" dateTime={new Date(Math.floor(now / 60000) * 60000).toISOString()}>{short(new Date(now))}</time></p>
          <div className="lays" role="group" aria-label="Layout">
            {LAYOUTS.map((l) => <button key={l} type="button" className="seg" aria-pressed={layout === l} onClick={() => setLayout(l)}>{l}</button>)}
          </div>
          <button type="button" className="tbtn cmdbtn" onClick={() => openCmd()} aria-label="Command line">:</button>
          <button type="button" className="tbtn plainbtn" onClick={openPlain}>Plain page</button>
          <button type="button" className="tbtn keysbtn" onClick={openHelp}>Help <K>?</K></button>
        </header>

        <main className="body">
          {showNav && (
            <section className="pane nav" data-pane="nav" aria-labelledby="t-nav" style={{ viewTransitionName: "nav" }}>
              <h2 className="pt-title" id="t-nav"><span className="tt">Contents</span><span className="dim tnum">{q ? `${rows.length} of ${all.length}` : all.length}</span></h2>
              <span className="pane-acts">
                {pub.show.repos && <Tap s={src.repos} has={!!repos} name="github" onOpen={() => openSource("repos")} />}
                <button type="button" className="pane-act" onClick={() => toggleZoom("nav")} aria-label={zoom === "nav" ? "Restore the layout" : "Zoom the contents"}><K>z</K></button>
              </span>
              <label className="filter">
                <span className="slash" aria-hidden="true">/</span>
                <span className="sr">Filter</span>
                <input ref={filterRef} value={v.q} onChange={(e) => setFilter(e.target.value)} placeholder="filter" spellCheck={false} autoComplete="off" />
                {v.q && <button type="button" className="clear" onClick={() => { setFilter(""); navRef.current?.focus(); }}>esc<span className="sr"> clears the filter</span></button>}
              </label>
              <div ref={navRef} className="list" role="listbox" tabIndex={0} aria-label="Contents" aria-activedescendant={!v.cmp && rows.some((r) => r.id === v.open) ? `row-${v.open}` : undefined}>
                {navRows}
                {!rows.length && <p className="none">Nothing matches “{v.q}”.</p>}
              </div>
              {marked.length > 0 && (
                <div className="pane-foot">
                  <p>
                    <span className="dim">{marked.length} marked</span>
                    {marked.length === 2 && !v.cmp && <button type="button" className="lk" onClick={() => commit((x) => ({ ...x, cmp: [marked[0], marked[1]] }))}>compare <K>c</K></button>}
                    <button type="button" className="lk" onClick={() => { setMarked([]); if (v.cmp) commit((x) => ({ ...x, cmp: null })); }}>clear</button>
                  </p>
                </div>
              )}
            </section>
          )}

          {showNav && showMain && (
            <div className="sep sep-nav" role="separator" aria-orientation="vertical" aria-label="Width of the contents, in columns" aria-valuenow={widths.nav} aria-valuemin={LIM.nav[0]} aria-valuemax={LIM.nav[1]} tabIndex={0} onPointerDown={dragStart("nav")} onKeyDown={sepKey("nav")} onDoubleClick={() => resize("nav", DEF.nav)}>
              <span className="readout" aria-hidden="true">{widths.nav} cols</span>
            </div>
          )}

          <section ref={mainRef} className={"pane main" + (v.cmp ? " comparing" : "")} data-pane="main" tabIndex={-1} aria-labelledby="t-main" style={{ viewTransitionName: "main" }} hidden={!showMain}>
            <h2 className="pt-title" id="t-main">{mainTitle}</h2>
            <span className="pane-acts">
              {special(v.open) && !v.cmp && <button type="button" className="pane-act" onClick={closeSpecial} aria-label="esc: close this and go back to the record"><K>esc</K></button>}
              <button type="button" className="pane-act" onClick={() => toggleZoom("main")} aria-label={zoom === "main" ? "Restore the layout" : "Zoom the record"}><K>z</K></button>
            </span>
            {!home && <button type="button" className="mback" onClick={back}><Chevron className="chev back" />Back</button>}
            <div className="scroll" tabIndex={0} aria-label={v.cmp ? `Comparing ${by(v.cmp[0]).name} and ${by(v.cmp[1]).name}` : v.open === "sources" ? "Sources" : v.open === "activity" ? "His public activity" : v.open.startsWith("req:") ? "A request" : item.name}>
              <div className="paint" key={v.cmp ? v.cmp.join("+") : v.open}>{body}</div>
            </div>
          </section>

          {layout === "deck" && !zoom && (
            <div className="sep sep-log" role="separator" aria-orientation="vertical" aria-label="Width of the activity and the session, in columns" aria-valuenow={widths.log} aria-valuemin={LIM.log[0]} aria-valuemax={LIM.log[1]} tabIndex={0} onPointerDown={dragStart("log")} onKeyDown={sepKey("log")} onDoubleClick={() => resize("log", DEF.log)}>
              <span className="readout" aria-hidden="true">{widths.log} cols</span>
            </div>
          )}

          {showAct && (
            <section className="pane act" data-pane="act" aria-labelledby="t-act" style={{ viewTransitionName: "act" }}>
              <h2 className="pt-title" id="t-act"><span className="tt">Activity</span></h2>
              <span className="pane-acts">
                <Tap s={src.events} has={!!data.events} name="github" onOpen={() => openSource("events")} />
                <button type="button" className="pane-act" onClick={() => toggleZoom("act")} aria-label={zoom === "act" ? "Restore the layout" : "Zoom the activity"}><K>z</K></button>
              </span>
              <Activity data={data} src={src} now={now} seenAt={null} fresh={fresh} pub={pub} onLeave={leave} onRetry={refresh} onSource={() => openSource("events")} />
            </section>
          )}

          {/* The session. With panes it is one of them. On the column it is the drawer, with the sources beside it: the
              instrument's own machinery in one place, shut until it is asked for. */}
          {showLog && (
            <section className={"pane log" + (column ? " drawer" : "")} id="drawer" data-pane="log" aria-label={column ? "The session and the sources" : "Session"} style={{ viewTransitionName: "log" }}>
              <div className="dr-a">
                {column && <button type="button" className="mback" onClick={toggleInsp}><Chevron className="chev back" />Back</button>}
                <h2 className="pt-title" id="t-log"><span className="tt">Session</span><span className="dim">{v.log === "all" ? "Central time" : `${shown.length} of ${log.length}`}</span></h2>
                <span className="pane-acts">
                  <button type="button" className="pane-act wide" onClick={() => (replay ? stopReplay() : startReplay())}><K>r</K><span>{replay ? "stop" : "replay"}</span></button>
                  {!column && <button type="button" className="pane-act" onClick={() => toggleZoom("log")} aria-label={zoom === "log" ? "Restore the layout" : "Zoom the session"}><K>z</K></button>}
                </span>
                <div className="logf" role="group" aria-label="Show in the session">
                  {LOGS.map((f) => <button key={f} type="button" className="seg" aria-pressed={v.log === f} onClick={() => setLogFilter(f)}>{f}</button>)}
                  <span className="dim f-k" aria-hidden="true"><K>f</K></span>
                  {column && <Trace log={log} started={bridge.startedAt} now={now} />}
                </div>
                <div
                  ref={logRef}
                  className="tail"
                  role="listbox"
                  tabIndex={0}
                  aria-label="Session log. Lines that changed the view take you back to it; a request opens its record."
                  aria-activedescendant={logAt >= 0 && log[logAt] && shown.includes(log[logAt]) ? `log-${log[logAt].n}` : undefined}
                  onFocus={() => { if (logAt < 0) { const i = log.map((e) => !!e.to).lastIndexOf(true); if (i >= 0) setLogAt(i); } }}
                >
                  {shown.map((e) => {
                    const i = log.indexOf(e);
                    const f = e.fetch ? fetches.find((x) => x.n === e.fetch) : undefined;
                    const refused = (e.run?.t === "net" && e.run.event === "deny") || f?.outcome === "deny";
                    return (
                      <div key={e.n} id={`log-${e.n}`} role="option" aria-selected={i === logAt} aria-disabled={!e.to || undefined} className={"ln k-" + e.kind + (e.to ? " go" : "") + (i === logAt ? " at" : "") + (refused ? " refused" : "") + (f ? ` w-${f.outcome}` : "")} onClick={() => { setLogAt(i); rewind(e); }}>
                        <time className="ts" dateTime={new Date(e.at).toISOString()}>{stamp(new Date(e.at))}</time>
                        <span className="tx">{f ? <WireText f={f} /> : e.run ? <RunText e={e.run} /> : e.kind === "cmd" ? <><span className="colon">:</span>{e.text.slice(1)}</> : e.text}</span>
                        {e.to && <Chevron className="chev go-chev" />}
                      </div>
                    );
                  })}
                  <div className="ln live" aria-hidden="true">
                    <span className="ts tnum">{stamp(new Date(now))}</span>
                    <span className="tx">now<span className="cursor" /></span>
                  </div>
                </div>
              </div>
              {column && (
                <div className="dr-b" role="group" aria-labelledby="t-src">
                  <h2 className="pt-title" id="t-src"><span className="tt">Sources</span></h2>
                  <span className="pane-acts">
                    <button type="button" className="pane-act wide" onClick={toggleInsp}><K>i</K><span>close</span></button>
                  </span>
                  <SourcesShort defs={defs} src={src} data={data} fetches={fetches} nextAt={nextAt} onOpen={openFetch} onRefresh={refresh} onRefuse={() => get("example.com")} onAll={openSources} />
                </div>
              )}
            </section>
          )}
        </main>

        {/* The status line: the run, and the instrument's own state in one button that opens the drawer. Keys are not listed
            here any more; the first screen says the four that matter and the manual has the rest. */}
        <footer className={"status" + (cmd ? " cmd-on" : "")}>
          {cmd ? (
            <>
              {listCands.length > 0 && (
                <ul className="wild" role="listbox" id="cmd-list" aria-label="Completions">
                  {listCands.map((c, i) => <li key={c} id={`cand-${i}`} role="option" aria-selected={c === cmd.text} onMouseDown={(e) => { e.preventDefault(); setCmd({ text: c + " ", sel: -1, hAt: -1 }); cmdRef.current?.focus(); }}>{c}</li>)}
                </ul>
              )}
              <label className="cmdline">
                <span className="colon" aria-hidden="true">:</span>
                <span className="sr">Command</span>
                <input
                  ref={cmdRef}
                  value={cmd.text}
                  onChange={(e) => setCmd({ text: e.target.value, sel: -1, hAt: -1 })}
                  onKeyDown={cmdKey}
                  onBlur={() => window.setTimeout(() => { if (document.activeElement !== cmdRef.current) setCmd(null); }, 0)}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  enterKeyHint="go"
                  role="combobox"
                  aria-expanded={listCands.length > 0}
                  aria-controls="cmd-list"
                  aria-autocomplete="list"
                />
              </label>
              <p className="cmdhint">{cmdHint}</p>
            </>
          ) : (
            <>
              <button type="button" className="lk runlk" onClick={() => open("blacksand")}><span className={running ? "rdot on" : "rdot"} aria-hidden="true" />run {bridge.id.slice(0, 6)}<span className="dim"><span className="tnum">{n.allowed}</span> allowed,</span><span className={n.denied ? "refused" : "dim"}><span className="tnum">{n.denied}</span> denied</span></button>
              <button type="button" className={`inspbtn is-${hs.state}`} onClick={() => (column ? toggleInsp() : logRef.current?.focus())} aria-expanded={column ? v.insp : undefined}>
                <span className={`tap is-${hs.state}${hs.just ? " just" : ""}`}><TapMark state={hs.state} /></span>
                <span className="src-say">{hsText}</span>
                <span className="ses-say">session <span className="tnum">{uptime(now - bridge.startedAt)}</span></span>
                <span className="m-say">Session</span>
                <K>i</K>
              </button>
              {replay ? (
                <p className="replay" role="status">
                  <span className="rp-dot" aria-hidden="true" />replaying <span className="tnum">{Math.min(replay.i, replay.list.length)} of {replay.list.length}</span>
                  <button type="button" className="lk" onClick={() => setReplay({ ...replay, paused: !replay.paused })}>{replay.paused ? "resume" : "pause"} <K>space</K></button>
                  <button type="button" className="lk" onClick={() => stopReplay()}>stop <K>esc</K></button>
                </p>
              ) : msg ? (
                <p className={"msg" + (msg.bad ? " bad" : "")} role="status">{msg.bad && <XCircleIcon className="x" weight="regular" aria-hidden="true" />}{msg.text}</p>
              ) : <span className="sp" />}
              <p className="meter">
                <button type="button" className="lk cmdlk" onClick={() => openCmd()}><K>:</K> command</button>
                <button type="button" className="lk themelk" onClick={toggleTheme}><K>t</K> {v.theme === "dark" ? "light" : "dark"}</button>
              </p>
            </>
          )}
        </footer>

        <Help helpRef={helpRef} run={(c) => { helpRef.current?.close(); runCmd(c); }} />
      </div>
    </div>
  );
}

function describeArrival(v: View, name: (id: string) => string): string {
  const what = v.cmp ? `${name(v.cmp[0])} and ${name(v.cmp[1])}` : name(v.open);
  return `${what}${v.layout !== "column" ? `, ${v.layout} layout` : ""}.`;
}

// ── Help: a manual, not a cheat sheet ──────────────────────────────────────────────────────────────────────────────────────────

const HELP: [string, [string[], string][]][] = [
  ["Moving", [
    [["↑", "↓"], "Move the cursor on the first screen. j and k too."],
    [["⏎"], "Open the row the cursor is on. On a record, go into it: its first control, ready for keys."],
    [["esc"], "Come back out, to the first screen. Also closes a comparison, a zoom or a filter."],
    [["tab"], "The next control, or the next pane."],
    [["1", "4"], "Now, Blacksand, Writing, Contact."],
    [["q"], "Back to the sandbox. The run goes on."],
  ]],
  ["Changing the view", [
    [["l"], "Cycle the layouts: column, deck, split."],
    [["i"], "Show the session and the sources. Again to put them away."],
    [["z"], "Zoom the pane you are in. Again to restore."],
    [["/"], "Filter the contents by what they say."],
    [["p"], "Read everything as an ordinary page."],
    [["space"], "Mark a piece of work. Mark two and the record splits to compare them."],
    [["c", "x"], "Compare, or close the comparison; swap its sides."],
    [["t"], "Dark or light."],
    [["u", "U"], "Undo and redo anything that changed the view."],
    [["s"], "Copy a link that opens exactly this view."],
  ]],
  ["The session", [
    [["⏎"], "On a line, go back to the view it records."],
    [["f"], "Show all of it, only views, only the run, or only what you typed."],
    [["r"], "Replay every view of this visit, in order."],
    [["r"], "In Activity, ask every source again."],
  ]],
];
const TRY: [string, string][] = [
  ["run curl pastebin.com", "ask Blacksand’s proxy for a host it will refuse"],
  ["get example.com", "ask for something off the list"],
  ["compare blacksand basalt", "two pieces of work, field by field"],
  ["day wed", "the day nobody recorded, in N1’s week"],
  ["load", "SRA’s curve, loaded again"],
  ["layout deck", "everything at once, in panes"],
  ["replay", "your visit so far, played back"],
];

function Help({ helpRef, run }: { helpRef: React.RefObject<HTMLDialogElement | null>; run: (c: string) => void }) {
  return (
    <dialog ref={helpRef} className="help" aria-labelledby="help-t" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <h2 id="help-t" className="pt-title"><span className="tt">Help</span></h2>
      <div className="help-in">
        <p className="h-lede">Everything here works by keyboard, pointer or touch. Keys act only while the application has focus; while you type in a field, typing is typing.</p>
        <div className="h-cols">
          <div>
            {HELP.map(([title, rows]) => (
              <section key={title} className="h-sec">
                <h3>{title}</h3>
                <table><tbody>{rows.map(([keys, what]) => <tr key={what}><th scope="row">{keys.map((k) => <K key={k}>{k}</K>)}</th><td>{what}</td></tr>)}</tbody></table>
              </section>
            ))}
          </div>
          <div>
            <section className="h-sec">
              <h3>The command line <K>:</K></h3>
              <p className="dim">Type a command and press <K>⏎</K>. <K>tab</K> completes; <K>↑</K> <K>↓</K> walk your history. Any name on the first screen is a command too.</p>
              <table className="h-cmds"><tbody>
                {([["open", "<anything>"], ["home · activity", ""], ["compare", "<work> <work>"], ["layout", "<column|deck|split>"], ["inspect", ""], ["run", "[request]"], ["curl", "<host>"], ["get", "<anything>"], ["sources · refresh", ""], ["mail", ""], ["week", "<1|2>"], ["day", "<mon…sun>"], ["load", ""], ["log", "<all|views|run|typed>"], ["undo · redo", ""], ["share", ""], ["replay", ""], ["time", ""], ["exit · end", ""]] as const).map(([c, a]) => <tr key={c}><th scope="row"><code>{c}</code></th><td><code className="dim">{a}</code></td></tr>)}
              </tbody></table>
            </section>
            <section className="h-sec">
              <h3>Things to try</h3>
              <ul className="h-try">{TRY.map(([c, what]) => <li key={c}><button type="button" className="chip" onClick={() => run(c)}>:{c}</button><span className="dim">{what}</span></li>)}</ul>
            </section>
          </div>
        </div>
        <form method="dialog"><button type="submit" className="lk">Close <K>esc</K></button></form>
      </div>
    </dialog>
  );
}

// ── Records ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function Record({ item, cd, marked, repos, src, now, hidden, countable, onLeave, onMark, onCompare, onSource, inst, children }: {
  item: Item; cd: string; marked: string[]; repos: Repo[] | null; src: Record<string, Src>; now: number; hidden: (name: string) => boolean; countable: boolean;
  onLeave: (to: string, href: string) => void; onMark: () => void; onCompare: (other: string, id: string) => void; onSource: (key: string) => void; inst?: string; children?: React.ReactNode;
}) {
  const isWork = item.group === "work";
  const other = marked.find((m) => m !== item.id);
  const contact = item.id === "contact";
  const fields = item.fields.filter(([k, val]) => !(k === "what it is" && val === item.line));
  // Whether its repository is public is read from what GitHub returned, not written here. Off when repositories are not shown.
  const showRepo = !!item.repo && !hidden(item.repo) && (repos !== null || !!src.repos);
  const pubRepo = item.repo && repos ? repos.find((r) => r.name.toLowerCase() === item.repo) : undefined;
  const gh = tapState(src.repos, !!repos);
  return (
    <div className={"rec" + (inst ? " has-inst" : "")}>
      <div className="rec-head">
        {item.id === "sra-syndicate" && <span className="datum" aria-hidden="true"><BrandSvg source={sraMark} /></span>}
        <div>
          <p className="dh">{contact ? "Write to him" : item.name}</p>
          <p className="lede">{contact ? "You are not handed his address. The proxy adds it on the way out, and your mail app opens with it filled in." : item.line}</p>
        </div>
      </div>
      {!contact && (
        <dl className="facts">
          {fields.map(([k, val], i) => <div key={i} className="fa"><dt>{k}</dt><dd><V v={val} onLeave={onLeave} /></dd></div>)}
          {showRepo && (
            <div className="fa fa-wide">
              <dt>repository</dt>
              <dd>
                {repos ? (
                  pubRepo ? <>Public: <Ext href={pubRepo.url} text={pubRepo.url.replace(/^https:\/\//, "")} onLeave={onLeave} />, last push {day(pubRepo.pushed, now)}.</>
                    : <>Private today: it is not among his {countable ? `${repos.length} ` : ""}public repositories. <span className="faint">This row fills in by itself the day it is public.</span></>
                ) : <span className="faint">{gh === "down" ? "GitHub is unreachable right now." : "Asking GitHub."}</span>}
                <span className="prov inline"><Tap s={src.repos} has={!!repos} name="github" onOpen={() => onSource("repos")} /></span>
              </dd>
            </div>
          )}
          {item.state === "countdown" && <div className="fa"><dt>opens in</dt><dd className="tnum count">{cd}</dd></div>}
        </dl>
      )}
      {inst && (
        <section className="inst" aria-label={`${item.name}: ${inst}`}>
          <h3 className="inst-t"><span>{inst}</span></h3>
          {children}
        </section>
      )}
      {isWork && (
        <div className="acts">
          <button type="button" className="lk" aria-pressed={marked.includes(item.id)} onClick={onMark}>
            <Mark on={marked.includes(item.id)} />{marked.includes(item.id) ? "Marked" : "Mark to compare"} <K>space</K>
          </button>
          {other && <button type="button" className="lk" onClick={() => onCompare(other, item.id)}>Compare with {byId(other).name} <K>c</K></button>}
          <span className="with">
            <span className="dim">set beside</span>
            {WORK.filter((w) => w.id !== item.id).map((w) => <button key={w.id} type="button" className="lk" onClick={() => onCompare(w.id, item.id)} aria-label={`Compare ${item.name} with ${w.name}`}>{w.name}</button>)}
          </span>
        </div>
      )}
    </div>
  );
}

function Compare({ a, b, cd, onLeave, onClose, onSwap }: { a: Item; b: Item; cd: string; onLeave: (to: string, href: string) => void; onClose: () => void; onSwap: () => void }) {
  const get = (i: Item, k: string): Value | null => i.fields.find(([key]) => key === k)?.[1] ?? null;
  return (
    <div className="rec cmp">
      <div className="cmp-grid" role="table" aria-label={`${a.name} compared with ${b.name}`}>
        <div className="cr" role="row">
          <span role="columnheader"><span className="sr">field</span></span>
          <span role="columnheader" className="dh">{a.name}</span>
          <span role="columnheader" className="dh">{b.name}</span>
        </div>
        <div className="cr lede-r" role="row">
          <span role="rowheader"><span className="sr">line</span></span>
          <span role="cell" className="lede">{a.line}</span>
          <span role="cell" className="lede">{b.line}</span>
        </div>
        <div className="cr" role="row">
          <span role="rowheader">in the list</span>
          <span role="cell">{a.part} <span className="dim">·</span> {a.state === "countdown" ? <span className="tnum">{cd}</span> : a.state}</span>
          <span role="cell">{b.part} <span className="dim">·</span> {b.state === "countdown" ? <span className="tnum">{cd}</span> : b.state}</span>
        </div>
        <div className="cr" role="row">
          <span role="rowheader">opens into</span>
          <span role="cell">{INST[a.id] ?? <span className="none-v">a record</span>}</span>
          <span role="cell">{INST[b.id] ?? <span className="none-v">a record</span>}</span>
        </div>
        {WORK_FIELDS.filter((k) => get(a, k) || get(b, k)).map((k) => {
          const va = get(a, k), vb = get(b, k);
          return (
            <div key={k} className="cr" role="row">
              <span role="rowheader">{k}</span>
              <span role="cell">{va ? <V v={va} onLeave={onLeave} /> : <span className="none-v">not stated</span>}</span>
              <span role="cell">{vb ? <V v={vb} onLeave={onLeave} /> : <span className="none-v">not stated</span>}</span>
            </div>
          );
        })}
      </div>
      <div className="acts">
        <button type="button" className="lk" onClick={onSwap}>Swap sides <K>x</K></button>
        <button type="button" className="lk" onClick={onClose}>Close the comparison <K>esc</K></button>
      </div>
    </div>
  );
}
