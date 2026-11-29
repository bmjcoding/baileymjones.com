// The kit as React components: what every director's app shares on top of @srasyndicate/basalt. Prototype only.
//
//   import "kit/app.css";                       tokens, components, Geist and the kit's CSS, in that order
//   import { ThemeToggle, Slab, Sky, LitFigure, LitMeter, LitSplit, LitMonth, Stat } from "kit/react";
//
// The lit figures are drawn by kit/lit-charts.js (one renderer for the HTML and React prototypes); these components own the
// element and hand it the data, so an app writes <LitFigure kind="bar" data={…} /> and never touches the renderer.
import * as React from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { IconButton } from "@srasyndicate/basalt";

import "./lit-charts.js";
import "./sky.js";

declare global {
  interface Window {
    Lit: { init(root?: ParentNode): void; render(fig: HTMLElement, kind: string, data: unknown): void; spark(svg: SVGSVGElement): void };
    Sky: { init(): void };
  }
}

/* ---------- theme ---------- */

type Theme = "dark" | "light";
const readTheme = (): Theme => (document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");

/** The page's theme, and a setter that stores the choice (the same key Basalt's HTML pages use). */
export function useTheme(): [Theme, (next: Theme) => void] {
  const [theme, set] = React.useState<Theme>(readTheme);
  const apply = React.useCallback((next: Theme) => {
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("basalt-theme", next); } catch { /* private mode: the choice lasts for the page */ }
    set(next);
  }, []);
  return [theme, apply];
}

/** The ghost icon button a SiteHeader takes as `themeToggle`. */
export function ThemeToggle() {
  const [theme, set] = useTheme();
  return <IconButton icon={theme === "dark" ? SunIcon : MoonIcon} label={theme === "dark" ? "Use the light theme" : "Use the dark theme"} onClick={() => set(theme === "dark" ? "light" : "dark")} />;
}

/* ---------- material ---------- */

/** A lit object on the page: the slab. `pad` adds the standard padding. Charts inside it cut to its colour. */
export function Slab({ pad = true, className, style, ...props }: React.ComponentProps<"div"> & { pad?: boolean }) {
  return <div {...props} className={["d-slab", pad ? "d-slab-pad" : "", className].filter(Boolean).join(" ")} style={{ ["--_surface" as string]: "var(--d-slab-base)", ...style }} />;
}

export interface SkyProps {
  /** Stars per area, 1 is the default field. */
  density?: number;
  /** The share of the larger stars that breathe, 0 to 1. */
  twinkle?: number;
  /** How far down the stage the last star may fall, 0 to 1. */
  fade?: number;
  seed?: number;
  /** A selector list of the ink the stars keep clear of. */
  avoid?: string;
  className?: string;
}

/** The night sky. Put it in a positioned box (a Stage's art). By day it is not drawn; under reduced motion nothing breathes. */
export function Sky({ density = 1, twinkle = 0.07, fade = 0.85, seed = 11, avoid, className }: SkyProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (ref.current) (ref.current as HTMLDivElement & { _sky?: boolean })._sky = false; window.Sky.init(); }, [density, twinkle, fade, seed, avoid]);
  return <div ref={ref} className={["d-sky", className].filter(Boolean).join(" ")} data-density={density} data-twinkle={twinkle} data-fade={fade} data-seed={seed} data-avoid={avoid} />;
}

/* ---------- lit figures ---------- */

export interface LitBarData {
  title: string; unit?: string; height?: number; summary: string;
  /** ISO days, oldest first. */
  days: string[];
  /** One value a day; null is a day not observed, never zero. */
  values: (number | null)[];
  /** Why a day was not observed, by ISO day. */
  reasons?: Record<string, string>;
  /** One plan for every day, or one a day. */
  plan?: number | number[];
}
export interface LitLineData {
  title: string; unit?: string; height?: number; summary: string;
  days: string[]; values: (number | null)[];
  /** The trend's window in days. Default 7. */
  smooth?: number; decimals?: number;
  /** A planned range drawn behind the line. */
  band?: [number, number]; bandLabel?: string;
}
export interface LitRingData { title: string; value: number; target: number; unit?: string; decimals?: number; note?: string }

type LitFigureProps =
  | { kind: "bar"; data: LitBarData; className?: string }
  | { kind: "line"; data: LitLineData; className?: string }
  | { kind: "ring"; data: LitRingData; className?: string };

