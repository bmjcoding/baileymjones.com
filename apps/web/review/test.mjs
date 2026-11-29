// Checks the join and the cockpit's promises on the built app. Needs the relay: http://127.0.0.1:4400/api/…
//   node .review/director/apps/p17-w/test.mjs
// p16-run's checks, moved to where things now are (the session is in the drawer, the repositories are on the first screen), and
// new ones for what p17-w adds: the first screen and its cursor, the drawer, the activity as a record, the layouts, and that
// nothing on the first screen moves when the wire answers, fails or is filtered.
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const basaltRoot = path.resolve(process.env.BASALT_ROOT ?? path.resolve(here, "../../../..", "basalt"));
const { chromium } = createRequire(path.join(basaltRoot, "packages", "react", "package.json"))("playwright");
const url = "file://" + path.resolve(here, "..", "..", ".out", "p17-w", "index.html");
const b = await chromium.launch();
let bad = 0;
const check = (name, got, want = true) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", name, ok ? "" : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };

async function open(extra = "", opts = {}) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const p = await c.newPage();
  const asked = [];
  p.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) asked.push(r.url().replace("http://127.0.0.1:4400", "")); });
  p.on("pageerror", (e) => { bad++; console.log("FAIL page error:", e.message); });
  await c.route((u) => !u.href.startsWith("file:") && !u.href.startsWith("http://127.0.0.1:4400/api/"), (r) => r.abort());
  await p.goto(url + extra);
  await p.waitForTimeout(1200);
  return { p, c, asked };
}
const k = async (p, ...ks) => { for (const x of ks) { await p.keyboard.press(x); await p.waitForTimeout(90); } };
const ask = async (p, s) => { await p.keyboard.type(s); await k(p, "Enter"); await p.waitForTimeout(200); };
const cmd = async (p, s) => { await k(p, "Shift+Semicolon"); await p.waitForSelector(".cmdline input:focus"); await p.keyboard.type(s); await k(p, "Enter"); await p.waitForTimeout(220); };
const room = (p) => p.evaluate(() => document.documentElement.dataset.room);
const hash = (p) => p.evaluate(() => location.hash);
const text = (p, sel) => p.evaluate((s) => document.querySelector(s)?.textContent ?? "", sel);
const has = (p, sel) => p.evaluate((s) => !!document.querySelector(s), sel);
const focus = (p) => p.evaluate(() => document.activeElement?.id || document.activeElement?.className || "");
const stored = (p) => p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
const railRecord = (p) => p.evaluate(() => document.querySelector(".rec-rail")?.textContent ?? "");
/** Where the first screen's table and each of its rows sit, to the pixel: what must not move. */
const places = (p) => p.evaluate(() => [...document.querySelectorAll(".hbar, .hrow.prim, .grp.code .gl")].map((e) => Math.round(e.getBoundingClientRect().top * 10) / 10).join(","));

