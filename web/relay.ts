// The relay's whole allowlist: each request the cockpit makes, matched on its exact path and query. Anything else is refused and
// never fetched, so the relay can't be pointed at other GitHub paths (archives included) or made to miss its cache with made-up
// queries. Used by api/[...path].ts in production and vite.config.ts in development.
const GITHUB = "https://api.github.com";
const REPO = /^\/api\/github\/repos\/bmjcoding\/((?!\.{1,2}\/)[\w.-]{1,100})\/(commits\?per_page=10|languages)$/;
const FIXED = new Map([
  ["/api/github/users/bmjcoding/repos?sort=pushed", `${GITHUB}/users/bmjcoding/repos?sort=pushed`],
  ["/api/github/users/bmjcoding/events/public", `${GITHUB}/users/bmjcoding/events/public`],
  ["/api/substack/feed", "https://stoictechnologist.substack.com/feed"],
  ["/api/weather", "https://api.open-meteo.com/v1/forecast?latitude=32.78&longitude=-96.8&current=temperature_2m,weather_code,wind_speed_10m,is_day&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FChicago"],
]);
export const MAX_BYTES = 1024 * 1024;

/** The URL to fetch for a request to the relay (its path and query as sent), or null when it isn't on the list. */
export function targetFor(method: string, pathAndQuery: string): string | null {
  if (method !== "GET") return null;
  const repo = REPO.exec(pathAndQuery);
  return repo ? `${GITHUB}/repos/bmjcoding/${repo[1]}/${repo[2]}` : FIXED.get(pathAndQuery) ?? null;
}

/** Fetches a listed target: no redirects, 8 seconds, at most 1 MB. */
export async function relay(target: string, get: typeof fetch = fetch): Promise<{ status: number; type: string; body: Uint8Array<ArrayBuffer> }> {
  const res = await get(target, {
    redirect: "manual",
    headers: { "User-Agent": "baileymjones.com", Accept: "application/vnd.github+json, application/json, application/rss+xml, */*" },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 0 || (res.status >= 300 && res.status < 400)) throw new Error("the source redirected");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (const reader = res.body?.getReader(); reader; ) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("the source sent too much");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { body.set(c, at); at += c.byteLength; }
  return { status: res.status, type: res.headers.get("content-type") ?? "application/octet-stream", body };
}
