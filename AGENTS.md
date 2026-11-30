# Cellwise

Cellwise teaches Excel through short exercises in a real sheet. Every exercise is open in any order, each one is checked on the result, and badges are the only reward. It has three surfaces: the learner web app, the marketing site and the API behind them. This is a TypeScript-only pnpm and Turbo monorepo.

Read `.docs/build-plan.md` first. It holds the approved plan and milestones. `.docs/implementation-plan.md` holds the data model and the import rules; where the two differ, the build plan wins.

## Layout

| Workspace            | What it holds                                                            |
| -------------------- | ------------------------------------------------------------------------ |
| `apps/web`           | Learner app in Solid 1.9 on Vite: shell, pages, exercise player, state   |
| `apps/api`           | Hono on Node: accounts, progress, badges, billing, content delivery      |
| `apps/site`          | Astro marketing site: home, pricing, unit pages, legal                   |
| `packages/engine`    | Formula engine. No DOM and no Node                                       |
| `packages/grid`      | Spreadsheet component on the DOM, with no framework                      |
| `packages/exercises` | Exercise formats (step types) and their checks                           |
| `packages/content`   | Courses, units and exercises as typed data, plus the content checker     |
| `packages/badges`    | Postmark badge art as SVG strings                                        |
| `packages/brand`     | Tokens (Treasury green), Manrope and Roboto Mono, the logo mark, icons   |
| `packages/contract`  | zod schemas shared by the API and the web app                            |
| `packages/db`        | Drizzle schema, migrations and the database client                       |
| `e2e`                | Playwright suite for every surface, on dev servers and production builds |
| `scripts`            | Port registry and the `check:*` guards                                   |
| `.scratchpad`        | Design references: the source of truth for every visual. Not shipped     |
| `.docs`              | Plans, specs and the catalog review                                      |

## Commands

| Command                | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `pnpm services:up`     | Starts Postgres in Docker                                      |
| `pnpm db:migrate`      | Applies migrations                                             |
| `pnpm db:seed`         | Adds the demo account (handle `demo`); safe to run again       |
| `pnpm demo:seed`       | Signs up the stage accounts and resets their history (below)   |
| `pnpm dev`             | Runs the web app, the API and the site                         |
| `pnpm scratchpad`      | Serves the design references in `.scratchpad`                  |
| `pnpm e2e`             | Runs the Playwright suite, starting the servers it needs       |
| `pnpm content:listing` | Rewrites the light catalogue listing the site reads            |
| `pnpm check`           | Runs every check. The pre-commit hook and CI run the same ones |

`pnpm e2e --project=site` runs one project (without `--`: pnpm passes a `--` through, and Playwright then ignores the flags after it). The suite starts only the servers the chosen projects need and stops them afterwards; it won't reuse a server already on the port unless `CELLWISE_E2E_REUSE=1` is set. Set `CELLWISE_WEB_URL`, `CELLWISE_API_URL` or `CELLWISE_SITE_URL` to test something already running, such as staging. Journeys that need the API's stand-ins and test routes (accounts, billing, the database) skip unless `CELLWISE_STAND_INS=1` is set, as CI sets it; with it set the suite needs Postgres (`pnpm services:up`, then `pnpm db:migrate`) and says so up front if it can't reach it. Runs from one checkout can share it: the web app's servers start with `--bypass-lock`. `.docs/e2e-surfaces.md` lists every journey and `pnpm check:journeys` keeps the specs in step with it.

## Ports

Every host port is listed in `scripts/ports.ts`, inside 8142 to 8149, and `pnpm check:ports` enforces it. Run `pnpm ports:audit` before adding one.

| Port | Service                    |
| ---- | -------------------------- |
| 8142 | Web app                    |
| 8143 | API                        |
| 8144 | Site                       |
| 8145 | Postgres (Docker Compose)  |
| 8146 | Scratchpad server          |
| 8147 | Drizzle Studio             |
| 8148 | e2e: web app build preview |
| 8149 | e2e: site build preview    |

