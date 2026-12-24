import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_BYTES, relay, targetFor } from "../relay.ts";

test("the cockpit's own requests pass", () => {
  for (const p of ["/api/github/users/bmjcoding/repos?sort=pushed", "/api/github/users/bmjcoding/events/public", "/api/github/repos/bmjcoding/basalt/commits?per_page=10",
    "/api/github/repos/bmjcoding/baileymjones.com/languages", "/api/substack/feed", "/api/weather"]) assert.ok(targetFor("GET", p), p);
});

test("anything else is refused, and a listed path with another method or query is too", () => {
  for (const p of ["/api/github/repos/bmjcoding/basalt/zipball", "/api/github/repos/bmjcoding/basalt/tarball/main", "/api/github/repos/bmjcoding/basalt", "/api/github/repos/other/repo/languages",
    "/api/github/repos/bmjcoding/../languages", "/api/github/repos/bmjcoding/./languages", "/api/github/repos/bmjcoding/a%2Fb/languages", "/api/github/users/bmjcoding", "/api/github/users/bmjcoding/repos",
    "/api/github/users/bmjcoding/repos?sort=pushed&cb=1", "/api/github/repos/bmjcoding/basalt/commits?per_page=100", "/api/github/repos/bmjcoding/basalt/languages?cb=1",
    "/api/substack/feed?cb=1", "/api/weather?latitude=1", "/api/example.com", "/api/", ""]) assert.equal(targetFor("GET", p), null, p);
  for (const m of ["POST", "HEAD", "PUT", "DELETE", "OPTIONS"]) assert.equal(targetFor(m, "/api/weather"), null, m);
});

test("a redirect is refused, and so is a reply over the limit", async () => {
  await assert.rejects(relay("https://a.example", async () => new Response(null, { status: 302, headers: { location: "https://b.example" } })), /redirected/);
  await assert.rejects(relay("https://a.example", async () => new Response(new Uint8Array(MAX_BYTES + 1))), /too much/);
  const ok = await relay("https://a.example", async (_u, o) => (assert.equal(o?.redirect, "manual"), new Response("hello", { headers: { "content-type": "text/plain" } })));
  assert.deepEqual([ok.status, ok.type, new TextDecoder().decode(ok.body)], [200, "text/plain", "hello"]);
});