/** A lit figure: bars against a plan, a trend line over its readings, or a ring round a target. */
export function LitFigure({ kind, data, className }: LitFigureProps) {
  const ref = React.useRef<HTMLElement>(null);
  const key = JSON.stringify(data);
  React.useEffect(() => { if (ref.current) window.Lit.render(ref.current, kind, JSON.parse(key)); }, [kind, key]);
  return <figure ref={ref} className={["lit", className].filter(Boolean).join(" ")} data-lit={kind} />;
}

/** A trace under a stat: no axes, not read on its own. */
export function Spark({ values }: { values: number[] }) {
  const ref = React.useRef<SVGSVGElement>(null);
  const key = values.join(",");
  React.useEffect(() => { const svg = ref.current; if (!svg) return; svg.replaceChildren(); svg.setAttribute("data-spark", `[${key}]`); window.Lit.spark(svg); }, [key]);
  return <svg ref={ref} className="lit-spark" />;
}

export interface LitMeterProps {
  label: string; value: number; max: number;
  /** A marked point on the track, in the meter's unit. */
  target?: number;
  /** The reading as words for a screen reader, e.g. "1,240 of 2,000 minutes, 760 left; alert at 1,600". */
  valueText: string;
  /** The foot's start side (what is left, or how far over) and end side (what the target is). */
  footStart?: React.ReactNode; footEnd?: React.ReactNode;
  format?: (n: number) => string;
}

/** A filled track, lit towards its head, with the target as a notch. Over the cap the fill stops at the end and the words say how far. */
export function LitMeter({ label, value, max, target, valueText, footStart, footEnd, format = (n) => n.toLocaleString("en-US") }: LitMeterProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { window.Lit.init(); }, []);
  const style = { ["--value" as string]: Math.min(100, (value / max) * 100), ["--target" as string]: target == null ? 100 : (target / max) * 100 };
  return (
    <div ref={ref} className="lit-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} aria-valuetext={valueText} style={style}>
      <div className="lit-meter-head"><span className="lit-meter-label">{label}</span><span className="lit-meter-value">{format(value)} <small>of {format(max)}</small></span></div>
      <div className="lit-meter-track"><span className="lit-meter-fill" />{target == null ? null : <span className="lit-meter-target" />}</div>
      {footStart || footEnd ? <div className="lit-meter-foot"><span>{footStart}</span><span>{footEnd}</span></div> : null}
    </div>
  );
}

export interface LitSplitPart { name: string; value: string; share: number }

/** Parts of a whole: up to three, told apart by a step of ink and a name. */
export function LitSplit({ parts, label }: { parts: LitSplitPart[]; label: string }) {
  return (
    <>
      <div className="lit-split-bar" role="img" aria-label={label}>{parts.map((p, i) => <span key={p.name} data-ink={i + 1} style={{ ["--share" as string]: p.share }} />)}</div>
      <ul className="lit-split-keys">{parts.map((p, i) => <li key={p.name} className="lit-key" data-ink={i + 1}><b>{p.value}</b>{p.name} · {p.share}%</li>)}</ul>
    </>
  );
}

/** Four weeks of evidence: "full", "part" or "none" for each of 28 days, oldest first. */
export function LitMonth({ days, label }: { days: ("full" | "part" | "none")[]; label: string }) {
  const count = (v: string) => days.filter((d) => d === v).length;
  return (
    <>
      <div className="lit-month" role="img" aria-label={label}>{days.map((d, i) => <i key={i} data-v={d === "full" ? undefined : d} />)}</div>
      <div className="lit-month-keys"><span><i />{count("full")} recorded</span><span><i data-v="part" />{count("part")} partly</span><span><i data-v="none" />{count("none")} not observed</span></div>
    </>
  );
}

/** A figure that is the section: one number at display size, its words, an optional trace, and where it came from. */
export function Stat({ figure, label, source, spark }: { figure: React.ReactNode; label: string; source?: string; spark?: number[] }) {
  return (
    <div className="d-stat">
      <div className="d-stat-figure">{figure}</div>
      <p className="d-stat-label">{label}</p>
      {spark ? <Spark values={spark} /> : null}
      {source ? <p className="d-stat-source">{source}</p> : null}
    </div>
  );
}
