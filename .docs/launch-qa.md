# Launch QA

The launch QA plan for Cellwise: a pass across every product surface of the learner app, the marketing site and the API, as 9 areas and 31 tickets. Cellwise is early. Built so far: the sheet (grid and formula engine), every launch exercise format, the content checker and the Formulas unit; the learner app's screens (library, courses, units, the exercise page, the completion moment, badges, reference, profile and settings) behind a sign-in gate; the full-screen auth pages; accounts, sync and the API against stand-ins for Neon Auth; billing against a Stripe stand-in; and the marketing site. Still to build: the other 14 launch units (M5), the app loading from the API with its loading and API-down states, and production (M8). Journeys that need the launch catalogue wait on CONTENT-CATALOG, so several screens that are built still read Manual until M5 lands. Each ticket is one outcome a person can rely on, and it passes when its QA steps pass locally and on production. Each lists the tests that prove it, the tests still to write and what only a person can check.

This file is the ticket plan. The facts behind it are in `build-plan.md` (milestones; it wins over `implementation-plan.md`), `simplified.md` (the product rules: everything open, badges the only reward), `e2e-surfaces.md` (every surface id and journey, which this plan follows), `catalog-review.md` (the launch catalogue) and `engine-spike.md`. Where this file and one of those disagree about how something works, that document wins and this file is corrected.

Linear tracks status. Each area is a project, each ticket an issue whose description is the ticket's text below, and each dependency a `blocks` relation from the prerequisite to the ticket that waits on it. None of these exist yet, so the Linear column reads TBD until they're created. The board's columns are the dev flow: Backlog, Selected for dev, In progress, Ready for review, In production and Done. Its rows are the areas in the order below, which is the order a learner meets them. The first eight areas are the product, each a group of functionality that can be walked end to end; the last, Platform and launch, covers the API, accessibility and phone sizes, production and a full day of real use.

## How tickets work

- **This file and Linear are the plan.** Don't create a ticket for every piece of work. Work on a capability belongs to the ticket that already covers it: update that ticket's steps, Automated by or To automate lines rather than opening a new one.
- **A new ticket is a new user outcome** that no ticket covers and that can be tested on its own in one QA session. Small fixes, follow-ups and new journeys go on the ticket they serve. Agree a new ticket with Naib before creating it.
- **A ticket moves through the dev flow.** Selected for dev, then In progress (run its steps locally and fix what comes up), Ready for review (the pull request with the fixes), In production (merged and deployed; run its steps on production) and Done once they pass there. A ticket with nothing to fix skips Ready for review.
- **Nothing is deployed yet.** M8 puts the API, web app and site on Render with staging and production, and the domain isn't chosen. Until then every ticket's production line waits, and a ticket can reach In production only after "Production: hosting, monitoring and performance" is Done. Production steps then use throwaway accounts that you delete afterwards.
- **Not built yet** marks something the docs plan for launch that the code doesn't do. Each one names the milestone that builds it. Build it under that ticket, or agree with Naib to move it after launch and mark that line Not doing. The teacher side (classes, exercise sets, joining a class), the Teams plan and the weekly email are planned for after launch and have no tickets here.
- **A failure stays on its ticket.** Record what failed on the ticket and move it back to In progress. Only open a separate issue for a bug that blocks other tickets.
- **An area is done when its tickets are Done and its walk passes.** Each area opens with its outcome and a walk: one pass through the area as a real learner would use it. Run it once its tickets are Done, then mark the Linear project Completed. A failure goes back on the ticket that covers it.
- **This file comes first.** Change a ticket's text here, then copy it to the Linear description so the two match word for word. Status lives only in Linear (and Not doing for anything dropped).
- **Dependencies are rare.** `pnpm demo:seed` signs up seven accounts at different learner stages (see `.docs/demo-accounts.md`). The app needs an account, so most tickets start by signing up a throwaway account in a fresh browser (locally the auth stand-in accepts any email and the code `000000`). A ticket depends on another only when it needs something that ticket's flow creates, such as a signed-in account or a Pro plan.
- **Done stays done through automation.** CI runs `pnpm check` (format, suppressions, boundaries, ports, journeys, lint, types and the unit tests) and `pnpm e2e` (Playwright on Chromium, WebKit, Firefox, an iPad Mini and a Pixel 7, against dev servers and production builds) on every push to `main` and every pull request. The pre-commit hook runs the same checks scoped to the staged files and the workspaces they touch. A change that breaks a Done ticket fails CI before it merges. Retest a Done ticket by hand only when a change touches its By hand only steps.
- **Journeys wait for their surface.** Every journey in `e2e-surfaces.md` already has a test, but a test stays `fixme` until its surface is marked `live` in `e2e/src/surfaces.ts`, which the milestone that builds it does in the same commit. `CELLWISE_E2E_FORCE=<surface id> pnpm e2e` runs pending tests early. The account and billing journeys are written against stand-ins for Neon Auth and Stripe (`CELLWISE_STAND_INS=1`), which M6 and M7 build with the API.
- **Every ticket uses one layout:** Covers, Before you start, Where to test (one line each for local and production), QA steps (each with its expected result), Done when, By hand only (when needed), Automated by, To automate and Depends on. Each carries an Automation label, in the table below and in Linear, that follows from those lists: Automated when its tests cover every step and it has no By hand only or To automate lines, Partly automated when it has a test that runs today and still has one of those lines, and Manual when it has none that runs yet. A journey marked (pending) is written but waits on its surface, so it doesn't count toward the label until that surface is live.
- **Test names** are written as `e2e: <folder>/<file> › <journey ids>` for the Playwright specs in `e2e/tests`, and `unit: <file> › <group>` for Vitest. Journey ids match `e2e-surfaces.md`, where each one's steps and expected result are written out.
- **Ports.** Cellwise owns 8142 to 8149: the web app on 8142, the API on 8143, the site on 8144 and Postgres on 8145. From a worktree, set `CELLWISE_PORT_BASE` and leave that block alone.

| Area                          | Ticket                                                                   | Linear | Automation       |
| ----------------------------- | ------------------------------------------------------------------------ | ------ | ---------------- |
| 1. Get started and accounts   | From the site to the app: the auth pages and the sign-in gate            | TBD    | Partly automated |
| 1. Get started and accounts   | Sign-in with email or Google, and signing out                            | TBD    | Partly automated |
| 1. Get started and accounts   | Progress on the account, across devices and offline                      | TBD    | Partly automated |
| 1. Get started and accounts   | Settings, the public profile and deleting an account                     | TBD    | Partly automated |
| 2. Library, courses and units | The app shell: top bar, rail, routes and not found                       | TBD    | Partly automated |
| 2. Library, courses and units | Library home, Continue and search                                        | TBD    | Manual           |
| 2. Library, courses and units | Course and unit pages                                                    | TBD    | Manual           |
| 2. Library, courses and units | Function reference                                                       | TBD    | Manual           |
| 3. The exercise player        | The exercise page: steps, live checks and starting over                  | TBD    | Partly automated |
| 3. The exercise player        | Hints, and Mac or Windows keys                                           | TBD    | Partly automated |
| 3. The exercise player        | Learning formats: concept, guided, predict, explore, choice and assemble | TBD    | Partly automated |
| 3. The exercise player        | Hands-on formats: fix, challenge, format, clean, chart and pivot         | TBD    | Partly automated |
| 3. The exercise player        | Drills, task runs, cases and exam tasks                                  | TBD    | Partly automated |
| 4. The sheet                  | Selecting, typing and pointing in the sheet                              | TBD    | Partly automated |
| 4. The sheet                  | Excel keys, fill, copy and paste, and undo                               | TBD    | Partly automated |
| 4. The sheet                  | The formula engine: functions, spill, names and sheets                   | TBD    | Partly automated |
| 4. The sheet                  | Tables, conditional formatting and sheet tools                           | TBD    | Manual           |
| 5. Badges and profile         | Earning a badge: the completion moment and postmark                      | TBD    | Manual           |
| 5. Badges and profile         | The badges page, the profile and badges that last                        | TBD    | Partly automated |
| 6. Plans and billing          | Free and Pro: what's open and what's labelled                            | TBD    | Automated        |
| 6. Plans and billing          | The trial, Checkout and Manage billing                                   | TBD    | Partly automated |
| 6. Plans and billing          | When Pro ends: cancelled, lapsed and failed payments                     | TBD    | Partly automated |
| 7. Marketing site             | Home page: hero sheet, app preview and How it works                      | TBD    | Partly automated |
| 7. Marketing site             | The try-it exercise and links into the app                               | TBD    | Manual           |
| 7. Marketing site             | Pricing, unit pages, legal pages and search                              | TBD    | Manual           |
| 8. Content quality            | The Formulas model unit and the content checker                          | TBD    | Partly automated |
| 8. Content quality            | Every launch unit, played through and read                               | TBD    | Manual           |
| 9. Platform and launch        | The API, and the app when it's slow or down                              | TBD    | Partly automated |
| 9. Platform and launch        | Accessibility, phones and other browsers                                 | TBD    | Partly automated |
| 9. Platform and launch        | Production: hosting, monitoring and performance                          | TBD    | Partly automated |
| 9. Platform and launch        | A full day of real use on production                                     | TBD    | Manual           |

---

## 1. Get started and accounts

A new learner goes from the marketing site to a full-screen auth page, creates an account with email or Google, and lands in the library. Every app page needs that account; progress and badges are kept on it and show on every device.

**Walk:** On the site, press Start for free, check the sign-up page belongs with the site, use Back to the site, then come back and create an account with an email you can read. Finish two exercises, sign in on a second browser and see both badges there. Open an exercise link signed out and check sign-in brings you back to it. Turn the public profile on, open its link signed out, then delete the account.

### From the site to the app: the auth pages and the sign-in gate

**Covers:** The full-screen auth pages (`/sign-in`, `/sign-up` with its code step, `/forgot-password` with its reset step, `/auth/google`), their design against the site, inline errors, keyboard and screen-reader use, the phone layout and Back to the site; the gate on every app page with its return path and the safe-return check; a signed-in visit to an auth page; the site's Log in, Start for free, plan buttons and the try-it's Keep going (AUTH-PAGES, ACCT-GATE, X-SITE-TO-APP, X-TRY-TO-APP)
**Before you start:** A fresh browser profile, a phone or the browser's phone emulation, and VoiceOver or NVDA

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev` with `CELLWISE_STAND_INS=1`. Open the site at http://localhost:8144 and the app at http://localhost:8142.
- **Production:** Not deployed yet. Once it is, the production site and app in a fresh browser.

**Not built yet:** nothing in this ticket. Screenshots of every auth page at 1440 by 900 and 390 by 844 are in `.docs/screens/auth/`.

**QA steps**

1. On the site, press Log in, then Start for free, then the Free and Pro plan buttons.
   **Expect:** Log in opens `/sign-in`; Start for free and Free open `/sign-up`; Pro opens `/sign-up` with a note that the trial starts once you're signed in.
2. Look at each auth page on a computer and on a phone, next to the site's home page.
   **Expect:** no app top bar or rail; on a computer the site's green band with its faint gridlines fills the left half with the mark, one line about the product and a cell selection, and the form sits on paper on the right; on a phone the band is a short header above the form, with no sideways scroll.
3. Press the logo, then come back and press Back to the site.
   **Expect:** both open the site's home page.
4. Submit each form empty, then with an email like `ada@` and a five-character password.
   **Expect:** a specific message under each field that needs one, focus on the first, nothing sent; the password message gives the minimum length.
5. Use the sign-in page with only the keyboard, and again with a screen reader.
   **Expect:** focus moves logo, Back to the site, Continue with Google, email, Forgot your password?, password, Show, Sign in, Create an account, always visible; each field reads its label, and an error is read with its field.
6. Signed out, open an exercise link, then sign in.
   **Expect:** the link opens sign-in with the exercise as the return path, and sign-in brings you back to the exercise.
7. Open `/sign-in?return=https://example.com` and sign in.
   **Expect:** the library, never another site.
8. Signed in, open `/sign-in` and `/sign-up`.
   **Expect:** the library.
9. Solve the site's try-it exercise without an account, press Keep going and create an account.
   **Expect:** the try-it plays signed out; afterwards the same exercise opens in the app.

**Done when:** Every way into the app goes through an auth page that clearly belongs with the site, every app page needs an account, and nobody lands anywhere but a page inside the app after signing in.

**By hand only**

- Judging the auth pages beside the site's home page, on a real phone as well as in emulation.
- VoiceOver on iOS and NVDA on Windows, which axe and the keyboard journey only approximate.

**Automated by**

- `e2e: web/auth-pages.spec.ts › AUTH-PAGES-01 to AUTH-PAGES-15`
- `e2e: web/acct-gate.spec.ts › ACCT-GATE-01 to ACCT-GATE-09`
- `e2e: cross/x-site-to-app.spec.ts › X-SITE-TO-APP-01 to X-SITE-TO-APP-04`
- `e2e: cross/x-try-to-app.spec.ts › X-TRY-TO-APP-01`

**To automate**

- Visual baselines for the auth pages, approved against the site's home page once CI makes them.

**Depends on:** Nothing

### Sign-in with email or Google, and signing out

