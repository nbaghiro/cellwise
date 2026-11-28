# Build plan

Status: drafted 27 November 2026, waiting on Naib's go. This plan takes the approved design work
to a production web app and marketing site, built as a series of Claude workflows. It replaces
the order of work in `implementation-plan.md` where the two differ. The data model, the import
rules and the conventions in that file still apply.

## What is settled

- **Product:** Cellwise. Short Excel exercises in a real sheet, every exercise open in any order,
  checked on the result. Badges are the only reward (`simplified.md`).
- **App layout:** icon rail, Library as home, postmark badges. The demo in `.scratchpad/app/` is
  the reference for every learner screen.
- **Marketing site:** approved on 27 November. The reference is `.scratchpad/site/index.html`
  with the Green background: a green hero band with faint gridlines, the headline and the line
  under it in merged cells, the cell under the pointer highlighted and cells selectable by
  dragging, a flat app preview running the tour, then How it works, a playable exercise, units,
  pricing, questions, a full-width closing band and the footer. The background switcher and the
  other backgrounds are exploration only and don't ship.
- **Primary colour:** green, from the Treasury theme (`--primary #1f4d3a`, paper `#f5f7f1`,
  rules `#c7d0c3`). It applies to the app and the site.
- **No coloured dots in front of labels.** Use the item's own icon in its colour.
- **Repo:** a new repo at `~/Documents/code/cellwise`. Design docs and playgrounds move in under
  `.docs/` and `.scratchpad/`.

## Decisions needed before go

Each has a recommendation. I need a yes or a different pick on each.

1. **Stack:** A, B or C below. Recommendation: **A with Solid 1.9**. Moving to Solid 2 can be its
   own step once its Vite plugin is stable.
2. **Repo layout:** fine-grained or lean, below. Recommendation: **fine-grained**, as in Tondo.
3. **Typefaces:** the Treasury theme uses Spectral for headings, but the approved site uses
   Manrope with Roboto Mono for figures. Recommendation: **Manrope and Roboto Mono everywhere,
   with Treasury's colours**. The app preview on the site then matches the page around it.
4. **Exercise page layout.** Recommendation: **B, task above the sheet**, with C's list of steps
   as a collapsible strip on exercises with several steps. Exercise layouts A to E are in the
   demo app's Demo panel.
5. **Launch content:** the current 11 units (105 exercises), or the catalog review's 15 units
   (183 exercises), which splits Formatting and Functions, adds Workbook setup and printing and
   Keyboard, and moves Power Query and Modelling to the second wave
   (`catalog-review.md` section 5). Recommendation: **the 15 units**. It fits what the engine can
   support soonest, and it covers the Microsoft associate exam.
6. **Formula engine:** keep extending our own engine, or adopt IronCalc (a Rust engine compiled
   to WebAssembly, with a permissive open-source licence; to be confirmed before adopting).
   HyperFormula is GPL-3.0 unless we buy a commercial licence, and shipping it in the browser
   counts as distribution. Recommendation: **a two-day spike in milestone 2**, comparing our
   engine against IronCalc on the launch function list, spill, names, cross-sheet references and
   bundle size. Either way the grid, checks and exercise formats stay ours.
7. **Ports:** **8142 to 8149**. The plan's 8130 block belongs to blackwick on the other Mac. I
   checked on 27 November that 8142 to 8149 is free on both machines, and no sibling config uses
   it.
8. **GitHub:** a private repo `nbaghiro/cellwise`. Creating it is outward-facing, so I'll do it
   only after your go.

## What the sibling repos use today

Checked on 27 November in each repo's `package.json`:

| Repo | Web app | API | Site | Shared tooling |
|---|---|---|---|---|
| Tondo | Solid 1.9, Vite 8, `vite-plugin-solid` 2.11 | Hono 4.13, Stripe 23, zod | Astro 7.4 | pnpm 10.33, Turbo 2.11, TypeScript from the catalog, ESLint 10, Prettier 3.9, Vitest 5, Playwright, `boundaries.json`, Render |
| Buta | React 19.3, React Router 8, TanStack Query 5, Vite 8 | Hono 4.13, Drizzle 0.45, zod 4 | Astro 7.3 | pnpm, Turbo |
| LingerCam | Expo app (React) | Hono, Drizzle 0.45, postgres.js, Stripe 23, Sentry | Astro 7.4 | pnpm, ESLint 10, Prettier, Playwright, Render staging and production |
| Galleo | Solid 1.9 and Solid Router in one package with layer folders | Hono, Drizzle, arctic for OAuth, Stripe, PostHog | inside the same package | many `check:*` scripts |

