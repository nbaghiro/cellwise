export const meta = {
  name: 'cellwise-build',
  description: 'Build Cellwise milestone by milestone (args.milestones: schema-m3, app, content, production), each with workers in worktrees, merge, full e2e, review and fix',
  whenToUse: 'Run with args { milestones: ["schema-m3"] }, then "app", "content", "production" in order, reading each result before the next',
  phases: [
    { title: 'Prepare', detail: 'work in the main tree that later workers build on' },
    { title: 'Build', detail: 'parallel workers, each in its own worktree' },
    { title: 'Merge', detail: 'merge branches, switch surfaces live, pnpm check, full e2e' },
    { title: 'Finish', detail: 'main-tree work that needs the merged result' },
    { title: 'Verify', detail: 'CI-mode run of the whole suite, screenshots against the references' },
    { title: 'Review', detail: 'code review and test-suite critic' },
    { title: 'Fix', detail: 'apply confirmed findings, re-run everything' },
  ],
}

const REPO = '/Users/naibbaghirov/Documents/code/cellwise'

const CTX = `
You are building Cellwise, short Excel exercises in a real sheet: a Solid learner app, an Astro marketing site and a Hono API. Repo ${REPO} (git, branch main). NEVER push or open pull requests.
Read first: AGENTS.md, .docs/structure.md (the agreed layout and the Postgres tables), .docs/build-plan.md (milestones; all decisions taken as recommended), and the parts of .docs/e2e-surfaces.md for the surfaces you touch. Also useful: .docs/catalog-review.md (the launch catalogue, 15 units), .docs/simplified.md (product rules: everything open, badges are the only reward), .docs/engine-spike.md, .docs/launch-qa.md. git log shows what is already built.
Design references are the source of truth for every visual and every piece of copy: .scratchpad/app/ (the full demo learner app; it loads ../simple/*), .scratchpad/simple/ (playground engine, grid, player, formats, data.js with the catalogue), .scratchpad/site/index.html (the approved marketing page with the Green background; its background switcher and other backgrounds don't ship). Port behaviour and copy from them rather than inventing. Typefaces are Manrope and Roboto Mono everywhere (no Spectral), colours from @cellwise/brand.
End-to-end suite: every journey in .docs/e2e-surfaces.md already has a test in e2e/tests, skipped until its surface is marked live in e2e/src/surfaces.ts. Build to the test-id contract in e2e/src/contract/testids.ts (apps copy the names into their own testids.ts; scripts/testids.test.ts keeps them in step). When you build a surface, run its journeys with CELLWISE_E2E_FORCE=<SURFACE-ID> and make them pass by fixing the product. Change a test only when it contradicts the inventory or the reference, and then change the inventory row in the same commit. Accounts and billing run against stand-ins (CELLWISE_STAND_INS=1) for Neon Auth and Stripe, so the whole suite runs in CI with only Postgres as a service.
Testing tiers (keep the machine free): while working, run only the unit tests related to your change and the journeys of your own surfaces in Chromium ('pnpm e2e:surface <ID...>' or 'pnpm e2e:changed' when they exist, otherwise CELLWISE_E2E_FORCE=<ID> pnpm e2e --project=web, or site, api, cross as relevant). Never run the full suite or the other browser projects while working: the full 'pnpm check' and full 'pnpm e2e' run once at the merge and once at the end of a milestone, and CI runs the full matrix.
Rules: 4-space indent, double quotes, semicolons, width 100; no any, no suppression comments, no console in app code, no void operator; sparse concise comments that never mention milestones; never coloured dots in front of labels (use the item's icon); interface copy per ~/.claude/writing-voice.md (plain, sentence case, no em dashes). Commits are one imperative line, no body, no co-author trailer.`

const RESULT = {
  type: 'object',
  properties: {
    branch: { type: 'string' },
    summary: { type: 'string' },
    checks: { type: 'array', items: { type: 'string' }, description: 'commands run and their results' },
    surfaces_ready: { type: 'array', items: { type: 'string' }, description: 'surface ids whose journeys all pass when forced' },
    open_issues: { type: 'array', items: { type: 'string' }, description: 'requested shared-file changes, gaps, things for the next stage' },
  },
  required: ['branch', 'summary', 'checks', 'open_issues'],
}

