# Cellwise

Cellwise teaches Excel through short exercises in a real sheet. Every exercise is open in any order, each one is checked on the result, and badges are the only reward. It has three surfaces: the learner web app, the marketing site and the API behind them. This is a TypeScript-only pnpm and Turbo monorepo.

Read `.docs/build-plan.md` first. It holds the approved plan and milestones. `.docs/implementation-plan.md` holds the data model and the import rules; where the two differ, the build plan wins.

## Layout

| Workspace            | What it holds                                                               |
| -------------------- | --------------------------------------------------------------------------- |
| `apps/web`           | Learner app in Solid 1.9 on Vite: shell, pages, exercise player, state      |
| `apps/api`           | Hono on Node: accounts, progress, badges, billing, content delivery         |
| `apps/site`          | Astro marketing site: home, pricing, unit pages, legal                      |
| `packages/engine`    | Formula engine. No DOM and no Node                                          |
| `packages/grid`      | Spreadsheet component on the DOM, with no framework                         |
| `packages/exercises` | Exercise formats (step types) and their checks                              |
| `packages/content`   | Courses, units and exercises as typed data, plus the content checker        |
| `packages/badges`    | Postmark badge art as SVG strings                                           |
| `packages/brand`     | Tokens (Treasury green), Manrope and Roboto Mono, the logo mark, icons      |
| `packages/contract`  | zod schemas shared by the API and the web app                               |
| `packages/db`        | Drizzle schema, migrations and the database client                          |
| `e2e`                | Playwright suite for every surface (`site`, `web`, `api`, `cross` projects) |
| `scripts`            | Port registry and the `check:*` guards                                      |
| `.scratchpad`        | Design references: the source of truth for every visual. Not shipped        |
| `.docs`              | Plans, specs and the catalog review                                         |

## Commands

| Command            | What it does                                                   |
| ------------------ | -------------------------------------------------------------- |
| `pnpm services:up` | Starts Postgres in Docker                                      |
| `pnpm db:migrate`  | Applies migrations                                             |
| `pnpm dev`         | Runs the web app, the API and the site                         |
| `pnpm scratchpad`  | Serves the design references in `.scratchpad`                  |
| `pnpm e2e`         | Runs the Playwright suite, starting any dev server it needs    |
| `pnpm check`       | Runs every check. The pre-commit hook and CI run the same ones |

`pnpm e2e -- --project=site` runs one project. Set `CELLWISE_WEB_URL`, `CELLWISE_API_URL` or `CELLWISE_SITE_URL` to test something already running, such as staging.

## Ports

Every host port is listed in `scripts/ports.ts`, inside 8142 to 8149, and `pnpm check:ports` enforces it. Run `pnpm ports:audit` before adding one.

| Port | Service                   |
| ---- | ------------------------- |
| 8142 | Web app                   |
| 8143 | API                       |
| 8144 | Site                      |
| 8145 | Postgres (Docker Compose) |
| 8146 | Scratchpad server         |
| 8147 | Drizzle Studio            |
| 8148 | Spare                     |
| 8149 | Spare                     |

Don't bind 8142 to 8149 from a worktree during verification. Set `CELLWISE_PORT_BASE` to the base you were given and the e2e suite starts the web app, API and site on base, base + 1 and base + 2. The apps also read `CELLWISE_WEB_PORT`, `PORT` and `CELLWISE_SITE_PORT` directly.

`local.yaml` gives the apps local hostnames (`cellwise.localhost`, `app.cellwise.localhost`, `api.cellwise.localhost`) through `~/Documents/code/dev-proxy`.

## Who may import what

`boundaries.json` is the authority and `pnpm check:boundaries` enforces it, including npm packages and Node builtins. Changing it is a design decision, so explain why in the commit.

| Workspace   | May import                                       |
| ----------- | ------------------------------------------------ |
| `engine`    | nothing                                          |
| `grid`      | engine                                           |
| `exercises` | engine, grid                                     |
| `content`   | exercises, engine (and zod)                      |
| `brand`     | nothing (fonts and Lucide only)                  |
| `badges`    | brand                                            |
| `contract`  | nothing but zod                                  |
| `db`        | contract                                         |
| `web`       | every package except db                          |
| `api`       | contract, db, content, exercises, engine, badges |
| `site`      | brand, badges, content, grid, engine             |

`exercises` and `content` also run on the server, so they import only `@cellwise/grid/model` from the grid, never its DOM code.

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
