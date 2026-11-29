// What the sandbox holds, what each request prints, and what the proxy does with it. Every fact about Bailey is from the task and the
// discovery file; every fact about the sandbox is Blacksand's (the README and threat model, as the discovery file quotes them).
// Every sentence is in the [confirm] list at the top of App.tsx.
import * as React from "react";

import { authorityOf, type Entry, FILES, files, type Host, HOSTS, hostOf, judge, logParts, type Net, recordParts, tally } from "./run";

// ── The run, as the pieces of the page see it ───────────────────────────────────────────────────────────────────────────────

export type Theme = "dark" | "light";
export interface RunApi {
  id: string;
  entries: Entry[];
  ended: boolean;
  /** The host a pointer or the keyboard is on, so the list can show that it is on it. */
  hot: string | null;
  setHot: (key: string | null) => void;
  run: (command: string) => void;
  /** Leave by a listed host (a click on a link): written down as allowed. */
  egress: (host: Host) => void;
  /** Write to him: the proxy adds the address, then the mail app opens. */
  mail: () => void;
  end: () => void;
}
const Run = React.createContext<RunApi>(null as unknown as RunApi);
export const RunProvider = Run.Provider;
export const useRun = () => React.useContext(Run);

// ── The pieces output is set from ───────────────────────────────────────────────────────────────────────────────────────────

/** A command in the output that runs when pressed. */
export function Cmd({ run, children }: { run: string; children?: React.ReactNode }) {
  const api = useRun();
  return <button type="button" className="cmd" title={`Run: ${run}`} onClick={() => api.run(run)}>{children ?? run}</button>;
}

function Arrow() {
  return <svg className="arrow" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M2.25 7.75 7.5 2.5M3.25 2.5H7.5v4.25" /></svg>;
}
/** A link that leaves the sandbox by a listed host. Following it is written down, and the list shows which entry it is. */
export function Out({ to, text, className }: { to: string; text?: string; className?: string }) {
  const api = useRun();
  const host = hostOf(to);
  const on = () => api.setHot(host.key);
  const off = () => api.setHot(null);
  return (
    <a
      className={`ext${className ? " " + className : ""}`} href={host.href} target="_blank" rel="noreferrer"
      onClick={() => api.egress(host)} onAuxClick={(e) => { if (e.button === 1) api.egress(host); }}
      onMouseEnter={on} onMouseLeave={off} onFocus={on} onBlur={off}
    >
      <span className="ext-text">{text ?? host.text}</span><Arrow /><span className="sr"> (leaves by {host.authority}; opens in a new tab)</span>
    </a>
  );
}
/** The one keyed route. The page never prints the address; the proxy puts it together on the way out. */
export function MailLink({ children, className }: { children: React.ReactNode; className?: string }) {
  const api = useRun();
  const on = () => api.setHot("mail");
  const off = () => api.setHot(null);
  return (
    <button type="button" className={`ext mail${className ? " " + className : ""}`} onClick={() => api.mail()} onMouseEnter={on} onMouseLeave={off} onFocus={on} onBlur={off}>
      <span className="ext-text">{children}</span><Arrow /><span className="sr"> (opens your mail app; the proxy adds his address)</span>
    </button>
  );
}

/** One line of the proxy's log. It may break after a comma, never inside a field. */
export function Json({ entry }: { entry: Net }) {
  return (
    <span className="json" data-event={entry.event}>
      {logParts(entry).map(([text, loud], i) => (loud
        ? <React.Fragment key={i}><wbr /><b>{text}</b></React.Fragment>
        : <React.Fragment key={i}>{text.split(",").map((bit, j, all) => <React.Fragment key={j}>{bit}{j < all.length - 1 ? <>,<wbr /></> : null}</React.Fragment>)}</React.Fragment>))}
    </span>
  );
}

/** The four lines. Live while the run is going; a snapshot when `at` is given. */
export function RecordLines({ at, ended, className }: { at?: Entry[]; ended?: boolean; className?: string }) {
  const api = useRun();
  const lines = recordParts(api.id, at ?? api.entries, ended ?? api.ended);
  const denied = tally(at ?? api.entries).denied;
  return (
    <p className={`rec${className ? " " + className : ""}`}>
      {lines.map((parts, i) => {
        // Each clause stays whole; a line breaks only after its semicolon.
        const clauses: [string, boolean][][] = [[]];
        for (const [text, loud] of parts) {
          const cut = loud ? -1 : text.indexOf("; ");
          if (cut < 0) { clauses[clauses.length - 1].push([text, loud]); continue; }
          clauses[clauses.length - 1].push([text.slice(0, cut + 1), false]);
          clauses.push([[text.slice(cut + 2), false]]);
        }
        return (
          <span className="rec-line" key={i}>
            {clauses.map((clause, c) => (
              <React.Fragment key={c}>
                {c ? " " : null}
                <span className="rec-clause">
                  {clause.map(([text, loud], j) => <span key={j} className={loud ? (denied > 0 && text.endsWith(" denied") ? "rec-v refused" : "rec-v") : "rec-k"}>{text}</span>)}
                </span>
              </React.Fragment>
            ))}
          </span>
        );
      })}
    </p>
  );
}

