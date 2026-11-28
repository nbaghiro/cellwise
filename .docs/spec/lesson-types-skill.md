# Lesson types: apply, drill and prove

This covers the eight skill-specific step types and the three formats built from them:
checkpoints, projects and mock exams. The concept types (guided, predict, explore, fix,
challenge, assemble, choice) are in their own spec. Every type runs inside the shared lesson
player, so the header, progress bar, footer, hint button and completion summary behave the
same way everywhere.

All of these are playable in the playground under Lessons. The code is in
`.scratchpad/playground/lt-skill.js`.

## Rules every type follows

- **Check the outcome, not the method.** A ribbon button, a shortcut and a formula all pass if
  the sheet ends up right. The only exceptions are drills and shortcut cards, where the method
  is the thing being practised.
- **Feedback names the cell.** "Model!B4 shows 3213.6, expected 3310.01. The growth reference
  slid when you filled down." Never "Incorrect, try again."
- **Live checks where they help.** Grid types re-check on every change and pass the step the
  moment the sheet is right. Types where a guess is possible (chart pick, pivot answer) wait
  for Check.
- **Hints climb.** The first hint says where to look, the second says what to do, and later
  ones show the answer. Hints never cost XP; they mark the step as assisted, which keeps it
  from counting toward mastery.
- **XP.** Each lesson has a base XP set by length. On top of that the player adds +10 for no
  wrong checks and +5 for no hints. Types can add their own bonuses, listed below.

## Apply

### Format to match (`format`)

**Purpose.** Number formats, bold, borders, fills and conditional formatting are learned by
looking at a finished sheet and recreating it. Explaining them in words is slower than showing.

**Mechanics.** A locked target sheet sits beside the learner's sheet. A small ribbon (Home and
Format tabs) offers Currency, Percent, Number, Bold, Bottom border, Fill and a "highlight cells
greater than" rule with a threshold box. Shortcuts work too. A Show differences toggle paints
every compared cell green or red, and the coach panel lists the first few differences in
words.

**Checking.** Each cell in the compare range is reduced to five properties: number format,
bold, bottom border, fill and whether a highlight rule currently applies. The step passes
when all five match the target for every cell. Highlights are checked as rules, so typing a
fill colour onto the right cells does not pass a conditional formatting step.

**Hints.** First, the cell to start with. Second, the exact action for that cell's first
difference.

**XP and time.** 20 XP base. Untimed.

**Mobile.** View only.

**Used in.** Formatting world, Tables world, MO-200 practice.

### Clean the data (`clean`)

**Purpose.** Most real Excel work starts with someone else's export. This type teaches the
patterns: stray spaces, inconsistent capitals, joined fields and numbers stored as text.

**Mechanics.** A raw column and an empty clean column. When the learner's first entry matches
the expected value, Flash Fill suggests the rest in grey and a banner offers to accept them
(Ctrl+E or the button). Writing a formula such as `=PROPER(TRIM(A2))` and filling down works
equally well.

**Checking.** Every value in the clean column, including its type. A number written as text
fails with the reason ("It's still text, so SUM will skip it"), even when it looks right.

**Hints.** What is wrong with the raw column, then the first cleaned value and Ctrl+E, then
the formula alternative.

**XP and time.** 25 XP base. Untimed.

**Mobile.** Flash Fill steps work with the formula keypad. Formula cleaning is desktop only.

**Used in.** Data tools world, as a lead-in to Power Query, and inside cases.

### Chart it (`chart`)

**Purpose.** Choosing a chart is a judgement; building one is a selection skill. The type
splits them into two step modes.

**Pick mode.** A question and a data preview, with five chart cards (column, line, pie,
scatter, bar) chosen by mouse or keys 1 to 5. Each wrong pick has its own explanation, for
example "A pie shows parts of one total. Months aren't shares of anything here."

**Build mode.** The learner selects a range and the preview redraws live from the selection.
Insert chart (or Alt+F1 on Windows) commits it. The check covers chart type and source range;
the accepted ranges include the header and label column, so the axis and series are named.
Common mistakes get specific feedback: no label column, too many series, missing header.

