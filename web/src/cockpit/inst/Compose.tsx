// Contact, opened: a message composed in the pane and sent with the keyboard. Sending hands it to the visitor's own mail app
// (a mailto: with the subject and body filled in); this page sends nothing itself. As on the front page, his address is never
// printed: the sealed route in run.ts puts it together on the way out, and the proxy writes the mail down.
// The draft lives in this component's memory, for as long as the cockpit is mounted: the run. Nothing is stored.
import * as React from "react";
import { isComposingKey } from "@srasyndicate/basalt";

import { Ext, LINKS } from "../content";
import { sealedAddress } from "../../run";

export interface Draft { subject: string; body: string }
export function Compose({ draft, setDraft, onSent, onLeave, subjectRef }: { draft: Draft; setDraft: (d: Draft) => void; onSent: (subject: string) => void; onLeave: (to: string, href: string) => void; subjectRef: React.RefObject<HTMLInputElement | null> }) {
  const { subject, body } = draft;
  const setSubject = (v: string) => setDraft({ subject: v, body });
  const setBody = (v: string) => setDraft({ subject, body: v });
  const [sent, setSent] = React.useState(false);

  const send = () => {
    if (!body.trim() && !subject.trim()) return;
    const href = `${sealedAddress()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    onSent(subject.trim());
    setSent(true);
    window.location.href = href;
  };
  const keys = (e: React.KeyboardEvent) => {
    if (isComposingKey(e.nativeEvent)) return;
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); }
  };
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <div className="compose">
      <form className="mail" onSubmit={(e) => { e.preventDefault(); send(); }} onKeyDown={keys}>
        <div className="m-row"><span className="m-k">to</span><span className="m-v">Bailey M. Jones <span className="dim">the proxy adds his address</span></span></div>
        <label className="m-row"><span className="m-k">subject</span><input ref={subjectRef} value={subject} onChange={(e) => { setSubject(e.target.value); setSent(false); }} spellCheck autoComplete="off" placeholder="what it is about" /></label>
        <label className="m-row m-body"><span className="m-k">message</span><textarea value={body} onChange={(e) => { setBody(e.target.value); setSent(false); }} rows={7} placeholder="write here" /></label>
        <div className="m-foot">
          <span className="dim tnum">{words} {words === 1 ? "word" : "words"}</span>
          {sent && <span className="dim" role="status">Handed to your mail app.</span>}
          <span className="sp" />
          <button type="submit" className="btn btn-ink" disabled={!body.trim() && !subject.trim()}>Send <kbd className="k">⌘⏎</kbd></button>
        </div>
      </form>
      <div className="elsewhere">
        <h4 className="sub">Or find him here</h4>
        <ul className="links">
          {LINKS.map((l) => <li key={l.key}><span className="lbl">{l.label}</span><Ext href={l.href} text={l.text} onLeave={onLeave} /></li>)}
          <li><span className="lbl">based</span><span>Dallas–Fort Worth, Texas</span></li>
        </ul>
        <p className="note">Sending opens your own mail app with this filled in. The draft is kept in this tab until you close it.</p>
      </div>
    </div>
  );
}