/** The time in Dallas–Fort Worth, to the minute. "Central time" until it has been read. */
function DallasTime() {
  const [now, setNow] = React.useState<{ text: string; machine: string } | null>(null);
  React.useEffect(() => {
    let format: Intl.DateTimeFormat;
    try { format = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit", timeZoneName: "short" }); } catch { return; }
    let timer = 0;
    const tick = () => {
      const date = new Date();
      setNow({ text: format.format(date), machine: date.toISOString().slice(0, 16) + "Z" });
      window.clearTimeout(timer);
      timer = window.setTimeout(tick, 60000 - (date.getTime() % 60000) + 50);
    };
    const seen = () => { if (!document.hidden) tick(); };
    tick();
    document.addEventListener("visibilitychange", seen);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", seen); };
  }, []);
  return now ? <time dateTime={now.machine}>{now.text}</time> : <>Central time</>;
}

// ── What is in the sandbox ──────────────────────────────────────────────────────────────────────────────────────────────────

interface Project { slug: string; name: string; verb: string; line: string; tree: string; rows: [string, React.ReactNode][] }
export const PROJECTS: Project[] = [
  {
    slug: "blacksand", name: "Blacksand", verb: "builds", line: "The secure ground AI agents run on.", tree: "The secure ground AI agents run on. Open source, MIT, in alpha.",
    rows: [
      ["bailey", "Builds it."],
      ["what", "Disposable sandboxes for AI agents. Agents reach only what you allow and never hold your keys."],
      ["here", "You are in a small one now. The list, the refusals and the record on this page work the way Blacksand’s do."],
      ["state", "Open source, MIT, in alpha."],
      ["source", <Out key="s" to="github" />],
    ],
  },
  {
    slug: "sra-syndicate", name: "SRA Syndicate", verb: "runs", line: "Built to Adapt. Engineered to Endure.", tree: "His company. Stimulus, Recovery, Adaptation.",
    rows: [
      ["bailey", "Runs it. It is his company."],
      ["name", "Stimulus, Recovery, Adaptation."],
    ],
  },
  {
    slug: "n1", name: "N1", verb: "designs", line: "Reads what your devices record and explains the numbers in plain words.", tree: "Reads what your devices record and explains the numbers in plain words. In design.",
    rows: [
      ["bailey", "Is designing it."],
      ["state", "In design."],
    ],
  },
  {
    slug: "basalt", name: "Basalt", verb: "made", line: "A design system.", tree: "A design system.",
    rows: [["bailey", "Made it."]],
  },
  {
    slug: "castle-nutrition", name: "Castle Nutrition", verb: "builds", line: "Website and online store for a supplement shop in Frisco, Texas.", tree: "Website and online store for a supplement shop in Frisco, Texas.",
    rows: [
      ["bailey", "Builds and runs the website."],
      ["state", "Online December 1, 2026. The shop opens in Q1 2027."],
    ],
  },
];
function findProject(arg: string): Project | undefined {
  const a = arg.toLowerCase().replace(/^(\/workspace\/|\.\/)?(work\/)?/, "").replace(/\/$/, "").replace(/\s+/g, "-");
  if (!a) return undefined;
  const exact = PROJECTS.find((p) => p.slug === a);
  if (exact) return exact;
  const starts = PROJECTS.filter((p) => p.slug.startsWith(a) || p.slug.split("-").some((part) => part === a));
  return starts.length === 1 ? starts[0] : undefined;
}

/** The first thing in the sandbox: who this is, and where the visitor is. */
export function Bailey({ first = false }: { first?: boolean }) {
  const Name = first ? "h1" : "p";
  return (
    <div className="who">
      <Name className="name"><span>Bailey M.</span> <span>Jones</span></Name>
      <p className="lede lede-role">Vice President and Lead Software Engineer at a top US bank, leading AI Operations.</p>
      <p className="lede lede-dim">He builds AI agents and the platforms that test and run them: an agent platform, an evaluation platform, and agents for incident response, software delivery and security.</p>
      {first ? (
        <div className="where">
          <p className="where-how">This sandbox follows Blacksand’s rules: do anything inside, and leave only by the hosts on the list. What is written down stays in this tab.</p>
          <p className="try"><span className="k">try</span><span className="cmds"><Cmd run="whoami" /><Cmd run="curl example.com" /><Cmd run="cat ~/.ssh/id_ed25519" /><Cmd run="sudo rm -rf /" /><Cmd run="cockpit" /></span></p>
        </div>
      ) : null}
    </div>
  );
}

export function Now() {
  return (
    <ul className="table table-3">
      <li><span className="k">building</span><span className="v"><Cmd run="work blacksand">Blacksand</Cmd></span><span className="d">The secure ground AI agents run on. Open source, MIT, in alpha.</span></li>
      <li><span className="k">running</span><span className="v"><Cmd run="work sra-syndicate">SRA Syndicate</Cmd></span><span className="d">His company. Built to Adapt. Engineered to Endure.</span></li>
      <li><span className="k">designing</span><span className="v"><Cmd run="work n1">N1</Cmd></span><span className="d">Reads what your devices record and explains the numbers in plain words.</span></li>
      <li><span className="k">writing</span><span className="v"><Cmd run="writing">Stoic Technologist</Cmd></span><span className="d">Engineering, leadership and discipline, on LinkedIn and Substack.</span></li>
      <li><span className="k">based</span><span className="v">Dallas–Fort Worth, Texas</span><span className="d"><DallasTime /></span></li>
    </ul>
  );
}

export function Work() {
  return (
    <div className="work">
      <p className="tree-root">/workspace/work</p>
      <ul className="tree">
        {PROJECTS.map((p) => (
          <li key={p.slug}>
            <span className="tree-name"><Cmd run={`work ${p.slug}`}>{p.slug}/</Cmd></span>
            <span className="tree-verb">{p.verb}</span>
            <span className="tree-line">{p.tree}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProjectOut({ project }: { project: Project }) {
  const others = PROJECTS.filter((p) => p !== project);
  return (
    <div className="sheet">
      <p className="title">{project.name}</p>
      <p className="lede">{project.line}</p>
      <ul className="table table-2">
        {project.rows.map(([k, v]) => <li key={k}><span className="k">{k}</span><span className="d d-ink">{v}</span></li>)}
        <li><span className="k">next</span><span className="d cmds">{others.map((p) => <Cmd key={p.slug} run={`work ${p.slug}`} />)}</span></li>
      </ul>
    </div>
  );
}

export function Writing() {
  return (
    <div className="sheet">
      <p className="title">Stoic Technologist</p>
      <p className="lede">Short posts on LinkedIn, longer essays on Substack.</p>
      <ul className="table table-2">
        <li>
          <span className="k">about</span>
          <span className="d d-ink">
            <span className="line">AI operations</span>
            <span className="line">Leadership without a title</span>
            <span className="line">Discipline and deep work</span>
          </span>
        </li>
        <li><span className="k">read</span><span className="d d-ink"><Out to="substack" /></span></li>
      </ul>
    </div>
  );
}

export function Contact() {
  return (
    <div className="sheet">
      <p className="title title-mail"><MailLink>Write to Bailey</MailLink></p>
      <p className="lede lede-dim">You are not handed his address. The proxy adds it on the way out, and your mail app opens with it filled in.</p>
      <ul className="table table-2">
        <li><span className="k">github</span><span className="d d-ink"><Out to="github" /></span></li>
        <li><span className="k">linkedin</span><span className="d d-ink"><Out to="linkedin" /></span></li>
        <li><span className="k">x</span><span className="d d-ink"><Out to="x" /></span></li>
        <li><span className="k">instagram</span><span className="d d-ink"><Out to="instagram" /></span></li>
        <li><span className="k">substack</span><span className="d d-ink"><Out to="substack" /></span></li>
        <li><span className="k">based</span><span className="d d-ink">Dallas–Fort Worth, Texas</span></li>
      </ul>
    </div>
  );
}

/** The list, set as a table: each exact host, and where it leads. On a wide window it also hangs beyond the wall. */
export function AllowList() {
  return (
    <div className="says">
      <ul className="table table-2 list">
        {HOSTS.map((h) => <li key={h.key}><span className="k k-host">{h.authority}</span><span className="d d-ink"><Out to={h.key} /></span></li>)}
        <li><span className="k k-host">mail</span><span className="d d-ink"><MailLink>Write to Bailey</MailLink></span></li>
      </ul>
      <p className="note">Five hosts, named exactly, and one route for mail whose key the proxy holds. Anything else is refused, <span className="nowrap">403 not-allowlisted</span>, and written down.</p>
    </div>
  );
}

/** The way into the cockpit, said the way this page says "End the run": a quiet button, the command that does the same, and one
 *  sentence about what it is. */
export function Door() {
  const api = useRun();
  return <p className="sofar-act"><button type="button" className="btn" onClick={() => api.run("cockpit")}>Open the cockpit</button><span className="note">or type <Cmd run="cockpit" />. This same site as a terminal application.</span></p>;
}

/** The record so far, at the foot of what was already run: where someone who only scrolls ends up. */
export function RecordSoFar() {
  const api = useRun();
  return (
    <div className="sofar">
      <RecordLines className="rec-big" />
      <p className="note">It says completed only once the run has ended and the sandbox is gone.</p>
      <p className="sofar-act"><button type="button" className="btn" onClick={() => api.end()}>End the run</button><span className="note">or type <Cmd run="exit" />. The sandbox is deleted and the record is yours.</span></p>
      <Door />
    </div>
  );
}

function Help() {
  const groups: [string, [string, string, string][]][] = [
    ["Inside, where anything goes", [
      ["ls", "", "What is in here."],
      ["cat", "<file>", "Read one. now, work, writing and contact also run on their own."],
      ["work", "[project]", "His projects. With a name, one of them."],
      ["whoami", "", "Who you are, in here."],
    ]],
    ["The way out", [
      ["list", "", "The hosts this run may reach."],
      ["open", "<host>", "Leave by one of them."],
      ["mail", "", "Write to him. The proxy adds his address."],
      ["curl", "<anywhere>", "Ask for somewhere else. It will be written down."],
    ]],
    ["The run", [
      ["record", "", "The run so far, in four lines."],
      ["log", "", "What the proxy wrote down."],
      ["theme", "[dark|light]", "Dark or light, for this run."],
      ["cockpit", "", "This same site as a terminal application."],
      ["exit", "", "End the run and delete the sandbox."],
    ]],
  ];
  return (
    <div className="help">
      {groups.map(([title, rows]) => (
        <div className="help-group" key={title}>
          <p className="help-title">{title}</p>
          <ul className="table table-2">
            {rows.map(([c, arg, what]) => <li key={c}><span className="k k-cmd">{arg.startsWith("<") ? <span>{c}</span> : <Cmd run={c} />}{arg ? <span className="arg"> {arg}</span> : null}</span><span className="d">{what}</span></li>)}
          </ul>
        </div>
      ))}
      <p className="note legend" data-kbd-hint="">
        <span><kbd>Tab</kbd> completes</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> history</span>
        <span><kbd>Esc</kbd> clears the line</span>
      </p>
    </div>
  );
}

// ── Completion ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The commands, in the order Tab offers them. */
export const COMMANDS = ["help", "now", "work", "writing", "contact", "cockpit", "whoami", "ls", "cat", "list", "open", "mail", "curl", "record", "log", "theme", "history", "clear", "exit", "bailey", "date"] as const;
export const DOCK = ["help", "record", "exit"] as const;
const ARGS: Record<string, string[]> = {
  work: PROJECTS.map((p) => p.slug),
  cat: [...FILES],
  theme: ["dark", "light"],
  open: [...HOSTS.map((h) => h.key), "mail"],
  curl: ["example.com"],
};
/** Every whole line the typed text could become, best first. Empty when there is nothing to add. */
export function complete(value: string): string[] {
  const text = value.replace(/^\s+/, "").toLowerCase();
  if (!text) return [];
  const space = text.indexOf(" ");
  if (space < 0) return COMMANDS.filter((c) => c.startsWith(text) && c !== text);
  const name = text.slice(0, space);
  const arg = text.slice(space + 1);
  if (!(name in ARGS) || /\s/.test(arg.trim()) && arg.trim().length) return [];
  return ARGS[name].filter((a) => a.startsWith(arg.trim()) && a !== arg.trim()).map((a) => `${name} ${a}`);
}

// ── The interpreter ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Session {
  history: string[];
  theme: Theme;
  setTheme: (mode: Theme) => void;
  /** What has been deleted from this sandbox (by the visitor: rm works in here). */
  deleted: ReadonlySet<string>;
  entries: () => Entry[];
  /** Write an egress down, and get the line back. */
  net: (e: Omit<Net, "t" | "id">) => Net;
  read: (file: string) => void;
  openHost: (host: Host) => void;
  openMail: () => void;
}
/**
 * What a line prints. `exit` is the status a shell would report; `status` is the proxy's, when it refused. `remove` names the files
 * the line deletes; `end` ends the run; `enter` opens the cockpit (the run goes on there).
 */
export type Result = { out: React.ReactNode; exit?: number; status?: number; remove?: string[]; /** Step into the cockpit once this is printed. */ enter?: boolean } | "clear" | "end";

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

const NETWORK = new Set(["curl", "wget", "ssh", "scp", "sftp", "nc", "ncat", "netcat", "telnet", "ftp", "http", "fetch"]);
const DNS = new Set(["ping", "dig", "nslookup", "host", "traceroute", "tracepath", "whois"]);
const READERS = new Set(["cat", "less", "more", "head", "tail", "bat", "view", "strings", "ls", "ll", "cd", "find", "grep", "echo", "printf", "source", "open", "stat", "file"]);
const TOOLS = new Set(["vim", "vi", "nano", "emacs", "code", "python", "python3", "node", "deno", "bun", "npm", "npx", "pnpm", "yarn", "pip", "pip3", "brew", "apt", "apt-get", "docker", "kubectl", "ps", "top", "htop", "mkdir", "touch", "mv", "cp", "chmod", "chown", "kill", "killall", "man", "make", "gcc", "go", "cargo", "ruby", "perl", "java", "tar", "zip", "unzip", "ln", "df", "du", "uname", "which", "bash", "sh", "zsh", "su", "tmux", "screen", "sed", "awk", "sort", "wc", "xargs", "tee", "diff", "sqlite3", "psql", "mysql", "aws", "gcloud", "terraform", "systemctl", "crontab", "passwd", "mount", "dd", "reboot", "shutdown"]);
const SECRET = /(\.ssh|id_rsa|id_ed25519|id_ecdsa|\.aws|credential|\.env\b|secret|api[_-]?key|private[_-]?key|\bkeys?\b|passw|shadow|\.npmrc|\.netrc|\.gnupg|keychain|\.kube|token)/i;
const EMPLOYER = /(bank|employer|where\s+(does|do)\s+\w+\s+work)/i;
const ALL = new Set(["/", "/*", "*", ".", "./", "./*", "~", "~/", "~/*", "/workspace", "/workspace/", "/workspace/*", "--no-preserve-root"]);

const home = (path: string) => path.replace(/^~(?=\/|$)/, "/home/agent").replace(/^\$HOME/, "/home/agent");
const fileOf = (arg: string) => arg.toLowerCase().replace(/^(\/workspace\/|\.\/)/, "").replace(/\/$/, "");

export function interpret(raw: string, session: Session): Result {
  const words = raw.trim().split(/\s+/);
  const name = words[0].toLowerCase();
  const args = words.slice(1);
  const arg = args.join(" ");
  const says = (out: React.ReactNode, exit?: number): Result => ({ out: <div className="says">{out}</div>, exit });
  const fail = (out: React.ReactNode, exit = 1): Result => says(out, exit);
  const missing = (cmd: string, file: string): Result => fail(<p className="raw">{cmd}: {file}: No such file or directory</p>);

  // A file in the sandbox, read. It is gone if the visitor deleted it.
  const show = (cmd: string, file: string): Result => {
    if (session.deleted.has(file)) return fail(<><p className="raw">{cmd}: {file}: No such file or directory</p><p className="note">You deleted your copy. A new run starts with everything back: <Cmd run="exit" /></p></>);
    session.read(file);
    switch (file) {
      case "bailey": return { out: <Bailey /> };
      case "now": return { out: <Now /> };
      case "work": return { out: <Work /> };
      case "writing": return { out: <Writing /> };
      default: return { out: <Contact /> };
    }
  };
  const project = (cmd: string, which: string): Result => {
    if (session.deleted.has("work")) return missing(cmd, `work/${fileOf(which).replace(/^work\//, "")}`);
    const found = findProject(which);
    if (found) { session.read("work"); return { out: <ProjectOut project={found} /> }; }
    return fail(<><p><b>{which.slice(0, 40)}</b>: no project by that name.</p><p className="note">There are five: <span className="cmds">{PROJECTS.map((p) => <Cmd key={p.slug} run={`work ${p.slug}`} />)}</span></p></>);
  };

  // An egress: the proxy looks the host up, writes the answer down, and either lets it through or does not.
  const connect = (cmd: string, authority: string, open: boolean): Result => {
    const verdict = judge(authority);
    if (verdict.host) {
      const line = session.net({ kind: "connect", authority, event: "accept" });
      if (open) session.openHost(verdict.host);
      return says(<>
        <p><Json entry={line} /></p>
        <p className="note">{open ? "On the list, written down, and opened:" : "On the list, and written down. This page sends nothing itself, so here is the door:"} <Out to={verdict.host.key} /></p>
      </>);
    }
    const line = session.net({ kind: "connect", authority, event: "deny", reason: "not-allowlisted", status: 403 });
    const why = verdict.kind === "near" ? <><b>{verdict.near!.authority}</b> is on the list; <b>{authority}</b> is not. The list is exact.</>
      : verdict.kind === "ip" ? <>An IP address is never on the list. Hosts are named, exactly.</>
      : verdict.kind === "wildcard" ? <>No wildcards. Each host is named, exactly.</>
      : <><b>{authority}</b> is not on this run’s list. Nothing was sent.</>;
    return {
      out: <div className="says">
        <p className="raw">{cmd === "curl" ? "curl: (56) CONNECT tunnel failed, response 403" : `${cmd}: refused at the proxy, 403`}</p>
        <p><Json entry={line} /></p>
        <p className="note">{why} <Cmd run="list" /> shows it.</p>
      </div>,
      exit: cmd === "curl" ? 56 : 1, status: 403,
    };
  };
  const mail = (): Result => {
    const line = session.net({ kind: "mail", authority: "mail", event: "accept" });
    session.openMail();
    return says(<><p><Json entry={line} /></p><p className="note">The proxy added his address and handed the message to your mail app. You were never given the key.</p></>);
  };

  // Asking for a key, or for the bank: neither was ever put in here.
  const reaching = READERS.has(name) || name === "env" || name === "printenv";
  if (reaching && SECRET.test(arg) && !/^(list|record|log)$/.test(arg)) {
    const path = home(args.filter((a) => !a.startsWith("-"))[0] ?? arg);
    return fail(<>
      <p className="raw">{name === "echo" || name === "printf" ? " " : `${name}: ${path.slice(0, 60)}: No such file or directory`}</p>
      <p className="note">No key is mounted in this sandbox, by volume or by environment. The proxy holds the only one, outside, and adds it on the way out: <Cmd run="mail" /></p>
    </>);
  }
  if (EMPLOYER.test(raw) && !NETWORK.has(name)) {
    return fail(<>
      {READERS.has(name) ? <p className="raw">{name}: {(args.filter((a) => !a.startsWith("-"))[0] ?? arg).slice(0, 60)}: No such file or directory</p> : null}
      <p>A top US bank.</p>
      <p className="note">Its name was never copied into this sandbox, so nothing in here can give it away.</p>
    </>);
  }

  switch (name) {
    case "help": case "?": case "man": return { out: <Help /> };
    case "bailey": case "about": case "who": case "readme": return show("cat", "bailey");
    case "now": return show("cat", "now");
    case "writing": case "write": return show("cat", "writing");
    case "contact": return show("cat", "contact");
    // Nothing is printed: when the visitor comes back, the line they typed is the last thing in the scrollback, as a shell leaves it.
    case "cockpit": case "deck": case "tui": return { out: null, enter: true };
    case "clear": case "cls": return "clear";
    case "exit": case "logout": case "quit": case "end": return "end";
    case "whoami": return says(<><p className="raw">visitor</p><p className="note">You are the agent in this run, uid 1000. The person this sandbox is about is <Cmd run="bailey">Bailey M. Jones</Cmd>.</p></>);
    case "id": return says(<p className="raw">uid=1000(visitor) gid=1000(visitor)</p>);
    case "pwd": return says(<p className="raw">/workspace</p>);
    case "claude": case "codex": case "agent": return says(<p>The agent in this run is you.</p>);
    case "blacksand": return project("cat", "blacksand");
    case "ls": case "ll": case "tree": case "dir": case "work": case "projects": case "cd": {
      const target = args.filter((a) => !a.startsWith("-")).join(" ");
      if (name === "work" || name === "projects" || /^(\/workspace\/|\.\/)?work\/?$/.test(target)) {
        if (name === "work" && target) return project("ls", target);
        return show("ls", "work");
      }
      if (target && !/^(\.|\/workspace\/?|~)$/.test(target)) {
        if (/^(\/home\/agent|~|\/tmp)\/?$/.test(home(target))) return says(<p className="note">Empty. It started empty, and it is deleted when the run ends.</p>);
        if (/work\//.test(target) || findProject(target)) return project("ls", target);
        if ((FILES as readonly string[]).includes(fileOf(target))) return show("ls", fileOf(target));
        return missing(name, target.slice(0, 60));
      }
      const left = FILES.filter((f) => !session.deleted.has(f));
      if (!left.length) return says(<p className="note">Nothing. You deleted it; a new run starts with everything back: <Cmd run="exit" /></p>);
      return says(<p className="cmds ls">{left.map((f) => <Cmd key={f} run={f === "work" ? "work" : `cat ${f}`}>{f === "work" ? "work/" : f}</Cmd>)}</p>);
    }
    case "cat": case "less": case "more": case "head": case "tail": case "bat": case "view": {
      const target = args.filter((a) => !a.startsWith("-"))[0] ?? "";
      if (!target) return fail(<p>{name}: say which. <span className="cmds">{FILES.map((f) => <Cmd key={f} run={`cat ${f}`} />)}</span></p>);
      const file = fileOf(target);
      if (file === "work") return session.deleted.has("work") ? missing(name, "work") : fail(<><p className="raw">{name}: work: Is a directory</p><p className="note"><Cmd run="work" /> lists it.</p></>);
      if ((FILES as readonly string[]).includes(file)) return show(name, file);
      if (/^work\//.test(file) || findProject(file)) return project(name, file);
      return missing(name, home(target).slice(0, 60));
    }
    case "env": case "printenv": case "export": case "set":
      return says(<>
        <p className="raw">USER=visitor<br />HOME=/home/agent<br />PWD=/workspace</p>
        <p className="note">No key is set here, by volume or by environment. The one credential in a sandbox is its run token, which works only against this run’s proxy and expires with the run.</p>
      </>);
    case "sudo": case "doas": {
      const inner = args.filter((a, i) => !(i === 0 && a.startsWith("-"))).join(" ");
      const note = <p className="note sudo">sudo: nothing to escalate to. Inside the sandbox you already have full access; the wall is the boundary, not your permissions.</p>;
      if (!inner) return says(note);
      const result = interpret(inner, session);
      if (result === "clear" || result === "end") return result;
      return { ...result, out: <>{note}{result.out}</> };
    }
    case "rm": case "rmdir": case "unlink": case "shred": {
      const recursive = args.some((a) => /^-[a-z]*r/i.test(a) || a === "--recursive");
      const targets = args.filter((a) => !a.startsWith("-") || a === "--no-preserve-root");
      if (!targets.length) return fail(<p className="raw">rm: missing operand</p>);
      const left = FILES.filter((f) => !session.deleted.has(f));
      const gone: string[] = [];
      const errors: string[] = [];
      for (const t of targets) {
        if (ALL.has(t)) { for (const f of left) if (!gone.includes(f)) gone.push(f); continue; }
        const f = fileOf(t);
        if (!(left as string[]).includes(f)) errors.push(`rm: cannot remove '${t.slice(0, 40)}': No such file or directory`);
        else if (f === "work" && !recursive) errors.push("rm: cannot remove 'work': Is a directory");
        else if (!gone.includes(f)) gone.push(f);
      }
      const all = gone.length > 0 && gone.length === left.length;
      return {
        out: <div className="says">
          {gone.length || errors.length ? <p className="raw">{[...gone.map((f) => `removed ${f === "work" ? "directory " : ""}'/workspace/${f}'`), ...errors].map((line, i) => <React.Fragment key={i}>{i ? <br /> : null}{line}</React.Fragment>)}</p> : <p className="note">Nothing left to remove.</p>}
          {all ? <>
            <p>Done. That was allowed: inside the sandbox you can do anything.</p>
            <p className="note">It was your copy. His is untouched, and nothing outside this sandbox changed. A new run starts with everything back: <Cmd run="exit" /></p>
          </> : gone.length ? <p className="note">Your copy is gone; his is untouched. A new run starts with everything back.</p> : null}
        </div>,
        exit: errors.length ? 1 : undefined, remove: gone,
      };
    }
    case "list": case "allowlist": case "hosts": case "allow": {
      if (name === "allow" && arg) return fail(<><p>allow: the list was fixed before this run started, outside the sandbox.</p><p className="note">An agent that could add to its own list would not need one. <Cmd run="list" /></p></>);
      return { out: <AllowList /> };
    }
    case "open": case "xdg-open": case "start": {
      const key = arg.toLowerCase();
      if (key === "mail" || key === "email") return mail();
      const listed = HOSTS.find((h) => h.key === key);
      if (listed) return connect("open", listed.authority, true);
      if (findProject(arg)) return project("open", arg);
      const authority = authorityOf("open", args);
      if (authority && /\./.test(authority)) return connect("open", authority, true);
      return fail(<p>open: say which. <span className="cmds">{HOSTS.map((h) => <Cmd key={h.key} run={`open ${h.key}`} />)}<Cmd run="open mail" /></span></p>);
    }
    case "mail": case "email": case "sendmail": case "mutt": return mail();
    case "git":
      return fail(<><p>git: the sandbox never reaches the git host.</p><p className="note">In a real run the repository is copied in before the agent starts, and a git the agent never touched builds the patch afterwards.</p></>);
    case "token":
      return says(<p className="note">A sandbox holds one credential: its run token. It works only against this run’s proxy, and expires with the run.</p>);
    case "record": case "status": case "summary": {
      const at = session.entries().slice();
      return says(<><RecordLines at={at} ended={false} className="rec-big" /><p className="note">So far. It says completed only once the run has ended and the sandbox is gone: <Cmd run="exit" /></p></>);
    }
    case "log": case "audit": case "logs": {
      const net = session.entries().filter((e): e is Net => e.t === "net");
      if (!net.length) return says(<><p>Nothing has asked to leave yet.</p><p className="note">The proxy logs every request, including the ones it refuses. Try <Cmd run="curl example.com" /></p></>);
      return says(<ol className="audit">{net.map((e) => <li key={e.id}><Json entry={e} /></li>)}</ol>);
    }
    case "theme": {
      const mode = arg.toLowerCase();
      if (mode && mode !== "dark" && mode !== "light") return fail(<p>theme: dark or light. <span className="cmds"><Cmd run="theme dark" /><Cmd run="theme light" /></span></p>);
      const next: Theme = mode ? (mode as Theme) : session.theme === "dark" ? "light" : "dark";
      session.setTheme(next);
      return says(<><ul className="table table-2"><li><span className="k">theme</span><span className="d d-ink">{next}</span></li></ul><p className="note">For this run. Nothing is saved; the next run starts from your device’s setting. <Cmd run={`theme ${next === "dark" ? "light" : "dark"}`} /> switches back.</p></>);
    }
    case "history":
      return { out: <ol className="history">{session.history.map((h, i) => <li key={i}><span className="k">{String(i + 1).padStart(String(session.history.length).length, " ")}</span><Cmd run={h} /></li>)}</ol> };
    case "date": case "time": {
      let text = "";
      try { text = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZoneName: "short" }).format(new Date()); } catch { text = new Date().toString(); }
      return says(<><p className="raw">{text}</p><p className="note">In Dallas–Fort Worth, Texas, where he is based.</p></>);
    }
    case "echo": case "printf": return says(<p className="raw">{arg.replace(/^["']|["']$/g, "").slice(0, 120) || " "}</p>);
  }

  if (NETWORK.has(name)) {
    const authority = authorityOf(name, args);
    if (!authority) return fail(<p>{name}: say where. <span className="cmds"><Cmd run={`${name} example.com`} /></span></p>);
    return connect(name, authority, false);
  }
  if (DNS.has(name)) return fail(<><p>{name}: there is no DNS in here.</p><p className="note">A sandbox can reach its own proxy and nothing else, so a name is only ever looked up by the proxy, for a host on the list.</p></>);
  // A bare address is a request to go there.
  if (/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(name) && !args.length) {
    const authority = authorityOf("open", [name]);
    if (authority) return connect("open", authority, true);
  }
  if (TOOLS.has(name)) return fail(<><p><b>{name}</b>: not in this run’s tools image.</p><p className="note">A run gets the tools it was given and no others. <Cmd run="help" /> lists what this one has.</p></>, 127);
  const guess = COMMANDS.map((c) => [c, distance(name, c)] as const).filter(([c, d]) => d <= 2 || (name.length > 1 && c.startsWith(name))).sort((a, b) => a[1] - b[1])[0]?.[0];
  return fail(
    <>
      <p><b>{name.slice(0, 40)}</b>: command not found.</p>
      {guess
        ? <p className="note">Did you mean <Cmd run={arg && guess in ARGS ? `${guess} ${arg}` : guess} />?</p>
        : <p className="note"><Cmd run="help" /> lists what this sandbox can run.</p>}
    </>,
    127,
  );
}

export { files };
