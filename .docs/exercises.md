# Writing formats and exercises

An exercise is typed data: a format, a starting workbook and steps. Each step lists the checks
that decide a pass, up to three hints and a solution written as the actions a person takes. The
player loads the workbook into the engine, shows it in the grid and runs the checks as the
learner works. The same data runs on the server and in `check:content`, so nothing about passing
lives only in the browser.

## Where things live

| Path | What it holds |
| --- | --- |
| `packages/exercises/src/core/` | Step and exercise types, `ExerciseSheet`, the check runner, hints, `StepSession`, the format registry, solution replay, keys and rich text |
| `packages/exercises/src/checks/` | The declarative checks, one file per family, with tests |
| `packages/exercises/src/formats/<id>.ts` | One format's definition and any logic that must also run on the server |
| `apps/web/src/player/formats/<id>.tsx` | That format's renderer |
| `apps/web/src/player/` | The player chrome, `SheetView`, `Rich` and `MessageView` for renderers to share |
| `apps/web/src/dev/formats/` | The `/dev/formats/:format` harness |
| `packages/content/src/schema.ts` | The zod schema for courses, units and exercises |
| `packages/content/src/outline.ts` | The 15 launch units and 5 launch courses |
| `packages/content/src/units/<slug>/` | One file per exercise, listed in order in the folder's `index.ts` |

## Adding a format

A format is two files, found by name. Nothing else needs editing: the harness and the player glob
both folders, and each format loads in its own chunk.

1. `packages/exercises/src/formats/predict.ts` exports `defineFormat({...})` by default. The `id`
   must match the file name. Give it the `label`, `icon` (a Lucide name from the brand's icon
   set), `kicker`, `family` and `description` from the reference's `lessonType`, and a `sample`
   exercise whose data matches the reference demo. The e2e journeys play that sample.
2. Set `checked: false` for read-only steps such as a concept card, and `live: false` for
   formats that wait for Check, such as a challenge. `idle(step)` gives the footer line before
   anything happens.
3. Describe the format's own step fields with an interface that extends `StepBase`, and pass it
   to `defineFormat<PredictStep>`. Content builds steps with `predict.step({...})`, which fills
   in `format`, and renderers narrow with `predict.is(step)`.
4. Put judging that must also run without a browser in the format file, next to the definition,
   and implement `replay(step, action, session)` for solution actions that aren't sheet actions,
   such as clicking an option. `validate(step)` returns authoring problems for `check:content`.
5. `apps/web/src/player/formats/predict.tsx` exports a Solid component taking
   `FormatViewProps`: the step, its format, the `StepSession`, its current state, the step's
   `ExerciseSheet` and the keyboard (`"mac"` or `"win"`). Use `SheetView` for the grid and `Rich`
   for copy. Put the region test ids from `FMT` in `apps/web/src/testids.ts` on the elements the
   journeys read.

Open `/dev/formats/predict` to play the sample, or add `?exercise=formulas/order-of-operations` to
play a catalogue exercise. A format with a logic file and no renderer yet shows its sheet.

## How a step runs

`StepSession` holds the player's state with no DOM. For each step it builds the sheet: a fresh one
from `step.sheet`, the previous step's sheet for `"keep"`, or the exercise's `sheet` when the step
leaves it out. Live formats watch the sheet and pass as soon as every check holds; until then the
footer shows the first failing check's message with `data-state="live"`, which is not a miss.
Check runs the checks and counts a miss when they fail, marking the failing cells.

A renderer that judges on its own (choice, predict, drill) calls `session.bind({ check })` and
then `session.pass(message)`, `session.fail(message, cells)` or `session.note(message)`; a note is
the neutral line, such as "Pick an answer first.", and doesn't count. `bind({ hint })` replaces
the hint for a level. `session.mark(cell, "suspect")` outlines a cell, as fix does on its first
hint. The footer's primary button reads Check, then Continue, then Finish on the last step.

Hints come from `step.hints`, labelled Nudge, More specific and The answer. When a step has
fewer, the first failing check speaks instead. `readsOf(sheet, "E4")` and `describeReads` use the
engine's precedents, so a hint can say "`E4` reads `D4` and `H2`.".

## Checks

Checks are plain data in `step.checks`. Each returns a pass with the cells it covered, or the
first thing wrong with a reason, a message and the cells to mark. Every message can be replaced
per reason with `messages`, and placeholders such as `{cell}`, `{value}` and `{expected}` are
filled in.

| Kind | Passes when |
| --- | --- |
| `value` | Cells hold the expected values. `expect` is a value, one value per cell, or `{ formula: "=B2*C2" }` written for the first cell and filled across the range. `formula: true` fails typed constants. `changes` re-runs the sheet with new inputs, so a formula with the answer typed in fails with "Right answer, but it doesn't follow the data." |
| `formula` | Formulas use the `functions` asked for and none of `avoid`, read each `refs` entry in its style (`absolute` for `$G$1`, `row` for `G$1`, `column` for `$G1`, `relative`, `any`), contain none of `noNumbers` and match none of `banned` |
| `format` | Cells show the number format, or bold, however it was applied |
| `validation` | A rule of the given type covers every cell; list items are compared in any order, whether typed or read from cells |
| `sort` | The rows are in order by the keys, and every row the step started with is still there |
| `filter` | The filter state on a column matches, and the hidden rows agree with it |
| `rows` | A range holds these rows, in order or in any order (remove duplicates) |
| `name` | A defined name exists, covers the range and is used in the given cells |
| `table` | A table has the name and range |
| `protection` | The sheet is protected, with the given cells unlocked and others locked |
| `pageSetup` | The listed page settings match |
| `conditional` | A conditional formatting rule of the type, range and threshold exists |
| `freeze` | The panes are frozen at the given rows and columns |
| `chart` | The newest chart has the type and range |

