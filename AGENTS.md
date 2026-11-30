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

| Command                 | What it does                                                     |
| ----------------------- | ---------------------------------------------------------------- |
| `pnpm services:up`      | Starts Postgres in Docker                                        |
| `pnpm db:migrate`       | Applies migrations                                               |
| `pnpm db:seed`          | Adds the demo account (handle `demo`); safe to run again         |
| `pnpm demo:seed`        | Signs up the stage accounts and resets their history (below)     |
| `pnpm dev`              | Runs the web app, the API and the site                           |
| `pnpm scratchpad`       | Serves the design references in `.scratchpad`                    |
| `pnpm e2e`              | Runs the Playwright suite, starting the servers it needs         |
| `pnpm e2e:surface <ID>` | Runs one or more surfaces' journeys in Chromium                  |
| `pnpm e2e:changed`      | Runs the journeys the branch's changes reach, in Chromium        |
| `pnpm content:listing`  | Rewrites the light catalogue listing the site reads              |
| `pnpm check`            | Runs every check. CI runs it on every push and pull request      |
| `pnpm check:content`    | Replays the whole catalogue; `check:content:cached` only changes |

`pnpm e2e --project=site` runs one project; the e2e scripts drop a `--` that pnpm passes through, so Playwright sees every flag. The suite starts only the servers the chosen projects need and stops them afterwards; it won't reuse a server already on the port unless `CELLWISE_E2E_REUSE=1` is set. Set `CELLWISE_WEB_URL`, `CELLWISE_API_URL` or `CELLWISE_SITE_URL` to test something already running, such as staging. Journeys that need the API's stand-ins and test routes (accounts, billing, the database) skip unless `CELLWISE_STAND_INS=1` is set, as CI sets it; with it set the suite needs Postgres (`pnpm services:up`, then `pnpm db:migrate`) and says so up front if it can't reach it. Runs from one checkout can share it: the web app's servers start with `--bypass-lock`. `.docs/e2e-surfaces.md` lists every journey and `pnpm check:journeys` keeps the specs in step with it.

`pnpm e2e:surface APP-SHELL GRID-FILL` runs only those surfaces' journeys, forced on even while pending in `e2e/src/surfaces.ts`, in the Chromium projects that hold them (web, site, api and cross). `--all-browsers` adds WebKit, Firefox, the tablet, the phone and the build projects that hold them too. `pnpm e2e:changed` maps the files that differ from the merge base with origin/main (or main, or `--base <ref>`), committed or not, to the surfaces they reach and runs those in Chromium. A change to a shared package (engine, grid, exercises, content, contract, brand) or to the e2e support code runs the whole suite in those projects instead; the mapping is documented at the top of `scripts/e2e-changed.ts`. Both pass other Playwright flags through, written as `--flag=value`.

A run of the whole suite (`pnpm e2e` with no `--project`, `--grep` or file filter) first takes a machine-wide lock, a file in the OS temp folder holding its pid and start time, and waits for it while another checkout holds it, saying who that is. A lock whose process has gone, or whose pid now belongs to another process, is cleared. A signal to the run reaches Playwright and its servers, and the lock is freed once they stop. Surface, changed and single-project runs don't take it. Surface and changed runs retry a failed test once and show it as flaky if the retry passes; the full `pnpm e2e` and CI don't retry.

## Which checks to run when

1. While working, run the unit tests next to what you changed (`pnpm test apps/web/src/player`) and `pnpm e2e:surface <ID>` or `pnpm e2e:changed`, in Chromium. `pnpm check:content:cached` replays only the units whose files changed since its last passing run, and replays everything when the formats, the engine, the grid model or the content schema and checker change.
2. Each commit runs the pre-commit hook (`scripts/pre-commit.ts`): Prettier on the staged files, the suppression, boundary, port and journey guards, the cached content check, and ESLint, typecheck and unit tests for the workspaces the staged files touch (deletions and both sides of a rename count) plus every workspace that depends on them and the root scripts. A staged root config file (the tsconfigs, `package.json`, the pnpm and Turbo files, the ESLint, Prettier and Vitest configs, `boundaries.json`, `.nvmrc`) runs the full `pnpm check` instead.
3. At a merge or the end of a milestone, run `pnpm check` and the full `pnpm e2e` once.
4. CI runs the full `pnpm check`, the build and the whole e2e matrix on every push and pull request.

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
