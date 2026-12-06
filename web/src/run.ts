// The run: what a visit is made of, and how it is written down. Nothing here touches the network or storage; a run lives in
// this tab's memory and ends with it.
//
// What is Blacksand's own (from the discovery file, which cites the product's source):
//   - the run id is 12 hex digits;
//   - the list is exact "host:port" entries: no wildcards, no IP literals;
//   - a refused connect is logged as {"kind":"connect","op":"connect","authority":…,"id":…,"event":"deny","reason":"not-allowlisted","status":403};
//   - an allowed connect as {"kind":"connect","op":"connect","authority":…,"address":…,"id":…,"event":"accept"};
//   - a run prints four lines: "run <id>: completed" / "agent <name> exited 0; patch: N files" /
//     "egress: N allowed, N denied; model calls: N" / "cleanup: verified-absent".
// What is this page's own, shaped after it:
//   - the second line says "read: N files" where the product says "patch: N files" (a visitor's work is reading, not a patch);
//   - the mail line, shaped like the product's model line (kind, op, destination, id, event);
//   - "running" and "pending" in the record while the run is still going.
// What p16-run adds, for the cockpit (the same run, seen from its other room):
//   - every entry carries the time it was written (`at`), so the cockpit’s session log can show the visit so far;
//   - a third kind of line, "relay": a request the cockpit made through the read-only relay. Its event, reason and status are the
//     relay’s own answer, so a refusal there is a real 403, and it counts in the record like any other egress.

export interface Host { key: string; authority: string; href: string; text: string }
/** The list. Each entry is one exact host and port; the link is where that host leads. */
export const HOSTS: Host[] = [
  { key: "github", authority: "github.com:443", href: "https://github.com/bmjcoding", text: "github.com/bmjcoding" },
  { key: "linkedin", authority: "www.linkedin.com:443", href: "https://www.linkedin.com/in/baileymjones-com/", text: "linkedin.com/in/baileymjones-com" },
  { key: "x", authority: "x.com:443", href: "https://x.com/bmjcoding", text: "x.com/bmjcoding" },
  { key: "instagram", authority: "www.instagram.com:443", href: "https://www.instagram.com/baileyjfit/", text: "instagram.com/baileyjfit" },
  { key: "substack", authority: "stoictechnologist.substack.com:443", href: "https://stoictechnologist.substack.com", text: "stoictechnologist.substack.com" },
];
export const hostOf = (key: string) => HOSTS.find((h) => h.key === key)!;
/** The one keyed route. The address is held here, in two parts, and is only ever put together on the way out. */
export const MAIL = { key: "mail", authority: "mail" };
const KEY = ["contact", "baileymjones.com"];
export const sealedAddress = () => `mailto:${KEY.join("@")}`;

/** What is in the sandbox to read. */
export const FILES = ["bailey", "now", "work", "writing", "contact"] as const;
export type FileName = (typeof FILES)[number];

export interface Net { t: "net"; id: number; kind: "connect" | "mail" | "relay"; authority: string; event: "accept" | "deny"; reason?: string; status?: number; /** A relay line: the path that was asked for. */ path?: string; at?: number }
export type Entry =
  | { t: "step"; state: "ok" | "start" | "task"; text: string; at?: number }
  | { t: "read"; file: string; at?: number }
  | Net;

/** The steps a run takes before the agent starts, in the product's own words for them. */
export const BOOT: Entry[] = [
  { t: "step", state: "ok", text: "preflight" },
  { t: "step", state: "ok", text: "proxy: 5 hosts, 1 route" },
  { t: "step", state: "ok", text: "sandbox: uid 1000, empty" },
  { t: "step", state: "ok", text: "tripwire: canary_reached false" },
  { t: "step", state: "start", text: "agent visitor" },
  { t: "step", state: "task", text: "find out who this is" },
];

export function newRunId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const tally = (entries: Entry[]) => ({
  allowed: entries.filter((e) => e.t === "net" && e.event === "accept").length,
  denied: entries.filter((e) => e.t === "net" && e.event === "deny").length,
  read: entries.filter((e) => e.t === "read").length,
});
export const files = (n: number) => `${n} ${n === 1 ? "file" : "files"}`;

/** One line of the proxy's log, as [text, loud] parts: the fields that say what happened are loud. */
export function logParts(e: Net): [string, boolean][] {
  if (e.kind === "relay") {
    const head: [string, boolean][] = [['{"kind":"relay","op":"get","path":', false], [`"/api/${e.path ?? e.authority}"`, true], [`,"id":${e.id},"event":`, false]];
    return e.event === "deny" ? [...head, ['"deny"', true], [",", false], [`"reason":"${e.reason}"`, true], [",", false], [`"status":${e.status}`, true], ["}", false]] : [...head, ['"accept"', true], ["}", false]];
  }
  if (e.kind === "mail") return [['{"kind":"mail","op":"mail.compose","destination":', false], ['"mailto:[key added by the proxy]"', true], [`,"id":${e.id},"event":`, false], ['"accept"', true], ["}", false]];
  if (e.event === "deny") return [['{"kind":"connect","op":"connect","authority":', false], [`"${e.authority}"`, true], [`,"id":${e.id},"event":`, false], ['"deny"', true], [",", false], [`"reason":"${e.reason}"`, true], [",", false], [`"status":${e.status}`, true], ["}", false]];
  return [['{"kind":"connect","op":"connect","authority":', false], [`"${e.authority}"`, true], [`,"address":"…","id":${e.id},"event":`, false], ['"accept"', true], ["}", false]];
}
export const logText = (e: Net) => logParts(e).map(([text]) => text).join("");

