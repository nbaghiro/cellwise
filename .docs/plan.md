# Gamified Excel learning: research and plan

Working codename: `excel-learning-tmp`. The brand name comes after the design direction is
settled. "Excel" is a Microsoft trademark, so it can describe the product ("practice for
Excel") but should not be part of the name.

The design explorer lives in `.scratchpad/explorer/index.html`. Open it directly in a browser;
it has no build step. Deep links: `?screen=map|lesson|keys|daily|arena|skills|teach|system`
and `&dir=greenbar|refs|night` and `&os=mac|win`.

## The idea in one paragraph

People learn Excel by doing things in a grid: moving around, writing formulas, fixing
mistakes and getting faster. Most courses teach it with video and then leave practice to the
learner. This product puts a real working spreadsheet at the centre of every lesson, checks
the result rather than the exact keystrokes, captures real keyboard shortcuts, and wraps that
in a progression and competition layer: a learning path, a daily puzzle, timed shortcut runs,
and esports-style cases. A second side of the product lets teachers and trainers assign that
work and see where a class is getting stuck.

## Who it is for

1. **Office workers upskilling.** The largest group. They use Excel daily, know a small part
   of it and want to be faster and less afraid of formulas.
2. **Students and job seekers.** Excel shows up in job descriptions and assessments. The
   Microsoft Office Specialist exams (MO-200 associate, MO-201 expert) give a concrete target.
3. **Finance, consulting and analyst recruits.** Banks and consultancies expect keyboard-only
   modelling from day one. This group pays the most today (Wall Street Prep, CFI, Macabacus).
4. **Teachers and corporate trainers.** They need assignments, progress and a way to see
   common mistakes across a group. This is the "teaching" half of the brief.
5. **Competitive spreadsheet fans.** A small group, but the Microsoft Excel World
   Championship has made Excel esports visible, and cases are good content for everyone else.

## The full breadth of Excel

The curriculum below is grouped into worlds. Each world is a sheet tab in the product (see
the Map screen). Items marked *modern* were added to Excel in roughly the last five years and
are where many experienced users have gaps.

### 1. Grid basics
- Workbook, sheet, cell, range, address (A1), R1C1 as an aside.
- Navigation and selection: arrows, Ctrl+arrow to data edges, Ctrl+Shift+arrow, Ctrl+Home/End,
  Name Box, Go To (F5) and Go To Special (blanks, formulas, constants, visible cells).
- Entering and editing data: Enter vs Tab, F2 edit mode, Alt+Enter line break, Ctrl+Enter to
  fill a selection.
- Data types: numbers, text, booleans, errors, and dates as serial numbers (a common source of
  confusion worth its own lesson).
- AutoFill, series, Flash Fill (Ctrl+E), copy, cut, Paste Special (values, formats, transpose,
  operations).
- Rows, columns and sheets: insert, delete, hide, group, freeze panes, split, sheet management.
- Find and Replace with wildcards.

### 2. Formatting
- Number formats, including custom codes (`0.0,,"M"`, `[Red]-0`, `;;;`).
- Alignment, wrap, borders, cell styles, Format Painter.
- Conditional formatting: highlight rules, top/bottom, data bars, color scales, icon sets,
  formula-based rules.
- Tables (Ctrl+T): banding, total row, structured references (`Sales[Amount]`), auto-expansion.

### 3. Formula fundamentals
- Operators and precedence, `&` for text, comparison results.
- Relative, absolute and mixed references, F4 to cycle them. This is the single most
  important concept to teach well, because it explains why filled formulas break.
- Errors and what each means: `#DIV/0!`, `#N/A`, `#NAME?`, `#REF!`, `#VALUE!`, `#SPILL!`,
  `#CALC!`, circular references.
- Auditing: trace precedents and dependents, Evaluate Formula, Show Formulas (Ctrl+`),
  Watch Window.
- Named ranges, cross-sheet and 3D references.

### 4. Functions
- Math: SUM, SUMPRODUCT, ROUND family, MOD, INT, ABS.
- Statistics: AVERAGE, MEDIAN, COUNT/COUNTA/COUNTBLANK, MIN/MAX, MINIFS/MAXIFS, RANK,
  LARGE/SMALL, PERCENTILE, STDEV.
- Logic: IF, IFS, AND/OR/NOT, SWITCH, IFERROR/IFNA.
- Conditional aggregation: SUMIFS, COUNTIFS, AVERAGEIFS, with wildcards and date criteria.
- Lookup: VLOOKUP/HLOOKUP (and the approximate-match default trap), INDEX/MATCH, XLOOKUP,
  XMATCH, CHOOSE, OFFSET and INDIRECT (and why to avoid volatile functions).
- Text: LEFT/RIGHT/MID, LEN, FIND/SEARCH, SUBSTITUTE, TRIM, CLEAN, UPPER/LOWER/PROPER, TEXT,
  TEXTJOIN, TEXTBEFORE/TEXTAFTER, TEXTSPLIT, REGEXTEST/REGEXEXTRACT/REGEXREPLACE (*modern*).
- Dates: TODAY, DATE, EDATE, EOMONTH, NETWORKDAYS, WORKDAY, WEEKDAY, DATEDIF, YEARFRAC.
- Financial: PMT, FV, PV, RATE, NPV/XNPV, IRR/XIRR.

### 5. Dynamic arrays and modern formulas (*modern*)
- Spill behaviour, the `#` spill reference, implicit intersection (`@`).
- FILTER, SORT, SORTBY, UNIQUE, SEQUENCE, RANDARRAY.
- LET, LAMBDA and the helpers MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY.
- Array shaping: VSTACK, HSTACK, TAKE, DROP, CHOOSECOLS, CHOOSEROWS, TOCOL, TOROW, WRAPROWS,
  EXPAND.
- GROUPBY, PIVOTBY and PERCENTOF: formula-based pivots.
- TRIMRANGE and trim references (`A:.A`), IMAGE, and the COPILOT function in recent builds.

### 6. Data management
- Sort (multi-level, custom lists), AutoFilter, Advanced Filter, Remove Duplicates.
- Data validation: dropdown lists, dependent lists, input messages.
- Text to Columns, Flash Fill, cleaning patterns (trim, case, splitting, numbers stored as text).
- Power Query: import, clean, unpivot, merge, append, parameters, refresh; the M language as
  an advanced topic.
- Linked data types (stocks, geography), Consolidate.

### 7. Analysis
- PivotTables: layout, grouping dates and numbers, Show Values As, calculated fields,
  slicers, timelines, GETPIVOTDATA.
- What-if: Goal Seek, Scenario Manager, one- and two-variable Data Tables.
- Solver, Analysis ToolPak, Forecast Sheet.

### 8. Charts and visual
- Choosing a chart: column, bar, line, pie, scatter, combo, waterfall, histogram, box and
  whisker, treemap, sunburst, funnel, map.
- Formatting, secondary axes, dynamic chart ranges, sparklines.
- Dashboards: layout, slicer-driven charts.

### 9. Data model and BI
- Power Pivot, relationships, the data model, DAX measures, CUBE functions.

### 10. Automation and AI
- Recording macros, VBA basics, Office Scripts (TypeScript, Excel on the web), Power Automate.
- Python in Excel (`=PY`), Copilot and agent features. These change fast, so they should be
  short, dated modules rather than core path content.

### 11. Collaboration and safety
- Co-authoring, comments and notes, version history, protection, external links, Check
  Accessibility, Inquire / Spreadsheet Compare.

### 12. Modelling discipline (pro track)
- Layout conventions (inputs, calculations, outputs; blue inputs, black formulas), one formula
  per row, error checks, sensitivity tables, scenario switches, handling circularity.
- A three-statement model as the capstone for the finance audience.

### Shortcuts worth drilling

Shortcuts are their own track because they are learned by repetition, not explanation. The
core set, Windows first and Mac second (Excel for Mac accepts many Ctrl combos too):

| Group | Action | Windows | Mac |
|---|---|---|---|
| Move | Jump to data edge | Ctrl+Arrow | Cmd+Arrow |
| Move | First / last used cell | Ctrl+Home / Ctrl+End | Fn+Ctrl+Left / Fn+Ctrl+Right |
| Select | Extend to data edge | Ctrl+Shift+Arrow | Cmd+Shift+Arrow |
| Select | Entire row / column | Shift+Space / Ctrl+Space | Shift+Space / Ctrl+Space |
| Select | Current region | Ctrl+A | Cmd+A |
| Edit | Edit cell | F2 | Ctrl+U (or F2) |
| Edit | Fill down / right | Ctrl+D / Ctrl+R | Cmd+D / Cmd+R |
| Edit | Fill selection with entry | Ctrl+Enter | Ctrl+Return |
| Edit | Line break in cell | Alt+Enter | Option+Return |
| Edit | Today's date | Ctrl+; | Ctrl+; |
| Formula | AutoSum | Alt+= | Cmd+Shift+T |
| Formula | Cycle $ references | F4 | Cmd+T |
| Formula | Show formulas | Ctrl+` | Ctrl+` |
| Formula | Insert function args | Ctrl+Shift+A | Ctrl+Shift+A |
| Format | Currency / percent / number | Ctrl+Shift+$ / % / ! | Ctrl+Shift+$ / % / ! |
| Format | Format Cells dialog | Ctrl+1 | Cmd+1 |
| Data | Create table | Ctrl+T | Cmd+T |
| Data | Toggle filter | Ctrl+Shift+L | Cmd+Shift+F |
| Data | Flash Fill | Ctrl+E | Ctrl+E |
| Rows | Insert / delete cells | Ctrl++ / Ctrl+- | Ctrl+Shift+= / Cmd+- |
| Sheets | Next / previous sheet | Ctrl+PgDn / Ctrl+PgUp | Option+Right / Option+Left |
| Ribbon | KeyTips (Windows) | Alt, then letters (Alt H O I autofit) | n/a |

Two platform facts shape the product. Windows Excel has KeyTips (press Alt and type the
letters shown on the ribbon), which power users rely on and which Mac lacks. And browsers
reserve some combinations (Ctrl+W, Ctrl+T, Ctrl+N, Ctrl+Tab, Cmd+Q) so a web app cannot
capture them. Chrome's Keyboard Lock API can capture most of them in fullscreen; a desktop
build can capture all of them. The drills should mark which shortcuts are "practice in real
Excel" when neither is available.

## The market

### Excel-specific products

| Product | Format | What to take from it | Gap |
|---|---|---|---|
| LinkedIn Learning, Coursera, Udemy, GoSkills | Video courses | Breadth and certificates | Practice is downloadable files, little feedback |
| Xelplus (Leila Gharani), MyOnlineTrainingHub, Excel Campus, Spreadsheeto | Creator-led video courses | Clear teaching voice, real business examples | Same: watching more than doing |
| Exceljet, Microsoft Learn, Chandoo, MrExcel | Reference and forums | Function reference depth, worked examples | Not a learning path |
| DataCamp | In-browser spreadsheet exercises | Real grid, checked in real time | Not gamified, Excel is a side catalogue |
| Excel Practice Online (excelexercises.com), Spreadsheet Center | In-browser exercises with feedback | Short exercises, AI formula hints | Thin progression, plain design |
| Sheetzoom, KeySkillset | Interactive, partly add-in based | KeySkillset coaches inside real Excel | Corporate-feeling, light on motivation |
| Wall Street Prep, CFI, Macabacus | Finance modelling + shortcut trainers | Keyboard-first culture, high willingness to pay | Narrow audience, dated UI |
| Key-Ninja, ShortcutFoo, Excel Obstacle Course, KeyRocket / Shortcut Coach | Shortcut trainers | Keyboard visualisation, speed runs, coaching while you work | Shortcuts in isolation, not tied to real tasks |
| Xcell, Solver E, Excel Exercises, Desk Dojo | Small mobile apps | Five-minute sessions, level structure | Small, mechanics unclear from listings |
| Microsoft Excel World Championship / FMWC | Esports cases | Timed puzzle "cases", multi-level questions, spectator appeal | A competition, not a learning product |

From what we could find, no product combines a real in-browser grid, real keyboard capture, a
structured path, competitive cases and teacher tools. The closest are DataCamp (real grid, no
game layer) and Excel Practice Online (exercises, light progression). The mobile apps that
call themselves gamified are small and their mechanics are not clear from their listings;
they should be tried hands-on before we rule them out.

### Patterns from outside Excel

- **Duolingo**: a single visible path, short lessons, streaks, weekly leagues, daily goals.
  The path makes the next step obvious, which matters more than any reward.
- **Brilliant**: problem first, explanation second, with manipulable visuals. Our grid is the
  manipulable visual.
- **LeetCode / Codewars**: problems with tests, then comparing your solution with others'.
  Seeing a shorter formula after solving one is a strong learning moment.
- **Zachtronics puzzle games (Opus Magnum, TIS-100)**: open-ended solutions scored on several
  axes with histograms of everyone's results. This maps well to formulas: length, cells used,
  time, and whether it survives changed inputs.
- **Monkeytype / Keybr**: speed with adaptive practice of your weakest keys. The shortcut
  track should adapt the same way.
- **Chess.com puzzles**: a rating per puzzle and per player, plus Puzzle Rush. A skill rating
  per topic is more honest than a single XP number.
- **NYT Games**: one shared daily puzzle with a spoiler-free share card.

## Product shape

### Pillars

1. **Learn by doing in a real grid.** Every lesson step happens in a working spreadsheet.
   Multiple choice only where a grid adds nothing (for example "which chart fits this data").
2. **Check the outcome, accept any correct method.** A check evaluates the learner's formula
   against the expected values, then re-runs it against perturbed inputs to catch hardcoded
   answers. `=B2*C2` and `=PRODUCT(B2:C2)` both pass; typing `144` does not.
3. **Hints that know the common mistakes.** The checker looks for known misconceptions
   (missing `$`, VLOOKUP without `FALSE`, numbers stored as text, ranges one row short) and
   says what happened and what to press. This is the teaching core and the hardest part to
   build well.
4. **Muscle memory is real.** Shortcuts are captured from the real keyboard, labelled for the
   learner's platform, and drilled with spaced repetition.
5. **Progress you can trust.** A skill rating per topic, driven by first-try accuracy and
   time, displayed as the spreadsheet itself (color scales, data bars, sparklines).

### Game layer

- **Path**: worlds as sheet tabs, lessons as cells on a grid, a boss case at the end of each
  world.
- **XP, streak and daily goal**: shown in a status bar modelled on Excel's (Sum, Count,
  Average of your selection).
- **Daily puzzle**: one formula puzzle per day for everyone, scored on length and attempts,
  with a share card and a histogram of everyone's formula lengths.
- **Shortcut runs**: timed sequences of real tasks, personal bests, a mouse-free badge.
- **Cases**: timed multi-level problems in the style of Excel esports, with leaderboards and
  solution reveal after the deadline.
- **Leagues**: weekly XP leagues, opt-in for people who do not want competition.
- **Certificates**: a practice track mapped to the MO-200 and MO-201 objectives.

### Teaching side

- Classes with join codes, assignments from the library, due dates.
- A roster view built like a spreadsheet: completion, accuracy, time, a heatmap by skill.
- A misconception report: "9 of 24 learners wrote `=D2*F1` in E3" with a one-click review
  assignment.
- An authoring kit where a lesson is built as a sheet: mark cells as given, answer or locked,
  attach checks and hints, preview as a learner.
- Integrations later: Google Classroom, LTI for LMSs, SSO for companies.

### Platforms

- **Web first.** The grid needs a keyboard; desktop web is where people learn Excel.
- **Desktop wrapper** (later) for capturing browser-reserved shortcuts.
- **Mobile** for the daily puzzle, function flashcards and review. Formula entry on a phone
  needs a custom keypad with function and reference keys; it should not attempt full lessons.
- **Excel add-in** (later): a task pane that coaches inside real Excel, the KeySkillset idea
  done with our content and game layer.

## Technical notes

The grid UI is the product's visual core, so we should own it: selection, edit mode,
reference colouring, fill handle, overlays for hints and game effects. The calculation engine
is a separate decision behind one interface:

- **HyperFormula**: mature, about 400 Excel-compatible functions, dual GPLv3 / commercial
  licence. A commercial licence would be needed.
- **IronCalc**: Rust compiled to WASM, MIT/Apache licensed, aims at Excel compatibility, newer
  and less complete.
- **Univer**: Apache-2.0, a full spreadsheet including UI. Useful as a reference, but we would
  be fighting its UI to build game overlays.
- **Our own evaluator**: what the explorer uses. Fine for a demo and for short lessons;
  matching Excel on edge cases (date systems, coercion rules, dynamic arrays) is a long tail.

The recommendation is our own grid with HyperFormula or IronCalc behind an engine interface,
decided after testing both against the function list in world 4 and 5. Locale matters early:
many countries use `;` as the argument separator and `,` as the decimal mark, and function
names are translated in localized Excel.

## Phases

1. **Design (now).** Settle the direction, the grid behaviour and the lesson player in the
   explorer.
2. **Core.** Grid and engine, lesson player with checks and misconception hints, worlds 1 to
   3, shortcut drills, accounts and progress.
3. **Game layer.** Daily puzzle, cases, leagues, share cards; worlds 4 and 5.
4. **Teaching.** Classes, assignments, roster, misconception reports, authoring kit.
5. **Reach.** Mobile companion, desktop wrapper, Excel add-in, certificate track.

## Open questions

- Which design direction, or which parts of each, to carry forward.
- Primary audience for launch: general office workers or finance recruits. The second pays
  more and has clearer content; the first is larger.
- Whether to support Google Sheets as a second dialect. Most formulas transfer; shortcuts and
  some functions differ.
- Licence budget for a calculation engine.
- Pricing model: consumer subscription, team seats, or both from the start.
