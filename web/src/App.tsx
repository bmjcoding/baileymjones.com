// The site has two rooms that share one "run": the sandbox front page (this file, commands.tsx, run.ts) and the cockpit
// (cockpit/Cockpit.tsx). The visitor plays the agent in a Blacksand-style sandbox: reading is counted, following a listed link
// is an allowed egress, anything else is refused and logged, and ending the run leaves a four-line record to copy.
//
// This file owns the run (id, log entries, phase) and hands the cockpit a Bridge to it, so both rooms write to the same log
// and ending the run in either room ends it in both. The run lives in this tab's memory only: no cookies, no storage, and a
// reload starts a new run. The front page makes no network requests; the cockpit is mounted, and starts fetching, only once
// the visitor opens it.
//
// PUBLIC: what the cockpit's live panes may show. See public.ts for what each switch governs.
import type { Public } from "./public";
export const PUBLIC: Public = {
  show: {
    repos: true,           // public repositories, and the record each one opens
    commitMessages: true,  // the first line of a commit message
    othersRepos: true,     // activity in other people's repositories
    posts: true,           // Substack posts: title, subtitle and date
  },
  hide: [],                // repository names to leave out everywhere, e.g. ["some-repo"]
};
import * as React from "react";
import { isComposingKey, StatusLine } from "@srasyndicate/basalt";

import { type Bridge, Cockpit } from "./cockpit/Cockpit";
import { resolvePublic } from "./public";
import { AllowList, Bailey, Cmd, complete, Contact, DOCK, interpret, Json, Now, RecordLines, RecordSoFar, type RunApi, RunProvider, type Theme, Work, Writing } from "./commands";
import { BOOT, type Entry, FILES, type Host, HOSTS, type Net, newRunId, perHost, recordText, sealedAddress, tally } from "./run";

