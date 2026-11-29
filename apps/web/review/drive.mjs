// Drives the built app through its moments and screenshots each; checks sideways scroll, page errors and what was asked of the
// network on every one; with --axe, runs axe on each moment too.
//   node .review/director/apps/p17-w/drive.mjs [--light] [--narrow] [--wide] [--reduced] [--axe] [scene …]
// --wide is 1920 by 1080; --narrow is 390 by 844, as a phone. The default is 1440 by 900.
// The cockpit's live lines need the relay (node .review/director/dev.mjs, in any checkout): http://127.0.0.1:4400/api/…
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, "..", "..");
const basaltRoot = path.resolve(process.env.BASALT_ROOT ?? path.resolve(here, "../../../..", "basalt"));
const req = createRequire(path.join(basaltRoot, "packages", "react", "package.json"));
const { chromium } = req("playwright");
const axeSrc = fs.readFileSync(createRequire(path.join(basaltRoot, "package.json")).resolve("axe-core/axe.min.js"), "utf8");
const args = process.argv.slice(2);
const theme = args.includes("--light") ? "light" : "dark";
const narrow = args.includes("--narrow");
const wide = args.includes("--wide");
const reduced = args.includes("--reduced");
const axe = args.includes("--axe");
const only = args.filter((a) => !a.startsWith("--"));
const [w, h] = narrow ? [390, 844] : wide ? [1920, 1080] : [1440, 900];
const url = "file://" + path.join(dir, ".out", "p17-w", "index.html");
const b = await chromium.launch();
let failures = 0;

/** One moment. `net` says what the scene may ask the network for: "none" (the sandbox), "relay" (the cockpit), or "down" (the
 *  relay is cut off, to show every source failing). */
const shot = async (name, steps, { hash = "", search = "", clip, net = "relay", full = false } = {}) => {
  if (only.length && !only.includes(name)) return;
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: theme, isMobile: narrow, hasTouch: narrow, reducedMotion: reduced ? "reduce" : "no-preference" });
  const p = await c.newPage();
  const requests = [];
  p.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) requests.push(r.url()); });
  p.on("pageerror", (e) => { console.log(`[${name}] page error:`, e.message); failures++; });
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::ERR|XMLHttpRequest/.test(m.text())) { console.log(`[${name}] console:`, m.text()); failures++; } });
  // Nothing may leave for a real site from a test: a link that opens a new tab is stopped before it goes.
  await c.route((u) => !u.href.startsWith("file:") && !u.href.startsWith("http://127.0.0.1:4400/api/"), (r) => r.abort());
  if (net === "down") await c.route("http://127.0.0.1:4400/api/**", (r) => r.abort());
  p.cut = () => c.route("http://127.0.0.1:4400/api/**", (r) => r.abort());
  await p.goto(url + search + hash);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(900);
  try { await steps(p); } catch (e) { console.log(`[${name}] could not be driven: ${String(e.message).split("\n")[0]}`); failures++; await c.close(); return; }
  await p.waitForTimeout(600);
  const file = path.join(dir, "shots", `p17-w-${w}-${theme}-${name}${reduced ? "-reduced" : ""}.png`);
  if (clip) { const box = await p.locator(clip).first().boundingBox(); await p.screenshot({ path: file, clip: box }); } else await p.screenshot({ path: file, fullPage: full });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (sw > 0) { console.log(`[${name}] sideways scroll: ${sw}px`); failures++; }
  const stray = requests.filter((u) => net === "none" || !u.startsWith("http://127.0.0.1:4400/api/"));
  if (stray.length) { console.log(`[${name}] network:`, stray); failures++; }
  const kept = await p.evaluate(() => { try { return localStorage.length + sessionStorage.length + document.cookie.length; } catch { return 0; } });
  if (kept) { console.log(`[${name}] something was stored: ${kept}`); failures++; }
  if (axe) {
    await p.addScriptTag({ content: axeSrc });
    const r = await p.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
    if (r.length) { console.log(`[${name}] axe:`, r); failures += r.length; }
  }
  console.log(path.basename(file), net === "none" ? "" : `(${requests.length} relay requests)`);
  await c.close();
};
const keys = async (p, ...ks) => { for (const k of ks) { await p.keyboard.press(k); await p.waitForTimeout(110); } };
const type = (p, s) => p.keyboard.type(s, { delay: 20 });
/** A request typed at the sandbox's prompt. */
const ask = async (p, s) => { if (narrow) await p.click("#prompt"); await type(p, s); await keys(p, "Enter"); await p.waitForTimeout(250); };
/** A command on the cockpit's command line. */
const cmd = async (p, s) => { if (narrow) await p.click(".cmdbtn"); else await keys(p, "Shift+Semicolon"); await p.waitForSelector(".cmdline input:focus"); await type(p, s); await keys(p, "Enter"); await p.waitForTimeout(280); };
/** A visit so far: some reading (by scrolling), an allowed host, a refused one. Then the way in. */
const visit = async (p) => {
  await p.mouse.wheel(0, 700); await p.waitForTimeout(1500);
  await p.mouse.wheel(0, 700); await p.waitForTimeout(1500);
  await ask(p, "curl github.com");
  await ask(p, "curl example.com");
};
const enter = async (p) => { await ask(p, "cockpit"); await p.waitForTimeout(500); };
/** In by the button, as a pointer would: no keyboard focus ring on arrival. */
const enterByButton = async (p) => { const btn = p.locator(".btn", { hasText: "Open the cockpit" }).first(); await btn.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); if (narrow) await btn.tap(); else { await btn.click(); await p.mouse.move(700, 6); } await p.waitForTimeout(500); };
const settle = (p, ms = 1800) => p.waitForTimeout(ms);
/** Opens the drawer: the session and the sources. */
const drawer = async (p) => { if (narrow) await p.click(".inspbtn"); else await keys(p, "i"); await p.waitForTimeout(350); };
const row = (p, id) => p.click(`[data-row="${id}"]`);