Values, formulas, number formats, names and tables live in the engine and the workbook port.
Validation, conditional formatting, filters, protection, page setup, frozen panes and charts live
in the sheet's feature state, which the grid or a renderer changes with
`sheet.updateFeatures(...)`; `sheet.setRowHidden` hides filtered rows. `ruleFor` and `allows`
let the grid enforce validation, `isProtected` tells it a cell is locked, and `highlighted`
works out which cells a conditional formatting rule colours.

## Writing an exercise

One file per exercise in `packages/content/src/units/<slug>/`, added in order to that folder's
`index.ts`:

```ts
import { defineExercise } from "../../schema";

export default defineExercise({
    slug: "lock-it-with-dollar",
    title: "Lock it with $",
    description: "Keep one reference fixed while the rest move.",
    level: "core",
    minutes: 6,
    icon: "lock",
    access: "pro",
    format: "guided",
    sheet: { cells: { B2: 4.5, C2: 12, G1: 0.08 }, locked: ["B2:C2", "G1"], start: "D2" },
    steps: [
        {
            format: "guided",
            title: "Subtotal for one row",
            task: "In `D2`, multiply the price by the quantity.",
            checks: [
                {
                    kind: "value",
                    cells: "D2",
                    expect: { formula: "=B2*C2" },
                    formula: true,
                    changes: [{ set: { B2: 7 }, label: "the price in B2 changed to $7.00" }],
                },
            ],
            cells: ["D2"],
            pass: { lead: "Right: $54.00.", detail: "Change the price in `B2` and `D2` follows it." },
            hints: ["Select `D2` and type an equals sign.", "Type `=B2*C2`.", "`=B2*C2`, then Enter."],
            solution: [{ do: "enter", cell: "D2", text: "=B2*C2" }],
        },
    ],
});
```

- Slugs are stable. Progress and badges are stored against `unit/slug`, so a published slug never
  changes.
- `access` is `free` for every exercise in the starter course and for the first exercise of every
  unit, and `pro` otherwise. `accessByRule` gives the expected value and `check:content` compares.
- Copy is plain text with three marks: `` `D2` `` for addresses and formulas, `**bold**`, and
  `[[fillDown]]` for a shortcut, which reads Ctrl+D or Cmd+D for the learner. The shortcut names
  are in `core/keys.ts` and match the e2e suite's key table. Copy follows
  `~/.claude/writing-voice.md`: sentence case, specific, no em dashes.
- Write the solution as the actions a person takes: `enter`, `select`, `keys`, `press`, `type`
  and `click`. `replayStep` plays sheet actions itself (enter, select, fill down and right,
  bold, number formats, AutoSum, Delete, and clicking `grid-name-box`, typing a name and
  pressing Enter to name the selection) and asks the format for the rest. After AutoSum, add
  `press Enter`, since the grid leaves the formula open for editing as Excel does.
- Expect formulas rather than values wherever the answer depends on the data, and add a `changes`
  entry for each way a typed-in answer could pass by accident.

## The model unit: Formulas

`packages/content/src/units/formulas/` is the unit to copy when writing another one. It has all
14 exercises from section 3 of `catalog-review.md`, in the folder's `index.ts` order, and
`pnpm check:content` replays every one. The e2e journeys in CONTENT-FORMULAS play each solution
in the harness and type the expected values where a step asks for a formula.

What to copy from it:

- **One file per exercise, steps as named constants.** Each step is typed with its format's step
  type imported as a type only (`import type { GuidedStep } from
  "@cellwise/exercises/formats/guided"`), so the catalogue doesn't pull format code into the app
  bundle. The exercise lists the steps at the bottom with `defineExercise`.
- **Mixed formats where they help.** Lock it with $ runs guided, guided, predict, guided, guided,
  as in the reference lesson. Order of operations opens with a prediction, explains with a
  concept card and ends with a guided step. A step after one with a different sheet brings its
  own `sheet` rather than `"keep"`.
- **Formulas, not answers.** Steps that write formulas check them with `value` and
  `expect: { formula }`, `formula: true` and at least one `changes` entry, so typed values and
  formulas with the answer typed in both fail. A `formula` check adds what the value can't see:
  a function the task asks for, a `$` in the right place, or a banned pattern with its own
  message (3-D references refuses `Jan!B2+Feb!B2`).
- **Messages that say what to do.** Override the `wrong` message when a common mistake has a
  specific cause, such as missing brackets or a reference that slid when filled.
- **Fix steps** list each issue with its symptom in a colleague's words, a hint, the fix and the
  reason, and repeat every issue's checks in the step's `checks`.
- **Cases** start with the case intro card, take no hints on any step and keep the mix of
  formats to the unit's own.
- Level follows the reference: the first third of a unit is Starter, the middle third Core and
  the rest Stretch, with the case Stretch at 15 minutes. Icons come from the reference's
  `EX_ICONS`; new ones are added to the brand icon set.

