# baileymjones.com

Source for the personal site of Bailey M. Jones, a software engineer who builds AI agents and the platforms that run them.

## The idea

The front page is a sandbox, and the visitor is the agent in it. Reading is counted. Following a link to a listed host is an allowed egress. Asking for any other host is refused with a 403 and logged. When the run ends, the sandbox is torn down and a four-line record of the visit is left to copy. The run lives only in the tab's memory, with no cookies or storage, and the front page makes no network requests.

The cockpit (`cockpit`, or `#/`) is the same site as a keyboard-driven terminal application. It runs inside the same run. It adds live panes: public GitHub activity and repositories, Substack posts, and local weather. There is also a plain page (`#plain`) for anyone who would rather just read.

## The read-only relay

The cockpit fetches its live data through one same-origin relay, `/api/*`, so the browser never calls those services directly. The relay:

- holds no credentials and makes only unauthenticated `GET` requests;
- forwards only an allowlist: the account's public GitHub API paths (`users/<account>…`, `repos/<account>/<repo>…`), the Substack RSS feed, and one fixed Open-Meteo forecast URL;
- requires paths and query strings to match narrow character classes and rejects `..`, so GitHub requests stay on `api.github.com` under that account;
- answers anything else with `403 {"event":"deny","reason":"not-allowlisted"}` without fetching it.

Every relay request shows up in the cockpit's session log and opens its own record. A refusal counts in the visit's record like any other denied egress. The `PUBLIC` switches in `web/src/App.tsx` control what the page shows; `web/src/public.ts` documents them. Note that they hide data on the page but don't change what the relay will answer.

The relay is defined twice with the same allowlist: `web/api/[...path].ts` is the deployed Edge function, and `web/vite.config.ts` serves it for `npm run dev` and `npm run preview`.

## Run it

```sh
cd web
npm install
npm run dev          # http://localhost:5173, including the /api relay
npm run typecheck
npm run lint:basalt
npm run build        # static output in web/dist
npm run preview      # serve the build, with the relay
```

## Layout

| Path | What it is |
| --- | --- |
| `web/index.html`, `web/src/main.tsx` | Entry point. Sets which room is showing before the first render. |
| `web/src/App.tsx` | The run: its id, log, phases and teardown. The sandbox front page, and the bridge to the cockpit. |
| `web/src/commands.tsx` | The sandbox's files and its shell: what each command prints and how the simulated proxy answers. |
| `web/src/run.ts` | The simulated allowlist, log-line formats and the four-line record. No network or storage. |
| `web/src/public.ts` | The display switches for live data. |
| `web/src/cockpit/` | The cockpit: view state and URL hash (`state.ts`), relay client and parsers (`live.ts`), panes, the plain page, and one instrument per piece of work (`inst/`). |
| `web/src/kit/` | A small chart component, and the synthetic data it draws. |
| `web/src/*.css`, `web/src/cockpit/*.css` | One stylesheet per room, each scoped by `[data-room]`. |
| `web/api/[...path].ts` | The read-only relay, as an Edge function. |
| `web/vendor/` | Vendored tarballs of the Basalt design system (`@srasyndicate/basalt`, `@srasyndicate/basalt-tokens`). |

## License

This repository has no license file, so all rights are reserved unless one is added. The vendored Basalt packages in `web/vendor/` are MIT-licensed. Their license ships inside each package.
