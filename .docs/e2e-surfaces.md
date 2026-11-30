# End-to-end surfaces

Status: written 27 November 2026. This is the inventory every milestone builds and tests against.
Each product surface has an id, the milestone that builds it, the design reference it comes from
and a numbered list of journeys: what a person does and what they should see. The Playwright suite
in `e2e/` implements these journeys, and the web app and site carry the test ids in
`e2e/src/contract/testids.ts`.

Where the design references and the plan don't say how something behaves (accounts, billing, unit
pages, legal pages, error screens), the journeys below are the proposed behaviour. A milestone
that decides differently updates the journey here in the same change.

## How the suite works

### Projects and viewports

`e2e/playwright.config.ts` runs these projects. Journeys run in every project of their app unless
they're tagged.

| Project       | Device                         | Serves                         | Runs                                                   |
| ------------- | ------------------------------ | ------------------------------ | ------------------------------------------------------ |
| `site`        | Desktop Chrome, 1280x720       | `astro dev`                    | `tests/site`                                           |
| `site-mobile` | Pixel 7                        | `astro dev`                    | `tests/site`                                           |
| `site-build`  | Desktop Chrome, 1280x720       | `astro build`, `astro preview` | `tests/site/site-{skeleton,404,seo,og,unitpage}.spec.ts`, `tests/site-build` |
| `web`         | Desktop Chrome, 1280x720       | `vite` dev server              | `tests/web` except the content playthrough             |
| `web-webkit`  | Desktop Safari                 | `vite` dev server              | `tests/web` except the content playthrough             |
| `content`     | Desktop Chrome, 1280x720       | `vite` dev server              | `tests/web/content-playthrough.spec.ts`, sharded apart |
| `content-webkit` | Desktop Safari              | `vite` dev server              | `tests/web/content-playthrough.spec.ts`, sharded apart |
| `web-firefox` | Desktop Firefox                | `vite` dev server              | `tests/web/{app-shell,grid-keys,fmt-*}.spec.ts`        |
| `web-tablet`  | iPad Mini, portrait (768px)    | `vite` dev server              | `tests/web/{app-shell,grid-keys,fmt-*}.spec.ts`        |
| `web-mobile`  | Pixel 7                        | `vite` dev server              | `tests/web`                                            |
| `web-build`   | Desktop Chrome, 1280x720       | `vite build`, `vite preview`   | `tests/web/app-{routes,notfound}.spec.ts`, `tests/web-build` |
| `api`         | No browser                     | `tsx watch`                    | `tests/api`                                            |
| `cross`       | Desktop Chrome, 1280x720       | the dev servers                | `tests/cross`: journeys that span the site, app and API |
| `visual`      | Chromium, 1440x900, reduced motion | `vite` and `astro` dev servers | `tests/visual`                                         |

Journeys that only build output can check run in the build projects: the SPA fallback on deep
links and reloads (APP-ROUTES-01 and -03), the not-found screen on any path (APP-NOTFOUND), the
dev harness staying out of production (X-HARNESS), and on the site the real 404 status
(SITE-404), the meta tags and sitemap (SITE-SEO) and the OG images (SITE-OG). The build projects
run `vite preview` and `astro preview`, which stand in for the static host's rewrite rules.

Servers. The suite starts each server it needs on its own, for the projects named with
`--project` (all of them when none is named), and stops them afterwards. It never reuses a server
already on the port unless `CELLWISE_E2E_REUSE=1` is set, so a `pnpm dev` from another branch is
never tested by accident. The web app, API and site use 8142 to 8144, the two preview servers
8148 and 8149, and the scratchpad 8146. `CELLWISE_PORT_BASE` moves every one of them by the same
offset for runs from a worktree.

Tags in the journey tables:

- **(desktop)** runs only in desktop projects: `test.skip(isMobile)`. Used for formats the
  design marks as desktop only (format, pivot, drill, run, building a chart) and for hover.
- **(phone)** runs only at phone width, 640px and under (`web-mobile`, `site-mobile`). The iPad
  Mini project also reports `isMobile`, so phone checks go by width, not by `isMobile`.
- **(tablet)** runs only where the window is 641 to 1000px wide, which is `web-tablet`.
- **(mac)** and **(win)** seed that keyboard setting first; a journey without one runs with the
  default for the browser's platform.
- **(stand-in)** needs a local stand-in for a third party (see below).
- **(build)** needs build output and runs in `web-build` or `site-build`.
- **(after X)** also waits on surface X, because it needs something X builds. The test calls
  `pending("<its surface>", "X")`.
- **(seed)** runs with `seedRandom(7)`, so shuffles and changed inputs come out the same each
  time (see below).

### Live surfaces and pending tests

`e2e/src/surfaces.ts` lists every surface id with its milestone and a `live` flag. A spec wraps its
tests in `surface("APP-LIBRARY", () => { ... })` or calls `pending("APP-LIBRARY")`, and the tests
stay `fixme` until that surface is live. `pending` takes surface ids only, never milestones, so
specs don't go stale when the plan is renumbered; the milestone of each surface lives in
`surfaces.ts` and this file. A journey that needs a second surface names both:
`pending("API-CONTENT", "BILL-GATE")`.

A journey that is listed but not written yet uses `notWritten` as its body:
`test("APP-LIBRARY-03 filters to started units", notWritten)`. It fails as soon as it runs, so
forcing a surface or flipping it live can't go green on placeholders.

A milestone writes its journeys as specs while it builds, then flips `live: true` for each surface
it finishes, in the same commit as the code. The live surfaces today are `APP-SHELL`,
`APP-ROUTES`, `APP-NOTFOUND`, `APP-PHONE`, `GRID-RENDER`, `GRID-SELECT`, `GRID-POINT`, `GRID-FIT`, `GRID-EDIT`,
`GRID-KEYS`, `GRID-FILL`, `GRID-FBAR`, `GRID-SHEETS`, `GRID-SPILL`, `FMT-CONCEPT`, `FMT-GUIDED`,
`FMT-PREDICT`, `FMT-EXPLORE`, `FMT-FIX`, `FMT-CHALLENGE`, `FMT-ASSEMBLE`, `FMT-CHOICE`,
`FMT-FORMAT`, `FMT-CLEAN`, `FMT-CHART`, `FMT-PIVOT`, `FMT-DRILL`, `FMT-RUN`, `FMT-CASE`, `FMT-EXAMTASK`, `CONTENT-FORMULAS`, `CONTENT-CATALOG`, `CONTENT-PLAYTHROUGH`, `A11Y-SHELL`,
`X-HARNESS`, every `SITE-` surface, `API-HEALTH`, `API-DB`, `X-REACHABLE`, `APP-EXERCISE`,
`APP-STEPSTRIP`, `APP-HINTS`, `APP-KEYBOARD`, `APP-SETTINGS`, `APP-UNIT`, `APP-BADGES`,
`APP-POSTMARK`, `APP-PROFILE`, `APP-LOADING`, `ACCT-GATE`, `AUTH-PAGES`, `ACCT-SIGNIN`, `ACCT-SIGNOUT`, `ACCT-GOOGLE`,
`ACCT-EMAIL`, `ACCT-PUBLIC`, `ACCT-SYNC`, `ACCT-SESSION`, `ACCT-DELETE`, `AUTH-BAND`,
`AUTH-PICKER`, `ACCT-STAGES`, `API-CONTENT`,
`API-PROGRESS`, `API-RECHECK`, `API-ME`, `API-ERRORS`, `API-RATELIMIT`, `API-SECURITY`,
`API-BILLING`, `BILL-GATE`, `BILL-CHECKOUT`, `BILL-TRIAL`, `BILL-PORTAL`, `BILL-WEBHOOK`,
`BILL-LAPSE`, `APP-PROGRESS`, `X-APP-TO-SITE`, `X-SITE-TO-APP`, `X-TRY-TO-APP`, `X-PRICING-TO-CHECKOUT`, `OBS-API` and `OBS-ERRORS`. A surface can be live while some of its journeys wait on another
surface through **(after X)**.

`pnpm check:journeys` (part of `pnpm check`) compares this file with the specs. It fails when a
test title doesn't start with a journey id, when a test's id isn't in this file, and when a live
surface has a journey here with no test.

`CELLWISE_E2E_FORCE=APP-LIBRARY,M4 pnpm e2e` runs pending tests anyway (surface ids or
milestones), so a worker can watch its surface go green before flipping it.
`CELLWISE_E2E_FORCE=all` runs everything.

### The model exercise and plan limits

The app needs an account: every app page sits behind the sign-in gate (ACCT-GATE), so every app
journey runs signed in. The `page` fixture signs the context in through the stand-in session
before the page opens, as a fresh Free account per test (`test.use({ account: ... })` chooses
another plan, or `null` to stay signed out). Journeys on the dev harness (GRID, FMT, X-HARNESS),
the site and build output don't sign in. App journeys need the stand-ins, so without
`CELLWISE_STAND_INS=1` they skip.

The app journeys play "Lock it with $" (`formulas/lock-it-with-dollar`), which is a Pro exercise.
Spec files about the player (APP-DONE, APP-EXERCISE, APP-HINTS, APP-STEPSTRIP, APP-POSTMARK,
APP-UNIT, APP-KEYBOARD, APP-SEARCH, CONTENT-FORMULAS, CONTENT-PLAYTHROUGH) set `test.use({ pro: true })`, and single journeys
elsewhere (APP-SHELL-11, APP-PHONE-03, -07, -08 and -11, APP-LIBRARY-03) call `proWhenGated(page)`, which moves the
journey's account to Pro. APP-PROGRESS stays on Free and plays the free
`formulas/order-of-operations` from its scripted solution instead; only APP-PROGRESS-13 opens Lock
it, read-only, for the step strip.

### Test ids and attributes

Every region or control a journey touches has a `data-testid` from
`e2e/src/contract/testids.ts`, grouped by surface (`SHELL`, `AUTH`, `LIBRARY`, `PLAYER`, `GRID`,
`FMT.predict`, `SITE`, and so on). The auth pages carry `AUTH.root` with the page on `ATTR.screen`
(`sign-in`, `sign-up`, `verify`, `forgot`, `reset` or `google`), and each inline field message is
`AUTH.fieldError` with the field on `ATTR.field`. Items in a list share one test id and are told apart by a data
attribute from `ATTR`: a unit card is `data-testid="library-unit-card" data-unit="formulas"`, and
a grid cell is `data-testid="grid-cell" data-addr="B2"`. States that tests read (earned or not
yet, step done or current, check passed or failed, toggles on or off) are on `data-state`, with
the values listed on `ATTR.state`. `item(scope, id, attr, value)` in `e2e/src/support/testid.ts`
finds one.

Two player ids are easy to mix up. `PLAYER.stepLabel` is "Step n of N" in the exercise player
(layout B), and `PLAYER.kicker` is the format's kicker ("Predict", "Do it", "New idea") that the
format harness shows above each sample. `PLAYER.root` carries the misses counted so far on
`ATTR.misses`, which the format journeys read for "no miss" and "one miss".

Journeys still prefer roles and accessible names where they exist (`getByRole("button", { name:
"Check" })`), because that also tests the labels. Test ids are for regions without a role and for
lists where the text changes with content.

The contract file imports nothing, so the web app and the site can use it once their packages
depend on it. Wiring that import is part of M4 (web) and M7 (site). Until then the web app keeps
its own copy of the ids it renders in `apps/web/src/testids.ts`, and `scripts/testids.test.ts`
fails if any of them differs from the contract.

### Routes

The paths journeys visit are in `e2e/src/support/routes.ts`.

| App path              | Screen                                                  |
| --------------------- | ------------------------------------------------------- |
| `/`                   | Library                                                 |
| `/course/:course`     | Course, such as `/course/starter`                       |
| `/unit/:unit`         | Unit, such as `/unit/formulas`                          |
| `/exercise/:unit/:ex` | Exercise, such as `/exercise/formulas/lock-it-with-dollar` |
| `/badges`             | Badges                                                  |
| `/reference`, `/reference/:fn` | Reference, optionally opened on one function   |
| `/profile`            | Profile with its settings section                       |
| `/billing`            | Plan and billing (return page for Checkout and portal)  |
| `/sign-in`            | Auth page: sign in                                      |
| `/sign-up`            | Auth page: create an account, then the emailed code     |
| `/forgot-password`    | Auth page: send a code, then choose a new password      |
| `/auth/google`        | Auth page: where Google sign-in comes back              |
| `/u/:handle`          | Public profile, open to anyone                          |
| `/dev/grid?fixture=`  | Grid harness, dev and test builds only                  |
| `/dev/formats/:format` | Format harness, dev and test builds only               |

| Site path                         | Page                                  |
| --------------------------------- | ------------------------------------- |
| `/`                               | Home                                  |
| `/pricing`                        | Pricing                               |
| `/units/:unit`                    | One page per unit                     |
| `/privacy`, `/terms`, `/cookies`  | Legal pages                           |
| `/sitemap-index.xml`, `/robots.txt` | Sitemap and robots                  |
| `/og/:slug.png`                   | Open Graph images                     |

Every app path needs a session. Signed out, it goes to `/sign-in?return=<the path>`; the auth
pages, the public profile and the dev harness don't. The auth pages take `?return=` and follow it
after sign-in only when it's a path inside the app that isn't another auth page.

API paths live under `/api/v1` (the web app's dev server proxies `/api` and `/health` to the API);
they're listed under the API surfaces below.

### Harness pages

The grid (M2) and the formats (M3) need e2e coverage before the app has screens. The web app
serves two harness routes in dev and test builds only, never in production:

- `/dev/grid?fixture=<name>` mounts one grid on a named fixture sheet (`orders`, `budget`,
  `blank`, `locked`, `two-sheets`, `spill`, `formats`). It logs the grid's events into
  `HARNESS.events` so journeys can assert on commands such as `fillDown`. `GRID.root` carries
  `data-state="fitting"` while it sizes itself and `"ready"` once it takes input; `SheetGrid`
  waits for `"ready"` before it measures or clicks cells.
- `/dev/formats/<format>` plays the format's sample exercise from `packages/exercises` inside
  the real player, with its checks.

Both harnesses read the same browser storage as the app: the keyboard setting in
`cellwise.settings.v1` (so the M3 drill journeys can run as Mac or Windows before the settings
screen exists) and the test seed in `cellwise.e2e.seed`.

`X-HARNESS` confirms in the `web-build` project that the harness routes show the app's not-found
screen in a production build, from the first milestone on. `X-SMOKE-03` checks the same against
staging after a deploy.

### Accounts, personas and browser storage

Progress lives on the account. The app holds it in memory for the session and sends every open
and finish to the API. Browser storage keeps only these keys, listed in
`e2e/src/support/progress.ts`:

- `cellwise.outbox.v1`: `{ version: 1, account, started, done }`. A signed-in account's opens and
  finishes that couldn't reach the API yet (offline, the API down, an expired session), under that
  account's id. Only that account sends them, each with its own time, when it next has a session;
  another account signing in drops them. Signing in claims it for the account; signing out sends
  what it can and then empties it, with `account: null`. A queued finish the plan no longer opens
  (403) is sent as an open instead.
- `cellwise.settings.v1`: `{ version: 1, keyboard: "mac" | "win" }`. The last keyboard the account
  used, so labels are right before the account answers. The dev harness reads it too, since it runs
  without an account. The account's own setting always wins.
- `cellwise.ui.v1`: `{ version: 1, stepStrip: "open" | "closed" }`. Choices that only matter in
  this browser. Never synced.
- `cellwise.runs.v1`: `{ version: 1, best: { [exerciseId]: seconds } }`. Personal bests on task
  runs. Stays in this browser; never synced.
- `cellwise.drill.v1`: `{ version: 1, keys: { [shortcutId]: { seen, missed, lastAt } } }`. Drill
  history for weakest-first ordering. Stays in this browser; never synced.

Runs and drill history belong to whoever is signed in: signing out removes both, and so does
signing in as an account other than the one the outbox was last claimed for.

An older build kept signed-out progress under `cellwise.progress.v1`. Nothing reads it, and the
app removes it on startup.

Rules for every key: a value that doesn't parse, or has the wrong shape, is ignored and replaced
on the next save. A value with a `version` the app doesn't know (written by a newer deploy) is
left as it is: the app runs on defaults for the session without writing over it. A failed write
(`QuotaExceededError` or blocked storage) keeps the session working; progress still reaches the
account. Writes read the stored value first and merge into it, so two tabs don't lose each other's
writes.

Personas are written straight into the journey's account through the stand-in route
`POST /api/v1/test/progress` (`seedProgress` in `e2e/src/support/fixtures.ts`), before the page
opens. Personas follow the demo's Sample progress panel (the panel itself doesn't ship):

| Persona    | State                                                                       |
| ---------- | --------------------------------------------------------------------------- |
| `fresh`    | Nothing started or earned ("Just signed up")                                |
| `midway`   | First unit complete, a few badges in the next two units, two started ("A few weeks in") |
| `most`     | Every exercise but a handful, two of those started ("Nearly finished")      |
| `complete` | Every badge                                                                 |
| `oneLeft`  | Every exercise in the first unit but its last, to reach the unit badge moment |

Seeded dates count back from a fixed clock, 20 November 2026, so postmark dates are stable. The
browser runs on the same clock: the `page` fixture installs `page.clock` at that time before the
first navigation, in every browser project, so "3 days ago", "dated today", the `today` key and
trial days don't move from one day to the next. Time then runs on from there. Timer journeys (case
clocks, task runs, the bento cycles) move it with `page.clock.runFor()` instead of waiting. A test
that needs the real clock sets `test.use({ clockAt: null })`.

Randomness is seeded the same way. In dev and test builds the app, the harness and the site read a
seed from `?seed=<n>` or from `cellwise.e2e.seed` (`seedRandom(n)` writes it), and the engine takes
that seed and the clock for its volatile functions (RAND, RANDBETWEEN, RANDARRAY, NOW, TODAY).
Token banks, drill order, a challenge's changed inputs and the bento's changing inputs then come
out the same on every run. Production builds ignore both.

Every test also fails on an uncaught page error or a console error. A test that expects one passes
it to `test.use({ allowedErrors: [...] })` with a reason.
Personas are built from the catalogue outline (unit slugs and exercise ids), which journeys read
from `GET /api/v1/catalog` once it exists, or from `@cellwise/content` before then.

### Stand-ins for third parties

Journeys never call Google, Stripe or a mail provider. Like Tondo's suite, the API starts with
stand-ins when `CELLWISE_STAND_INS=1`. With stand-ins on, the API also reads its clock from an
`X-Cellwise-Test-Now` header (an ISO time), so trial, lapse and session journeys can move server
time forward (BILL-TRIAL-02 "advance 13 days") without waiting:

- **Auth:** a stand-in for Neon Auth that accepts any email, sends no mail and accepts the fixed
  code `000000`, and a Google stand-in that completes the redirect for a named test account.
- **Stripe:** a stand-in Checkout page and portal that redirect back with a session id, and a
  helper that posts signed webhook events to the API.

`X-SMOKE` runs against staging with Stripe test mode and real auth instead.

### Accessibility, visual and performance checks

- `expectNoAxeViolations(page)` in `support/axe.ts` runs axe with the WCAG 2.2 AA tags and fails
  with a readable list. Every screen and state in this file gets one axe pass in `A11Y-AXE`.
- `snapshot(page, surface, name)` in `support/visual.ts` compares against the stored snapshot
  with that surface's masks (timers, the hero canvas, the tour iframe, animated bento cards). The
  `visual` project sets reduced motion in the browser context, so scripts that read
  `matchMedia` at startup see it too, and runs at 1440x900. `attachReference(page, path, name)`
  opens the same view from `.scratchpad` and attaches it to the report; it fails if the reference
  doesn't load. `CELLWISE_E2E_REFERENCES=1` starts the scratchpad server for the run (or point
  `CELLWISE_SCRATCHPAD_URL` at one); without either, the test notes that no reference was
  attached. A reviewer approves a new baseline by comparing the two; snapshots don't compare
  against the references pixel for pixel, because the references load extra fonts and a demo
  panel.
- Baselines come from CI only: Linux, the bundled Chromium, the fixed clock and the seed. Fonts
  render differently on macOS and in installed Chrome, so a baseline made locally won't match.
  The `e2e-baselines` workflow (run by hand) updates them and uploads the new images for review.
  It migrates and seeds its own Postgres and sets `CELLWISE_STAND_INS=1`, since app journeys sign
  in through the stand-ins.
- In CI, `.github/workflows/e2e.yml` runs every project as sharded jobs, each with its own
  Postgres, and merges their blob reports into one `playwright-report` artifact with traces. The
  nightly workflow runs the same jobs with `CELLWISE_E2E_FORCE=all`, so pending and Later journeys
  show up in its report, but its failures never turn `main` red.