**Covers:** Signing in on `/sign-in`, email sign-up with a code, wrong codes and passwords, password reset, Google sign-in and cancelling it, the account menu's header, signing out to the site in one or several tabs (ACCT-SIGNIN, ACCT-EMAIL, ACCT-GOOGLE, ACCT-SIGNOUT)
**Before you start:** Two email addresses you can read, a Google account on one of them, and Chrome plus a second browser

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`, with the Neon dev branch's auth settings in `.env` once M6 adds them. Open http://localhost:8142/sign-in. Open the app at `localhost`, not `127.0.0.1`, so cookies carry across.
- **Production:** Not deployed yet. Once it is, the production app with throwaway accounts.

**Not built yet:** the Neon Auth project and its code emails (M8). The pages, the auth routes and the Neon Auth adapter are built, and locally everything runs against the auth stand-in (`CELLWISE_STAND_INS=1`, code `000000`).

**QA steps**

1. Create an account on `/sign-up` with a new email and a valid password.
   **Expect:** the page asks for the emailed code.
2. Enter a wrong code, send a new one, then enter it.
   **Expect:** the wrong code is refused with a message under the code field and Send a new code; the right one opens the library and the account menu shows your initials.
3. Sign out, then sign in with a wrong password and then the right one.
   **Expect:** signing out opens the site; the wrong password gets the same message whether or not the account exists; the right one signs in.
4. Create an account again with the email that already has one.
   **Expect:** the sign-in page with that email filled in, without being told whether it exists.
5. Use Forgot your password? with the emailed code and a new password.
   **Expect:** the new password signs in and the old one doesn't.
6. Continue with Google and approve, then try again and cancel at Google, then use Google on the address that already has a password account.
   **Expect:** approving passes through "Signing you in" to the library with the name from Google; cancelling returns to sign-in with "Google sign-in was cancelled."; the matching address opens the same account.
7. Signed in, open the account menu.
   **Expect:** it opens with your name and email, and ends with Sign out.
8. Sign in in two tabs and sign out in one, then move to another page in the other.
   **Expect:** the other tab goes to sign-in with that page as the return path, and `GET /api/v1/me` answers 401.

**Done when:** A learner can sign up, confirm, sign in, reset and sign out with email or Google without a workaround, and the code emails come from the Cellwise domain.

**By hand only**

- Reading real code emails and checking their sender and headers.
- Google's real consent screen, which shows whichever OAuth client M6 sets up.

**Automated by**

- `e2e: web/acct-signin.spec.ts › ACCT-SIGNIN-01 to ACCT-SIGNIN-05`
- `e2e: web/acct-email.spec.ts › ACCT-EMAIL-01 to ACCT-EMAIL-07`
- `e2e: web/acct-google.spec.ts › ACCT-GOOGLE-01 to ACCT-GOOGLE-04`
- `e2e: web/acct-signout.spec.ts › ACCT-SIGNOUT-01 to ACCT-SIGNOUT-03`

**To automate**

- Nothing.

**Depends on:** From the site to the app: the auth pages and the sign-in gate

### Progress on the account, across devices and offline

**Covers:** Progress kept on the account (APP-PROGRESS): opens, finishes and the first postmark date, an older build's browser progress being ignored, blocked or full storage, the browser-only keys (`cellwise.outbox.v1`, `cellwise.settings.v1`, `cellwise.ui.v1`, `cellwise.runs.v1`, `cellwise.drill.v1`); sync between two browsers and the sync status; the outbox when offline, with the API down or after a session ends mid-exercise (ACCT-SYNC, ACCT-SESSION, ACCT-GATE-06, API-PROGRESS-06)
**Before you start:** A throwaway account from "Sign-in with email or Google, and signing out"; two browsers; a private window for the blocked-storage step

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`. Open http://localhost:8142 in two browsers. `pnpm db:studio` shows the `progress` rows.
- **Production:** Not deployed yet. Once it is, the production app with a throwaway account on two devices.

**Not built yet:** nothing in this ticket. The Neon Auth adapter caches a session for 30 seconds, so on production a name change can take that long to show on another device.

**QA steps**

1. Open an exercise, close it and reload; then finish one and reload; then finish it again.
   **Expect:** the opened one shows in Continue; the finished one keeps its badge and postmark date; finishing again keeps the first date and adds no badge.
2. Put an older build's `cellwise.progress.v1` with finishes in the browser and reload.
   **Expect:** nothing reads it: the library and badge count show only the account's progress.
3. In a private window with site data blocked, sign in and finish an exercise.
   **Expect:** everything works, the badge reaches the account, and no notice about browser storage appears.
4. Signed in on two browsers, finish an exercise in one, start another, and change the name.
   **Expect:** the other browser shows the badge and the started exercise on focus or reload, and picks up the name on reload.
5. Finish the same exercise in both browsers at once.
   **Expect:** one badge, with the earlier date.
6. Watch the sync status while finishing an exercise, then with the API stopped.
   **Expect:** saving, then saved; with the API down it says progress is saved here and will sync, and the app keeps working on what it has.
7. Open a Pro exercise, let the session expire, then finish it.
   **Expect:** the finish waits in `cellwise.outbox.v1` under the account, the page goes to sign-in with a note that the session ended, and signing in returns to the exercise with the badge dated when you finished.
8. Go offline, finish an exercise, then go back online.
   **Expect:** the badge shows at once and syncs when the connection returns.
9. Let account A's finish wait in the outbox, then sign in as account B on the same browser.
   **Expect:** B's account gets none of it, and the browser drops it.

**Done when:** A learner sees the same badges on every device, and nothing they finish is lost to a dropped connection or an ended session.

**By hand only**

- Real Safari private browsing and a browser with site data cleared mid-session, which the stand-in `blockStorage()` only imitates.

**Automated by**

- `e2e: web/app-progress.spec.ts › APP-PROGRESS-01 to APP-PROGRESS-13`
- `e2e: web/acct-sync.spec.ts › ACCT-SYNC-01 to ACCT-SYNC-05`
- `e2e: web/acct-session.spec.ts › ACCT-SESSION-01 to ACCT-SESSION-03`
- `e2e: web/acct-gate.spec.ts › ACCT-GATE-06`
- `e2e: api/api-progress.spec.ts › API-PROGRESS-06`
- `unit: apps/web/src/account/account-sync.test.ts`, `unit: apps/web/src/state/state.test.ts`

**To automate**

- Nothing.

**Depends on:** Sign-in with email or Google, and signing out

### Settings, the public profile and deleting an account

**Covers:** The settings section on `/profile` (name, keyboard, weekly email, public profile, plan row, Sign out and Delete account), toasts, saving to the account; the public profile at `/u/:handle` and what it hides; deleting an account and its data (APP-SETTINGS, ACCT-PUBLIC, ACCT-DELETE, `GET`, `PATCH` and `DELETE /api/v1/me`)
**Before you start:** A throwaway account with a handle and a few badges; a second browser that isn't signed in

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`. Open http://localhost:8142/profile. The seeded `demo+pro@cellwise.app` account has its public profile on, at `/u/amara-osei`.
- **Production:** Not deployed yet. Once it is, the production app with a throwaway account.

**Not built yet:** the weekly email itself, which is planned for after launch; its switch is built and saves.

**QA steps**

1. Change the name and leave the field, then clear it and leave it again.
   **Expect:** "Name saved." and the profile heading updates; clearing keeps the previous name.
2. Toggle Weekly email and Public profile, and change the keyboard to Windows; reload after each.
   **Expect:** each switch flips with "Saved.", and each change survives the reload on the account.
3. Turn on Public profile.
   **Expect:** it asks for a handle for the link.
4. With Public profile on, copy the link from the profile and open it signed out.
   **Expect:** `/u/<handle>` shows the name and badges, with no email, answers or settings.
5. Turn Public profile off and open the link again, then open an unknown handle.
   **Expect:** both show the not-found screen.
6. Read the plan row, then try to change the handle to one that's taken.
   **Expect:** the row shows Free, Trial with days left, or Pro; the taken handle is refused.
7. Press Delete account and cancel, then press it again and type the confirm phrase.
   **Expect:** cancelling changes nothing; confirming signs you out and opens the site, `GET /api/v1/me` answers 401, and signing up again with the same email gives a new, empty account.
8. With plans on, delete an account that has a Pro subscription.
   **Expect:** the subscription is cancelled before the account goes.

**Done when:** A learner can change every setting and have it stick, choose whether their badges are public, and delete their account with nothing left behind that the privacy policy says goes.

**By hand only**

- Checking Neon on production for the deleted sign-in, and Stripe for the cancelled subscription.

**Automated by**

- `e2e: web/app-settings.spec.ts › APP-SETTINGS-01 to APP-SETTINGS-08` (the weekly email row waits on ACCT-WEEKLY)
- `e2e: web/acct-public.spec.ts › ACCT-PUBLIC-01 to ACCT-PUBLIC-04`
- `e2e: web/acct-delete.spec.ts › ACCT-DELETE-01 to ACCT-DELETE-03`
- `e2e: api/api-me.spec.ts › API-ME-01 to API-ME-05`

**To automate**

- A check that deleting removes the Neon sign-in as well as the Cellwise rows, once a Neon project exists.

**Depends on:** Sign-in with email or Google, and signing out

## 2. Library, courses and units

A learner finds their way round: the shell and rail, the library with what to do next, every course and unit with its badges, search across all exercises, and the function reference.

**Walk:** Open the app, press `/` and search for "sumifs", open a result and close it again, open a course from the library, then a unit from the course, then the function reference on XLOOKUP and its Practise it link. Use Back and Forward throughout and reload on a unit page.

### The app shell: top bar, rail, routes and not found

**Covers:** The top bar (logo, location box with the name box and formula text, badge count, account button and menu), the icon rail (Library, Badges, Reference) and focus mode, the skip link, client routes and deep links, Back and Forward, titles per screen, canonical paths, the `/health` and `/api` proxy, the not-found screen in the app's own language, and fonts and tokens (APP-SHELL, APP-ROUTES, APP-NOTFOUND)
**Before you start:** Chrome and Safari on a computer

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142. For the production build, `pnpm build`, then `pnpm --filter @cellwise/web preview`.
- **Production:** Not deployed yet. Once it is, the production app.

**QA steps**

1. Open `/`.
   **Expect:** the title contains "Cellwise"; the top bar shows the mark and "Cellwise", the location box, the badge count and the account button; the rail shows Library, Badges and Reference with their icons.
2. Click each rail tab, then open a unit and a profile.
   **Expect:** each tab marks itself current and the name box follows (`Badges!A1`); Library stays highlighted on course, unit and exercise pages, and Badges on the profile.
3. Read the name box and formula text on each screen.
   **Expect:** `<Screen>!A1` and the screen's formula, such as `=COUNTA(exercises)` on Library and `=COUNTIF(badges, "earned")` on Badges.
4. Click the badge count, then the brand.
   **Expect:** Badges opens, then Library.
5. Open the account menu by click, by Enter and by ArrowDown; move with the arrows, press Escape, press Tab, and click the menu's padding.
   **Expect:** focus starts on the first item and the arrows wrap; Escape closes it and returns focus to the button; Tab closes it and moves on; a click on the padding keeps it open.
6. Open an exercise.
   **Expect:** focus mode: the rail hides and the top bar stays.
7. Focus the start of the page and press Tab (Option+Tab in Safari), then Enter.
   **Expect:** the skip link appears and moves focus to the screen's heading.
8. Move between screens with the rail, then press Back and Forward; scroll a tall screen and move on.
   **Expect:** no page loads; the new screen starts at the top with focus on its heading; Back and Forward walk the history.
9. Open each route directly, with a trailing slash and with an upper-case slug, then reload `/unit/formulas`, including on the production build.
   **Expect:** each answers and renders its screen, resolves to its canonical path, keeps its place on reload, and the title reads "<Screen> · Cellwise".
10. Open `/nothing-here`.
    **Expect:** the not-found screen inside the shell, name box `#REF!`, formula `=#REF!`, "This page doesn't exist" and a link back to the library, titled "Not found · Cellwise".
11. Open `/health` on the app's own address.
    **Expect:** `{ "ok": true, "db": ... }` from the API through the proxy.

**Done when:** Every screen is reachable by the rail, by its address and by Back and Forward, the shell behaves the same in each browser, and any unknown address lands on the not-found screen.

**By hand only**

- Comparing the shell against `.scratchpad/app/` by eye. VIS-APP compares snapshots once it's live, not against the reference pixel for pixel.

**Automated by**

- `e2e: web/app-shell.spec.ts › APP-SHELL-01 to APP-SHELL-18` (APP-SHELL-11 pending on APP-DONE)
- `e2e: web/app-routes.spec.ts › APP-ROUTES-01 to APP-ROUTES-09`
- `e2e: web/app-notfound.spec.ts › APP-NOTFOUND-01 and APP-NOTFOUND-03` (APP-NOTFOUND-02 and -04 pending on the content screens)
- `e2e: web-build/x-harness.spec.ts › X-HARNESS-01 and X-HARNESS-02`
- `unit: apps/web/src/screens.test.ts`

**To automate**

- The badge count going up without a reload (APP-SHELL-11), which turns on with APP-DONE.
- The not-found lines for unknown courses, units and exercises, and for retired exercises (APP-NOTFOUND-02 and -04).

**Depends on:** Nothing

### Library home, Continue and search

**Covers:** The library at `/`: the summary line, the Continue card ("A good first one" when nothing is started), course cards with course badges and the Free chip, unit cards with exercise badge rows, the Started, Not started and Complete filters, the badges card; search across every exercise with the `/` key, results, empty state and Escape (APP-LIBRARY, APP-SEARCH)
**Before you start:** A fresh browser, and one with some badges earned and two exercises started

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`. Open http://localhost:8142.
- **Production:** Not deployed yet. Once it is, the production app.

**Not built yet:** the launch content (M5). The library and search are built, but only Formulas has exercises, so the other unit cards, the courses' counts and the filters can't be checked fully. Reference: `initExplore` in `.scratchpad/simple/simple.js`.

**QA steps**

1. In a fresh browser, open `/`.
   **Expect:** "Library", a summary with the course, unit and exercise counts from content, and a Continue card titled "A good first one" pointing at the first exercise of the first unit.
2. With two exercises started, read the Continue card and click an item.
   **Expect:** "Continue" lists both with unit name and minutes, and the item opens its exercise.
3. Read the course cards and click one.
   **Expect:** one card per launch course with its badge, description, unit badges and `n/t`; Excel starter has the Free chip; the card opens its course.
4. Read the unit cards and click one.
   **Expect:** every launch unit in catalogue order with its badge, "Unit n", name, blurb, a row of exercise badges, "k/t badges" and minutes; the card opens its unit.
5. Use the Started, Not started and Complete filters with some progress, then Complete in a fresh browser.
   **Expect:** each narrows the units as named; a fresh Complete reads "No units match this filter."
6. Read and click the badges card, fresh and with progress.
   **Expect:** fresh reads "0 of N" and "None yet. Finish any exercise to earn its badge."; with progress it shows up to six recent badges and the latest; clicking opens Badges.
7. Press `/`, type "sumifs", then a unit name, then "zzzz", then press Escape.
   **Expect:** focus jumps to search without typing the `/`; courses and units hide and matching exercises show with format, level, time and badge state; a unit name finds every exercise in it; "zzzz" says "Nothing matches. Try a function name like SUMIFS, or a topic like charts."; Escape clears the box and brings the library back.
8. Open a search result, then press Back; then press `/` while editing a grid cell elsewhere.
   **Expect:** the exercise opens and Back returns to the library; `/` in a cell is typed into the cell.

**Done when:** From the library a learner can see what they've done, pick up where they left off and find any exercise by name, function or topic.

**By hand only**

- Reading every course and unit blurb against the catalogue once content lands.

**Automated by**

- `e2e: web/app-library.spec.ts › APP-LIBRARY-01 to APP-LIBRARY-15` (pending: the counts, personas and filters need the launch catalogue)
- `e2e: web/app-search.spec.ts › APP-SEARCH-01 to APP-SEARCH-07` (pending: APP-SEARCH-06 searches for SUMIFS)
- `e2e: visual/vis-app.spec.ts › VIS-APP-01 and VIS-APP-04` (pending)

**To automate**

- Nothing beyond turning the journeys on.

**Depends on:** Nothing

### Course and unit pages

**Covers:** `/course/:course` (course badge, the line on what the course badge needs, unit rows, progress bar, earned state) and `/unit/:unit` (exercise table with format, level, minutes and Start, Continue or Do again; the side card with "still to do"; the courses a unit belongs to), unknown slugs, and the unit page on a phone (APP-COURSE, APP-UNIT)
**Before you start:** A fresh browser, and one with the first unit complete and some badges in others

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`. Open http://localhost:8142/course/starter and http://localhost:8142/unit/formulas.
- **Production:** Not deployed yet. Once it is, the production app.

