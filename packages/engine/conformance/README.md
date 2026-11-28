# Engine conformance tables

These tables say what Microsoft Excel returns for the formulas and behaviours the launch units
depend on. They hold data only, with no engine code, so the same tables can be run against our
own engine, IronCalc or anything else that implements the small `Runner` interface. They are the
yardstick for the engine spike and the regression suite for whichever engine we keep.

`conformance.test.ts` checks that the tables are well formed (unique ids, valid addresses, every
category and launch function present) and tests the runner itself. It doesn't run an engine.

## Files

| File          | What it holds                                                   |
| ------------- | --------------------------------------------------------------- |
| `types.ts`    | The case format and the `Runner` interface                      |
| `run.ts`      | `runCase` and `runAll`: load, evaluate, compare, report         |
| `build.ts`    | Helpers for writing cases: `block`, `serial`, `group` and so on |
| `tables/*.ts` | The cases, one file per area                                    |
| `index.ts`    | `cases`, every table in one list, and the exports above         |

## A case

```ts
{
    id: "sumifs-04",
    category: "conditional-aggregates",
    unit: "everyday-functions",
    setup: { sheets: [{ name: "Sheet1", cells: { A2: "North", E2: 120 /* … */ } }] },
    formula: '=SUMIFS(E2:E9,A2:A9,"North*")',
    target: "J1",
    expect: { value: 324 },
    note: "* matches any run of characters, so North East counts.",
}
```

- **setup** is the workbook before the formula goes in. `sheets` lists each sheet and its cells;
  the first sheet is the active one, and an address without a sheet name refers to it.
  `names` holds defined names as Name Manager shows them (`refersTo: "=Sheet1!$B$2:$B$5"`), with
  `scope` set for a sheet-level name. `now` fixes the clock that TODAY and NOW read.
- **Cell inputs** are what a cell stores. Numbers and booleans are themselves. A string that
  starts with `=` is a formula, and any other string is text exactly as written, so `"42"` is a
  number stored as text. `{ text: "=x" }` stores text that starts with `=`, and
  `{ error: "#N/A" }` stores an error constant. Dates are serial numbers, as Excel stores them;
  `serial(2026, 11, 28)` gives 46354.
- **actions** run in order after the cells and names load: delete or insert rows, delete
  columns, delete or rename a sheet, copy and paste a cell (relative references shift), or set a
  cell. Cases about `#REF!`, copying and recalculation use them.
- **formula**, when present, is entered into **target** after the actions. When the formula has
  to exist before an action (deleting the row it refers to, say), it sits in the setup cells
  instead, there is no `formula`, and `target` is the cell's address after the actions.
- **expect** is one of `{ value }`, `{ error }` or `{ spill }`. A spill is the grid of values
  from the target down and to the right; errors inside it are written `{ error: "#N/A" }`.
- **tolerance** is an absolute tolerance for numbers. Without it, numbers match to a relative
  1e-9, which absorbs floating-point noise but nothing Excel would show differently.
- **confidence: "check"** marks a case whose expected value comes from reasoning about the
  documentation rather than a documented example or well-known behaviour. Each one has a `note`
  saying what is expected and why. These should be confirmed in desktop Excel and the mark
  removed, or the value corrected.
- **note** gives the Excel behaviour a case relies on, citing the function's support page where
  the behaviour is unusual.

Ids are numbered within a group in the order cases are written, so add new cases at the end of
their group to keep existing ids stable.

## Running an engine

```ts
import { cases, runAll, type Runner } from "./index";

const runner: Runner = {
    load(setup) {
        /* build the workbook, define names, set the clock, apply setup.actions in order */
    },
    evaluate(cell) {
        /* "C1" or "Data!C1": the calculated value, null when empty, { error } for errors */
    },
};

const failed = runAll(runner, cases).filter((result) => !result.pass);
```

`runCase` turns the case's `formula` into a final `set` action, so a runner only needs `load`
and `evaluate`. A runner that throws on something it doesn't support yet gets a failed result
with the message in `thrown`, and the run carries on.

## What the tables assume

- Microsoft 365 Excel for desktop, en-US locale, the 1900 date system and automatic
  calculation. Text that reads as a date or a number with separators is parsed the en-US way.
- Dynamic arrays are on: a formula that returns an array spills, and `@` is the implicit
  intersection operator.
- A circular reference shows 0, as Excel does after its warning.

## Coverage

Categories: `aggregates`, `conditional-aggregates`, `logical`, `lookup`, `text`, `dates`,
`financial`, `math`, `dynamic-arrays`, `let-lambda`, `names`, `sheets`, `references`, `errors`,
`coercion`, `operators` and `implicit-intersection`.

Each case is tagged with the unit that teaches the behaviour, by its slug in exercise ids:
`grid-basics`, `formulas`, `everyday-functions`, `text`, `dates-and-times`, `lookups` and
`dynamic-arrays` are launch units. `let-and-lambda` and `financial-functions` are second-wave
units, included because the build plan's engine list names LET and financial basics. The LAMBDA
cases are few and can wait until that unit is scheduled.

Structured references to tables, hidden-row behaviour in SUBTOTAL and AGGREGATE, manual
calculation and seeded RAND are not covered yet; they need setup the format doesn't express
today (tables, hidden rows, calculation mode, a seed).
