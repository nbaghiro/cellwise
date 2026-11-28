# How lessons are packaged

This covers how content is organised, how it reaches a learner and what is free. The screens
are in the playground under Learn, Practice, Progress and Overview: Home, Course, Unit, Tracks
by role, Placement test, Practice, Sandbox, Certificates, Certificate check, Curriculum matrix
and Content model.

## The hierarchy

Content has four levels. Everything a learner sees is built from them.

| Level | What it is | Size | Example |
|---|---|---|---|
| Course | A suggested order of units with a final checkpoint and a certificate | 2 to 7 units | Excel foundations |
| Unit | One topic, shown as a sheet tab on the path | 7 to 12 lessons, then practice and a checkpoint | Formulas |
| Lesson | One idea, practised in a live sheet | About 5 minutes, 4 to 8 steps | Lock it with $ |
| Step | One task of one lesson type, with its own check, hints and misconceptions | 30 to 90 seconds | Lock the tax rate |

Units are the unit of content. Courses and tracks never copy lessons; they reference units, so
a fix to a lesson shows up in every course that includes it. A unit belongs to as many courses
as need it (Formulas is in four).

Outside the tree, and deliberately so:

- **Daily formula.** One puzzle a day, the same for everyone.
- **Cases.** Weekly, timed and multi-level, with a leaderboard and a solution reveal after they
  close.
- **Practice sets.** Generated from a learner's own history. Never written by hand.
- **Review cards.** Created when a lesson finishes, scheduled per learner.

## Courses

| Course | Units | Lessons | Plan | Certificate |
|---|---|---|---|---|
| Excel starter | 1 Grid basics, 2 Formatting | 21 | Free | Yes |
| Excel foundations | 1, 2, 3 Formulas, 4 Functions, 5 Lookups, 7 Data tools | 62 | Pro | Yes |
| Data analysis | 6 Dynamic arrays, 8 PivotTables, 9 Charts, 10 Power Query | 35 | Pro | Yes |
| Financial modelling | 3, 4, 5, 11 Modelling | 41 | Pro | Yes |
| MO-200 practice | 1, 2, 3, 4, 7, 8, 9 | 71 | Pro | Readiness report, not a certificate |
| Keyboard only | 1, plus shortcut runs across every unit | 11 plus runs | Pro | Yes |

Excel starter exists so that the free plan ends in something finished: two units and a
certificate, rather than an arbitrary paywall in the middle of a unit.

Keyboard only is measured differently. Its progress comes from shortcut mastery across drills and
runs, not from lessons completed.

Each course page lists three or four outcomes written as things the learner will be able to do
("Write a formula once and fill it down without it breaking"), the units with their type mix,
total practice time, and the certificate requirements.

## Tracks

A track is the same units in an order that suits someone's work. Choosing a track changes what
the home page suggests next and nothing else; any unlocked unit can still be opened.

| Track | Order | Notes |
|---|---|---|
| Office and operations | 1, 3, 4, 2, 5, 7, 8 | Formulas before formatting; charts and Power Query later |
| Finance and consulting | 1, 3, 4, 5, 11 | Keyboard-only runs in every unit |
| Data and reporting | 3, 4, 7, 6, 8, 9, 10 | Starts at Formulas; placement test suggested |
| Students and job seekers | 1, 2, 3, 4, 5, 7, 8, 9 | Ends with MO-200 mock exams |
| Teachers and trainers | 1, 3, 4, 5, 7 | Each unit links to its assignment pack |

The track is picked in onboarding from the learner's stated goal and can be changed at any time
on the Tracks by role screen.

## Lesson anatomy

A lesson is about 5 minutes and has 4 to 8 steps. The order follows three rules:

1. **Open with the idea or the problem.** The first step is a short concept, an explore step
   (change an input and watch the result) or a predict step (say what a formula will do before
   seeing it). Problem-first openings are preferred from unit 4 onwards, once learners have the
   vocabulary.
