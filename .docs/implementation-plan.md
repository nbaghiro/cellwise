# Implementation plan

Status: decisions confirmed on 26 November 2026. Product name **Cellwise**, Solid 2 for the web app,
first release is the learner side plus the site, and all eleven units are written before launch.

This turns the Simple playground into a real product. The direction is settled: Analyst theme,
icon rail layout, courses and units with every exercise open, and postmark badges as the only
reward (`.docs/simplified.md`). This plan covers the stack, the repository layout, the order of
work and the decisions I need you to confirm before anything is scaffolded.

## What the sibling repos already settled

| Repo | Shape | What carries over |
|---|---|---|
| Tondo | pnpm + Turbo; `apps/editor` (Solid + Vite), `apps/server` (Hono), `apps/marketing` (Astro); `packages/page`, `render`, `contract`, `db`, `brand` | `boundaries.json` plus `check:boundaries`, one `pnpm check` for hooks and CI, `scripts/ports.ts`, Neon + Neon Auth + Render, Stripe through GalleoApp, Inc. |
| Buta | pnpm + Turbo; `apps/web` (React 19, React Router, TanStack Query, Vite), `apps/api` (Hono), `apps/marketing` (Astro); `packages/contract`, `core`, `db`, `brand`, `i18n` | A React web app laid out as `pages/`, `ui/`, `routes.tsx`, `api.ts`, `session.tsx` |
| LingerCam, Oncesaid | pnpm; `apps/api` (Hono + Drizzle), `apps/app` (Expo), `apps/site`; `packages/core` | Flat API files, one per feature, each with its test beside it |
| Galleo | Single package with layer folders (`model`, `canvas`, `ui`, `editor`, `app`) | The lesson that a fast canvas-like surface should sit below the UI framework, not inside it |

Common to all of them: TypeScript only, 4-space indent, double quotes, semicolons, print width
100, no `any`, no suppression comments, no `void` on promises, Postgres through Drizzle, Vitest,
Playwright for end-to-end, a `.githooks/pre-commit` that checks the workspaces a commit touches, and a port block per
repo with a `local.yaml` for the local hostname proxy.

## Stack

- **Monorepo:** pnpm workspaces + Turbo, Node 22, TypeScript 6, as in Tondo and Buta.
- **Web app:** Solid 2 (`solid-js` 2.0.4, `@solidjs/web`, `@solidjs/router` 2.0.1) on Vite 8. The
  spreadsheet is a framework-free TypeScript package mounted by a thin Solid component, so key
  handling, selection and rendering never go through the framework. This follows the Galleo lesson
  and keeps the grid reusable in the marketing site and in a future mobile or add-in build.
- **Solid 2 tooling is partly pre-release** (checked on npm today). The stable `vite-plugin-solid`
  (2.11) and `babel-preset-solid` (1.9) only support Solid 1; Solid 2 support is in
  `vite-plugin-solid` 3.0.0-next and `babel-preset-solid` 2.0.0-rc. `@tanstack/solid-query` and
  `@astrojs/solid-js` support Solid 1 only, and `@solidjs/testing-library` for Solid 2 is an RC. So:
  pin the pre-release plugin exactly, use Solid 2's own async primitives with a small typed fetch
  layer instead of TanStack Query, build the Astro site without Solid islands (the grid package is
  framework-free, so the landing page demo still works), and test components through Vitest on the
  plain grid and Playwright on the app. If the pre-release plugin causes trouble, the fallback is
  Solid 1.9 with the same layout.
- **TypeScript 6.0**, matching the siblings: TypeScript 7 is out, but typescript-eslint doesn't
  support it yet.
- **API:** Hono on Node, Drizzle + Postgres, Zod contracts shared with the web app.
- **Auth and hosting:** Neon Postgres, Neon Auth, Render (web service for the API, static site for
  the app and the site), as in Tondo. Object storage isn't needed for the first release.
- **Marketing site:** Astro, for the landing page, pricing and later the certificate check.
- **Billing:** Stripe through GalleoApp, Inc.'s account, namespaced `cellwise_`.
- **Formula engine:** our own engine from the playground, behind an interface, so HyperFormula or
  IronCalc can replace it later without touching the grid or the exercises.

## Repository layout