const FINDINGS = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' }, file: { type: 'string' },
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          problem: { type: 'string' }, fix: { type: 'string' },
        },
        required: ['id', 'problem', 'fix', 'severity'],
      },
    },
  },
  required: ['findings'],
}

let nextBase = 18200
const worktree = (name) => {
  const base = nextBase
  nextBase += 20
  return `
You work in your own git worktree. First run \`git checkout -b w/${name}\` and \`pnpm install --frozen-lockfile\`. Commit on w/${name}.
Servers: set CELLWISE_PORT_BASE=${base} for anything you start, never bind 8142-8149, and stop what you started before you finish. If you need Postgres, use the compose server on 8145 with your own database: create cellwise_${name.replace(/[^a-z0-9]/g, '_')} and point DATABASE_URL at it; drop it when done.
Touch only the files you own. If you need a change in a shared file (the e2e contract, manifest or support helpers, boundaries.json, root configs, another worker's files), don't make it: write the exact change in open_issues for the merge step.`
}

const main = `
You work in the main tree on branch main. Commit there when your checks pass (the pre-commit hook checks the workspaces your staged files touch; run pnpm check yourself before a merge).`

// ---------- Milestone definitions ----------

const UNITS = [
  ['grid-basics', 'Grid basics', 14], ['formatting', 'Formatting', 10],
  ['conditional-formatting', 'Conditional formatting', 9], ['tables', 'Tables', 10],
  ['everyday-functions', 'Everyday functions', 14], ['text', 'Text', 12],
  ['dates-and-times', 'Dates and times', 10], ['lookups', 'Lookups', 13],
  ['data-tools', 'Data tools', 13], ['dynamic-arrays', 'Dynamic arrays', 14],
  ['pivottables', 'PivotTables', 14], ['charts', 'Charts', 13],
  ['workbook-setup-and-printing', 'Workbook setup and printing', 11], ['keyboard', 'Keyboard', 12],
]