2. **Do the work in the sheet.** Two or three hands-on steps, checked as the learner types.
   These are the unit's core types: guided builds and drills in Grid basics, format-to-match in
   Formatting, clean-the-data in Data tools, pivot steps in PivotTables, chart steps in Charts.
3. **Close without guidance.** The last step is a formula challenge or a fix-the-sheet step,
   with no instructions beyond the goal. This is the step that tells us whether the idea
   transferred. Grid basics closes with a short timed run instead.

Multiple choice is used only where a grid adds nothing, for example "which chart fits this
data".

The type mix for every lesson is shown as a strip of icons on the unit page and in search
results, so learners can see what a lesson asks of them before they start. The Curriculum matrix
screen counts every type against every unit.

## Unit structure

Every unit has the same shape:

1. **Lessons**, opened in order. A locked lesson can be previewed; previews don't count.
2. **Unit practice.** Eight items drawn from the unit's finished lessons, weighted toward steps
   the learner missed or needed a hint for. Different every time. About 10 minutes.
3. **Checkpoint.** A timed case on a realistic workbook mixing everything in the unit. Passing
   it marks the unit as done and unlocks the next one. It can be taken early to test out.

A course adds a **final checkpoint**: 25 minutes, mixed across every unit, 80% to pass, retake
after 24 hours.

## Mastery and review

Each lesson has one of four mastery levels, shown with the same colour scale everywhere (unit
table, home cards, track sequence, path):

| Level | Reached when |
|---|---|
| New | Not started |
| Learned | Finished once. The first review is due the next day. |
| Practised | Passed at least one spaced review |
| Mastered | Passed without hints at least 7 days after learning it |

Review intervals after a successful review are 1, 3, 7, 16 and 35 days, then every 90 days. A
failed review resets the interval to 1 day and drops the lesson one level, never below Learned.
Hints never cost XP, but a step that used the third hint (the worked answer) counts as assisted
and does not count toward mastery.

Review cards come from three places: shortcuts introduced in the lesson, the concept the lesson
taught, and any misconception the learner hit during it.

## Placement

The placement test lets people skip units they already know. It takes about 3 minutes and asks
at most six questions:

- It starts at Formulas, the unit most self-taught users have gaps in.
- After that it is a binary search over units. A right answer moves the floor up; a wrong answer
  or "I'm not sure" moves the ceiling down.
- Units at or below the floor are marked as known. They stay open, show as known on the path, and
  keep their checkpoint available for anyone who wants to confirm.
- The result names the unit to start at with one button.

Questions are mostly multiple choice, with at least one typed formula checked by value. Known
units are not given XP or mastery; mastery has to be earned in review.

## Practice

The Practice tab is made from the learner's history and never changes the path. It has:

- **Review**: the spaced cards due today.
- **Quick fix**: five items on the single weakest skill.
- **Shortcut run**: the timed run, with the personal best shown.
- **Sandbox**: a free sheet with the function reference beside it. Nothing is checked or saved.
- **Build a practice set**: pick skills, a length (5, 10 or 20 minutes) and a focus (mixed,
  accuracy or speed). The set is assembled from steps in lessons the learner has finished,
  favouring steps they missed. A speed focus swaps some items for timed versions.
- **Unit practice** for every unit in progress.
- The weakest skills, the slowest shortcuts, and links to the daily archive, past cases and
  MO-200 readiness.

Practice earns 5 XP per item. It does not change mastery directly, but a passed item counts as a
review if that lesson's review is due within two days.

## Certificates

Every course except MO-200 practice ends with a certificate. Requirements: every lesson in the
course, every unit checkpoint, and the final checkpoint at 80% or more.

Each certificate has an ID (for example `CW-7Q4K-2611`) and a public page at
`cellwise.app/verify` that shows the holder, the course, the issue date, each unit's checkpoint
score and the final score. The page says how checkpoints are checked (timed, in the browser,
re-run against changed inputs), which is what makes the certificate worth more than a completion
badge.

