# excel-learning-tmp

Working folder for a gamified product for learning and teaching Excel. The name is a
temporary codename; "Cellwise" in the app is a placeholder.

- `.docs/simplified.md`: the current direction. Courses and units stay, every exercise is open
  at any time, and badges for finished exercises are the only reward.
- `.scratchpad/simple/index.html`: the simple playground for that direction (13 screens, same
  design variation controls). Start at `?screen=explore`; `?screen=notes` lists what changed.
- `.scratchpad/simpler/` and `.scratchpad/simplest/`: two further reductions (4 and 2 screens)
  that reuse the simple playground's files. The explorer bar's Version switch moves between all four.
- `.docs/product.md`: hub document for the larger version. Every surface, the lesson types, packaging and the game
  system, with links to the detailed specs in `.docs/spec/`.
- `.docs/plan.md`: research (skill map, shortcuts, market), product shape and phases.
- `.scratchpad/playground/index.html`: the larger playground, Analyst theme only. Open it in a
  browser, no build step. 62 screens and 19 playable lesson types on shared demo data.
  - Start at `?screen=overview` (product map) or `?screen=lessontypes`.
  - The top bar also mixes design variations: preset, theme (13), layout (sheet tabs, top nav,
    sidebar, icon rail), accent, density, corners, typeface and frame, plus Shuffle. The mix is
    kept in the URL (`t`, `l`, `a`, `d`, `c`, `f`, `fr`), so a link reproduces it.
  - Deep links: `?screen=<id>&os=mac|win`, plus `&p=<json params>`, e.g.
    `?screen=play&p={"lesson":"xlookup-intro"}`, `?screen=play&p={"type":"pivot"}`,
    `?screen=unit&p={"n":3}`.
- `.scratchpad/explorer/index.html`: the earlier explorer with three themes, kept for reference.

Playground files: `engine.js` (formula engine and grid), `data.js` (demo data), `app.js` (shell,
screen registry), `player.js` (lesson player, step and lesson type registries, XP rules), then
one JS and CSS pair per area: `lt-learn` and `lt-skill` (lesson types), `pack` (home, courses,
units, practice, certificates), `game` (XP, streaks, quests, badges, moments, social), `org`
(teaching, company, site, mobile), `overview`, `themes.css` and `variants` (design variations), and the earlier `screens`, `learn`, `compete`,
`me`, `teach`.