**XP and time.** 20 XP base. Untimed.

**Mobile.** Pick mode works on a phone. Build mode needs a desktop.

**Used in.** Charts world, dashboards, MO-200 practice.

### Pivot it (`pivot`)

**Purpose.** PivotTables are learned by moving fields around and watching the table change.

**Mechanics.** A field list, four areas (Filters, Columns, Rows, Values) and a live
PivotTable over a 24-row sales table. Fields are dragged, ticked, or focused and placed with
R, C, V or F. A Quarter filter adds a dropdown. The largest value is shaded. The learner then
picks the answer from options.

**Checking.** The table must include the needed value field and dimensions (or the needed
filter), and the picked answer must be right. A correct guess with the wrong table fails,
which stops answer-hunting.

**Hints.** Which fields are needed, then the exact layout.

**XP and time.** 30 XP base. Untimed.

**Mobile.** No.

**Used in.** PivotTables world, Data analysis course, cases.

## Drill

### Shortcut drill (`drill`)

**Purpose.** Muscle memory. Shortcuts are only useful once the hand finds them without
thinking.

**Mechanics.** Real key presses captured from the keyboard, labelled for the learner's
platform. The queue is ordered weakest first using each shortcut's mastery, and weaker
shortcuts get more repetitions (three below 40, two below 70, one above). Keys are shown on
first sight and after a miss; otherwise the learner recalls them. Plain letter keys are
ignored, so a stray keystroke never counts as a miss.

**Adaptation.** A miss lowers mastery and puts the shortcut back three places later. An answer
slower than three seconds sends it to the end of the queue once. Fast answers raise mastery by
more than slow ones. A table under the prompt shows reps, misses, best and average time per
shortcut.

**Checking.** Exact modifier set and key. Shifted symbols (Ctrl+Shift+$) match on the
physical key.

**XP and time.** 15 XP base, +5 for an average under two seconds. Each answer is timed; the
drill itself has no limit.

**Mobile.** No. Phones get shortcut recall cards instead.

**Browser limits.** Browsers reserve some combinations (Cmd+T, Cmd+W, Ctrl+N). Drills avoid
them on the web and mark them "practise in real Excel"; the desktop build can capture them.

**Used in.** Shortcuts track, the daily review, as a warm-up before task runs.

### Task run (`run`)

**Purpose.** Shortcuts in context: a sequence of real tasks in a real sheet, against the
clock.

**Mechanics.** Seven tasks on a 24-row revenue table: jump to the last row, back to A1, select
the revenue column, fill the formula down, format as currency, select the table, bold the
header. The timer starts on the first key. Each task ticks off as soon as the sheet matches
and records a split. Splits are compared with the personal best, in green when faster. Any
mouse click on the grid swaps the Mouse-free badge for "Mouse used".

**Checking.** Sheet state after each task: selection, formulas, formats.

**XP and time.** 20 XP base, +5 for a mouse-free run, +5 for a personal best. The slowest
split becomes the first item in the next day's drill.

**Mobile.** No.

**Used in.** Shortcuts track, Practice hub, finance course warm-ups.

### Recall cards (`recall`)

**Purpose.** Spaced repetition of things already learned: functions, shortcuts, concepts and
errors.

**Mechanics.** Three card kinds. Flip cards are answered mentally, flipped with Space and
self-rated. Typed cards take a short answer and mark it. Shortcut cards wait for a key press
and mark it. Ratings are Again, Hard, Good and Easy (keys 1 to 4), each showing the next
interval. Again puts the card back two places later in this session.

**Scheduling.** A simplified SM-2. From an interval of *n* days: Again is 10 minutes, Hard is
1.2*n* (at least one day), Good is 2.5*n*, Easy is 3.5*n*. New cards go to one day on Good and
four on Easy. Automatically marked cards limit the ratings: a wrong answer only allows Again,
a right one hides Again.

**XP and time.** 10 XP per deck. Untimed.

**Mobile.** Yes. This is the main phone activity, with shortcut cards swapped for typed
answers when no keyboard is attached.