**Not built yet:** the launch content (M5). Both pages are built; with only Formulas written, Excel starter has no exercises and the midway and complete personas can't be seeded. References: `initCourse` and `initUnit` in `.scratchpad/simple/simple.js`.

**QA steps**

1. In a fresh browser, open `/course/starter`.
   **Expect:** Back to Library, the course badge, its name and description, "Finish all N exercises in these 2 units to earn the course badge. Do them in any order; you have 0 so far.", `0/N` and an empty bar.
2. Read the unit rows and press Open unit.
   **Expect:** Grid basics and Formatting, each with badge, `k/t`, blurb and badge row; Open unit goes to the unit.
3. With progress, and then with every badge, open a course.
   **Expect:** the count and bar follow the earned badges; with all of them it reads "Course badge earned. You finished every exercise in these units."
4. In a fresh browser, open `/unit/formulas`.
   **Expect:** "Unit n of 15", name, blurb and badge; "In" lists every course that contains it; one row per exercise with "Not yet" and Start; the side card reads "0 of N" with every exercise under still to do.
5. With some exercises done and one started, open the unit.
   **Expect:** done rows say "Do again" with the date earned; the started row says "Started" with Continue; still to do leaves out the done ones.
6. Press Start, Continue, Do again, a still-to-do item and a course link.
   **Expect:** each opens what it names.
7. With the unit complete, open it.
   **Expect:** "Earned. Every exercise in this unit is done." and no still-to-do list.
8. Open `/course/not-a-course` and `/unit/not-a-unit`.
   **Expect:** the not-found screen.
9. On a phone, open a unit.
   **Expect:** the side card sits above or below the table, and the table drops columns or scrolls inside itself with no sideways page scroll.

**Done when:** Every course and unit page shows exactly which exercises are done and lets a learner open any of them, in any order.

**Automated by**

- `e2e: web/app-course.spec.ts › APP-COURSE-01 to APP-COURSE-07` (pending on the launch catalogue)
- `e2e: web/app-unit.spec.ts › APP-UNIT-01 to APP-UNIT-09` (pending on the launch catalogue)

**To automate**

- Nothing beyond turning the journeys on.

**Depends on:** Nothing

### Function reference

**Covers:** `/reference` and `/reference/:fn`: category chips, search with arrow keys, the detail with syntax and a live sheet, editing the result cell, Practise it and its linked exercises, unknown functions, and the list-then-detail layout on a phone (APP-REFERENCE)
**Before you start:** A fresh browser

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142/reference.
- **Production:** Not deployed yet. Once it is, the production app.

**Not built yet:** the exercises Practise it links to beyond Formulas (M5). The screen is built. Reference: `initReference` in `.scratchpad/simple/more.js`.

**QA steps**

1. Open `/reference`.
   **Expect:** heading, intro, the search box focused, category chips starting with All, the function list and the first function's detail.
2. Read a detail and change an input in its sheet.
   **Expect:** category, name, description, syntax, a live sheet with the formula in its result cell, and Practise it; the result recalculates.
3. Select the result cell and press F2 (Windows) or Ctrl+U (Mac).
   **Expect:** the formula opens for editing, as the help line says.
4. Click a category, then type "look" and use ArrowDown and ArrowUp.
   **Expect:** the list narrows; the arrows move the selection and update the detail while focus stays in the box.
5. Type "zzzz".
   **Expect:** "No function matches "zzzz". Try a shorter search."
6. Open `/reference/XLOOKUP` and `/reference/NOTAFUNCTION`.
   **Expect:** XLOOKUP is selected; the unknown name shows the first function with no error.
7. Press Practise it on a function used by exercises, and on one used by none.
   **Expect:** the exercise opens (earned ones say "Badge earned"); the unused one says no exercise uses it yet.

**Done when:** A learner can look up any function, try it in a live sheet and jump to the exercises that practise it.

**By hand only**

- Reading each function's description and syntax against Microsoft's documentation.

**Automated by**

- `e2e: web/app-reference.spec.ts › APP-REFERENCE-01 to APP-REFERENCE-11` (pending: APP-REFERENCE-09 needs a Lookups exercise for XLOOKUP)

**To automate**

- A check that every function in the reference is one the engine evaluates.

**Depends on:** Nothing

## 3. The exercise player

A learner opens any exercise, works through its steps in a real sheet with the task above it, gets checked on the result, asks for hints when stuck, and finishes every format the launch units use.

**Walk:** Open "Lock it with $" in the Formulas unit, get a step wrong, take one hint, pass every step and finish. Then open one exercise of each format from a unit page (a predict, a fix, a challenge, a format-to-match, a drill and a case) and finish each, once with Mac keys and once with Windows keys.

### The exercise page: steps, live checks and starting over

**Covers:** The exercise page in layout B (task above the sheet, target cells outlined, How to do it beside it), live feedback in the footer, the Check button on steps that need one, Continue and Finish, the badge chip, closing and Back mid-exercise, reloading, Start over and Reset this step, content that changed in a release, unknown exercises, and the collapsible step strip (APP-EXERCISE, APP-STEPSTRIP)
**Before you start:** A fresh browser

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142/exercise/formulas/lock-it-with-dollar. Until M4, formats play one at a time on the harness at `/dev/formats/<format>`.
- **Production:** Not deployed yet. Once it is, the production app.

**Not built yet:** nothing in this ticket. The page follows build-plan decision 4: B, with C's step list as a collapsible strip. Lock it with $ is Pro, so sign in as Pro (or start the trial) to play it.

**QA steps**

1. Open a guided exercise.
   **Expect:** a close button, the title and "<Unit>, exercise n", step progress, "Finish to earn this badge", "Step 1 of N" with the task, the sheet with its target cells outlined, and How to do it with the keys.
2. Read the footer, type a wrong formula into the target cell, then the right one.
   **Expect:** no Check button; the footer says what the checker sees ("E2 is empty"), then names the specific miss, then passes with the cells marked and Continue showing (Finish on the last step).
3. On a challenge or assemble step, press Check with a wrong answer.
   **Expect:** the reason shows, the sheet shakes and the miss is counted.
4. On a concept step, read the footer.
   **Expect:** Continue straight away and "Read it, then continue."
5. Close mid-exercise, then press Back mid-step on another.
   **Expect:** both return to where you came from, and both exercises are listed as started.
6. Pass step 1, type into step 2, then reload.
   **Expect:** the exercise opens again at step 1 with the starting sheet and stays listed as started.
7. Use Start over, then Reset this step.
   **Expect:** Start over asks first, then resets the steps, hints and timer and keeps an earned badge; Reset brings back the current step's starting sheet only.
8. Open an exercise you've already earned.
   **Expect:** "Badge earned", and it plays normally.
9. On a computer, resize the window during a step.
   **Expect:** the sheet keeps fitting the free space with no double scrollbars, and focus starts in the sheet without scrolling the page.
10. Open a one-step exercise, then a four-step one; expand the strip, pass a step, click a future step, collapse it and reload; then use Tab, Enter and Space on its toggle.
    **Expect:** no strip on one step; the four-step strip starts collapsed with "Step 1 of 4"; expanded, it lists every step with done, now and to do; future steps can't be clicked; the open or closed choice is remembered; the keys work.
11. Open `/exercise/formulas/not-real`.
    **Expect:** the not-found screen with a link to the Formulas unit.

**Done when:** Any exercise can be played from start to finish, checks respond to what's in the sheet as the learner types, and closing, reloading or starting over never loses a badge.

**By hand only**

- Comparing the page against `.scratchpad/app/` layout B by eye, at desktop and tablet sizes.

**Automated by**

- `e2e: web/app-exercise.spec.ts › APP-EXERCISE-01 to APP-EXERCISE-19` (two journeys wait on the launch catalogue)
- `e2e: web/app-stepstrip.spec.ts › APP-STEPSTRIP-01 to APP-STEPSTRIP-07`
- `e2e: visual/vis-app.spec.ts › VIS-APP-02` (pending)

**To automate**

- Nothing beyond turning the journeys on.

**Depends on:** Nothing

### Hints, and Mac or Windows keys

**Covers:** Three-level hints (a nudge, the specific fix, the answer) and the hint count, hints hiding after a pass, steps without hints; the keyboard setting and its default from the platform, key labels in hints, help lines and drills, keys with no Mac equivalent, and the grid accepting either modifier on a Mac (APP-HINTS, APP-KEYBOARD)
**Before you start:** A Mac, and a Windows or Linux machine or browser

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142 and an exercise with hints.
- **Production:** Not deployed yet. Once it is, the production app.

**Not built yet:** nothing in this ticket. The default keyboard comes from the browser's user agent.

**QA steps**

1. On a step with hints, press Hint three times.
   **Expect:** a nudge with a lightbulb, then a more specific hint, then the answer.
2. Finish the exercise after three hints.
   **Expect:** the completion shows "3 hints" and the badge is still earned.
3. Pass a step, then open a step with no hints.
   **Expect:** Hint hides until the next step; a step without hints has no Hint button.
4. On first visit with nothing stored, open a fix step on a Mac and then on Windows.
   **Expect:** the keyboard defaults to the platform; the help line reads "Ctrl+U edits it, Cmd+T cycles $ while editing" on a Mac and "F2 edits it, F4 cycles $ while editing" on Windows.
5. With Mac keys, take a hint that names a shortcut and open a drill.
   **Expect:** Mac labels such as "Cmd+T" and "Cmd+D", with "Mac keys are shown"; a key with no Mac equivalent says "Not on Mac".
6. Switch the keyboard in settings mid-exercise and go back.
   **Expect:** every label follows the new setting.
7. On a Mac, press Cmd+D and Control+D in a grid.
   **Expect:** both fill down.

**Done when:** A learner always sees the keys for the computer they practise on, and can take every hint without losing the badge.

**By hand only**

- A real Windows keyboard with a learner's own Excel habits, for keys the browser or the OS intercepts.

**Automated by**

- `e2e: web/app-hints.spec.ts › APP-HINTS-01 to APP-HINTS-06`
- `e2e: web/app-keyboard.spec.ts › APP-KEYBOARD-01 to APP-KEYBOARD-07` (two journeys wait on the launch catalogue)

**To automate**

- Nothing beyond turning the journeys on.

**Depends on:** The exercise page: steps, live checks and starting over

### Learning formats: concept, guided, predict, explore, choice and assemble

**Covers:** The formats that teach an idea: concept cards, guided builds checked live (typed or pointed, refusing typed values, `sheet: "keep"`), predict by option or typed number with the reveal, explore with a slider, choice cards, and assembling a formula from a token bank (FMT-CONCEPT, FMT-GUIDED, FMT-PREDICT, FMT-EXPLORE, FMT-CHOICE, FMT-ASSEMBLE)
**Before you start:** A computer and a phone

**Where to test**