```
cellwise/
├── apps/
│   ├── web/                    Solid app: learner screens now, teacher screens later
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── routes.tsx      Library, course, unit, exercise, badges, reference, profile
│   │       ├── shell/          Top bar with name box and formula line, icon rail, account menu
│   │       ├── pages/          One folder per screen: library/, course/, unit/, exercise/, badges/, reference/, profile/
│   │       ├── player/         Exercise player: step host, footer, hints, completion moment
│   │       ├── ui/             Buttons, chips, segmented control, search, cards, toasts
│   │       ├── state/          Session, progress store, local progress for signed-out users
│   │       ├── api.ts          Typed client over @cellwise/contract
│   │       └── styles/         tokens.css (Analyst), shell.css, page CSS
│   ├── api/                    Hono server, one file per feature with its test beside it
│   │   └── src/
│   │       ├── server.ts, http.ts, db.ts
│   │       ├── accounts.ts     Neon Auth session, profile, settings
│   │       ├── progress.ts     Opened and finished exercises
│   │       ├── badges.ts       Exercise, unit and course badges, derived from progress
│   │       ├── billing.ts      Stripe checkout and webhooks, Pro gating
│   │       └── testing.ts      Test app and fake store
│   └── site/                   Astro (no framework islands): landing, pricing
├── packages/
│   ├── engine/                 Formula engine: tokenizer, parser, evaluator, functions, errors, fill shifting, $ cycling. No DOM, no Node.
│   ├── grid/                   Spreadsheet UI on the DOM: selection, Excel keys, editing, point-to-reference, fill, sizing to free space. Framework-free.
│   ├── exercises/              Step formats as headless definitions (state, checks, hints) and the check helpers: outcome, changed inputs, misconception detectors. No DOM.
│   ├── content/                The catalogue: courses, units, exercises and their steps, as typed data validated by Zod. Depends only on exercises.
│   ├── badges/                 Postmark badge art as pure SVG strings: exercise, unit and course, earned and not yet, every size. Used by web, emails and share images.
│   ├── brand/                  Design tokens (Analyst), unit colours, icon names, platform key labels.
│   ├── contract/               Zod schemas and types for every API route.
│   └── db/                     Drizzle schema, migrations, seed.
├── scripts/                    ports.ts, check-boundaries.ts, check-suppressions.ts, check-content.ts
├── .docs/                      Plan, specs, design language, decisions
├── .scratchpad/                Playgrounds (kept as the visual reference)
├── .githooks/pre-commit        Checks what a commit touches
├── boundaries.json
├── docker-compose.yml          Postgres for local development
├── local.yaml                  Local hostnames for dev-proxy
└── turbo.json, pnpm-workspace.yaml, tsconfig.base.json, eslint.config.js, prettier.config.json
```

### Who may import what

| Workspace | May import | Runs in |
|---|---|---|
| `engine` | nothing | browser and server |
| `grid` | engine | browser |
| `exercises` | engine | browser and server |
| `content` | exercises, engine | browser and server |
| `badges` | brand | browser and server |
| `brand` | nothing | browser and server |
| `contract` | content (exercise ids only) | browser and server |
| `db` | contract | server |
| `apps/web` | grid, exercises, content, badges, brand, contract | browser |
| `apps/api` | content, exercises, contract, db, badges | server |
| `apps/site` | grid, badges, brand, content | build time and browser |

Package names are `@cellwise/*`. The repository is `~/Documents/code/cellwise`, a new git repo. The
research, specs and playgrounds move from `excel-learning-tmp` into its `.docs/` and `.scratchpad/`.

Why this split:
- **The engine and the checks run on the server too.** The API can recheck a submitted sheet before
  it records a badge, so badges can't be earned with a single request. This can be turned on later
  without moving code.
- **Content is data, not screens.** 105 exercises (and more later) are typed modules that can be
  validated in CI. A content test runs every exercise's reference solution through its checks and
  confirms that a typed-in answer fails. That test protects the product's core promise.
- **Badges are pure SVG.** The same art appears in the app, in emails and in share images without
  a browser.
- **The grid has no framework.** It's the hottest code path, it already works as plain TypeScript in
  the playground, and keeping the framework out of it makes keys and selection predictable.

## Data model

Content lives in code, versioned with the repo. The database stores only what people do, in two
tables, with no column for anything that can be worked out when it's read. `structure.md` holds
the same tables with a reason for each column; the Drizzle schema is `packages/db/src/schema.ts`.

