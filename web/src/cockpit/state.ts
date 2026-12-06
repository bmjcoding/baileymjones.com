// What "the view" is: everything a visitor can change about what they are looking at, in one value. Undo steps through it,
// the session log keeps a copy on every line that changed it (so replay and rewind are exact), and the address bar carries it,
// so any view can be shared and restored. The sandbox run and a drafted message are not views: they are things you did.
import { byId, ITEMS } from "./content";

/** "column" is the default: one column, the first screen, with the session and the sources in a drawer. "deck" and "split" are
 *  the panes. p16-run's "focus" (the record alone) is what "column" is, so that name is still read and means "column". */
export type Layout = "column" | "deck" | "split";
export type Pane = "nav" | "main" | "log" | "act";
export type LogFilter = "all" | "views" | "run" | "typed";
export type Spec = "controls" | "chart" | "tokens";
export type Theme = "dark" | "light";

export interface View {
  open: string;
  cmp: [string, string] | null;
  layout: Layout;
  zoom: Pane | null;
  /** The drawer under the column: the session log and the sources. The panes layouts show the session themselves. */
  insp: boolean;
  q: string;
  log: LogFilter;
  /** N1: which of the two weeks, and which day of it (0 is Monday). */
  week: 0 | 1;
  day: number;
  /** SRA Syndicate: where the cursor sits on the curve (0 to 100 per cycle), and how many cycles of load. */
  t: number;
  load: number;
  /** Basalt: which specimen, its own theme ("" follows the page), and compact density. */
  spec: Spec;
  stheme: "" | Theme;
  dense: boolean;
  /** Stoic Technologist: the reader's face and size. */
  face: "mono" | "sans";
  size: 0 | 1 | 2;
  theme: Theme;
}

export const LAYOUTS: Layout[] = ["column", "deck", "split"];
/** A layout by the name a visitor or an old link gives it. */
export const layoutOf = (s: string | null | undefined): Layout | null => (s === "focus" ? "column" : s && (LAYOUTS as string[]).includes(s) ? (s as Layout) : null);
export const LOGS: LogFilter[] = ["all", "views", "run", "typed"];
export const SPECS: Spec[] = ["controls", "chart", "tokens"];

export const base = (theme: Theme): View => ({
  open: "now", cmp: null, layout: "column", zoom: null, insp: false, q: "", log: "all",
  week: 0, day: 2, t: 34, load: 1, spec: "controls", stheme: "", dense: false, face: "sans", size: 1, theme,
});

export const same = (a: View, b: View) => JSON.stringify(a) === JSON.stringify(b);
const ids = new Set(ITEMS.map((i) => i.id));
const work = (id: string) => ids.has(id) && byId(id).group === "work";
/** What an address may open: something written here, a public repository by name (it is checked once GitHub has answered), or the
 *  sources. A request's record is not addressable: it belongs to the visit it was made in. */
const opens = (id: string) => ids.has(id) || id === "sources" || id === "activity" || /^repo:[A-Za-z0-9._-]{1,100}$/.test(id);

// ── The address ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
// "#/n1?day=4" or "#/blacksand+basalt?layout=split". Only what differs from a fresh visit is written; the theme is the reader's
// own and is never written, so a shared link opens in the theme the person who follows it already uses.

export function toHash(v: View): string {
  const d = base(v.theme);
  const p = new URLSearchParams();
  if (v.layout !== d.layout) p.set("layout", v.layout);
  if (v.zoom) p.set("zoom", v.zoom);
  if (v.q) p.set("q", v.q);
  if (v.log !== d.log) p.set("log", v.log);
  if (v.insp) p.set("inspect", "1");
  const on = (id: string) => v.open === id || v.cmp?.includes(id);
  if (on("n1")) { if (v.week !== d.week) p.set("week", String(v.week + 1)); if (v.day !== d.day) p.set("day", String(v.day + 1)); }
  if (on("sra-syndicate")) { if (v.t !== d.t) p.set("at", String(v.t)); if (v.load !== d.load) p.set("load", String(v.load)); }
  if (on("basalt")) { if (v.spec !== d.spec) p.set("spec", v.spec); if (v.stheme) p.set("stheme", v.stheme); if (v.dense) p.set("dense", "1"); }
  if (on("writing")) { if (v.face !== d.face) p.set("face", v.face); if (v.size !== d.size) p.set("size", String(v.size)); }
  const path = v.cmp ? `${v.cmp[0]}+${v.cmp[1]}` : v.open.startsWith("req:") ? "sources" : v.open;
  const qs = p.toString();
  return `#/${path}${qs ? "?" + qs : ""}`;
}