interface Block { id: number; cmd: string; out: React.ReactNode; first?: boolean; file?: string; narrow?: boolean; exit?: number; status?: number; at?: Date }
type Phase = "running" | "frozen" | "wiping" | "gone" | "ended";
type Room = "sandbox" | "cockpit";
/** An address that names a cockpit view (a shared link, or the plain page) opens the cockpit; anything else is the sandbox. */
const hashRoom = (): Room => (/^#(\/|plain$)/.test(location.hash) ? "cockpit" : "sandbox");

const OPENING: Block[] = [
  { id: 0, cmd: "bailey", out: <Bailey first />, first: true, file: "bailey" },
  { id: 1, cmd: "list", out: <AllowList />, first: true, narrow: true },
  { id: 2, cmd: "now", out: <Now />, first: true, file: "now" },
  { id: 3, cmd: "work", out: <Work />, first: true, file: "work" },
  { id: 4, cmd: "writing", out: <Writing />, first: true, file: "writing" },
  { id: 5, cmd: "contact", out: <Contact />, first: true, file: "contact" },
  { id: 6, cmd: "record", out: <RecordSoFar />, first: true },
];

function Chevron() {
  return <svg className="chevron" viewBox="0 0 6 10" aria-hidden="true" focusable="false"><path d="M1.25 1.75 4.5 5 1.25 8.25" /></svg>;
}
function Stamp({ at }: { at: Date }) {
  const two = (n: number) => String(n).padStart(2, "0");
  return <time className="stamp" dateTime={at.toISOString()}>{two(at.getHours())}:{two(at.getMinutes())}:{two(at.getSeconds())}</time>;
}

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const readTheme = (): Theme => (document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
const instant = "instant" as ScrollBehavior;

export function App() {
  // A new run is a new everything: a fresh id, an empty record, every file back.
  const [run, setRun] = React.useState(0);
  return <Run key={run} again={run > 0} onNew={() => { window.scrollTo({ top: 0, behavior: instant }); setRun((n) => n + 1); }} />;
}

function Run({ onNew, again }: { onNew: () => void; again: boolean }) {
  const [id] = React.useState(newRunId);
  const [entries, setEntries] = React.useState<Entry[]>(() => (reduced() ? BOOT : []));
  const [blocks, setBlocks] = React.useState<Block[]>(OPENING);
  const [deleted, setDeleted] = React.useState<ReadonlySet<string>>(() => new Set());
  const [phase, setPhase] = React.useState<Phase>("running");
  const [erasing, setErasing] = React.useState<null | "files" | "all">(null);
  const [hot, setHot] = React.useState<string | null>(null);
  const [theme, setThemeState] = React.useState<Theme>(readTheme);
  const [said, setSaidText] = React.useState(again ? "A new run has started, in a fresh sandbox." : "");
  // Each thing said is a new send, so the same words said twice ("Copied." again) are heard twice.
  const [saidN, setSaidN] = React.useState(0);
  const setSaid = React.useCallback((text: string) => { setSaidText(text); setSaidN((n) => n + 1); }, []);
  const [copied, setCopied] = React.useState(false);
  const [copyFailed, setCopyFailed] = React.useState(false);

  const [value, setValue] = React.useState("");
  const [caret, setCaret] = React.useState({ at: 0, end: 0, scroll: 0 });
  const [focused, setFocused] = React.useState(false);
  const [beat, setBeat] = React.useState(0);
  const [jump, setJump] = React.useState<number | null>(null);
  const [rows, setRows] = React.useState(8);
  // The two rooms of one run. The cockpit is mounted the first time it is opened and stays for the rest of the run.
  const [room, setRoomState] = React.useState<Room>(hashRoom);
  const [opened, setOpened] = React.useState(() => hashRoom() === "cockpit");
  const [ready, setReady] = React.useState<Bridge["ready"]>(null);
  const [pub] = React.useState(() => resolvePublic(PUBLIC, location.search));
  const roomRef = React.useRef(room);
  const startedAt = React.useRef(Date.now());
  const scrollMemo = React.useRef(0);
  const landing = React.useRef<number | null>(null);

  const input = React.useRef<HTMLInputElement>(null);
  const dock = React.useRef<HTMLDivElement>(null);
  const session = React.useRef<HTMLDivElement>(null);
  const wall = React.useRef<HTMLDivElement>(null);
  const log = React.useRef<HTMLOListElement>(null);
  const finish = React.useRef<HTMLElement>(null);
  const history = React.useRef<string[]>(["now", "work", "writing", "contact", "record"]);
  const recall = React.useRef<{ at: number; draft: string }>({ at: -1, draft: "" });
  const cycle = React.useRef<{ list: string[]; at: number; set: string } | null>(null);
  const nextId = React.useRef(OPENING.length);
  const live = React.useRef({ entries, deleted, phase, netId: 0, read: new Set<string>(), timers: [] as number[] });
  live.current.deleted = deleted;
  live.current.phase = phase;

  const later = (fn: () => void, ms: number) => { live.current.timers.push(window.setTimeout(fn, ms)); };
  React.useEffect(() => () => { for (const t of live.current.timers) window.clearTimeout(t); }, []);

  const push = React.useCallback((entry: Entry) => { live.current.entries = [...live.current.entries, { ...entry, at: entry.at ?? Date.now() }]; setEntries(live.current.entries); }, []);
  const net = React.useCallback((e: Omit<Net, "t" | "id">): Net => {
    const line: Net = { t: "net", id: ++live.current.netId, ...e };
    push(line);
    setSaid(line.kind === "mail" ? "Mail: the proxy added the address. Written down." : line.event === "accept" ? `${line.authority}: allowed, and written down.` : `${line.authority}: refused, 403 not-allowlisted. Written down.`);
    return line;
  }, [push]);
  const read = React.useCallback((file: string) => {
    if (live.current.phase !== "running" || live.current.read.has(file)) return;
    live.current.read.add(file);
    push({ t: "read", file });
  }, [push]);

  // Arrival: the run's own steps are written down as the page appears. Under reduced motion they are simply there.
  React.useEffect(() => {
    if (live.current.entries.length) { live.current.entries = live.current.entries.map((e) => ({ ...e, at: e.at ?? startedAt.current })); setEntries(live.current.entries); return; }
    BOOT.forEach((step, i) => later(() => push(step), 160 + i * 130));
  }, []);
  // How the page arrived, measured once, for the cockpit's session log. Nothing here asks for anything.
  React.useEffect(() => {
    let gone = false;
    document.fonts.ready.then(() => {
      if (gone) return;
      const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const away = res.filter((r) => { try { return new URL(r.name).origin !== location.origin; } catch { return false; } }).length;
      setReady({ at: Date.now(), ms: Math.round(performance.now()), files: res.length + 1, away });
    });
    return () => { gone = true; };
  }, []);

  // ── The two rooms ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  const scrollToBlock = (blockId: number) => {
    const el = session.current?.querySelector<HTMLElement>(`[data-block="${blockId}"]`);
    if (!el) { window.scrollTo({ top: 0, behavior: instant }); return; }
    const space = (window.visualViewport?.height ?? window.innerHeight) - (dock.current?.offsetHeight ?? 0);
    const box = el.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + (box.height > space ? box.top + 1 : box.bottom - space), behavior: instant });
  };
  const setRoom = React.useCallback((next: Room) => {
    if (roomRef.current === next) return;
    if (next === "cockpit") { scrollMemo.current = window.scrollY; setOpened(true); }
    roomRef.current = next;
    document.documentElement.setAttribute("data-room", next);
    setRoomState(next);
  }, []);
  React.useLayoutEffect(() => {
    document.documentElement.setAttribute("data-room", room);
    if (room === "cockpit") { window.scrollTo({ top: 0, behavior: instant }); return; }
    // Back in the sandbox: where the visitor was, or at the line they typed to leave, which is now the last thing printed.
    if (landing.current !== null) { scrollToBlock(landing.current); landing.current = null; } else if (scrollMemo.current) window.scrollTo({ top: scrollMemo.current, behavior: instant });
    if (live.current.phase === "running" && matchMedia("(hover: hover) and (pointer: fine)").matches) input.current?.focus({ preventScroll: true });
  }, [room]);
  /** Into the cockpit. It gets its own entry in the tab's history, so the browser's Back comes back here too. */
  const enter = React.useCallback(() => {
    if (live.current.phase !== "running" || roomRef.current === "cockpit") return;
    window.history.pushState(null, "", "#/");
    setRoom("cockpit");
  }, [setRoom]);
  /** Back to the sandbox. The run goes on. */
  const leave = React.useCallback(() => {
    if (roomRef.current !== "cockpit") return;
    window.history.replaceState(null, "", location.pathname + location.search);
    setRoom("sandbox");
  }, [setRoom]);
  React.useEffect(() => {
    const onMove = () => { if (live.current.phase === "running") setRoom(hashRoom()); };
    window.addEventListener("popstate", onMove);
    window.addEventListener("hashchange", onMove);
    return () => { window.removeEventListener("popstate", onMove); window.removeEventListener("hashchange", onMove); };
  }, [setRoom]);

  // Reading is counted: a file that has been in view for a moment has been read.
  React.useEffect(() => {
    const root = session.current;
    if (!root || typeof IntersectionObserver !== "function") return;
    const waiting = new Map<Element, number>();
    const io = new IntersectionObserver((items) => {
      for (const item of items) {
        const el = item.target as HTMLElement;
        const seen = item.isIntersecting && (item.intersectionRatio >= 0.5 || item.intersectionRect.height >= window.innerHeight * 0.4);
        if (seen && !waiting.has(el)) waiting.set(el, window.setTimeout(() => { read(el.dataset.file!); io.unobserve(el); }, 1200));
        else if (!seen && waiting.has(el)) { window.clearTimeout(waiting.get(el)); waiting.delete(el); }
      }
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    root.querySelectorAll(".block[data-first][data-file]").forEach((el) => io.observe(el));
    return () => { io.disconnect(); for (const t of waiting.values()) window.clearTimeout(t); };
  }, [read]);

  // The dock's height (a phone's page keeps clear of it), the on-screen keyboard, and how many lines the log has room for.
  React.useEffect(() => {
    const root = document.documentElement;
    const el = dock.current!;
    const size = new ResizeObserver(() => {
      root.style.setProperty("--dock-h", `${el.offsetHeight}px`);
      if (log.current && log.current.clientHeight) setRows(Math.max(3, Math.floor(log.current.clientHeight / 22)));
    });
    size.observe(el);
    if (log.current) size.observe(log.current);
    const view = window.visualViewport;
    const lift = () => { if (view) root.style.setProperty("--keyboard", `${Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop))}px`); };
    view?.addEventListener("resize", lift);
    view?.addEventListener("scroll", lift);
    return () => { size.disconnect(); view?.removeEventListener("resize", lift); view?.removeEventListener("scroll", lift); };
  }, []);

  // A keyboard is here to be typed on: the prompt takes focus where there is a fine pointer, and a letter typed anywhere lands in it.
  React.useEffect(() => {
    const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (fine() && roomRef.current === "sandbox") input.current?.focus({ preventScroll: true });
    const anywhere = (e: KeyboardEvent) => {
      if (roomRef.current !== "sandbox") return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || e.key === " ") return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el === input.current || el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      input.current?.focus({ preventScroll: true });
    };
    const back = (e: MouseEvent) => {
      if (roomRef.current === "sandbox" && e.detail > 0 && (e.target as Element).closest?.(".cmd, .key") && fine()) input.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", anywhere);
    document.addEventListener("click", back);
    return () => { document.removeEventListener("keydown", anywhere); document.removeEventListener("click", back); };
  }, []);

  // Where a new block lands, at once: its last line just above the prompt. Output taller than the window starts at the top instead.
  React.useLayoutEffect(() => {
    if (jump === null || roomRef.current !== "sandbox") return;
    scrollToBlock(jump);
  }, [jump]);

  const setTheme = React.useCallback((next: Theme) => { document.documentElement.setAttribute("data-theme", next); setThemeState(next); }, []);

  // The part of the window that is the sandbox: up to the wall where there is one, the whole width where there is not.
  const measure = () => {
    const edge = roomRef.current === "sandbox" && wall.current && wall.current.offsetParent ? wall.current.getBoundingClientRect().left : window.innerWidth;
    document.documentElement.style.setProperty("--inside-w", `${Math.round(edge)}px`);
  };

  // Ending the run: freeze, seal, teardown, and the record is what is left.
  const end = React.useCallback(() => {
    if (live.current.phase !== "running") return;
    // Ended from the cockpit, the same teardown runs over the cockpit; what is left is this page's record, as always.
    const home = () => { if (roomRef.current === "cockpit") { window.history.replaceState(null, "", location.pathname + location.search); landing.current = null; scrollMemo.current = 0; setRoom("sandbox"); } };
    const done = () => { home(); setPhase("ended"); window.scrollTo({ top: 0, behavior: instant }); setSaid("The run has ended. The sandbox is deleted; its record follows."); };
    setPhase("frozen");
    push({ t: "step", state: "ok", text: "freeze: agent visitor exited 0" });
    if (reduced()) { push({ t: "step", state: "ok", text: "cleanup: verified-absent" }); done(); return; }
    measure();
    later(() => push({ t: "step", state: "ok", text: "seal: audit log" }), 320);
    later(() => { push({ t: "step", state: "ok", text: "teardown" }); setPhase("wiping"); setErasing("all"); }, 640);
    later(() => { push({ t: "step", state: "ok", text: "cleanup: verified-absent" }); setPhase("gone"); if (roomRef.current === "cockpit") { home(); requestAnimationFrame(measure); } }, 1420);
    later(done, 2100);
  }, [push, setRoom]);
  React.useEffect(() => {
    if (phase !== "ended") return;
    finish.current?.focus({ preventScroll: true });
    document.title = `run ${id}: completed · Bailey M. Jones`;
    return () => { document.title = "Bailey M. Jones"; };
  }, [phase, id]);

  const run = React.useCallback((raw: string) => {
    const line = raw.trim().slice(0, 120);
    if (!line || live.current.phase !== "running") return;
    if (history.current[history.current.length - 1] !== line) history.current.push(line);
    recall.current = { at: -1, draft: "" };
    cycle.current = null;
    const result = interpret(line, {
      history: history.current, theme: readTheme(), setTheme, deleted: live.current.deleted,
      entries: () => live.current.entries, net, read,
      openHost: (host) => { window.open(host.href, "_blank", "noopener,noreferrer"); },
      openMail: () => { window.location.href = sealedAddress(); },
    });
    const blockId = nextId.current++;
    if (result === "end") { end(); return; }
    if (result === "clear") { setBlocks((all) => all.filter((b) => b.first)); setJump(-blockId); return; }
    const land = () => {
      if (result.remove?.length) setDeleted((was) => new Set([...was, ...result.remove!]));
      setBlocks((all) => [...all, { id: blockId, cmd: line, out: result.out, exit: result.exit, status: result.status, at: new Date() }]);
      setJump(blockId);
      // The line stays in the scrollback, the way a shell keeps the command that started a full-screen program.
      if (result.enter) { landing.current = blockId; enter(); }
    };
    // Deleting everything is shown: what was printed is unprinted, from the last line up. The prompt stays; the agent is still running.
    const everything = !!result.remove?.length && result.remove.length === FILES.filter((f) => !live.current.deleted.has(f)).length;
    if (everything && !reduced()) { measure(); setErasing("files"); later(() => { land(); setErasing(null); }, 760); } else land();
  }, [end, enter, net, read, setTheme]);

  // What the cockpit is handed: the same run, and the ways to write in it, leave it and end it.
  const bridge = React.useMemo<Bridge>(() => ({
    id, entries, phase, deleted, startedAt: startedAt.current, ready, theme, setTheme, pub, active: room === "cockpit",
    net, read, leave, end,
    remove: (files: string[]) => { if (live.current.phase === "running") setDeleted((was) => new Set([...was, ...files])); },
  }), [id, entries, phase, deleted, ready, theme, setTheme, pub, room, net, read, leave, end]);

  const api = React.useMemo<RunApi>(() => ({
    id, entries, ended: phase === "ended", hot, setHot, run, end,
    egress: (host: Host) => { if (live.current.phase === "running") net({ kind: "connect", authority: host.authority, event: "accept" }); },
    mail: () => { if (live.current.phase !== "running") return; net({ kind: "mail", authority: "mail", event: "accept" }); window.location.href = sealedAddress(); },
  }), [id, entries, phase, hot, run, end, net]);

  const copy = async () => {
    const text = recordText(id, entries);
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const area = document.createElement("textarea");
      area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
      document.body.appendChild(area); area.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      area.remove();
    }
    // The browser can refuse both ways of copying. Then it says so, and the record is on the page to select.
    if (!ok) { setCopyFailed(true); setSaid("Not copied: this browser didn't allow it. Select the record to copy it."); later(() => setCopyFailed(false), 2400); return; }
    setCopied(true); setSaid("Copied.");
    later(() => setCopied(false), 2400);
  };

  // ── After the run: the record, and nothing else ──────────────────────────────────────────────────────────────────────────
  if (phase === "ended") {
    const readFiles = entries.filter((e) => e.t === "read").map((e) => (e as { file: string }).file);
    const hosts = perHost(entries);
    const lines = entries.filter((e): e is Net => e.t === "net");
    return (
      <RunProvider value={api}>
        <main className="ended" ref={finish} tabIndex={-1}>
          <p className="ended-lead">The sandbox is gone. This is what it left.</p>
          <h1 className="sr">The record of this run</h1>
          <RecordLines ended className="rec-final" />
          <p className="ended-act">
            <button type="button" className="btn btn-solid" onClick={copy}><span className="btn-swap" data-on={copied || copyFailed ? "" : undefined}><span>Copy the record</span><span aria-hidden={!(copied || copyFailed)}>{copyFailed ? "Not copied" : "Copied"}</span></span></button>
            <button type="button" className="btn" onClick={onNew}>Start a new run</button>
          </p>
          <div className="ended-detail">
            <section>
              <h2>Read</h2>
              {readFiles.length ? <ul className="plain">{readFiles.map((f) => <li key={f}>{f === "work" ? "work/" : f}</li>)}</ul> : <p className="note">Nothing.</p>}
            </section>
            <section>
              <h2>Asked to reach</h2>
              {hosts.length ? (
                <ul className="plain hosts">
                  {hosts.map((h) => <li key={h.authority}><span>{h.authority}</span><span className="hosts-n">{h.allowed ? <span>{h.allowed} allowed</span> : null}{h.denied ? <span className="refused">{h.denied} denied, {h.reason}</span> : null}</span></li>)}
                </ul>
              ) : <p className="note">Nothing asked to leave.</p>}
            </section>
            <section className="ended-audit">
              <h2>What the proxy wrote down</h2>
              {lines.length ? <ol className="audit">{lines.map((e) => <li key={e.id}><Json entry={e} /></li>)}</ol> : <p className="note">Nothing asked to leave.</p>}
            </section>
          </div>
          <p className="ended-note">Kept in this tab and nowhere else, with no cookies and no storage. Close the tab and it is gone.<br />“model calls: 0” is accurate. Nothing on this page calls a model.</p>
          <StatusLine className="sr" sendId={saidN}>{said}</StatusLine>
        </main>
      </RunProvider>
    );
  }

  // ── The prompt ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const write = (text: string) => {
    const el = input.current;
    if (el) { el.value = text; el.setSelectionRange(text.length, text.length); }
    setValue(text);
    setCaret({ at: text.length, end: text.length, scroll: el ? el.scrollLeft : 0 });
    setBeat((n) => n + 1);
  };
  const sync = () => { const el = input.current; if (el) setCaret({ at: el.selectionStart ?? el.value.length, end: el.selectionEnd ?? el.value.length, scroll: el.scrollLeft }); };
  const candidates = complete(value);
  const ghost = candidates.length && caret.at === value.length && candidates[0].startsWith(value.toLowerCase()) ? candidates[0].slice(value.length) : "";
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setBeat((b) => b + 1);
    // A key an input method is composing with (Enter confirming a candidate, for one) is the input method's, not the prompt's.
    if (isComposingKey(e.nativeEvent)) return;
    const page = () => Math.max(120, window.innerHeight - (dock.current?.offsetHeight ?? 0) - 80);
    if (e.key === "Enter") { e.preventDefault(); run(value); write(""); return; }
    if (e.key === "Tab" && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const going = cycle.current && cycle.current.set === value ? cycle.current : null;
      const list = going ? going.list : candidates;
      if (!list.length) return;
      e.preventDefault();
      const at = going ? (going.at + 1) % list.length : 0;
      cycle.current = { list, at, set: list[at] };
      write(list[at]);
      return;
    }
    if (e.key === "ArrowRight" && ghost && !e.shiftKey) { e.preventDefault(); write(value + ghost); return; }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const all = history.current;
      const r = recall.current;
      if (e.key === "ArrowUp") {
        if (!all.length) return;
        if (r.at < 0) { r.draft = value; r.at = all.length - 1; } else if (r.at > 0) r.at -= 1;
        write(all[r.at]);
      } else if (r.at >= 0) {
        if (r.at < all.length - 1) { r.at += 1; write(all[r.at]); } else { r.at = -1; write(r.draft); }
      }
      return;
    }
    if (e.key === "Escape") { if (value) { e.preventDefault(); write(""); } return; }
    if (e.key === "c" && e.ctrlKey && !e.metaKey && caret.at === caret.end && value) { e.preventDefault(); write(""); return; }
    if (e.key === "d" && e.ctrlKey && !e.metaKey && !value) { e.preventDefault(); run("exit"); return; }
    if (e.key === "l" && e.ctrlKey && !e.metaKey) { e.preventDefault(); run("clear"); return; }
    if (e.key === " " && !value) { e.preventDefault(); window.scrollBy({ top: e.shiftKey ? -page() : page() }); return; }
    if (e.key === "PageDown" || e.key === "PageUp") { e.preventDefault(); window.scrollBy({ top: e.key === "PageUp" ? -page() : page() }); return; }
    if ((e.key === "Home" || e.key === "End") && !value) { e.preventDefault(); window.scrollTo({ top: e.key === "Home" ? 0 : document.documentElement.scrollHeight }); }
  };
  const under = caret.at < value.length ? value[caret.at] : ghost ? ghost[0] : "";
  const ranged = caret.at !== caret.end;
  const fieldStyle = { "--at": caret.at, "--len": value.length, "--scroll": `${caret.scroll}px` } as React.CSSProperties;
  const stopped = phase !== "running";

  // ── What is beyond the wall ───────────────────────────────────────────────────────────────────────────────────────────────
  const count = tally(entries);
  const used = (authority: string) => entries.filter((e) => e.t === "net" && e.event === "accept" && e.authority === authority).length;
  const lastNet = [...entries].reverse().find((e): e is Net => e.t === "net");
  const shown = blocks.filter((b) => !(b.file && b.first && deleted.has(b.file)));
  const toRecord = () => {
    const el = session.current?.querySelector<HTMLElement>('[data-block="6"]');
    if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top + 1, behavior: instant });
  };

  return (
    <RunProvider value={api}>
      <div className="run" data-phase={phase} hidden={room === "cockpit"}>
        <a className="skip" href="#session">Skip to the page</a>

        <div className="inside">
          <main id="session" className="session" tabIndex={-1} ref={session} aria-live="polite">
            {shown.map((b) => {
              const Head = b.id === 0 ? "p" : "h2";
              return (
                <section key={b.id} className="block" data-block={b.id} data-first={b.first ? "" : undefined} data-file={b.file} data-narrow={b.narrow ? "" : undefined} aria-labelledby={`cmd-${b.id}`}>
                  <div className="block-head">
                    <Head className="block-title" id={`cmd-${b.id}`}>
                      {b.id === 0 ? <><span className="you" aria-hidden="true" /><span className="block-cmd">You are in a sandbox. Look around; everything you do here is written down.</span></> : <><Chevron /><span className="block-cmd">{b.cmd}</span></>}
                    </Head>
                    <span className="block-meta">
                      {b.status ? <span className="refused">{b.status}</span> : null}
                      {b.exit ? <span className="exit">exit {b.exit}</span> : null}
                      {b.at ? <Stamp at={b.at} /> : null}
                    </span>
                  </div>
                  <div className="block-out">{b.out}</div>
                </section>
              );
            })}
            <footer className="foot">
              <p>Bailey M. Jones. Dallas–Fort Worth, Texas.</p>
              <p>No cookies and no storage. Every load of this page is a new run.</p>
              <p><button type="button" className="cmd" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>Switch to {theme === "dark" ? "light" : "dark"}</button></p>
            </footer>
          </main>

          {/* A landmark, so nothing on the page sits outside one, named with the prompt's label. */}
          <div className="dock" ref={dock} role="region" aria-label="Request">
            <div className="dock-row">
              <form className="prompt" data-focused={focused ? "" : undefined} onSubmit={(e) => { e.preventDefault(); run(value); write(""); }} onClick={() => input.current?.focus()}>
                <span className="host" aria-hidden="true">visitor</span>
                <Chevron />
                <span className="field" style={fieldStyle}>
                  <input
                    ref={input} id="prompt" type="text" value={value} maxLength={120} disabled={stopped}
                    aria-label="Request" aria-describedby="prompt-help"
                    autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go"
                    onChange={(e) => { setValue(e.target.value); cycle.current = null; recall.current.at = -1; sync(); }}
                    onKeyDown={onKeyDown} onKeyUp={sync} onSelect={sync} onScroll={sync}
                    onFocus={() => { setFocused(true); sync(); }} onBlur={() => setFocused(false)}
                  />
                  {ghost ? <span className="ghost" aria-hidden="true">{ghost}<kbd data-kbd-hint="">Tab</kbd></span> : null}
                  {!value ? <span className="hint" aria-hidden="true"><span className="wide">type a request, or just read</span><span className="narrow">type a request</span></span> : null}
                  {ranged || stopped ? null : <span key={beat} className="cursor" aria-hidden="true">{under}</span>}
                </span>
                <span className="sr" id="prompt-help">Requests: help, now, work, writing, contact, cockpit, list, open, mail, record, exit. Tab completes. The up and down arrows recall earlier ones.</span>
              </form>
              <div className="keys" role="group" aria-label="Run a command">
                {DOCK.map((c) => <button key={c} type="button" className="key" disabled={stopped} onClick={() => run(c)}>{c}</button>)}
              </div>
            </div>
            {/* On a narrow window the wall lies under the prompt, and what is beyond it is one line: the count so far. */}
            <div className="strip">
              <span className="hwall" aria-hidden="true"><span className="hwall-seg" /><span className="hwall-gap"><span key={lastNet?.id ?? 0} className="bar" data-event={lastNet?.event} /></span><span className="hwall-seg hwall-rest" /></span>
              <button type="button" className="strip-btn" disabled={stopped} onClick={toRecord}>
                <span className="strip-n"><span>read {count.read} of {FILES.length}</span><span>{count.allowed} allowed</span><span className={count.denied ? "refused" : undefined}>{count.denied} denied</span></span>
                <span className="strip-go">record</span>
              </button>
            </div>
          </div>
        </div>

        <div className="wall" ref={wall} aria-hidden="true">
          <span className="wall-seg wall-top" />
          <span className="wall-gap"><span key={lastNet?.id ?? 0} className="bar" data-event={lastNet?.event} /><span className="bridge" /></span>
          <span className="wall-seg wall-rest" />
        </div>

        <aside className="rail" aria-label="The way out, and the record so far">
          <div className="way">
            <h2 className="rail-label" id="way-label">The one way out</h2>
            <p className="way-root" data-hot={hot ? "" : undefined}><span className="way-name">proxy</span><span className="way-what">checks the list, holds the key</span></p>
            <ul className="way-tree" aria-labelledby="way-label">
              {HOSTS.map((h) => {
                const n = used(h.authority);
                return (
                  <li key={h.key} data-hot={hot === h.key ? "" : undefined}>
                    <a className="way-host" href={h.href} target="_blank" rel="noreferrer" onClick={() => api.egress(h)} onAuxClick={(e) => { if (e.button === 1) api.egress(h); }}>{h.authority}<span className="sr"> (opens in a new tab)</span></a>
                    <span className="n" key={n} data-n={n}><span className="sr">allowed </span>{n}</span>
                  </li>
                );
              })}
              <li data-hot={hot === "mail" ? "" : undefined}>
                <button type="button" className="way-host" onClick={() => api.mail()}>mail</button>
                <span className="way-key">key added here</span>
                <span className="n" key={used("mail")} data-n={used("mail")}><span className="sr">allowed </span>{used("mail")}</span>
              </li>
            </ul>
            <p className="way-else"><span>anything else</span><span className="way-no" data-n={count.denied}>refused <span className="n" key={count.denied} data-n={count.denied}>{count.denied}</span></span></p>
          </div>

          <div className="written">
            <h2 className="rail-label">Written down</h2>
            <ol className="log" ref={log}>
              {entries.slice(-rows).map((e, i) => (
                <li key={entries.length - Math.min(rows, entries.length) + i} data-kind={e.t === "net" ? e.event : e.t}>
                  <span className="log-id">{e.t === "net" ? e.id : ""}</span>
                  <span className="log-ev">{e.t === "net" ? e.event : e.t === "read" ? "read" : e.state}</span>
                  <span className="log-what">{e.t === "net" ? (e.kind === "mail" ? "mail, key added" : e.authority) : e.t === "read" ? (e.file === "work" ? "work/" : e.file) : e.text}</span>
                  <span className="log-st">{e.t === "net" && e.status ? e.status : ""}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="sofar-rail">
            <h2 className="rail-label">{phase === "gone" ? "The record" : "The record so far"}</h2>
            <RecordLines className="rec-rail" ended={phase === "gone"} />
          </div>
        </aside>

        {erasing ? <div className="eraser" data-what={erasing} aria-hidden="true" /> : null}
        <StatusLine className="sr" sendId={saidN}>{said}</StatusLine>
      </div>
      {/* The other room. It comes after the sandbox in the document, so the sandbox's skip link stays the first thing on the page. */}
      {opened ? <Cockpit bridge={bridge} /> : null}
      {erasing === "all" && room === "cockpit" ? <div className="eraser" data-what="all" aria-hidden="true" /> : null}
    </RunProvider>
  );
}
