// "kit/…" and "brand/…" resolve to src/kit and src/brand. In development and preview, the server also serves /api/…, a local
// copy of the read-only relay in api/[...path].ts, with the same allowlist.
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const src = path.resolve(import.meta.dirname, "src");

// Allowlist: unauthenticated GETs to the account's public GitHub API paths, its Substack feed, and one weather URL. Anything
// else gets 403 and is never fetched. Path and query must match narrow character classes and ".." is rejected, so GitHub
// requests stay on api.github.com under that account's paths. Successful answers are cached for five minutes.
const kept = new Map<string, { at: number; status: number; type: string; body: Buffer }>();
async function api(p: string, search: string, res: ServerResponse) {
  const head = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
  let target: string | null = null;
  const gh = p.match(/^\/api\/github\/((?:users\/bmjcoding|repos\/bmjcoding\/[\w.-]+)(?:\/[\w./-]*)?)$/);
  if (gh && !gh[1].includes("..")) target = "https://api.github.com/" + gh[1] + (/^\?[\w=&-]*$/.test(search) ? search : "");
  else if (p === "/api/substack/feed") target = "https://stoictechnologist.substack.com/feed";
  else if (p === "/api/weather") target = "https://api.open-meteo.com/v1/forecast?latitude=32.78&longitude=-96.8&current=temperature_2m,weather_code,wind_speed_10m,is_day&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FChicago";
  if (!target) { res.writeHead(403, { ...head, "Content-Type": "application/json" }); return res.end(JSON.stringify({ event: "deny", reason: "not-allowlisted", status: 403 })); }
  const hit = kept.get(target);
  if (hit && Date.now() - hit.at < 300000) { res.writeHead(hit.status, { ...head, "Content-Type": hit.type, "X-Kept": "1" }); return res.end(hit.body); }
  try {
    const r = await fetch(target, { headers: { "User-Agent": "baileymjones.com", Accept: "application/vnd.github+json, application/json, application/rss+xml, */*" }, signal: AbortSignal.timeout(8000) });
    const body = Buffer.from(await r.arrayBuffer()), type = r.headers.get("content-type") || "application/octet-stream";
    if (r.ok) kept.set(target, { at: Date.now(), status: r.status, type, body });
    res.writeHead(r.status, { ...head, "Content-Type": type }); res.end(body);
  } catch (e) { res.writeHead(502, { ...head, "Content-Type": "application/json" }); res.end(JSON.stringify({ event: "error", reason: String((e as Error).message || e) })); }
}
const relay = (): Plugin => {
  const handle = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const u = new URL(req.url ?? "/", "http://x");
    if (!u.pathname.startsWith("/api/")) return next();
    void api(u.pathname, u.search, res);
  };
  return { name: "relay", configureServer: (s) => { s.middlewares.use(handle); }, configurePreviewServer: (s) => { s.middlewares.use(handle); } };
};

export default defineConfig({
  plugins: [react(), relay()],
  resolve: { alias: { kit: path.join(src, "kit"), brand: path.join(src, "brand") } },
  // Vite 8's default lightningcss minifier rejects Basalt's ::picker(select):not(:popover-open).
  build: { target: "es2022", cssMinify: false },
});
