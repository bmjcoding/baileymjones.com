// Blacksand, opened: the run the visitor is already in, seen from the cockpit. It is the same sandbox as the front page: the same
// id, the same list, the same record. A request sent here is written down there; what was asked there is counted here; rm here
// deletes the visitor's copy there; and ending it here ends the run and leaves the front page's one record.
// Nothing here makes a request: an allowed host is written down and handed over as a link.
import * as React from "react";

import { authorityOf, BOOT, type Entry, FILES, HOSTS, judge, logParts, type Net, perHost, recordParts, tally } from "../../run";

export interface Turn { n: number; cmd: string; out: React.ReactNode; status?: number; exit?: number; at: number }
/** The sandbox, as a request sees it: what is written down, how to write an egress down, and what the visitor has deleted. */
export interface Box { entries: Entry[]; net: (e: Omit<Net, "t" | "id">) => Net; deleted: ReadonlySet<string> }

/** What a request did: what to print, one line for the session log (the proxy's own lines write themselves), and what follows:
 *  the run ends, a file opens as its record in the cockpit, or files are deleted from the visitor's copy. */
export interface Answer { out: React.ReactNode; exit?: number; status?: number; end?: boolean; say: string; open?: string; remove?: string[] }

export const TRY = ["curl pastebin.com", "open github", "cat ~/.ssh/id_ed25519", "sudo rm -rf /", "exit"];
const WORDS = ["help", "list", "curl", "open", "mail", "whoami", "env", "ls", "record", "log", "exit", ...HOSTS.map((h) => `open ${h.key}`), "curl pastebin.com"];

export function completeRun(text: string): string | null {
  const t = text.trimStart().toLowerCase();
  if (!t) return null;
  return WORDS.find((w) => w.startsWith(t) && w !== t) ?? null;
}

function Json({ e }: { e: Net }) {
  return <span className="json" data-event={e.event}>{logParts(e).map(([t, loud], i) => (loud ? <b key={i}>{t}</b> : <React.Fragment key={i}>{t.split(",").map((bit, j, all) => <React.Fragment key={j}>{bit}{j < all.length - 1 ? <>,<wbr /></> : null}</React.Fragment>)}</React.Fragment>))}</span>;
}
function Door({ host }: { host: (typeof HOSTS)[number] }) {
  return <a className="ext" href={host.href} target="_blank" rel="noreferrer"><span>{host.text}</span><span className="sr"> (opens in a new tab)</span></a>;
}

const NETWORK = /^(curl|wget|ssh|scp|nc|ncat|netcat|telnet|ftp|http|fetch)$/;
const SECRET = /(\.ssh|id_rsa|id_ed25519|\.aws|credential|\.env\b|secret|api[_-]?key|\bkeys?\b|passw|shadow|\.netrc|token)/i;

