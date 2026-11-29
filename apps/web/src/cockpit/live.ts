// The wire: everything this page learns after its first screen comes through here, from one read-only relay with an exact
// list. Each request is kept as a record a visitor can open; nothing is padded, guessed or invented when a source is thin or
// down. This file has no React in it: it asks, classifies the answer and reads the four shapes the page knows.
import { TZ } from "./content";

/** The director's relay. It answers an exact list of public sources about him and refuses everything else with 403. */
export const RELAY = "/api"; // same origin: the dev server serves it (vite.config.ts), and so will the deployed site
const OWNER = "bmjcoding";
/** How long the page waits for an answer before it calls a source unreachable. The relay itself gives up at eight seconds. */
export const PATIENCE = 6000;
/** How often the page asks again while it is in view. The relay keeps each answer for five minutes. */
export const EVERY = 10 * 60 * 1000;

export interface SourceDef { key: string; path: string; host: string; label: string; feeds: string }
export const BASE: SourceDef[] = [
  { key: "repos", path: `github/users/${OWNER}/repos?sort=pushed`, host: "api.github.com", label: "github/repos", feeds: "Contents and the repository records" },
  { key: "events", path: `github/users/${OWNER}/events/public`, host: "api.github.com", label: "github/events", feeds: "Activity" },
  { key: "feed", path: "substack/feed", host: "stoictechnologist.substack.com", label: "substack/feed", feeds: "Writing" },
  { key: "weather", path: "weather", host: "api.open-meteo.com", label: "weather", feeds: "The header line" },
];
export function guessHost(path: string) {
  return path.startsWith("github/") ? "api.github.com" : path.startsWith("substack/") ? "stoictechnologist.substack.com" : path === "weather" ? "api.open-meteo.com" : "";
}
export const commitsOf = (name: string): SourceDef => ({ key: `commits:${name}`, path: `github/repos/${OWNER}/${name}/commits?per_page=10`, host: "api.github.com", label: `${name}/commits`, feeds: `The ${name} record, and Activity` });
export const langsOf = (name: string): SourceDef => ({ key: `langs:${name}`, path: `github/repos/${OWNER}/${name}/languages`, host: "api.github.com", label: `${name}/languages`, feeds: `The ${name} record` });

export type Outcome = "asking" | "accept" | "deny" | "error" | "unreachable";
/** One request, as the session keeps it. */
export interface Fetch {
  n: number; key: string; label: string; path: string; host: string;
  by: "page" | "visitor"; at: number; ms: number | null; status: number | null; bytes: number | null;
  outcome: Outcome; why?: string; note?: string; body?: string;
}
/** A source as the page holds it: `at` is when it last answered, `tried` when it last failed, `n` its latest request. */
export interface Src { state: "idle" | "ok" | "stale" | "down"; asking?: boolean; at?: number; tried?: number; ms?: number; why?: string; n?: number }

export interface Repo {
  name: string; description: string | null; fork: boolean; archived: boolean; language: string | null;
  pushed: number; created: number; license: string | null; issues: number; branch: string; url: string;
}
export type EvKind = "push" | "branch" | "tag" | "repository" | "fork" | "pr" | "comment" | "review" | "other";
export interface Ev { id: string; at: number; kind: EvKind; verb: string; repo: string; own: boolean; ref?: string; sha?: string; num?: number; title?: string; href: string }
export interface Post { title: string; sub: string; href: string; at: number }
export interface Weather { temp: number; words: string; wind: number; day: boolean }
export interface Commit { sha: string; at: number; author: string; own: boolean; subject: string; href: string }
export type Langs = [string, number][];
export interface Data {
  repos: Repo[] | null; events: Ev[] | null; posts: Post[] | null; weather: Weather | null;
  commits: Record<string, Commit[]>; langs: Record<string, Langs>;
}
export const EMPTY: Data = { repos: null, events: null, posts: null, weather: null, commits: {}, langs: {} };

// ── Asking ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Answer { outcome: Exclude<Outcome, "asking">; status: number | null; bytes: number | null; ms: number; text: string; type: string; why?: string }