- Performance journeys read the build output and the browser's performance entries, with the
  budgets stated in each journey. Budgets are measured in CI on desktop Chrome and a throttled
  Pixel 7 profile; they don't claim anything about other devices.

### Files and names

- Specs live in `e2e/tests/<project>/<surface-id-lowercase>.spec.ts`, such as
  `tests/web/app-library.spec.ts`. Cross-app journeys go in `tests/cross`.
- Each test's title starts with its journey id: `test("APP-LIBRARY-03 filters to started units", ...)`.
  One test per journey; a journey that needs a second test gets its own id here first.
- Helpers live in `e2e/src/support`, imported through `e2e/src/support/index.ts`. Use
  `SheetGrid` for every grid interaction.

## Surface index

Milestones follow `build-plan.md`: M1 foundations, M2 engine and grid, M3 formats and content
model, M4 learner app on local progress, M5 content, M6 accounts, sync and API, M7 site and
billing, M8 production. Later means after launch.

### Learner app

| Id             | Milestone | Reference                                                               | Covers                                       |
| -------------- | --------- | ----------------------------------------------------------------------- | -------------------------------------------- |
| APP-SHELL      | M1        | `.scratchpad/app/index.html` `.topbar`, `#tabs`; `simple/app.js` `renderTabs` | Top bar, location box, badge count, account menu, icon rail |
| APP-ROUTES     | M1        | `app/demo.js` history wrapper; `simple/app.js` `REG`, `go`              | Routes, deep links, back and forward, titles |
| APP-LIBRARY    | M4        | `simple/simple.js` `initExplore`, `.sp-libpage`                         | Library home                                 |
| APP-SEARCH     | M4        | `simple/simple.js` `#sp-q`, `onSlash`, `exTable`                        | Search and the `/` key                       |
| APP-COURSE     | M4        | `simple/simple.js` `initCourse`                                         | Course page                                  |
| APP-UNIT       | M4        | `simple/simple.js` `initUnit`, `exTable`                                | Unit page                                    |
| APP-EXERCISE   | M4        | `simple/exvars.js` `initExB`, `evAfter`; `simple/player.js` `PLAYER.run` | Exercise page, layout B                     |
| APP-STEPSTRIP  | M4        | `simple/exvars.js` `initExC` (`.ev-c-list`), made collapsible           | Step strip                                   |
| APP-HINTS      | M4        | `simple/player.js` hint button; `lt-learn.js` `LA.hint`                 | Hints                                        |
| APP-DONE       | M4        | `simple/simple.js` `initExercise` `onDone`, `.sp-done`                  | Completion moment                            |
| APP-BADGES     | M4        | `simple/simple.js` `initBadges`                                         | Badges page                                  |
| APP-POSTMARK   | M4        | `.scratchpad/badges/`; `simplified.md` Badge design                     | Badge art in the app                         |
| APP-REFERENCE  | M4        | `simple/more.js` `initReference`                                        | Function reference                           |
| APP-PROFILE    | M4        | `simple/more.js` `initProfile`                                          | Profile                                      |
| APP-SETTINGS   | M4        | `simple/more.js` `initProfile` `.mo-settings`                           | Settings section                             |
| APP-KEYBOARD   | M4        | `simple/app.js` `isMac`, `K`, `MOD`; `data-os` on `body`                | Mac and Windows keys                         |
| APP-PROGRESS   | M4        | `app/demo.js` `DEMO.save`, `SP.complete` wrapper                         | Progress on the account                      |
| APP-NOTFOUND   | M1        | Not designed                                                            | Unknown routes and ids (parts after their screens) |
| APP-PHONE      | M1        | `simple/style.css` and `lt-skill.js` `mobile` notes per format          | Phone width (parts after their screens)      |
| APP-LOADING    | M6        | Not designed                                                            | Loading, slow and API-down states            |

### Exercise formats

All formats are built in M3 into `packages/exercises` and reached through `/dev/formats/:format`
until M4 puts them in the exercise page. References are the step types in
`.scratchpad/simple/lt-learn.js` and `lt-skill.js`.

| Id              | Milestone | Reference                                  | Covers                                     |
| --------------- | --------- | ------------------------------------------ | ------------------------------------------ |
| FMT-CONCEPT     | M3        | `lt-learn.js` `stepType("concept")`        | Read-only concept card                     |
| FMT-GUIDED      | M3        | `lt-learn.js` `stepType("guided")`         | Guided build, live outcome check           |
| FMT-PREDICT     | M3        | `lt-learn.js` `stepType("predict")`        | Options or typed number, then reveal       |
| FMT-EXPLORE     | M3        | `lt-learn.js` `stepType("explore")`        | Slider, bars, question                     |
| FMT-FIX         | M3        | `lt-learn.js` `stepType("fix")`            | Reported problems that tick off            |
| FMT-CHALLENGE   | M3        | `lt-learn.js` `stepType("challenge")`      | Any method, re-run with changed inputs     |
| FMT-ASSEMBLE    | M3        | `lt-learn.js` `stepType("assemble")`       | Token bank                                 |
| FMT-CHOICE      | M3        | `lt-learn.js` `stepType("choice")`         | Cards                                      |
| FMT-FORMAT      | M3        | `lt-skill.js` `stepType("format")`, `ribbon` | Format to match a target                 |
| FMT-CLEAN       | M3        | `lt-skill.js` `stepType("clean")`          | Flash Fill and formula cleaning            |
| FMT-CHART       | M3        | `lt-skill.js` `stepType("chart")`          | Pick a chart, or select and insert         |
| FMT-PIVOT       | M3        | `lt-skill.js` `stepType("pivot")`          | Fields, zones, table, answer               |
| FMT-DRILL       | M3        | `lt-skill.js` `stepType("drill")`, `LB_DRILL` | Shortcut drill                          |
| FMT-RUN         | M3        | `lt-skill.js` `stepType("run")`            | Timed task run                             |
| FMT-CASE        | M3        | `lt-skill.js` `checkpoint-intro`, `LB_CP`  | Timed case with mixed tasks                |
| FMT-EXAMTASK    | M3        | `lt-skill.js` `stepType("exam-task")`      | Exam-style task with a ribbon              |
| FMT-SHEETCHECKS | M3        | `catalog-review.md` section 4, Checks to add | Validation, sort and filter, names, protection, page setup |

### Grid

| Id          | Milestone | Reference                                         | Covers                                   |
| ----------- | --------- | ------------------------------------------------- | ---------------------------------------- |
| GRID-RENDER | M2        | `simple/engine.js` `Grid.build`, `render`, `fmtValue` | Headers, values, formats, errors, locks |
| GRID-SELECT | M2        | `Grid` mousedown, mouseover, `selectRow`, `selectCol`, `.gstatus` | Selection and status bar |
| GRID-EDIT   | M2        | `Grid.startEdit`, `onEditKey`, `commit`, `cancel` | Editing                                  |
| GRID-KEYS   | M2        | `Grid.onKey`, `edge`, `selectRegion`              | Navigation and command keys              |
| GRID-POINT  | M2        | `Grid.pointRef`, `paintRefs`, `Engine.cycleRef`   | Point mode and `$` cycling               |
| GRID-FILL   | M2        | `Grid.fill`, `commitFillSel`, `flash`             | Fill down, fill right, Ctrl+Enter        |
| GRID-FBAR   | M2        | `Grid` `.fbar`, `formulaHTML`, `namebox`          | Formula bar and name box                 |
| GRID-FIT    | M2        | `Grid.fit`                                        | Sizing to free space                     |
| GRID-SHEETS | M2        | `build-plan.md` M2; `lt-skill.js` `initProject` sheet tabs | Several sheets, cross-sheet references |
| GRID-SPILL  | M2        | `build-plan.md` M2 function list                  | Spill, `#SPILL!`, `A2#`                  |
| GRID-TABLES | M2        | `catalog-review.md` section 5, Tables unit        | Tables and structured references         |
| GRID-CONDFMT | M2       | `catalog-review.md` section 5, Conditional formatting unit | Conditional formatting rules   |
| GRID-TOOLS  | M2        | `catalog-review.md` section 5, Wave 1 and Tiers   | Freeze panes, find and replace, data tools, sort and filter, notes, checkboxes, print preview |

### Accounts and sync

| Id           | Milestone | Reference                                | Covers                                    |
| ------------ | --------- | ---------------------------------------- | ----------------------------------------- |
| ACCT-GATE    | M6        | Decided 28 November: the app needs an account | Sign-in gate on every app page, return path |
| AUTH-PAGES   | M6        | The approved site (`.scratchpad/site/index.html`) green band and gridlines | Full-screen auth pages |
| ACCT-SIGNIN  | M6        | `build-plan.md` M6 (Neon Auth, email and Google) | Signing in                        |
| ACCT-EMAIL   | M6        | Not designed                             | Email sign-up, verify, sign in, reset     |
| ACCT-GOOGLE  | M6        | Not designed                             | Google sign-in                            |
| ACCT-SIGNOUT | M6        | `app/index.html` `#avmenu`               | Sign out                                  |
| ACCT-SYNC    | M6        | `build-plan.md` M6                       | Two devices                               |
| ACCT-SESSION | M6        | Not designed                             | Expired session, offline saves            |
| ACCT-PUBLIC  | M6        | `more.js` Public profile setting         | Public profile link                       |
| ACCT-DELETE  | M6        | Not designed; needed by the privacy page | Account deletion                          |
| AUTH-BAND    | M6        | `.scratchpad/auth/index.html` variant A (Split, live sheet) | The auth band as a live sheet |
| AUTH-PICKER  | M6        | Not designed; styled like `AUTH.lapse`   | Cmd+Shift+D accounts picker               |
| ACCT-STAGES  | M6        | `.docs/demo-accounts.md`                 | Seeded accounts at each stage             |
| ACCT-WEEKLY  | Later     | `more.js` Weekly email setting           | Sending the weekly email                  |

### Billing

| Id            | Milestone | Reference                                          | Covers                              |
| ------------- | --------- | -------------------------------------------------- | ----------------------------------- |
| BILL-CHECKOUT | M7        | `build-plan.md` M7; `site/kit.js` `KIT.plans`      | Checkout for Pro                    |
| BILL-PORTAL   | M7        | `build-plan.md` M7                                 | Customer portal                     |
| BILL-WEBHOOK  | M7        | `build-plan.md` M7                                 | Webhooks set the plan               |
| BILL-TRIAL    | M7        | `site/index.html` plans; `more.js` `initPricing`   | 14-day trial                        |
| BILL-GATE     | M7        | `build-plan.md` M7: free starter course plus first exercise of every unit | Free tier in the app |
| BILL-LAPSE    | M7        | `more.js` pricing FAQ: badges kept, Pro exercises read-only | When Pro ends              |
| BILL-TEAMS    | Later     | `more.js` `initPricing` Teams plan                 | Teams plan and seats                |

### Marketing site

| Id               | Milestone | Reference (`.scratchpad/site/index.html` unless noted) | Covers                     |
| ---------------- | --------- | ------------------------------------------------------ | -------------------------- |
| SITE-SKELETON    | M1        | `apps/site/src/pages/index.astro`                      | Brand and title            |
| SITE-NAV         | M7        | `nav.top#nav`                                          | Navigation                 |
| SITE-HERO        | M7        | `header.hero`, `h1`, `#sub`; Green background only     | Hero band                  |
| SITE-HEROSHEET   | M7        | hero sheet script (`#bg` canvas, `layout`, `mergeAt`, `grow`) | Hover, drag, merged cells |
| SITE-PREVIEW     | M7        | `#stage`, `#win`; drawn in the page on grid and engine | App preview tour           |
| SITE-BENTO       | M7        | `#features .bento`                                     | How it works               |
| SITE-TRY         | M7        | `#try`, `KIT.subtotal` in `site/kit.js`                | Try-it exercise            |
| SITE-UNITS       | M7        | `#units`, `#ulist`                                     | Units list                 |
| SITE-PRICING     | M7        | `#pricing`, `#plans`                                   | Plans                      |
| SITE-FAQ         | M7        | `#faq`, `KIT.faq`                                      | Questions                  |
| SITE-CLOSE       | M7        | `section.end .close`                                   | Closing band               |
| SITE-FOOTER      | M7        | `footer.foot`                                          | Footer                     |
| SITE-PRICINGPAGE | M7        | `simple/more.js` `initPricing` (monthly and yearly)    | Pricing page               |
| SITE-UNITPAGE    | M7        | Not designed; built from the units list style          | Unit pages                 |
| SITE-LEGAL       | M7        | Not designed                                           | Privacy, terms, cookies    |
| SITE-SEO         | M7        | Not designed                                           | Meta, canonical, sitemap, robots |
| SITE-OG          | M7        | Not designed; postmark art from `packages/badges`      | Open Graph images          |
| SITE-404         | M7        | Not designed                                           | Not-found page             |
| SITE-PHONE       | M7        | The approved page at phone width                       | Phone layout               |

### API

| Id            | Milestone | Reference                                        | Covers                                  |
| ------------- | --------- | ------------------------------------------------ | --------------------------------------- |
| API-HEALTH    | M1        | `apps/api/src/app.ts`                            | `GET /health`                           |
| API-DB        | M6        | `build-plan.md` M6; `packages/db`                | Database connection and its health      |
| API-CONTENT   | M6        | `implementation-plan.md` data model; M7 plan limits | Catalogue and exercise delivery      |
| API-ME        | M6        | `implementation-plan.md` `users`                 | Account and settings                    |
| API-PROGRESS  | M6        | `progress` table                                 | Opens and finishes                      |
| API-BADGES    | M6        | Derived badges, `simplified.md` rules            | Badges                                  |
| API-BILLING   | M7        | `build-plan.md` M7                               | Checkout, portal, webhook               |
| API-RATELIMIT | M6        | `build-plan.md` M6                               | Rate limits                             |
| API-RECHECK   | M6        | `implementation-plan.md` decision 5              | Server re-check, off by default         |
| API-ERRORS    | M6        | Not designed                                     | Error shapes                            |
| API-SECURITY  | M6        | Not designed                                     | CORS, cookies, origin checks            |

### Content, quality and cross-app

| Id                    | Milestone | Reference                                      | Covers                                 |
| --------------------- | --------- | ---------------------------------------------- | -------------------------------------- |
| CONTENT-CATALOG       | M5        | `catalog-review.md` section 5, Wave 1          | 15 units, launch courses               |
| CONTENT-FORMULAS      | M3        | `build-plan.md` M3: Formulas as the model unit | The Formulas unit played through       |
| CONTENT-PLAYTHROUGH   | M5        | `build-plan.md` M5 and M8                      | Every exercise played in the browser   |
| A11Y-SHELL            | M1        | `build-plan.md` M8, started early              | axe on the shell and not-found screen  |
| A11Y-AXE              | M8        | `build-plan.md` M8                             | axe on every page and state            |
| A11Y-KEYBOARD         | M8        | `build-plan.md` M8                             | Keyboard-only journeys                 |
| A11Y-GRID             | M8        | `build-plan.md` M8                             | Grid screen-reader labels              |
| A11Y-CONTRAST         | M8        | Treasury tokens in `simple/themes.css`         | Contrast                               |
| A11Y-MOTION           | M8        | `site/index.html` `prefers-reduced-motion`     | Reduced motion                         |
| A11Y-ZOOM             | M8        | WCAG 1.4.4 and 1.4.10                          | Zoom and reflow                        |
| VIS-APP               | M4        | `.scratchpad/app/`                             | App snapshots                          |
| VIS-FORMATS           | M3        | `.scratchpad/simple/` formats                  | Format snapshots                       |
| VIS-BADGES            | M4        | `.scratchpad/badges/`                          | Badge art snapshots                    |
| VIS-SITE              | M7        | `.scratchpad/site/index.html?bg=green`         | Site snapshots                         |
| PERF-BUNDLE           | M8        | `build-plan.md` M8                             | Bundle budgets                         |
| PERF-SHEET            | M8        | `build-plan.md` M8                             | First sheet render                     |
| PERF-SITE             | M8        | Not designed                                   | Site load budgets                      |
| PERF-API              | M8        | Not designed                                   | API latency                            |
| OBS-API               | M6        | `build-plan.md` M6 (Sentry on the API)         | API error capture                      |
| OBS-ERRORS            | M8        | `build-plan.md` M8 (Sentry in the app)         | App error tracking and error screens   |
| OBS-ANALYTICS         | M8        | `build-plan.md` M8                             | Product analytics                      |
| X-REACHABLE           | M1        | `e2e/tests/cross/x-reachable.spec.ts`          | Both apps answer                       |
| X-HARNESS             | M1        | `build-plan.md` M2 harness, dev builds only    | Harness routes absent from production  |
| X-SITE-TO-APP         | M7        | Site links into `../app/index.html?screen=...` | Site to app                            |
| X-TRY-TO-APP          | M7        | `#trystatus` Keep going link                   | Try-it into the app                    |
| X-PRICING-TO-CHECKOUT | M7        | Site plans to Checkout                         | Upgrade from the site                  |
| X-APP-TO-SITE         | M7        | App links to pricing and legal                 | App to site                            |
| X-SMOKE               | M8        | `build-plan.md` M8                             | Deploy smoke run                       |
| TEACH-CLASS           | Later     | `simple/more.js` `initClass`                   | Class view                             |
| TEACH-SETS            | Later     | `simple/more.js` `initAssign`                  | Exercise sets                          |
| TEACH-JOIN            | Later     | Join code in `initClass`                       | Joining a class                        |
| TEACH-LEARNER         | Later     | "Learners see it on their home page" in `initAssign` | Sets on the learner's library     |

## Journeys: learner app

### APP-SHELL

Reference: `.scratchpad/app/index.html` (`.topbar`, `.loc`, `.stat`, `#avbtn`, `#avmenu`, `#tabs`).
The explorer bar (`.xbar`), the Demo panel (`#dm`) and the role switch don't ship.

| Id           | Steps                                                       | Expected                                                                                     |
| ------------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| APP-SHELL-01 | Open `/`                                                    | Title contains "Cellwise". `SHELL.topbar` shows the logo mark and "Cellwise", the location box (visible above phone width), the badge count and the account button. `SHELL.rail` shows Library, Badges and Reference with their icons |
| APP-SHELL-02 | Open each screen, read `SHELL.nameBox` and `SHELL.formulaText` | Name box reads `<Screen>!A1`; the formula text is the screen's own formula from a table: `=COUNTA(exercises)` on Library and Unit, `=COUNTA(units)` on Course, `=COUNTIF(badges, "earned")` on Badges, `=FUNCTIONS()` on Reference, `=PROFILE()` on Profile, followed by the count once content exists, such as `=COUNTA(exercises) 183` |
| APP-SHELL-03 | Click each rail tab in turn                                 | The matching screen shows; that tab has `data-state="on"` and `aria-current="page"`; the name box follows (`Badges!A1`, `Reference!...`) |
| APP-SHELL-04 | Open a unit, then look at the rail                          | Library stays highlighted, because unit, course and exercise sit under it                    |
| APP-SHELL-05 | Click `SHELL.badgeCount`                                    | Badges screen opens                                                                          |
| APP-SHELL-06 | Click `SHELL.brand`                                         | Library opens                                                                                |
| APP-SHELL-07 | Click `SHELL.accountButton`, then click outside | `SHELL.accountMenu` opens with the name and email, Profile and settings, Plan and billing, and Sign out, then closes |
| APP-SHELL-08 | Open the account menu, press Escape                         | Menu closes and focus returns to the account button                                          |
| APP-SHELL-09 | Open an exercise                                            | The shell enters focus mode: rail hidden, top bar kept, as `body.focus` in the reference     |
| APP-SHELL-10 | Seed the fresh persona, read `SHELL.badgeCount`             | "0 badges"                                                                                   |
| APP-SHELL-11 | Midway persona: read `SHELL.badgeCount`, finish an exercise | Count matches the seeded badges, then goes up by one without a reload                        |
| APP-SHELL-12 | Focus the start of the page, press Tab                      | `SHELL.skipLink` is focused and visible; Enter moves focus to the screen's h1. WebKit reaches links with Option+Tab, so either chord is accepted |
| APP-SHELL-13 | Open the account menu, choose Profile and settings          | Profile opens, the menu closes, and Badges stays highlighted in the rail (profile sits under Badges, as `parent: "badges"` in the reference) |
| APP-SHELL-14 | Open `/`, wait for fonts                                    | Manrope and Roboto Mono load, every font file answers 200 from the app's own origin; `--primary` is `#1f4d3a` and the shell's background is the paper token `#f5f7f1` |
| APP-SHELL-15 | (tablet) Open `/`                                           | Between 641 and 1000px the formula text and fx hide; the name box stays; the rail stays at the side |
| APP-SHELL-16 | Focus the account button, press Enter                       | The menu opens with focus on its first item; ArrowDown and ArrowUp move between items and wrap; Tab closes the menu and moves on |
| APP-SHELL-17 | Focus the account button, press ArrowDown                   | The menu opens with focus on its first item                                                  |
| APP-SHELL-18 | Open the menu, click its padding (not an item)              | The menu stays open                                                                          |

