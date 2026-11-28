# Lesson types: learn and apply

These are the eight step types that most path lessons are built from. Each one runs inside the
shared lesson player (`player.js`), which owns the header, the progress bar, the footer with
Hint and Check, XP and the completion screen. A step type only decides what goes in the coach
panel and the stage, and how its answer is judged. The playground versions live in
`.scratchpad/playground/lt-learn.js` and can be opened from the Lesson types screen.

Two families are covered here. **Learn** types introduce an idea and walk through it.
**Apply** types give an open problem and accept any correct method. Drills, timed runs and
exams are in the companion spec for skill types.

## How checking works everywhere

Three rules apply to every type that checks a sheet.

1. **Check the outcome, not the keystrokes.** The checker reads cell values. `=B2*C2`,
   `=PRODUCT(B2:C2)` and `=C2*B2` all pass. The learner's own method is respected.
2. **Re-run with changed inputs.** After the values match, the checker clones the sheet,
   changes one or more inputs (a price, a label, the sort order of a lookup table) and checks
   again. This catches typed answers, hand-picked cells and ranges that slid when filled.
3. **Name the mistake when we know it.** Each step can carry misconception detectors: a
   typed rate inside a formula, a reference that slid to the next row, VLOOKUP without
   `FALSE`, the item column returned instead of the price. When one matches, the message says
   which cell, what it shows, why, and what to press. When nothing matches, the message falls
   back to the cell, its value and what it should be.

Guided and fix steps check live, so the footer turns green as soon as the sheet is right.
Challenges wait for Check, so a half-built answer is never judged.

## Hint ladder

Every checked type uses the same three-level ladder behind one Hint button.

| Press | Level | What it gives |
|---|---|---|
| 1 | Nudge | Where to look or what kind of thing is needed. No syntax. |
| 2 | Specific | The function, the range or the shortcut to use. |
| 3 | Show | The full answer. |

Hints don't cost XP. They do remove the "no hints" bonus and mark the step as assisted, which
keeps the skill out of "learned" until it has been done once without help in review. That is a
softer signal than a penalty and it keeps hints worth pressing.

## XP

A lesson has one XP value set by its length (20 to 40 XP for a five to eight step lesson). The
player adds 10 for a lesson with no wrong checks and 5 for one with no hints. Concept steps and
reveals don't earn anything on their own; they are part of the lesson. Two types add a bonus:
fix the sheet earns 10 per problem when played on its own, and a formula challenge adds 5 when
the solution is in the shortest quarter of everyone's.

## The types

### Concept

**For:** introducing one idea before the learner uses it.

**How a step works:** the coach panel holds two or three sentences. The stage holds a small
interactive illustration rather than a picture: cycle a reference through `G1`, `$G$1`,
`G$1` and `$G1` and watch where each copy would read across a 4 by 4 block; fill a formula
down and toggle Show formulas; pick a SKU and watch XLOOKUP light up the look-in column, the
matching row and the return column; switch brackets on and off and see the value change.

**Checked:** not checked. Continue is available straight away.

**Mobile:** yes. Every illustration works with taps.

**Appears:** as the first step of most path lessons and before any new function.

### Guided build

**For:** doing the thing for the first time with help close by.

**How a step works:** the coach panel gives the task, the idea behind it and the keys for the
learner's platform. The sheet carries over between guided steps in a lesson, so "Lock it with
$" builds one small order sheet across four steps: a subtotal, fill down, the tax with an
absolute reference, then AutoSum. Clicking a cell while typing a formula inserts its reference,
and each reference is coloured in both the formula and the grid.

**Checked:** live, on the result, then perturbed (for example, change the price in B2 and
confirm D2 follows). Detectors for that lesson: D2 holds a typed number; E2 has 0.08 typed in;
the rate slid to G2, G3 and so on; the formula is right on today's numbers but doesn't follow
G1 when the rate changes.

**Mobile:** no. A full grid needs a keyboard.

**Appears:** the core of every path lesson.

### Predict

**For:** making the learner commit to a mental model before seeing the answer. This is the
step that catches "I thought G1 would stay put".

**How a step works:** a formula and a sheet are shown. The learner picks an option or types a
value, then presses Check. The sheet then runs: the formula fills down row by row, the new
cells flash and Show formulas turns on so the moved references are visible.

**Checked:** against the answer. A wrong guess still reveals and explains, and the learner
continues. It counts as a miss for the review schedule, so the idea comes back sooner.

**Mobile:** yes.

**Appears:** just before a guided step that has a common trap, and in review.

### Explore

**For:** behaviour that is easier to see than to read: IF thresholds, rounding, what-if
questions.

**How a step works:** a slider drives one input cell. The sheet recalculates as it moves and a
small bar chart shows the watched cells. Once the slider has moved through its range, a
question asks what the learner saw. In the discount example, the total drops from $118.80 to
$108.00 as the quantity crosses 100, because the IF switches branch.

**Checked:** multiple choice on the observation. Check stays quiet until the slider has been
moved.

**Mobile:** yes.

**Appears:** functions with a threshold or a parameter, and what-if lessons in the analysis
world.