**Used in.** Review on the home page, the mobile companion, and after every lesson (the
lesson's key ideas join the deck).

## Prove

### Exam task (`exam-task`)

**Purpose.** Practice in the style of the Microsoft Office Specialist exams: one instruction,
one objective, any method.

**Mechanics.** The coach panel shows the objective (for example "2.2 Format cells and ranges")
and the instruction. The sheet has a four-tab ribbon (Home, Insert, Format, View) so learners
who don't know a shortcut can still complete the task.

**Checking.** A small set of outcome checks shared with checkpoints and the mock exam: number
format over a range, bold, a formula that must use a named function and give the right value,
a filled column checked row by row, a table over an exact range, a frozen top row, a chart of
a given type and range, and a highlight rule with a threshold. A typed value where a formula
is required fails with that reason.

**XP and time.** 10 XP per task. Untimed on its own; timed inside exams.

**Mobile.** No.

**Used in.** MO-200 practice, checkpoints, mock exams.

### Checkpoint (`checkpoint`)

The last cell of every world on the path.

- **Content.** Five tasks drawn from the world's lessons, mixing their types (exam tasks,
  clean, drill, recall, format), with fresh numbers each attempt.
- **Time.** 12 minutes, shown as a clock in the lesson header from the intro card onward. It
  turns red in the last minute. Unfinished tasks count as missed.
- **Pass mark.** 80% of tasks right on the first check.
- **Hints.** Off. Feedback still names the cell when a check fails.
- **Retries.** Unlimited and immediate, with new numbers. No XP is lost. Each failed attempt
  adds the missed tasks to review.
- **Passing.** Opens the next world, marks every lesson in the world as practised and awards
  60 XP.

The intro card states all of this before the first task, so nothing about the rules is a
surprise.

### Project (`project`)

The end of each course, and the capstone of the Financial modelling course.

- **Shape.** A small workbook with a Brief, an Inputs sheet, a Model sheet and a Summary
  sheet. Sheet tabs switch with Ctrl+PgDn on Windows and Option+→ on Mac. Linked input cells
  on the Model sheet (green) mirror the Inputs sheet, so a change there flows through.
- **Milestones.** Five, worked in order: add the growth input, project cups per month, build
  revenue, costs and profit, add totals, then test the model by changing an input and
  watching the Summary update.
- **Checking.** Each milestone checks values, then changes inputs behind the scenes (price,
  growth, rent) and checks again. A typed-in number passes the first check and fails the
  second, with the message "Right numbers, but a price or rent is typed in."
- **Sittings.** Progress is saved per milestone, so a project can be finished over several
  days. The playground keeps it in memory only.
- **XP.** 120 XP on completion. It appears on the profile and counts toward the course
  certificate.

### Mock exam (`exam`)

The MO-200 practice course ends with timed mock exams.

- **Shape.** One shared workbook, a task list down the side, a 25-minute countdown (red in
  the last five minutes), Mark for review, Previous and Next, and Submit.
- **Checking.** Nothing is checked until submit, as in the real exam. Each task is then
  checked on outcome. Partial work on a task scores nothing.
- **Scoring.** Out of 1000, proportional to tasks passed, with a pass line at 700 to match the
  real exam.
- **Result.** Score against the pass line, results by the five MO-200 domains, task by task
  with objective numbers, and a five-minute lesson for each domain with a miss.
- **Readiness.** The profile shows MO-200 readiness, combining the best two mock scores with
  the share of objectives practised. The result page explains how it's calculated.
- **Retries.** Unlimited. Each mock draws different tasks once the content pool is large
  enough; the playground has one fixed set.
- **XP.** 150 XP for a submitted mock.

## Known gaps in the playground

- Checkpoint retries reuse the same numbers. Randomised task data is planned.
- The exam and project screens don't persist progress between visits.
- Pivot uses a fixed 24-row dataset and supports one row field, one column field and one
  value field.
- The format type compares five properties; fonts, alignment and custom number codes are not
  modelled yet.
- Ctrl+E for Flash Fill is the same on both platforms in Excel; the drill doesn't include it
  yet.