### APP-ROUTES

Reference: `app/demo.js` (every screen change is a history entry, document title per screen).

| Id            | Steps                                                         | Expected                                                                         |
| ------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| APP-ROUTES-01 | Open every app path in the route table directly, signed in, including `/billing` | Each answers 200 and renders its screen in `SHELL.screen` with the matching `data-screen`; `/u/:handle` renders its own frame with the same test id. Also runs in `web-build`, where it proves the SPA fallback |
| APP-ROUTES-02 | Move between screens through the rail, then press Back and Forward | Each step changes screen without a page load (a value set on `window` survives); Back and Forward walk the history |
| APP-ROUTES-03 | Open `/unit/formulas` and reload                              | The same unit renders after the reload                                           |
| APP-ROUTES-04 | Visit every screen in the route table | Title is "<Screen> · Cellwise", such as "Badges · Cellwise"; "Not found · Cellwise" on an unknown path; "Sign in · Cellwise" on the sign-in page |
| APP-ROUTES-05 | Scroll a tall screen to the bottom, then move to another screen | The new screen starts at the top (window and `SHELL.screen` both at 0) and focus is on its h1 |
| APP-ROUTES-06 | Open `/exercise/formulas/lock-it-with-dollar` in a new tab    | The exercise opens straight away, with its close button going to its unit        |
| APP-ROUTES-07 | Open a path with a trailing slash or upper-case slug          | It resolves to the canonical path                                                |
| APP-ROUTES-08 | (after APP-EXERCISE) Open an exercise                         | Title is "<Exercise title> · Cellwise", not the generic "Exercise · Cellwise"    |
| APP-ROUTES-09 | `GET /health` on the web app's own origin                     | 200 `{ ok: true, db }`: the dev server and `vite preview` proxy `/health` and `/api` to the API |

### APP-LIBRARY

Reference: `simple/simple.js` `initExplore`.

| Id             | Steps                                                       | Expected                                                                                      |
| -------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| APP-LIBRARY-01 | Fresh persona: open `/`                                     | Heading "Library"; `LIBRARY.summary` reads "N courses, 15 units and N exercises. Everything is open..." with counts from content |
| APP-LIBRARY-02 | Fresh: read `LIBRARY.continueCard`                          | Titled "A good first one" with the first exercise of the first unit and a play icon           |
| APP-LIBRARY-03 | Midway: read `LIBRARY.continueCard`                         | Titled "Continue", listing the two started exercises with unit name and minutes               |
| APP-LIBRARY-04 | Click a continue item                                       | Its exercise opens                                                                             |
| APP-LIBRARY-05 | Read `LIBRARY.courses`                                      | One card per launch course, each with its course badge, name, description, unit badges and a count `n/t`; Excel starter carries the Free chip |
| APP-LIBRARY-06 | Click a course card                                         | Course page for that course                                                                   |
| APP-LIBRARY-07 | Read `LIBRARY.units`                                        | 15 unit cards in catalogue order, each with unit badge, "Unit n", name, blurb, a row of exercise badges, "k/t badges" and total minutes |
| APP-LIBRARY-08 | Midway: filter Started                                      | Only units with some but not all badges; option has `data-state="on"`                         |
| APP-LIBRARY-09 | Midway: filter Not started, then Complete                   | Units with no badges, then only the first unit, which shows the "Unit badge" chip            |
| APP-LIBRARY-10 | Fresh: filter Complete                                      | `LIBRARY.unitsEmpty` reads "No units match this filter."                                      |
| APP-LIBRARY-11 | Click a unit card                                           | Unit page for that unit                                                                       |
| APP-LIBRARY-12 | Fresh: read `LIBRARY.badgesCard`                            | "0 of N" and "None yet. Finish any exercise to earn its badge."                               |
| APP-LIBRARY-13 | Midway: read `LIBRARY.badgesCard`, click it                 | Count of earned badges, up to six recent badges, "Latest: <title>, <when>"; click opens Badges |
| APP-LIBRARY-14 | Complete persona: read the course and unit cards            | Every course shows "Course badge earned"; every unit has its Unit badge chip                  |
| APP-LIBRARY-15 | Exercise badges in a unit card's row                        | One `BADGE.rowItem` per exercise with `data-state` earned or not-yet, and the exercise title as its accessible name |

### APP-SEARCH

Reference: `simple/simple.js` (`#sp-q`, `#sp-results`, `onSlash`, `exTable(hits, true)`).

| Id            | Steps                                                  | Expected                                                                                      |
| ------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| APP-SEARCH-01 | On Library, press `/`                                  | Focus moves to `SEARCH.input`; the `/` isn't typed into it                                    |
| APP-SEARCH-02 | Type "sumifs"                                          | Courses and units hide; `SEARCH.summary` reads "N exercises match "sumifs""; `EXTABLE.row`s show title, unit, format with its icon, level, time, badge status and an action |
| APP-SEARCH-03 | Type a unit name, such as "lookups"                    | Matches include every exercise in that unit                                                   |
| APP-SEARCH-04 | Type "zzzz"                                            | `SEARCH.empty` reads "Nothing matches. Try a function name like SUMIFS, or a topic like charts." |
| APP-SEARCH-05 | With text in the box, press Escape                     | Box clears and loses focus; courses and units return                                          |
| APP-SEARCH-06 | Search, click a result's action                        | That exercise opens; Back returns to Library (search cleared is acceptable)                   |
| APP-SEARCH-07 | Focus is in a grid cell elsewhere, press `/`           | The search box doesn't take focus (only on Library)                                           |

### APP-COURSE

Reference: `simple/simple.js` `initCourse`.

| Id            | Steps                                               | Expected                                                                                         |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| APP-COURSE-01 | Fresh: open `/course/starter`                       | Back button "Library", course badge at 88px, "Course", name, description, "Finish all N exercises in these 2 units to earn the course badge. Do them in any order; you have 0 so far.", `0/N`, empty bar |
| APP-COURSE-02 | Read `COURSE.unit` rows                             | Grid basics and Formatting, each with unit badge, `k/t`, blurb, badge row and "Open unit"        |
| APP-COURSE-03 | Click "Open unit"                                   | Unit page                                                                                        |
| APP-COURSE-04 | Midway: open a course that includes the first unit  | Count and bar reflect earned badges; the first unit's badge shows earned                         |
| APP-COURSE-05 | Complete persona                                    | `COURSE.status` reads "Course badge earned. You finished every exercise in these units."; badge earned |
| APP-COURSE-06 | Open `/course/not-a-course`                         | `NOTFOUND.root` (see APP-NOTFOUND)                                                               |
| APP-COURSE-07 | Click Back                                          | Library                                                                                          |

### APP-UNIT

Reference: `simple/simple.js` `initUnit`.

| Id          | Steps                                                  | Expected                                                                                          |
| ----------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| APP-UNIT-01 | Fresh: open `/unit/formulas`                           | "Unit n of 15", name, blurb, unit badge at 72px; "In <course links>" lists every course containing it |
| APP-UNIT-02 | Read `EXTABLE.row`s                                    | One per exercise in order, with title, description, format, level, minutes, "Not yet" and a Start button |
| APP-UNIT-03 | Read `UNIT.sideCard`                                   | "0 of N", "N exercises to go, in any order.", a badge row and `UNIT.stillToDo` listing every exercise with minutes |
| APP-UNIT-04 | (after CONTENT-CATALOG) Midway: open a unit with some done and one started     | Done rows read "Do again" with the earned date; the started row reads "Started" with Continue; still-to-do excludes done ones |
| APP-UNIT-05 | Complete: open any unit                                | Side card reads "Earned. Every exercise in this unit is done."; no still-to-do list               |
| APP-UNIT-06 | (after CONTENT-CATALOG) Click Start, Continue, Do again, and a still-to-do item | Each opens that exercise                                                                         |
| APP-UNIT-07 | Click a course link                                    | That course's page                                                                                |
| APP-UNIT-08 | Open `/unit/not-a-unit`                                | `NOTFOUND.root`                                                                                   |
| APP-UNIT-09 | (phone) Open a unit                                    | The side card sits above or below the table; the table drops level and format columns or scrolls inside itself, with no page-wide horizontal scroll |

### APP-EXERCISE

Reference: `simple/exvars.js` `initExB` and `evAfter`, `simple/player.js` `PLAYER.run`. Layout B:
the task above the sheet, the sheet sized to its data, the how-to beside it, and live-checked
steps without a Check button.

