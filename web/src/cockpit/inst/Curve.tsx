// SRA Syndicate, opened: the curve the name comes from, as something to run. Stress it, let it recover, and it comes back above
// the line it started on; load it again and the new line is the one it starts from. The proportions are Datum's (the mark's
// trough, crossing and plateau), so the instrument and the mark agree. It is an illustration of the idea, not data.
import * as React from "react";

import { phaseAt } from "../state";

const DEPTH = 11, GAIN = 13;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** Capacity within one cycle, u from 0 to 1, relative to where the cycle started. Horizontal at every turn, like the mark. */
function level(u: number) {
  if (u < 0.14) return 0;
  if (u < 0.46) return -DEPTH * ease((u - 0.14) / 0.32);
  if (u < 0.81) return -DEPTH + (DEPTH + GAIN) * ease((u - 0.46) / 0.35);
  return GAIN;
}

const SAYS: Record<string, string> = {
  stimulus: "A load the system is not used to. It drops below the line.",
  recovery: "The load comes off. The system climbs back to the line.",
  adaptation: "It settles above the line.",
};

export function Curve({ t, load, setT, setLoad }: { t: number; load: number; setT: (t: number, merge?: boolean) => void; setLoad: (n: number) => void }) {
  const W = 1000, H = 260, PAD = 18;
  const lo = -DEPTH, hi = load * GAIN;
  const y = (v: number) => PAD + (1 - (v - lo) / (hi - lo)) * (H - PAD * 2);
  const at = (x: number) => { const p = (x / 100) * load; const c = Math.min(load - 1, Math.floor(p)); return c * GAIN + level(p - c); };
  const pts: string[] = [];
  for (let i = 0; i <= 400; i++) { const x = (i / 400) * 100; pts.push(`${((x / 100) * W).toFixed(1)},${y(at(x)).toFixed(1)}`); }
  const ph = phaseAt(t, load);
  const plot = React.useRef<HTMLDivElement>(null);

  const fromPointer = (e: React.PointerEvent) => {
    const r = plot.current!.getBoundingClientRect();
    setT(Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))), true);
  };
  const onKey = (e: React.KeyboardEvent) => {
    let n: number | null = null;
    if (e.key === "ArrowRight") n = Math.min(100, t + (e.shiftKey ? 10 : 2));
    else if (e.key === "ArrowLeft") n = Math.max(0, t - (e.shiftKey ? 10 : 2));
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = 100;
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); e.stopPropagation(); if (load < 4) setLoad(load + 1); return; }
    if (n == null) return;
    e.preventDefault();
    e.stopPropagation();
    setT(n, true);
  };

  return (
    <div className="curve">
      <p className="explain">SRA takes its name from a model of how the body responds to resistance training. SRA Syndicate applies that to systems, in technology and in life.</p>
      <div className="cv-head" aria-live="polite">
        <p className="rd-fig"><span className="ph">{ph.phase}</span>{load > 1 && <span className="dim tnum"> cycle {ph.cycle} of {load}</span>}</p>
        <p className="rd-say">{SAYS[ph.phase]}</p>
      </div>
      <div
        ref={plot}
        className="cv-plot"
        role="slider"
        tabIndex={0}
        aria-label="Position on the curve"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={t}
        aria-valuetext={`${ph.phase}${load > 1 ? `, cycle ${ph.cycle} of ${load}` : ""}. ${SAYS[ph.phase]}`}
        onKeyDown={onKey}
        onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); fromPointer(e); }}
        onPointerMove={(e) => { if (e.buttons) fromPointer(e); }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {Array.from({ length: load }, (_, c) => <line key={c} className={"old" + (c ? " older" : "")} x1={(c / load) * W} x2={W} y1={y(c * GAIN)} y2={y(c * GAIN)} />)}
          {Array.from({ length: load }, (_, c) => [0.46, 0.62].map((u) => <line key={`${c}-${u}`} className="seam" x1={((c + u) / load) * W} x2={((c + u) / load) * W} y1={PAD} y2={H - PAD} />))}
          <polyline className="line" points={pts.join(" ")} />
          <line className="cur" x1={(t / 100) * W} x2={(t / 100) * W} y1={0} y2={H} />
        </svg>
        <span className="dot" style={{ left: `${t}%`, top: `${(y(at(t)) / H) * 100}%` }} aria-hidden="true" />
        <span className="old-lbl" style={{ top: `${(y(0) / H) * 100}%` }} aria-hidden="true">where it started</span>
      </div>
      <p className="cv-phases" aria-hidden="true">
        {Array.from({ length: load }, (_, c) => (
          <span key={c} className="cyc" style={{ width: `${100 / load}%` }}>
            <span style={{ width: "46%" }} className={ph.cycle === c + 1 && ph.phase === "stimulus" ? "on" : ""}>stimulus</span>
            <span style={{ width: "16%" }} className={ph.cycle === c + 1 && ph.phase === "recovery" ? "on" : ""}>{load > 2 ? "rec." : "recovery"}</span>
            <span style={{ width: "38%" }} className={ph.cycle === c + 1 && ph.phase === "adaptation" ? "on" : ""}>{load > 2 ? "adapt." : "adaptation"}</span>
          </span>
        ))}
      </p>
      <p className="cv-acts">
        <button type="button" className="btn" onClick={() => setLoad(load + 1)} disabled={load >= 4}>Load it again <kbd className="k">+</kbd></button>
        {load > 1 && <button type="button" className="lk" onClick={() => setLoad(1)}>One cycle</button>}
        <span className="note">Drag along the curve, or use ← →. An illustration of the idea, not data.</span>
      </p>
    </div>
  );
}