/** The four lines, as [text, loud] parts. While the run is going they say so; "completed" is printed only once it has ended. */
export function recordParts(id: string, entries: Entry[], ended: boolean): [string, boolean][][] {
  const n = tally(entries);
  return [
    [["run ", false], [id, true], [": ", false], [ended ? "completed" : "running", true]],
    [["agent ", false], ["visitor", true], [ended ? " exited " : " ", false], [ended ? "0" : "running", true], ["; read: ", false], [files(n.read), true]],
    [["egress: ", false], [`${n.allowed} allowed`, true], [", ", false], [`${n.denied} denied`, true], ["; model calls: ", false], ["0", true]],
    [["cleanup: ", false], [ended ? "verified-absent" : "pending", true]],
  ];
}

/** Each host that was asked for, with its counts, in the order it was first asked. */
export function perHost(entries: Entry[]): { authority: string; allowed: number; denied: number; reason?: string }[] {
  const rows: { authority: string; allowed: number; denied: number; reason?: string }[] = [];
  for (const e of entries) {
    if (e.t !== "net") continue;
    const name = e.kind === "mail" ? "mail (key added by the proxy)" : e.authority;
    let row = rows.find((r) => r.authority === name);
    if (!row) rows.push((row = { authority: name, allowed: 0, denied: 0 }));
    if (e.event === "accept") row.allowed += 1; else { row.denied += 1; row.reason = e.reason; }
  }
  return rows;
}

/** The record as plain text, for the clipboard. */
export function recordText(id: string, entries: Entry[]): string {
  const lines = recordParts(id, entries, true).map((parts) => parts.map(([text]) => text).join(""));
  const read = entries.filter((e) => e.t === "read").map((e) => (e as { file: string }).file);
  const hosts = perHost(entries);
  const net = entries.filter((e): e is Net => e.t === "net");
  const out = [...lines, ""];
  out.push(`read: ${read.length ? read.join(", ") : "nothing"}`);
  if (hosts.length) {
    out.push("", "hosts:");
    for (const h of hosts) out.push(`  ${h.authority}  ${[h.allowed ? `${h.allowed} allowed` : "", h.denied ? `${h.denied} denied (${h.reason})` : ""].filter(Boolean).join(", ")}`);
  }
  if (net.length) { out.push("", "audit:"); for (const e of net) out.push(`  ${logText(e)}`); }
  out.push("", "A visit to baileymjones.com, written down in the visitor's own browser. This record was not sent anywhere.");
  return out.join("\n");
}

/** Whether what was asked for is on the list, and if not, how close it came. */
export function judge(authority: string): { host?: Host; near?: Host; kind: "listed" | "ip" | "wildcard" | "near" | "unlisted" } {
  const host = HOSTS.find((h) => h.authority === authority);
  if (host) return { host, kind: "listed" };
  const name = authority.replace(/:\d+$/, "");
  if (name.includes("*")) return { kind: "wildcard" };
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(name) || name.startsWith("[")) return { kind: "ip" };
  const bare = (s: string) => s.replace(/:\d+$/, "").replace(/^www\./, "");
  const near = HOSTS.find((h) => bare(h.authority) === bare(authority) || bare(h.authority).endsWith("." + bare(authority)) || bare(authority).endsWith("." + bare(h.authority)));
  return near ? { near, kind: "near" } : { kind: "unlisted" };
}

/** The host and port a network command is asking for, or null if it names none. */
export function authorityOf(cmd: string, args: string[]): string | null {
  const ports: Record<string, number> = { ssh: 22, scp: 22, sftp: 22, ftp: 21, telnet: 23 };
  let port = ports[cmd] ?? 443;
  const rest = args.filter((a) => !a.startsWith("-"));
  const target = rest[0];
  if (!target) return null;
  const m = target.match(/^([a-z][a-z0-9+.-]*):\/\/(.*)$/i);
  let body = m ? m[2] : target;
  const scheme = m ? m[1].toLowerCase() : "";
  if (scheme === "http") port = 80; else if (scheme === "https") port = 443; else if (scheme === "ssh") port = 22; else if (scheme === "ftp") port = 21;
  body = body.replace(/^[^@/]*@/, "");
  let host = body.split(/[/?#]/)[0];
  const withPort = host.match(/^(.*):(\d{1,5})$/);
  if (withPort) { host = withPort[1]; port = Number(withPort[2]); } else host = host.split(":")[0];
  if (rest[1] && /^\d{1,5}$/.test(rest[1]) && /^(nc|ncat|netcat|telnet)$/.test(cmd)) port = Number(rest[1]);
  host = host.toLowerCase().replace(/[^a-z0-9.*\-_[\]]/g, "").slice(0, 60);
  return host ? `${host}:${port}` : null;
}
