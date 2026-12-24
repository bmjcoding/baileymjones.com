// "kit/…" and "brand/…" resolve to src/kit and src/brand. In development and preview, the server also serves /api/… through
// relay.ts, the allowlist api/[...path].ts uses in production.
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

import { relay, targetFor } from "./relay.ts";

const src = path.resolve(import.meta.dirname, "src");

// Successful answers are kept for five minutes, as the CDN does in production.
const kept = new Map<string, { at: number; type: string; body: Uint8Array }>();
async function api(method: string, pathAndQuery: string, res: ServerResponse) {
  const send = (status: number, type: string, body: string | Uint8Array) => { res.writeHead(status, { "Cache-Control": "no-store", "Content-Type": type }); res.end(body); };
  const target = targetFor(method, pathAndQuery);
  if (!target) return send(403, "application/json", JSON.stringify({ event: "deny", reason: "not-allowlisted", status: 403 }));
  const hit = kept.get(target);
  if (hit && Date.now() - hit.at < 300_000) return send(200, hit.type, hit.body);
  try {
    const { status, type, body } = await relay(target);
    if (status === 200) kept.set(target, { at: Date.now(), type, body });
    send(status, type, body);
  } catch (e) { send(502, "application/json", JSON.stringify({ event: "error", reason: e instanceof Error ? e.message : "the source did not answer" })); }
}
const devRelay = (): Plugin => {
  const handle = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const u = new URL(req.url ?? "/", "http://x");
    if (!u.pathname.startsWith("/api/")) return next();
    void api(req.method ?? "GET", u.pathname + u.search, res);
  };
  return { name: "relay", configureServer: (s) => { s.middlewares.use(handle); }, configurePreviewServer: (s) => { s.middlewares.use(handle); } };
};

export default defineConfig({
  plugins: [react(), devRelay()],
  resolve: { alias: { kit: path.join(src, "kit"), brand: path.join(src, "brand") } },
  // Vite 8's default lightningcss minifier rejects Basalt's ::picker(select):not(:popover-open).
  build: { target: "es2022", cssMinify: false },
});
