// Read-only relay for the cockpit's live panes (Vercel Edge Function). It holds no credentials and only makes unauthenticated
// GETs to an allowlist: the account's public GitHub API paths, its Substack feed, and one weather URL. Every other path gets 403
// and is never fetched. Path and query must match narrow character classes and ".." is rejected, so GitHub requests stay on
// api.github.com under that account's paths. vite.config.ts serves the same relay in development.
export const config = { runtime: "edge" };

const GITHUB_RE = /^\/api\/github\/((?:users\/bmjcoding|repos\/bmjcoding\/[\w.-]+)(?:\/[\w./-]*)?)$/;
const QUERY_RE = /^\?[\w=&-]*$/;

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;
  let target: string | null = null;

  const gh = path.match(GITHUB_RE);
  if (gh && !gh[1].includes("..")) {
    target = `https://api.github.com/${gh[1]}${QUERY_RE.test(url.search) ? url.search : ""}`;
  } else if (path === "/api/substack/feed") {
    target = "https://stoictechnologist.substack.com/feed";
  } else if (path === "/api/weather") {
    target =
      "https://api.open-meteo.com/v1/forecast?latitude=32.78&longitude=-96.8&current=temperature_2m,weather_code,wind_speed_10m,is_day&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FChicago";
  }

  if (!target) {
    return new Response(JSON.stringify({ event: "deny", reason: "not-allowlisted", status: 403 }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  try {
    const upstream = await fetch(target, {
      headers: {
        "User-Agent": "baileymjones.com",
        Accept: "application/vnd.github+json, application/json, application/rss+xml, */*",
      },
      signal: AbortSignal.timeout(8000),
    });
    const body = await upstream.arrayBuffer();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
        "Cache-Control": upstream.ok ? "public, s-maxage=300, stale-while-revalidate=60" : "no-store",
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ event: "error", reason: String((err as Error).message || err) }), {
      status: 502,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
}
