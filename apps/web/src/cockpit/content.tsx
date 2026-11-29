// What the instrument holds. Every fact is from the task and the discovery file; every sentence is in the [confirm] list at the
// top of App.tsx. Nothing here is invented: no metrics, no dates beyond the store's opening, no employer.
import * as React from "react";

// His address is not here. The sandbox says "You are not handed his address", and that holds in the cockpit too: mail goes by the
// sealed route in run.ts, which puts the address together only on the way out.
export const LINKS = [
  { key: "github", label: "github", href: "https://github.com/bmjcoding", text: "github.com/bmjcoding" },
  { key: "linkedin", label: "linkedin", href: "https://www.linkedin.com/in/baileymjones-com/", text: "linkedin.com/in/baileymjones-com" },
  { key: "x", label: "x", href: "https://x.com/bmjcoding", text: "x.com/bmjcoding" },
  { key: "instagram", label: "instagram", href: "https://www.instagram.com/baileyjfit/", text: "instagram.com/baileyjfit" },
  { key: "substack", label: "substack", href: "https://stoictechnologist.substack.com", text: "stoictechnologist.substack.com" },
] as const;
export const link = (k: (typeof LINKS)[number]["key"]) => LINKS.find((l) => l.key === k)!;
export const SRA_SITE = { href: "https://srasyndicate.io", text: "srasyndicate.io" };

export const ROLE = "Vice President and Lead Software Engineer at a top US bank, leading AI Operations.";
export const THESIS = "He builds AI agents and the platforms that test and run them: an agent platform, an evaluation platform, and agents for incident response, software delivery and security.";
export const PLACE = "Dallas–Fort Worth, Texas";
export const TZ = "America/Chicago";
/** Castle Nutrition's store opens at midnight, Central time, on December 1, 2026 (CST is UTC−6). */
export const OPENS = Date.parse("2026-12-01T00:00:00-06:00");

export type Group = "now" | "work" | "writing" | "contact" | "code" | "wire";
export type Value = string | { href: string; text: string };
/** A record's fields. Work records share their labels so that two of them can be set side by side, row for row. */
export interface Item {
  id: string;
  group: Group;
  name: string;
  /** His part in it, as one verb: the process list's second column. */
  part: string;
  /** Its honest state: the process list's third column. "countdown" ticks to the store's opening. */
  state: string;
  line: string;
  fields: [string, Value][];
  /** The repository it lives in, when it has one. The record says whether that is public, from what GitHub returns. */
  repo?: string;
}

export const WORK_FIELDS = ["his part", "what it is", "how", "state", "where"] as const;

