# Engine spike

Decision 6 in `build-plan.md` asked whether to keep extending our own formula engine or adopt
IronCalc, a Rust engine compiled to WebAssembly. This report compares the two on the same
Excel conformance tables and on the other things that matter for Cellwise: spill, names,
several sheets, `#REF!`, hints, bundle size, speed, server-side use, licence and the cost of
owning the engine.

My recommendation is to keep our own engine. It passes more of the tables, it's about 24 times
smaller over the wire, it already models the things IronCalc can't (a fixed clock, seeded random
numbers, circular references that show 0, names for constants, tables and 3-D references), and
the gaps it has are ones we can close in TypeScript inside this repo.

## What was compared

- **Our engine** is the playground engine ported to typed TypeScript in `packages/engine`
  (branch `m2/engine-ours`, commit a97b7b9). About 6,400 lines with 231 functions.
- **IronCalc** is `@ironcalc/wasm` 0.9.1 behind a small `Workbook` wrapper in
  `packages/engine-ironcalc`. That work is staged on `m2/engine-ironcalc` but not committed,
  because the package isn't in `boundaries.json` yet.
- **The tables** are 915 cases in `packages/engine/conformance` (branch `m2/tables`, commit
  c9b1503). Each case is a workbook, an optional formula and the value Microsoft 365 Excel shows.
  28 cases are marked `confidence: "check"` because their expected value comes from reading the
  documentation and still needs confirming in desktop Excel. The headline numbers leave those
  out, and they're reported separately below.

I combined `m2/tables` with each engine in a throwaway worktree and ran every case through a
`Runner` written for that engine. Neither engine branch was merged. Two details affect the
numbers:

- IronCalc rejects names that refer to a constant or a formula ("Invalid defined name formula").
  Run strictly, that throws during setup and fails every case in a table that defines such a
  name, even when the case doesn't use it. The main IronCalc figures skip names it rejects and
  carry on, which measures it only on what each case actually needs. The strict figure is given
  as well.
- Our engine has no insert or delete for rows and columns yet, so the 18 cases that do those
  edits throw and count as failures.

## Conformance

Confirmed cases only (887 of 915):

| Unit                  | Cases | Our engine   | IronCalc     |
| --------------------- | ----: | ------------ | ------------ |
| Grid basics           |     5 | 5 (100%)     | 5 (100%)     |
| Formulas              |   189 | 163 (86.2%)  | 161 (85.2%)  |
| Everyday functions    |   216 | 214 (99.1%)  | 208 (96.3%)  |
| Text                  |   151 | 149 (98.7%)  | 146 (96.7%)  |
| Dates and times       |    89 | 89 (100%)    | 83 (93.3%)   |
| Lookups               |    87 | 86 (98.9%)   | 82 (94.3%)   |
| Dynamic arrays        |    84 | 84 (100%)    | 81 (96.4%)   |
| **Launch units**      |   821 | 790 (96.2%)  | 767 (93.4%)  |
| Financial (wave 2)    |    37 | 37 (100%)    | 37 (100%)    |
| LET and LAMBDA (wave 2) |  29 | 29 (100%)    | 28 (96.6%)   |
| **All confirmed**     |   887 | 856 (96.5%)  | 832 (93.8%)  |
| IronCalc, strict      |   887 |              | 793 (89.4%)  |
| `check` cases         |    28 | 24           | 24           |

IronCalc's TODAY cases passed only because of the day the run happened. It can't fix the
clock, and the tables' clock is 28 November 2026, which is also today. NOW failed because the
time of day differs.

Of the 887 confirmed cases, 12 fail on both engines, 19 fail only on ours and 43 fail only on
IronCalc. 14 of our 19 are the row and column edits we haven't built. The other five are
AVERAGEA (twice), `ROUND(2.5,)` with an empty argument, the thousands-scaling comma in TEXT
(`"0.0,,"`) and `INDIRECT` in R1C1 style.

The 12 that fail on both: five cases on the union and intersection operators (`A1:C1 B1:B3`,
`(A1,C3)`), `INDIRECT` on a defined name, a sheet-scoped name reached from another sheet
(`Sheet2!Rate`), deleting the end sheet of a 3-D range, and four row edits that our engine can't
do yet and IronCalc gets wrong (a range losing its last row, and names over edited rows).

