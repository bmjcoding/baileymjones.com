# baileymjones.com

Bailey M. Jones's personal site: a sandbox front page and a cockpit, built on the Basalt design system.

## Layout

| Path | What it is |
| --- | --- |
| `apps/web/` | The site: React, built with Vite. `src/` is the approved prototype from Basalt's design rounds (`apps/p17-w`: the site `p16-run` with the front page `p9-run`, the cockpit `p17-deck`, and the reviewed wording). |
| `apps/web/src/kit/` | The prototype kit it uses: the lit charts, the sky, the shared app styles, and synthetic sample data. |
| `apps/web/src/brand/` | The one brand file the page shows: SRA Syndicate's mark. |
| `apps/web/vendor/` | Basalt, vendored as packed tarballs (Basalt isn't published). `SOURCE` says which Basalt commit. |
| `apps/web/review/` | The prototype's browser checks, screenshot driver and before-and-after script, still pointing at Basalt's prototype server. Rewire them to this app before relying on them. |

## Run it

```sh
cd apps/web
npm install
npm run dev        # http://localhost:5173, with the /api relay for the cockpit's live panes
npm run build      # static output in dist/
npm run typecheck
```

The cockpit's live panes read `/api/…`, a read-only relay to an exact list of public sources: his GitHub profile, repositories
and public activity, the Stoic Technologist feed, and the weather in Dallas-Fort Worth. The dev and preview servers serve it
(`vite.config.ts`). The deployed site needs the same relay as a serverless function; until then, the live panes say their
sources didn't answer and draw nothing in their place.

The 2020 static site this replaces is in the git history.