- `users`: one row per account. `id` (text, the Neon Auth user id), `handle` (unique, nullable;
  having one means the public profile is on), `keyboard` (`mac` or `windows`),
  `trial_started_at` (set once, so a second trial can be refused), `stripe_customer_id` (opens
  the billing portal), `pro_until` (set by the Stripe webhook to the paid period's end) and
  `created_at`.
- `progress`: one row per person and exercise, primary key `(user_id, exercise_id)`. `opened_at`
  is the last open, which feeds Continue. `finished_at` is the first finish, written once: the
  exercise badge and its postmark date. Deleting an account deletes its progress.

Worked out on read, never stored:

- The plan: Pro while `pro_until` is ahead, a trial for 14 days from `trial_started_at`, otherwise
  Free (`planOf` in `@cellwise/contract`). The trial end and days left come from the same field.
- Exercise badges (`finished_at`), unit and course badges (progress plus the catalogue), retired
  badges (no longer in the catalogue), counts and the Continue list. Changing a course's units
  then needs no migration.
- Subscription details, read from Stripe when the billing page opens. Name and email come from
  Neon Auth.

Hints, time and first try are shown on the exercise page and the completion moment but not
stored. Doing an exercise again changes only `opened_at`. The weekly email column is added when
the email is built, after launch.

Writes are one upsert per exercise that keeps the later `opened_at` and the earlier
`finished_at` (`mergeProgress` in `@cellwise/db`). Opening and finishing are single-entry merges,
and merging browser progress on first sign-in sends every entry in one statement, so a retry or
two devices finishing at once can't lose a finish or move it later.

Later, for teaching: `classes` (id, owner_id, name, join code, created_at), `members` (class_id,
user_id, joined_at) and `sets` (id, class_id, name, due date, `exercise_ids text[]`).

Exercise ids are stable slugs (`formulas/lock-it-with-dollar`). If an exercise is rewritten, its
id stays and the badge stays. If it's retired, the badge stays on the profile, marked as retired.

## Order of work

Each milestone ends with `pnpm check` passing and something you can open. All eleven units are
written before launch, so content becomes the critical path and starts as soon as its schema exists.

1. **Scaffold.** The `cellwise` repo, docs and playgrounds moved in, tooling, CI, hooks, boundaries
   check, ports, `local.yaml`, and an empty Solid app showing the shell (top bar, name box, icon rail)
   in Analyst.
2. **Engine and grid.** Port the engine and the grid into `packages/engine` and `packages/grid` as
   typed modules with unit tests: parsing and precedence, references and fill shifting, every function
   the content needs, Excel keys, sizing to free space.
3. **Exercises and content schema.** Headless definitions of the step formats (concept, guided,
   predict, explore, fix, challenge, assemble, choice, format, clean, chart, pivot, drill, run, case),
   the Zod content schema, the content test, and one unit (Formulas) written in full as the model
   every other unit follows.
4. **Learner app on local progress.** Library, course, unit, exercise player with the postmark
   completion moment, badges, reference and profile, saving progress in the browser. The product
   works end to end without an account.
5. **Content, in parallel from here.** The other ten units, one worker per unit, each held to the
   schema, the content test and a review against the Formulas unit. Engine functions that a unit needs
   are added in the same pass.
6. **Accounts and sync.** Neon Auth, the API, Drizzle schema, progress and badge endpoints, moving
   local progress into an account on sign-up, server-side rechecks behind a setting.
7. **Site and billing.** Astro landing and pricing, Stripe checkout, Pro gating (free covers the Excel
   starter course and the first exercise of every unit).
8. **Launch gate.** All eleven units pass the content test and a play-through, accessibility and
   keyboard pass, performance pass on the grid, Render staging deploy.

Then: teaching (classes, join codes, exercise sets, class view).

Milestones 1 to 4 are sequential. 5, 6 and 7 run side by side.

## Workflow

- **Repo and branches.** New repo `~/Documents/code/cellwise`; one branch and one pull request per
  milestone; single-line commits.
- **Milestones 1 to 4 done directly** in one thread, because each depends on the last and the shape
  is still being set. You review at the end of each one with screenshots against the playground.
- **Milestone 5 as parallel workers**, one per unit, each in its own git worktree, briefed with the
  content schema, the Formulas unit as the model, the writing voice file and the content test. Each
  returns a pull request; I review and merge them one at a time.
- **Milestones 6 and 7 alongside 5**, done directly, since they touch different workspaces.
- **Checks everywhere.** `pnpm check` (format, suppressions, boundaries, ports, lint, typecheck, tests)
  runs in the pre-commit hook and CI, and the content test is part of it.

## Local ports

8130 to 8139 are free (checked against sibling configs and listening ports). Proposed: 8130 web,
8131 API, 8132 Postgres, 8133 site, 8134 Drizzle Studio, 8135 scratchpad server. They go into
`scripts/ports.ts` and the cross-project port memory.

## Decisions

1. **Web framework:** Solid 2, with the tooling caveats above.
2. **Name and repo:** Cellwise, in a new repo at `~/Documents/code/cellwise`.
3. **First release:** the learner side plus landing and pricing. Teaching comes after.
4. **Content:** all eleven units before launch.
5. **Server rechecks:** badges recorded from the client at first, with the server recheck built and
   switched off until it's needed.
6. **Engine:** our own engine for the first release; HyperFormula's licence evaluated if the function
   list outgrows it.
