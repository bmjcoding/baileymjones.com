// Sets p16-run's cockpit beside p17-w's, both at 1440 by 900 in dark, as one image: shots/p17-w-before-after.png
//   node .review/director/apps/p17-w/before-after.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = path.resolve(here, "..", "..", "shots");
const MAIN = path.resolve(process.env.BASALT_ROOT ?? path.resolve(here, "../../../..", "basalt"));
const { chromium } = createRequire(path.join(MAIN, "packages", "react", "package.json"))("playwright");
const uri = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const before = uri(path.join(MAIN, ".review", "director", "shots", "p16-run-1440-dark-live.png"));
const after = uri(path.join(shots, "p17-w-1440-dark-arrive.png"));
const html = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; padding: 40px; background: #050506; color: #a9a8a1; font: 400 14px/22px ui-monospace, Menlo, monospace; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; width: 2960px; }
  figure { margin: 0; } img { display: block; width: 1440px; height: 900px; border: 1px solid #29292c; } figcaption { margin-top: 14px; } b { color: #edece7; font-weight: 500; }
</style>
<figure><img src="${before}"><figcaption><b>Before: p16-run.</b> Four panes at one weight; eighteen rows of three kinds in one list; six source stamps; the session and the activity tail hold the right third.</figcaption></figure>
<figure><img src="${after}"><figcaption><b>After: p17-w.</b> One column. His name leads; "now" beside it; one table of what opens, the cursor on its first row; the session and the sources are the button on the status line.</figcaption></figure>`;
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 3040, height: 1040 }, deviceScaleFactor: 1 })).newPage();
await p.setContent(html);
await p.screenshot({ path: path.join(shots, "p17-w-before-after.png"), fullPage: true });
await b.close();
console.log("p17-w-before-after.png");