### Fix the sheet

**For:** reading formulas, which is most of the real job. People inherit sheets more often than
they build them.

**How a step works:** a sheet arrives with planted problems and a list of symptoms written the
way a colleague would report them: "One tax amount shows $0.00", "Shipping should total
$36.00, but F8 shows $24.00". The learner finds each cause and fixes it. Each symptom ticks off
as its cell is fixed, with a line on why it broke.

The demo plants four common problems:

| Cell | Symptom | Cause |
|---|---|---|
| C4 | Stapler priced at $1.20 instead of $8.00 | VLOOKUP without `FALSE` on an unsorted list |
| E4 | Tax shows $0.00 | Rate reference slid to an empty cell |
| D6 | `#REF!` in the subtotal and its tax | A referenced column was deleted |
| F5 | Shipping total is $12 short | 12 stored as text, which SUM skips |

**Checked:** each problem has its own detector, and fixes are re-run with changed inputs. For
C4, the detector changes the stapler's price and the lookup key; retyping 8 doesn't count, and
nor does a fix that only works for this key. Any working fix passes, including replacing
VLOOKUP with XLOOKUP.

**Hints:** the first press outlines the cells that still have problems. The second names the
next cell and what to compare. The third gives the fix.

**Mobile:** no.

**Appears:** end of a world, review sessions and the errors world. Teachers can turn a class's
real mistakes into a fix-the-sheet step from the misconception report.

### Formula challenge

**For:** applying an idea without step-by-step help, and the learning moment that comes from
seeing a shorter formula afterwards.

**How a step works:** an open task ("total revenue for the North region") with no prescribed
function. The coach panel says how it's checked. After a pass, a panel shows a histogram of
formula lengths with the learner's bar highlighted and a table of the most common solutions
with their share of players.

**Checked:** on Check only. Values first, then perturbed copies. In the North example, adding
`C2+C4+C6` gets the right number but fails when A3 changes to North, and the message says so.
In the order example, a lookup whose ranges weren't locked fails when two rows of the price
list swap.

**Mobile:** no.

**Appears:** near the end of a lesson, in the daily puzzle and in case levels.

### Assemble

**For:** function syntax and argument order, and anywhere typing a formula would be slow.

**How a step works:** a bank of tokens (function names, ranges, commas, quoted values) with a
few distractors. Tapping a token adds it; tapping a placed token takes it back; Backspace
removes the last one. The formula and its result preview as the learner builds.

**Checked:** the built formula runs in the sheet and is checked on its value and on a changed
input, so any working order passes. Errors get a specific message: `#NAME?` or `#VALUE!`
points at the order of name, bracket and arguments.

**Hints:** level two checks the tokens placed so far and either names the next token or points
at the first one out of place.

**Mobile:** yes. This is the main formula input on the phone.

**Appears:** syntax steps in path lessons, the mobile companion and review.

### Choice

**For:** questions where a grid adds nothing: which chart fits, which range is the return
range, why a VLOOKUP returned the wrong value.

**How a step works:** two to four options, each optionally visual (a small chart or a mini
sheet with a highlighted range). Number keys select. After answering, each option shows a line
explaining why it is or isn't right.

**Checked:** one right answer. A wrong pick shows its reason and the learner tries again.

**Mobile:** yes.

**Appears:** chart choice, reading ranges and the recall step at the end of a lesson. It
should stay a small share of any lesson; if a question can be answered in the grid, it should
be.

## Composing a lesson

A path lesson is five to eight steps and about five minutes. Two examples are in the
playground.

- **Lock it with $** (Formulas, lesson 5, 30 XP): guided, guided, predict, guided, guided. The
  predict step sits right before the step where most people make the mistake, so the learner
  has already seen the reference slide before they write the formula.
- **Look it up** (Lookups, lesson 1, 40 XP): concept, predict, guided, choice, assemble,
  challenge, recall.

The rules we use when writing a lesson:

1. **Order: concept, guided, apply, recall.** Introduce the idea, do it once with help, do it
   again without help, then check it stuck. Predict and explore can sit anywhere before the
   apply step.
2. **One new idea per lesson.** Anything else the lesson needs should already be learned.
3. **At least half the steps happen in the grid.** Choice and concept steps support the grid
   steps; they don't replace them.
4. **End with something the learner did unaided.** A challenge, a fix or an assemble step, so
   the completion screen reflects real ability.
5. **Every lesson adds to review.** The completion screen lists what joined the review deck
   (shortcuts, functions and any idea the learner missed), and the spaced repetition schedule
   brings it back as predict, assemble and choice steps.
6. **Keep the sheet small.** Five to eight rows of data is enough to show the idea. Bigger
   sheets belong in cases and projects.

## Current limitations

- The playground's formula engine covers about 50 functions. Lessons beyond that need the
  production engine (HyperFormula or IronCalc, still to be decided).
- Numbers stored as text and `#REF!` are emulated in the step's display layer. The production
  engine should model both directly.
- Solution histograms and share percentages in the playground are sample data.
- Fill down in a predict reveal is scripted. In production it should use the same fill code
  as the grid.