const MILESTONES = {
  'schema-m3': {
    title: 'Settle the schema, and build the exercise formats, checks, content model and the Formulas unit',
    prefixes: 'FMT-, CONTENT-, API-DB and any GRID- surfaces still pending',
    prepare: [{
      name: 'exercises-core',
      prompt: `TASK: the exercise and content foundations that every format and unit builds on.
- packages/exercises/src/core/: step and format types, the exercise definition shape (format, starting workbook, steps, checks, hints, solution), the check runner that evaluates checks against a workbook through the engine on each edit, and hints that can point at cells using the engine's precedents. A format registry that discovers formats without a shared index edit (each format file registers itself or is found by a glob in the consumer).
- packages/exercises/src/checks/: declarative checks for cell values, formula shape (function used, references, absolute or relative, no typed constants by re-running with changed inputs), number formats, validation rules, sort and filter state, names, protection and page setup. Unit tests for each.
- packages/content/src/schema.ts: the zod content schema for courses, units and exercises (stable slugs, Free or Pro, minutes, icon, unit colour) with the 15 launch units and 5 launch courses from catalog-review.md section 5 declared as an outline (units with no exercises yet).
- apps/web/src/dev/formats: the /dev/formats/:format harness page from the inventory, which renders any registered format from a fixture with the grid and engine, so format workers only add files.
- A short .docs/exercises.md on how to write a format and an exercise.
Port semantics from .scratchpad/simple (player.js, lt-learn.js, lt-skill.js, data.js, levels.js). Return what later workers must know: the APIs, file conventions and how a format registers.`,
    }],
    build: [
      {
        name: 'schema',
        prompt: `TASK: apply the Postgres schema agreed in .docs/structure.md. Own packages/db, packages/contract, apps/api only where it reads those types, and .docs/implementation-plan.md's Data model section.
- users (id text primary key = Neon Auth id, handle unique nullable, keyboard enum, trial_started_at, stripe_customer_id, pro_until, created_at) and progress (user_id, exercise_id, opened_at, finished_at; primary key on both). Remove exercise_starts, exercise_completions, the exercise_badges view, subscriptions, the plan/status/interval enums and the dropped columns. Nothing is deployed, so replace 0000_init instead of adding a migration. Update the seed.
- contract: ProgressRecord becomes a list of { exerciseId, openedAt, finishedAt }; a computed Plan (free, trial, pro) helper from pro_until and trial_started_at; drop the removed fields.
- The browser-progress merge as one upsert keeping least(finished_at) and greatest(opened_at), with tests against a real database.
- Rewrite the Data model section of implementation-plan.md to match structure.md. List in open_issues every journey row in e2e-surfaces.md and every spec that relies on removed fields (hints used, seconds, first try, subscription rows, repeat completions) with the exact edit, for the merge step to apply.`,
      },
      {
        name: 'formats-learn',
        prompt: `TASK: the learning formats: concept, guided, predict, explore, choice, assemble, recall, checkpoint. For each: packages/exercises/src/formats/<type>.ts (schema, steps, checks, solution replay) and its renderer in apps/web/src/player/formats/<type>.tsx, shown on /dev/formats/<type> with a fixture. Port each from the reference (.scratchpad/simple player and lt-learn) including copy, states, feedback and keyboard handling. Make the FMT- journeys for these formats pass when forced.`,
      },
      {
        name: 'formats-hands',
        prompt: `TASK: the hands-on formats: fix, challenge, format, clean, chart, pivot, change, column. Same shape as the other format workers: packages/exercises/src/formats/<type>.ts plus apps/web/src/player/formats/<type>.tsx, a /dev/formats fixture each, ported from the reference including the ribbon or toolbar each needs (format, chart and pivot steps). Make their FMT- journeys pass when forced.`,
      },
      {
        name: 'formats-runs',
        prompt: `TASK: drill, run (task run), case and exam-task formats, plus the skill steps in lt-skill.js (keys, fill, freeze, flip, table and the rest). Same shape as the other format workers, with fixtures on /dev/formats. Drills use the Mac or Windows key chords from settings. Make their FMT- journeys pass when forced.`,
      },
      {
        name: 'content-checker',
        prompt: `TASK: check:content. Own packages/content/src/checker.ts, scripts/check-content.ts and its tests; request the root package.json script and the pnpm check wiring in open_issues. For every exercise in the catalogue the checker replays the solution and confirms every check passes, confirms a typed-in answer (constants instead of formulas) fails where the exercise asks for a formula, confirms each hint is reachable, validates slugs, Free and Pro rules (starter course plus the first exercise of every unit are free) and that every unit and course in the outline resolves. Write it against the core APIs with test fixtures, since units are written later.`,
      },
    ],
    finish: [{
      name: 'formulas-unit',
      prompt: `TASK: write the Formulas unit in full (14 exercises, catalog-review.md section 3) as the model every other unit follows, in packages/content/src/units/formulas/, one file per exercise, porting what the reference data.js already has for it and writing the rest. Copy follows ~/.claude/writing-voice.md. It must pass check:content. Add any engine function or check it needs. Mark CONTENT surfaces for the Formulas unit ready if their journeys pass when forced, and add a short section to .docs/exercises.md pointing at this unit as the model.`,
    }],
  },

  app: {
    title: 'The learner app on local progress, accounts and sync, and billing',
    prefixes: 'APP-, ACCT-, API-, BILL-, X- (all except those that need launch content beyond Formulas)',
    prepare: [{
      name: 'app-foundations',
      prompt: `TASK: what the screen workers share. Own apps/web/src/state/, apps/web/src/lib/, packages/badges.
- state/: the progress store in browser storage (keys and shape from the e2e support's progress contract), settings (keyboard), the computed plan, and a catalogue view over @cellwise/content (courses, units, exercises, what's done, badges earned, Continue). Badges are worked out from progress, never stored.
- packages/badges: the postmark badge SVG builders ported from .scratchpad (badge() in the playground), used by app, site and emails.
- lib/: the api client, a sync interface the accounts worker will implement (local-only by default).
Return the APIs the screen workers use.`,
    }],
    build: [
      { name: 'web-browse', prompt: `TASK: the library (home, Continue, search), course, unit and function reference screens in apps/web/src/screens/, exactly as .scratchpad/app shows them in every persona state (fresh, midway, most done) and at phone width. Make the APP- journeys for these screens pass when forced.` },
      { name: 'web-player', prompt: `TASK: the exercise page in apps/web/src/player/ (layout B, task above the sheet, with the collapsible step strip), live checks, hints, starting over, the done moment with the postmark badge, next exercise, focus mode and the Mac or Windows key labels. It hosts the format renderers already in player/formats. Make APP-EXERCISE, APP-STEPSTRIP, APP-HINTS, APP-DONE, APP-POSTMARK, APP-KEYBOARD and related journeys pass when forced.` },
      { name: 'web-me', prompt: `TASK: badges, profile and settings screens, and the public profile page by handle, in apps/web/src/screens/, as .scratchpad/app shows them. Settings include keyboard and account (sign in, sign out, delete account) using the sync interface. Make their APP- journeys pass when forced.` },
      { name: 'accounts', prompt: `TASK: accounts and sync. Own apps/api/src/{auth,progress,badges,catalog,recheck,limits}.ts and apps/web/src/lib/sync.ts plus apps/web/src/account/.
- Neon Auth (email code and Google) behind an auth module with a stand-in for tests and CI (CELLWISE_STAND_INS=1) that the e2e support's account helpers drive.
- Progress endpoints and the merge of browser progress on first sign-in (the upsert from the schema work), sync across devices, badges from progress, the catalogue endpoint that serves Pro exercise bodies only to Pro or trial accounts, the server re-check built but switched off, rate limits.
- Make the ACCT- and API- journeys pass when forced, with Postgres.` },
      { name: 'billing', prompt: `TASK: plans and billing. Own apps/api/src/{billing,stripe}.ts and apps/web/src/billing/. The marketing site is built in its own run; only point its plan buttons at Checkout or the trial, and list any site change you need in open_issues.
- Stripe Checkout and the customer portal through GalleoApp, Inc. (prices namespaced cellwise_), the no-card 14-day trial from trial_started_at, webhooks that set pro_until, cancelled, lapsed and failed payment handling, plan limits in the API and labels in the app (free covers the starter course and the first exercise of every unit; Pro exercises are labelled, not hidden). A Stripe stand-in for tests and CI.
- Make the BILL- journeys pass when forced.` },
    ],
    finish: [],
  },

  content: {
    title: 'Write the 14 remaining launch units',
    prefixes: 'CONTENT-, GRID-TABLES, GRID-CONDFMT, APP-SEARCH, APP-COURSE, APP-DONE, APP-REFERENCE, API-BADGES and any journeys marked (after CONTENT-CATALOG)',
    prepare: [],
    build: UNITS.map(([slug, name, n]) => ({
      name: `unit-${slug}`,
      prompt: `TASK: write the ${name} unit (${n} exercises) in packages/content/src/units/${slug}/, one file per exercise, following the Formulas unit as the model and .docs/exercises.md. The exercise list, formats and objectives are in catalog-review.md section 3 for this unit; port anything the reference data.js already has. Copy follows ~/.claude/writing-voice.md: plain, specific, short, no em dashes. Every exercise must pass check:content. Own only that folder: if an exercise needs an engine function, check or format feature that doesn't exist, write the exercise anyway and put the exact gap in open_issues (the finish step adds them). Then play three of your exercises through in the app on your port base and say what felt wrong.`,
    })),
    finish: [{
      name: 'content-gaps',
      prompt: `TASK: close every engine, check and format gap the unit writers reported (listed in the merge result) so all 183 launch exercises pass check:content. That includes Excel tables and conditional formatting in the grid (GRID-TABLES, GRID-CONDFMT) if any unit needs them. Then mark every CONTENT surface live, force and switch on the surfaces that were waiting on the full catalogue (APP-SEARCH, APP-COURSE, APP-DONE, APP-REFERENCE, API-BADGES and the journeys marked (after CONTENT-CATALOG)), and run the whole suite. Remember the app requires sign-in now: journeys sign in through the stand-in session. Read ten exercises from different units against the voice file and fix copy that drifts. Then retire the hand-kept exercise rows in apps/site/src/content.ts: add a light subpath export to @cellwise/content (id, title, format, minutes, free per exercise, with no exercise bodies, engine or grid code) and have the site read it, so the site's unit pages always match the written units; apps/site/src/content.test.ts must keep passing.`,
    }],
  },

  production: {
    title: 'Production readiness and the full suite in CI',
    prefixes: 'A11Y-, PERF-, OBS-, VIS- and every remaining non-Later surface',
    prepare: [],
    build: [
      { name: 'a11y', prompt: `TASK: accessibility across app and site: keyboard-only journeys, screen reader labels on the grid and every control, focus order, reduced motion, contrast in the green theme. Fix in the product. Make the A11Y- journeys pass when forced. Own fixes across apps but keep each change small and list touched files.` },
      { name: 'perf-obs', prompt: `TASK: performance budgets (app bundle, first sheet render, site LCP) enforced in e2e and a size check, and observability: Sentry in web and API, product analytics with the events the inventory lists, behind env flags and off in tests. Make PERF- and OBS- journeys pass when forced.` },
      { name: 'deploy', prompt: `TASK: deployment config without deploying: render.yaml for API, web and site with staging and production (as in lingercam), env documentation in .env.example and AGENTS.md, database backups and migrations on deploy, health checks, security headers, a launch checklist in .docs/launch.md. Nothing is created on Render or Neon; list what Naib must provide.` },
      { name: 'ci', prompt: `TASK: make the whole end-to-end suite run in GitHub Actions. Own .github/workflows/. A Postgres 18 service container with migrations and seed, CELLWISE_STAND_INS=1, all projects (Chromium, WebKit, Firefox, tablet, phone, build previews, api, cross, visual) sharded across jobs with merged HTML reports, Playwright browser caching, traces on failure, the visual baseline job kept, and a nightly run that forces every surface including Later ones to report drift. Verify locally as far as possible (act if available, otherwise run the same commands with CI=1). Keep pnpm check as the first job.` },
    ],
    finish: [],
  },
}