// ── The front page asks for nothing, and the cockpit is not there until it is opened ──
{
  const { p, c, asked } = await open();
  await p.mouse.wheel(0, 900); await p.waitForTimeout(1500);
  await ask(p, "curl example.com");
  check("front page: no request", asked.length, 0);
  check("front page: nothing stored", await stored(p), 0);
  check("front page: the cockpit is not mounted", await has(p, ".ck"), false);
  check("front page: the address is clean", await hash(p), "");
  const id = (await railRecord(p)).match(/run ([0-9a-f]{12})/)?.[1];

  // ── In, by the command ──
  await ask(p, "cockpit");
  await p.waitForTimeout(2500);
  check("cockpit: opened", await room(p), "cockpit");
  check("cockpit: address names the view", await hash(p), "#/now");
  check("cockpit: asked only the relay", asked.every((u) => u.startsWith("/api/")) && asked.length >= 4, true);
  check("cockpit: same run", (await text(p, ".runlk")).includes(`run ${id.slice(0, 6)}`), true);

  // ── The first screen: one thing leads, one table under it, and the machinery is shut ──
  check("first screen: one h1, his name", await p.evaluate(() => [...document.querySelectorAll(".ck h1")].map((h) => h.textContent)), ["Bailey M. Jones"]);
  check("first screen: his name is the largest type on it", await p.evaluate(() => { const big = Math.max(...[...document.querySelectorAll(".ck .app *")].filter((e) => e.childElementCount === 0 && e.textContent.trim() && e.getClientRects().length).map((e) => parseFloat(getComputedStyle(e).fontSize))); return parseFloat(getComputedStyle(document.querySelector(".lead .nmx")).fontSize) === big; }), true);
  check("first screen: no panes, no session, no activity tail", [await has(p, ".pane.nav"), await has(p, ".pane.log"), await has(p, ".pane.act")], [false, false, false]);
  check("first screen: the work, the writing and the way to reach him", await p.evaluate(() => document.querySelectorAll(".hrow.prim").length), 7);
  check("first screen: the cursor is on the first piece of work, with focus", await focus(p), "h-blacksand");
  check("first screen: fits the window at 1440 by 900", await p.evaluate(() => { const s = document.querySelector(".main .scroll"); return s.scrollHeight <= s.clientHeight + 1; }), true);
  check("status line: says how the sources stand", /4 of 4 sources answered \d\d:\d\d:\d\d/.test(await text(p, ".inspbtn")), true);
  check("first screen: live blocks carry their source and the time", await p.evaluate(() => [...document.querySelectorAll(".brief .tap")].every((t) => /github \d\d:\d\d:\d\d/.test(t.textContent)) && document.querySelectorAll(".brief .tap").length === 2), true);

  // ── The drawer: the session and the sources, one key away ──
  await k(p, "i"); await p.waitForTimeout(300);
  check("drawer: open, and it is a view", [await has(p, ".pane.log.drawer"), await hash(p)], [true, "#/now?inspect=1"]);
  const log = await text(p, ".pane.log .tail");
  check("session: the sandbox's refusal is already there", log.includes("deny example.com:443"), true);
  check("session: what was read is already there", /read (bailey|now)/.test(log), true);
  check("session: every fetch is a line", ["github/repos", "github/events", "substack/feed", "weather"].every((s) => log.includes(s)), true);
  check("drawer: every source, and what is refused", await p.evaluate(() => [...document.querySelectorAll(".ss-row")].map((r) => r.firstElementChild.textContent.replace(/: open.*/, ""))), ["github/repos", "github/events", "substack/feed", "weather", "anything else"]);
  await k(p, "Escape"); await p.waitForTimeout(250);
  check("drawer: esc puts it away, and focus goes back to the cursor", [await has(p, ".pane.log"), await hash(p), await focus(p)], [false, "#/now", "h-blacksand"]);

  // ── The cursor: moving it changes nothing; Enter opens; esc comes back to the same row ──
  await k(p, "j", "j");
  check("cursor: moved, and the view did not change", [await focus(p), await hash(p)], ["h-n1", "#/now"]);
  await k(p, "Enter"); await p.waitForTimeout(200);
  check("cursor: Enter opens the row", [await hash(p), (await text(p, ".path")).replace(/\s+/g, " ")], ["#/n1", "Bailey M. Jones/work/N1"]);
  await k(p, "Escape"); await p.waitForTimeout(250);
  check("esc: back on the first screen, on the row it left", [await hash(p), await focus(p)], ["#/now", "h-n1"]);

  // ── Single letters act only while the cockpit has focus; typing is typing. A filter moves nothing. ──
  const before = await places(p);
  await k(p, "Slash"); await p.keyboard.type("lutq");
  check("typing in the filter is typing", await p.evaluate(() => document.querySelector(".filter input").value), "lutq");
  check("…and did not leave", await room(p), "cockpit");
  await k(p, "Escape"); await k(p, "Slash"); await p.keyboard.type("sh"); await p.waitForTimeout(150);
  check("filter: what does not match steps down, where it is", [await p.evaluate(() => document.querySelectorAll(".hrow.off").length > 0 && document.querySelectorAll(".hrow:not(.off)").length > 0), await places(p)], [true, before]);
  await k(p, "Escape"); await p.waitForTimeout(150);

  // ── One view state: undo, the address and the log agree (p13-deck's checks) ──
  await cmd(p, "open n1"); check("open n1", await hash(p), "#/n1");
  await cmd(p, "day fri"); check("day fri", await hash(p), "#/n1?day=5");
  await cmd(p, "layout split"); check("layout", await hash(p), "#/n1?layout=split&day=5");
  check("layout split: the panes are there", [await has(p, ".pane.nav"), await has(p, ".pane.log:not(.drawer)"), await has(p, ".pane.act")], [true, true, false]);
  await k(p, "u"); check("undo layout", await hash(p), "#/n1?day=5");
  await k(p, "u"); check("undo day", await hash(p), "#/n1");
  await k(p, "Shift+U"); check("redo day", await hash(p), "#/n1?day=5");
  await k(p, "Escape"); await p.waitForTimeout(250);
  check("first screen: the row says where its instrument was left", (await text(p, ".hrow.prim:nth-child(3) .un")).includes("Friday"), true);
  await p.click(".hrow.repo .hopen >> nth=0"); await p.waitForTimeout(1200);
  check("a repository is a view", (await hash(p)).startsWith("#/repo:"), true);
  check("…with its record", (await text(p, ".repo-rec")).includes("Last commits on"), true);
  await k(p, "u"); check("…and undoes, to the first screen", await hash(p), "#/now");
  await k(p, "u"); check("…and again, to where it was", await hash(p), "#/n1?day=5");

  // ── The panes are a layout away, and the old name for the record alone still means the column ──
  await k(p, "l"); await p.waitForTimeout(350);
  check("l: deck, all four panes", [await hash(p), await has(p, ".pane.nav"), await has(p, ".pane.act"), await has(p, ".pane.log")], ["#/n1?layout=deck&day=5", true, true, true]);
  await k(p, "l", "l"); await p.waitForTimeout(350);
  check("l, l: split, then the column again", await hash(p), "#/n1?day=5");
  await cmd(p, "layout focus");
  check("layout focus: the column", [await hash(p), await has(p, ".pane.nav")], ["#/n1?day=5", false]);
  await cmd(p, "activity"); await p.waitForTimeout(300);
  check("activity: a record, newest first", [await hash(p), await p.evaluate(() => { const t = [...document.querySelectorAll(".act-rec .ev time")].map((x) => x.dateTime); return t.length > 1 && t.every((x, i) => !i || x <= t[i - 1]); })], ["#/activity", true]);

  // ── A refusal made here is real, and is in the sandbox's record ──
  await cmd(p, "get example.com"); await p.waitForTimeout(600);
  check("relay refusal: the record says deny", (await text(p, ".fetch-rec")).includes("403") && (await text(p, ".fetch-rec .dh")).trim(), "deny");
  check("relay refusal: counted in the cockpit", (await text(p, ".runlk")).includes("2 denied"), true);
  await k(p, "Escape", "2", "Enter"); await p.keyboard.type("curl pastebin.com"); await k(p, "Enter");
  check("instrument: l and u typed in the prompt stay", await hash(p), "#/blacksand");
  check("instrument refusal: counted", (await text(p, ".runlk")).includes("3 denied"), true);

  // ── Out, by one key; the run goes on, and the sandbox knows ──
  await k(p, "Escape", "q"); await p.waitForTimeout(300);
  check("q: back in the sandbox", await room(p), "sandbox");
  check("q: the address is clean again", await hash(p), "");
  check("sandbox: the record counts the cockpit's refusals", (await railRecord(p)).includes("3 denied"), true);
  check("sandbox: still running", (await railRecord(p)).includes(`run ${id}: running`), true);
  check("sandbox: reading in the cockpit was counted", /read: [2-5] files/.test(await railRecord(p)), true);
  check("sandbox: the line typed to leave is the last thing printed", (await p.evaluate(() => [...document.querySelectorAll(".block-cmd")].pop().textContent)), "cockpit");
  const n1 = asked.length;
  await p.waitForTimeout(1500);
  check("sandbox: nothing is asked for while it is on show", asked.length, n1);

  // ── In again by the button, out by the browser's Back, in by Forward ──
  await p.evaluate(() => [...document.querySelectorAll(".btn")].find((x) => x.textContent === "Open the cockpit").click()); await p.waitForTimeout(400);
  check("button: in", await room(p), "cockpit");
  check("the cockpit kept its place", await hash(p), "#/blacksand");
  await p.goBack(); await p.waitForTimeout(300);
  check("Back: the sandbox", await room(p), "sandbox");
  await p.goForward(); await p.waitForTimeout(300);
  check("Forward: the cockpit", await room(p), "cockpit");

  // ── Ending it here ends it in both, and leaves the one record ──
  await cmd(p, "end"); await p.waitForTimeout(2700);
  check("end: the one record", (await text(p, ".rec-final")).includes(`run ${id}: completed`), true);
  check("end: the refusals are in it", (await text(p, ".rec-final")).includes("3 denied"), true);
  check("end: the cockpit is gone", await has(p, ".ck"), false);
  check("end: the address is clean", await hash(p), "");
  check("end: nothing stored", await stored(p), 0);
  await p.click("text=Start a new run"); await p.waitForTimeout(600);
  const n0 = asked.length; await p.waitForTimeout(800);
  check("new run: a fresh sandbox, and nothing asked for", [await room(p), asked.length - n0, await has(p, ".ck")], ["sandbox", 0, false]);
  await c.close();
}