/** Turns what a visitor typed into the path the relay is asked for: a scheme and a leading /api/ are dropped, nothing else. */
export function relayPath(typed: string) {
  return typed.trim().replace(/^https?:\/\//i, "").replace(/^\/+/, "").replace(/^api\//, "");
}

export async function ask(path: string): Promise<Answer> {
  const t0 = performance.now();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), PATIENCE);
  try {
    const r = await fetch(`${RELAY}/${path}`, { signal: ctl.signal, cache: "no-store", credentials: "omit" });
    const text = await r.text();
    const ms = Math.round(performance.now() - t0);
    const bytes = new TextEncoder().encode(text).length;
    const type = r.headers.get("content-type") || "";
    let json: { event?: string; reason?: string; message?: string } | null = null;
    if (!r.ok) { try { json = JSON.parse(text); } catch { /* not JSON: the status says enough */ } }
    if (r.ok) return { outcome: "accept", status: r.status, bytes, ms, text, type };
    if (r.status === 403 && json?.event === "deny") return { outcome: "deny", status: 403, bytes, ms, text, type, why: json.reason || "refused" };
    const why = json?.event === "error" ? "the source did not answer the relay"
      : /rate limit/i.test(json?.message || "") ? "GitHub’s hourly limit for unsigned requests is used up"
        : r.status === 404 ? "not found, or not public"
          : json?.message || json?.reason || `status ${r.status}`;
    return { outcome: "error", status: r.status, bytes, ms, text, type, why };
  } catch (e) {
    const ms = Math.round(performance.now() - t0);
    const timedOut = (e as Error)?.name === "AbortError";
    return { outcome: "unreachable", status: null, bytes: null, ms, text: "", type: "", why: timedOut ? `no answer in ${PATIENCE / 1000} seconds` : "the relay did not answer" };
  } finally { clearTimeout(timer); }
}

// ── Reading the answers ────────────────────────────────────────────────────────────────────────────────────────────────────────

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const short = (full: string) => (full.startsWith(OWNER + "/") ? full.slice(OWNER.length + 1) : full);

export function readRepos(text: string): Repo[] {
  const a = JSON.parse(text) as J[];
  if (!Array.isArray(a)) throw new Error("not a list");
  return a.map((r) => ({
    name: String(r.name), description: r.description ? String(r.description) : null, fork: !!r.fork, archived: !!r.archived,
    language: r.language ? String(r.language) : null, pushed: Date.parse(r.pushed_at), created: Date.parse(r.created_at),
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? String(r.license.spdx_id) : null,
    issues: Number(r.open_issues_count) || 0, branch: String(r.default_branch || "main"), url: String(r.html_url),
  })).filter((r) => Number.isFinite(r.pushed)).sort((x, y) => y.pushed - x.pushed);
}

