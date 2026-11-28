# Handoff

State as of 27 Nov 2026, for a fresh session picking this up. Read this first, then
`.docs/build-plan.md` (current plan, waiting on go), `.docs/catalog-review.md` and `.docs/simplified.md`.

## What this is

Cellwise: short Excel exercises in a real sheet, all open in any order, checked on the result.
Courses group units, units group exercises, and the only reward is badges (exercise, unit,
course). No XP, streaks, leagues or locks. This folder (`excel-learning-tmp`) holds the design
work. The product itself will be a new repo at `~/Documents/code/cellwise`, not started yet.

## Decisions already made

- Theme **Analyst**, layout **icon rail**, home page is the **Library**.
- Badge art is the **Postmark** direction: round postmarks for exercises (unit name and date
  earned on the ring), perforated stamps for units and courses. Code: `badge()` in
  `.scratchpad/simple/data.js`.
- Implementation plan confirmed: `.docs/implementation-plan.md`. Solid 2 (latest), Hono, Drizzle,
  Neon, Render, Astro site, pnpm and Turbo monorepo laid out like Tondo. First release is the
  learner side plus the site, with all eleven units written before launch.
- The plan is waiting on a go from Naib to start milestone 1 (scaffold the `cellwise` repo).

## Open right now

Two sets of variations were built on 27 Nov and Naib hasn't picked yet:

- **Exercise page** (feedback: the current page looks empty and doesn't make clear what to do).
  Screens `ex-a` to `ex-e` under "Exercise layouts". All of B to E share three fixes: the footer
  shows the live check message, target cells are outlined, and live-checked steps hide the
  Check button. B task above a trimmed sheet, C steps checklist, D note pinned to the cell,
  E centred card. Code: `.scratchpad/simple/exvars.js`, `exvars.css`, plus small hooks in
  `player.js` (`variant`, `after`, `onPass`, `gridOpts`, `api.g`) and `simple.js`
  (`initExercise(el, p, extra)`). My suggestion was B, or C for visible progress.
- **Landing page**. Three rounds were turned down: the first set, `lp-a`..`lp-d`, and four
  standalone pages. All were deleted. Naib then chose a "polished product site" feel (Linear,
  Raycast, Vercel). The current page is `.scratchpad/site/index.html`: dark, a tilted live app
  window running `simple/tour.js` in an iframe (`?embed=1&tour=1`), a bento of product-built
  visuals, a playable exercise on a dark sheet, units, pricing, questions. `kit.js`/`kit.css`
  are shared helpers. Waiting on Naib's reaction.

Whatever Naib picks should be folded into the main `exercise` screen and the site and noted
in `.docs/simplified.md`, then the plan's milestone 4 (learner app) should follow it.

## Where things are

- `.scratchpad/app/`: the demo app. The simple playground without the explorer bar, with
  browser history, progress saved in localStorage, and a Demo panel (sample progress level,
  exercise layout, keyboard, theme, learner or teacher, reset). Use it to get a feel for the
  whole product.

- `.scratchpad/simple/`: the current playground. Open `index.html` directly in Chrome. The bar
  at the top has the screen picker, the version switch (Full, Simple, Simpler, Simplest) and
  the theme and layout controls. Deep links: `index.html?screen=<id>&p=<json>`.
- `.scratchpad/simpler/`, `.scratchpad/simplest/`: two pared-down levels that load files from
  `../simple/`.
- `.scratchpad/playground/`: the older full playground (62 screens, 19 lesson types). Reference
  only.
- `.scratchpad/badges/`: the badge art directions playground.
- `.docs/product.md` is the hub, `.docs/spec/` has the detailed specs, `.docs/plan.md` is the
  early research.

The playgrounds are plain HTML, CSS and JS with no build step. The grid and formula engine is
`engine.js`. The lesson player is `player.js`, with step types in `lt-learn.js` and
`lt-skill.js`.

## Ports

The plan reserves 8130 to 8139 for Cellwise. On the second Mac that block is already claimed by
**blackwick** (see the local-dev-ports memory there), so pick a free block on that machine
before scaffolding: check the registry and `lsof -iTCP -sTCP:LISTEN`, then update the plan and
the registry together.

## How Naib likes to work

- Copy in Naib's voice: read `~/.claude/writing-voice.md` first. No em dashes, no ALL-CAPS
  labels, no invented user behaviour.
- New variations go into the playground as extra screens so they can be compared side by side,
  then get screenshotted in headless Chrome and played through before handing over.
- Keep code comments short, and no build-phase references in code.
- Commit or push only when asked; commits are single-line.