// ── Marking two pieces of work on the first screen compares them; replay plays the visit back and returns ──
{
  const { p, c } = await open();
  await ask(p, "cockpit"); await p.waitForTimeout(1500);
  await k(p, "Space", "j", "j", "j", "Space"); await p.waitForTimeout(300);
  check("compare: two marks on the first screen", [await hash(p), await has(p, ".cmp-grid")], ["#/blacksand+basalt", true]);
  await k(p, "Escape", "Escape"); await p.waitForTimeout(300);
  check("compare: esc closes it, esc again is the first screen", await hash(p), "#/now");
  await cmd(p, "replay"); await p.waitForTimeout(600);
  check("replay: under way, with a way to stop", (await text(p, ".replay")).includes("replaying"), true);
  await p.waitForTimeout(4800);
  check("replay: over, and back where it began", [await has(p, ".replay"), await hash(p)], [false, "#/now"]);
  await cmd(p, "share");
  check("share: says what it copied", (await text(p, ".msg")).includes("#/now"), true);
  await c.close();
}

// ── exit, typed inside Blacksand's instrument, is the sandbox's own exit ──
{
  const { p, c } = await open();
  await ask(p, "cockpit"); await p.waitForTimeout(800);
  await k(p, "2", "Enter"); await p.keyboard.type("sudo rm -rf /"); await k(p, "Enter");
  await k(p, "Escape", "q"); await p.waitForTimeout(300);
  check("rm in the instrument deleted the visitor's copy in the sandbox", await p.evaluate(() => document.querySelectorAll(".block[data-file]").length), 0);
  await ask(p, "cockpit"); await p.waitForTimeout(400);
  await k(p, "Enter"); await p.keyboard.type("exit"); await k(p, "Enter"); await p.waitForTimeout(2700);
  check("exit in the instrument: the run ended", (await text(p, ".rec-final")).includes("completed"), true);
  await c.close();
}

