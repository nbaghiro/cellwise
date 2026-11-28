# Cellwise: product surfaces, lessons and game system

This is the hub document for the product as it stands in the playground. It lists every surface,
summarises how lessons work, how they're packaged and how the game layer fits around them, and
points to the detailed specs. The research and market notes are in `plan.md`.

The playground is `.scratchpad/playground/index.html`. Open it in a browser; it has no build step.
It uses the Analyst theme only. The bar at the top jumps to any screen, and the Product map screen
(`?screen=overview`) groups everything by the learner's journey. The older three-theme explorer
stays in `.scratchpad/explorer/` for reference.

| Spec | Covers |
|---|---|
| `spec/lesson-types-learn.md` | Concept, guided, predict, explore, assemble, choice, fix and challenge steps; how a lesson mixes them |
| `spec/lesson-types-skill.md` | Format, clean, chart, pivot, drill, run, recall and exam steps; checkpoints, projects and mock exams |
| `spec/packaging.md` | Courses, units, lessons and steps; mastery and review; placement; certificates; free and Pro; the content model |
| `spec/gamification.md` | XP, daily goal, streaks, leagues, skill ratings, quests, badges, social, notification policy |
| `spec/teaching-org.md` | Classes, assignments, common mistakes, gradebook and LMS, authoring, company admin, privacy |
| `spec/platforms.md` | Web first, keyboard capture, desktop app, mobile companion, Excel add-in, accessibility, locales |

## How the pieces fit

A learner opens the **home**, which is the Library layout with a strip for what's next. The home
shows **courses**, and each course is an ordered set of **units** (the worlds from the plan). A unit
is a handful of **lessons** followed by unit practice and a **checkpoint**. A lesson takes about five
minutes and is 4 to 8 **steps**. Each step has a **type**, and every type runs inside one lesson
player, so a lesson can move from a concept card to a guided task in a live sheet to an open
challenge without changing screens.

Courses and role-based tracks reference units rather than copying lessons, so one lesson appears in
several courses with one set of progress. The placement test can mark whole units as known.

The game layer sits around this structure and never inside the checks. XP measures practice. Skill
ratings (0 to 100 per topic) measure what someone knows, and come from first-try accuracy and speed.
Lesson mastery (new, learned, practised, mastered) drives the review schedule. Streaks, leagues,
quests and badges give reasons to come back, and all the competitive parts can be turned off without
losing progress. There are no hearts, gems or paid shortcuts.

## Lesson types

Nineteen types in four families. Each one can be played on its own from the Lesson types screen.

| Family | Type | What the learner does | How it's checked |
|---|---|---|---|
| Learn | Concept | Reads one idea and plays with a small live example | Not checked |
| Learn | Guided build | Does one task in a live sheet with the idea and keys beside it | Result values, then re-run with changed inputs; named misconceptions |
| Learn | Predict | Says what a formula returns or where a filled reference lands | Compared with the answer, then the sheet shows it |
| Learn | Explore | Moves an input and answers a question about what changed | Multiple choice after the input has moved |
| Learn | Assemble | Builds a formula from tokens, by tap or drag | Evaluated, so equivalent orders pass |
| Learn | Choice | Picks an option, sometimes visual | Fixed answer; used sparingly |
| Apply | Fix the sheet | Finds and fixes planted errors | Each problem cleared on outcome |
| Apply | Formula challenge | Solves an open problem in any way | Changed inputs catch hardcoding; then compare solutions |
| Apply | Format to match | Makes a sheet match a target's formats | Cell-by-cell format diff |
| Apply | Clean the data | Fixes spaces, case, text numbers, split names | Column values compared |
| Apply | Chart it | Picks a chart for a question and sets its range | Chart type and series |
| Apply | Pivot it | Drags fields to answer a question | Resulting table |
| Drill | Shortcut drill | Presses real shortcuts, weakest first | Captured keystrokes and timing |
| Drill | Task run | Does timed grid tasks without the mouse | Each task's end state; splits and personal best |
| Drill | Recall | Reviews cards and rates how well it went | Self-rated, scheduled by spaced repetition |
| Prove | Exam task | Follows an MO-200 style instruction | Outcome |
| Prove | Checkpoint | Mixed, timed end-of-unit test | Pass mark; can be used to test out |
| Prove | Project | Builds a multi-sheet model through milestones | Each milestone's outcome |
| Prove | Mock exam | Timed task list in the MO-200 format | Score by objective domain |

A typical path lesson opens with a concept, explore or predict step, does two or three hands-on steps
in the unit's main type, and closes with a challenge or fix step done without guidance. Hints come in
three levels (a nudge, the specific fix, then the worked answer). Hints never cost XP, but a step
finished with the worked answer doesn't count toward mastery.

## Every surface

62 screens in the playground, grouped as in the screen picker.

- **Overview:** product map, curriculum matrix, content model, search and commands, empty and error states.
- **Learn:** home, course, unit, path, tracks by role, placement test, onboarding, review, joining a class.
- **Lessons:** lesson player, lesson types gallery, project workspace, mock exam, exam results.
- **Practice:** practice hub, sandbox, shortcuts, shortcut run, daily puzzle, daily archive, function reference.
- **Compete:** cases, live case, case results, leagues, league week close, share cards, friends.
- **Progress:** skills, XP, streak, quests, badges, moments, certificates.
- **Me:** profile, settings, plans, notifications.
- **Teach:** class, assignments, learner detail, lesson builder, common mistakes, gradebook, new class.
- **Org:** company admin, company skills report.
- **Site:** landing, pricing, for teams, certificate verification, design system.
- **Mobile:** the companion app as phone frames (today, daily puzzle with formula keypad, review cards, widgets, lock screen).
- **Earlier:** the first versions of Today, Library and the lesson, kept for comparison.

## Decisions made in this pass

- Analyst is the theme. Settings offers light, dark and row density instead of a theme picker.
- The Library layout is the learner home.
- A free "Excel starter" course (units 1 and 2) ends with a certificate. Free also gets the first lesson of every unit, placement, the daily puzzle, weekly cases, leagues and the sandbox. Everything else is Pro, labelled rather than hidden.
- Daily goal options are 10, 30, 50 and 100 XP. Lessons earn 20 to 40 XP, plus 10 for no wrong checks and 5 for no hints.
- Leagues have 30 people and six tiers named after number formats; the top 5 move up and the bottom 5 move down.
- Streak freezes are earned from the weekly quest (Pro adds two a month) and are never sold. A missed day without a freeze opens a 48-hour repair window.
- Teachers see class work only. Gradebook scores use first-try accuracy.
- The company report makes no hours-saved claims.

## What the playground doesn't do yet

These are demo limits, not product decisions.

- Practice sets and unit practice play a demo of one type, not a generated set.
- Project and exam progress is lost when you leave the screen. Checkpoint retries reuse the same numbers.
- The engine has no cross-sheet references, #REF! or text-stored numbers; the lesson types draw those in a display layer.
- Pivot supports one field per area. Format matching compares number format, bold, border and fill only.
- Drill and recall were played through on Mac keys only.
- Some buttons are placeholders: save share image, certificate PDF and LinkedIn, "Use this track".