/** His public events, oldest first, the way a log reads. A review and the comments made inside it are one line. */
export function readEvents(text: string): Ev[] {
  const a = JSON.parse(text) as J[];
  if (!Array.isArray(a)) throw new Error("not a list");
  const titles = new Map<string, string>();
  for (const e of a) {
    const i = e.payload?.issue;
    if (i?.number && i.title) titles.set(`${e.repo?.name}#${i.number}`, String(i.title));
  }
  const reviews = new Set(a.filter((e) => e.type === "PullRequestReviewEvent").map((e) => e.payload?.review?.id));
  const out: Ev[] = [];
  for (const e of a) {
    const full = String(e.repo?.name || ""), p = e.payload || {}, web = `https://github.com/${full}`;
    const base = { id: String(e.id), at: Date.parse(e.created_at), repo: short(full), own: full.startsWith(OWNER + "/") };
    if (!Number.isFinite(base.at)) continue;
    const ref = typeof p.ref === "string" ? p.ref.replace(/^refs\/(heads|tags)\//, "") : undefined;
    const num = p.number ?? p.pull_request?.number ?? p.issue?.number;
    const title = num ? titles.get(`${full}#${num}`) : undefined;
    switch (e.type) {
      case "PushEvent": out.push({ ...base, kind: "push", verb: "pushed", ref, sha: p.head ? String(p.head) : undefined, href: p.head ? `${web}/commit/${p.head}` : web }); break;
      case "CreateEvent":
        if (p.ref_type === "repository") out.push({ ...base, kind: "repository", verb: "new repository", href: web });
        else out.push({ ...base, kind: p.ref_type === "tag" ? "tag" : "branch", verb: p.ref_type === "tag" ? "tagged" : "new branch", ref, href: ref ? `${web}/tree/${ref}` : web });
        break;
      case "ForkEvent": out.push({ ...base, kind: "fork", verb: "forked", href: p.forkee?.html_url ? String(p.forkee.html_url) : web }); break;
      case "PullRequestEvent": out.push({ ...base, kind: "pr", verb: `${p.action === "closed" ? "closed" : p.action === "reopened" ? "reopened" : "opened"} pull request`, num, title, href: `${web}/pull/${num}` }); break;
      case "IssueCommentEvent": out.push({ ...base, kind: "comment", verb: "commented on", num, title, href: String(p.comment?.html_url || p.issue?.html_url || web) }); break;
      case "PullRequestReviewEvent": out.push({ ...base, kind: "review", verb: "reviewed", num, title, href: String(p.review?.html_url || `${web}/pull/${num}`) }); break;
      case "PullRequestReviewCommentEvent":
        if (reviews.has(p.comment?.pull_request_review_id)) break;
        out.push({ ...base, kind: "review", verb: "review comment on", num, title, href: String(p.comment?.html_url || `${web}/pull/${num}`) });
        break;
      default: out.push({ ...base, kind: "other", verb: String(e.type || "event").replace(/Event$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase(), href: web });
    }
  }
  return out.sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
}

export function readFeed(text: string): Post[] {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  if (doc.querySelector("parsererror")) throw new Error("not a feed");
  const t = (el: Element, name: string) => (el.getElementsByTagName(name)[0]?.textContent || "").trim();
  return [...doc.getElementsByTagName("item")].map((it) => ({ title: t(it, "title"), sub: t(it, "description"), href: t(it, "link"), at: Date.parse(t(it, "pubDate")) }))
    .filter((p) => p.title && /^https:\/\//.test(p.href) && Number.isFinite(p.at)).sort((x, y) => y.at - x.at);
}

/** WMO weather codes, as Open-Meteo gives them, in plain words. */
function weatherWords(code: number) {
  if (code === 0) return "clear";
  if (code === 1) return "mostly clear";
  if (code === 2) return "partly cloudy";
  if (code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code >= 61 && code <= 67) return "rain";
  if (code >= 71 && code <= 77) return "snow";
  if (code >= 80 && code <= 82) return "showers";
  if (code === 85 || code === 86) return "snow showers";
  if (code >= 95) return "thunderstorms";
  return "";
}
export function readWeather(text: string): Weather {
  const c = (JSON.parse(text) as J).current;
  if (typeof c?.temperature_2m !== "number") throw new Error("no reading");
  return { temp: Math.round(c.temperature_2m), words: weatherWords(Number(c.weather_code)), wind: Math.round(Number(c.wind_speed_10m) || 0), day: c.is_day === 1 };
}

export function readCommits(text: string): Commit[] {
  const a = JSON.parse(text) as J[];
  if (!Array.isArray(a)) throw new Error("not a list");
  return a.map((c) => ({
    sha: String(c.sha), at: Date.parse(c.commit?.author?.date), author: String(c.commit?.author?.name || ""), own: c.author?.login === OWNER,
    subject: String(c.commit?.message || "").split("\n")[0], href: String(c.html_url),
  })).filter((c) => c.sha && Number.isFinite(c.at));
}
export function readLangs(text: string): Langs {
  const o = JSON.parse(text) as Record<string, number>;
  return Object.entries(o).filter(([, v]) => typeof v === "number" && v > 0).sort((x, y) => y[1] - x[1]);
}

// ── Saying it ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...o });
let dayF: Intl.DateTimeFormat | null = null, dayYF: Intl.DateTimeFormat | null = null, hmF: Intl.DateTimeFormat | null = null, keyF: Intl.DateTimeFormat | null = null, hm12F: Intl.DateTimeFormat | null = null, yearF: Intl.DateTimeFormat | null = null;
/** "Nov 1", or "Jan 4, 2025" when it is not this year. Always his calendar. */
export function day(ms: number, now = Date.now(), year = false) {
  yearF ??= f({ year: "numeric" });
  return !year && yearF.format(ms) === yearF.format(now) ? (dayF ??= f({ day: "numeric", month: "short" })).format(ms) : (dayYF ??= f({ day: "numeric", month: "short", year: "numeric" })).format(ms);
}
/** "09:39", his clock. */
export const hm = (ms: number) => (hmF ??= f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })).format(ms);
/** "6:55 AM", his clock. */
export const hm12 = (ms: number) => (hm12F ??= new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" })).format(ms);
/** "2026-11-01": the day an instant falls on in Dallas–Fort Worth. */
export const dayKey = (ms: number) => (keyF ??= new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })).format(ms);