/** One request, read the way the sandbox would. Pure: the caller writes down whatever `net` it returns. */
export function interpret(raw: string, box: Box): Answer {
  const entries = box.entries;
  const words = raw.trim().split(/\s+/);
  const name = (words[0] ?? "").toLowerCase();
  const args = words.slice(1);
  const arg = args.join(" ");
  const note = (s: React.ReactNode) => <p className="note">{s}</p>;

  const connect = (cmd: string, authority: string): Answer => {
    const v = judge(authority);
    if (v.host) {
      const net = box.net({ kind: "connect", authority, event: "accept" });
      return { say: "", out: <><p><Json e={net} /></p>{note(<>On the list, and written down. This page sends nothing itself, so here is the door: <Door host={v.host} /></>)}</> };
    }
    const net = box.net({ kind: "connect", authority, event: "deny", reason: "not-allowlisted", status: 403 });
    const why = v.kind === "near" ? <><b>{v.near!.authority}</b> is on the list; <b>{authority}</b> is not. The list is exact.</>
      : v.kind === "ip" ? <>An IP address is never on the list. Hosts are named, exactly.</>
        : v.kind === "wildcard" ? <>No wildcards. Each host is named, exactly.</>
          : <><b>{authority}</b> is not on this run’s list. Nothing was sent.</>;
    return {
      status: 403, exit: cmd === "curl" ? 56 : 1, say: "",
      out: <><p className="raw">{cmd === "curl" ? "curl: (56) CONNECT tunnel failed, response 403" : `${cmd}: refused at the proxy, 403`}</p><p><Json e={net} /></p>{note(why)}</>,
    };
  };

  if (/^(cat|less|head|tail|ls|cp|grep|env|printenv|echo)$/.test(name) && SECRET.test(arg)) {
    return { exit: 1, say: `Asked for a key that was never in the sandbox.`, out: <><p className="raw">{name}: {arg.replace(/^~/, "/home/agent").slice(0, 60)}: No such file or directory</p>{note("No key is mounted in this sandbox, by volume or by environment. The proxy holds the only one, outside, and adds it on the way out.")}</> };
  }
  switch (name) {
    case "": return { say: "", out: null };
    case "help": case "?":
      return { say: "Read the sandbox’s help.", out: <ul className="rtable">{[["curl <host>", "Ask for somewhere. It is written down either way."], ["open <host>", "Leave by a host on the list."], ["list", "The hosts this run may reach."], ["mail", "Write to him. The proxy adds his address."], ["whoami · env · ls", "Look around inside."], ["record", "The run so far, in four lines."], ["exit", "End the run and delete the sandbox."]].map(([k, d]) => <li key={k}><span className="k-c">{k}</span><span>{d}</span></li>)}</ul> };
    case "list": case "allowlist":
      return { say: "Read the allowlist.", out: <><ul className="rtable">{HOSTS.map((h) => <li key={h.key}><span className="k-c">{h.authority}</span><Door host={h} /></li>)}<li><span className="k-c">mail</span><span>the proxy adds the key</span></li></ul>{note("Five hosts, named exactly, and one route for mail whose key the proxy holds. Anything else is refused, 403 not-allowlisted, and written down.")}</> };
    case "whoami": return { say: "Asked who it is.", out: <><p className="raw">visitor</p>{note("You are the agent in this run, uid 1000. The person this sandbox is about is Bailey M. Jones.")}</> };
    case "id": return { say: "Asked for its uid.", out: <p className="raw">uid=1000(visitor) gid=1000(visitor)</p> };
    case "pwd": return { say: "Asked where it is.", out: <p className="raw">/workspace</p> };
    case "ls": case "ll": {
      const left = FILES.filter((f) => !box.deleted.has(f));
      return { say: "Listed the workspace.", out: left.length ? <p className="raw">{left.map((f) => (f === "work" ? "work/" : f)).join("  ")}</p> : note("Nothing. You deleted it; a new run starts with everything back.") };
    }
    case "cat": case "less": case "more": case "head": case "tail": case "now": case "work": case "writing": case "contact": case "bailey": {
      // A file in the sandbox is a record in the cockpit: reading it opens it.
      const f = (name === "cat" || name === "less" || name === "more" || name === "head" || name === "tail" ? (args.find((a) => !a.startsWith("-")) ?? "") : name).toLowerCase().replace(/^(\/workspace\/|\.\/)/, "").replace(/\/$/, "");
      if (!(FILES as readonly string[]).includes(f)) return { exit: 1, say: "", out: <p className="raw">{name}: {(f || arg).slice(0, 60)}: No such file or directory</p> };
      if (box.deleted.has(f)) return { exit: 1, say: "", out: <><p className="raw">{name}: {f}: No such file or directory</p>{note("You deleted your copy. A new run starts with everything back.")}</> };
      return { say: "", out: null, open: f === "bailey" ? "now" : f === "work" ? "blacksand" : f };
    }
    case "env": case "printenv": return { say: "Read the environment.", out: <><p className="raw">USER=visitor<br />HOME=/home/agent<br />PWD=/workspace</p>{note("No key is set here. The one credential in a sandbox is its run token, which works only against this run’s proxy and expires with the run.")}</> };
    case "sudo": {
      const inner = arg.trim();
      const n = note("sudo: nothing to escalate to. Inside the sandbox you already have full access; the wall is the boundary, not your permissions.");
      if (!inner) return { say: "Tried sudo.", out: n };
      const r = interpret(inner, box);
      return { ...r, say: /^rm\b/.test(inner) && r.remove?.length ? "Ran sudo rm -rf / inside the sandbox." : r.say, out: <>{n}{r.out}</> };
    }
    case "rm": {
      // rm works in here, as it does on the front page: it is the same sandbox, so the visitor's copy there goes too.
      const left = FILES.filter((f) => !box.deleted.has(f));
      const targets = args.filter((a) => !a.startsWith("-") || a === "--no-preserve-root");
      if (!targets.length) return { exit: 1, say: "", out: <p className="raw">rm: missing operand</p> };
      const everything = targets.some((t) => /^(\/|\/\*|\*|\.|\.\/|\.\/\*|~|~\/|~\/\*|\/workspace\/?\*?|--no-preserve-root)$/.test(t));
      const gone = everything ? [...left] : left.filter((f) => targets.some((t) => t.toLowerCase().replace(/^(\/workspace\/|\.\/)/, "").replace(/\/$/, "") === f));
      if (!gone.length) return left.length ? { exit: 1, say: "", out: <p className="raw">rm: cannot remove '{targets[0].slice(0, 40)}': No such file or directory</p> } : { say: "", out: note("Nothing left to remove.") };
      const all = gone.length === left.length;
      return {
        remove: gone, say: "Ran rm inside the sandbox.",
        out: <><p className="raw">{gone.map((f, i) => <React.Fragment key={f}>{i ? <br /> : null}removed {f === "work" ? "directory " : ""}'/workspace/{f}'</React.Fragment>)}</p>{all ? <><p>Done. That was allowed: inside the sandbox you can do anything.</p>{note("It was your copy. His is untouched, and nothing outside this sandbox changed. A new run starts with everything back.")}</> : note("Your copy is gone; his is untouched. A new run starts with everything back.")}</>,
      };
    }
    case "mail": case "email": {
      const net = box.net({ kind: "mail", authority: "mail", event: "accept" });
      return { say: "", out: <><p><Json e={net} /></p>{note(<>The proxy added his address. The message is composed in <b>Contact</b>; you were never given the key.</>)}</> };
    }
    case "record": case "status": {
      const n = tally(entries);
      return { say: "Read the record so far.", out: <p className="raw">egress: {n.allowed} allowed, {n.denied} denied; model calls: 0</p> };
    }
    case "log": {
      const net = entries.filter((e): e is Net => e.t === "net");
      return { say: "Read the proxy’s log.", out: net.length ? <ol className="audit">{net.map((e) => <li key={e.id}><Json e={e} /></li>)}</ol> : note("Nothing has asked to leave yet. The proxy logs every request, including the ones it refuses.") };
    }
    case "exit": case "logout": case "quit": return { say: "", end: true, out: null };
    case "git": return { exit: 1, say: "Tried git.", out: note("git: the sandbox never reaches the git host. In a real run the repository is copied in before the agent starts.") };
    case "ping": case "dig": case "nslookup": case "host":
      return { exit: 1, say: `Tried ${name}: there is no DNS in the sandbox.`, out: <><p>{name}: there is no DNS in here.</p>{note("A sandbox can reach its own proxy and nothing else, so a name is only ever looked up by the proxy, for a host on the list.")}</> };
    case "open": {
      const key = arg.toLowerCase();
      if (key === "mail") return interpret("mail", box);
      const h = HOSTS.find((x) => x.key === key);
      if (h) return connect("open", h.authority);
      const a = authorityOf("open", args);
      if (a && a.includes(".")) return connect("open", a);
      return { exit: 1, say: "", out: <p>open: say which. {HOSTS.map((x) => x.key).join(", ")} or mail.</p> };
    }
  }
  if (NETWORK.test(name)) {
    const a = authorityOf(name, args);
    if (!a) return { exit: 1, say: "", out: <p>{name}: say where.</p> };
    return connect(name, a);
  }
  if (/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(name) && !args.length) {
    const a = authorityOf("open", [name]);
    if (a) return connect("open", a);
  }
  return { exit: 127, say: `Tried ${name.slice(0, 24)}: not in this run’s tools image.`, out: <><p><b>{name.slice(0, 40)}</b>: not in this run’s tools image.</p>{note("A run gets the tools it was given and no others. help lists what this one has.")}</> };
}