const int = (s: string | null, lo: number, hi: number) => {
  if (s == null || !/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= lo && n <= hi ? n : null;
};

/** A view from an address, or null if the address is not one of ours. Anything unreadable falls back to a fresh visit's value. */
export function fromHash(hash: string, theme: Theme): View | null {
  const m = hash.match(/^#\/([A-Za-z0-9+._:-]*)(?:\?(.*))?$/);
  if (!m) return null;
  const v = base(theme);
  const path = m[1];
  const p = new URLSearchParams(m[2] ?? "");
  if (path.includes("+")) {
    const [a, b] = path.split("+");
    if (work(a) && work(b) && a !== b) { v.cmp = [a, b]; v.open = b; }
  } else if (opens(path)) v.open = path;
  const lay = layoutOf(p.get("layout"));
  if (lay) v.layout = lay;
  v.insp = p.get("inspect") === "1";
  const z = p.get("zoom");
  if (z === "nav" || z === "main" || z === "log" || z === "act") v.zoom = z;
  v.q = (p.get("q") ?? "").slice(0, 40);
  const lg = p.get("log");
  if (lg && (LOGS as string[]).includes(lg)) v.log = lg as LogFilter;
  const wk = int(p.get("week"), 1, 2); if (wk) v.week = (wk - 1) as 0 | 1;
  const dy = int(p.get("day"), 1, 7); if (dy) v.day = dy - 1;
  const at = int(p.get("at"), 0, 100); if (at != null) v.t = at;
  const ld = int(p.get("load"), 1, 4); if (ld) v.load = ld;
  const sp = p.get("spec"); if (sp && (SPECS as string[]).includes(sp)) v.spec = sp as Spec;
  const st = p.get("stheme"); if (st === "dark" || st === "light") v.stheme = st;
  v.dense = p.get("dense") === "1";
  const fc = p.get("face"); if (fc === "mono" || fc === "sans") v.face = fc;
  const sz = int(p.get("size"), 0, 2); if (sz != null) v.size = sz as 0 | 1 | 2;
  return v;
}

// ── What changed, in words: every log line and every undo step says it ────────────────────────────────────────────────────────

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const WEEKS = ["the week of October 26", "the week of November 2"];
const PHASE = (t: number) => (t < 46 ? "stimulus" : t < 62 ? "recovery" : "adaptation");
/** The phase at a point on the curve: t runs 0 to 100 across all the cycles shown. */
export const phaseAt = (t: number, load: number) => { const c = Math.min(load - 1, Math.floor((t / 100) * load)); return { cycle: c + 1, phase: PHASE(((t / 100) * load - c) * 100) }; };
const PANE: Record<Pane, string> = { nav: "the contents", main: "the record", log: "the session", act: "the activity" };

/** `name` says what an id is called: the cockpit knows the repositories and requests that this file does not. */
export function describe(a: View, b: View, name: (id: string) => string = (id) => byId(id).name): string {
  if (JSON.stringify(a.cmp) !== JSON.stringify(b.cmp)) return b.cmp ? `Compared ${name(b.cmp[0])} and ${name(b.cmp[1])}.` : `Closed the comparison.`;
  if (a.open !== b.open) return `Opened ${name(b.open)}.`;
  if (a.layout !== b.layout) return `Switched to the ${b.layout} layout.`;
  if (a.insp !== b.insp) return b.insp ? `Opened the session and the sources.` : `Closed the session and the sources.`;
  if (a.zoom !== b.zoom) return b.zoom ? `Zoomed ${PANE[b.zoom]}.` : `Restored the layout.`;
  if (a.q !== b.q) return b.q ? `Filtered for “${b.q}”.` : `Cleared the filter.`;
  if (a.log !== b.log) return b.log === "all" ? `Showed every line of the session.` : `Showed only ${b.log === "views" ? "views" : b.log === "run" ? "the run" : "what was typed"} in the session.`;
  if (a.week !== b.week) return `Turned N1 to ${WEEKS[b.week]}.`;
  if (a.day !== b.day) return `Read N1’s ${DAYS[b.day]}.`;
  if (a.load !== b.load) return b.load > a.load ? `Loaded SRA’s curve again: cycle ${b.load}.` : `Reset SRA’s curve to one cycle.`;
  if (a.t !== b.t) { const p = phaseAt(b.t, b.load); return `Moved along SRA’s curve to ${p.phase}${b.load > 1 ? `, cycle ${p.cycle}` : ""}.`; }
  if (a.spec !== b.spec) return `Showed Basalt’s ${b.spec}.`;
  if (a.stheme !== b.stheme) return b.stheme ? `Set Basalt’s specimen ${b.stheme}.` : `Set Basalt’s specimen to follow the page.`;
  if (a.dense !== b.dense) return b.dense ? `Made Basalt’s specimen compact.` : `Gave Basalt’s specimen its default density.`;
  if (a.face !== b.face) return `Set the reader in ${b.face === "sans" ? "Geist" : "Geist Mono"}.`;
  if (a.size !== b.size) return `Set the reader’s type ${b.size > a.size ? "larger" : "smaller"}.`;
  if (a.theme !== b.theme) return `Switched to the ${b.theme} theme.`;
  return "Changed the view.";
}
export { DAYS };
