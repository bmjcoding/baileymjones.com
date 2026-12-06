// Stoic Technologist, opened: a reader's view of what it covers. The pane leaves the character grid for a reading measure, in the
// reader's choice of face and size. The posts listed are the ones the Substack feed returns through the relay (title, subtitle,
// date, link), with where they came from and when; none is invented, and when the feed cannot be had the page says so.
import * as React from "react";

import { Ext, link } from "../content";

export function Reader({ face, size, set, onLeave, posts }: { face: "mono" | "sans"; size: 0 | 1 | 2; set: (p: { face?: "mono" | "sans"; size?: 0 | 1 | 2 }) => void; onLeave: (to: string, href: string) => void; posts?: React.ReactNode }) {
  const sub = link("substack");
  return (
    <div className="reader">
      <p className="rd-bar">
        <span className="dim">reader</span>
        <button type="button" className="seg" aria-pressed={face === "sans"} onClick={() => set({ face: "sans" })}>Geist</button>
        <button type="button" className="seg" aria-pressed={face === "mono"} onClick={() => set({ face: "mono" })}>Geist Mono</button>
        <span className="sp" />
        <button type="button" className="seg" onClick={() => set({ size: Math.max(0, size - 1) as 0 | 1 | 2 })} disabled={size === 0}>smaller</button>
        <button type="button" className="seg" onClick={() => set({ size: Math.min(2, size + 1) as 0 | 1 | 2 })} disabled={size === 2}>larger</button>
      </p>
      <article className="page" data-face={face} data-size={size}>
        <p className="by">by Bailey Jones · on LinkedIn and Substack</p>
        <h3>Stoic Technologist</h3>
        <p className="lead">Short posts on LinkedIn, longer essays on Substack. He writes about three things:</p>
        <ol className="themes">
          <li><span className="no">1</span>AI operations.</li>
          <li><span className="no">2</span>Leadership without a title.</li>
          <li><span className="no">3</span>Discipline and deep work.</li>
        </ol>
        {posts}
        <p className="lead">The essays are on Substack.</p>
        <p><Ext href={sub.href} text={sub.text} onLeave={onLeave} /></p>
      </article>
    </div>
  );
}