MO-200 practice produces a readiness report instead, by the five Microsoft objective domains.
It is clearly labelled as practice: the exam itself is booked and taken through Microsoft, and we
should not imply any affiliation.

## Free and Pro

| Free | Pro |
|---|---|
| Excel starter in full (Grid basics, Formatting) and its certificate | Every unit, course and certificate |
| The first lesson of every other unit | Unlimited practice sets and unit practice |
| Placement test | Shortcut runs and the review deck |
| Daily formula, weekly cases, leagues | MO-200 mock exams and readiness |
| Sandbox | Solution reveals for past cases |

Free learners see Pro lessons with a Pro label rather than a lock, and can preview them. The
paywall appears when they start a Pro lesson, not when they browse.

## Content model

Lessons are data, not code. The lesson builder writes the same format the player reads, so a new
lesson type needs a player component and nothing else.

A lesson record holds:

- `id`, `version`, `unit`, `title`, `summary`, `minutes`, `xp`
- `skills`: skill tags such as `refs.absolute`, which drive ratings, practice and teacher reports
- `requires`: the Excel version and features the lesson depends on
- `workbook`: starting cells, locked ranges and formats
- `steps[]`: each with a `type`, its task text, a declarative `check`, `misconceptions` and
  `hints`
- `review`: the cards the lesson adds to review
- `locales`: separator, decimal mark and translated function names

Checks are declarative and always re-run against changed inputs, which is how a formula is told
apart from a typed answer:

| Check | Passes when | Used by |
|---|---|---|
| value | A cell has the expected value and is a formula | guided, challenge, fix |
| column | Every row in a range matches a pattern such as `D{r}*$G$1`, by value | guided, fix |
| format | Number format, fill, font or a conditional formatting rule matches | format |
| shape | A table, spill range or cleaned column has the expected rows | clean, explore |
| chart | Chart type, series and axes match | chart |
| pivot | Rows, columns, values and grouping produce the target summary | pivot |
| choice | The chosen option is correct | predict, choice, recall |
| keys | The captured key sequence produced the expected result | drill, run |
| tokens | The assembled formula evaluates correctly | assemble |

Misconceptions are known wrong answers with a message, matched before the generic "not yet"
message. Their ids are counted across learners for the teacher's common mistakes report.

Hints come in a ladder of three: a nudge that points at the cell or idea, a specific hint that
names the function or key, and the worked answer.

### Versions and locales

Each lesson lists the Excel features it needs. Learners set their Excel version once. Lessons on
newer features show an alternative for older versions: XLOOKUP lessons have an INDEX and MATCH
variant, TEXTBEFORE lessons a LEFT/MID/FIND variant, GROUPBY a PivotTable variant. Dynamic array
lessons fall back to a read-only walkthrough, and LET and LAMBDA are marked optional.

Formulas are stored in English with commas and rendered per locale (`=SUMME(B2:B6; 1,5)` in
German). Checks compare values, so either form passes. Shortcut labels follow the platform
setting, not the locale.

## Release cadence

- **Daily formula**: one a day, written a few weeks ahead and scheduled.
- **Cases**: one a week, opening Monday and closing Sunday, with the solution reveal on close.
- **Lessons**: content fixes ship continuously. Each lesson has a version number; a learner
  mid-lesson finishes the version they started.
- **New Excel features**: covered first as short dated modules outside the path (Python in Excel,
  Copilot, REGEX functions), reviewed every quarter. A feature moves into a unit once it is in
  the versions most learners report using.

## Open questions

- Whether Keyboard only should be a course with a certificate or a standing track, since its
  progress model differs from the others.
- How strict the final checkpoint should be for learners who tested out of units with the
  placement test.
- Whether unit practice should count toward mastery directly, which would make review feel less
  separate but blur what mastery means.