The six `check` cases where the engines differ: `VALUE("(5)")` and a circular reference showing
0 (ours agrees with the table, IronCalc doesn't), `ISOMITTED` and a named LAMBDA called with too
few arguments (IronCalc agrees, ours doesn't), and GROUPBY plus a spill reference to a blocked
anchor, which neither matches.

## Disagreements checked against Excel's documentation

I took 20 cases where the engines disagree, or both miss, and looked up the behaviour on Microsoft's support
pages, or in one case relied on well-established Excel behaviour, which I've marked.

| Case | Excel says | Right |
| --- | --- | --- |
| `AGGREGATE(9,6,D1:D3)` | Function 9 is SUM, option 6 ignores errors (AGGREGATE docs) | Ours. IronCalc has no AGGREGATE |
| `AVERAGEA(A1:A3)` with text and TRUE | Text in a reference counts as 0, TRUE as 1 (AVERAGEA docs) | IronCalc. Ours has no AVERAGEA |
| `SUMIF(A2:A9,"North",E2)` | A short sum_range is resized from its first cell (SUMIF docs) | Ours. IronCalc gives `#VALUE!` |
| `SUMIFS` with ranges of different sizes | Ranges must match in size (SUMIFS docs); Excel returns `#VALUE!` | Ours. IronCalc returns 120 |
| `VLOOKUP(...,0,FALSE)` | An index below 1 gives `#VALUE!` (VLOOKUP docs, common problems table) | Ours. IronCalc gives `#REF!` |
| `XLOOKUP` with a three-column return array | Returns every column of the matching row (XLOOKUP docs, example 2) | Ours. IronCalc gives `#VALUE!` |
| `XLOOKUP(1,{1,2,3},{"a","b","c"})` | lookup_array is "the array or range to search" | Ours. IronCalc gives `#N/A` |
| `TEXT(1500000,"0.0,,")&"M"` | Each trailing comma scales by 1,000 (number format docs) | IronCalc. Ours gives `1500000.0M` |
| `TEXT(1234.5,"$#,##0")` | Displays `$1,235`; Excel rounds half away from zero (established) | Ours. IronCalc gives `$1,234` |
| `TEXTJOIN(", ",TRUE,"a","","b")` | ignore_empty skips empty values (TEXTJOIN docs; skipping `""` is the standard IF idiom) | Ours. IronCalc keeps the blank |
| `DATE(1900,1,1)` | Serial 1 (DATE docs) | Ours. IronCalc gives 2 |
| `INDIRECT("R2C1",FALSE)` | FALSE reads ref_text as R1C1 (INDIRECT docs) | IronCalc. Ours gives `#REF!` |
| `SUM(INDIRECT("Sales"))` | ref_text can be a defined name (INDIRECT docs) | Neither. Both give `#REF!` |
| `ROUND(2.5,)` | An empty argument is 0, so 3 | IronCalc. Ours gives `#VALUE!` |
| `SORT(B2:B7,,-1)` | sort_index defaults to 1; -1 sorts descending (SORT docs) | Ours. IronCalc gives `#VALUE!` |
| `=SUM(Jan:Mar!B2)` | 3-D references work in SUM, AVERAGE, COUNT, MAX and others (established) | Ours. IronCalc gives `#ERROR!` |
| `=100*TaxRate`, TaxRate refers to `=0.2` | A name can refer to a constant or formula, as Name Manager allows (established) | Ours. IronCalc refuses the name |
| `=jan!B2` on a sheet named Jan | Sheet names aren't case-sensitive | Ours. IronCalc gives `#REF!` |
| Delete the last row of `SUM(A1:A5)` | The range shrinks to A1:A4 (established) | IronCalc gives `#VALUE!`. Ours can't delete rows yet |
| Circular reference (`check` case) | Excel warns and shows 0 | Ours. IronCalc shows `#CIRC!` |

Ours was right on 14 of the 20, IronCalc on 4, and neither on 2 (counting the row deletion
against both). I didn't find a case where the table was wrong. Two cases deserve a closer look:
`DATEDIF` with an invalid unit expects `#NUM!`, which the documentation doesn't state, so it
should carry the `check` mark; and the blocked spill reference (`SUM(E1#)` when E1 shows
`#SPILL!`) expects `#REF!` while both engines return `#SPILL!`. The documentation is silent on
it, so it waits for desktop Excel.

One caution about these numbers: our engine and the tables were written in the same workflow
from the same reading of the documentation, so they can share a mistake that IronCalc doesn't.
The spot checks above are the guard against that, and confirming the 28 `check` cases in
desktop Excel will tighten it further.

## Everything else

| | Our engine | IronCalc 0.9.1 |
| --- | --- | --- |
| Missing launch functions | GROUPBY | GROUPBY, AGGREGATE |
| Spill, `#SPILL!`, `A2#` | Yes | Yes |
| Names | Cells, ranges, constants, formulas, LAMBDA; workbook and sheet scope | Cells, ranges and LAMBDA only |
| Several sheets, rename | Yes, including 3-D references | Yes, no 3-D references, sheet names case-sensitive |
| `#REF!` from edits | Copy and fill shift references; no row or column insert or delete yet | Row and column insert and delete, sheet delete |
| Tables and structured references | Yes (`Table1[Col]`, `[@Col]`) | No API to create a table in the WebAssembly build |
| Numbers stored as text | Yes | Yes |
| Fixed clock, seeded RAND | Yes | No |
| Circular reference | Shows 0 and lists the cells | Shows `#CIRC!` |
| Manual calculation and F9 | Yes | Emulated with pause and resume |
| Precedents for hints | Dependency graph exists; needs a public method | Rebuilt by the wrapper from the tokenizer; no dependency graph upstream |
| Exact values | Read directly | No raw value getter; the wrapper forces a 15-digit number format on A:ZZ and parses the text |
| Bundle (gzip -9) | 30 KB for the whole API | 719 KB WebAssembly plus 10 KB of glue, before our code |
| Init | None beyond loading the module | 20 to 26 ms compile and setup in headless Chrome, plus the download |
| Server-side use | Plain TypeScript, runs in Node unchanged | Same package in Node with `initSync`; a native Node build also exists |
| Licence | Ours | MIT or Apache-2.0, permissive third-party notices |
| Maintenance | Us | IronCalc GmbH, releases every 3 to 6 months, pre-1.0, 330 open issues |

### Recalculation

I ran the same two workloads on both engines in Node 24 on an Apple M3 Pro, median of five runs.
Each is 1,000 rows of eight numbers plus 2,000 formulas. Both engines returned the same check
value on both workloads.

| Workload | Step | Our engine | IronCalc |
| --- | --- | ---: | ---: |
| Row SUMs, a 1,000-deep running total, a SUMIFS every 50th row | Load | 25 ms | 19 ms |
| | Full recalculation | 7 ms | 4 ms |
| | Edit A1 | 3.2 ms | 3.3 ms |
| 800 XLOOKUPs and 200 two-criteria SUMIFS over 1,000 rows | Load | 105 ms | 23 ms |
| | Full recalculation | 66 ms | 61 ms |
| | Edit A1 | 49 ms | 61 ms |

IronCalc loads faster and recalculates a full sheet faster, but it recalculates the whole
workbook on every edit, so our dependency graph catches up on edits. Exercise sheets are a few
dozen to a few hundred cells, so both are far inside what a keystroke needs. The bundle
difference matters more: 719 KB would weigh on the first-render budget that M8 sets, and the
marketing site's hero sheet imports the engine too.

### Cost of owning it

With our engine, every Excel edge case is ours to get right, and the 6,400 lines need care as
units add functions. In exchange, every fix is a TypeScript change in this repo, tested by the
same tables, and the engine can model teaching needs Excel doesn't have, such as a seeded clock
for repeatable checks.

With IronCalc, the core is maintained by others, but the gaps that block launch units sit in
Rust upstream: names for constants (Named ranges in Formulas), tables and structured references
(the Tables unit), 3-D references, a fixed clock and seed (GRID-RENDER-09), `0` for circular
references (GRID-RENDER-07), a raw value getter and a dependency graph. Each needs an upstream
change or a fork, plus the wrapper workarounds in the meantime. The wrong results above (SORT,
XLOOKUP, TEXTJOIN, SUMIFS sizes, DATE before March 1900) would need the same route.

What our engine still needs, roughly by size:

| Gap | Effort |
| --- | --- |
| Insert and delete rows and columns, and cut and move, with reference rewriting and `#REF!` (GRID-KEYS-16, `#REF!` exercises) | A few days. The formula rewriting in `shiftFormula` and `renameSheetInFormula` is the base |
| GROUPBY (Dynamic arrays unit) | About a day on top of SORT and UNIQUE |
| Union and intersection reference operators | A day: parser plus a multi-area reference value |
| A public `precedents` and `dependents` for hints | Hours. The graph exists |
| AVERAGEA family, empty arguments as 0 or omitted, TEXT scaling commas, INDIRECT in R1C1 and on names, `Sheet2!Rate`, ISOMITTED, deleting the end sheet of a 3-D range | Hours each |

## What it changes in the plan

- Decision 6 is settled: we keep our own engine. The grid, checks and exercise formats were
  ours in either case, so nothing else in the stack moves.
- M2 merges `m2/tables` and then `m2/engine-ours`. `m2/engine-ironcalc` isn't merged, and the
  dependency it adds to `pnpm-lock.yaml` goes with it.
- The conformance tables become a regression suite in `packages/engine`, with a list of known
  failures that only shrinks. `conformance` joins the engine's `tsconfig` include so the normal
  typecheck covers it.
- The engine gaps in the table above go into the rest of M2, row and column edits first, since
  the Formulas model unit in M3 teaches `#REF!`.
- The 28 `check` cases get confirmed in desktop Excel, along with `DATEDIF` with an invalid
  unit, before M3 relies on them.
- The grid's display code moves from `CellValue` to the engine's `Scalar` and `CellError`
  types.
- Nothing here changes the launch units in decision 5.

If IronCalc adds names for constants, tables and a raw value API later, it's worth a second
look, mainly for the speed of full recalculation. The tables and the `Runner` interface make
that comparison cheap to repeat.