Common ground: pnpm workspaces, Hono on Node, Drizzle with Postgres, zod contracts, Astro for
sites, Playwright, Render, Stripe through GalleoApp, Inc., `.githooks/pre-commit` running
`pnpm check`, and a port block per repo with a `local.yaml` for the local name proxy.

## Stack options

All three share the API, data, site and tooling: Hono 4.13 on Node 22, Drizzle 0.45 with
postgres.js on Neon, zod 4 contracts, Astro 7 for the site, Stripe 23, Sentry, pnpm with Turbo,
ESLint 10, Prettier, Vitest 5, Playwright and Render. The grid and engine are framework-free
TypeScript in every option, so the choice only affects the app shell and screens.

**A. Tondo's stack: Solid on Vite.** Same framework as Tondo and Galleo, small bundles and fine
grained updates. The question is Solid 1.9 or 2:
- **Solid 1.9** runs today in two sibling repos with stable tooling, `@tanstack/solid-query` and
  Astro's Solid integration.
- **Solid 2** (2.0.4) needs the pre-release `vite-plugin-solid` 3.0.0-next, and its query and
  testing libraries are not released yet (checked on 26 November).

**B. Buta's stack: React 19 with React Router 8 and TanStack Query.** The largest ecosystem, and
the framework coding agents know best, which matters for a build done mostly by workflows. It
costs a larger bundle and re-render discipline around the grid wrapper, but the grid sits outside
React, so the hot path doesn't go through it.

**C. One Astro project.** The site and the app's public pages (the library, course and unit pages,
which are good for search) are Astro pages, and the app's interactive screens are islands in one
framework. It means one deploy, and every unit and exercise page can be indexed. The cost is that
routing and state between islands are less natural than in a single-page app, and Astro's view
transitions would have to carry the app feel.

My pick is **A with Solid 1.9**: it is what you already run, its tooling is stable, and the
upgrade to Solid 2 stays open. B is the safer choice if you'd rather optimise for how reliably
agents produce code. C is worth it only if search traffic to individual exercise pages is a
priority from launch.

## Repo layout options

**Fine-grained, as in Tondo (recommended).** Each layer is a package with import rules in
`boundaries.json`, checked in `pnpm check`. Parallel workers can own one package each without
touching the others.

```
cellwise/
  apps/
    web/          learner app (Solid): shell, pages, exercise player, state, api client
    api/          Hono: accounts, progress, badges, billing, content delivery
    site/         Astro: home, pricing, units, legal; the hero sheet as a plain script
  packages/
    engine/       formula engine (or the IronCalc adapter), no DOM
    grid/         the spreadsheet component: rendering, selection, keys; DOM, no framework
    exercises/    exercise formats (step types) and the check functions
    content/      units and exercises as typed data, plus the content checker
    badges/       postmark badge art (SVG builders), used by app, site and emails
    brand/        tokens (Treasury green, Manrope, Roboto Mono), icons, logo
    contract/     zod schemas shared by api and web
    db/           Drizzle schema, migrations, seed
  scripts/        ports, check-boundaries, check-suppressions, check-content
  .docs/  .scratchpad/  .githooks/
```

**Lean, as in LingerCam and Oncesaid.** The same three apps with only `packages/core` (engine,
grid, exercises and badges together), `packages/content` and `packages/db`. There are fewer
packages to wire, but the grid and engine boundaries rely on folder discipline instead of a
check, and parallel workers collide more often.

**Single package, as in Galleo.** Not recommended here. The site and API deploy separately, and
the content workers need clear lines between packages.

## How the build runs

Each milestone below is one Claude workflow run, started when you say go. A run follows the same
pattern:

1. A **planning agent** reads the milestone, the relevant docs and the current repo, and writes
   a task list with file ownership, so no two workers edit the same files.
2. **Worker agents** build in parallel, each in its own git worktree on its own package or
   screen.
3. **Verify agents** check each result: `pnpm check` (typecheck, lint, format, boundaries,
   suppressions, content), unit tests, Playwright journeys, and screenshots compared against the
   playground or the approved site.