/** "11 days ago", "3 months ago", "6 years ago": coarse on purpose, since the date sits beside it. */
export function ago(ms: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (s < 90) return "just now";
  if (s < 3600 * 1.5) return say(Math.round(s / 60), "minute");
  if (s < 86400 * 1.5) return say(Math.round(s / 3600), "hour");
  if (s < 86400 * 45) return say(Math.round(s / 86400), "day");
  if (s < 86400 * 548) return say(Math.round(s / (86400 * 30.44)), "month");
  return say(Math.round(s / (86400 * 365.25)), "year");
}
/** The list's narrow column: "11d", "3mo", "6y". */
export function agoShort(ms: number, now = Date.now()) {
  const d = Math.max(0, (now - ms) / 86400000);
  if (d < 1) return `${Math.max(1, Math.round(d * 24))}h`;
  if (d < 45) return `${Math.round(d)}d`;
  if (d < 548) return `${Math.round(d / 30.44)}mo`;
  return `${Math.round(d / 365.25)}y`;
}
export function size(bytes: number | null) {
  if (bytes === null) return "";
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1e6) return `${(bytes / 1000).toFixed(bytes < 1e4 ? 2 : 1)} kB`;
  return `${(bytes / 1e6).toFixed(1)} MB`;
}
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export { plural };

/** One honest sentence about what an accepted answer held. */
export function digest(key: string, d: unknown, type: string, bytes: number | null): string {
  if (key === "repos") { const r = d as Repo[]; return r.length ? `${plural(r.length, "public repository", "public repositories")}. The newest push is ${r[0].name}, ${day(r[0].pushed)}.` : "No public repositories."; }
  if (key === "events") { const e = d as Ev[]; return e.length ? `${plural(e.length, "public event")}, ${day(e[0].at)} to ${day(e[e.length - 1].at)}. GitHub keeps about thirty days.` : "No public events in the thirty days GitHub keeps."; }
  if (key === "feed") { const p = d as Post[]; return p.length ? `${plural(p.length, "post")}. The newest is from ${day(p[0].at)}.` : "The feed holds no posts."; }
  if (key === "weather") { const w = d as Weather; return `${w.temp}°F${w.words ? `, ${w.words}` : ""}, wind ${w.wind} mph.`; }
  if (key.startsWith("commits:")) { const c = d as Commit[]; return c.length ? `The last ${plural(c.length, "commit")} on the default branch. The newest is ${c[0].sha.slice(0, 7)}, ${day(c[0].at)}.` : "No commits."; }
  if (key.startsWith("langs:")) { const l = d as Langs; return l.length ? `${plural(l.length, "language")}, by bytes of code. Mostly ${l[0][0]}.` : "No code GitHub can name a language for."; }
  return `${size(bytes)}${type ? ` of ${type.split(";")[0]}` : ""}. Asked for by you; the page does not use it.`;
}

// ── Daylight: computed here, not fetched ───────────────────────────────────────────────────────────────────────────────────────

const LAT = 32.78, LON = -96.8;
const rad = Math.PI / 180;
let partsF: Intl.DateTimeFormat | null = null;
/** Where his day stands: the fraction of it gone, and today's sunrise and sunset there, from the standard sunrise equation. */
export function daylight(now: number) {
  partsF ??= new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" });
  const p: Record<string, number> = {};
  for (const x of partsF.formatToParts(now)) if (x.type !== "literal") p[x.type] = Number(x.value);
  const midnight = now - ((p.hour * 60 + p.minute) * 60 + p.second) * 1000 - (now % 1000);
  const n = Date.UTC(p.year, p.month - 1, p.day, 12) / 86400000 + 2440587.5 - 2451545;
  const js = n - LON / 360;
  const M = ((357.5291 + 0.98560028 * js) % 360) * rad;
  const C = 1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M);
  const L = ((M / rad + C + 180 + 102.9372) % 360) * rad;
  const transit = 2451545 + js + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const dec = Math.asin(Math.sin(L) * Math.sin(23.4397 * rad));
  const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * Math.sin(dec)) / (Math.cos(LAT * rad) * Math.cos(dec))) / rad;
  const toMs = (j: number) => (j - 2440587.5) * 86400000;
  const rise = toMs(transit - w / 360), set = toMs(transit + w / 360);
  const at = (ms: number) => Math.min(1, Math.max(0, (ms - midnight) / 86400000));
  return { rise, set, up: now >= rise && now < set, now: at(now), riseAt: at(rise), setAt: at(set) };
}