// ── A shared link opens its view; the run still began here ──
{
  const { p, c } = await open("#/sra-syndicate?layout=split&at=78&load=2");
  check("shared link: the cockpit, at the view", [await room(p), await hash(p)], ["cockpit", "#/sra-syndicate?layout=split&at=78&load=2"]);
  await k(p, "q"); await p.waitForTimeout(300);
  check("shared link: q goes to the sandbox", [await room(p), await hash(p)], ["sandbox", ""]);
  await c.close();
}
{
  const { p, c } = await open("#/n1?layout=focus&inspect=1&day=5");
  check("shared link: p16-run's focus layout is the column, and the drawer comes with it", [await hash(p), await has(p, ".pane.log.drawer"), await has(p, ".pane.nav")], ["#/n1?inspect=1&day=5", true, false]);
  await c.close();
}

// ── Every source failing: it says so in each place, nothing is counted, and nothing has moved ──
{
  const live = await open();
  await ask(live.p, "cockpit"); await live.p.waitForTimeout(2500);
  const settled = await places(live.p);
  await live.c.close();
  const { p, c } = await open();
  await c.route("http://127.0.0.1:4400/api/**", (r) => r.abort());
  await ask(p, "cockpit"); await p.waitForTimeout(1500);
  check("down: now says so", (await text(p, ".nowb")).includes("unreachable right now"), true);
  check("down: the code says so", (await text(p, ".grp.code")).includes("Nothing to list right now."), true);
  check("down: the weather says so", (await text(p, ".wx")).includes("weather unreachable"), true);
  check("down: the writing says so", (await text(p, ".brief")).includes("Substack is unreachable right now."), true);
  check("down: the status line says so", (await text(p, ".inspbtn")).includes("4 of 4 sources unreachable"), true);
  check("down: the work is all still there", await p.evaluate(() => document.querySelectorAll(".hrow.prim").length), 7);
  check("down: nothing counted", (await text(p, ".runlk")).includes("0 allowed") && (await text(p, ".runlk")).includes("0 denied"), true);
  check("down: every row is where it is when the sources answer", await places(p), settled);
  await c.close();
}