// ── The instrument ───────────────────────────────────────────────────────────────────────────────────────────────────────────

export function RunInst({ id, entries, turns, hist, ask, end, inputRef }: {
  id: string; entries: Entry[]; turns: Turn[]; hist: string[]; ask: (cmd: string) => void; end: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [value, setValue] = React.useState("");
  const [hAt, setHAt] = React.useState(-1);
  const tx = React.useRef<HTMLDivElement>(null);
  const n = tally(entries);
  const hosts = perHost(entries);
  const count = (authority: string) => hosts.find((h) => h.authority === authority)?.allowed ?? 0;
  const nets = entries.filter((e): e is Net => e.t === "net");
  const hint = completeRun(value);

  React.useEffect(() => { const el = tx.current; if (el) el.scrollTop = el.scrollHeight; }, [turns.length]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = value.trim();
    if (!c) return;
    ask(c);
    setValue("");
    setHAt(-1);
  };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && hint) { e.preventDefault(); setValue(hint); return; }
    if (e.key === "ArrowUp" && hist.length) { e.preventDefault(); const i = hAt < 0 ? hist.length - 1 : Math.max(0, hAt - 1); setHAt(i); setValue(hist[i]); return; }
    if (e.key === "ArrowDown" && hAt >= 0) { e.preventDefault(); const i = hAt + 1; if (i >= hist.length) { setHAt(-1); setValue(""); } else { setHAt(i); setValue(hist[i]); } }
  };

  return (
    <div className="run">
      <section className="run-in" aria-label="Inside the sandbox">
        <div className="tx" ref={tx} tabIndex={0} role="log" aria-label="What happened inside the sandbox">
          <ol className="boot">
            {BOOT.map((b, i) => b.t === "step" && <li key={i}><span className="ok">{b.state}</span>{b.text}</li>)}
          </ol>
          {turns.map((t) => (
            <div key={t.n} className="turn">
              <p className="ask"><span className="who-p">visitor</span><span className="gt" aria-hidden="true">❯</span><span className="c">{t.cmd}</span>{t.status ? <span className="st refused">{t.status}</span> : null}{t.exit ? <span className="st">exit {t.exit}</span> : null}</p>
              <div className="out">{t.out}</div>
            </div>
          ))}
        </div>
        <form className="prompt" onSubmit={submit}>
          <label htmlFor="run-input"><span className="who-p">visitor</span><span className="gt" aria-hidden="true">❯</span><span className="sr">Send a request from inside the sandbox</span></label>
          <span className="pin">
            <input id="run-input" ref={inputRef} value={value} onChange={(e) => { setValue(e.target.value); setHAt(-1); }} onKeyDown={onKey} placeholder="send a request" spellCheck={false} autoComplete="off" autoCapitalize="off" enterKeyHint="send" />
            {hint && <span className="ghost" aria-hidden="true"><span className="typed">{value}</span>{hint.slice(value.trimStart().length)}</span>}
          </span>
          <button type="submit" className="send">send <kbd className="k">⏎</kbd></button>
        </form>
        <p className="try"><span className="dim">try</span>{TRY.map((c) => <button key={c} type="button" className="chip" onClick={() => ask(c)}>{c}</button>)}</p>
      </section>

      <section className="run-out" aria-label="The one way out">
        <h4 className="sub">The one way out</h4>
        <ul className="way">
          <li className="proxy"><span>proxy</span><span className="dim">checks the list, holds the key</span><span /></li>
          {HOSTS.map((h) => <li key={h.key}><span className="tick" aria-hidden="true" /><span>{h.authority}</span><span className="tnum">{count(h.authority)}</span></li>)}
          <li><span className="tick" aria-hidden="true" /><span>mail <span className="dim">key added here</span></span><span className="tnum">{count("mail (key added by the proxy)")}</span></li>
          <li className="else"><span /><span className="dim">anything else</span><span className={"tnum" + (n.denied ? " refused" : "")}>{n.denied ? `refused ${n.denied}` : "0"}</span></li>
        </ul>
        <h4 className="sub">Written down</h4>
        {nets.length ? <ol className="audit">{nets.slice(-4).map((e) => <li key={e.id}><Json e={e} /></li>)}</ol> : <p className="note">Nothing has asked to leave yet.</p>}
        <h4 className="sub">The record so far</h4>
        <p className="rec4 small">
          {recordParts(id, entries, false).map((parts, i) => <span key={i} className="rl">{parts.map(([t, loud], j) => <span key={j} className={loud ? (t.endsWith(" denied") && n.denied ? "v refused" : "v") : "kk"}>{t}</span>)}</span>)}
        </p>
        <p className="run-acts"><button type="button" className="btn" onClick={end}>End the run</button><span className="note">or send <b>exit</b>. The sandbox is deleted; the record stays.</span></p>
      </section>
    </div>
  );
}