export const ITEMS: Item[] = [
  {
    id: "now", group: "now", name: "Now", part: "", state: "clock",
    line: THESIS,
    fields: [],
  },
  {
    id: "blacksand", group: "work", name: "Blacksand", part: "builds", state: "alpha",
    line: "The secure ground AI agents run on.",
    fields: [
      ["his part", "Builds it."],
      ["what it is", "Disposable sandboxes for AI agents."],
      ["how", "Agents reach only what you allow and never hold your keys."],
      ["state", "Open source, MIT licensed, in alpha."],
      ["where", link("github")],
    ],
    repo: "blacksand",
  },
  {
    id: "sra-syndicate", group: "work", name: "SRA Syndicate", part: "runs", state: "operating",
    line: "Built to Adapt. Engineered to Endure.",
    fields: [
      ["his part", "Runs it. It is his company."],
      ["what it is", "Stimulus, Recovery, Adaptation."],
      ["how", "The company behind Blacksand, N1 and Basalt."],
      ["state", "Operating."],
      ["where", SRA_SITE],
    ],
  },
  {
    id: "n1", group: "work", name: "N1", part: "designs", state: "in design",
    line: "Reads what your devices record and explains the numbers in plain words.",
    fields: [
      ["his part", "Is designing it."],
      ["what it is", "Reads what your devices record and explains the numbers in plain words."],
      ["how", "With a coach, N1 drafts each check-in and your coach approves every change before it reaches you."],
      ["state", "In design."],
    ],
  },
  {
    id: "basalt", group: "work", name: "Basalt", part: "made", state: "in use",
    line: "A design system.",
    fields: [
      ["his part", "Made it."],
      ["what it is", "A design system."],
      ["how", "Monochrome, set in Geist: tokens and React components."],
      ["state", "In use: the sites for Blacksand and SRA Syndicate are built on it."],
    ],
    repo: "basalt",
  },
  {
    id: "castle-nutrition", group: "work", name: "Castle Nutrition", part: "builds", state: "Dec 1",
    line: "Website and online store for a supplement shop in Frisco, Texas.",
    fields: [
      ["his part", "Builds and runs the website."],
      ["what it is", "Website and online store for a supplement shop in Frisco, Texas."],
      ["state", "Online December 1, 2026. The shop opens in Q1 2027."],
    ],
  },
  {
    id: "writing", group: "writing", name: "Stoic Technologist", part: "writes", state: "LinkedIn and Substack",
    line: "Engineering, leadership and discipline, on LinkedIn and Substack.",
    fields: [
      ["about", "AI operations."],
      ["", "Leadership without a title."],
      ["", "Discipline and deep work."],
      ["read", link("substack")],
    ],
  },
  {
    id: "contact", group: "contact", name: "Contact", part: "", state: "email",
    line: "Email is the way to reach him.",
    fields: [
      ["github", link("github")],
      ["linkedin", link("linkedin")],
      ["x", link("x")],
      ["instagram", link("instagram")],
      ["substack", link("substack")],
      ["based", PLACE],
    ],
  },
];
export const byId = (id: string) => ITEMS.find((i) => i.id === id)!;
export const WORK = ITEMS.filter((i) => i.group === "work");

/** Everything a filter can match in an item: its name, columns, line and the text of its fields. */
export function haystack(i: Item) {
  return [i.name, i.part, i.state === "countdown" ? "opens december 1" : i.state === "clock" ? "" : i.state, i.line,
    ...i.fields.map(([k, v]) => `${k} ${typeof v === "string" ? v : v.text}`)].join(" ").toLowerCase();
}

// ── Time, always on his clock ─────────────────────────────────────────────────────────────────────────────────────────────────

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...o });
let clockF: Intl.DateTimeFormat | null = null;
let stampF: Intl.DateTimeFormat | null = null;
let shortF: Intl.DateTimeFormat | null = null;
/** "2:49:07 PM CST" */
export const clock = (d: Date) => (clockF ??= fmt({ hour: "numeric", minute: "2-digit", second: "2-digit", timeZoneName: "short" })).format(d);
/** "2:49 PM" */
export const short = (d: Date) => (shortF ??= fmt({ hour: "numeric", minute: "2-digit" })).format(d);
/** "14:49:07", a log's stamp. */
export const stamp = (d: Date) => (stampF ??= fmt({ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })).format(d);

/** Time left to the store's opening: "18d 09:10:51", or "open" once it has passed. */
export function countdown(now: number) {
  const s = Math.max(0, Math.floor((OPENS - now) / 1000));
  if (!s) return { short: "open", long: "Castle Nutrition is open.", days: 0 };
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return {
    short: `${d}d ${two(h)}:${two(m)}:${two(sec)}`,
    long: `${d} ${d === 1 ? "day" : "days"}, ${h} ${h === 1 ? "hour" : "hours"} until Castle Nutrition opens.`,
    days: d,
  };
}

export function isExternal(v: Value): v is { href: string; text: string } { return typeof v !== "string"; }

/** A link that leaves. Following it is written down: `onLeave` gets what it says and where it goes. */
export function Ext({ href, text, onLeave }: { href: string; text: string; onLeave?: (to: string, href: string) => void }) {
  return (
    <a className="ext" href={href} target="_blank" rel="noreferrer" onClick={() => onLeave?.(text, href)} onAuxClick={(e) => { if (e.button === 1) onLeave?.(text, href); }}>
      <span>{text}</span>
      <svg className="arrow" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M2.5 7.5 7.5 2.5M3.5 2.5h4v4" /></svg>
      <span className="sr"> (opens in a new tab)</span>
    </a>
  );
}