// ---------- Runner ----------

const list = (args && args.milestones) || []
if (!list.length) return { error: 'pass args { milestones: [...] }', available: Object.keys(MILESTONES) }

const report = []
for (const key of list) {
  const M = MILESTONES[key]
  if (!M) { log(`Unknown milestone ${key}`); continue }
  log(`${key}: ${M.title}`)
  const out = { key, prepare: [], build: [], merge: null, finish: [], verify: null, findings: 0, fix: null }

  phase('Prepare')
  for (const t of M.prepare) {
    out.prepare.push(await agent(`${CTX}\n${main}\n\nMilestone: ${M.title}.\n${t.prompt}`, { label: `${key}:${t.name}`, phase: 'Prepare', schema: RESULT }))
  }
  const prepNotes = JSON.stringify(out.prepare.filter(Boolean).map((r) => ({ summary: r.summary, open_issues: r.open_issues })))

  if (M.build.length) {
    phase('Build')
    const built = await parallel(M.build.map((t) => () => agent(
      `${CTX}\n${worktree(t.name)}\n\nMilestone: ${M.title}.\nWhat the prepare step built: ${prepNotes}\n\n${t.prompt}\nVerify with typecheck, lint, format, the unit tests for the packages you touched and your surfaces' journeys in Chromium only (the tiers above). In surfaces_ready list each surface whose journeys all pass when forced in Chromium.`,
      { label: `${key}:${t.name}`, phase: 'Build', schema: RESULT, isolation: 'worktree' })))
    out.build = built
    const ok = built.filter(Boolean)
    if (ok.length < built.length) log(`${key}: ${built.length - ok.length} worker(s) failed and are left out`)
    const branches = ok.map((w) => w.branch).filter((b) => b && b !== 'main')

    phase('Merge')
    out.merge = await agent(`${CTX}\n${main}\n\nTASK: integrate the ${key} workers. Merge into main in this order: ${JSON.stringify(branches)}. Their reports: ${JSON.stringify(ok.map((w) => ({ branch: w.branch, summary: w.summary, surfaces_ready: w.surfaces_ready, open_issues: w.open_issues })))}.
1. Merge each with --no-ff (message "Merge <branch>"); resolve conflicts with care; re-run pnpm install if the lockfile moved.
2. Apply the shared-file changes the workers asked for when they are sound, and wire anything left unconnected between their pieces.
3. Switch surfaces live in e2e/src/surfaces.ts (and the live list in e2e-surfaces.md) for every surface whose journeys pass on the merged main when forced, in all projects. Leave the rest pending and list why.
4. pnpm check must pass, then one full pnpm e2e with CELLWISE_STAND_INS=1 and Postgres up across every project: no failures. While fixing what it finds, re-run only the failing journeys; finish with one more full run only if the fixes touched shared code. Fix the product first.
5. Remove the merged worktrees and branches, stop servers, commit. Report e2e counts per project and the surfaces now live.`, { label: `${key}:merge`, phase: 'Merge', schema: RESULT })
  }

  phase('Finish')
  for (const t of M.finish) {
    out.finish.push(await agent(`${CTX}\n${main}\n\nMilestone: ${M.title}.\nMerge result: ${JSON.stringify(out.merge && { summary: out.merge.summary, open_issues: out.merge.open_issues })}\nWorker gaps: ${JSON.stringify(out.build.filter(Boolean).flatMap((w) => w.open_issues || []))}\n\n${t.prompt}`, { label: `${key}:${t.name}`, phase: 'Finish', schema: RESULT }))
  }

  phase('Verify')
  out.verify = await agent(`${CTX}\n${main}\n\nTASK: verify ${key} the way CI will. Surfaces in scope: ${M.prefixes}.
1. ${key === 'production' ? 'From a clean state (rm -rf node_modules/.cache .turbo dist builds; pnpm install --frozen-lockfile; pnpm db:reset), run' : 'Run'} CI=1 pnpm check, then CI=1 CELLWISE_STAND_INS=1 pnpm e2e across every project, once. Any failure: fix the product and re-run just the failing journeys, then the full suite once more only if shared code changed.
2. For each in-scope surface still pending, force it and report which journeys fail and why. Switch on any that now pass.
3. Screenshot every screen this milestone built at 1440x900 and 390x844 into .docs/screens/${key}/, each next to the matching .scratchpad reference, and fix visible differences in layout, copy or colour.
4. Update the Automation labels and Not built yet lines in .docs/launch-qa.md for what this milestone built.
Commit. Report e2e counts per project, surfaces live in total, surfaces in scope still pending with reasons, and screenshot paths.`, { label: `${key}:verify`, phase: 'Verify', schema: RESULT })

  phase('Review')
  const since = `the commits this milestone added (find the first commit after the milestone started with git log; diff from its parent)`
  const [code, suite] = await parallel([
    () => agent(`${CTX}\n\nTASK: adversarial code review of ${since}. Look for real bugs, security problems (auth, gating of Pro content, webhooks, CORS, secrets), data-model drift from structure.md (stored values that should be computed, extra tables or columns), broken boundaries, accessibility regressions, and differences from the design references. Confirm each finding by running or reading the code. Report only confirmed findings. Don't edit.`, { label: `${key}:review-code`, phase: 'Review', schema: FINDINGS }),
    () => agent(`${CTX}\n\nTASK: critic of the end-to-end suite after ${key}. For the surfaces in scope (${M.prefixes}): journeys that are live but assert too weakly to catch a regression, tests changed to pass instead of the product being fixed (check git log -p on e2e/), flaky patterns, product behaviour this milestone added that no journey covers (add the missing journey ids and steps to your findings), and anything that would pass locally but fail in CI. Confirm each. Don't edit.`, { label: `${key}:review-suite`, phase: 'Review', schema: FINDINGS }),
  ])
  const findings = [...((code && code.findings) || []), ...((suite && suite.findings) || [])]
  out.findings = findings.length

  if (findings.length) {
    phase('Fix')
    out.fix = await agent(`${CTX}\n${main}\n\nTASK: apply these review findings: ${JSON.stringify(findings)}. Verify each first and skip with a reason if it isn't real. Missing journeys go into e2e-surfaces.md and get real tests. While fixing, run only the affected unit tests and journeys in Chromium; at the end run CI=1 pnpm check and one full CI=1 CELLWISE_STAND_INS=1 pnpm e2e, which must pass. Commit. Report each finding id as fixed or skipped, and the final e2e counts per project.`, { label: `${key}:fix`, phase: 'Fix', schema: RESULT })
  }
  report.push(out)
}

return report.map((o) => ({
  key: o.key,
  failedWorkers: o.build.filter((w) => !w).length,
  merge: o.merge && { summary: o.merge.summary, open_issues: o.merge.open_issues },
  finish: o.finish.filter(Boolean).map((f) => f.summary),
  verify: o.verify && { summary: o.verify.summary, open_issues: o.verify.open_issues },
  findings: o.findings,
  fix: o.fix && { summary: o.fix.summary, open_issues: o.fix.open_issues },
}))