Don't bind 8142 to 8149 from a worktree during verification. Set `CELLWISE_PORT_BASE` to the base you were given and the e2e suite moves every server by the same offset from 8142: the web app, API and site on base to base + 2, the scratchpad on base + 4 and the two build previews on base + 6 and base + 7. The apps also read `CELLWISE_WEB_PORT`, `PORT`, `CELLWISE_SITE_PORT` and `CELLWISE_SCRATCHPAD_PORT` directly, and `turbo.json` passes those through to `pnpm dev`. `CELLWISE_WEB_API_PROXY` points the web app's `/api` and `/health` proxy at another API.

`local.yaml` gives the apps local hostnames (`cellwise.localhost`, `app.cellwise.localhost`, `api.cellwise.localhost`) through `~/Documents/code/dev-proxy`.

## Sign-in

Accounts live in Neon Auth. `apps/api/src/auth.ts` defines an `AuthProvider` interface with two implementations: `NeonAuth`, which calls Neon through the official `@neon/auth` SDK (pinned to an exact version) and keeps Neon's session token in the API's own `cellwise_session` cookie, and `StandInAuth`, an in-memory stand-in that accepts the code `000000` and serves its own Google page. The browser only talks to the API, never to Neon.

- `CELLWISE_STAND_INS=1` uses the stand-in. Local work, the unit tests and CI all run this way. Set `CELLWISE_STAND_IN_AUTH_FILE` locally and the stand-in also keeps its users in that file, so they outlive an API restart.
- `.docs/demo-accounts.md` describes seven ordinary accounts with known passwords, one per learner stage, seeded by `pnpm demo:seed`. The auth pages list them behind Cmd+Shift+D when the build has `VITE_DEMO_ACCOUNTS`, which is readable in the shipped JavaScript, so leave it off production.
- `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` switch on Neon Auth. Production refuses to start without them, and anywhere else, without them or the stand-in, sign-in says it isn't set up.
- Public profile names are read from the `neon_auth."user"` table, so `DATABASE_URL` must point at the same Neon branch as the Auth URL.
- `.docs/neon-auth.md` has the Neon console, Google and email setup, and `scripts/neon-smoke.ts` runs one throwaway account through a real Neon project. It isn't part of CI.

## Who may import what

`boundaries.json` is the authority and `pnpm check:boundaries` enforces it, including npm packages and Node builtins. Changing it is a design decision, so explain why in the commit.

| Workspace   | May import                                       |
| ----------- | ------------------------------------------------ |
| `engine`    | nothing                                          |
| `grid`      | engine                                           |
| `exercises` | engine, `grid/model`                             |
| `content`   | exercises, engine (and zod)                      |
| `brand`     | nothing (fonts and Lucide only)                  |
| `badges`    | brand                                            |
| `contract`  | nothing but zod                                  |
| `db`        | contract                                         |
| `web`       | every package except db                          |
| `api`       | contract, db, content, exercises, engine, badges |
| `site`      | brand, badges, content's listing, grid, engine   |
| `e2e`       | contract (to check responses); Playwright, Node  |

`exercises` also runs on the server, so it may import only `@cellwise/grid/model` from the grid, never its DOM code. A subpath entry in `boundaries.json`, such as `"@cellwise/grid/model"`, allows that subpath and nothing else from the package.

## Conventions

- 4-space indent, double quotes, semicolons, print width 100. Prettier and ESLint settle the rest.
- No `any`, no suppression comments, no `console` in app code. If a lint rule is wrong for this repo, change it in `eslint.config.js`.
- Don't use the `void` operator on promises. Await them or add `.catch` where they start.
- Comments are sparse and concise, and never mention milestones or phases.
- Never put coloured dots in front of labels. Use the item's own icon in its colour.
- Icons are Lucide, through `icon()` from `@cellwise/brand`, by the names the design references use. Add a missing icon to `packages/brand/src/icon-set.ts`.
- Colours come from the tokens in `@cellwise/brand/tokens.css`; fonts from `@cellwise/brand/fonts.css`.
- Interface copy follows `~/.claude/writing-voice.md`: sentence case, plain and specific, no em dashes.
- Commits are a single imperative line with no body.

## Design references

`.scratchpad/app/` is the full demo of the learner app, and every learner screen should match it. `.scratchpad/site/index.html` is the approved marketing page with the Green background; its background switcher and other backgrounds don't ship. `.scratchpad/simple/` holds the playground engine, grid, player and exercise formats. Run `pnpm scratchpad` to open them on port 8146.