// ── The front page: p9-run, as it was. It asks the network for nothing. ──
await shot("first", async () => {}, { net: "none" });
await shot("door", async (p) => { await p.evaluate(() => document.querySelector('[data-block="6"]').scrollIntoView({ block: "start" })); await p.waitForTimeout(300); }, { net: "none" });
await shot("denied", async (p) => { await ask(p, "curl example.com"); }, { net: "none" });

// ── The cockpit on arrival: by the button (a pointer), and by the command (keys, with a visit behind it) ──
await shot("arrive", async (p) => { await enterByButton(p); await settle(p, 7500); });
await shot("arrive-keys", async (p) => { await visit(p); await enter(p); await settle(p, 2500); });
await shot("arrive-paint", async (p) => { await enterByButton(p); await p.waitForTimeout(40); });
await shot("down", async (p) => { await enterByButton(p); await settle(p, 1500); }, { net: "down" });
await shot("down-drawer", async (p) => { await enter(p); await settle(p, 1200); await drawer(p); }, { net: "down" });
await shot("stale", async (p) => { await enter(p); await settle(p, 2500); await p.cut(); await cmd(p, "refresh"); await settle(p, 1200); });

// ── The machinery, opened: the drawer, the full list of sources, one request ──
await shot("drawer", async (p) => { await visit(p); await enter(p); await settle(p, 2500); await drawer(p); });
await shot("drawer-work", async (p) => { await ask(p, "curl example.com"); await enter(p); await settle(p, 2000); await cmd(p, "open n1"); await cmd(p, "day fri"); await cmd(p, "get example.com"); await settle(p, 500); await keys(p, "Escape"); await drawer(p); });
await shot("sources", async (p) => { await enter(p); await settle(p, 2500); await cmd(p, "sources"); });
await shot("refused", async (p) => { await enter(p); await settle(p, 1500); await cmd(p, "get example.com"); await settle(p, 600); });
await shot("session-zoom", async (p) => { await visit(p); await enter(p); await settle(p, 1500); if (narrow) await drawer(p); else await cmd(p, "zoom session"); });

// ── Each piece of work, opened ──
await shot("blacksand", async (p) => { await ask(p, "curl example.com"); await enter(p); await settle(p, 1500); if (narrow) { await row(p, "blacksand"); await p.click(".try .chip >> nth=0"); } else { await keys(p, "2", "Enter"); for (const c of ["curl pastebin.com", "open github", "cat ~/.ssh/id_ed25519"]) { await type(p, c); await keys(p, "Enter"); } } });
await shot("n1", async (p) => { await enter(p); await settle(p, 1500); if (narrow) await row(p, "n1"); else await cmd(p, "day wed"); });
await shot("sra", async (p) => { await enter(p); await settle(p, 1500); if (narrow) await row(p, "sra-syndicate"); else { await cmd(p, "open sra"); await keys(p, "Enter"); for (let i = 0; i < 14; i++) await p.keyboard.press("ArrowRight"); } });
await shot("basalt", async (p) => { await enter(p); await settle(p, 1500); if (narrow) await row(p, "basalt"); else await cmd(p, "open basalt"); });
await shot("castle", async (p) => { await enter(p); await settle(p, 1500); await row(p, "castle-nutrition"); });
await shot("writing", async (p) => { await enter(p); await settle(p, 2000); await row(p, "writing"); await settle(p, 500); });
await shot("contact", async (p) => { await enter(p); await settle(p, 1500); if (narrow) await row(p, "contact"); else { await cmd(p, "mail"); await type(p, "Agents in a regulated shop"); } });
await shot("repo", async (p) => { await enter(p); await settle(p, 2500); await p.waitForSelector(".hrow.repo", { timeout: 15000 }); await p.click(".hrow.repo .hopen >> nth=0"); await settle(p, 2200); });
await shot("activity", async (p) => { await enter(p); await settle(p, 2500); await cmd(p, "activity"); await settle(p, 400); });
await shot("compare", async (p) => { await enter(p); await settle(p, 1500); await cmd(p, "compare blacksand basalt"); });
// Back on the first screen after working in three of them: each row says the state its instrument was left in.
await shot("home-after", async (p) => { await ask(p, "curl example.com"); await enter(p); await settle(p, 2000); await cmd(p, "run curl pastebin.com"); await cmd(p, "day fri"); await cmd(p, "load"); await cmd(p, "home"); await settle(p, 300); });