4. **Adversarial review agents** look for bugs and broken conventions in each change. Confirmed
   findings go back to the worker.
5. I merge the worktrees into the milestone branch, run everything once more, and report with
   screenshots. Commits are single-line and local. I push and open pull requests only when you
   say so.

Runs stay under ten agents, the default size for workflows here. The content milestone, with one
worker per unit, runs in batches of about eight, or in one run if you raise the size setting.

## Milestones

**M1. Repo and foundations.**
- Create `cellwise` with pnpm, Turbo and TypeScript 6, ESLint 10, Prettier, Vitest 5 and
  Playwright.
- Add the pre-commit hook, the check scripts, `boundaries.json`, ports 8142 to 8149,
  `local.yaml` and Docker Compose for Postgres.
- Add `packages/brand` with the Treasury green tokens.
- Move the docs and playgrounds in.
- Ends with: an empty app shell (topbar, icon rail, routes), an empty API with a health check,
  and an empty Astro site, all running locally. CI green.

**M2. Engine and grid.**
- The engine spike (decision 6), then the chosen engine with the launch function list: SUMIFS,
  COUNTIFS, AVERAGEIFS, dates, text, financial basics, spill with `#SPILL!` and `A2#`, LET, named
  ranges, several sheets with cross-sheet references, `#REF!` and numbers stored as text.
- Excel-checked test tables for each function.
- Port the grid to a typed package with the Excel keys, selection, fill, fit-to-space, and the
  display rules the lesson types need.

**M3. Exercise formats and the content model.**
- Port every format used at launch (guided, predict, explore, fix, challenge, assemble, choice,
  drill, case and the skill steps) into `packages/exercises` with declarative checks.
- Add the checks the catalog review lists: validation rules, sort and filter state, names,
  protection, page setup.
- Write the content schema and `check:content`. The checker re-runs every exercise's solution,
  confirms the check passes, confirms a typed answer fails, and confirms each hint is reachable.
- Write the Formulas unit in full as the model unit.

**M4. Learner app on local progress.**
- Library, course, unit, exercise (the layout from decision 4), badges, reference, profile and
  settings.
- Progress saved in the browser; badge earning with the postmark date.
- The Mac or Windows keyboard setting.
- Playwright journeys for each screen, compared against `.scratchpad/app/`.

**M5. Content.**
- The launch units (decision 5), one worker per unit in parallel batches.
- Each worker gets the schema, the Formulas model unit, the catalog review's exercise list for
  its unit, and the voice file.
- Every unit passes `check:content` and a played-through journey before merge.
- Starts as soon as M3 lands, alongside M4, M6 and M7.

**M6. Accounts, sync and the API.**
- Neon Postgres with Drizzle migrations.
- Neon Auth (email and Google).
- Progress and badge sync with conflict-free merging of local progress on first sign-in.
- The server-side re-check of a finished exercise, built but switched off.
- Rate limits and Sentry.

**M7. Marketing site and billing.**
- Port the approved page to Astro with the Green design and the hero sheet script.
- Pricing, one page per unit for search, legal pages (privacy, terms, cookies), Open Graph
  images, sitemap.
- Stripe Checkout and the customer portal through GalleoApp, Inc. (namespace `cellwise_`).
- Webhooks; plan limits in the API and the app (free starter course plus the first exercise of
  every unit); a 14-day Pro trial.

**M8. Production.**
- Accessibility pass (keyboard-only journeys, screen reader labels on the grid, contrast in the
  green theme).
- Performance budgets for the app bundle and the first sheet render.
- Error tracking and product analytics.
- Render services for API, web and site, with staging and production.
- Domains, database backups, a launch checklist, and a played-through check of every exercise
  in staging.

M1 to M3 run in order. After M3, M4, M5, M6 and M7 run in parallel. M8 comes last. The teacher
side (classes and exercise sets) and content waves 2 and 3 follow launch.

## What each run needs from you

- **Go on M1:** the eight decisions above.
- **After M2:** the engine spike's result, if it changes the plan.
- **After M4:** a review of the app against the demo.
- **During M5:** spot checks of a few units' copy.
- **Before M7 goes live:** Stripe keys and the domain.
- **Before M8:** Render and Neon access, and the launch date.
