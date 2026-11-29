// N1, opened: one synthetic athlete's week as an instrument. Steps against the plan, a day nobody recorded shown as an empty seat
// (never a zero), and the body-weight trend under the same seven columns. The data is kit/data's, which is made up and says so.
import * as React from "react";

import { steps14, weight84 } from "kit/data";
import { DAYS, WEEKS } from "../state";

const fmt = (n: number) => n.toLocaleString("en-US");
const at = (iso: string) => new Date(iso + "T00:00:00Z");
/** "Wed", "Oct 28", and "Wednesday, Oct 28": the same day three ways, in US order. */
const dayShort = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short" }).format(at(iso));
const dayDate = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(at(iso));
const dayNum = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "numeric" }).format(at(iso));
const dayLabel = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric" }).format(at(iso));

/** The seven-day trend of weight at each day: the mean of the readings in the seven days ending there. */
function trendAt(iso: string): number | null {
  const i = weight84.days.indexOf(iso);
  if (i < 0) return null;
  const xs = weight84.values.slice(Math.max(0, i - 6), i + 1).filter((v): v is number => v != null);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

export function Week({ week, day, setWeek, setDay }: { week: 0 | 1; day: number; setWeek: (w: 0 | 1) => void; setDay: (d: number) => void }) {
  const at = week * 7;
  const days = steps14.days.slice(at, at + 7);
  const vals = steps14.values.slice(at, at + 7);
  const plan = (steps14.plan as number[]).slice(at, at + 7);
  const top = 12000;
  const seen = vals.filter((v): v is number => v != null);
  const over = vals.filter((v, i) => v != null && v >= plan[i]).length;
  const avg = seen.length ? Math.round(seen.reduce((a, b) => a + b, 0) / seen.length) : 0;
  const trend = days.map(trendAt);
  const tMin = Math.min(...(trend.filter(Boolean) as number[])) - 0.4;
  const tMax = Math.max(...(trend.filter(Boolean) as number[])) + 0.4;
  const v = vals[day];
  const reason = steps14.reasons?.[days[day]];
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent) => {
    let d: number | null = null;
    if (e.key === "ArrowRight") d = Math.min(6, day + 1);
    else if (e.key === "ArrowLeft") d = Math.max(0, day - 1);
    else if (e.key === "Home") d = 0;
    else if (e.key === "End") d = 6;
    else if (e.key === "[" || e.key === "]") { e.preventDefault(); e.stopPropagation(); setWeek(e.key === "[" ? 0 : 1); return; }
    if (d == null) return;
    e.preventDefault();
    e.stopPropagation();
    setDay(d);
    refs.current[d]?.focus();
  };

  return (
    <div className="week">
      <p className="illus"><span className="tag">illustration</span> A synthetic athlete’s week, made up to show the instrument. Not a real person’s data.</p>

      <div className="wk-head">
        <div className="wk-read" aria-live="polite">
          <p className="rd-day">{DAYS[day]}, {dayDate(days[day])}</p>
          {v == null
            ? <p className="rd-fig"><span className="missing">not recorded</span><span className="dim"> {reason ?? ""}</span></p>
            : <p className="rd-fig"><span className="tnum">{fmt(v)}</span><span className="unit">steps</span><span className="dim tnum">plan {fmt(plan[day])} · {v >= plan[day] ? `${fmt(v - plan[day])} over` : `${fmt(plan[day] - v)} under`}</span></p>}
        </div>
        <p className="wk-nav">
          <button type="button" className="lk" onClick={() => setWeek(0)} aria-pressed={week === 0}>Oct 26</button>
          <button type="button" className="lk" onClick={() => setWeek(1)} aria-pressed={week === 1}>Nov 2</button>
          <kbd className="k">[</kbd><kbd className="k">]</kbd>
        </p>
      </div>

      <div className="wk-chart" role="group" aria-label={`Steps, ${WEEKS[week]}. Arrow keys move between days.`} onKeyDown={onKey} style={{ ["--plan" as string]: plan[day] / top }}>
        <div className="wk-plan" aria-hidden="true"><span>plan {fmt(plan[day])}</span></div>
        {days.map((iso, i) => {
          const x = vals[i];
          return (
            <button
              key={iso}
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              className={"wk-col" + (i === day ? " on" : "") + (x == null ? " gap" : "") + (x != null && x >= plan[i] ? " met" : "")}
              aria-pressed={i === day}
              tabIndex={i === day ? 0 : -1}
              aria-label={`${dayLabel(iso)}: ${x == null ? `not recorded${steps14.reasons?.[iso] ? `, ${steps14.reasons[iso]}` : ""}` : `${fmt(x)} steps, plan ${fmt(plan[i])}`}`}
              onClick={() => setDay(i)}
            >
              <span className="seat">{x == null ? <span className="empty" /> : <span className="bar" style={{ height: `${Math.min(100, (x / top) * 100)}%` }} />}</span>
              <span className="d">{dayShort(iso)}</span>{" "}
              <span className="dn tnum">{dayNum(iso)}</span>
            </button>
          );
        })}
      </div>

      <div className="wk-trend" aria-label="Body weight, seven-day trend">
        <span className="lbl">weight, 7-day trend</span>
        <span className="tr-plot" aria-hidden="true">
          <svg viewBox="0 0 700 44" preserveAspectRatio="none" focusable="false">
            <polyline points={trend.map((t, i) => (t == null ? "" : `${i * 100 + 50},${6 + (1 - (t - tMin) / (tMax - tMin)) * 32}`)).join(" ")} />
          </svg>
          {trend.map((t, i) => (t == null ? null : <i key={i} className={i === day ? "on" : ""} style={{ left: `${(i * 100 + 50) / 7}%`, top: `${((6 + (1 - (t - tMin) / (tMax - tMin)) * 32) / 44) * 100}%` }} />))}
        </span>
        <span className="vals">{trend.map((t, i) => <span key={i} className={"tnum" + (i === day ? " on" : "")}>{t == null ? "–" : t.toFixed(1)}</span>)}</span>
      </div>

      <dl className="wk-sum">
        <div><dt>recorded</dt><dd className="tnum">{seen.length} of 7 days</dd></div>
        <div><dt>at or over plan</dt><dd className="tnum">{over} of {seen.length}</dd></div>
        <div><dt>average</dt><dd className="tnum">{fmt(avg)} <span className="dim">on the days recorded</span></dd></div>
        <div><dt>trend</dt><dd className="tnum">{trend[0]?.toFixed(1)} → {trend[6]?.toFixed(1)} lb</dd></div>
      </dl>
    </div>
  );
}