- **Local:** `pnpm dev`. Open each format's sample at http://localhost:8142/dev/formats/<format>, and through a real exercise once M4 lands.
- **Production:** Not deployed yet. Once it is, an exercise of each format in the production app (the harness isn't in production builds).

**Not built yet:** nothing in this ticket. Every format plays inside the exercise page and on the harness; the references are the step types in `.scratchpad/simple/lt-learn.js`.

**QA steps**

1. Open a concept step and press Continue.
   **Expect:** "New idea", the concept and a live example; Continue moves on with no miss or hint counted.
2. On a guided step, enter the right formula by typing, then again by pointing; then type the value instead.
   **Expect:** both formulas pass as soon as they're committed; the typed value doesn't pass, and the line says it's a typed value.
3. On a predict step, press Check with nothing picked, press 2, check a wrong answer, then the right one on another sample.
   **Expect:** "Pick an answer first. Number keys work too." with no miss; 2 selects option 2; a wrong answer shows "Not quite. It's <answer>." and counts one miss; the right one shows "Right." and the sheet fills cell by cell.
4. On a typed-number predict for 1250, try an empty box, " $1,250 ", "1250%", "12 50" and "1250.004".
   **Expect:** "Type a number first.", then each of the others accepted with no miss.
5. On an explore step, check before moving the slider three times, then with no option, then a wrong and a right option.
   **Expect:** "Move the slider through its range first.", "Pick an answer first.", "Look again." with a tip and one miss, then "Right." with the options disabled; moving the slider updates the cells and bars.
6. On a choice step, pick with a number key and check a wrong card, then the right one.
   **Expect:** "Not that one." with that card's reason and one miss, then "Right." with every card's reason shown.
7. On an assemble step, place tokens, take one back, press Backspace, check empty, build one that errors, one in the wrong order, then the right one with Enter.
   **Expect:** the preview shows the formula and its value; "The formula is empty.", "That formula returns #NAME?.", "It returns X, not Y.", then a pass that writes the formula into the target cell; hint 2 names the first token out of place.
8. Play predict and choice on a phone.
   **Expect:** both work fully by tap.

**Done when:** Every learning format a launch exercise uses accepts any correct answer, refuses typed values where it asks for a formula, and explains each miss in plain words.

**By hand only**

- Reading each format's messages against the voice in `~/.claude/writing-voice.md`.

**Automated by**

- `e2e: web/fmt-concept.spec.ts › FMT-CONCEPT-01 to FMT-CONCEPT-03`
- `e2e: web/fmt-guided.spec.ts › FMT-GUIDED-01 to FMT-GUIDED-06`
- `e2e: web/fmt-predict.spec.ts › FMT-PREDICT-01 to FMT-PREDICT-07`
- `e2e: web/fmt-explore.spec.ts › FMT-EXPLORE-01 to FMT-EXPLORE-06`
- `e2e: web/fmt-choice.spec.ts › FMT-CHOICE-01 to FMT-CHOICE-04`
- `e2e: web/fmt-assemble.spec.ts › FMT-ASSEMBLE-01 to FMT-ASSEMBLE-09`
- `e2e: visual/vis-formats.spec.ts › VIS-FORMATS-01 and VIS-FORMATS-02` (pending)
- `unit: packages/exercises/src/learn-formats.test.ts`, `unit: packages/exercises/src/core/session.test.ts`

**To automate**

- Approving the VIS-FORMATS baselines from CI's Linux Chromium, against `.scratchpad/simple`.

**Depends on:** Nothing

### Hands-on formats: fix, challenge, format, clean, chart and pivot

**Covers:** Fix the sheet (reported problems that tick off, suspect cells), formula challenges re-run with changed inputs (typed values, hard-coding, banned patterns, other solutions), format to match a target with the small ribbon and Show differences, cleaning data with Flash Fill or formulas, charts by pick or by select and insert, and PivotTables with fields, zones and an answer (FMT-FIX, FMT-CHALLENGE, FMT-FORMAT, FMT-CLEAN, FMT-CHART, FMT-PIVOT)
**Before you start:** A computer; a phone for the desktop-only message

**Where to test**

- **Local:** `pnpm dev`. Open each sample at http://localhost:8142/dev/formats/<format>, and through real exercises once M4 lands.
- **Production:** Not deployed yet. Once it is, an exercise of each format in the production app.

**Not built yet:** exercises in these formats beyond Formulas (M5), which the desktop-only journey on a phone needs. The formats play inside the exercise page. The references are the step types in `.scratchpad/simple/lt-learn.js` and `lt-skill.js`. Format to match, pivot and building a chart are marked desktop only.

**QA steps**

1. On a fix step, fix one problem, check with others left, take three hints, then fix the rest.
   **Expect:** the fixed item ticks with its reason and the count goes up; "N still open." names the first open symptom; hint 1 outlines the suspect cells, hint 2 names a cell, hint 3 gives its answer; the last fix passes with "All N problems fixed."
2. On a challenge, check with the target empty, then a typed number, then a formula that hard-codes a constant, then a banned pattern, then a correct formula that differs from the model answer.
   **Expect:** "<cell> is empty.", "<cell> holds a typed value.", "Right answer, but it doesn't follow the data." naming the changed input, the pattern's message, then "Solved, and it holds up with changed inputs." with the author's other solutions listed.
3. On format to match, apply currency with its shortcut, bold the headers from the ribbon, turn on Show differences, check with differences left, set a highlight rule, then match everything.
   **Expect:** any method counts; the differ count drops; differences are marked and up to five listed; the rule follows a changed value; it passes with "Your sheet matches the target."
4. On a clean step, type the first value, press Ctrl+E, then try `=PROPER(TRIM(A2))` filled down; leave a trailing space and a number stored as text.
   **Expect:** Flash Fill suggests the rest and fills on Ctrl+E; the formula route also passes; the space and the text number each get their own message.
5. On a chart step, pick a chart with a number key; on a build step select A1:B13, press Alt+F1, then insert without the labels and with the wrong type.
   **Expect:** the right pick passes with its reason; the build previews the selection and inserts; missing labels and a wrong type each explain why and undo the insert.
6. On a pivot step, drag Region to Rows and Revenue to Values, place a field with R, C, V or F, tick a checkbox, filter by quarter, check without Values, then with no answer and a wrong answer.
   **Expect:** the table totals as built; "The PivotTable doesn't total Revenue yet.", "The table is right. Now pick the answer it shows." and "<answer> isn't the highest." before it passes.
7. Open a format-to-match, pivot or chart-build exercise on a phone.
   **Expect:** a message says it needs a computer with a keyboard and offers the unit's other exercises; nothing is recorded.

**Done when:** Every hands-on format a launch exercise uses checks the end result, accepts any method that reaches it, and tells the learner exactly what still differs.

**By hand only**

- Comparing each format against the playground references by eye on a computer.

**Automated by**

- `e2e: web/fmt-fix.spec.ts › FMT-FIX-01 to FMT-FIX-06`
- `e2e: web/fmt-challenge.spec.ts › FMT-CHALLENGE-01 to FMT-CHALLENGE-07`
- `e2e: web/fmt-format.spec.ts › FMT-FORMAT-01 to FMT-FORMAT-08`
- `e2e: web/fmt-clean.spec.ts › FMT-CLEAN-01 to FMT-CLEAN-06`
- `e2e: web/fmt-chart.spec.ts › FMT-CHART-01 to FMT-CHART-07`
- `e2e: web/fmt-pivot.spec.ts › FMT-PIVOT-01 to FMT-PIVOT-09`
- `e2e: web/app-phone.spec.ts › APP-PHONE-05` (pending on the launch catalogue)
- `e2e: web/grid-fit.spec.ts › GRID-FIT-03`, `e2e: web/grid-fbar.spec.ts › GRID-FBAR-04`
- `unit: packages/exercises/src/formats/tests/hands.test.ts`

**To automate**

- Nothing beyond turning on APP-PHONE-05 once a desktop-only exercise is in the catalogue.

**Depends on:** Nothing

### Drills, task runs, cases and exam tasks

**Covers:** Shortcut drills (weakest first, Mac and Windows combos, wrong combos, skipping, stats, no browser-reserved keys), timed task runs (timer on the first key, splits, the mouse-free chip, personal bests in `cellwise.runs.v1`), cases at the end of a unit (intro, countdown clock, mixed formats, never failed by time) and exam tasks with the small ribbon (FMT-DRILL, FMT-RUN, FMT-CASE, FMT-EXAMTASK)
**Before you start:** A computer with a physical keyboard, on a Mac and on Windows

**Where to test**

- **Local:** `pnpm dev`. Open each sample at http://localhost:8142/dev/formats/<format>, and through real exercises once M4 lands.
- **Production:** Not deployed yet. Once it is, an exercise of each format in the production app.

**Not built yet:** the grid tools GRID-KEYS-20 waits on (Ctrl+Shift+L for filters), and drill and run exercises in the catalogue (the Keyboard unit, M5). Drills and runs are desktop only. Drill history is saved on every answer.

**QA steps**

1. Open a drill with some drill history stored, then press the right combo, a wrong one, a plain letter and Skip.
   **Expect:** the most-missed shortcuts come first; the right combo counts with "You pressed Ctrl+D"; a wrong one says what you pressed and what it should be, and the card comes back soon; a letter is ignored; Skip moves the card to the end.
2. Finish the drill, on Windows and then on a Mac.
   **Expect:** it passes with reps, misses, best and average per shortcut; the Mac run expects Cmd combos and shows Mac labels.
3. Look through every drill's shortcut list.
   **Expect:** none asks for a combo the browser reserves (such as Ctrl+W) or a key the grid doesn't handle.
4. Open a task run, press the first key, finish each task by keyboard, then click a cell with the mouse on another run.
   **Expect:** the timer starts on the first key; each split shows its difference from the best; the mouse-free chip changes once the mouse is used.
5. Finish a run faster than your best, then slower.
   **Expect:** "New personal best: Xs" and the new best stored, then "Run complete: Xs".
6. Open a case and let the clock run down to under a minute and then to zero.
   **Expect:** the intro shows the rules and the mix of formats; the clock counts down, turns to its warning state under a minute and stops at 0:00, and the case can still be finished.
7. Finish the case.
   **Expect:** it earns its badge like any exercise, with time and hints shown.
8. On an exam task, apply Currency from the ribbon, total a range without a function, use the wrong cell, then format as a table, insert a chart and freeze panes.
   **Expect:** currency passes live; the plain-addition total doesn't pass because the task asks for a function; the wrong cell is marked with its reason; the table, chart and frozen-panes checks pass.

**Done when:** A learner can practise real shortcuts, race their own best, and finish a unit's case or an exam-style task, on a Mac or on Windows.

**By hand only**

- Drills on a real Windows keyboard and a real Mac keyboard, for combos the OS takes before the browser.

**Automated by**

- `e2e: web/fmt-drill.spec.ts › FMT-DRILL-01 to FMT-DRILL-08`
- `e2e: web/fmt-run.spec.ts › FMT-RUN-01 to FMT-RUN-06`
- `e2e: web/fmt-case.spec.ts › FMT-CASE-01 to FMT-CASE-06` (FMT-CASE-06 pending on APP-DONE)
- `e2e: web/fmt-examtask.spec.ts › FMT-EXAMTASK-01 to FMT-EXAMTASK-06`
- `e2e: web/grid-keys.spec.ts › GRID-KEYS-20` (pending on GRID-TOOLS)
- `unit: packages/exercises/src/formats/tests/runs.test.ts`

**To automate**

- Nothing beyond turning on GRID-KEYS-20 with the grid tools.

**Depends on:** Hints, and Mac or Windows keys

## 4. The sheet

The sheet behaves like Excel where a learner expects it to: selecting, typing, pointing to build formulas, the keys they already know, and the functions the launch units teach, with the same results Excel gives.

**Walk:** On the grid harness's `orders` fixture, select a range and read the status bar, write a formula by pointing, cycle `$` with F4 or Cmd+T, fill it down, copy and paste it, undo and redo. On `two-sheets`, reference the other sheet; on `spill`, write `=SEQUENCE(5)` and sum it with `A2#`.

### Selecting, typing and pointing in the sheet

**Covers:** Headers, values, number formats, error values, locked cells, numbers stored as text, overflowing text, circular references, manual calculation and F9, seeded random values; click, shift-click, drag and header selection with the status bar; typing, committing, cancelling, F2 or Ctrl+U, double-click; point mode with coloured references and `$` cycling; the formula bar and name box; sizing to the free space (GRID-RENDER, GRID-SELECT, GRID-EDIT, GRID-POINT, GRID-FBAR, GRID-FIT)
**Before you start:** Chrome, Safari and Firefox on a computer; a phone

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142/dev/grid?fixture=orders. The other fixtures are `budget`, `blank`, `locked`, `two-sheets`, `spill` and `formats`.
- **Production:** Not deployed yet. The harness is left out of production builds, so production steps run inside an exercise once the exercise page is live.

**QA steps**

1. Open `orders`, then `formats`.
   **Expect:** column letters and row numbers, numbers right-aligned; currency `$1,240.00`, percent `62%`, thousands separators and the date `20 Nov 2026`.
2. Read cells with each error value, a number stored as text, and long text beside an empty and a filled cell.
   **Expect:** errors in the error style; the text number left-aligned with its marker; the text spills into the empty neighbour and is clipped by a filled one.
3. On `locked`, type into the locked cell.
   **Expect:** nothing changes and the sheet shakes.
4. Enter `=A1+1` in A1, and a loop across two cells.
   **Expect:** a circular reference warning naming the cells, which show 0 as Excel does.
5. Switch calculation to manual, change an input, then press F9.
   **Expect:** dependents keep their old values and the status bar says Calculate, until F9 updates them.
6. Click B2, shift-click D5, drag a range, click a column header and a row header, and select several numbers.
   **Expect:** the name box and headers follow each selection; the status bar shows Average, Count and Sum for several numbers and nothing for one cell.
7. Type "42" and press Enter; commit with Tab, Shift+Tab and Shift+Enter; type and press Escape; open a formula with F2 (Windows), Ctrl+U (Mac) and a double-click.
   **Expect:** the cursor moves down, right, left and up; Escape keeps the old value; the editor opens with the caret at the end.
8. Type `=sum(b2:b5` and press Enter; click another cell and then outside the grid while editing.
   **Expect:** it's stored as `=SUM(B2:B5)`; both clicks commit the edit.
9. Type `=`, click B2, type `+`, drag C2 to C5, shift-click to extend, press F4 (Windows) or Cmd+T (Mac).
   **Expect:** `=B2+C2:C5` with coloured boxes matching the formula bar; the last reference becomes a range; `$` cycles through `$B$2`, `B$2`, `$B2`, `B2`.
10. Type `D7`, a range and an unknown name into the name box.
    **Expect:** the cursor jumps and scrolls to D7, the range is selected, and the unknown name shows a message and changes nothing.
11. Resize the window, and on a phone tap a cell and then another with the range control.
    **Expect:** the sheet follows the free space without the page scrolling; the phone selects the range.

**Done when:** A learner who knows Excel can select, type and build formulas in the sheet the way they do in Excel, in every supported browser.

**By hand only**

- Checking against desktop Excel side by side for anything that feels different, such as caret placement and when an edit commits.

**Automated by**

- `e2e: web/grid-render.spec.ts › GRID-RENDER-01 to GRID-RENDER-09`
- `e2e: web/grid-select.spec.ts › GRID-SELECT-01 to GRID-SELECT-07`
- `e2e: web/grid-edit.spec.ts › GRID-EDIT-01 to GRID-EDIT-09`
- `e2e: web/grid-point.spec.ts › GRID-POINT-01 to GRID-POINT-06`
- `e2e: web/grid-fbar.spec.ts › GRID-FBAR-01 to GRID-FBAR-06`
- `e2e: web/grid-fit.spec.ts › GRID-FIT-01 to GRID-FIT-04`
- `unit: packages/grid/src/model/model.test.ts`, `unit: packages/grid/src/model/engine.test.ts`

**To automate**

- The grid inside the real exercise page, which the APP-EXERCISE journeys cover once it's live.

**Depends on:** Nothing

### Excel keys, fill, copy and paste, and undo

**Covers:** Arrow keys and jumps to the edge, selecting to the edge and the current region, Home, End, PageUp and PageDown, row and column selection, format shortcuts, today's date, AutoSum, copy, cut and paste with references shifting, pasting plain text, undo and redo up to 50 steps, revealing the active cell; fill down, fill right and Ctrl+Enter into a selection, across locked cells and with formats (GRID-KEYS, GRID-FILL)
**Before you start:** A Mac and a Windows or Linux machine, each with a physical keyboard

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142/dev/grid?fixture=orders (or `budget` and `locked`).
- **Production:** Not deployed yet. Once it is, inside an exercise in the production app.

**QA steps**

1. Use the arrows, jump to the edge of a filled column, and select to the edge from E2.
   **Expect:** the cursor stops at the sheet's edges, jumps block by block, and selects E2 to the last filled row.
2. Press Home, then the go-to-A1 key, then the last-used-cell key; PageDown, PageUp and Alt+PageDown.
   **Expect:** start of the row, A1, the last used cell; a screen down, up and right.
3. Press Shift+Space and Control+Space, and select the current region inside the table.
   **Expect:** the row, the column, then the region.
4. Apply bold, currency, percent and number with their shortcuts, enter today's date, and press AutoSum under a column of numbers.
   **Expect:** each format applies; the date is written as a date; the editor opens with `=SUM(<range above>)`.
5. Copy E2 (`=C2*D2`) and paste into E5; cut B2:B4 and paste at F2; paste plain text with tabs and new lines copied from outside.
   **Expect:** E5 reads `=C5*D5` and the marching border stays until Escape; the cut moves the values and formulas that pointed at them follow; the text fills a block with numbers as numbers.
6. Paste onto a range with a locked cell.
   **Expect:** the locked cell is skipped and the sheet shakes.
7. Undo an edit, a fill and a clear, then redo with Ctrl+Y (Windows) or Cmd+Shift+Z (Mac), then make a new edit.
   **Expect:** each undoes in turn; redo brings the change back; the new edit clears the redo list.
8. Put `=C2*D2` in E2, select E2:E10 and fill down; fill a formula with `$G$1`; fill right; type into a selection with Ctrl+Enter; fill across a locked cell and from a formatted cell.
   **Expect:** shifted formulas with correct values and a fill flash; the absolute reference stays; Ctrl+Enter fills every selected cell; the locked cell is skipped; targets take the source format.
9. Scroll away and press the reveal-active-cell key.
   **Expect:** the active cell scrolls to the centre.

**Done when:** The keys a learner uses in Excel do the same thing in the sheet, on a Mac and on Windows, and every change can be undone.

**By hand only**

- Real clipboard paste from Excel and from a web page in Safari and Firefox, which handle clipboard permission differently.
- Keys the operating system takes before the browser on each platform.

**Automated by**

- `e2e: web/grid-keys.spec.ts › GRID-KEYS-01 to GRID-KEYS-19`
- `e2e: web/grid-fill.spec.ts › GRID-FILL-01 to GRID-FILL-06`
- `unit: packages/grid/src/model/model.test.ts`

**To automate**

- GRID-KEYS-20 (no drill asks for a key the grid doesn't handle), which turns on with drills.

**Depends on:** Nothing

### The formula engine: functions, spill, names and sheets

**Covers:** `packages/engine` (the launch function list, coercion, errors, dates on a fixed clock, seeded random values, names, tables and 3-D references, row and column edits) checked against the Excel conformance tables; several sheets with cross-sheet references and `#REF!`; spilled arrays, `#SPILL!` and the `A2#` reference (GRID-SHEETS, GRID-SPILL, `engine-spike.md`)
**Before you start:** Desktop Excel (Microsoft 365) for the cases that still need confirming

**Where to test**

- **Local:** `pnpm test` for the engine and its tables; `pnpm dev`, then http://localhost:8142/dev/grid?fixture=two-sheets and `?fixture=spill`.
- **Production:** Not deployed yet. Once it is, inside exercises in the production app.

**QA steps**

1. Run `pnpm test` and read the conformance run.
   **Expect:** every confirmed case passes except those on `KNOWN_FAILURES` in `conformance/engine.test.ts`, which today holds one (`spill-08`, a reference to a blocked spill).
2. Open `two-sheets` and click the second tab.
   **Expect:** sheet tabs show with the active one marked, and the name box keeps working on the other sheet.
3. On Sheet1, enter `=Prices!B2*2`, then point to a cell on the other sheet while editing, then change the source.
   **Expect:** the value uses the other sheet, pointing inserts `Prices!B2`, and the dependent formula updates.
4. Reference a sheet that doesn't exist.
   **Expect:** `#REF!`.
5. On `spill`, enter `=SEQUENCE(5)` in A2, select a spilled cell, then put a value in A4.
   **Expect:** A2:A6 fill with a spill border and only A2 holds the formula; the formula bar shows it greyed; A2 shows `#SPILL!` once A4 is filled.
6. Enter `=SUM(A2#)` and change the size of the spill; type into a spilled cell.
   **Expect:** the sum follows the spill's size; typing into it makes the source show `#SPILL!`.
7. Pick ten launch-unit formulas at random from the tables and enter them in desktop Excel and in the grid.
   **Expect:** the same result in both.

**Done when:** Every function a launch exercise uses returns what Excel returns, and the cases that disagree are listed, small and shrinking.

**By hand only**

- Confirming the 28 cases marked `confidence: "check"` in desktop Excel, which came from reading the documentation.
- Spot checks against desktop Excel for formulas written in new exercises.

**Automated by**

- `unit: packages/engine/conformance/engine.test.ts › our engine on the conformance tables`
- `unit: packages/engine/conformance/conformance.test.ts › the conformance tables`
- `unit: packages/engine/src/functions.test.ts`, `parser.test.ts`, `workbook.test.ts`, `format.test.ts`, `formula-text.test.ts`, `groupby.test.ts`
- `e2e: web/grid-sheets.spec.ts › GRID-SHEETS-01 to GRID-SHEETS-06`
- `e2e: web/grid-spill.spec.ts › GRID-SPILL-01 to GRID-SPILL-05`

**To automate**

- A check in `check:content` that every function an exercise uses has at least one conformance case.

**Depends on:** Nothing

### Tables, conditional formatting and sheet tools

**Covers:** Format as table with banding, filter buttons, structured references, calculated columns and growing tables; conditional formatting (highlight rules, colour scales, data bars, formula rules); freeze panes, find and replace, Go To Special, remove duplicates, text to columns, sort and filter, notes, checkbox cells and print preview; and the checks exercises run on them: validation, sort and filter state, names, protection, page setup, tables, rules, notes and frozen panes (GRID-TABLES, GRID-CONDFMT, GRID-TOOLS, FMT-SHEETCHECKS)
**Before you start:** Desktop Excel beside you for comparison

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142/dev/grid?fixture=orders for the grid features, and the sheet-checks sample at `/dev/formats/sheet-checks` for the checks once it exists.
- **Production:** Not deployed yet. Once it is, the Tables, Conditional formatting, Data tools and Workbook setup and printing units in the production app.

**Not built yet:** these grid features (M2, still to do) and the sample that plays their checks. The checks themselves are built in `packages/exercises/src/checks` with unit tests. The engine resolves tables and structured references, but the grid doesn't draw tables, rules or the tools yet, the grid harness has no ribbon or dialogs, and there's no `sheet-checks` sample on the format harness. The Tables, Conditional formatting, Data tools and Workbook setup and printing units depend on them (`catalog-review.md` section 5).

**QA steps**

1. Select a range with headers and format it as a table; add `=[@Price]*[@Qty]` in a new column; sum a column with `=SUM(Table1[Total])`; type in the row under the table.
   **Expect:** a header row, banding, filter buttons and a name such as `Table1`; the formula fills the column; the sum follows the table as it grows, and calculated columns fill the new row.
2. Add a "greater than 100" rule, change a value across it, add a colour scale and data bars, and a formula rule such as `=$C2="Late"`.
   **Expect:** fills follow values at once; scales and bars run from the range's minimum to maximum; whole rows highlight where the formula is true.
3. Freeze panes at B2 and scroll; find and replace "N." with "North"; use Go To Special, Blanks.
   **Expect:** row 1 and column A stay put; every match changes with a count; only blanks are selected.
4. Remove duplicates, split "Last, First" with text to columns, sort from the ribbon and filter from a header button.
   **Expect:** a message with how many were removed and remain; two columns; rows reorder; filtered rows hide and the row numbers show the gap.
5. Add a note, click a checkbox cell, and open print preview after setting orientation and print area.
   **Expect:** a corner marker and the note on hover or select; the checkbox toggles TRUE and FALSE and formulas follow; the preview shows the print area in that orientation.
6. In samples, add a list validation rule, sort by two columns, filter one column, define and use a name, protect a sheet with inputs unlocked, set page setup, format and name a table, add a rule, remove duplicates, split a column, add a note and freeze the top row and first column.
   **Expect:** each check passes whichever method you use; values outside the list are refused; hidden rows don't count in visible totals; editing a locked cell shows the locked message.

**Done when:** Every grid feature the launch units teach works in the sheet, and its check passes for any method a learner uses in Excel.

**By hand only**

- Comparing each tool's dialog and result against desktop Excel.

**Automated by**

- `e2e: web/grid-tables.spec.ts › GRID-TABLES-01 to GRID-TABLES-04` (pending)
- `e2e: web/grid-condfmt.spec.ts › GRID-CONDFMT-01 to GRID-CONDFMT-04` (pending)
- `e2e: web/grid-tools.spec.ts › GRID-TOOLS-01 to GRID-TOOLS-09` (pending)
- `e2e: web/fmt-sheetchecks.spec.ts › FMT-SHEETCHECKS-01 to FMT-SHEETCHECKS-12` (pending)
- `unit: packages/exercises/src/checks/validation.test.ts`, `unit: packages/exercises/src/checks/sheet-state.test.ts`

**To automate**

- Turning on the four surfaces once the grid tools and the sample exist.

**Depends on:** Nothing

## 5. Badges and profile

Finishing an exercise earns its postmark, finishing a unit or course earns its stamp, and a learner can see every badge they hold and keep them for good.

**Walk:** Finish the last exercise of a unit and read the completion moment, open Badges and filter the wall, open the profile and its pinned badges, then do an earned exercise again and check the postmark date didn't change.

### Earning a badge: the completion moment and postmark

**Covers:** The completion moment (postmark at 140px dated today, the burst, time, hints, unit progress, Next exercise, unit and course badges, Done again), the badge count and Continue after finishing, reduced motion; the postmark art at every size, earned and not yet, unit and course stamps, accessible names and dates (APP-DONE, APP-POSTMARK)
**Before you start:** A fresh browser, and one with every exercise of a unit done but its last

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142 and finish an exercise. `.scratchpad/badges/` (through `pnpm scratchpad` on 8146) shows the approved art.
- **Production:** Not deployed yet. Once it is, the production app.

**Not built yet:** the launch content the course badge moment and the persona journeys need (M5). The completion moment and the postmark builders in `packages/badges` are built.

**QA steps**

1. In a fresh browser, finish an exercise without hints.
   **Expect:** "Badge earned" with the postmark dated today and a burst, "This badge is now on your profile. You didn't need a hint.", the time as m:ss, "0 hints" and "1/N in <Unit>".
2. Read the footer and press Next exercise.
   **Expect:** "Next in <Unit>: <title> Or pick anything else from the library." and the next exercise not done opens.
3. Finish the last exercise of a unit, then the one that completes a course.
   **Expect:** "Unit badge earned: <Unit>" with "Back to the unit"; the course badge for each course just completed.
4. Do an earned exercise again.
   **Expect:** "Done again", "You already had this badge. Doing it again keeps it fresh.", no burst, and the first date kept.
5. Check the top bar and the library after finishing.
   **Expect:** the badge count is up by one and the exercise has left Continue.
6. With reduced motion on, finish an exercise.
   **Expect:** no burst or stamp motion, and the badge still appears.
7. Look at exercise badges at 140, 96, 64, 40 and 22 px, earned and not yet, and at unit and course stamps.
   **Expect:** at 96px and up the unit name runs along the top and the date along the bottom with three waves; 40 to 95px has waves and no text; under 40px only the icon and ring; not yet is a dashed grey circle; a unit stamp has a single frame and a course stamp a double frame.
8. Read each badge with a screen reader, including one earned on 3 November.
   **Expect:** "<Title> badge, earned 3 Nov 2026" or "<Title> badge, not yet earned", with the date printed as "3 Nov".

**Done when:** Every finished exercise ends in a badge moment that's correct for what was just earned, and every badge draws as the approved postmark at every size.

**By hand only**

- Comparing the art at each size against `.scratchpad/badges/`.

**Automated by**

- `e2e: web/app-done.spec.ts › APP-DONE-01 to APP-DONE-09` (pending: APP-DONE-06 needs a course to complete)
- `e2e: web/app-postmark.spec.ts › APP-POSTMARK-01 to APP-POSTMARK-07` (pending: three journeys need personas from the launch catalogue)
- `e2e: visual/vis-badges.spec.ts › VIS-BADGES-01` (pending)
- `e2e: visual/vis-app.spec.ts › VIS-APP-03` (pending)

**To automate**

- Unit tests for the badge builder in `packages/badges` once it's ported.

**Depends on:** The exercise page: steps, live checks and starting over

### The badges page, the profile and badges that last

**Covers:** `/badges` (tallies, recently earned, course and unit rows, the wall with All, Earned and Not yet), `/profile` (counts, Pinned, By unit, recent badges, handle and joined date), and the rules that badges never expire: a unit badge stays when content adds an exercise, a retired exercise keeps its badge, and changed content opens at step 1 (APP-BADGES, APP-PROFILE, API-BADGES, API-PROGRESS)
**Before you start:** A fresh browser, one with some badges, and one with every badge

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`. Open http://localhost:8142/badges and http://localhost:8142/profile.
- **Production:** Not deployed yet. Once it is, the production app.

**Not built yet:** the launch content the persona journeys need (M5), and the retired-exercise page (step 7, APP-NOTFOUND-04). The badges page, the profile and `/api/v1/badges` are built.

**QA steps**

1. In a fresh browser, open `/badges`.
   **Expect:** tallies `0/N` exercise, `0/15` unit and `0/N` course, and an empty recently-earned section that points to the library.
2. With some badges, read recently earned and click one; read the course and unit rows and click one.
   **Expect:** up to eight recent badges with title and when, each opening its exercise; rows show `k/t` with earned ones in colour; each opens its course or unit.
3. Use the wall's All, Earned and Not yet, then Not yet with every badge earned; click a wall badge.
   **Expect:** grouped by unit, units with nothing to show left out; with everything earned the wall says so; the badge opens its exercise.
4. Open `/profile` on a fresh account and on one with badges.
   **Expect:** initials, the account's name and the three counts; Pinned shows up to six (completed courses, then units, then recent badges), or a line pointing to the library when fresh; By unit and up to eight recent badges.
5. Signed in, read the profile header.
   **Expect:** "@handle. Joined <date>."
6. With a unit complete, add an exercise to it in content and reload.
   **Expect:** the unit badge stays earned and the new exercise shows as not yet.
7. Retire an exercise you've earned, then change the content of one you've started.
   **Expect:** the retired badge is kept and marked retired, its page says it was retired and links to the unit; the changed one opens on the new content at step 1 and stays started.

**Done when:** A learner sees every badge they've earned in one place, and no content change ever takes one away.

**Automated by**

- `e2e: web/app-badges.spec.ts › APP-BADGES-01 to APP-BADGES-08` (pending on the launch catalogue)
- `e2e: web/app-profile.spec.ts › APP-PROFILE-01 to APP-PROFILE-07` (pending on the launch catalogue)
- `e2e: api/api-badges.spec.ts › API-BADGES-01 to API-BADGES-04` (pending: API-BADGES-01 earns the starter course)
- `e2e: api/api-progress.spec.ts › API-PROGRESS-01 to API-PROGRESS-05 and API-PROGRESS-07`
- `e2e: web/app-notfound.spec.ts › APP-NOTFOUND-04` (pending)

**To automate**

- A unit test that badges are derived the same way in the app and the API from the same completions.

**Depends on:** Earning a badge: the completion moment and postmark

## 6. Plans and billing

A learner uses the free tier without a card, sees Pro exercises labelled rather than hidden, starts a 14-day trial or pays for Pro, and keeps every badge whatever happens to the plan.

**Walk:** Signed in on Free, open a locked exercise and start the trial from the upgrade dialog, then upgrade to yearly Pro through Checkout in test mode, open Manage billing and cancel, and check that badges stay and Pro exercises go read-only once the period ends.

### Free and Pro: what's open and what's labelled

**Covers:** The free tier (the Excel starter course and the first exercise of every unit), locks with a Pro label, the upgrade dialog, a locked exercise opened directly (task and sheet read-only), signed out treated as Free, counts and course badges on Free, the reference fully open, and the API refusing Pro exercises (BILL-GATE, API-CONTENT-04)
**Before you start:** A Free account and a Pro account

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`. Set the plan on a test account with `pnpm db:studio` until Checkout works.
- **Production:** Not deployed yet. Once it is, throwaway accounts on each plan.

**Not built yet:** nothing in this ticket.

**QA steps**

1. On Free, open the Excel starter units and any other unit.
   **Expect:** every starter exercise is open; elsewhere exercise 1 is open and the rest show a lock with a Pro label, still listed.
2. Click a locked exercise.
   **Expect:** the upgrade dialog says what Pro includes, with Try Pro free for 14 days and Upgrade.
3. Open a locked exercise's address directly.
   **Expect:** the task and sheet show read-only with an upgrade prompt, and no checks run.
4. Request the same exercise from the API as Free.
   **Expect:** 403 `{ "error": "plan_required" }`.
5. Read the library, unit cards and a course that has Pro exercises.
   **Expect:** counts still include every exercise; the course badge shows as reachable with Pro, never as earned.
6. On a new account, then on Pro, look through the library.
   **Expect:** the new account matches Free; Pro has no locks anywhere.
7. On Free, open the function reference.
   **Expect:** fully open.

**Done when:** A free learner can do everything the pricing page says is free, sees exactly what Pro adds, and can't reach a Pro exercise's checks by any route.

**Automated by**

- `e2e: web/bill-gate.spec.ts › BILL-GATE-01 to BILL-GATE-10`
- `e2e: api/api-content.spec.ts › API-CONTENT-04`

**To automate**

- Nothing.

**Depends on:** Sign-in with email or Google, and signing out

### The trial, Checkout and Manage billing

**Covers:** Try Pro free for 14 days (once per account), the trial banner and days left, Upgrade to monthly ($12) or yearly ($9 a month billed yearly) through Stripe Checkout, the `/billing` return page (success, cancelled, confirming), Manage billing through the customer portal, webhooks that set the plan, events for other products on the shared Stripe account, and the API's checkout, portal and trial endpoints (BILL-TRIAL, BILL-CHECKOUT, BILL-PORTAL, BILL-WEBHOOK, API-BILLING)
**Before you start:** A Free account that has never trialled; Stripe test mode and the Stripe CLI for forwarding webhooks

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev`, with Stripe test keys in `.env` once M7 adds them and `stripe listen` forwarding to `/api/v1/billing/webhook`.
- **Production:** Not deployed yet. Once it is, Stripe test mode on staging, then one real purchase on production that you refund.

**Not built yet:** the live Stripe keys and products under GalleoApp, Inc.'s account (`cellwise_` namespace), which wait on Naib before M7 goes live. Checkout, the portal, the trial and the webhook are built and run against the Stripe stand-in.

**QA steps**

1. On Free, press Try Pro free for 14 days.
   **Expect:** the trial starts, the banner and settings say 14 days left, and Pro exercises open.
2. Move the clock on 13 days, then let the trial end without paying.
   **Expect:** "1 day left", then back to Free with every badge kept.
3. Look for the trial again on the same account, then open `/billing?start=trial` signed out.
   **Expect:** it isn't offered again; signed out goes to sign-in first, and the trial starts once a new account is signed in.
4. Upgrade, choose yearly and continue, then complete Checkout.
   **Expect:** Checkout shows the yearly price; you land on `/billing` with a success message, and once the webhook arrives the plan shows Pro and Pro exercises open.
5. Return to the app before the webhook arrives, then cancel Checkout on another try.
   **Expect:** `/billing` says payment is confirming and updates when the plan changes; cancelling lands on `/billing` with a cancelled message, still Free.
6. Upgrade during a trial, then open the upgrade dialog as Pro.
   **Expect:** Pro starts and the banner goes; the dialog says you're on Pro and offers Manage billing.
7. Press Manage billing as Pro, and look for it on Free with no Stripe customer.
   **Expect:** the portal opens for this customer and returns to `/billing`; on Free it isn't shown.
8. Send a webhook with a bad signature, the same event twice, an event without `cellwise_` metadata, and events out of order.
   **Expect:** 400 and nothing changes; the second copy does nothing; the other product's event is accepted and ignored; the latest subscription state wins.

**Done when:** A learner can try Pro once, pay monthly or yearly, and manage or cancel it, and the plan in Cellwise always matches Stripe.

**By hand only**

- Real Checkout and portal pages with GalleoApp's branding, and one real purchase and refund on production.

**Automated by**

- `e2e: web/bill-trial.spec.ts › BILL-TRIAL-01 to BILL-TRIAL-06`
- `e2e: web/bill-checkout.spec.ts › BILL-CHECKOUT-01 to BILL-CHECKOUT-06`
- `e2e: web/bill-portal.spec.ts › BILL-PORTAL-01 and BILL-PORTAL-02`
- `e2e: api/bill-webhook.spec.ts › BILL-WEBHOOK-01 to BILL-WEBHOOK-03, BILL-WEBHOOK-05 and BILL-WEBHOOK-06`
- `e2e: api/api-billing.spec.ts › API-BILLING-01 to API-BILLING-04`
- `e2e: api/api-content.spec.ts › API-CONTENT-05`

**To automate**

- The Stripe stand-in the journeys rely on, built with M7.

**Depends on:** Free and Pro: what's open and what's labelled

### When Pro ends: cancelled, lapsed and failed payments

**Covers:** Cancelling in the portal (Pro until the period end), past-due payments, the subscription ending, badges kept on badges, profile and public profile, finished and unfinished Pro exercises going read-only, started Pro exercises leaving Continue (BILL-LAPSE, BILL-PORTAL-03, BILL-WEBHOOK-04)
**Before you start:** A Pro account in Stripe test mode with some Pro badges and a started Pro exercise; Stripe test clocks

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, `pnpm demo:seed`, then `pnpm dev` with Stripe test keys and `stripe listen`. Use a test clock to move the subscription past its period end.
- **Production:** Not deployed yet. Once it is, the real purchase from "The trial, Checkout and Manage billing", cancelled and refunded.

**Not built yet:** nothing in this ticket; it runs against the Stripe stand-in until the live keys are in.

**QA steps**

1. Cancel in the portal.
   **Expect:** the plan shows Pro until the period end date.
2. Make a renewal fail, then succeed.
   **Expect:** Pro stays while past due and carries on once paid.
3. Move the test clock past the period end of a cancelled subscription.
   **Expect:** the plan becomes Free.
4. On the lapsed account, open Badges, the profile and the public profile.
   **Expect:** every badge is still there, Pro ones included.
5. Open a finished Pro exercise and an unfinished one.
   **Expect:** both show read-only with an upgrade link; the finished one shows its badge as earned; nothing can be checked.
6. Read Continue on the library.
   **Expect:** the started Pro exercise has left it.
7. Read the pricing page's answer to "What happens to my badges if I stop paying?".
   **Expect:** it matches what you just saw.

**Done when:** However Pro ends, a learner keeps every badge, can see what they did, and is told plainly how to get Pro exercises back.

**By hand only**

- Stripe's own failed-payment emails, if they're turned on.

**Automated by**

- `e2e: web/bill-lapse.spec.ts › BILL-LAPSE-01 to BILL-LAPSE-04`
- `e2e: web/bill-portal.spec.ts › BILL-PORTAL-03`
- `e2e: api/bill-webhook.spec.ts › BILL-WEBHOOK-04`

**To automate**

- Nothing beyond turning the journeys on.

**Depends on:** The trial, Checkout and Manage billing

## 7. Marketing site

A visitor understands what Cellwise is from the home page, tries a real exercise without signing up, sees every unit and the prices, and lands on the right screen in the app from any link.

**Walk:** Open the home page, hover and drag across the hero sheet, watch the app preview run its tour, solve the try-it exercise and press Keep going, then go back, open a unit page from the units list, switch the pricing page between Monthly and Yearly, and read the privacy policy.

### Home page: hero sheet, app preview and How it works

**Covers:** The home page in the Green design: brand, title and self-hosted fonts, the nav (inverted over the green band, its scrolled border, the phone menu), the hero band with the headline in merged cells, the hero sheet (hover cell, drag selection, merged cells, pausing when hidden), the app preview running the tour, the How it works bento, the closing band and the footer (SITE-SKELETON, SITE-NAV, SITE-HERO, SITE-HEROSHEET, SITE-PREVIEW, SITE-BENTO, SITE-CLOSE, SITE-FOOTER)
**Before you start:** A desktop browser and a phone

**Where to test**

- **Local:** `pnpm dev`. Open the site at http://localhost:8144. The approved reference is `.scratchpad/site/index.html` with the Green background, through `pnpm scratchpad`.
- **Production:** Not deployed yet. Once it is, the production site.

**Not built yet:** most of the page (M7). Built today: the brand, title, fonts and tokens; the nav with How it works, Exercises, Pricing, Log in and Start for free; the hero headline, line and an empty preview window; and the footer with every column. Still to build: the hero sheet script, the preview iframe and tour, the bento, the closing band's contents, the phone menu and the inverted nav. The `#features`, `#try`, `#units` and `#pricing` sections are empty.

**QA steps**

1. Open the home page and wait for fonts.
   **Expect:** the title contains "Cellwise"; one h1; Manrope and Roboto Mono load from the site itself with no request to Google Fonts; the primary colour is `#1f4d3a` on the paper background `#f5f7f1`.
2. Read the nav at the top, click each link, then scroll.
   **Expect:** white on green over the band; How it works, Exercises and Pricing scroll to their sections clear of the nav; past the band it turns dark on paper with its border.
3. Read the hero.
   **Expect:** "Excel practice in a real sheet, one short exercise at a time" with "real sheet" highlighted, and a line under it with the exercise count from content, both sitting in merged cells with no gridlines inside.
4. On a computer, move the pointer over the band, hover the headline, drag a selection and drag across the headline; click a link; resize; scroll the hero away.
   **Expect:** the cell under the pointer and its name highlight; the headline highlights as merged; a selection tag reads like "C3:F6 Count 16" and grows to cover the merged cell; links don't start a selection; the canvas redraws to match the text; drawing pauses when hidden.
5. Watch the app preview, tab through the page, and turn on reduced motion.
   **Expect:** the tour runs library, a unit, an exercise solved with `=SUMIF(A2:A8,"North",C2:C8)` and badges, then loops; the iframe can't take focus; reduced motion shows a still library screen; the tour never touches the visitor's own progress.
6. Read the bento and use its controls.
   **Expect:** seven cards as approved; the result check cycles inputs, Mac and Windows switch the combos, hints show three levels with the visitor's keys, and reduced motion stops the cycling on the final state.
7. Read the closing band and footer, and click every link.
   **Expect:** "Open any exercise and start" with Start for free and See pricing; the footer has its five columns, "© 2026 GalleoApp, Inc." and the line that Cellwise isn't made by or affiliated with Microsoft; every link resolves, with no `#` placeholders.
8. On a phone, open the home page and the nav menu.
   **Expect:** links fold into a menu that closes on Escape and on a link; no sideways scroll; the headline wraps inside its merged cells; the preview scales down or shows a still image.

**Done when:** The home page matches the approved design, says only what the product does on the day, and works with a mouse, a keyboard and a phone.

**By hand only**

- Comparing the page against `.scratchpad/site/index.html?bg=green` by eye on a computer and a phone.
- Reading every claim on the page against the product on the day.

**Automated by**

- `e2e: site/site-skeleton.spec.ts › SITE-SKELETON-01 to SITE-SKELETON-03`
- `e2e: cross/x-reachable.spec.ts › X-REACHABLE-01`
- `e2e: site/site-nav.spec.ts › SITE-NAV-01 to SITE-NAV-06` (pending)
- `e2e: site/site-hero.spec.ts › SITE-HERO-01 to SITE-HERO-04` (pending)
- `e2e: site/site-herosheet.spec.ts › SITE-HEROSHEET-01 to SITE-HEROSHEET-08` (pending)
- `e2e: site/site-preview.spec.ts › SITE-PREVIEW-01 to SITE-PREVIEW-07` (pending)
- `e2e: site/site-bento.spec.ts › SITE-BENTO-01 to SITE-BENTO-09` (pending)
- `e2e: site/site-close.spec.ts › SITE-CLOSE-01 and SITE-CLOSE-02` (pending)
- `e2e: site/site-footer.spec.ts › SITE-FOOTER-01 to SITE-FOOTER-04` (pending)
- `e2e: visual/vis-site.spec.ts › VIS-SITE-01` (pending)
- `unit: scripts/brand.test.ts`

**To automate**

- Turning on SITE-NAV and SITE-FOOTER as soon as their remaining parts land, since most of both is built.

**Depends on:** Nothing

### The try-it exercise and links into the app

**Covers:** The playable "Subtotal for one row" exercise on the home page (its live status for an empty cell, a typed number, a wrong formula, an unfinished formula and `#NAME?`, the pass with a badge and Keep going, keyboard and phone use, not saving), and every link from the site into the app: Start for free, Log in, footer course links, unit page links and Keep going (SITE-TRY, X-TRY-TO-APP, X-SITE-TO-APP)
**Before you start:** A desktop browser and a phone

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8144/#try; the site links to the app at http://localhost:8142.
- **Production:** Not deployed yet. Once it is, the production site and app.

**Not built yet:** the try-it (M7) and the app screens its links land on (M4 and M6). The `#try` section is empty. The nav, footer and closing band already link to the app's library, sign-in, course, badges and reference addresses, which render placeholders today.

**QA steps**

1. Read the try-it section.
   **Expect:** "Try one", "This is a real exercise", "Formulas, exercise 1", "Subtotal for one row" and the task, with D2 outlined; the status reads "D2 is empty. Select it and type = to start a formula."
2. Type 54 in D2, then `=B2+C2`, then `=B2*` with Enter, then `=B2*Price` and plain text.
   **Expect:** a message about typed numbers not following the price; "D2 shows $16.50. Multiply the price in B2 by the quantity in C2."; the formula isn't finished and nothing passes; `#NAME?` or the text shows with what D2 holds and how to fix it.
3. Type `=`, click B2, type `*`, click C2, press Enter, then edit D2 again.
   **Expect:** "Right: $54.00." with the earned badge, a burst and Keep going; editing again keeps it passed.
4. Reload after passing.
   **Expect:** the try-it starts fresh and the app's progress is untouched.
5. Solve it by keyboard only, then on a phone with the on-screen keyboard.
   **Expect:** both work.
6. Press Keep going and create an account.
   **Expect:** `/sign-up` with the exercise as its return path; once the account exists the same Formulas exercise opens, read-only with the upgrade link on Free.
7. Press Start for free in the nav and closing band, Log in, a footer course link and a unit page's exercise link.
   **Expect:** the app's sign-up, sign-in, then sign-in with that course or exercise as the return path (or the page itself when signed in).

**Done when:** A visitor can solve a real exercise on the home page and carry on in the app, and every site link lands on the screen it names.

**Automated by**

- `e2e: site/site-try.spec.ts › SITE-TRY-01 to SITE-TRY-11` (pending)
- `e2e: cross/x-try-to-app.spec.ts › X-TRY-TO-APP-01`
- `e2e: cross/x-site-to-app.spec.ts › X-SITE-TO-APP-01 to X-SITE-TO-APP-04`

**To automate**

- Nothing beyond turning the journeys on.

**Depends on:** The exercise page: steps, live checks and starting over

### Pricing, unit pages, legal pages and search

**Covers:** The units list on the home page, the plans and questions on the home page, `/pricing` with Monthly and Yearly, one page per unit at `/units/:unit` with free markers and JSON-LD, `/privacy`, `/terms` and `/cookies` with the cookie notice, titles, descriptions, canonical links, the sitemap and robots, Open Graph images, the site's 404, and the app's links back to pricing and legal pages (SITE-UNITS, SITE-PRICING, SITE-FAQ, SITE-PRICINGPAGE, SITE-UNITPAGE, SITE-LEGAL, SITE-SEO, SITE-OG, SITE-404, X-PRICING-TO-CHECKOUT, X-APP-TO-SITE)
**Before you start:** A desktop browser; a chat app for link previews

**Where to test**

- **Local:** `pnpm dev`, then http://localhost:8144/pricing and http://localhost:8144/units/formulas. For the sitemap, OG images and the real 404 status, `pnpm build`, then `pnpm --filter @cellwise/site preview`.
- **Production:** Not deployed yet. Once it is, the production site.

**Not built yet:** most of it (M7). Built today: `/privacy`, `/terms` and `/cookies` as one-line placeholders saying the policy will be published before the app opens, a 404 page, and the sitemap integration. Still to build: the units list, plans and questions, `/pricing`, the unit pages, real legal text, OG images and robots.

**QA steps**

1. Read the units list and click a row.
   **Expect:** "15 units, N exercises" with a row per unit (badge, name, blurb, count, minutes); the row opens `/units/<slug>`.
2. Read the home page plans and press each button.
   **Expect:** "Start free, upgrade when you want more", Free $0, Pro $9 "a month, billed yearly" highlighted and Teams $12 "a person a month", with counts from content; Free goes to the app, Pro to the trial, Teams to whatever launch decides.
3. Open the questions, by click and by Enter, and the footer's Questions link.
   **Expect:** four closed questions that open in place; the link scrolls to them clear of the nav.
4. Open `/pricing`, switch to Monthly and back, read the questions, and press Pro on Monthly.
   **Expect:** Yearly is on first; Monthly shows Pro $12 and Teams $15; the badges answer says they're kept and Pro exercises go read-only; Checkout opens on the monthly price after sign-in.
5. Open `/units/formulas`, click an exercise and the call to action, then open `/units/not-a-unit`.
   **Expect:** badge, name, blurb, minutes, the exercises with format and minutes and free ones marked, and its courses; the links open the app; the unknown unit gets the site's 404 with status 404, noindex and links home and to the app.
6. View the source of the home page, pricing and a unit page.
   **Expect:** a unique title and description, a canonical link and `lang="en"`; the unit page is server-rendered as "<Unit> exercises · Cellwise" with course JSON-LD.
7. Open `/sitemap-index.xml` and `/robots.txt` on the built site.
   **Expect:** home, pricing, every unit page and the legal pages on the site's own address, no app routes; robots allows the site and points to the sitemap (staging disallows everything).
8. Paste the home page, pricing and a unit page into a chat.
   **Expect:** each shows a title, description and a 1200x630 image under 300 KB; the unit page's image has its stamp and name.
9. Open each legal page, and the legal links in the app's account menu or settings and its upgrade dialog's See plans.
   **Expect:** each has a heading, a last-updated date and the company name; the privacy policy names the processors in use and explains deletion; the app links land on the site's pages; a cookie notice appears only if analytics sets non-essential cookies, and No stops them.

**Done when:** Every price and count on the site matches the product, every unit has a page search engines can read, and the legal pages are real and reviewed before launch.

**By hand only**

- Legal text reviewed by a lawyer, covering accounts, plans, the trial, refunds and deletion.
- Link previews in real chat apps.

**Automated by**

- `e2e: site/site-units.spec.ts › SITE-UNITS-01 and SITE-UNITS-02` (pending)
- `e2e: site/site-pricing.spec.ts › SITE-PRICING-01 to SITE-PRICING-03` (pending)
- `e2e: site/site-faq.spec.ts › SITE-FAQ-01 to SITE-FAQ-03` (pending)
- `e2e: site/site-pricingpage.spec.ts › SITE-PRICINGPAGE-01 to SITE-PRICINGPAGE-04` (pending)
- `e2e: site/site-unitpage.spec.ts › SITE-UNITPAGE-01 to SITE-UNITPAGE-06` (pending)
- `e2e: site/site-legal.spec.ts › SITE-LEGAL-01 to SITE-LEGAL-03` (pending)
- `e2e: site/site-seo.spec.ts › SITE-SEO-01 to SITE-SEO-03` (pending)
- `e2e: cross/site-seo.spec.ts › SITE-SEO-04` (pending)
- `e2e: site/site-og.spec.ts › SITE-OG-01 to SITE-OG-03` (pending)
- `e2e: site/site-404.spec.ts › SITE-404-01` (pending)
- `e2e: cross/x-pricing-to-checkout.spec.ts › X-PRICING-TO-CHECKOUT-01 and X-PRICING-TO-CHECKOUT-02`
- `e2e: cross/x-app-to-site.spec.ts › X-APP-TO-SITE-01 and X-APP-TO-SITE-02`
- `e2e: visual/vis-site.spec.ts › VIS-SITE-02` (pending)

**To automate**

- Turning on SITE-404 now: the page exists and only the surface flag is off.

**Depends on:** The trial, Checkout and Manage billing

## 8. Content quality

Every launch exercise can be finished with its reference solution, refuses a typed answer where it asks for a formula, has hints that help, and reads well, on a Mac and on Windows.

**Walk:** Pick one exercise from each launch unit at random, play it through as a learner without the reference solution, take every hint on one step, and read the copy aloud.

### The Formulas model unit and the content checker

**Covers:** The content schema in `packages/content`, `check:content` (re-runs each exercise's solution, confirms the check passes, confirms a typed answer fails, confirms every hint is reachable), and the Formulas unit written in full as the model every other unit copies (CONTENT-FORMULAS)
**Before you start:** Desktop Excel for checking the unit's answers

**Where to test**

- **Local:** `pnpm check` for the content checker; `pnpm dev`, then each Formulas exercise at http://localhost:8142/unit/formulas (or through the format harness before M4).
- **Production:** Not deployed yet. Once it is, the Formulas unit in the production app.

**Not built yet:** nothing in this ticket. The unit page and the completion moment are built; CONTENT-FORMULAS-03 waits on APP-DONE.

**QA steps**

1. Run `pnpm check`.
   **Expect:** `check:content` runs as part of it and passes.
2. Break one Formulas exercise's solution on purpose and run it again.
   **Expect:** the checker fails and names the exercise and step.
3. Make one step accept a typed value and run it again.
   **Expect:** the checker fails because a typed answer passed.
4. Play each Formulas exercise through with its reference solution.
   **Expect:** every step passes and the completion moment appears.
5. Play each one typing the expected values instead of formulas.
   **Expect:** steps that check formulas don't pass.
6. Take every hint on every step.
   **Expect:** each level shows and the last gives the answer.
7. Check each exercise's answers in desktop Excel.
   **Expect:** the same values.

**Done when:** The Formulas unit plays through cleanly, and the checker catches a broken solution, a check that passes typed values and an unreachable hint before they merge.

**By hand only**

- Reading the unit's copy against the voice file, and checking its answers in Excel.

**Automated by**

- `e2e: web/content-formulas.spec.ts › CONTENT-FORMULAS-01 to CONTENT-FORMULAS-03` (CONTENT-FORMULAS-03 pending on APP-DONE)
- `check: pnpm check:content`, `unit: packages/content/src/checker.test.ts`, `unit: packages/content/src/schema.test.ts`

**To automate**

- Steps 4 and 5 through the exercise page, with CONTENT-PLAYTHROUGH once M4 lands.

**Depends on:** Nothing

### Every launch unit, played through and read

**Covers:** The launch catalogue (15 units and 183 exercises in the order set by `catalog-review.md`, the launch courses, a case at the end of each unit where the review lists one, stable ids, formats, levels, minutes, unit colours and icons) and every exercise played through in the browser with its solution, with typed answers refused, every hint shown and keys labelled for Mac and Windows (CONTENT-CATALOG, CONTENT-PLAYTHROUGH)
**Before you start:** A Mac and a Windows machine; desktop Excel; a few hours per unit for reading

**Where to test**

- **Local:** `pnpm dev`. Play through each unit at http://localhost:8142/unit/<slug>.
- **Production:** Not deployed yet. M8 plans a played-through check of every exercise on staging, then the same on production.

**Not built yet:** the catalogue (M5). No unit except Formulas is planned before M5, which writes one unit per worker after M3 lands.

**QA steps**

1. Read the catalogue.
   **Expect:** 15 units in order: Grid basics, Formatting, Conditional formatting, Tables, Formulas, Everyday functions, Text, Dates and times, Lookups, Data tools, Dynamic arrays, PivotTables, Charts, Workbook setup and printing, Keyboard.
2. Count exercises per unit.
   **Expect:** 183 in total, matching `catalog-review.md` section 5.
3. Read the launch courses.
   **Expect:** Excel starter (free), Excel foundations, Excel Associate exam practice, Keyboard only, and Data analysis (Tables, Dynamic arrays, PivotTables, Charts and Conditional formatting).
4. Read every unit's last exercise and every exercise's metadata.
   **Expect:** a case where the review lists one; every exercise has a unique stable id, title, format with an icon, level, minutes and its unit's colour and icon.
5. Play every exercise through with its reference solution, then typing expected values where it checks formulas.
   **Expect:** every step passes and the completion moment appears; typed values don't pass.
6. On every step with hints, take each one, with Mac keys and then Windows keys where keys are mentioned.
   **Expect:** every hint shows and every key label is right for the setting.
7. Read each unit's copy aloud and check its answers in Excel.
   **Expect:** plain, specific copy in the voice file's register with no em dashes, and answers that match Excel.

**Done when:** Every launch exercise can be finished, can't be passed with a typed answer where it asks for a formula, and reads as if one careful person wrote the whole catalogue.

**By hand only**

- Reading every unit's copy, and checking answers in Excel. M5 asks Naib for spot checks of a few units.

**Automated by**

- `e2e: web/content-catalog.spec.ts › CONTENT-CATALOG-01 to CONTENT-CATALOG-05` (pending)
- `e2e: web/content-playthrough.spec.ts › CONTENT-PLAYTHROUGH-01 to CONTENT-PLAYTHROUGH-05` (pending)

**To automate**

- Nothing beyond turning the journeys on, plus `check:content` from the Formulas ticket.

**Depends on:** The Formulas model unit and the content checker

## 9. Platform and launch

The surfaces around the product: the API and how the app behaves when it's slow or down, accessibility and phone sizes, the production setup a one-person launch needs, and a full day of real use. Cellwise is web only, so there's no store release and nothing waits on an Apple developer account.

**Walk:** No walk of its own: "A full day of real use on production" runs once the product areas are done.

### The API, and the app when it's slow or down

**Covers:** `GET /health` with its database check and timeout, the database connection and migrations, catalogue and exercise delivery with ETags and the content version, error shapes, CORS, cookies and the origin check, security headers, request ids, rate limits, the server re-check of a finished exercise (built but off), graceful shutdown; and in the app, loading placeholders, the slow state and the API-down message with Try again (API-HEALTH, API-DB, API-CONTENT, API-ERRORS, API-SECURITY, API-RATELIMIT, API-RECHECK, APP-LOADING)
**Before you start:** `curl` or an HTTP client; Docker for Postgres

**Where to test**

- **Local:** `pnpm services:up`, `pnpm db:migrate`, then `pnpm dev`. The API answers at http://localhost:8143. Stop the Postgres container to test the database going down.
- **Production:** Not deployed yet. Once it is, the production API's `/health` and the app with requests blocked in the browser's developer tools.

**Not built yet:** the app's loading, slow and API-down states (APP-LOADING). The app ships the catalogue and exercises in its bundle and never fetches `/api/v1/catalog` or an exercise, so there's nothing to wait for or fail. The API side is built: content delivery gated by plan, accounts, progress, badges, billing, rate limits, security headers and cookies, the re-check (off by default), error shapes, request ids and Sentry reporting.

**QA steps**

1. Call `/health` with the database up, then with no `DATABASE_URL`, then with Postgres stopped.
   **Expect:** 200 with `db: "up"`, then 200 with `db: "skipped"`, then 503 with `{ "ok": false, "db": "down" }` within about two seconds.
2. Post an invalid body, call an unknown path, and trigger an unhandled error.
   **Expect:** 400 `{ "error": "invalid", "issues": [...] }`, 404 `{ "error": "not_found" }`, and 500 `{ "error": "server" }` with no stack, logged with its request id.
3. Send a request from the web app's origin, a preflight, and one from another origin.
   **Expect:** CORS with credentials for the app, an answered preflight, and no CORS headers for the other origin; state-changing requests from it are refused once the origin check exists.
4. Read the headers of any response.
   **Expect:** an `X-Request-Id` the caller can't choose, `Vary: Origin`, `X-Content-Type-Options` and `Referrer-Policy`, and no `X-Powered-By`.
5. Fetch `/api/v1/catalog` twice, the second time with `If-None-Match`; fetch a free exercise signed out and an unknown id.
   **Expect:** outlines with no solutions or checks and an ETag, then 304; the full free exercise; 404.
6. Send a burst of sign-in attempts and of completions, then normal health, catalogue and webhook traffic.
   **Expect:** 429 with `Retry-After` past the limits; health, catalogue and webhooks aren't limited.
7. With re-check off, post a completion without a sheet; with it on, post a passing sheet, a failing one and none.
   **Expect:** 201; then 201, 422 `{ "error": "check_failed" }` and 400.
8. Stop the API while it's serving a request.
   **Expect:** it finishes in-flight work, closes in order and exits 0, or exits 1 if a step fails or takes too long.
9. In the app, delay the catalogue by 2 seconds, then block every `/api` request before the session check and again once it has answered, then allow them and press Try again, then block one exercise.
   **Expect:** the shell shows at once with placeholders and no jump when data arrives; blocked before the session check, the gate says Cellwise can't be reached with Try again; blocked after, the app keeps the progress it last had; Try again loads without a page reload; the exercise says it couldn't be loaded and links to its unit.

**Done when:** The API answers every request with a documented shape, refuses what it should, and the app tells the learner plainly when it can't reach the API without losing their progress.

**By hand only**

- Reading the API logs on production for request ids and the absence of personal data.

**Automated by**

- `e2e: api/api-health.spec.ts › API-HEALTH-01 and API-HEALTH-02`
- `unit: apps/api/src/app.test.ts › GET /health`, `› the stand-in test routes`, `› the /api/v1 routers`, `› errors`, `› request ids`, `› CORS`
- `unit: apps/api/src/shutdown.test.ts › createShutdown`
- `unit: apps/api/src/config.test.ts`, `unit: packages/contract/src/contract.test.ts`
- `e2e: api/api-db.spec.ts › API-DB-01`
- `e2e: api/api-content.spec.ts › API-CONTENT-01 to API-CONTENT-03, API-CONTENT-06 and API-CONTENT-07`
- `e2e: api/api-errors.spec.ts › API-ERRORS-01 to API-ERRORS-04`
- `e2e: api/api-security.spec.ts › API-SECURITY-01 to API-SECURITY-04`
- `e2e: api/api-ratelimit.spec.ts › API-RATELIMIT-01 to API-RATELIMIT-04`
- `e2e: api/api-recheck.spec.ts › API-RECHECK-01 to API-RECHECK-04`
- `e2e: web/app-loading.spec.ts › APP-LOADING-01 to APP-LOADING-06` (pending: not built)

**To automate**

- Turning on APP-LOADING once the app loads its catalogue and exercises from the API.

**Depends on:** Nothing

### Accessibility, phones and other browsers

**Covers:** axe on every screen and state, keyboard-only use of the app and site, screen reader roles and announcements on the grid, contrast in the green theme, reduced motion, 200% zoom and 320px reflow; the app and site at phone width (bottom rail, stacked layouts, the on-screen keyboard, landscape, desktop-only formats), the tablet layout, and Safari and Firefox on a computer (A11Y-SHELL, A11Y-AXE, A11Y-KEYBOARD, A11Y-GRID, A11Y-CONTRAST, A11Y-MOTION, A11Y-ZOOM, APP-PHONE, SITE-PHONE)
**Before you start:** VoiceOver on a Mac, NVDA on Windows if you have it; an iPhone and an Android phone; an iPad or a window 768px wide; Safari and Firefox

**Where to test**

- **Local:** `pnpm dev`. Open http://localhost:8142 and http://localhost:8144 on the computer, and on a phone at the Mac's LAN address.
- **Production:** Not deployed yet. Once it is, the production app and site on the same devices.

**Not built yet:** most of it, because most screens aren't built (M4 to M8). Built today: axe passes on the shell, the account menu and the not-found screen; the bottom rail at phone width with no sideways scroll; the account menu fitting a phone; and the tablet layout that hides the formula text. The grid's screen reader roles and announcements are M8.

**QA steps**

1. Run axe (or the browser's accessibility checker) on every app screen fresh, part way and complete, on every format before and after a check, with the account menu, upgrade dialog, a toast and the step strip open, and on every site page with the questions open.
   **Expect:** no WCAG 2.2 AA violations; the hero canvas is excluded as decorative.
2. Using only the keyboard, go from the library to a unit, open an exercise, solve a guided step and finish; then use predict, choice, chart pick and pivot; then open and close a dialog.
   **Expect:** possible end to end with focus always visible; Tab moves between cells inside the grid and Escape then Tab leaves it; arrows and number keys pick options; R, C, V and F place pivot fields; dialogs hold focus and return it.
3. With VoiceOver, move round the grid, edit a cell, type into a locked cell and pass a step.
   **Expect:** a labelled grid with rows, cells and headers; "B2, 54" or "B2, formula, =B2*C2, 54" as you move; "Editing B2"; locked cells announced; targets announced as to do, correct or needs a fix; the footer's feedback read politely.
4. Measure contrast on app screens, the green band, the inverted nav, focus rings, the cell cursor and not-yet badges.
   **Expect:** 4.5:1 for text (3:1 for large text and for shapes that carry meaning).
5. Turn on reduced motion and use the site and app.
   **Expect:** no hero animation, a still tour and static bento; no burst, shake or stamp motion, and state changes still visible.
6. Zoom the app to 200%, and open the app and site at 320px wide.
   **Expect:** no lost content, the grid scrolls inside itself, and no sideways page scroll.
7. On a phone, open the app, the account menu, the library, an exercise (typing into a cell, then in landscape), a desktop-only exercise, the completion moment, badges, profile, reference, sign-in and billing.
   **Expect:** the rail sits at the bottom with a 16px gutter; the menu fits; layouts stack; the keyboard never covers the cell or footer; the sheet fits the short height and scrolls inside itself; desktop-only formats explain they need a computer; nothing scrolls sideways.
8. At 768px, then in Safari and Firefox on a computer, use the shell, the grid keys and each format.
   **Expect:** the formula text hides on the tablet and the rail stays at the side; every step behaves as in Chrome.

**Done when:** Every screen can be used with a keyboard and a screen reader, meets WCAG 2.2 AA, and works on a phone, a tablet and the supported browsers.

**By hand only**

- Screen reader passes with VoiceOver and NVDA, by a person.
- Real phones, including the on-screen keyboard and landscape.

**Automated by**

- `e2e: web/a11y-shell.spec.ts › A11Y-SHELL-01 to A11Y-SHELL-03`
- `e2e: web/app-phone.spec.ts › APP-PHONE-01 and APP-PHONE-10` (APP-PHONE-02 to -09, -11 and -12 pending on their screens)
- `e2e: web/a11y-axe.spec.ts › A11Y-AXE-01 to A11Y-AXE-03 and A11Y-AXE-05`, `e2e: site/a11y-axe.spec.ts › A11Y-AXE-04` (pending)
- `e2e: web/a11y-keyboard.spec.ts › A11Y-KEYBOARD-01 to A11Y-KEYBOARD-06`, `e2e: site/a11y-keyboard.spec.ts › A11Y-KEYBOARD-07` (pending)
- `e2e: web/a11y-grid.spec.ts › A11Y-GRID-01 to A11Y-GRID-06` (pending)
- `e2e: web/a11y-contrast.spec.ts › A11Y-CONTRAST-01, -03 and -04`, `e2e: site/a11y-contrast.spec.ts › A11Y-CONTRAST-02 and -05` (pending)
- `e2e: web/a11y-motion.spec.ts › A11Y-MOTION-02`, `e2e: site/a11y-motion.spec.ts › A11Y-MOTION-01` (pending)
- `e2e: web/a11y-zoom.spec.ts › A11Y-ZOOM-01 and A11Y-ZOOM-02` (pending)
- `e2e: site/site-phone.spec.ts › SITE-PHONE-01 to SITE-PHONE-03` (pending)

**To automate**

- Nothing beyond turning the journeys on as each screen lands.

**Depends on:** Nothing

### Production: hosting, monitoring and performance

**Covers:** Render services for the API, web app and site with staging and production, Neon Postgres and Neon Auth, the domain, database backups, deploys gated on CI, Sentry on the API and in the app (error screens, nothing personal in events), product analytics, the bundle, sheet, site and API performance budgets, the harness staying out of production builds, and the post-deploy smoke run (OBS-API, OBS-ERRORS, OBS-ANALYTICS, PERF-BUNDLE, PERF-SHEET, PERF-SITE, PERF-API, X-HARNESS, X-SMOKE)
**Before you start:** Access to Render, Neon, Sentry, the analytics tool and the domain's DNS

**Where to test**

- **Local:** `pnpm build` for the bundle budgets and the harness check; `pnpm build && pnpm start` for the API.
- **Production:** Not deployed yet. M8 creates staging and production; run every step there.

**Not built yet:** almost all of it (M8, with Sentry on the API in M6). Built today: production builds that leave out the grid harness, the API's Sentry reporter (off without `SENTRY_DSN`) and its graceful shutdown, and CI that runs `pnpm check`, the build and `pnpm e2e`. There are no Render services, no domain, no Neon project, no backups, no analytics and no Sentry in the app. Error screens aren't designed.

**QA steps**

1. Open `/dev/grid?fixture=orders` and `/dev/formats/guided` on the built web app, then on staging.
   **Expect:** the app's not-found screen and no harness.
2. Deploy to staging, then run the smoke run against it.
   **Expect:** health, the site home, the app library and one free exercise played through all pass; a test account signs in and sees its synced badges.
3. Push a commit that fails CI.
   **Expect:** it doesn't deploy.
4. Throw inside an app screen and inside an API route on staging.
   **Expect:** "Something went wrong on this screen" with Try again, which re-renders it; both errors reach Sentry with release, route and request id, and neither event holds an email, a session, cell contents or answers.
5. Block a format's chunk and open an exercise of that format.
   **Expect:** the screen says the app was updated or the connection dropped, with a Reload button that loads the new version.
6. Start, finish, earn a unit badge, start a trial and start Checkout; solve the site try-it; then decline non-essential cookies and repeat.
   **Expect:** one analytics event each with exercise id and plan only, and `try_solved` for the try-it; nothing after declining.
7. Build the app and site and read the sizes; open an exercise on desktop Chrome and a throttled phone profile; type into a 60 by 26 grid; load the home page on a throttled phone; time 50 catalogue and progress requests.
   **Expect:** app entry under 200 KB gzipped with formats and reference loaded on demand, site home under 60 KB, only the fonts in use as preloaded `woff2`; the grid ready within 1.0 s and 2.5 s; each keystroke within 16 ms; LCP under 2.5 s and CLS under 0.1 with the tour loading after the hero; API p95 under 150 ms.
8. Restore last night's backup into a new Neon branch.
   **Expect:** it restores, and a known account's badges are there.
9. Check uptime alerts on `/health` and budget alerts on Render, Neon and Sentry.
   **Expect:** each is set, and stopping the database for a minute raises an alert.

**Done when:** Naib hears about an outage or error before a learner does, the database can be restored from last night, a failing build never reaches production, and the app and site stay within their budgets.

**By hand only**

- Every step on live infrastructure: deploys, backups, restores and alerts.

**Automated by**

- `e2e: web-build/x-harness.spec.ts › X-HARNESS-01 and X-HARNESS-02`
- `e2e: cross/x-smoke.spec.ts › X-SMOKE-01 to X-SMOKE-03` (pending)
- `e2e: api/obs-api.spec.ts › OBS-API-01 and OBS-API-02` (pending)
- `e2e: web/obs-errors.spec.ts › OBS-ERRORS-01 to OBS-ERRORS-04` (pending)
- `e2e: web/obs-analytics.spec.ts › OBS-ANALYTICS-01`, `e2e: site/obs-analytics.spec.ts › OBS-ANALYTICS-02 and OBS-ANALYTICS-03` (pending)
- `e2e: web-build/perf-bundle.spec.ts › PERF-BUNDLE-01`, `e2e: site-build/perf-bundle.spec.ts › PERF-BUNDLE-02 and PERF-BUNDLE-03` (pending)
- `e2e: web/perf-sheet.spec.ts › PERF-SHEET-01 to PERF-SHEET-03` (pending)
- `e2e: site-build/perf-site.spec.ts › PERF-SITE-01 and PERF-SITE-02` (pending)
- `e2e: api/perf-api.spec.ts › PERF-API-01` (pending)

**To automate**

- An uptime check every minute on `/health`, the site and the app.
- A monthly test restore.
- The smoke run after every production deploy.

**Depends on:** Nothing

### A full day of real use on production

**Covers:** Every area, end to end, as a learner and a visitor would use Cellwise on launch day
**Before you start:** Every other ticket Done; plans on; the real domain; two people, a computer each and a phone

**Where to test**

- **Local:** not used.
- **Production:** The production site and app with real but throwaway accounts.

**QA steps**

1. As a visitor, read the home page on a phone, solve the try-it and press Keep going.
   **Expect:** the same exercise opens in the app and finishes to a badge.
2. On a computer, finish five exercises from different units without signing in, including a drill and a case.
   **Expect:** every badge stays after closing and reopening the browser.
3. Sign up with email and confirm the code.
   **Expect:** all five badges are in the account.
4. Sign in on the second person's computer with Google on another account, and on your own phone with the first account.
   **Expect:** each sees only its own badges, and the phone matches the first computer.
5. Start the trial, finish a Pro exercise, then upgrade to Pro with a real card.
   **Expect:** the plan, the banner and the badge are right, and the receipt comes from Stripe.
6. Turn on the public profile and share its link in a chat.
   **Expect:** the preview and the page show the name and badges only.
7. At the end of the day, cancel in Manage billing, refund the purchase in Stripe and delete both accounts.
   **Expect:** Pro ends at the right time, badges stay until deletion, and nothing of either person is left in Cellwise, Neon or Stripe beyond what the policy keeps.

**Done when:** A day of real use finds nothing that would embarrass Cellwise in front of a paying learner.

**By hand only**

- Every step.

**Depends on:** The trial, Checkout and Manage billing, Every launch unit, played through and read, Production: hosting, monitoring and performance
