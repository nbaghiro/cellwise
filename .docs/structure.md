# Structure

Agreed on 28 November 2026. This is how Cellwise is laid out at launch and how its parts fit
together. `build-plan.md` holds the milestones; this file holds the shape they build towards.

## Where it comes from

The sibling repos follow four patterns. Cellwise takes the first, Tondo's fine-grained monorepo
(apps for web, API and site, shared packages, import rules in `boundaries.json`), and adds a chain
of domain packages in the spirit of Galleo's layers, because the sheet is the product: the same
engine and grid run in the app, in the site's try-it exercise and on the server when it re-checks
an answer.

- Fine-grained (Tondo, Buta): apps plus brand, contract, db and one or two domain packages.
- Lean (LingerCam, Oncesaid, Xatira): apps plus one `core` package.
- One package with layer folders (Galleo): model, canvas, ui, editor, app.
- Mixed stacks (Clientbridge, Branchpad, Smallwares).

## Packages and who imports whom

```
engine            no DOM: parser, evaluator, recalc, functions, spill, names, tables
  ↑
grid              DOM, no framework: rendering, selection, keys, editing (model/ has no DOM)
  ↑
exercises         formats and checks; imports only grid/model, so it runs on the server too
  ↑
content           courses, units, exercises as typed data, plus check:content

brand ← badges    tokens, fonts, icons, logo  ←  postmark SVGs
contract ← db     zod schemas shared by api and web  ←  Drizzle schema

web   every package except db
api   contract, db, content, exercises, engine, badges
site  brand, badges, content, grid, engine
```

## The tree at launch

```
apps/
  web/src/                      Solid learner app
    main.tsx  app.tsx           router, every route, the sign-in gate around the app's pages
    auth/                       full-screen sign-in, sign-up, password reset, Google return
    shell/                      top bar, name box and formula bar, icon rail, account menu
    screens/                    library, course, unit, badges, reference, profile, settings,
                                not-found; each matches .scratchpad/app
    player/                     the exercise page (layout B: task above the sheet)
      exercise-page.tsx  step-strip.tsx  hints.tsx  done.tsx
      formats/                  one renderer per format; logic lives in packages/exercises
    state/                      the account's progress and settings for the session
    account/                    session, account sync and the outbox for writes that wait
    lib/                        api client, keys
    ui/                         shared components
    dev/                        /dev/grid and /dev/formats harness pages
  api/src/                      Hono, one file per feature
    app.ts  config.ts  errors.ts  sentry.ts  shutdown.ts  log.ts
    catalog.ts                  content delivery; Pro exercises only reach Pro accounts
    progress.ts  badges.ts      opens and finishes, including ones the outbox sends late
    auth.ts                     Neon Auth (email, Google)
    billing.ts  stripe.ts  limits.ts   Checkout, portal, webhooks, trial, free tier
    recheck.ts                  server re-check of a finished exercise, built but off
  site/src/                     Astro
    layouts/  Base, Page
    components/  Nav, Footer, Brand, HeroSheet, Preview, HowItWorks, TryIt, Units, Plans, Faq
    pages/  index, pricing, units/[slug], privacy, terms, cookies, 404
packages/
  engine/       conformance/ holds the Excel cases, run as a regression suite
  grid/         grid.ts, keys.ts, model/, band.ts (the live sheet behind the hero and auth band)
  exercises/    core/ (step and format types, check runner, hints)
                formats/<type>.ts: concept, guided, predict, explore, choice, assemble, recall,
                  fix, challenge, format, clean, chart, pivot, change, column, drill, run, case,
                  exam-task, checkpoint
                checks/: value, formula shape, format, validation, sort and filter, names,
                  protection, page setup
  content/      schema.ts, checker.ts, units/<slug>/ with one file per exercise
  badges/       postmark SVG builders for the app, site and emails
  brand/        Treasury green tokens, Manrope, Roboto Mono, mark, Lucide icons
  contract/     zod schemas and types
  db/           Drizzle schema, migrations, seed
e2e/            every journey in e2e-surfaces.md, switched on surface by surface
scripts/        ports and the check:* guards
```

