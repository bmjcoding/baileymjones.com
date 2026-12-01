// Basalt, opened: his design system's own components, running inside the cockpit. Nothing here is a picture of Basalt: these are
// @srasyndicate/basalt's React components and the kit's lit figure, on Basalt's tokens, with Basalt's theme and density applied to
// this board alone. The tokens view reads the values back from the stylesheet the board is using, live.
import * as React from "react";
import { Badge, Button, Checkbox, Field, Input, Kbd, Meter, Slider, Switch } from "@srasyndicate/basalt";
// Basalt's tokens and components, loaded with this board (the cockpit loads it lazily), so the front page never downloads them.
import "@srasyndicate/basalt/styles.css";

import { weight84 } from "kit/data";
import { LitFigure } from "kit/react";
import type { Spec, Theme } from "../state";

const TOKENS = [
  "--basalt-surface-page", "--basalt-surface-raised", "--basalt-text-primary", "--basalt-text-secondary", "--basalt-text-tertiary",
  "--basalt-border-hairline", "--basalt-border-focus", "--basalt-action-primary", "--basalt-radius-md", "--basalt-radius-lg",
  "--basalt-duration-fast", "--basalt-duration-base", "--basalt-ease-out",
];
const isColour = (name: string) => /surface|text|border|action/.test(name);

function Tokens({ board, stamp }: { board: React.RefObject<HTMLDivElement | null>; stamp: string }) {
  const [vals, setVals] = React.useState<[string, string][]>([]);
  const own = React.useRef<HTMLTableElement>(null);
  React.useLayoutEffect(() => {
    // Read the board from the table's own place: the board's ref is set after this table's layout effect (a parent's ref comes
    // after its children's effects), so when the board opened straight on its tokens, board.current was null and the table stayed empty.
    const el = own.current?.closest<HTMLDivElement>(".board") ?? board.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    setVals(TOKENS.map((t) => [t, cs.getPropertyValue(t).trim()]));
  }, [board, stamp]);
  return (
    <table ref={own} className="tok">
      <caption className="sr">Basalt tokens, read from this board’s stylesheet</caption>
      <thead><tr><th scope="col">token</th><th scope="col">value here, now</th></tr></thead>
      <tbody>
        {vals.map(([k, v]) => (
          <tr key={k}>
            <th scope="row"><code>{k.replace("--basalt-", "")}</code></th>
            <td>{isColour(k) && <span className="sw" style={{ background: `var(${k})` }} aria-hidden="true" />}<code>{v.length > 44 ? v.slice(0, 43) + "…" : v}</code></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Specimen({ spec, stheme, dense, page, set, did }: {
  spec: Spec; stheme: "" | Theme; dense: boolean; page: Theme;
  set: (patch: { spec?: Spec; stheme?: "" | Theme; dense?: boolean }) => void;
  /** Something was pressed on the board: one line for the session log. */
  did: (text: string) => void;
}) {
  const board = React.useRef<HTMLDivElement>(null);
  const theme = stheme || page;
  const [minutes, setMinutes] = React.useState(30);
  const [floor, setFloor] = React.useState(true);
  return (
    <div className="spec">
      <div className="spec-bar">
        <span className="dim">specimen</span>
        {(["controls", "chart", "tokens"] as Spec[]).map((s) => <button key={s} type="button" className="seg" aria-pressed={spec === s} onClick={() => set({ spec: s })}>{s}</button>)}
        <span className="sp" />
        <span className="dim">theme</span>
        {(["", "dark", "light"] as const).map((s) => <button key={s || "page"} type="button" className="seg" aria-pressed={stheme === s} onClick={() => set({ stheme: s })}>{s || "page"}</button>)}
        <button type="button" className="seg" aria-pressed={dense} onClick={() => set({ dense: !dense })}>compact</button>
      </div>

      {/* The board: everything inside is Basalt, on its own tokens. data-own-keys: its controls keep their own keys. */}
      <div ref={board} className="board" data-theme={theme} data-density={dense ? "compact" : "default"} data-own-keys="">
        {spec === "controls" && (
          <div className="b-grid">
            <div className="b-row">
              <Button variant="primary" onClick={() => did("Pressed Basalt’s primary Button.")}>Quick start</Button>
              <Button variant="secondary" onClick={() => did("Pressed Basalt’s secondary Button.")}>Threat model</Button>
              <Button variant="ghost" onClick={() => did("Pressed Basalt’s ghost Button.")}>Docs</Button>
              <Button variant="danger" onClick={() => did("Pressed Basalt’s danger Button.")}>End the run</Button>
            </div>
            <div className="b-row">
              <Switch checked={floor} onCheckedChange={(c) => { setFloor(c); did(`Turned Basalt’s Switch ${c ? "on" : "off"}.`); }}>Egress floor</Switch>
              <Checkbox defaultChecked onCheckedChange={(c) => did(`${c ? "Checked" : "Unchecked"} Basalt’s Checkbox.`)}>Seal the audit log</Checkbox>
              <Badge status="success">verified-absent</Badge>
              <Badge status="danger">2 denied</Badge>
              <Kbd>⌘K</Kbd>
            </div>
            <div className="b-row b-wide">
              <Field label="Sandbox name"><Input defaultValue="visitor" /></Field>
              <Slider label="Run duration" min={0} max={60} value={minutes} onValueChange={(v) => setMinutes(v as number)} onValueCommitted={(v) => did(`Set Basalt’s Slider to ${v} minutes.`)} getValueText={(_, v) => `${v} minutes`} />
            </div>
            <Meter label="Model requests" value={35} max={200} target={150} targetLabel="Alert at" unit="requests" />
          </div>
        )}
        {spec === "chart" && <LitFigure kind="line" data={weight84} />}
        {spec === "tokens" && <Tokens board={board} stamp={`${theme}-${dense}`} />}
      </div>
      <p className="note">Basalt’s own components and its lit figure, running in this page on Basalt’s tokens. The cockpit around them is not Basalt.</p>
    </div>
  );
}
