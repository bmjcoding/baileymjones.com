// The kit's lit figure as a React component: the one piece of the prototype kit the site still draws, in the cockpit's Basalt
// specimen board. Prototype only. The figure is drawn by kit/lit-charts.js; this component owns the element and hands it the data.
//
//   import { LitFigure } from "kit/react";
import * as React from "react";

import "./kit.css";
import "./lit-charts.js";

declare global {
  interface Window {
    Lit: { init(root?: ParentNode): void; render(fig: HTMLElement, kind: string, data: unknown): void; spark(svg: SVGSVGElement): void };
  }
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

type LitFigureProps =
  | { kind: "bar"; data: LitBarData; className?: string }
  | { kind: "line"; data: LitLineData; className?: string };

/** A lit figure: bars against a plan, or a trend line over its readings. */
export function LitFigure({ kind, data, className }: LitFigureProps) {
  const ref = React.useRef<HTMLElement>(null);
  const key = JSON.stringify(data);
  React.useEffect(() => { if (ref.current) window.Lit.render(ref.current, kind, JSON.parse(key)); }, [kind, key]);
  return <figure ref={ref} className={["lit", className].filter(Boolean).join(" ")} data-lit={kind} />;
}