## Data

Content lives in code. Postgres stores only what people do, in a small set of simply named tables,
with no columns for anything that can be worked out when it's read.

**users**: one row per account.

| Column               | Type                     | Why it's stored                                     |
| -------------------- | ------------------------ | --------------------------------------------------- |
| `id`                 | text, primary key        | The Neon Auth user id                               |
| `handle`             | text, unique, nullable   | Having a handle means the public profile is on      |
| `keyboard`           | enum `mac` or `windows`  | A setting the person chooses                        |
| `trial_started_at`   | timestamptz, nullable    | Set once, so a second trial can be refused          |
| `stripe_customer_id` | text, nullable           | Opens the billing portal                            |
| `pro_until`          | timestamptz, nullable    | Set by the Stripe webhook to the paid period's end  |
| `created_at`         | timestamptz              |                                                     |

**progress**: one row per person and exercise. Primary key `(user_id, exercise_id)`.

| Column        | Type                   | Why it's stored                                              |
| ------------- | ---------------------- | ------------------------------------------------------------ |
| `user_id`     | text, references users | Deleting an account deletes its progress                     |
| `exercise_id` | text                   | The stable slug, such as `formulas/lock-it-with-dollar`      |
| `opened_at`   | timestamptz            | Last opened; Continue lists the latest unfinished ones       |
| `finished_at` | timestamptz, nullable  | The first finish, written once: the badge's postmark date    |

Every open and finish is one upsert per exercise that keeps the earlier `finished_at` and the
later `opened_at`, so a write sent twice, or from two devices at once, ends in the same row. A
write that waited in the browser's outbox carries the time it happened (up to 30 days back, never
ahead of the server), so a late finish keeps its postmark date.

Worked out on read, never stored: the plan (Pro while `pro_until` is ahead, trial for 14 days from
`trial_started_at`, otherwise free), the trial end, exercise badges (`finished_at`), unit and
course badges (progress plus the catalogue), retired badges (no longer in the catalogue), counts,
the Continue list, and subscription details (read from Stripe when the billing page opens). Name
and email come from Neon Auth.

The trial needs no card. The weekly email column is added when the email is built, after launch.

After launch, for teaching: `classes` (id, owner_id, name, join code, created_at), `members`
(class_id, user_id, joined_at) and `sets` (id, class_id, name, due date, `exercise_ids text[]`).

## How it runs

- An exercise is typed data in `content`: a format from `exercises`, a starting workbook and the
  checks that decide a pass.
- The player loads the workbook into the engine, shows it in the grid and runs the checks on each
  edit. Hints use the engine's precedents.
- The app needs an account. The site's Log in and Start for free go to the app's full-screen
  auth pages, and every app page sits behind a sign-in gate that sends a signed-out visit to
  `/sign-in?return=<the page>`. After sign-in the learner lands on that page if it's a safe path
  inside the app, otherwise on the library. A session that ends while the app is open keeps the
  page where it is under a sign-in prompt, so an exercise in progress isn't lost. Signing out goes
  back to the site.
- Progress lives on the account. The app holds it in memory for the session and sends every open
  and finish to the API. A write that can't get there (offline, the API down, a session that
  ended) waits in the account's outbox in browser storage and goes when that account next has a
  session; another account signing in on the same browser drops it. Browser storage otherwise
  keeps only per-browser choices: the last keyboard, the step strip, run bests and drill history.
- The site's try-it exercise uses the same content, grid and engine with no account. Its Keep
  going leads through sign-up to the same exercise in the app. The home page preview is a short
  tour drawn on the same grid and engine.
- Free covers the starter course and the first exercise of every unit. Pro exercises come from the
  API only to Pro accounts, so they can't be read from the app bundle. A plan button on the site
  goes to sign-up with the billing page as its return path (`/billing?start=trial`, or
  `?start=checkout&interval=`), so the trial or Checkout follows once the account exists.
- Neon Auth and Stripe have stand-ins (`CELLWISE_STAND_INS=1`), so the whole end-to-end suite,
  accounts and billing included, runs in CI with only Postgres as a service.
