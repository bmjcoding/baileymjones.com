// Read-only relay for the cockpit's live panes (Vercel Edge Function). It holds no credentials and makes only the unauthenticated
// GETs listed in ../relay.ts. Everything else gets 403 and is never fetched. vercel.json sends every /api/ path here, and the request
// keeps the address the page asked for. (A catch-all file name would not do: Vercel matches it one segment deep here, and adds the
// segment to the query.)
import { relay, targetFor } from "../relay.ts";

export const config = { runtime: "edge" };

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const target = targetFor(req.method, url.pathname + url.search);
  if (!target) return json(403, { event: "deny", reason: "not-allowlisted", status: 403 });
  try {
    const { status, type, body } = await relay(target);
    // A failure is kept briefly too, so repeating it doesn't spend GitHub's hourly allowance.
    const cache = status >= 200 && status < 300 ? "public, s-maxage=300, stale-while-revalidate=60" : "public, s-maxage=60";
    return new Response(body, { status, headers: { "Content-Type": type, "Cache-Control": cache } });
  } catch (err) {
    return json(502, { event: "error", reason: err instanceof Error ? err.message : "the source did not answer" });
  }
}