// ── The PUBLIC switches, each off in turn ──
for (const [name, search, test] of [
  ["repos off", "?show=-repos", async (p, asked) => [asked.some((u) => u.includes("/repos")), await p.evaluate(() => document.querySelectorAll(".hrow.repo").length), (await text(p, ".now-rec")).includes("last push"), /t3blackout|agent-toolkit/.test(await text(p, ".ck"))]],
  ["posts off", "?show=-posts", async (p, asked) => [asked.some((u) => u.includes("substack")), (await text(p, ".now-rec")).includes("last essay")]],
  ["commit messages off", "?show=-commitMessages", async (p, asked) => { const home = /Refuse|Make CI|feat\(/.test(await text(p, ".ck")); await cmd(p, "activity"); return [asked.some((u) => u.includes("/commits")), home, /Refuse|Make CI|feat\(/.test(await text(p, ".ck")), !(await has(p, ".act-rec .ev"))]; }],
  ["others' repositories off", "?show=-othersRepos", async (p) => { await cmd(p, "activity"); return [/pingdotgg/.test(await text(p, ".act-rec")), !(await has(p, ".act-rec .ev"))]; }],
  ["hide", "?hide=t3blackout,MLCGC", async (p, asked) => [/t3blackout|mlcgc/.test(await text(p, ".ck")), asked.some((u) => u.includes("t3blackout"))]],
]) {
  const { p, c, asked } = await open(search);
  await ask(p, "cockpit"); await p.waitForTimeout(2600);
  const got = await test(p, asked);
  check(`${name}: not asked for, not shown`, got.every((x) => !x), true);
  await c.close();
}
{
  const { p, c } = await open("?show=-posts");
  await ask(p, "cockpit"); await p.waitForTimeout(1500);
  await cmd(p, "get substack/feed"); await p.waitForTimeout(1500);
  check("posts off: asked for by hand, the answer is not read", [(await text(p, ".fetch-rec")).includes("Asked for by you"), /Stimulants|Enchiridion/.test(await text(p, ".ck"))], [true, false]);
  await c.close();
}

// ── A phone: the column and nothing else; no sideways scroll; rows are 44px targets; the drawer is a page ──
{
  const { p, c } = await open("", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await p.locator(".btn", { hasText: "Open the cockpit" }).first().tap(); await p.waitForTimeout(2500);
  check("phone: in, at the top, no sideways scroll", [await room(p), await p.evaluate(() => scrollY), await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)], ["cockpit", 0, 0]);
  check("phone: every row is a 44px target", await p.evaluate(() => [...document.querySelectorAll(".hrow, .inspbtn, .backbtn, .cmdbtn")].every((e) => e.getBoundingClientRect().height >= 44)), true);
  await p.locator('[data-row="n1"]').tap(); await p.waitForTimeout(300);
  check("phone: a row opens its record, with a way back", [await hash(p), await p.evaluate(() => !!document.querySelector(".mback")?.getClientRects().length)], ["#/n1", true]);
  await p.locator(".main .mback").tap(); await p.waitForTimeout(300);
  await p.locator(".inspbtn").tap(); await p.waitForTimeout(300);
  check("phone: the drawer is a page of its own", [await hash(p), await p.evaluate(() => !!document.querySelector(".pane.log.drawer")?.getClientRects().length), await p.evaluate(() => !!document.querySelector(".pane.main")?.getClientRects().length), await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)], ["#/now?inspect=1", true, false, 0]);
  await c.close();
}

// ── Reduced motion: the run ends at once, from the cockpit ──
{
  const { p, c } = await open("", { reducedMotion: "reduce" });
  await ask(p, "cockpit"); await p.waitForTimeout(600);
  await cmd(p, "end"); await p.waitForTimeout(250);
  check("reduced motion: ended at once", (await text(p, ".rec-final")).includes("completed"), true);
  await c.close();
}
await b.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exitCode = bad ? 1 : 0;