// ── The way back, and the run ended ──
await shot("back", async (p) => { await visit(p); await enter(p); await settle(p, 1500); if (narrow) await p.click(".backbtn"); else await keys(p, "q"); await p.waitForTimeout(400); }, {});
await shot("refused-in-sandbox", async (p) => { await enter(p); await settle(p, 1500); await cmd(p, "get example.com"); await settle(p, 600); if (narrow) await p.click(".backbtn"); else await keys(p, "Escape", "q"); await p.waitForTimeout(400); if (!narrow) await ask(p, "log"); });
await shot("ending", async (p) => { await visit(p); await enter(p); await settle(p, 1500); await cmd(p, "end"); await p.waitForTimeout(100); });
await shot("ended", async (p) => { await visit(p); await enter(p); await settle(p, 1500); await cmd(p, "get example.com"); await settle(p, 500); await cmd(p, "end"); await p.waitForTimeout(2600); });

// ── The rest: the panes (a layout away), and what p16-run could do ──
if (!narrow) {
  await shot("deck", async (p) => { await enter(p); await settle(p, 2500); await keys(p, "l"); await settle(p, 500); });
  await shot("deck-blacksand", async (p) => { await enter(p); await settle(p, 2000); await cmd(p, "run curl pastebin.com"); await cmd(p, "layout deck"); await settle(p, 500); });
  await shot("split", async (p) => { await enter(p); await settle(p, 1500); await cmd(p, "run curl pastebin.com"); await cmd(p, "layout split"); });
  await shot("focus", async (p) => { await enter(p); await settle(p, 1500); await cmd(p, "open n1"); await cmd(p, "layout focus"); });
  await shot("filter", async (p) => { await enter(p); await settle(p, 2500); await keys(p, "Slash"); await type(p, "sh"); });
  await shot("marked", async (p) => { await enter(p); await settle(p, 2000); await keys(p, "Space"); });
  await shot("replay", async (p) => { await enter(p); await settle(p, 1500); await cmd(p, "open blacksand"); await cmd(p, "open n1"); await cmd(p, "day mon"); await cmd(p, "open sra"); await cmd(p, "replay"); await p.waitForTimeout(2300); });
  await shot("cmdline", async (p) => { await enter(p); await settle(p, 1500); await keys(p, "Shift+Semicolon"); await type(p, "la"); });
  await shot("help", async (p) => { await enter(p); await settle(p, 1500); await keys(p, "Shift+Slash"); });
  await shot("plain", async (p) => { await enter(p); await settle(p, 2500); await keys(p, "p"); });
  await shot("shared", async (p) => { await settle(p, 2500); }, { hash: "#/sra-syndicate?layout=split&at=78&load=2" });
  await shot("shared-repo", async (p) => { await settle(p, 3500); }, { hash: "#/repo:t3blackout" });
  await shot("shared-drawer", async (p) => { await settle(p, 3000); }, { hash: "#/n1?inspect=1&day=5" });
  // The PUBLIC switches, each off in turn.
  await shot("off-repos", async (p) => { await enter(p); await settle(p, 2500); }, { search: "?show=-repos" });
  await shot("off-posts", async (p) => { await enter(p); await settle(p, 2500); }, { search: "?show=-posts" });
  await shot("off-messages", async (p) => { await enter(p); await settle(p, 2500); await cmd(p, "activity"); }, { search: "?show=-commitMessages" });
  await shot("hide", async (p) => { await enter(p); await settle(p, 2500); }, { search: "?hide=t3blackout,mlcgc" });
} else {
  await shot("arrive-full", async (p) => { await enterByButton(p); await settle(p, 5000); }, { full: true });
  await shot("plain", async (p) => { await enter(p); await settle(p, 2500); await cmd(p, "plain"); });
}
await b.close();
if (failures) { console.log(`${failures} problem(s)`); process.exitCode = 1; } else console.log("no problems");
