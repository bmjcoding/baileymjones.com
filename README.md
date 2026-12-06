# baileymjones.com

Personal site and interactive cockpit for Bailey M. Jones, built on the MIT-licensed Basalt design system, plus the public Terraform definitions for `baileymjones.com` and `demo.baileymjones.com`.

## Layout

| Path | What it is |
| --- | --- |
| `web/` | The React + Vite personal site, sandbox front page, cockpit, and Edge `/api/*` read-only relay. |
| `infra/baileymjones-com/` | VCS-driven HCP Terraform root (`web-baileymjones-com`) managing Cloudflare DNS and Vercel project/domain config for `baileymjones.com`. |
| `infra/demo-baileymjones-com/` | VCS-driven HCP Terraform root (`web-demo-baileymjones-com`) managing Cloudflare DNS-only CNAME, Vercel project/WAF/BotID config (pointing at `bmjcoding/cimip`), and the `us-east-2` Supabase Postgres project for `demo.baileymjones.com`. |

## Local Development

```sh
cd web
npm install
npm run dev        # http://localhost:5173 (includes /api/* read-only relay)
npm run typecheck
npm run lint:basalt
npm run build      # static output in dist/
```

## Infrastructure

Both roots under `infra/` are VCS-driven HCP Terraform workspaces (`auto_apply = false`, `allow_destroy_plan = false`). Provider credentials and account/organization identifiers are injected via a sensitive HCP Terraform Variable Set — no secrets or org IDs are committed to this repository.