| Id              | Steps                                                         | Expected                                                                                     |
| --------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| APP-EXERCISE-01 | Open a guided exercise                                        | `PLAYER.close`, title and "<Unit>, exercise n", step progress, and the badge chip "Finish to earn this badge" |
| APP-EXERCISE-02 | Read the stage                                                | `PLAYER.taskHead` shows "Step 1 of N", the step title and task; the grid sits under it with the target cells outlined (`data-state="target"`); `PLAYER.howTo` beside it shows "How to do it", the concept and key combos |
| APP-EXERCISE-03 | Live-checked step: look at the footer                         | No Check button; `PLAYER.feedback` says what the checker sees now, such as "E2 is empty"     |
| APP-EXERCISE-04 | Type a wrong formula into the target cell                     | Feedback updates to the specific miss (`data-state="live"`), and the step doesn't pass       |
| APP-EXERCISE-05 | Type the right formula                                        | Step passes: feedback `data-state="ok"`, cells marked ok, the primary button appears as Continue (Finish on the last step) |
| APP-EXERCISE-06 | Press Continue                                                | Next step renders; progress marks step 1 done and step 2 now                                 |
| APP-EXERCISE-07 | Step with a Check button (challenge, assemble): press Check with a wrong answer | Feedback `data-state="bad"` with the reason; the grid shakes (a running animation whose keyframes name contains "shake", not the reveal flashes); the miss is counted |
| APP-EXERCISE-08 | Read-only step (concept)                                      | Button reads Continue straight away; feedback is the card's line ending "then continue.", such as "Read it, then continue." |
| APP-EXERCISE-09 | Press `PLAYER.close` mid-exercise                             | Returns to the exercise's unit; the exercise shows as Started there and in Continue          |
| APP-EXERCISE-10 | Open an already earned exercise                               | Badge chip reads "Badge earned"; the exercise plays normally                                  |
| APP-EXERCISE-11 | Focus on open                                                 | Focus lands in the grid (or the step's autofocus control) without scrolling the page          |
| APP-EXERCISE-12 | (desktop) Resize the window while on a step                   | The sheet keeps fitting the free space; no double scrollbars                                  |
| APP-EXERCISE-13 | Open `/exercise/formulas/not-real`                            | `NOTFOUND.root` with a link to the Formulas unit                                              |
| APP-EXERCISE-14 | Open an exercise whose format is desktop only on a phone      | See APP-PHONE-05                                                                              |
| APP-EXERCISE-15 | Pass step 1, type into step 2, reload                         | The exercise opens again at step 1 with the starting sheet: work inside an exercise isn't saved, only that it was started. It stays listed as started |
| APP-EXERCISE-16 | Press browser Back in the middle of a step                    | Returns to the screen before, as the close button does; the exercise is recorded as started; Forward opens it again at step 1 |
| APP-EXERCISE-17 | Footer menu: Start over                                       | After a confirm, step 1 with the starting sheet; hints and the timer reset; an earned badge stays |
| APP-EXERCISE-18 | Footer menu: Reset this step                                  | The current step's starting sheet comes back; earlier steps stay done              |
| APP-EXERCISE-19 | A started exercise whose content changed in a new release     | Opens on the new content at step 1; still listed as started. A removed exercise follows APP-NOTFOUND-04 |

### APP-STEPSTRIP

Reference: `simple/exvars.js` `initExC` (the checklist), shown as a collapsible strip in layout B
on exercises with several steps (`build-plan.md` decision 4).

| Id               | Steps                                       | Expected                                                                                     |
| ---------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| APP-STEPSTRIP-01 | Open a one-step exercise                    | No `STEPSTRIP.root`                                                                          |
| APP-STEPSTRIP-02 | Open a four-step exercise                   | Strip shows collapsed: "Step 1 of 4" and the toggle, `aria-expanded="false"`                 |
| APP-STEPSTRIP-03 | Expand the strip                            | Every step title listed; step 1 `data-state="now"`, the rest "todo"                          |
| APP-STEPSTRIP-04 | Pass step 1, continue                       | Step 1 shows a check and `data-state="done"`; step 2 "now"                                   |
| APP-STEPSTRIP-05 | Click a future step in the strip            | Nothing happens: steps run in order inside an exercise                                       |
| APP-STEPSTRIP-06 | Collapse, reload, reopen                    | The strip's open or closed choice is remembered in this browser                              |
| APP-STEPSTRIP-07 | Keyboard: from the close button, Tab to the toggle, press Enter (focus opens in the grid, where Tab moves between cells) | Strip expands; Space collapses it again. As in APP-SHELL-12, Option+Tab is used only where Tab doesn't reach the button (WebKit on macOS) |

### APP-HINTS

Reference: `simple/player.js` (hint button, `stats.hints`), `lt-learn.js` `LA.hint`, the site's
"Hints in three steps" card.

| Id           | Steps                                                  | Expected                                                                                 |
| ------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| APP-HINTS-01 | On a step with hints, press Hint                       | Feedback shows the nudge with a lightbulb icon                                           |
| APP-HINTS-02 | Press Hint twice more                                  | A more specific hint, then the answer                                                    |
| APP-HINTS-03 | Finish the exercise after three hints                  | The completion shows "3 hints"; the badge is still earned                                |
| APP-HINTS-04 | Step without hints                                     | No Hint button                                                                           |
| APP-HINTS-05 | Pass a step                                            | Hint button hides until the next step                                                    |
| APP-HINTS-06 | (mac) Hint that names a shortcut                       | Uses Mac labels, such as "Cmd+T" for locking a reference; (win) uses "F4"               |

### APP-DONE

Reference: `simple/simple.js` `initExercise` `onDone`.

| Id          | Steps                                                         | Expected                                                                                      |
| ----------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| APP-DONE-01 | Fresh: finish an exercise without hints                       | `DONE.badge` shows the postmark at 140px, dated today, with a burst (`DONE.burst`); kicker "Badge earned"; title; "This badge is now on your profile. You didn't need a hint." |
| APP-DONE-02 | Read the stats                                                | `DONE.time` as m:ss, `DONE.hints` "0 hints", `DONE.unitProgress` "1/N in <Unit>", and the unit's badge row with this one earned |
| APP-DONE-03 | Read the footer                                               | "Next in <Unit>: <title> Or pick anything else from the library."; button "Next exercise"     |
| APP-DONE-04 | Press Next exercise                                           | The next not-done exercise in the unit opens                                                  |
| APP-DONE-05 | oneLeft persona: finish the last exercise of the first unit   | `DONE.unitBadge` "Unit badge earned: <Unit>"; footer "<Unit> is complete. Every badge in this unit is yours."; button "Back to the unit" |
| APP-DONE-06 | Finish the exercise that completes a course                   | `DONE.courseBadge` for each course just completed                                             |
| APP-DONE-07 | Do an earned exercise again                                   | Kicker "Done again"; "You already had this badge. Doing it again keeps it fresh."; no burst; the postmark date stays the first one |
| APP-DONE-08 | After finishing, check the top bar and Library                | Badge count up by one; the exercise leaves Continue                                           |
| APP-DONE-09 | Reduced motion on, finish an exercise                         | No burst animation; the badge appears without the stamp motion                                |

### APP-BADGES

Reference: `simple/simple.js` `initBadges`.

| Id            | Steps                                         | Expected                                                                                  |
| ------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| APP-BADGES-01 | Fresh: open `/badges`                         | Heading and intro; tallies `0/N` exercise, `0/15` unit, `0/N` course                      |
| APP-BADGES-02 | Fresh: recently earned                        | `BADGES.recentEmpty` says no badges yet and points to the library                        |
| APP-BADGES-03 | (after CONTENT-CATALOG) Midway: recently earned                       | Up to 8 badges at 52px with title and when; click opens that exercise                     |
| APP-BADGES-04 | (after CONTENT-CATALOG) Course and unit rows                          | One per course and unit with badge, name and `k/t`; earned ones in colour, others grey; click opens the course or unit |
| APP-BADGES-05 | Wall, All                                     | Grouped by unit with unit badge, name and count; every exercise badge, not-yet ones with `data-state="not-yet"` |
| APP-BADGES-06 | (after CONTENT-CATALOG) Wall, Earned, then Not yet                    | Only earned, then only missing; units with nothing to show are left out                   |
| APP-BADGES-07 | Complete persona, Not yet                     | The wall is empty, with a line saying every badge is earned                               |
| APP-BADGES-08 | Click a wall badge                            | That exercise opens                                                                       |

### APP-POSTMARK

Reference: `.scratchpad/badges/`, `simplified.md` Badge design.

| Id              | Steps                                                  | Expected                                                                                 |
| --------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| APP-POSTMARK-01 | Earned exercise badge at 96px or more                  | Round postmark in the unit colour with the exercise icon, unit name along the top, date along the bottom, three cancellation waves |
| APP-POSTMARK-02 | (after CONTENT-CATALOG) Earned exercise badge at 40px to 95px                  | Waves, no text                                                                           |
| APP-POSTMARK-03 | (after CONTENT-CATALOG) Earned exercise badge under 40px                       | Icon and ring only                                                                       |
| APP-POSTMARK-04 | Not-yet exercise badge                                 | Dashed grey circle, `data-state="not-yet"`                                               |
| APP-POSTMARK-05 | (after CONTENT-CATALOG) Unit badge and course badge at 96px                    | Perforated stamp, single frame for a unit, double frame for a course, name inside        |
| APP-POSTMARK-06 | Any badge                                              | Has an accessible name: "<Title> badge, earned 12 Nov 2026" or "<Title> badge, not yet earned" |
| APP-POSTMARK-07 | Date on a badge earned on 3 November                   | Printed in the learner's locale order, matching the reference format "3 Nov"             |

### APP-REFERENCE

Reference: `simple/more.js` `initReference`.

| Id               | Steps                                                  | Expected                                                                                       |
| ---------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| APP-REFERENCE-01 | Open `/reference`                                      | Heading, intro, search box focused, category chips starting with All, function list, and the first function's detail |
| APP-REFERENCE-02 | Read the detail                                        | Category chip, name, description, syntax `=SUMIFS(...)`, a live sheet with the formula in its result cell, and Practise it |
| APP-REFERENCE-03 | Change an input in the live sheet                      | The result cell recalculates                                                                   |
| APP-REFERENCE-04 | (win) Select the result cell, press F2; (mac) Ctrl+U   | The formula opens for editing, as the help line says                                           |
| APP-REFERENCE-05 | Click a category                                       | List narrows to that category; chip `data-state="on"`                                          |
| APP-REFERENCE-06 | Type "look" in search                                  | List narrows; ArrowDown and ArrowUp move the selection and update the detail, focus stays in the box |
| APP-REFERENCE-07 | Type "zzzz"                                            | `REFERENCE.empty` reads "No function matches "zzzz". Try a shorter search."                    |
| APP-REFERENCE-08 | Open `/reference/XLOOKUP`                              | XLOOKUP selected; the list item has `aria-selected="true"`                                     |
| APP-REFERENCE-09 | Click Practise it on a linked exercise                 | That exercise opens; earned ones note "Badge earned"                                           |
| APP-REFERENCE-10 | Function with no linked exercises                      | Practise it says none use it yet                                                               |
| APP-REFERENCE-11 | Open `/reference/NOTAFUNCTION`                         | The first function shows, with no error                                                        |

### APP-PROFILE

Reference: `simple/more.js` `initProfile`.

| Id             | Steps                                             | Expected                                                                                   |
| -------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| APP-PROFILE-01 | Fresh account: open `/profile` | Avatar initials, the account's name, "Joined <date>.", counts for exercise, unit and course badges |
| APP-PROFILE-02 | (after CONTENT-CATALOG) Midway: Pinned                                    | Up to six: completed courses, then completed units, then recent exercise badges             |
| APP-PROFILE-03 | Fresh: Pinned                                     | An empty line that points to the library                                                   |
| APP-PROFILE-04 | (after CONTENT-CATALOG) By unit                                           | Every unit with badge and `k/t`; click opens the unit                                      |
| APP-PROFILE-05 | (after CONTENT-CATALOG) Recent badges                                     | Up to 8 rows with badge, title, unit and when                                              |
| APP-PROFILE-06 | Signed in (M6): read handle and joined date       | "@handle. Joined <date>."                                                                  |
| APP-PROFILE-07 | Open from the account menu                        | Profile opens; Badges stays highlighted in the rail (the shell part is checked live in APP-SHELL-13) |

### APP-SETTINGS

Reference: `simple/more.js` `.mo-settings`.

| Id              | Steps                                                       | Expected                                                                                    |
| --------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| APP-SETTINGS-01 | Change the name and leave the field                         | Toast "Name saved."; the profile heading updates                                            |
| APP-SETTINGS-02 | Clear the name and leave the field                          | The previous name stays                                                                     |
| APP-SETTINGS-03 | (after ACCT-WEEKLY) Toggle Weekly email                     | Switch flips, `aria-checked` updates, toast "Saved."                                         |
| APP-SETTINGS-04 | Toggle Public profile | Turning it on asks for a handle and turning it off clears it |
| APP-SETTINGS-05 | Change keyboard to Windows                                  | Segment updates and APP-KEYBOARD applies everywhere                                          |
| APP-SETTINGS-06 | Reload after each change | Settings persist on the account |
| APP-SETTINGS-07 | Signed in (M7): plan row                                    | Shows Free, Trial with days left, or Pro; Manage billing opens the portal (BILL-PORTAL)      |
| APP-SETTINGS-08 | Signed in (M6): Sign out and Delete account                 | Present; behaviour in ACCT-SIGNOUT and ACCT-DELETE                                           |
| APP-SETTINGS-09 | Signed in: hold `PATCH /api/v1/me`, change the keyboard, type a new name while it's held, release | The name field keeps what was typed; once both saves settle, `/me` has the new keyboard and name |

### APP-KEYBOARD

Reference: `simple/app.js` (`isMac`, `K`, `keyStr`, `MOD`), `body[data-os]`.

| Id              | Steps                                                        | Expected                                                                               |
| --------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| APP-KEYBOARD-01 | An account made on this device, with no keyboard chosen | Mac on macOS, iPhone and iPad; Windows elsewhere. Read from the user agent (Mac, iPhone or iPad), unlike the demo's `navigator.platform`, which device emulation doesn't set |
| APP-KEYBOARD-02 | (mac) Open a fix step                                        | Help line reads "Ctrl+U edits it, Cmd+T cycles $ while editing"                         |
| APP-KEYBOARD-03 | (win) Same step                                              | "F2 edits it, F4 cycles $ while editing"                                                |
| APP-KEYBOARD-04 | (mac) Open a drill                                           | Combos show Cmd, such as Fill down "Cmd+D"; "Mac keys are shown"                        |
| APP-KEYBOARD-05 | Switch keyboard mid-exercise from settings, return           | Labels follow the new setting                                                           |
| APP-KEYBOARD-06 | Key with no Mac equivalent                                   | Shows "Not on Mac"                                                                      |
| APP-KEYBOARD-07 | (mac) In a grid, press Meta+D and Control+D                  | Both fill down; the grid accepts either modifier, labels follow the setting             |

APP-KEYBOARD-04 and -06 open drills, which need a physical keyboard, so they skip at phone width. The drill queue lists names as the reference does, so 04 reads the Cmd combo from the drill's copy and cards. On a phone, a desktop-only exercise opens on its notice in place of the player, and journeys that open any exercise accept either.

### APP-PROGRESS

Reference: `app/demo.js` (`DEMO.save`, the `SP.complete` wrapper, `SP.opened`). Progress is the
account's; browser storage only holds the outbox and the keys in "Accounts, personas and browser
storage".

| Id              | Steps                                                   | Expected                                                                                    |
| --------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| APP-PROGRESS-01 | Fresh: open an exercise, close it, reload               | The account lists the exercise as started and it shows in Continue                          |
| APP-PROGRESS-02 | Finish an exercise, reload                              | Badge kept, with its postmark date; badge count kept                                         |
| APP-PROGRESS-03 | Finish the same exercise again                          | `finishedAt` stays the first date; no second badge                                           |
| APP-PROGRESS-04 | Seed `cellwise.progress.v1`, from an older build, with finishes | Nothing reads it: the library and badge count show only the account's progress, the account gets none of it, and the key is removed |
| APP-PROGRESS-05 | Seed the account with an unknown exercise id            | Ignored in counts; kept on the account, since it may be a retired exercise                  |
| APP-PROGRESS-06 | `blockStorage()`, then use the app                      | Everything works; a finish reaches the account; no notice about browser storage             |
| APP-PROGRESS-07 | Two tabs: finish an exercise in one, then focus the other | The other tab's badge count updates without a reload                                      |
| APP-PROGRESS-08 | Finish an exercise after about 1:30, using one hint     | The completion moment shows "1 hint" and about 1:30; the account stores only the finish time |
| APP-PROGRESS-09 | Seed `cellwise.settings.v1` with malformed JSON         | The account's keyboard applies, and the stored value is replaced with it                    |
| APP-PROGRESS-10 | Seed `cellwise.settings.v1` with `version: 2`           | The account's keyboard applies, and the stored value is left untouched                      |
| APP-PROGRESS-11 | Make `localStorage.setItem` throw `QuotaExceededError`, finish an exercise | The badge shows and reaches the account; nothing throws                      |
| APP-PROGRESS-12 | Two tabs finish different exercises at the same time    | After a reload both completions are on the account                                          |
| APP-PROGRESS-13 | Collapse the step strip, finish a task run, play a drill | `cellwise.ui.v1`, `cellwise.runs.v1` and `cellwise.drill.v1` hold the shapes in "Accounts, personas and browser storage" |

### APP-NOTFOUND

Not designed. Proposed: a calm screen in the shell, in the sheet's language. Built in M1; the
journeys about content wait on the screens that know the content.

| Id              | Steps                                       | Expected                                                                                 |
| --------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| APP-NOTFOUND-01 | Open `/nothing-here`                        | `NOTFOUND.root` inside the shell, name box `#REF!`, formula text `=#REF!`, heading "This page doesn't exist", a link back to the library that opens it |
| APP-NOTFOUND-02 | (after APP-COURSE, APP-UNIT, APP-EXERCISE) Unknown course, unit or exercise | Same screen, with a line naming what wasn't found and a link to the closest parent |
| APP-NOTFOUND-03 | Read the document title and status          | Title "Not found · Cellwise"; the static host serves the app shell with 200 (single-page app), checked in `web-build` |
| APP-NOTFOUND-04 | (after CONTENT-CATALOG) Retired exercise id | A page that says the exercise was retired, shows the badge if earned and links to the unit |

### APP-PHONE

Reference: `simple/style.css` breakpoints and each format's `mobile` note in `lt-skill.js`. The
shell's phone layout is built in M1; the other journeys wait on their screens.

| Id           | Steps                                                  | Expected                                                                                    |
| ------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| APP-PHONE-01 | (phone) Open `/`                                       | Rail moves to the bottom with icons and labels; no horizontal page scroll; 16px side gutter |
| APP-PHONE-02 | (phone) (after APP-LIBRARY) Library                    | Side column (search, continue, badges) stacks above the courses                              |
| APP-PHONE-03 | (phone) (after APP-EXERCISE) Tap a cell in a guided exercise and type | The cell edits; the on-screen keyboard doesn't cover the cell or the footer   |
| APP-PHONE-04 | (phone) (after FMT-PREDICT, FMT-CHOICE, FMT-CHART) Predict, choice and chart-pick steps | Work fully by tap                                           |
| APP-PHONE-05 | (phone) (after APP-EXERCISE) Open a format, pivot, drill, run or chart-build exercise | `PLAYER.desktopOnly` explains it needs a computer with a keyboard, and offers the unit's other exercises; nothing is recorded |
| APP-PHONE-06 | (phone) (after APP-BADGES, APP-PROFILE) Badges and profile | Badges wrap; tallies stack                                                              |
| APP-PHONE-07 | (phone) (after APP-EXERCISE, APP-STEPSTRIP) An exercise in layout B | Task, then sheet, then how-to stack in one column; the step strip stays collapsible; the footer stays on screen |
| APP-PHONE-08 | (phone) (after APP-DONE) Finish an exercise            | The completion moment fits the width: postmark, stats and Next stack                        |
| APP-PHONE-09 | (phone) (after APP-REFERENCE) Reference                | The function list comes first; choosing one shows its detail with a way back to the list    |
| APP-PHONE-10 | (phone) Open the account menu                          | The menu fits inside the window, with nothing cut off at the right edge                     |
| APP-PHONE-11 | (phone) (after APP-EXERCISE) Turn the phone to landscape on a guided step | The sheet keeps fitting the short height and scrolls inside itself     |
| APP-PHONE-12 | (phone) (after AUTH-PAGES, BILL-CHECKOUT) The auth pages and billing | Both fit the width with no horizontal scroll |

### APP-LOADING

Not designed. The catalogue outline (ids, titles, format, level, minutes, access) ships with the
app, so the library, courses and units never wait on the API. Exercise bodies come from the API
when an exercise opens, so the exercise page has a loading state and a failure state. Journeys
hold or abort requests with `page.route`.

| Id             | Steps                                                       | Expected                                                                         |
| -------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| APP-LOADING-01 | Hold `GET /api/v1/exercises/<id>`, open the exercise        | `PLAYER.loading` shows with `aria-busy`, no grid; once released the exercise shows with its grid ready |
| APP-LOADING-02 | Signed in, abort every `/api` request once the session has answered, open Library and a unit | Both show from the outline in the app, with the progress the account last answered with; no error screen |
| APP-LOADING-03 | Abort the request for one exercise                          | `ERROR.root` says the exercise couldn't be loaded, with Try again and a link back to its unit |
| APP-LOADING-04 | Abort, then allow, then press Try again                     | The exercise loads without a page reload                                         |
| APP-LOADING-05 | Free, abort the preview of a Pro exercise | The same message with Try again; nothing read-only shows |

### FMT-CONCEPT

| Id             | Steps                        | Expected                                                                                  |
| -------------- | ---------------------------- | ----------------------------------------------------------------------------------------- |
| FMT-CONCEPT-01 | Open the concept sample      | `PLAYER.kicker` "New idea", title, concept text and an example in `FMT.concept.example`            |
| FMT-CONCEPT-02 | Read the footer              | "Try the example on the right, then continue." (or the step's own line); button Continue  |
| FMT-CONCEPT-03 | Press Continue               | The next step renders; no miss or hint is counted (`ATTR.misses` stays "0")               |
| FMT-CONCEPT-04 | (formulas/other-workbooks) Click each pill on the links card | The pill is pressed, and the formula, the value chip (good or bad) and the note change; "Rows added while closed" shows $9,850.00 marked bad |
| FMT-CONCEPT-05 | Use an interactive example   | Cycling the reference to `$G$1` makes every copy read G1; picking `=(A1+B1)*C1` shows 14 and its note |

### FMT-GUIDED

| Id            | Steps                                                         | Expected                                                                         |
| ------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| FMT-GUIDED-01 | Open the sample                                               | `PLAYER.kicker` "Do it", task, grid, and "While typing a formula, click a cell to insert its reference. Drag to insert a range." |
| FMT-GUIDED-02 | Enter the right formula by typing                             | Passes as soon as it's committed; target cells marked ok                         |
| FMT-GUIDED-03 | Enter it by pointing (type `=`, click cells)                  | Passes the same way                                                              |
| FMT-GUIDED-04 | Type a value instead of a formula                             | Doesn't pass; the live line names the cell and says it's a typed value           |
| FMT-GUIDED-05 | Step with `sheet: "keep"`                                     | Starts from the sheet as the previous step left it                               |
| FMT-GUIDED-06 | Hints 1 to 3                                                  | Each level is specific to the step and the last gives the answer                 |

### FMT-PREDICT

| Id             | Steps                                              | Expected                                                                                 |
| -------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| FMT-PREDICT-01 | Open the options sample                            | `PLAYER.kicker` "Predict", the sheet read-only, the question and numbered options as a radiogroup |
| FMT-PREDICT-02 | Press Check with nothing picked                    | "Pick an answer first. Number keys work too."; no miss counted (`ATTR.misses` stays "0") |
| FMT-PREDICT-03 | Press 2                                            | Option 2 selected, `aria-checked="true"`                                                 |
| FMT-PREDICT-04 | Check the right answer                             | "Right." with the explanation; the reveal fills the sheet cell by cell and marks them ok |
| FMT-PREDICT-05 | Check a wrong answer                               | "Not quite. It's <answer>." with the explanation; options disabled, right one marked right, picked one wrong; button Continue; one miss (`ATTR.misses` is "1") |
| FMT-PREDICT-06 | Typed-number sample: press Enter with an empty box | "Type a number first."                                                                   |
| FMT-PREDICT-07 | Type " $1,250 ", "1250%", "12 50" and "1250.004" for an answer of 1250 | Each accepted with no miss: `$`, commas, `%` and spaces are ignored; within 0.005 counts |

### FMT-EXPLORE

| Id             | Steps                                          | Expected                                                                                  |
| -------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| FMT-EXPLORE-01 | Open the sample                                | Slider with label and value, the grid, bars for the watched cells, the question and options |
| FMT-EXPLORE-02 | Move the slider with the mouse or arrow keys   | The input cell, the watched values and the bars update                                    |
| FMT-EXPLORE-03 | Check after fewer than three moves             | "Move the slider through its range first."                                                |
| FMT-EXPLORE-04 | Move, then check with no option                | "Pick an answer first."                                                                   |
| FMT-EXPLORE-05 | Wrong option                                   | "Look again." with the step's tip; one miss; can try again                                |
| FMT-EXPLORE-06 | Right option                                   | "Right." with the explanation; options disabled                                           |
| FMT-EXPLORE-07 | Click the slider, then press ArrowRight twice without focusing it first | The value, the input cell and the bars step by 2, in every browser including Safari |

### FMT-FIX

| Id         | Steps                                              | Expected                                                                                |
| ---------- | -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| FMT-FIX-01 | Open the sample                                    | `PLAYER.kicker` "Fix the sheet", "Reported problems" list with "0 of N fixed", the grid           |
| FMT-FIX-02 | Fix one problem                                    | Its item ticks (`data-state="done"`) with the why; count "1 of N fixed"; cell marked ok |
| FMT-FIX-03 | Check with problems left                           | "N still open." with the first open symptom                                              |
| FMT-FIX-04 | Hint 1                                             | "The cells with problems are outlined." and the cells get `data-state="suspect"`        |
| FMT-FIX-05 | Hints 2 and 3                                      | "Start with <cell>." then the answer for it                                             |
| FMT-FIX-06 | Fix all                                            | Passes live: "All N problems fixed."                                                     |

### FMT-CHALLENGE

| Id               | Steps                                                       | Expected                                                                              |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| FMT-CHALLENGE-01 | Open the sample                                             | "How it's checked" rules; footer "Any correct method passes. Press Check when you're ready." and a Check button (no live pass) |
| FMT-CHALLENGE-02 | Check with the target empty                                 | "<cell> is empty." with "Start with = and build your formula."                        |
| FMT-CHALLENGE-03 | Type the right number by hand                               | "<cell> holds a typed value." Write a formula                                         |
| FMT-CHALLENGE-04 | (seed) A formula that's right only for the current inputs (hard-coded constant) | "Right answer, but it doesn't follow the data." naming the changed input, which the seed fixes |
| FMT-CHALLENGE-05 | Banned pattern from the step                                | That pattern's message                                                                |
| FMT-CHALLENGE-06 | Fill the formula only in the first target cell              | "<cell> is empty." telling you to fill from the first target                          |
| FMT-CHALLENGE-07 | A correct formula different from the model answer           | "Solved, and it holds up with changed inputs."; `FMT.challenge.solutions` lists the other solutions the author wrote into the exercise. No player counts or histograms: nothing records other players' answers |

### FMT-ASSEMBLE

| Id              | Steps                                         | Expected                                                                                  |
| --------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| FMT-ASSEMBLE-01 | (seed) Open the sample                        | Target cell, empty slots with `=`, preview "The result appears here as you build.", the token bank in the seeded order, including distractors |
| FMT-ASSEMBLE-02 | Click tokens                                  | They move to the slots and disable in the bank; the preview shows the formula and its live value |
| FMT-ASSEMBLE-03 | Click a placed token                          | It returns to the bank                                                                    |
| FMT-ASSEMBLE-04 | Focus the slots, press Backspace              | Last token removed                                                                        |
| FMT-ASSEMBLE-05 | Check empty                                   | "The formula is empty."                                                                   |
| FMT-ASSEMBLE-06 | Build a formula that errors                   | "That formula returns #NAME?." with the order hint                                        |
| FMT-ASSEMBLE-07 | Wrong argument order                          | "It returns X, not Y."                                                                    |
| FMT-ASSEMBLE-08 | Right order, press Enter in the slots         | Passes; the formula is written into the target cell and marked ok                         |
| FMT-ASSEMBLE-09 | Hint 2 with a wrong token placed              | Names the first token that's out of place                                                 |

### FMT-CHOICE

| Id            | Steps                          | Expected                                                                  |
| ------------- | ------------------------------ | ------------------------------------------------------------------------- |
| FMT-CHOICE-01 | Open the sample                | Question and cards as a radiogroup, in the step's column count            |
| FMT-CHOICE-02 | Pick with a number key         | That card selected                                                        |
| FMT-CHOICE-03 | Check a wrong card             | "Not that one." with that card's why, shown on the card; one miss         |
| FMT-CHOICE-04 | Check the right card           | "Right." with the explanation; every card shows its why; cards disabled   |

### FMT-FORMAT (desktop)

| Id            | Steps                                                       | Expected                                                                            |
| ------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| FMT-FORMAT-01 | Open the sample                                             | Target sheet (read-only, no formula bar) beside your sheet, the ribbon with Home and Format tabs, legend, "Show differences" toggle, "N cells still differ" |
| FMT-FORMAT-02 | Select C2:D5, press the currency shortcut                   | Those cells show currency; differ count drops                                       |
| FMT-FORMAT-03 | Bold the headers with the ribbon button                     | Same result as the shortcut: any method counts                                      |
| FMT-FORMAT-04 | Turn on Show differences                                    | Cells marked ok or wrong; up to five differences listed                             |
| FMT-FORMAT-05 | Check with differences left                                 | The first difference named; toggle turned on                                         |
| FMT-FORMAT-06 | Highlight step: set the rule on the Format tab with the threshold | Cells over the threshold highlight; change the threshold and the highlight follows, and the cell that now differs from the target is counted and marked |
| FMT-FORMAT-07 | Match everything                                            | Passes live: "Your sheet matches the target."                                        |
| FMT-FORMAT-08 | Ribbon selection label                                      | `RIBBON.selection` shows the current range as you select                            |
| FMT-FORMAT-09 | At 1100px wide                                              | The target sits above your sheet, both as wide as the column and fully shown, with no sideways scroll |

### FMT-CLEAN

| Id           | Steps                                                       | Expected                                                                                |
| ------------ | ----------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| FMT-CLEAN-01 | Open the sample                                             | Source column, empty destination, the Flash Fill card                                   |
| FMT-CLEAN-02 | Type the first cleaned value                                | Ghost suggestions fill the column; `FMT.clean.flashFillBar` says "Flash Fill can fill N more cells in column B..." |
| FMT-CLEAN-03 | Press Ctrl+E (or Accept suggestions)                        | Suggestions written; passes when all match                                              |
| FMT-CLEAN-04 | Write `=PROPER(TRIM(A2))` and fill down instead             | Also passes                                                                             |
| FMT-CLEAN-05 | Leave a trailing space in one value                         | "B4 shows "ana ". There are extra spaces."                                              |
| FMT-CLEAN-06 | Number stored as text in a numeric column                   | "It's still text, so SUM will skip it."                                                 |

### FMT-CHART

| Id           | Steps                                                         | Expected                                                                               |
| ------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| FMT-CHART-01 | Pick sample: open                                             | Question, data preview and five chart cards; "Pick a chart with the mouse or keys 1 to 5." |
| FMT-CHART-02 | Press 2, then Check                                           | Line selected; the right card passes with the step's why; a wrong one gives its own message |
| FMT-CHART-03 | (desktop) Build sample: select A1:B13                         | Preview draws a column chart of the selection; range label reads "selection A1:B13"    |
| FMT-CHART-04 | Press Alt+F1 (or Insert chart)                                | Chart inserted; passes if type and range are accepted                                  |
| FMT-CHART-05 | Insert without the label column                               | "The chart reads B1:B13, with no month labels."; the insert is undone                  |
| FMT-CHART-06 | Choose the wrong chart type, insert                           | "A pie chart." with the step's reason                                                  |
| FMT-CHART-07 | Press Escape after inserting                                  | Back to following the selection                                                        |

### FMT-PIVOT (desktop)

| Id           | Steps                                                         | Expected                                                                               |
| ------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| FMT-PIVOT-01 | Open the sample                                               | Fields list, four zones (Filters, Columns, Rows, Values), empty table "Add a number field to Values to see totals.", the question and answer buttons |
| FMT-PIVOT-02 | Drag Region to Rows and Revenue to Values                     | The table shows Sum of Revenue by region with a total row, each matching the sample data |
| FMT-PIVOT-03 | Focus a field, press R, C, V or F                             | Field moves to that zone                                                               |
| FMT-PIVOT-04 | Tick a field's checkbox                                       | Numbers go to Values; text goes to Rows, or Columns if Rows is taken                   |
| FMT-PIVOT-05 | Remove a placed field                                         | It leaves the zone; the table updates                                                  |
| FMT-PIVOT-06 | Put Quarter in Filters, choose Q2                             | Totals filter to Q2                                                                    |
| FMT-PIVOT-07 | Check without Values                                          | "The PivotTable doesn't total Revenue yet."                                            |
| FMT-PIVOT-08 | Right table, no answer                                        | "The table is right. Now pick the answer it shows."                                    |
| FMT-PIVOT-09 | Right table, wrong answer, then right answer                  | "<answer> isn't the highest." then passes                                              |

### FMT-DRILL (desktop)

| Id           | Steps                                                       | Expected                                                                                |
| ------------ | ----------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| FMT-DRILL-01 | (seed) Open the sample with drill history seeded in `cellwise.drill.v1` | Queue weakest first (most missed, then least seen), progress "0 / N", the first card with its combo, "Keys you press appear here." |
| FMT-DRILL-02 | (win) Press Control+D on "Fill down"                        | Counts as right; "You pressed Ctrl+D"; the next card                                    |
| FMT-DRILL-03 | Press the wrong combo                                       | "You pressed X. <name> is <combo>. Try it now."; the item comes back soon               |
| FMT-DRILL-04 | Press a plain letter                                        | Ignored                                                                                 |
| FMT-DRILL-05 | Press Skip                                                  | The current card moves to the end                                                       |
| FMT-DRILL-06 | Finish the queue                                            | Passes; the stats table shows reps, misses, best and average per shortcut               |
| FMT-DRILL-07 | (mac) Same drill                                            | Expects Cmd combos and shows Mac labels. In M3 the harness reads the setting from `cellwise.settings.v1` |
| FMT-DRILL-08 | A browser-reserved combo (such as Ctrl+W)                   | Never part of a drill; the list only uses keys the page can capture                     |

### FMT-RUN (desktop)

| Id         | Steps                                                       | Expected                                                                                  |
| ---------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| FMT-RUN-01 | Open the sample                                             | Task 1 of 7, timer 0.0, Mouse-free chip, split list, personal best; "Timer starts on your first key." |
| FMT-RUN-02 | Press the first key                                         | Timer starts                                                                              |
| FMT-RUN-03 | Complete each task by keyboard                              | Each split records with its difference from the best; the next task shows                 |
| FMT-RUN-04 | Click a cell with the mouse                                 | The Mouse-free chip changes to say the mouse was used                                     |
| FMT-RUN-05 | Seed a best in `cellwise.runs.v1`, finish faster            | "New personal best: Xs" and how much faster; the new best is stored                       |
| FMT-RUN-06 | Finish slower                                               | "Run complete: Xs"                                                                        |

### FMT-CASE

| Id          | Steps                                                       | Expected                                                                                  |
| ----------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| FMT-CASE-01 | Open a case                                                 | Intro card: where, title, text, rules grid and the mix of formats; `PLAYER.clock` starts at the case's minutes |
| FMT-CASE-02 | Move the clock on one second (`page.clock.runFor`)          | Clock counts down m:ss                                                                    |
| FMT-CASE-03 | Under one minute left                                       | Clock gets `data-state="bad"`                                                             |
| FMT-CASE-04 | Clock reaches zero                                          | Clock stops at 0:00; you can still finish (a case isn't failed by time)                    |
| FMT-CASE-05 | Work through mixed steps                                    | Each step uses its own format; hints follow the case's rule                               |
| FMT-CASE-06 | Finish a free catalogue case in the app (the harness has no completion moment) | Earns its badge like any exercise (no pass mark); time and hints shown                    |

### FMT-EXAMTASK

| Id              | Steps                                                 | Expected                                                                          |
| --------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------- |
| FMT-EXAMTASK-01 | Open the sample                                       | Kicker, title, objective with a target icon, task, ribbon and sheet               |
| FMT-EXAMTASK-02 | Apply Currency to D2:D9 with the ribbon               | Passes live                                                                       |
| FMT-EXAMTASK-03 | Total D2:D9 in D10 without a function (`=D2+D3+...`)  | Doesn't pass: the task asks for a function                                        |
| FMT-EXAMTASK-04 | Wrong cell                                            | That cell marked wrong with the reason                                            |
| FMT-EXAMTASK-05 | Format as table and insert a chart from the ribbon    | Table and chart checks pass; `FMT.examTask.chart` shows the chart                 |
| FMT-EXAMTASK-06 | Freeze panes from the ribbon, then scroll the sheet   | The frozen-panes check passes; scrolling hides row 1 before, and row 1 stays fully in view after |

### FMT-SHEETCHECKS

Checks the catalogue review adds. Each runs in a guided or exam-task sample.

| Id                 | Steps                                                   | Expected                                                                    |
| ------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------- |
| FMT-SHEETCHECKS-01 | Add a list validation rule to a range                   | Passes; typing a value outside the list is rejected with a message          |
| FMT-SHEETCHECKS-02 | Sort a table by two columns                             | The sort-state check passes in any method                                   |
| FMT-SHEETCHECKS-03 | Turn on a filter and filter one column                  | The filter-state check passes; hidden rows don't count in visible totals    |
| FMT-SHEETCHECKS-04 | Define a named range and use it in a formula            | The names check passes; the formula bar shows the name                      |
| FMT-SHEETCHECKS-05 | Protect a sheet leaving input cells unlocked            | The protection check passes; editing a locked cell shows the locked message |
| FMT-SHEETCHECKS-06 | Set orientation, print area and fit to one page         | The page-setup check passes                                                 |
| FMT-SHEETCHECKS-07 | Format a range as a table and name it                   | The table check passes on the name, range and header row                    |
| FMT-SHEETCHECKS-08 | Add a conditional formatting rule (greater than, colour scale) | The rule check passes on the range, rule type and threshold, in any order of steps |
| FMT-SHEETCHECKS-09 | Remove duplicates from a list                           | The result check passes on the remaining rows, however they were removed    |
| FMT-SHEETCHECKS-10 | Split a column with Text to Columns                     | The result check passes on the new columns                                  |
| FMT-SHEETCHECKS-11 | Add a note to a cell                                    | The notes check passes on the cell and text                                 |
| FMT-SHEETCHECKS-12 | Freeze the top row and first column (outside exam tasks) | The frozen-panes check passes                                              |

## Journeys: grid

Grid journeys run on `/dev/grid?fixture=<name>` in M2 and stay valid wherever the grid is used.
Use `SheetGrid` from `e2e/src/support/grid.ts`.

### GRID-RENDER

| Id             | Steps                                         | Expected                                                                              |
| -------------- | --------------------------------------------- | ------------------------------------------------------------------------------------- |
| GRID-RENDER-01 | Open fixture `orders`                         | Column letters and row numbers; header cells styled; numbers right-aligned            |
| GRID-RENDER-02 | Fixture `formats`                             | Currency `$1,240.00`, percent `62%`, integer with thousands separators, date `20 Nov 2026` |
| GRID-RENDER-03 | Cells with errors                             | `#DIV/0!`, `#N/A`, `#REF!`, `#NAME?`, `#VALUE!`, `#NUM!`, `#NULL!`, `#CALC!` and `#SPILL!` shown with the error style |
| GRID-RENDER-04 | Fixture `locked`: type into a locked cell     | Nothing changes; the grid shakes; a locked event fires                                |
| GRID-RENDER-05 | Number stored as text                         | Left-aligned, with the stored-as-text marker the content uses                         |
| GRID-RENDER-06 | Long text in a narrow column                  | Spills into the empty neighbour, clipped when the neighbour has a value               |
| GRID-RENDER-07 | Enter `=A1+1` in A1, then a loop across two cells | A circular reference warning naming the cells; the cells show 0, as Excel does    |
| GRID-RENDER-08 | Switch calculation to manual, change an input, press F9 | Dependent cells keep their old values until F9, then update; the status bar says Calculate while values are stale |
| GRID-RENDER-09 | (seed) `=RAND()` and `=RANDBETWEEN(1,6)`, then run the step's check twice | The same values on every load and every check; they change only on an edit or F9 |

### GRID-SELECT

| Id             | Steps                                                   | Expected                                                                     |
| -------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------- |
| GRID-SELECT-01 | Click B2                                                | Cursor on B2; name box `B2`; headers B and 2 highlighted                     |
| GRID-SELECT-02 | Click B2, shift-click D5                                | Name box `B2:D5`; cells inside marked selected                               |
| GRID-SELECT-03 | (desktop) Drag from B2 to D5                            | Same as above                                                                |
| GRID-SELECT-04 | Click column header C                                   | Whole column selected                                                        |
| GRID-SELECT-05 | Click row header 3                                      | Whole row selected                                                           |
| GRID-SELECT-06 | Select a range with several numbers                     | Status bar shows Average, Count and Sum; single cell shows none              |
| GRID-SELECT-07 | (phone) Tap a cell, then tap another with the range control | Range selected                                                           |

### GRID-EDIT

| Id           | Steps                                                         | Expected                                                                       |
| ------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| GRID-EDIT-01 | Select B2, type "42", press Enter                             | B2 shows 42; cursor moves to B3                                                |
| GRID-EDIT-02 | Commit with Tab, Shift+Tab, Shift+Enter                       | Cursor moves right, left, up                                                   |
| GRID-EDIT-03 | Type, then press Escape                                       | Edit cancelled; the old value stays                                            |
| GRID-EDIT-04 | (win) F2 on a formula cell; (mac) Ctrl+U                      | Editor opens with the formula, caret at the end; mode "Edit"                   |
| GRID-EDIT-05 | Double-click a cell                                           | Editor opens                                                                   |
| GRID-EDIT-06 | Type `=sum(b2:b5` and press Enter                             | Stored as `=SUM(B2:B5)`: bracket closed, function and refs upper-cased        |
| GRID-EDIT-07 | Click another cell while editing a plain value                | The edit commits                                                               |
| GRID-EDIT-08 | Edit a cell, then click outside the grid                      | The edit commits on blur                                                       |
| GRID-EDIT-09 | Delete on a selection; Backspace on a single cell             | Unlocked cells cleared; locked ones untouched                                  |

### GRID-KEYS

| Id           | Steps                                                         | Expected                                                                       |
| ------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| GRID-KEYS-01 | Arrow keys                                                    | Cursor moves one cell and stops at the edges                                   |
| GRID-KEYS-02 | From A1 in a filled column, press `jumpDown`                  | Cursor jumps to the last filled cell; from there to the next filled block or the sheet edge |
| GRID-KEYS-03 | `selectToEdgeDown` from E2                                    | Selects E2 to the last filled row                                              |
| GRID-KEYS-04 | Home, then `home`                                             | Start of the row, then A1                                                      |
| GRID-KEYS-05 | `end`                                                         | Last used cell                                                                 |
| GRID-KEYS-06 | PageDown, PageUp, Alt+PageDown                                | Moves by a screen down, up, right                                              |
| GRID-KEYS-07 | Shift+Space, Control+Space                                    | Row, then column selected                                                      |
| GRID-KEYS-08 | `selectRegion` inside a table                                 | The current region selected                                                    |
| GRID-KEYS-09 | `bold`, `currency`, `percent`, `number`, `dateFormat` on a selection | Formats applied; `number` shows two decimals as Excel's #,##0.00 does |
| GRID-KEYS-10 | `today`                                                       | Today's date written as a date                                                 |
| GRID-KEYS-11 | `autoSum` under a column of numbers                           | Editor opens with `=SUM(<range above>)`                                        |
| GRID-KEYS-12 | `undo` after an edit, a fill and a clear                      | Each is undone in turn, up to 50 steps                                         |
| GRID-KEYS-13 | `revealActive` after scrolling away                           | The active cell scrolls to the centre                                          |
| GRID-KEYS-14 | Every command                                                 | The harness event log records the command name and the keys pressed (used by drills and hints) |
| GRID-KEYS-15 | Copy E2 (`=C2*D2`) and paste into E5                          | E5 reads `=C5*D5`: relative references shift, absolute ones stay; a marching border marks the copied cell until Escape |
| GRID-KEYS-16 | Cut B2:B4 and paste at F2                                     | The values move; formulas that pointed at B2:B4 now point at F2:F4                |
| GRID-KEYS-17 | With clipboard permission granted, paste plain text copied from the task (tabs and new lines) | Fills a block of cells from the active cell; numbers parse as numbers  |
| GRID-KEYS-18 | Undo, then redo with Ctrl+Y (win) or Cmd+Shift+Z (mac)        | The undone change comes back; a new edit clears the redo list                    |
| GRID-KEYS-19 | Paste onto a range with a locked cell                         | Locked cells are skipped and the grid shakes, as in GRID-RENDER-04                |
| GRID-KEYS-20 | Every drill                                                   | Copy, cut, paste and redo may appear in drills, since the grid supports them; no drill asks for a key the grid doesn't handle |

### GRID-POINT

| Id            | Steps                                                       | Expected                                                                         |
| ------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| GRID-POINT-01 | Type `=` then click B2                                      | Editor reads `=B2`; mode "Point"; a coloured ref box round B2                     |
| GRID-POINT-02 | Type `+`, drag C2 to C5                                     | `=B2+C2:C5`; second box in the next colour                                        |
| GRID-POINT-03 | Shift-click to extend the last pointed ref                  | The ref becomes a range                                                          |
| GRID-POINT-04 | (win) F4 with the caret on `B2`; (mac) Meta+T               | Cycles `$B$2`, `B$2`, `$B2`, `B2`                                                |
| GRID-POINT-05 | Type a character after pointing                             | Point mode ends; mode "Edit"                                                     |
| GRID-POINT-06 | Formula bar while editing                                   | Refs coloured to match their boxes                                               |

### GRID-FILL

| Id           | Steps                                                     | Expected                                                                       |
| ------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------ |
| GRID-FILL-01 | E2 `=C2*D2`, select E2:E10, `fillDown`                    | E3 reads `=C3*D3` ... E10; values correct; a fill flash shows                  |
| GRID-FILL-02 | `$G$1` in the source, fill down                           | The absolute ref stays fixed                                                   |
| GRID-FILL-03 | `fillRight`                                               | Columns shift                                                                  |
| GRID-FILL-04 | Select E2:E10, type a formula, press `fillSelection`      | Every selected cell gets the shifted formula                                    |
| GRID-FILL-05 | Fill across a locked cell                                 | The locked cell is skipped                                                     |
| GRID-FILL-06 | Fill copies number formats                                | Target cells take the source's format                                          |

### GRID-FBAR

| Id           | Steps                                       | Expected                                                         |
| ------------ | ------------------------------------------- | ---------------------------------------------------------------- |
| GRID-FBAR-01 | Select a formula cell                       | Formula bar shows the formula with coloured tokens; cell shows the value |
| GRID-FBAR-02 | Select a value cell                         | Formula bar shows the raw value                                  |
| GRID-FBAR-03 | Select a range                              | Name box shows `B2:D5`                                           |
| GRID-FBAR-04 | Grid configured without a formula bar       | No `GRID.formulaBar`                                             |
| GRID-FBAR-05 | Type `D7` into the name box, press Enter    | The cursor jumps to D7 and scrolls it into view                   |
| GRID-FBAR-06 | Type a range or a defined name into the name box | The range, or the named range, is selected; a new name names the selection, as in Excel; text that can't be a name shows a message and changes nothing |

### GRID-FIT

| Id          | Steps                                                     | Expected                                                              |
| ----------- | --------------------------------------------------------- | --------------------------------------------------------------------- |
| GRID-FIT-01 | Open a padded grid in a tall container                    | The sheet grows to the free height and scrolls inside itself          |
| GRID-FIT-02 | Resize the window smaller, then larger                    | The sheet follows; the page itself doesn't scroll                     |
| GRID-FIT-03 | Two sheets side by side (format step)                     | The visible parts of both sheets end on the same line                 |
| GRID-FIT-04 | A compact grid (`fill: false`)                            | Sized to its data, no padding rows                                    |

### GRID-SHEETS

| Id             | Steps                                                  | Expected                                                              |
| -------------- | ------------------------------------------------------ | --------------------------------------------------------------------- |
| GRID-SHEETS-01 | Fixture `two-sheets`                                   | Sheet tabs show; the active tab is marked                             |
| GRID-SHEETS-02 | Click the second tab                                   | Its cells show; the name box keeps working                            |
| GRID-SHEETS-03 | On Sheet1, enter `=Prices!B2*2`                        | Value uses the other sheet                                            |
| GRID-SHEETS-04 | Point to a cell on another sheet while editing         | Inserts `Prices!B2`                                                   |
| GRID-SHEETS-05 | Change the source on the other sheet                   | The dependent formula updates                                         |
| GRID-SHEETS-06 | Reference a sheet that doesn't exist                   | `#REF!`                                                               |

### GRID-SPILL

| Id            | Steps                                                  | Expected                                                              |
| ------------- | ------------------------------------------------------ | --------------------------------------------------------------------- |
| GRID-SPILL-01 | Enter `=SEQUENCE(5)` in A2                             | A2:A6 fill; spilled cells show a spill border; only A2 holds the formula |
| GRID-SPILL-02 | Put a value in A4, re-enter                            | A2 shows `#SPILL!`                                                    |
| GRID-SPILL-03 | `=SUM(A2#)` elsewhere                                  | Sums the whole spill; follows its size when it changes                |
| GRID-SPILL-04 | Select a spilled cell                                  | Formula bar shows the formula greyed                                  |
| GRID-SPILL-05 | Type into a spilled cell                               | The spill source shows `#SPILL!`                                      |
| GRID-SPILL-06 | (fix step) A value check with formulas over G2:G4, where `=UNIQUE(E2:E5)` in G2 is blocked by G3 | Typing a value in G3 fails the check and G2 shows `#SPILL!`; clearing G3 lets the list spill and the check passes |

### GRID-TABLES

Tables unit, on the `tables` harness fixture: the orders data on an exercise sheet under the small
ribbon. The grid draws a table's banding and header, and the engine resolves structured
references.

| Id             | Steps                                                  | Expected                                                              |
| -------------- | ------------------------------------------------------ | --------------------------------------------------------------------- |
| GRID-TABLES-01 | Select a range with headers, Format as table           | Header row, banded rows and filter buttons; the table gets a name such as `Table1` |
| GRID-TABLES-02 | In a new column, type `=[@Price]*[@Qty]`               | The formula fills the whole column; each row uses its own values       |
| GRID-TABLES-03 | Elsewhere, `=SUM(Table1[Total])`                       | Sums the column; follows the table when a row is added                |
| GRID-TABLES-04 | Type in the row under the table                        | The table grows to include it; calculated columns fill in             |

### GRID-CONDFMT

Conditional formatting unit, on the `rules` harness fixture: a blank exercise sheet under the
small ribbon.

| Id              | Steps                                                 | Expected                                                              |
| --------------- | ----------------------------------------------------- | --------------------------------------------------------------------- |
| GRID-CONDFMT-01 | Add a "greater than 100" highlight rule to a range    | Cells above 100 take the rule's fill; others don't                    |
| GRID-CONDFMT-02 | Change a value across the threshold                   | Its fill follows straight away                                        |
| GRID-CONDFMT-03 | Colour scale and data bars on a range                 | Drawn from the range's minimum to maximum                              |
| GRID-CONDFMT-04 | A formula rule such as `=$C2="Late"`                  | Whole rows highlight where the formula is true                         |

### GRID-TOOLS

The grid-simulated features the Wave 1 units use (`catalog-review.md` section 5 and the Tiers
table). Each is reached from the small ribbon or its Excel key.

| Id            | Steps                                                  | Expected                                                              |
| ------------- | ------------------------------------------------------ | --------------------------------------------------------------------- |
| GRID-TOOLS-01 | Freeze panes at B2, scroll down and right              | Row 1 and column A stay in place                                      |
| GRID-TOOLS-02 | Find and Replace "N." with "North"                     | Every match changes; the count of replacements shows                  |
| GRID-TOOLS-03 | Go To Special, Blanks, in a range                      | Only the empty cells are selected                                     |
| GRID-TOOLS-04 | Remove Duplicates on a list                            | Duplicates removed; a message says how many were removed and how many remain |
| GRID-TOOLS-05 | Text to Columns on "Last, First" with a comma          | Splits into two columns                                               |
| GRID-TOOLS-06 | Sort by a column from the ribbon; filter a column from its header button | Rows reorder; filtered rows hide and the row numbers show the gap |
| GRID-TOOLS-07 | Add a note to a cell, hover or select it               | A note marker in the corner; the note shows                           |
| GRID-TOOLS-08 | Click a checkbox cell                                  | It toggles between TRUE and FALSE; formulas that read it update       |
| GRID-TOOLS-09 | Open print preview after setting orientation and print area | The preview shows the print area on pages in that orientation, drawn from page setup |

## Journeys: accounts and sync

All run with auth stand-ins (`CELLWISE_STAND_INS=1`).

### ACCT-GATE

Every app path needs a session (route table). The return path is followed only when it's a path
inside the app that isn't another auth page.

| Id            | Steps                                                       | Expected                                                                                 |
| ------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ACCT-GATE-01  | Signed out: open the library, a unit with `?q=`, an exercise, badges, reference, profile, billing and an unknown path | Each lands on `/sign-in?return=<that path and query>`; `SHELL.root` never shows |
| ACCT-GATE-02  | Signed out: open an exercise, sign in on the page it sends you to | Back on that exercise, signed in                                                  |
| ACCT-GATE-03  | Sign in from `/sign-in?return=` with `https://elsewhere.example`, `//elsewhere.example`, `/\elsewhere.example`, `/sign-up` and `javascript:alert(1)` | The library every time; never another origin or an auth page |
| ACCT-GATE-04  | Signed in: open `/sign-in`, `/sign-up` and `/forgot-password`, then `/sign-up?return=/badges` | The library for the first three; badges for the last                        |
| ACCT-GATE-05  | Signed in: Sign out from the account menu                   | The marketing site's home page; `GET /api/v1/me` is 401; opening the app again goes to sign-in |
| ACCT-GATE-06  | Pro: open "Lock it with $", expire the session, finish it   | The finish waits in `cellwise.outbox.v1` under the account; the page stays on the exercise with the completion moment showing, under `AUTH.lapse` (`data-reason="expired"`, "Your session ended") with the email filled in; signing in there closes it, the completion moment is still there and the account has the finish at its own time |
| ACCT-GATE-07  | Hold `GET /api/v1/auth/session`, open the library            | `AUTH.gateWait` shows and no part of the shell does; releasing it shows the library      |
| ACCT-GATE-08  | Abort `GET /api/v1/auth/session`, open the library, then allow it and press Try again | `ERROR.root` says Cellwise can't be reached, with Try again; afterwards the library opens without a reload |
| ACCT-GATE-09  | Signed out: open `/dev/formats/guided` and `/u/<handle>`     | Both open without sign-in: the harness and the public profile sit outside the gate       |
| ACCT-GATE-10  | Signed out: hold `GET /api/v1/auth/session`, open the library | `AUTH.gateWait` shows, with no `SHELL.root` and no `AUTH.root`; releasing it goes to sign-in, still with no shell |
| ACCT-GATE-11  | Pro: pass step 1 of "Lock it with $", enter D3 on step 2, expire the session, focus the window, sign in on `AUTH.lapse` | Still on step 2 with `=B3*C3` in D3; signed in |
| ACCT-GATE-12  | Expire the session on badges, focus the window, press `AUTH.otherWays` | `/sign-in?return=/badges` with `AUTH.note` saying the session ended |

### AUTH-PAGES

Reference: variant A of `.scratchpad/auth/index.html` ("Split, live sheet"), on the approved site's
green band and gridlines. Each auth page is its own full-screen page, outside the app shell: on a
computer the band fills the left half as a live sheet (AUTH-BAND), with a 64px strip holding the
mark, and the hero's headline and sub-line in two merged cells centred below it; the form sits on paper on the right, pinned to the top so errors and steps only grow it
downwards. At phone width the band becomes a short header above the form.

| Id            | Steps                                                       | Expected                                                                                 |
| ------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| AUTH-PAGES-01 | Signed out: open `/sign-in`, `/sign-up` and `/forgot-password` | `AUTH.root` with `data-screen` sign-in, sign-up and forgot; titles "Sign in · Cellwise", "Create your account · Cellwise", "Reset your password · Cellwise"; one h1 each; no `SHELL.topbar`, rail, badge count or plan chip |
| AUTH-PAGES-02 | Read `AUTH.band` on a computer                              | The band fills the left half in `--primary`; a 64px strip holds the mark and "Cellwise"; below it the line "Excel practice in a real sheet, one short exercise at a time" and the site's sub-line ("N exercises from cell basics to dynamic arrays and PivotTables, all open from the start. Finish one and you keep its badge."); the form sits to its right |
| AUTH-PAGES-03 | Click `AUTH.brand`, then go back and click `AUTH.backToSite` | Both open the marketing site's home page (`VITE_CELLWISE_SITE_URL`)                      |
| AUTH-PAGES-04 | Sign in with both fields empty                              | No request is sent; `AUTH.fieldError` under email says "Enter your email address." and under password "Enter your password."; both inputs have `aria-invalid` and the message as their accessible description; focus moves to the email field |
| AUTH-PAGES-05 | Type `ada@` as the email and submit                         | "Enter an email address like name@example.com." under email; typing in the field clears it |
| AUTH-PAGES-06 | Create your account with every field empty, then a 5-character password | Messages under name, email and password; the password hint "Use at least 8 characters." turns into its error |
| AUTH-PAGES-07 | On sign-in, type an email, then Forgot your password?       | `/forgot-password` keeps the return path and the email; Back to sign in returns           |
| AUTH-PAGES-08 | Forgot password: submit an empty email; then on the reset step submit with no code and a short password | Messages under email; then under code and password                 |
| AUTH-PAGES-09 | Press Show beside the password                              | The password shows as text, the button reads Hide with `aria-pressed="true"`; pressing it again hides it |
| AUTH-PAGES-10 | Create an account and Sign in links, from a page with `?return=/badges` | Each keeps `?return=/badges`                                              |
| AUTH-PAGES-11 | (phone) Open each auth page                                 | One column: `AUTH.band` is a short header (under 80px) above the form, with the logo and Back to the site; no horizontal scroll; 16px side gutter |
| AUTH-PAGES-12 | Keyboard only on `/sign-in`: Tab from the top, fill the form, press Enter | Focus goes brand, Back to the site, Continue with Google, email, Forgot your password?, password, Show, Sign in, Create an account, always visible; Enter in the password field signs in |
| AUTH-PAGES-13 | axe on sign-in, sign-up, its code step, forgot and reset, with and without errors | No WCAG 2.2 AA violations                                            |
| AUTH-PAGES-14 | `/sign-up?return=/billing?start=trial`, then `?start=checkout&interval=monthly`, then fill the details; then `/sign-in?return=/billing?start=trial` | `AUTH.note` says the trial starts once signed in; then that checkout for Pro, billed monthly, follows, in place of the lead; the code step still says so; sign-in says the trial starts |
| AUTH-PAGES-15 | Reduced motion: open `/auth/google`                         | The progress line under "Signing you in" doesn't move                                     |
| AUTH-PAGES-16 | From the site's `/pricing`, follow a link to `/sign-in`     | `AUTH.backToSite` goes back to `/pricing`; `AUTH.brand` still goes to the site's home page |

### AUTH-BAND (desktop)

Reference: variant A of `.scratchpad/auth/index.html` ("Split, live sheet"). On a computer the band
is a live sheet like the site's hero, drawn by the same `@cellwise/grid/band` module: canvas
gridlines at 92 by 28, the cell under the pointer highlighted with its address, a drag selecting a
range with its count, and the product line and sub-line in merged cells whose outlines are ordinary
gridlines, starting on the logo's column line. `AUTH.bandSheetLabel` mirrors what the canvas shows.
At phone width the sheet is hidden and draws nothing.

| Id           | Steps                                                       | Expected                                                                                 |
| ------------ | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| AUTH-BAND-01 | Move the pointer over an empty part of the band             | `AUTH.bandSheetLabel` names the cell, such as `D4`; one column right and one row down name the next cells |
| AUTH-BAND-02 | Hover the product line, then the sub-line                   | Each reads "<cell>, merged" from any point inside it, the same cell from corner to corner; both cells start in column B, and the line's text starts where the logo does |
| AUTH-BAND-03 | Drag from one empty cell across 4 columns and 5 rows        | The tag reads like `B16:E20  Count 20`, starting at the first cell                      |
| AUTH-BAND-04 | Drag a selection into the product line                      | The selection grows to cover the whole merged cell                                      |
| AUTH-BAND-05 | Resize the window to 1200 wide                              | The merged cells line up with the text again                                            |
| AUTH-BAND-06 | Touch: press and drag across the band                       | Nothing is selected or highlighted; the label stays empty                               |
| AUTH-BAND-07 | Reduced motion: open sign-in and hover the band             | Nothing in the band animates; the hovered cell is still named                           |
| AUTH-BAND-08 | Read the band's accessibility                               | The canvas and its label are `aria-hidden` and take no focus; Tab goes brand, Back to the site, then the form |
| AUTH-BAND-09 | Narrow the window to 800 wide and move the pointer          | The sheet is hidden and draws nothing                                                   |

### AUTH-PICKER (desktop)

On the auth pages, Cmd+Shift+D (Ctrl+Shift+D on Windows) opens a list of accounts to sign in with,
read from the build's `VITE_DEMO_ACCOUNTS` (a JSON list of `{ label, email, password }`). The e2e
web server sets it to one account per project; the production build in `web-build` leaves it
unset. Choosing an account only fills the ordinary sign-in form.

| Id             | Steps                                                       | Expected                                                                               |
| -------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| AUTH-PICKER-01 | On `/sign-in`, press Cmd+Shift+D (Control on Windows and Linux) | `AUTH.accountPicker` opens as a modal with each account's label and email; focus is on the first |
| AUTH-PICKER-02 | Choose an account with the keyboard                         | The picker closes; email and password are filled in; focus is on Sign in; nothing is sent yet |
| AUTH-PICKER-03 | Press Sign in                                               | The regular sign-in runs and the library opens, signed in as that account               |
| AUTH-PICKER-04 | Open the picker, press Escape                               | It closes and the form stays empty                                                      |
| AUTH-PICKER-05 | On `/sign-up?return=/badges`, open the picker and choose    | `/sign-in?return=/badges` with the form filled in                                       |
| AUTH-PICKER-06 | (build) With `VITE_DEMO_ACCOUNTS` unset, press the shortcut on `/sign-in` | Nothing opens, and no built script carries the picker                     |

### ACCT-STAGES (stand-in)

The accounts in `scripts/demo-accounts.ts`, seeded once per run with `pnpm demo:seed` against the
e2e API and database, then signed into through the sign-in form like anyone else. Runs in `web`
only, since the seed resets the same accounts. `.docs/demo-accounts.md` describes each stage.

| Id             | Steps                                         | Expected                                                                                  |
| -------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ACCT-STAGES-01 | Sign in as New                                | Free; Continue suggests a first exercise; badges 0 of every kind; no handle on the profile |
| ACCT-STAGES-02 | Sign in as Getting started                    | Free; Continue lists 2; 13 exercise badges and no unit badge; a Pro exercise in Formulas shows `BILLING.lock` |
| ACCT-STAGES-03 | Sign in as On a trial                         | Trial with `SHELL.trialBanner` saying 9 days left; Continue lists 3; 25 exercise badges    |
| ACCT-STAGES-04 | Sign in as Trial ended                        | Free; 34 exercise badges and 2 unit badges kept; Continue lists only the free exercise left open; a Pro exercise finished in the trial opens read-only with `PLAYER.upgrade` |
| ACCT-STAGES-05 | Sign in as Pro, midway                        | Pro; 90 exercise, 6 unit and 1 course badges; the profile's public link `/u/amara-osei` shows the name to a signed-out visitor |
| ACCT-STAGES-06 | Sign in as Pro, nearly everything             | Pro; 170 exercise, 13 unit and 4 course badges; the Windows keyboard selected; profile `/u/kenji-watanabe` |
| ACCT-STAGES-07 | Sign in as Lapsed                             | Free; 40 exercise badges and the Excel starter course badge kept; Continue suggests a free exercise, since both left open are Pro; one of those opens read-only |

### ACCT-SIGNIN

| Id             | Steps                                          | Expected                                                                                 |
| -------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ACCT-SIGNIN-01 | Sign in on `/sign-in` with an email and password | The library opens, signed in; the account button shows the name's initials             |
| ACCT-SIGNIN-02 | Open `/sign-in`                                | Continue with Google, the email and password fields and a link to create an account; nothing about progress kept in this browser |
| ACCT-SIGNIN-03 | Signed in: open `/sign-in`                     | Redirects to the library                                                                |
| ACCT-SIGNIN-04 | Signed out: open an exercise, sign in          | Returns to that exercise afterwards                                                      |
| ACCT-SIGNIN-05 | Signed in: open the account menu               | The menu starts with a header showing the name and email, and the avatar shows the name's initials |

### ACCT-EMAIL (stand-in)

| Id            | Steps                                                     | Expected                                                                             |
| ------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| ACCT-EMAIL-01 | Create an account on `/sign-up` with a new email and a password | The verify step asks for the code; `000000` signs in and opens the library; the account menu shows initials |
| ACCT-EMAIL-02 | Wrong code                                                | `AUTH.fieldError` under the code says it didn't match; Send a new code is offered     |
| ACCT-EMAIL-03 | Sign in with the right password                           | Signed in                                                                            |
| ACCT-EMAIL-04 | Wrong password                                            | `AUTH.error` says the email or password didn't match; no account enumeration         |
| ACCT-EMAIL-05 | Password too short                                        | Inline message with the minimum length                                               |
| ACCT-EMAIL-06 | Forgot password: request, enter code, set a new one       | Signs in with the new password                                                       |
| ACCT-EMAIL-07 | Sign up with an email that already has an account         | The sign-in page with that email filled in and a note to sign in with the password, without saying whether it exists |

### ACCT-GOOGLE (stand-in)

| Id             | Steps                                         | Expected                                                     |
| -------------- | --------------------------------------------- | ------------------------------------------------------------ |
| ACCT-GOOGLE-01 | Continue with Google, approve                 | Through `/auth/google` to the library, signed in, with the name from the Google profile |
| ACCT-GOOGLE-02 | Cancel at Google                              | Back on sign-in with "Google sign-in was cancelled."         |
| ACCT-GOOGLE-03 | Google email matching an email account        | Signs into the same account                                  |
| ACCT-GOOGLE-04 | Open the Google callback with a sign-in this browser didn't start | Back on sign-in with "Google sign-in didn't finish. Try again."; not signed in |

### ACCT-SIGNOUT

| Id              | Steps                                    | Expected                                                                               |
| --------------- | ---------------------------------------- | -------------------------------------------------------------------------------------- |
| ACCT-SIGNOUT-01 | Signed in: Sign out from settings        | The marketing site's home page; opening the app again goes to sign-in                  |
| ACCT-SIGNOUT-02 | After sign-out, call `GET /api/v1/me`    | 401                                                                                    |
| ACCT-SIGNOUT-03 | Sign out in one tab                      | The other tab notices on its next move and shows `AUTH.lapse` over the page, saying the session ended; `AUTH.otherWays` goes to sign-in with the page as the return path |
| ACCT-SIGNOUT-04 | With an outbox, a run best and drill history stored, sign out | `cellwise.outbox.v1` belongs to nobody; `cellwise.runs.v1` and `cellwise.drill.v1` are gone |

### ACCT-SYNC

| Id           | Steps                                                            | Expected                                                                      |
| ------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| ACCT-SYNC-01 | Two browser contexts, same account; finish an exercise in one    | The other shows the badge after a reload or on focus                          |
| ACCT-SYNC-02 | Start an exercise in one                                         | It shows in Continue in the other                                             |
| ACCT-SYNC-03 | Finish the same exercise in both, the second an hour later on the server clock | One badge, dated the first finish                               |
| ACCT-SYNC-04 | Change keyboard or name in one                                   | The other picks it up on reload                                               |
| ACCT-SYNC-05 | `SHELL.syncStatus`                                               | Shows saving, then saved; on failure says progress is saved here and will sync |

### ACCT-SESSION

| Id              | Steps                                                       | Expected                                                                       |
| --------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ACCT-SESSION-01 | Account A finishes an exercise offline, its session ends, then account B signs in on the same browser | B's account gets none of A's finish and the browser drops it; A's own return after an expiry is ACCT-GATE-06 |
| ACCT-SESSION-02 | Go offline (`context.setOffline`), finish an exercise       | Badge shows at once; syncs when back online                                    |
| ACCT-SESSION-03 | API down while signed in, moving between screens            | Badge count, Continue and the plan chip stay as the last answers left them; sync status says it'll retry |
| ACCT-SESSION-04 | The account has a badge; a finish waits in its outbox; completions answer 500; sign in | The library shows both badges (count 2) and sync status says it'll retry; the account still has only its own badge and the finish keeps waiting |

### ACCT-PUBLIC

| Id             | Steps                                              | Expected                                                              |
| -------------- | -------------------------------------------------- | --------------------------------------------------------------------- |
| ACCT-PUBLIC-01 | Public profile on: copy the link from the profile  | `/u/<handle>` shows name and badges to a signed-out visitor           |
| ACCT-PUBLIC-02 | Public profile off (no handle)                     | `/u/<handle>` shows the not-found screen                              |
| ACCT-PUBLIC-03 | Public page content                                | No email, no answers, no settings                                     |
| ACCT-PUBLIC-04 | Unknown handle                                     | Not-found screen                                                      |

### ACCT-DELETE

| Id             | Steps                                                  | Expected                                                                     |
| -------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| ACCT-DELETE-01 | Delete account, cancel the confirm                     | Nothing changes                                                              |
| ACCT-DELETE-02 | Delete account, type the confirm phrase | The marketing site's home page; `GET /api/v1/me` 401; signing up with the same email creates a new, empty account |
| ACCT-DELETE-03 | (after BILL-WEBHOOK) Pro subscriber deletes            | The customer's Stripe subscriptions are cancelled first (stand-in records it) |
| ACCT-DELETE-04 | Finish an exercise signed in, delete the account, sign up again with the same email in the same browser | Badge count 0; `GET /api/v1/progress` is `[]` |

### ACCT-WEEKLY (Later)

| Id             | Steps                                     | Expected                                                    |
| -------------- | ----------------------------------------- | ----------------------------------------------------------- |
| ACCT-WEEKLY-01 | Weekly email on, earn badges, run the job | One email on Sunday listing that week's badges              |
| ACCT-WEEKLY-02 | Weekly email off                          | No email                                                    |
| ACCT-WEEKLY-03 | Unsubscribe link                          | Turns the setting off without signing in                    |

## Journeys: billing

All run with the Stripe stand-in. Plans as approved: Free, Pro ($9 a month billed yearly, $12
monthly), Teams later. The free tier is the Excel starter course plus the first exercise of every
unit.

### BILL-CHECKOUT (stand-in)

| Id               | Steps                                                    | Expected                                                                          |
| ---------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------- |
| BILL-CHECKOUT-01 | Signed in, Free: Upgrade, choose yearly, continue        | Redirect to Checkout with the yearly price and the `cellwise_` metadata           |
| BILL-CHECKOUT-02 | Complete Checkout                                        | Back on `/billing` with `BILLING.success`; after the webhook, plan chip shows Pro and Pro exercises open |
| BILL-CHECKOUT-03 | Cancel Checkout                                          | Back on `/billing` with `BILLING.cancelled`; still Free                           |
| BILL-CHECKOUT-04 | Signed out: open `/billing?start=checkout&interval=yearly` | Sign-in first, with that page as the return path; after signing in, Checkout opens with the yearly price |
| BILL-CHECKOUT-05 | Already Pro: open the upgrade dialog                     | Says you're on Pro and offers Manage billing instead                               |
| BILL-CHECKOUT-06 | Return to the app before the webhook arrives             | `/billing` shows that payment is confirming and updates when the plan changes     |

### BILL-PORTAL (stand-in)

| Id             | Steps                                          | Expected                                                     |
| -------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| BILL-PORTAL-01 | Pro: Manage billing                            | Redirect to the portal for this customer; return lands on `/billing` |
| BILL-PORTAL-02 | Free with no customer: Manage billing          | Not shown                                                    |
| BILL-PORTAL-03 | Cancel in the portal (webhook)                 | Plan shows Pro until the period end date                     |

### BILL-WEBHOOK

| Id              | Steps                                                         | Expected                                                    |
| --------------- | ------------------------------------------------------------- | ----------------------------------------------------------- |
| BILL-WEBHOOK-01 | Post `checkout.session.completed` signed                      | 200; user's plan is Pro                                     |
| BILL-WEBHOOK-02 | Post with a bad signature                                     | 400; nothing changes                                        |
| BILL-WEBHOOK-03 | Post the same event twice                                     | Second is a no-op: the plan follows the subscription's current state in Stripe |
| BILL-WEBHOOK-04 | `customer.subscription.updated` to `past_due`, then to `active` with `cancel_at_period_end`, then `customer.subscription.deleted` at the period end | Plan stays Pro while past due and until the period end, then Free once the subscription is deleted |
| BILL-WEBHOOK-05 | Event for another product (no `cellwise_` metadata)           | 200 and ignored, since the Stripe account is shared         |
| BILL-WEBHOOK-06 | Events arriving out of order                                  | The latest subscription state wins, because the webhook reads the subscription from Stripe rather than trusting the event order |

### BILL-TRIAL (stand-in)

| Id            | Steps                                                  | Expected                                                                          |
| ------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| BILL-TRIAL-01 | Signed in, never trialled: Try Pro free for 14 days    | Trial starts; `SHELL.trialBanner` and settings show 14 days left; Pro exercises open |
| BILL-TRIAL-02 | Advance the clock 13 days                              | "1 day left"                                                                      |
| BILL-TRIAL-03 | Trial ends without paying                              | Back to Free; badges kept; BILL-LAPSE applies                                     |
| BILL-TRIAL-04 | Second trial on the same account                       | Not offered                                                                       |
| BILL-TRIAL-05 | Upgrade during the trial                               | Pro starts; the banner goes                                                       |
| BILL-TRIAL-06 | Signed out: open `/billing?start=trial`, then create an account | Sign-up first, then the trial starts: `SHELL.trialBanner` shows 14 days left |
| BILL-TRIAL-07 | Signed out: open `/billing?start=trial`, then Continue with Google | Back on the billing page with the trial started |
| BILL-TRIAL-08 | Signed out: open `/billing?start=trial`, leave sign-in, then sign in later from `/sign-in` | No trial starts on its own |

### BILL-GATE

| Id           | Steps                                                       | Expected                                                                              |
| ------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| BILL-GATE-01 | (after CONTENT-CATALOG) Free: Excel starter units           | At least one exercise in each, and every exercise open                                |
| BILL-GATE-02 | Free: any other unit                                        | Exercise 1 open; the rest show `BILLING.lock` with a Pro label, not hidden           |
| BILL-GATE-03 | Free: click a locked exercise                               | `BILLING.upgradeDialog`: what Pro includes, Try Pro free for 14 days, Upgrade        |
| BILL-GATE-04 | Free: open a locked exercise URL directly                   | The exercise page shows the task and sheet read-only from the API's preview (API-CONTENT-08) with `PLAYER.upgrade`; no checks run |
| BILL-GATE-05 | Free: request the locked exercise from the API              | 403 with `{ error: "plan_required" }` (API-CONTENT-04)                                |
| BILL-GATE-06 | Pro: everything                                             | No locks anywhere                                                                     |
| BILL-GATE-07 | A new account, before any plan | Treated as Free |
| BILL-GATE-08 | Free: Library and unit cards                                | Counts still show every exercise; locks don't hide content from the catalogue        |
| BILL-GATE-09 | Free: course badge for a course with Pro exercises          | Shown as reachable with Pro, never as earned                                          |
| BILL-GATE-10 | Free: function reference                                    | Fully open                                                                            |
| BILL-GATE-11 | (build) Search the built app's JS for a Pro exercise's step titles and solutions | None appear: Pro bodies only come from the API                     |
| BILL-GATE-12 | Open a Pro exercise as Pro, then as Free, watching the network | As Pro the body arrives from `GET /api/v1/exercises/<id>`; as Free that request isn't made, the preview is, and no step past the preview's is shown |

### BILL-LAPSE

| Id            | Steps                                                 | Expected                                                                      |
| ------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| BILL-LAPSE-01 | Pro with Pro badges, plan ends                        | Every badge kept on badges, profile and public profile                        |
| BILL-LAPSE-02 | Open a finished Pro exercise                          | Read-only with `PLAYER.readOnly` and the upgrade link; the badge shows as earned |
| BILL-LAPSE-03 | Open an unfinished Pro exercise                       | Also read-only with `PLAYER.readOnly` and the upgrade link: the preview's task and sheet show but nothing can be checked. This matches the pricing FAQ (SITE-PRICINGPAGE-03) |
| BILL-LAPSE-04 | Started Pro exercise                                  | Leaves Continue                                                               |

### BILL-TEAMS (Later)

| Id            | Steps                                          | Expected                                                     |
| ------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| BILL-TEAMS-01 | Buy Teams for 10 seats                         | Teacher account with 10 seats; members get Pro               |
| BILL-TEAMS-02 | Verified school                                | Free Teams                                                   |
| BILL-TEAMS-03 | Remove a member                                | Their access returns to their own plan; badges kept          |

## Journeys: marketing site

Reference: `.scratchpad/site/index.html` with the Green background. The background switcher
(`.bgsw`), the other backgrounds and the live reference boxes don't ship.

Sections fade in with the `.in` entrance animation (with `d2` and `d3` delays), so a section is
at opacity 0 until it scrolls into view. Site journeys run with reduced motion, which shows every
section at once, or wait for the animation to finish before checking visibility.

### SITE-SKELETON

| Id               | Steps       | Expected                                                    |
| ---------------- | ----------- | ----------------------------------------------------------- |
| SITE-SKELETON-01 | Open `/`    | Title contains "Cellwise"; the nav brand (`SITE.brand`) holds the mark and "Cellwise"; the page has exactly one h1 (the headline, SITE-HERO-01) |
| SITE-SKELETON-02 | Open `/`, wait for fonts | Fonts are self-hosted: no request to Google Fonts; Manrope and Roboto Mono load, and every font file answers 200 from the site's own origin |
| SITE-SKELETON-03 | Read the tokens          | `--primary` is `#1f4d3a` and the page background is the paper token `#f5f7f1` |

### SITE-NAV

| Id          | Steps                                          | Expected                                                                       |
| ----------- | ---------------------------------------------- | ------------------------------------------------------------------------------ |
| SITE-NAV-01 | Open `/`                                       | Brand, links How it works, Exercises, Pricing; Log in; Start for free          |
| SITE-NAV-02 | Click each link                                | Scrolls to `#features`, `#units`, `#pricing`, clear of the sticky nav          |
| SITE-NAV-03 | Scroll down 10px                               | Nav gains its scrolled border                                                  |
| SITE-NAV-04 | Log in, Start for free | App sign-in, app sign-up (X-SITE-TO-APP) |
| SITE-NAV-05 | (phone) Open `/`                               | Links fold into `SITE.menuToggle`; the menu opens, traps nothing, closes on Escape and on a link |
| SITE-NAV-06 | Open `/` at the top, over the green band       | The nav is inverted, white on green; after scrolling past the band it turns dark on paper |

### SITE-HERO

| Id           | Steps                     | Expected                                                                                    |
| ------------ | ------------------------- | ------------------------------------------------------------------------------------------- |
| SITE-HERO-01 | Open `/`                  | Green band with faint gridlines; h1 "Excel practice in a real sheet, one short exercise at a time" with "real sheet" highlighted |
| SITE-HERO-02 | Read `SITE.sub`           | "N exercises from cell basics to ..., all open from the start. Finish one and you keep its badge.", N from content |
| SITE-HERO-03 | Read the h1 position      | The headline and line snap to a column line and sit in merged cells: no gridlines inside them |
| SITE-HERO-04 | Background switcher       | Not present: no `.bgsw`, no `?bg=` handling                                                  |

### SITE-HEROSHEET (desktop)

| Id                | Steps                                                  | Expected                                                                            |
| ----------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| SITE-HEROSHEET-01 | Move the pointer over the band                         | The cell under it is highlighted with a cursor box; `SITE.heroSheetLabel` reads its name, such as `D4` |
| SITE-HEROSHEET-02 | Hover the headline                                     | The whole merged cell highlights; label reads "<cell>, merged"                      |
| SITE-HEROSHEET-03 | Drag from one cell to another                          | A selection with a tag "C3:F6  Count 16"                                             |
| SITE-HEROSHEET-04 | Drag a selection across the headline                   | The selection grows to cover the whole merged cell                                  |
| SITE-HEROSHEET-05 | Click on a link or the preview                         | No selection starts                                                                 |
| SITE-HEROSHEET-06 | Click an empty spot outside the canvas                 | Selection clears                                                                    |
| SITE-HEROSHEET-07 | Resize the window                                      | The canvas redraws; merged cells line up with the text again                        |
| SITE-HEROSHEET-08 | Scroll the hero out of view                            | Drawing pauses (IntersectionObserver); no work while hidden                         |

### SITE-PREVIEW

| Id              | Steps                                         | Expected                                                                                 |
| --------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| SITE-PREVIEW-01 | Open `/`                                      | A flat window with the bar and "cellwise", and the app preview drawn in the page (no iframe), `inert` and `aria-hidden` |
| SITE-PREVIEW-02 | Wait                                          | The tour runs library, a unit, an exercise solved with `=SUMIF(A2:A8,"North",C2:C8)`, then badges, and loops |
| SITE-PREVIEW-03 | Tab through the page                          | Nothing inside the preview takes focus                                                   |
| SITE-PREVIEW-04 | Resize                                        | The preview scales to the frame width                                                    |
| SITE-PREVIEW-05 | Look beside the preview                       | No badges float at its edges: the Green reference hides them                             |
| SITE-PREVIEW-06 | Reduced motion                                | The tour shows a still library screen                                                    |
| SITE-PREVIEW-07 | The tour's progress                           | It never writes to the visitor's app progress (it stores nothing)                         |

### SITE-BENTO

| Id            | Steps                                         | Expected                                                                                  |
| ------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| SITE-BENTO-01 | Read `#features`                              | "How it works", "Built like the tool you're learning", seven cards: Checked on the result, Every unit is open, The same keys as Excel, A badge for each exercise, Mac or Windows, Hints in three steps, Cases at the end of a unit |
| SITE-BENTO-02 | (seed) Scroll to "Checked on the result" and move the clock on | Inputs change every few seconds while the card is on screen; the formula row passes with a check and the typed 54 fails with an x |
| SITE-BENTO-03 | "Every unit is open"                          | A chip per unit in its colour and icon, then "Start anywhere"                             |
| SITE-BENTO-04 | Click Mac, then Windows in "Mac or Windows"   | Combos switch between Cmd and Ctrl                                                        |
| SITE-BENTO-05 | "Hints in three steps"                        | Nudge, More specific, The answer, with the visitor's platform keys                        |
| SITE-BENTO-06 | "Cases at the end of a unit"                  | A small messy sheet with seven cells marked bad                                           |
| SITE-BENTO-07 | Reduced motion                                | Cycling cards stop on their final state                                                   |
| SITE-BENTO-08 | Scroll to "The same keys as Excel" and move the clock on 1.4 s at a time (`page.clock.runFor`) | `#keyseq` steps through its key sequence one key per tick and loops; off screen it holds still |
| SITE-BENTO-09 | "A badge for each exercise"                   | `#bstack` shows a stack of earned postmarks with their names; decorative art is `aria-hidden` |

### SITE-TRY

| Id          | Steps                                                       | Expected                                                                                 |
| ----------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| SITE-TRY-01 | Read `#try`                                                 | "Try one", "This is a real exercise", the side panel "Formulas, exercise 1", "Subtotal for one row" and the task; D2 outlined as the goal |
| SITE-TRY-02 | Initial status                                              | "D2 is empty. Select it and type = to start a formula."                                  |
| SITE-TRY-03 | Type 54 in D2                                               | "That's a typed number. If the price changes it won't follow..."                         |
| SITE-TRY-04 | Type `=B2+C2`                                               | "D2 shows $16.50. Multiply the price in B2 by the quantity in C2."                       |
| SITE-TRY-05 | Type `=`, click B2, type `*`, click C2, Enter               | "Right: $54.00." with the earned badge, a burst and "Keep going"; D2 marked ok           |
| SITE-TRY-06 | After passing, edit D2 again                                | Status stays passed                                                                       |
| SITE-TRY-07 | (phone) Tap D2 and type the formula                         | Works with the on-screen keyboard                                                        |
| SITE-TRY-08 | Keyboard only: Tab into the grid, arrow to D2, type         | Works without a mouse                                                                    |
| SITE-TRY-09 | Type `=B2*` in D2 and press Enter                           | The cell shows the formula error and the status says the formula isn't finished; nothing passes |
| SITE-TRY-10 | Type `=B2*Price` or plain text such as `total`              | `#NAME?` or the text shows; the status explains what D2 holds and how to fix it          |
| SITE-TRY-11 | Pass, then reload                                           | The try-it starts fresh: it doesn't save, and the app's progress is untouched            |

### SITE-UNITS

| Id            | Steps                       | Expected                                                                              |
| ------------- | --------------------------- | ------------------------------------------------------------------------------------- |
| SITE-UNITS-01 | Read `#units`               | Heading "15 units, N exercises"; one row per unit with unit badge, name, blurb, exercise count and minutes |
| SITE-UNITS-02 | Click a unit row            | The unit's site page (`/units/<slug>`), which links into the app                      |

### SITE-PRICING

| Id              | Steps                         | Expected                                                                                   |
| --------------- | ----------------------------- | ------------------------------------------------------------------------------------------ |
| SITE-PRICING-01 | Read `#pricing`               | "Start free, upgrade when you want more"; three plans Free $0, Pro $9 "a month, billed yearly" highlighted, Teams $12 "a person a month, billed yearly" |
| SITE-PRICING-02 | Read plan features            | Counts come from content (15 units, launch course count), not hard-coded                   |
| SITE-PRICING-03 | Click each plan's button | Free: app sign-up. Pro: sign-up, then the trial (X-PRICING-TO-CHECKOUT). Teams: a contact or waitlist page until the teacher side exists |

### SITE-FAQ

| Id          | Steps                  | Expected                                                              |
| ----------- | ---------------------- | --------------------------------------------------------------------- |
| SITE-FAQ-01 | Read `#faq`            | Four questions as `details`, closed                                   |
| SITE-FAQ-02 | Click a question       | It opens; the plus icon turns; keyboard Enter does the same           |
| SITE-FAQ-03 | Footer "Questions"     | Scrolls to `#faq` clear of the nav                                    |

### SITE-CLOSE

| Id            | Steps                      | Expected                                                                                |
| ------------- | -------------------------- | --------------------------------------------------------------------------------------- |
| SITE-CLOSE-01 | Read the closing band      | Full width; "Open any exercise and start"; "The Excel starter course is free, and so is the first exercise of every unit."; Start for free and See pricing |
| SITE-CLOSE-02 | Click both buttons | App sign-up; `#pricing` |

### SITE-FOOTER

| Id             | Steps                     | Expected                                                                                   |
| -------------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| SITE-FOOTER-01 | Read the footer           | Brand and line; columns Product, Courses, Learn, Teams, Company; "© 2026 GalleoApp, Inc."; "Cellwise is practice for Microsoft Excel. It isn't made by or affiliated with Microsoft." |
| SITE-FOOTER-02 | Courses column            | One link per launch course into the app course page                                       |
| SITE-FOOTER-03 | Every footer link         | Resolves (no `#` placeholders): Privacy, Terms and Cookies go to the legal pages; About and Contact go to real pages or are left out |
| SITE-FOOTER-04 | Learn links               | Function reference and Keyboard shortcuts open the app reference; Badges opens app badges |

### SITE-PRICINGPAGE

| Id                  | Steps                              | Expected                                                                                 |
| ------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| SITE-PRICINGPAGE-01 | Open `/pricing`                    | Heading "Pricing", the line about plans, Monthly and Yearly with Yearly on, three plans  |
| SITE-PRICINGPAGE-02 | Switch to Monthly                  | Pro $12 "per month", Teams $15; switch back restores $9 and $12                          |
| SITE-PRICINGPAGE-03 | Questions                          | "What happens to my badges if I stop paying?" says badges are kept and Pro exercises go read-only |
| SITE-PRICINGPAGE-04 | Pro button with Monthly selected   | Checkout opens on the monthly price                                                      |

### SITE-UNITPAGE

| Id               | Steps                            | Expected                                                                               |
| ---------------- | -------------------------------- | -------------------------------------------------------------------------------------- |
| SITE-UNITPAGE-01 | Open `/units/formulas`           | Unit badge, name, blurb, total minutes, the exercise list with format and minutes, and the courses it's in |
| SITE-UNITPAGE-02 | Free markers                     | The exercises free users can do are labelled                                           |
| SITE-UNITPAGE-03 | Click an exercise or the CTA     | The app's exercise or unit                                                             |
| SITE-UNITPAGE-04 | Page source                      | Server-rendered HTML with title "<Unit> exercises · Cellwise", description, canonical and JSON-LD for a course |
| SITE-UNITPAGE-05 | Open `/units/not-a-unit`         | Site 404                                                                               |
| SITE-UNITPAGE-06 | Every launch unit                | Has a page; the build fails if one is missing                                          |

### SITE-LEGAL

| Id            | Steps                                  | Expected                                                                 |
| ------------- | -------------------------------------- | ------------------------------------------------------------------------ |
| SITE-LEGAL-01 | Open `/privacy`, `/terms`, `/cookies`  | Each renders with heading, last-updated date and the company name        |
| SITE-LEGAL-02 | Privacy page                           | Names the processors in use (auth, payments, error tracking, analytics) and explains deletion |
| SITE-LEGAL-03 | Cookie notice                          | Shown only if analytics sets non-essential cookies; choosing No stops them |

### SITE-SEO

| Id          | Steps                                    | Expected                                                                       |
| ----------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| SITE-SEO-01 | Every site page                          | Unique title and description, canonical link, `lang="en"`                      |
| SITE-SEO-02 | (build) `/sitemap-index.xml`             | Lists home, pricing, every unit page and the legal pages on the `SITE_URL` origin; no app routes |
| SITE-SEO-03 | `/robots.txt`                            | Allows the site, points to the sitemap; staging disallows everything           |
| SITE-SEO-04 | (after APP-LIBRARY) App pages            | `noindex` on the app's signed-in screens and harness routes                    |

### SITE-OG

| Id         | Steps                                        | Expected                                                             |
| ---------- | -------------------------------------------- | -------------------------------------------------------------------- |
| SITE-OG-01 | Home and pricing                             | `og:image` and `twitter:card` point to a 1200x630 PNG                |
| SITE-OG-02 | Unit page                                    | Its own image with the unit's postmark stamp and name                |
| SITE-OG-03 | Fetch each image                             | 200, `image/png`, under 300 KB                                       |

### SITE-404

| Id          | Steps                  | Expected                                                                  |
| ----------- | ---------------------- | ------------------------------------------------------------------------- |
| SITE-404-01 | (build) Open `/nothing-here` | Status 404; noindex and no canonical link; the site nav and footer; a line and links home and to the app |

### SITE-PHONE

| Id            | Steps                         | Expected                                                                       |
| ------------- | ----------------------------- | ------------------------------------------------------------------------------ |
| SITE-PHONE-01 | (phone) Every section         | No horizontal scroll; 16px gutters; bento stacks to one column; plans stack   |
| SITE-PHONE-02 | (phone) Hero                  | Headline wraps inside its merged cells; no hover highlight (no pointer)       |
| SITE-PHONE-03 | (phone) Preview               | Scales down legibly or is replaced by a still image                           |

## Journeys: API

Run in the `api` project against the API, with the stand-ins and a test database.

### API-HEALTH

| Id            | Steps              | Expected                                           |
| ------------- | ------------------ | -------------------------------------------------- |
| API-HEALTH-01 | `GET /health`      | 200 `{ ok: true, db }`, with `db` "up" or "skipped" |
| API-HEALTH-02 | (after API-DB) Database down | 503 `{ ok: false, db: "down" }` so Render restarts or alerts |

### API-DB

| Id        | Steps                                                       | Expected                                                     |
| --------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| API-DB-01 | Start the API against the test database from `DATABASE_URL` | It connects, every migration is applied with the hash of its file as it is now, and `/health` reads the database |

### API-CONTENT

| Id             | Steps                                                | Expected                                                                       |
| -------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| API-CONTENT-01 | `GET /api/v1/catalog`                                | 200; courses, units and exercise outlines (id, title, format, level, minutes, free flag); no solutions or checks; cacheable with an ETag |
| API-CONTENT-02 | Same request with `If-None-Match`                    | 304                                                                            |
| API-CONTENT-03 | `GET /api/v1/exercises/<free id>` signed out         | 200 with the full exercise                                                     |
| API-CONTENT-04 | (after BILL-GATE) `GET /api/v1/exercises/<pro id>` as Free | 403 `{ error: "plan_required" }`                                        |
| API-CONTENT-05 | (after BILL-TRIAL) Same as Pro or trial              | 200                                                                            |
| API-CONTENT-06 | Unknown id                                           | 404 `{ error: "not_found" }`                                                  |
| API-CONTENT-07 | Response carries the content version                 | The exercise body's version matches the catalogue's version                    |
| API-CONTENT-08 | `GET /api/v1/exercises/<pro id>/preview` signed out  | 200 with every step's title and one step's task and starting sheet; no checks, hints, solutions or answers |

### API-ME

| Id        | Steps                                     | Expected                                                                 |
| --------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| API-ME-01 | `GET /api/v1/me` signed out               | 401                                                                      |
| API-ME-02 | Signed in                                 | 200 with id, email, name, handle, keyboard, plan, trialEndsAt, proUntil, createdAt |
| API-ME-03 | `PATCH` name, keyboard, handle            | 200 with the new values; invalid keyboard 400                            |
| API-ME-04 | `PATCH` handle to a taken one             | 409                                                                      |
| API-ME-05 | `DELETE /api/v1/me`                       | 204; data removed; session ended                                         |

### API-PROGRESS

| Id              | Steps                                                       | Expected                                                                  |
| --------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| API-PROGRESS-01 | `POST /api/v1/progress/starts` with `{ exerciseId }`        | 201; listed in `GET /api/v1/progress` with openedAt and no finishedAt     |
| API-PROGRESS-02 | `POST /api/v1/progress/completions` with `{ exerciseId }`   | 201; the row has finishedAt; badge in API-BADGES                          |
| API-PROGRESS-03 | Second completion for the same exercise                     | 201; still one row; finishedAt and the badge date stay the first          |
| API-PROGRESS-04 | Completion for an unknown id                                | 400                                                                       |
| API-PROGRESS-05 | (after BILL-GATE) Completion for a Pro exercise as Free     | 403                                                                       |
| API-PROGRESS-06 | A start or completion with `at`, as the account's outbox sends one that waited | 201; the row keeps that time; one ahead of the server's clock is stored as now, one more than 30 days back as 30 days back |
| API-PROGRESS-07 | Body larger than the limit                                  | 413                                                                       |
| API-PROGRESS-08 | `POST /api/v1/progress/merge`                               | 404: browser progress is never merged, since the app needs an account     |

### API-BADGES

| Id            | Steps                                             | Expected                                                                       |
| ------------- | ------------------------------------------------- | ------------------------------------------------------------------------------ |
| API-BADGES-01 | `GET /api/v1/badges` after some completions       | Exercise badges with dates; unit badges where every exercise is done; course badges where every unit is |
| API-BADGES-02 | Content adds an exercise to a completed unit      | The unit badge stays earned (badges don't expire) and the new exercise shows as not yet |
| API-BADGES-03 | Retired exercise                                  | Its badge is returned, marked retired                                          |
| API-BADGES-04 | `GET /api/v1/profiles/<handle>` public on and off | 200 with name and badges, or 404                                               |

### API-BILLING

| Id             | Steps                                              | Expected                                                                 |
| -------------- | -------------------------------------------------- | ------------------------------------------------------------------------ |
| API-BILLING-01 | `POST /api/v1/billing/checkout` `{ interval }`     | 200 with a Checkout URL; signed out 401                                  |
| API-BILLING-02 | `POST /api/v1/billing/portal`                      | 200 with a portal URL; no customer 409                                   |
| API-BILLING-03 | `POST /api/v1/billing/webhook`                     | As in BILL-WEBHOOK; no session or CSRF needed, signature required        |
| API-BILLING-04 | Trial start                                        | Once per account; second request 409                                     |

### API-RATELIMIT

| Id               | Steps                                              | Expected                                                         |
| ---------------- | -------------------------------------------------- | ---------------------------------------------------------------- |
| API-RATELIMIT-01 | Burst of sign-in attempts from one IP              | 429 after the limit, with `Retry-After`                          |
| API-RATELIMIT-02 | Burst of completions from one account              | 429 after the limit                                              |
| API-RATELIMIT-03 | Health and catalogue                               | Not limited at normal rates                                      |
| API-RATELIMIT-04 | Webhook                                            | Never limited                                                    |

### API-RECHECK

| Id             | Steps                                                         | Expected                                                         |
| -------------- | ------------------------------------------------------------- | ---------------------------------------------------------------- |
| API-RECHECK-01 | Re-check off (default): completion without a final sheet      | 201                                                              |
| API-RECHECK-02 | Re-check on: completion with a sheet that passes              | 201                                                              |
| API-RECHECK-03 | Re-check on: completion with a sheet that fails the checks    | 422 `{ error: "check_failed" }`; no badge                        |
| API-RECHECK-04 | Re-check on: completion without a sheet                       | 400                                                              |

### API-ERRORS

| Id            | Steps                              | Expected                                                                        |
| ------------- | ---------------------------------- | ------------------------------------------------------------------------------- |
| API-ERRORS-01 | Invalid body on any POST           | 400 `{ error: "invalid", issues: [...] }` from the zod schema                    |
| API-ERRORS-02 | Unknown path                       | 404 JSON `{ error: "not_found" }`                                               |
| API-ERRORS-03 | Unhandled error                    | 500 `{ error: "server" }` with no stack; reported to Sentry (OBS-API)           |
| API-ERRORS-04 | Every response                     | Validates against its `@cellwise/contract` schema (the suite imports the zod schemas) |

### API-SECURITY

| Id              | Steps                                              | Expected                                                              |
| --------------- | -------------------------------------------------- | --------------------------------------------------------------------- |
| API-SECURITY-01 | Request from the app origin                        | CORS allows it with credentials                                       |
| API-SECURITY-02 | Request from another origin                        | No CORS headers; state-changing request rejected by the origin check  |
| API-SECURITY-03 | Session cookie                                     | `HttpOnly`, `Secure` outside local, `SameSite=Lax`                    |
| API-SECURITY-04 | Security headers                                   | `X-Content-Type-Options`, `Referrer-Policy`, no `X-Powered-By`        |

## Journeys: content

### CONTENT-CATALOG

| Id                 | Steps                                  | Expected                                                                                   |
| ------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------ |
| CONTENT-CATALOG-01 | Read the catalogue                     | 15 units in this order: Grid basics, Formatting, Conditional formatting, Tables, Formulas, Everyday functions, Text, Dates and times, Lookups, Data tools, Dynamic arrays, PivotTables, Charts, Workbook setup and printing, Keyboard |
| CONTENT-CATALOG-02 | Exercise counts                        | 183 in total, per unit as in `catalog-review.md` section 5                                |
| CONTENT-CATALOG-03 | Launch courses                         | Excel starter (free), Excel foundations, Excel Associate exam practice, Keyboard only, and Data analysis (Tables, Dynamic arrays, PivotTables, Charts, Conditional formatting) |
| CONTENT-CATALOG-04 | Every unit's last exercise             | A case, where the review lists one                                                        |
| CONTENT-CATALOG-05 | Every exercise                         | Unique stable id, title, format with an icon, level, minutes, unit colour and icon        |

### CONTENT-FORMULAS

M3 writes the Formulas unit in full as the model unit, so it's played through as soon as the
formats exist, through the format harness, and through the exercise page once M4 is live.

| Id                  | Steps                                                       | Expected                                                     |
| ------------------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| CONTENT-FORMULAS-01 | Each Formulas exercise in the harness: apply its reference solution step by step | Every step passes                     |
| CONTENT-FORMULAS-02 | Same, typing the expected values instead of formulas        | Steps that check formulas don't pass                         |
| CONTENT-FORMULAS-03 | (after APP-EXERCISE) Each Formulas exercise through the exercise page | The completion moment appears and the badge is stored |

### CONTENT-PLAYTHROUGH

| Id                     | Steps                                                       | Expected                                                                  |
| ---------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| CONTENT-PLAYTHROUGH-01 | For each exercise: open it, apply its reference solution step by step through the UI | Every step passes and the completion moment appears |
| CONTENT-PLAYTHROUGH-02 | For each exercise: type the expected values instead of formulas where the step checks formulas | The step doesn't pass                      |
| CONTENT-PLAYTHROUGH-03 | For each step with hints                                    | Every hint level shows                                                    |
| CONTENT-PLAYTHROUGH-04 | (mac) and (win) for exercises that mention keys             | Copy shows the right labels                                               |
| CONTENT-PLAYTHROUGH-05 | Against staging (M8)                                        | Same as 01, through `X-SMOKE` settings                                    |

The journeys run on the desktop projects only: drills, runs, format, chart and PivotTable steps
need a keyboard and a wide screen. A drill is answered card by card from the cards the catalogue
export lists, so the learner's drill history can order them any way. On a live step, which shows
no Check button until it passes, and on a task run, whose button restarts the run, 02 expects the
step not to pass instead of pressing Check. 04 sets the account's keyboard for each pass and reads
the task with its How to do it panel. One account plays the whole catalogue faster than the API's
progress limit, so the 429s the outbox retries are allowed in these journeys.

## Journeys: accessibility

### A11Y-SHELL

The first axe passes, on what M1 builds. A11Y-AXE covers every screen later.

| Id            | Steps                                         | Expected                         |
| ------------- | --------------------------------------------- | -------------------------------- |
| A11Y-SHELL-01 | Open `/` with the account menu closed         | No WCAG 2.2 AA violations        |
| A11Y-SHELL-02 | Open the account menu                         | No violations                    |
| A11Y-SHELL-03 | Open `/nothing-here`                          | No violations on the not-found screen |

### A11Y-AXE

| Id          | Steps                                                                    | Expected                                    |
| ----------- | ------------------------------------------------------------------------ | ------------------------------------------- |
| A11Y-AXE-01 | Every app screen with fresh, midway and complete personas                | No WCAG 2.2 AA violations                   |
| A11Y-AXE-02 | Every format, before and after its check, pass and fail                  | No violations                               |
| A11Y-AXE-03 | Account menu open, upgrade dialog open, toast shown, step strip open     | No violations                               |
| A11Y-AXE-04 | Every site page, with FAQ items open                                     | No violations; the hero canvas is excluded as decorative |
| A11Y-AXE-05 | Sign-in, billing return pages, not-found and error screens               | No violations                               |

### A11Y-KEYBOARD

| Id               | Steps                                                       | Expected                                                                            |
| ---------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A11Y-KEYBOARD-01 | From Library, reach a unit, open an exercise, solve a guided step and finish, using only the keyboard | Possible end to end; focus always visible        |
| A11Y-KEYBOARD-02 | Tab order on each screen                                    | Follows the visual order; nothing focusable is hidden                              |
| A11Y-KEYBOARD-03 | Inside the grid, press Tab                                  | Tab moves between cells as in Excel; Escape then Tab leaves the grid (documented in the how-to) |
| A11Y-KEYBOARD-04 | Predict, choice, chart pick                                 | Arrow keys move within the radiogroup; number keys pick                             |
| A11Y-KEYBOARD-05 | Pivot by keyboard                                           | R, C, V, F place fields; the table and answer are reachable                         |
| A11Y-KEYBOARD-06 | Dialogs                                                     | Focus moves in, is held inside, and returns on close                                |
| A11Y-KEYBOARD-07 | Site: every link and control                                | Reachable; the try-it grid playable                                                 |

### A11Y-GRID

| Id           | Steps                                          | Expected                                                                                   |
| ------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| A11Y-GRID-01 | Inspect the grid                               | `role="grid"` with a label naming the sheet; rows `role="row"`; cells `role="gridcell"`; headers `columnheader` and `rowheader` |
| A11Y-GRID-02 | Move the cursor                                | `aria-activedescendant` follows; `GRID.announcer` says "B2, 54" or "B2, formula, =B2*C2, 54" |
| A11Y-GRID-03 | Target cells and marks                         | Announced as "to do", "correct" or "needs a fix", not by colour alone                      |
| A11Y-GRID-04 | Locked cell                                    | `aria-readonly="true"`; typing announces it's locked                                      |
| A11Y-GRID-05 | Edit mode                                      | The editor has a label "Editing B2"                                                       |
| A11Y-GRID-06 | Live feedback in the footer                    | `PLAYER.feedback` is a polite live region                                                 |

### A11Y-CONTRAST

| Id               | Steps                                         | Expected                                                                         |
| ---------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| A11Y-CONTRAST-01 | Every visible text node on app screens        | 4.5:1 against its background (3:1 for large text), measured as in Tondo's contrast spec |
| A11Y-CONTRAST-02 | Site green band                               | White and muted text on `--primary` pass                                         |
| A11Y-CONTRAST-03 | Focus rings, cell cursor, form borders        | 3:1 against adjacent colours                                                     |
| A11Y-CONTRAST-04 | Not-yet badges and muted labels               | Still 3:1 for the shapes that carry meaning                                      |
| A11Y-CONTRAST-05 | Site nav over the green band, before scrolling | The inverted nav's links and buttons pass 4.5:1 on `--primary`                  |

### A11Y-MOTION

| Id             | Steps                               | Expected                                                         |
| -------------- | ----------------------------------- | ---------------------------------------------------------------- |
| A11Y-MOTION-01 | Reduced motion on: site             | No hero animation, tour still, bento cards static                |
| A11Y-MOTION-02 | Reduced motion on: app              | No burst, no shake, no stamp motion; state changes still visible |

### A11Y-ZOOM

| Id           | Steps                                  | Expected                                                     |
| ------------ | -------------------------------------- | ------------------------------------------------------------ |
| A11Y-ZOOM-01 | 200% zoom on app screens               | No loss of content; the grid scrolls inside itself           |
| A11Y-ZOOM-02 | 320px wide viewport, site and app      | No horizontal page scroll                                    |

## Journeys: visual regression

Snapshots run in the `visual` project: Chromium at 1440x900 with reduced motion set in the
context, plus a Pixel 7 pass for the phone journeys. They use `snapshot()` with the surface's
masks, the midway persona, the fixed clock and the seed. Baselines come from CI only (see
"Accessibility, visual and performance checks"). `attachReference()` attaches the matching
`.scratchpad` view. VIS-FORMATS starts in M3, when the formats and their harness land.

| Id             | Steps                                                         | Expected                                                    |
| -------------- | ------------------------------------------------------------- | ----------------------------------------------------------- |
| VIS-APP-01     | Library, course, unit, badges, reference, profile             | Match their baselines; baselines approved against `.scratchpad/app/` |
| VIS-APP-02     | Exercise in layout B on a guided step, step strip open        | Matches its baseline                                        |
| VIS-APP-03     | Completion moment with a unit badge                           | Matches its baseline                                        |
| VIS-APP-04     | Fresh persona library and badges                              | Match their baselines                                       |
| VIS-FORMATS-01 | Every format at its first step                                | Match their baselines; approved against `.scratchpad/simple/` |
| VIS-FORMATS-02 | Every format after a failed check and after a pass            | Match their baselines                                       |
| VIS-BADGES-01  | Exercise, unit and course badges at 22, 40, 64, 96 and 140px, earned and not | Match `.scratchpad/badges/`                  |
| VIS-SITE-01    | Home, full page, desktop and phone                            | Matches its baseline; approved against `site/index.html?bg=green` |
| VIS-SITE-02    | Pricing, a unit page, a legal page, the 404                   | Match their baselines                                       |

## Journeys: performance

| Id             | Steps                                                         | Expected                                                                       |
| -------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| PERF-BUNDLE-01 | Build the web app                                             | Entry JavaScript under 200 KB gzipped; formats and reference split into chunks loaded on demand |
| PERF-BUNDLE-02 | Build the site                                                | Home JavaScript under 60 KB gzipped (hero sheet, try-it grid and kit)          |
| PERF-BUNDLE-03 | Fonts                                                         | Only the Manrope and Roboto Mono weights in use, `woff2`, preloaded            |
| PERF-SHEET-01  | Open an exercise on desktop Chrome                            | Grid visible and interactive within 1.0 s of navigation start (performance mark `grid-ready`) |
| PERF-SHEET-02  | Same on throttled Pixel 7 profile                             | Within 2.5 s                                                                   |
| PERF-SHEET-03  | Type into a cell on a 60x26 grid                              | Each keystroke renders within 16 ms (no long task over 50 ms)                  |
| PERF-SITE-01   | Load home on throttled Pixel 7                                | LCP under 2.5 s; CLS under 0.1                                                 |
| PERF-SITE-02   | Tour iframe                                                   | Loads after the hero text paints and doesn't block it                          |
| PERF-API-01    | 50 sequential catalogue and progress requests                 | p95 under 150 ms locally against the test database                             |

## Journeys: observability

| Id               | Steps                                                       | Expected                                                                            |
| ---------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| OBS-ERRORS-01    | Throw inside a screen (test hook)                           | `ERROR.root` with "Something went wrong on this screen" and Try again; the error is sent to the Sentry stand-in with release and route |
| OBS-ERRORS-02    | Try again                                                   | The screen re-renders                                                               |
| OBS-ERRORS-03    | Error events                                                | Never include cell contents, answers or email                                       |
| OBS-ERRORS-04    | Block a format's chunk with `page.route`, open an exercise of that format | `ERROR.root` says the app was updated or the connection dropped, with a Reload button that loads the new version |
| OBS-API-01       | Make the API throw (test hook)                              | Captured by the Sentry stand-in with the request id, route and release              |
| OBS-API-02       | Error events from the API                                   | No email, session, cell contents or answers in the event                            |
| OBS-ANALYTICS-01 | Start, finish, earn unit badge, start trial, start checkout | One event each to the analytics stand-in, with exercise id and plan only            |
| OBS-ANALYTICS-02 | Visitor declines non-essential cookies                      | No analytics events                                                                 |
| OBS-ANALYTICS-03 | Site try-it solved                                          | One `try_solved` event                                                              |

## Journeys: cross-app

| Id                       | Steps                                                       | Expected                                                                           |
| ------------------------ | ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| X-REACHABLE-01 | Open the site, then the app signed out | Both titles contain "Cellwise"; the site's h1 and the app's sign-in page (`AUTH.root`) render, with no page errors |
| X-HARNESS-01             | (build) Signed in, open `/dev/grid?fixture=orders` on the built web app | The app's not-found screen; no harness on the page                    |
| X-HARNESS-02             | (build) Signed in, open `/dev/formats/guided` on the built web app | The app's not-found screen; no harness on the page                         |
| X-SITE-TO-APP-01 | Site Start for free in the nav and closing band, and the Free plan | App `/sign-up`; after creating an account, the library |
| X-SITE-TO-APP-02 | Site Log in | App `/sign-in` |
| X-SITE-TO-APP-03 | Footer course link, signed out | App sign-in with that course page as the return path |
| X-SITE-TO-APP-04 | Unit page exercise link, signed in | App exercise |
| X-TRY-TO-APP-01 | Solve the try-it, click Keep going, create an account | `/sign-up?return=/exercise/formulas/order-of-operations`; once the account exists Order of operations opens whole on Free, with no read-only notice or upgrade link |
| X-PRICING-TO-CHECKOUT-01 | Site Pro button, signed out | App sign-up with the trial noted, then the trial starts, `/billing` says so, and the app shows Pro trial |
| X-PRICING-TO-CHECKOUT-02 | Monthly on the pricing page, signed out | Sign-up, then the monthly price reaches Checkout; Pro once the webhook arrives |
| X-APP-TO-SITE-01         | Upgrade dialog "See plans"                                  | Site pricing                                                                        |
| X-APP-TO-SITE-02         | Account menu or settings legal links                        | Site privacy and terms                                                              |
| X-SMOKE-01               | Against staging: health, site home, app library, one free exercise played through | All pass                                                    |
| X-SMOKE-02               | Against staging: sign in with a test account, see synced badges | Pass                                                                          |
| X-SMOKE-03               | Against staging: `/dev/grid` and `/dev/formats/guided`      | The app's not-found screen, as X-HARNESS checks on every build                     |

## Journeys: teacher side (Later)

Reference: `simple/more.js` `initClass` and `initAssign`. Built after launch; listed so the data
model and test ids leave room.

| Id               | Steps                                                       | Expected                                                                          |
| ---------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------- |
| TEACH-CLASS-01   | Teacher opens a class                                       | Class name, section, learner count, join code; the "Nothing is locked" note; table of learners by unit |
| TEACH-CLASS-02   | Select a learner, arrow down                                | The panel shows their badges; arrows move through learners                        |
| TEACH-SETS-01    | Pick exercises, name, due date, Create set                  | Set created with a code and a link; Copy link copies it                           |
| TEACH-SETS-02    | Create with nothing picked                                  | "Add at least one exercise first."                                                |
| TEACH-SETS-03    | Open a shared set                                           | Learner by exercise table with badges and an Earned row                           |
| TEACH-JOIN-01    | Learner enters a join code                                  | Joins the class; the teacher sees them                                            |
| TEACH-LEARNER-01 | Learner in a class with a set                               | The set shows on their library as a suggestion with its due date; nothing locks   |
