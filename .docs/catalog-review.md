# Catalog review

This reviews the Cellwise catalog against what Excel can do as of late November 2026. It maps
Excel's capabilities, rates how well the current 11 units and 105 exercises cover each one,
proposes a fuller catalog of courses, units and exercises, notes what our browser sheet and
engine can support, and suggests the order to write it in.

The current catalog is `.scratchpad/simple/data.js`. The product rules come from
`simplified.md`, `spec/packaging.md` and the two lesson type specs. Engine claims are limited to
what `.scratchpad/simple/engine.js`, `product.md`, the specs and `implementation-plan.md` show.
Claims about Excel link to Microsoft pages, listed again under Sources at the end. The
everyday, common and specialist ratings are my judgement, informed by the exam objectives. They
are not measured usage data.

## Summary

- **The biggest gaps** are whole areas with no exercises: printing and page layout, protection,
  collaboration, macros and Office Scripts, financial functions, statistics, the Data Model,
  Scenario Manager and Solver, Python and Copilot. Inside the units that do exist, the thin spots
  are text functions (one exercise covers all of them), dates, the newer array functions,
  auditing tools other than tracing, chart editing, and PivotTable settings.
- **Exam coverage.** More than half of the 59 bullets in the MO-200 outline have no matching
  exercise, mostly in workbook management, printing, tables and chart editing. The expert
  outline (MO-211) adds macros, protection, Consolidate, Scenario Manager, PMT and NPER, RANDARRAY, the newer chart types and
  PivotCharts, none of which are covered.
- **The proposal** is 27 units in 12 courses, 298 exercises and about 34 hours of
  practice. It keeps all 105 current exercises, mostly in their current units, splits
  the overloaded units (Formatting, Functions, Dynamic arrays, Charts and Modelling) and adds 16
  new units in all.
- **For launch**, I'd ship 15 units (183 exercises) instead of the current 11, and move
  Power Query and Modelling to the second wave. They need the most new machinery in the browser,
  while the foundations they would displace are what MO-200 tests and what the engine can support
  soonest.

## 1. Capability map

Weight is how much each area matters to someone who uses Excel at work. **Everyday** means most
users touch it most weeks. **Common** means a large share of regular users need it, often for
reporting. **Specialist** means a smaller group relies on it heavily.

| Area | What it includes | Weight |
|---|---|---|
| Grid and navigation | Cells, ranges, A1 addresses, sheets, moving and selecting with the keyboard, Name Box, Go To and Go To Special, Find and Replace, freeze panes, split and window views | Everyday |
| Data entry | Enter, Tab and Ctrl+Enter, edit mode, data types, dates as serial numbers, AutoFill and Fill Series, Flash Fill, Paste Special, insert and delete rows, columns and cells | Everyday |
| Cell formatting | Number and custom formats, alignment, wrap, merge and Center Across Selection, fonts, fills, borders, cell styles, Format Painter, row height and column width | Everyday |
| Formulas and references | Operators and precedence, relative, absolute and mixed references, references to other sheets and workbooks, 3-D references, error values, IFERROR | Everyday |
| Everyday functions | SUM, AVERAGE, COUNT, COUNTA, COUNTBLANK, MIN, MAX, rounding, IF, IFS, SWITCH, AND, OR, NOT, the IFS family of conditional totals (SUMIFS and so on), SUMPRODUCT, SUBTOTAL, AGGREGATE | Everyday |
| Text functions | LEFT, RIGHT, MID, LEN, FIND, SEARCH, case functions, TRIM, CLEAN, CONCAT, TEXTJOIN, TEXT, SUBSTITUTE, TEXTBEFORE, TEXTAFTER, TEXTSPLIT, VALUE, REGEXTEST, REGEXEXTRACT, REGEXREPLACE, TRANSLATE | Common |
| Date and time functions | DATE, TODAY, NOW, EDATE, EOMONTH, NETWORKDAYS, WORKDAY, WEEKDAY, WEEKNUM, DATEDIF, YEARFRAC, time arithmetic | Common |
| Lookup and reference | VLOOKUP, HLOOKUP, INDEX, MATCH, XLOOKUP, XMATCH, approximate and wildcard matching, CHOOSE, OFFSET, INDIRECT | Everyday |
| Financial functions | PMT, NPER, RATE, PV, FV, IPMT, PPMT, NPV, IRR, XNPV, XIRR, depreciation | Common in finance, specialist elsewhere |
| Statistical functions | MEDIAN, MODE, STDEV, VAR, RANK, PERCENTILE, FREQUENCY, CORREL, FORECAST.LINEAR, RAND, RANDBETWEEN | Common |
| Other function categories | Information (ISBLANK, ISNUMBER and similar), engineering, database (DSUM and similar), cube, web and compatibility functions | Specialist |
| Dynamic arrays | Spilling, the spill reference (`A2#`), `@`, FILTER, SORT, SORTBY, UNIQUE, SEQUENCE, RANDARRAY, VSTACK, HSTACK, TAKE, DROP, CHOOSECOLS, CHOOSEROWS, TOCOL, TOROW, WRAPROWS, EXPAND, GROUPBY, PIVOTBY, PERCENTOF, TRIMRANGE and trim references | Common, growing |
| LET, LAMBDA and helpers | LET, LAMBDA, named LAMBDA functions, MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY | Specialist |
| Tables | Create and name a table, styles and options, total row, calculated columns, structured references, automatic expansion, convert to range | Everyday |
| Data tools | Multi-level and custom sorts, AutoFilter, Advanced Filter, Remove Duplicates, data validation and dropdowns, Text to Columns, Flash Fill, checkboxes, Subtotals, group and outline, Consolidate | Everyday |
| Conditional formatting | Highlight, top and bottom rules, data bars, colour scales, icon sets, formula rules, managing rule order | Common |
| Charts | Choosing a chart, column, bar, line, pie, scatter, combo and secondary axis, chart elements, styles, alt text, chart sheets, sparklines, waterfall, histogram, Pareto, box and whisker, funnel, treemap, sunburst, map, dynamic ranges | Common |
| PivotTables and PivotCharts | Layout, value field settings, Show Values As, grouping, calculated fields, sorting and filtering, slicers, timelines, refresh and source, drill down, GETPIVOTDATA, PivotCharts | Common |
| Power Query | Import from files, folders, databases and the web, applied steps, data types, split, fill, unpivot, group by, merge, append, parameters, refresh, the M language | Common for reporting roles |
| Data Model, Power Pivot and DAX | Loading tables to the Data Model, relationships, measures and calculated columns, CALCULATE, time intelligence, KPIs, hierarchies, CUBE functions | Specialist |
| What-if analysis | Goal Seek, Scenario Manager, one- and two-variable data tables, Solver, Forecast Sheet, Analysis ToolPak | Common in finance and planning |
| Auditing and error checking | Trace precedents and dependents, Evaluate Formula, Watch Window, error checking rules, Show Formulas, circular references, calculation options | Common |
| Named ranges | Define names, Name Manager, scope, names in formulas, names for constants and LAMBDA functions | Common |
| Protection | Locked cells, protect sheet, allow edit ranges, protect workbook structure, restrict editing, file passwords | Common |
| Collaboration | Comments and notes, co-authoring, version history, sharing, Inspect Document, Check Accessibility | Everyday in cloud-based teams |
| Printing and page layout | Page setup, print area, print titles, headers and footers, page breaks, scaling, Page Layout view, saving as PDF and other formats | Common |
| Macros, VBA and Office Scripts | Recording and editing simple macros, macro security and .xlsm files, reading VBA, the Office Scripts recorder and code editor, Power Automate | Specialist |
| Python in Excel | The `=PY` function, cloud execution, Anaconda libraries, DataFrames and plots in cells | Specialist, new |
| Copilot in Excel | Asking for formulas, charts, PivotTables and edits in the Copilot pane, edit, plan and chat modes, Agent Mode, skills | Common where licensed, changing quickly |
| Importing and linking | Opening .txt and .csv files, external workbook links, hyperlinks, linked data types, the IMPORTCSV and IMPORTTEXT functions | Common |
| Keyboard productivity | Navigation, selection, editing, formatting and formula keys, KeyTips on Windows, Mac equivalents | Everyday for heavy users |
| Mac versus Windows | Different modifier keys and some different shortcuts, KeyTips on Windows only, Power Pivot and some add-ins not on Mac, map chart differences | Matters to every Mac user |
| Workbook settings | Quick Access Toolbar, views, workbook properties, file formats | Common, rarely taught |

Notes behind the map:

- Microsoft's function reference groups more than 500 functions into 14 categories. Statistical
  (about 110), math and trigonometry (about 90), financial and engineering (about 55 each) are
  the largest. LET, LAMBDA, MAP, REDUCE, SCAN, BYROW and BYCOL are listed under Logical. GROUPBY,
  PIVOTBY, TRIMRANGE and IMAGE are under Lookup and reference, and the three REGEX functions and
  TRANSLATE are under Text.
  ([Excel functions by category](https://support.microsoft.com/en-us/office/excel-functions-by-category-5f91f4e9-7b42-46d2-9bd1-63f26a86c0eb))
- GROUPBY and PIVOTBY build a grouped summary from one formula, and PIVOTBY adds grouping by
  column.
  ([Microsoft Excel blog](https://techcommunity.microsoft.com/blog/excelblog/new-aggregation-functions-groupby-and-pivotby/3965765),
  [PIVOTBY](https://support.microsoft.com/en-US/excel/functions/pivotby-function))
- TRIMRANGE removes empty rows and columns from the edges of a range. Trim references such as
  `A1:.E10` and `A:.A` are shorthand for it. It is listed for Excel for Microsoft 365 only.
  ([TRIMRANGE](https://support.microsoft.com/en-us/office/trimrange-function-d7812248-3bc5-4c6b-901c-1afa9564f999))
- REGEXEXTRACT returns the parts of a text that match a pattern.
  ([REGEXEXTRACT](https://support.microsoft.com/en-us/Excel/functions/regexextract-function))
- In-cell checkboxes are inserted from Insert > Checkbox, and the cell holds TRUE or FALSE.
  ([Using check boxes in Excel](https://support.microsoft.com/en-us/Excel/using-check-boxes-in-excel))
- The chart gallery has 17 families, including histogram and Pareto, box and whisker, waterfall,
  funnel, treemap, sunburst and map. Microsoft describes dynamic charts, which grow from Tables,
  dynamic arrays or PivotTables, as introduced with Office 2024.
  ([Available chart types](https://support.microsoft.com/en-us/office/available-chart-types-in-office-a6187218-807e-4103-9e0a-27cdb19afb90))
- Goal Seek handles one input. A data table handles at most two variables. Scenario Manager
  holds up to 32 values per scenario. Solver adjusts several cells under constraints and is an
  add-in.
  ([Introduction to What-If Analysis](https://support.microsoft.com/en-us/office/introduction-to-what-if-analysis-22bffa5f-e891-4acc-bf7a-e4645c446fb4))
- Power Query connects, transforms, combines and loads data, and records each change as an
  applied step written in M. It is in Excel for Windows, Mac and the web. Windows supports the
  widest range of sources; Mac supports files, SQL Server, the current workbook, OData and
  SharePoint.
  ([About Power Query in Excel](https://support.microsoft.com/en-us/office/about-power-query-in-excel-7104fbee-9e62-4cb9-a02e-5bfb1a6c536a))
  The full Power Query editor became generally available on the web in January 2026.
  ([What's new, January 2026](https://techcommunity.microsoft.com/blog/excelblog/whats-new-in-excel-january-2026/4474246))
- Power Pivot adds relationships, DAX measures and calculated columns, KPIs and hierarchies.
  Microsoft's page lists Windows versions only.
  ([Power Pivot](https://support.microsoft.com/en-us/office/power-pivot-powerful-data-analysis-and-data-modeling-in-excel-d7b119ed-1b3b-4f23-b634-445ab141b59b))
  Answers on Microsoft Q&A say it isn't available on Mac; that is a community answer, not a
  support article.
  ([Microsoft Q&A](https://learn.microsoft.com/en-gb/answers/questions/5819949/power-pivot-on-macos))
- VBA macros can't be created, run or edited in Excel for the web, though workbooks that contain
  them can be opened.
  ([Work with VBA macros in Excel for the web](https://support.microsoft.com/en-us/excel/work-with-vba-macros-in-excel-for-the-web))
  Office Scripts have an action recorder and a code editor, can run from a button, and connect
  to Power Automate. Scheduling inside Office Scripts is temporarily disabled in favour of Power
  Automate.
  ([Office Scripts in Excel](https://learn.microsoft.com/en-us/office/dev/scripts/overview/excel))
- Python in Excel runs in the Microsoft Cloud with Anaconda libraries, needs internet access,
  and works on Windows, Mac and the web. Python cells show an error when recalculated on iPad,
  iPhone and Android.
  ([Introduction to Python in Excel](https://support.microsoft.com/en-us/office/introduction-to-python-in-excel-55643c2e-ff56-4168-b1ce-9428c8308545))
- Copilot in Excel edits worksheets, writes formulas, builds charts and PivotTables, and works in
  edit, plan and chat modes, with a choice of Claude or GPT models on some plans. It needs a
  qualifying licence and automatic calculation, and Microsoft says to verify its output.
  ([Copilot in Excel FAQ](https://support.microsoft.com/excel/copilot/frequently-asked-questions-about-copilot-in-excel))
  Agent Mode became generally available on Windows in January 2026.
  ([What's new, January 2026](https://techcommunity.microsoft.com/blog/excelblog/whats-new-in-excel-january-2026/4474246))
  October 2026 added Copilot skills, including a clean data skill.
  ([What's new, October 2026](https://techcommunity.microsoft.com/blog/ExcelBlog/whats-new-in-excel-october-2026/4549758))
- The COPILOT worksheet function was retired on 14 September 2026. Cells that use it return
  `#NAME?` when they recalculate. `plan.md` lists it as a modern feature, so that line is out of
  date.
  ([COPILOT function](https://support.microsoft.com/en-us/excel/copilot-function))
- Features still in the Insider channel at the time of writing: IMPORTCSV and IMPORTTEXT (load a
  file into a refreshable dynamic array), FLATTEN, HAS, HASANY and HASALL with arrays in cells,
  and Center Across Selection in the merge menu. Naming a table at creation reached Windows and
  Mac in October 2026.
  ([IMPORTCSV](https://support.microsoft.com/en-us/excel/importcsv-function),
  [What's new, September 2026](https://techcommunity.microsoft.com/blog/excelblog/whats-new-in-excel-september-2026/4549755),
  [What's new, October 2026](https://techcommunity.microsoft.com/blog/ExcelBlog/whats-new-in-excel-october-2026/4549758))
- On the Mac, many Windows Ctrl shortcuts use Cmd or Option instead, some clash with macOS
  shortcuts, and function keys may need Fn. KeyTips (press Alt, then letters) are a Windows
  feature. Excel for the web warns that browser shortcuts can conflict with Excel's.
  ([Keyboard shortcuts in Excel](https://support.microsoft.com/en-us/office/keyboard-shortcuts-in-excel-1798d9d5-842a-42b8-9c99-9b7213f0040f))
- Co-authoring lets several people edit one workbook within seconds of each other in Excel for
  Microsoft 365 and the mobile apps. Older desktop versions can't join.
  ([Co-authoring](https://support.microsoft.com/office/7152aa8b-b791-414c-a3bb-3024e46fb104))

### The exams

The product names MO-200, which is the Office 2019 exam. Microsoft also runs MO-210 (Excel
Associate, Microsoft 365 Apps) and MO-211 (Excel Expert, Microsoft 365 Apps). The MO-210 page
lists the same five domains as MO-200. Its skills outline link currently points to an unrelated
PDF, so I used the MO-200 outline for the associate objectives. For the expert level I used the
MO-211 outline; the MO-201 exam page describes the same objective areas.
([MO-200](https://learn.microsoft.com/en-us/credentials/certifications/mos-excel-2019/),
[MO-200 outline](https://arch-center.azureedge.net/Learning/Credentials/mo-200-microsoft-excel-2019-skills-measured.pdf),
[MO-210](https://learn.microsoft.com/en-us/credentials/certifications/mos-excel-associate-m365-apps/),
[MO-201](https://learn.microsoft.com/en-us/credentials/certifications/exams/mo-201/),
[MO-211](https://learn.microsoft.com/en-us/credentials/certifications/exams/mo-211/),
[MO-211 outline](https://arch-center.azureedge.net/Learning/Credentials/MO-211_OD_MOS365_ExcelExpert.pdf))

| Exam | Domains and weights |
|---|---|
| MO-200 and MO-210 (Associate) | Manage worksheets and workbooks 10 to 15%, manage data cells and ranges 20 to 25%, manage tables and table data 15 to 20%, formulas and functions 20 to 25%, manage charts 20 to 25% |
| MO-211 (Expert) | Workbook options and settings 10 to 15%, manage and format data 30 to 35%, advanced formulas and macros 25 to 30%, advanced charts and tables 25 to 30% |

I'd rename the course to "Excel Associate exam practice" and mention both MO-200 and MO-210 in
its description, since new candidates are likely to book the Microsoft 365 Apps version.

## 2. Current coverage

Ratings: **covered** means the area's common tasks each have an exercise. **Thin** means one or
two exercises touch it but common tasks are missing. **Missing** means nothing in the catalog.
Unit and exercise names are from `data.js`.

| Area | Current exercises | Rating | Notable gaps |
|---|---|---|---|
| Grid and navigation | Grid basics: Cells and ranges, Moving around, Selecting fast, Rows, columns, sheets, Freeze panes | Covered | Find and Replace, Go To Special, split and window views |
| Data entry | Grid basics: Entering data, Dates are numbers, AutoFill and series, Flash Fill, Paste Special | Covered | Advanced Fill Series options (MO-211), insert and delete cells |
| Cell formatting | Formatting: Number formats, Custom formats, Alignment and wrap, Borders and styles | Thin | Merge and Center Across Selection, cell styles, Format Painter, clear formats, row height and column width (all MO-200), custom date and time codes |
| Formulas and references | Formulas: Order of operations, Joining text, Comparing values, Fill down, Lock it with $, Mixed references, Reading errors, Other sheets, Fix the budget | Covered | 3-D references, other workbooks (MO-211), IFERROR and IFNA as a lesson, `#SPILL!` and `#CALC!` |
| Everyday functions | Functions: SUM, AVERAGE, COUNT, MIN, MAX, LARGE, Rounding, IF, AND, OR, NOT, IFS and SWITCH, SUMIFS, COUNTIFS, AVERAGEIFS | Covered | COUNTA and COUNTBLANK (MO-200), MAXIFS and MINIFS (MO-211), SUMPRODUCT, SUBTOTAL and AGGREGATE, wildcard and date criteria |
| Text functions | Functions: Text functions. Formulas: Joining text. Data tools: Cleaning text | Thin | One exercise for every text function. MO-200 names LEFT, RIGHT, MID, UPPER, LOWER, LEN, CONCAT and TEXTJOIN. TEXT, SUBSTITUTE, TEXTSPLIT, VALUE and the REGEX functions have nothing |
| Date and time functions | Functions: Date functions. Grid basics: Dates are numbers | Thin | TODAY and NOW, WEEKDAY and WORKDAY (MO-211), DATEDIF, times and durations, dates stored as text |
| Lookup and reference | Lookups unit, all 9 exercises | Covered | HLOOKUP (MO-211), deliberate approximate match for bands, lookups on two conditions, CHOOSE, OFFSET and INDIRECT |
| Financial functions | None | Missing | PMT and NPER are MO-211 objectives. The Financial modelling course has no NPV, IRR or loan schedule |
| Statistical functions | MIN, MAX, LARGE only | Missing | MEDIAN, STDEV, RANK, PERCENTILE, FREQUENCY, CORREL, forecasting |
| Other function categories | None | Missing | Information functions could appear inside other units. The rest is fine to leave out |
| Dynamic arrays | Dynamic arrays: Spilling, FILTER, SORT and SORTBY, UNIQUE, SEQUENCE, VSTACK and HSTACK, GROUPBY | Covered | The spill reference and `@`, RANDARRAY (MO-211), TAKE, DROP, CHOOSECOLS, TOCOL and WRAPROWS, PIVOTBY and PERCENTOF, trim references |
| LET, LAMBDA and helpers | Dynamic arrays: LET, LAMBDA | Thin | Named LAMBDAs and every helper (MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY) |
| Tables | Formatting: Tables, Structured references | Thin | Naming a table, styles and options, total row, convert to range (all MO-200), calculated columns |
| Data tools | Data tools: Sort, Filter, Remove duplicates, Data validation, Dependent dropdowns, Text to Columns, Cleaning text | Covered | Custom sort lists, input messages and error alerts, checkboxes, Subtotals and outline, Consolidate (MO-211) |
| Conditional formatting | Formatting: Conditional formatting, Colour scales and data bars, Formula-based rules | Thin | Top and bottom rules, icon sets, removing and managing rules (MO-200, MO-211) |
| Charts | Charts unit, all 9 exercises | Thin | Chart elements, switch row and column, add a series, styles and layouts, alt text, chart sheets (all MO-200). Pie, histogram, box and whisker, funnel, sunburst (MO-211), treemap, map |
| PivotTables and PivotCharts | PivotTables unit, all 9 exercises | Thin | Value field settings, sorting and filtering, layout and totals, refresh and change source, drill down, PivotCharts (MO-211) |
| Power Query | Power Query unit, all 7 exercises | Thin | Data types, split columns, fill down, group by, combine a folder, reading M, loading to the Data Model |
| Data Model and DAX | None | Missing | Relationships, measures, CALCULATE |
| What-if analysis | Modelling: Scenarios, Data tables, Goal Seek | Thin | Scenario Manager (MO-211), two-variable data tables, Solver, Forecast Sheet |
| Auditing and error checking | Formulas: Trace a formula, Reading errors, Fix the budget. Modelling: Error checks | Thin | Evaluate Formula, Watch Window, error checking rules (all MO-211), circular references, calculation options |
| Named ranges | Formulas: Named ranges | Thin | Name Manager, scope, names for constants and functions |
| Protection | None | Missing | Locked cells, protect sheet and ranges, workbook structure, restrict editing (MO-211) |
| Collaboration | None | Missing | Comments and notes, co-authoring, version history (MO-211 "manage workbook versions"), Inspect Document (MO-200), accessibility |
| Printing and page layout | None | Missing | Page setup, print area, headers and footers, print settings, file formats (all MO-200) |
| Macros, VBA and Office Scripts | None | Missing | Record, name and edit simple macros, enable macros, copy macros between workbooks (MO-211) |
| Python in Excel | None | Missing | Concept-level only is realistic (see section 4) |
| Copilot in Excel | None | Missing | Concept-level and checking AI output (see section 4) |
| Importing and linking | Power Query: Importing data. Lookups: Lookups across sheets | Thin | Opening .txt and .csv (MO-200), external workbook links, hyperlinks (MO-200), linked data types |
| Keyboard productivity | Grid basics: Moving around, Selecting fast (drill). Keyboard only course is unit 1 alone | Thin | Formula, formatting, table and sheet keys, KeyTips, task runs across topics |
| Mac versus Windows | Platform key labels in drills (`spec/lesson-types-skill.md`) | Thin | No exercise covers the differences themselves |
| Workbook settings | None | Missing | Quick Access Toolbar, views, properties, Show Formulas (MO-200) |

### Exam objectives with no exercise

**MO-200** (by its outline): import .txt and .csv files; search within a workbook; navigate to
named elements; hyperlinks; page setup; headers and footers; row height and column width;
Quick Access Toolbar; workbook views and properties; display formulas; print area; alternative
file formats; print settings; inspect workbooks; insert and delete cells; merge and unmerge;
orientation and indentation; Format Painter; cell styles; clear formatting; name a table;
remove conditional formatting; table styles and style options; convert a table to a range;
total rows; COUNTA and COUNTBLANK; RIGHT, LEFT, MID, UPPER, LOWER and LEN as their own tasks;
CONCAT and TEXTJOIN; chart sheets; adding a series; switch rows and columns; chart elements,
layouts and styles; chart alt text.

**MO-211** (by its outline): copy and enable macros; reference other workbooks; manage
versions; restrict editing; protect sheets, ranges and workbook structure; calculation options;
advanced Fill Series; RANDARRAY; group and ungroup; subtotals; manage conditional formatting
rules; MAXIFS and MINIFS; HLOOKUP; NOW, WEEKDAY and WORKDAY; Consolidate; Scenario Manager;
NPER and PMT; Watch Window; error checking rules; Evaluate Formula; record, name and edit
macros; dual-axis is covered, but box and whisker, funnel, histogram and sunburst are not;
value field settings; PivotCharts and their options, styles and drill down.

## 3. Proposed catalog

### Formats

The exercise formats are the ones in `data.js` and the two specs: `concept`, `guided`,
`predict`, `explore`, `assemble`, `choice`, `fix`, `challenge`, `format`, `clean`, `chart`,
`pivot`, `drill`, `run` and `exam-task`. A case is written as **case** below; in `data.js` its
format is `checkpoint`. `run` and `exam-task` exist in the specs but no current exercise uses
them as its main format. Recall, project and mock exam stay out, as `simplified.md` decided.

Minutes follow `data.js`: cases are 15 minutes and other exercises 4 to 8. Unit totals below
assume 6 minutes per exercise plus 15 per case.

In each table, the note says where the exercise comes from: **current** (same title and unit),
**moved** (current exercise, new unit), **changed** (current exercise, wider scope or new
title) or **new**. Exam tags mark objectives from the outlines above.

### Courses

Courses still reference units, and a unit can sit in several courses. Everything stays open.

| Course | Goal | Audience | Units |
|---|---|---|---|
| Excel starter (free) | Find your way round the grid, enter data and make a sheet readable | People new to Excel, and free users | Grid basics, Formatting |
| Excel foundations | Build sheets that calculate correctly and keep working as data changes | Office workers who use Excel weekly | Grid basics, Formatting, Tables, Formulas, Everyday functions, Lookups, Data tools |
| Text, dates and clean data | Turn someone else's export into data you can count on | Anyone who receives exports from other systems | Text, Dates and times, Data tools, Power Query |
| Data analysis | Summarise and explore a dataset with formulas, PivotTables and charts | Analysts and people who report on data | Tables, Dynamic arrays, PivotTables, Charts, Conditional formatting, Statistics |
| Reports and dashboards | Present numbers so a reader sees the point on one page | Managers and analysts who send reports | Conditional formatting, Charts, Charts in depth and dashboards, PivotTables, Workbook setup and printing |
| Power Query and the Data Model | Build a refreshable pipeline from raw files to a model-based report | Reporting roles with monthly or multi-source data | Power Query, Data Model and DAX, PivotTables |
| Modern formulas | Write array formulas and your own functions | Experienced users moving to Microsoft 365 functions | Dynamic arrays, LET and LAMBDA, Text, Lookups |
| Financial modelling | Build models that others can read, check and change | Finance, consulting and analyst recruits | Formulas, Lookups, Financial functions, What-if analysis, Checking formulas, Modelling |
| Excel Associate exam practice | Practise every MO-200 and MO-210 objective | Students and job seekers booking the associate exam | Grid basics, Formatting, Conditional formatting, Tables, Formulas, Everyday functions, Text, Charts, Workbook setup and printing |
| Excel Expert exam practice | Practise the MO-201 and MO-211 objectives that go beyond the associate level | People who passed the associate exam or work at that level | Data tools, Conditional formatting, Lookups, Dates and times, What-if analysis, Checking formulas, PivotTables, Charts in depth and dashboards, Protect and share, Macros and automation |
| Keyboard only | Work through common tasks without the mouse | Analysts, finance recruits and anyone who wants to be faster | Keyboard, Grid basics |
| Automation and AI | Know what macros, Office Scripts, Python and Copilot can do, and check their output | Experienced users deciding what to automate | Macros and automation, Python and Copilot, Checking formulas |

Two courses go beyond the 2 to 7 units that `packaging.md` gives as a course size: Excel
Associate exam practice (9) and Excel Expert exam practice (10). The expert outline also names
Flash Fill, custom formats, the IFS family, LET, RANDARRAY, FILTER, SORTBY, PMT, NPER and links
to other workbooks; those exercises sit in Grid basics, Formatting, Everyday functions, LET and
LAMBDA, Dynamic arrays, Financial functions and Formulas, and are tagged MO-211 there. Exam courses mirror an outline, so I'd
accept the larger size there, as the current MO-200 practice course (7 units) already sits at
the limit.

The free starter course stays as it is. Grid basics and Formatting are the cheapest units to
make complete in the browser, which matters for the one course every visitor can finish.

### Units

Units are listed in the order a learner might meet them. Unit numbers here are labels for this
document, not a required order.

#### 1. Grid basics

Moving, selecting and entering data without fighting the grid.

| Exercise | Format | Note |
|---|---|---|
| Cells and ranges | guided | current |
| Moving around | drill | current |
| Selecting fast | drill | current |
| Entering data | guided | current |
| Dates are numbers | predict | current |
| AutoFill and series | guided | changed: adds Fill Series step values and stop values (MO-211) |
| Flash Fill | clean | current (MO-211) |
| Paste Special | guided | current (MO-200) |
| Find and Replace | guided | new: wildcards and match entire cell (MO-200 search) |
| Go To Special | guided | new: blanks, constants, visible cells |
| Rows, columns, sheets | guided | changed: adds insert and delete cells (MO-200) |
| Freeze panes and views | guided | changed: adds split and Page Layout view (MO-200) |
| Grid run | run | new: timed run on a 24-row table |
| Case: Shelter intake | case | current |

#### 2. Formatting

Number formats, alignment and styles that make a sheet readable.

| Exercise | Format | Note |
|---|---|---|
| Number formats | format | current (MO-200) |
| Custom formats | format | current (MO-211) |
| Date and time formats | format | new: custom date codes and `[h]:mm` |
| Alignment and wrap | format | changed: adds orientation and indent (MO-200) |
| Merge or centre across | format | new: merge, unmerge and Center Across Selection (MO-200) |
| Borders and styles | format | current |
| Cell styles | format | new (MO-200) |
| Format Painter and clear | format | new (MO-200) |
| Row height and column width | guided | new (MO-200) |
| Case: Gym roster | case | current |

#### 3. Conditional formatting

Rules that highlight what needs attention and keep working when the data changes.

| Exercise | Format | Note |
|---|---|---|
| Conditional formatting | format | moved from Formatting: highlight cell rules (MO-200) |
| Top and bottom rules | format | new |
| Colour scales and data bars | format | moved from Formatting |
| Icon sets | format | new |
| Duplicates and dates | format | new: duplicate values and "a date occurring" |
| Formula-based rules | guided | moved from Formatting (MO-211) |
| A rule that reads an input | challenge | new: threshold in a cell, not typed in the rule |
| Managing rules | fix | new: order, overlap, applies-to, remove (MO-200, MO-211) |
| Case: Stock levels | case | new |

#### 4. Tables

Ranges that grow with the data, with formulas that read by column name.

| Exercise | Format | Note |
|---|---|---|
| Tables | guided | moved from Formatting (MO-200) |
| Name a table | guided | new (MO-200) |
| Table styles and options | format | new: banding, header row, first column (MO-200) |
| Total row | guided | new: SUBTOTAL in the total row (MO-200) |
| Structured references | guided | moved from Formatting (MO-200) |
| Calculated columns | predict | new |
| Tables that grow | explore | new: formulas, charts and dropdowns pick up a new row |
| Sort and filter a table | guided | new (MO-200) |
| Convert to range | choice | new: what changes in formulas (MO-200) |
| Case: Volunteer rota | case | new |

#### 5. Formulas

Operators, references and errors. Write a formula once and fill it without it breaking.

| Exercise | Format | Note |
|---|---|---|
| Order of operations | predict | current |
| Joining text | guided | current |
| Comparing values | explore | current |
| Fill down | guided | current |
| Lock it with $ | guided | current (MO-200) |
| Mixed references | guided | current (MO-200) |
| Reading errors | fix | changed: adds `#NAME?`, `#VALUE!`, `#NUM!` and `#SPILL!` |
| Catching errors | guided | new: IFERROR and IFNA |
| Other sheets | guided | current |
| 3-D references | guided | new: one total across monthly sheets |
| Other workbooks | concept | new: external links and what breaks them (MO-211) |
| Named ranges | guided | current (MO-200) |
| Fix the budget | fix | current |
| Case: Café books | case | current |

Trace a formula moves to Checking formulas, which has room for the rest of the auditing tools.

#### 6. Everyday functions

The functions most jobs use every day, and how to combine them.

| Exercise | Format | Note |
|---|---|---|
| SUM, AVERAGE, COUNT | guided | current (MO-200) |
| COUNTA and COUNTBLANK | guided | new (MO-200) |
| MIN, MAX, LARGE | guided | current, adds SMALL (MO-200) |
| Rounding | explore | current, adds ROUNDDOWN, MROUND and INT |
| IF | challenge | current (MO-200) |
| AND, OR, NOT | challenge | current (MO-211) |
| IFS and SWITCH | assemble | current (MO-211) |
| SUMIFS | challenge | current (MO-211) |
| COUNTIFS | challenge | current (MO-211) |
| AVERAGEIFS, MAXIFS, MINIFS | challenge | changed (MO-211) |
| Wildcards and date criteria | fix | new: `"*north*"`, `">="&G1` |
| SUMPRODUCT | challenge | new |
| SUBTOTAL and AGGREGATE | predict | new: totals that skip hidden and filtered rows |
| Case: Bakery orders | case | current |

#### 7. Text

Split, join, clean and reshape text with formulas.

| Exercise | Format | Note |
|---|---|---|
| LEFT, RIGHT, MID | guided | new (MO-200) |
| LEN, FIND, SEARCH | guided | new (MO-200 LEN) |
| UPPER, LOWER, PROPER | clean | new (MO-200) |
| TRIM and CLEAN | clean | new |
| CONCAT and TEXTJOIN | guided | new (MO-200) |
| TEXT | predict | new: format codes inside a formula |
| SUBSTITUTE and REPLACE | challenge | new |
| Text functions | challenge | moved from Functions, now TEXTBEFORE and TEXTAFTER |
| TEXTSPLIT | guided | new |
| Numbers stored as text | fix | new: VALUE, and why SUM skips them |
| Regular expressions | guided | new: REGEXTEST, REGEXEXTRACT, REGEXREPLACE |
| Case: Mailing list | case | new |

#### 8. Dates and times

Build, shift and count dates and times without counting on your fingers.

| Exercise | Format | Note |
|---|---|---|
| Building dates | guided | new: DATE, YEAR, MONTH, DAY |
| TODAY and NOW | predict | new (MO-211) |
| Date functions | guided | moved from Functions, now EDATE and EOMONTH |
| Working days | challenge | new: NETWORKDAYS and WORKDAY with holidays (MO-211) |
| WEEKDAY and WEEKNUM | challenge | new (MO-211) |
| Age and tenure | challenge | new: DATEDIF and YEARFRAC |
| Times and durations | predict | new: times as fractions of a day |
| Dates stored as text | fix | new: DATEVALUE and Text to Columns |
| Due dates and overdue | challenge | new: combines dates with IF and conditional formatting |
| Case: Staff rota | case | new |

#### 9. Lookups

Find a value in one table and bring it into another.

| Exercise | Format | Note |
|---|---|---|
| VLOOKUP exact match | guided | current (MO-211) |
| The approximate-match trap | fix | current |
| Approximate match on purpose | explore | new: tax bands and price tiers |
| HLOOKUP | guided | new (MO-211) |
| INDEX and MATCH | assemble | current (MO-211) |
| Look it up | guided | current: XLOOKUP (MO-211) |
| When nothing is found | guided | current |
| Two-way lookups | challenge | current |
| XMATCH | guided | current |
| Lookups on two conditions | challenge | new |
| Lookups across sheets | guided | current |
| CHOOSE, OFFSET and INDIRECT | predict | new: what they do and why volatile ones slow a workbook |
| Case: Parts catalogue | case | current |

#### 10. Data tools

Sort, filter, validate and summarise data someone else made.

| Exercise | Format | Note |
|---|---|---|
| Sort | guided | current (MO-200) |
| Custom sort orders | guided | new: custom lists, sort by colour |
| Filter | guided | current (MO-200) |
| Remove duplicates | clean | current (MO-211) |
| Data validation | guided | current, format changed from choice (MO-211) |
| Input messages and alerts | guided | new (MO-211) |
| Dependent dropdowns | guided | current |
| Checkboxes | guided | new |
| Text to Columns | clean | current |
| Cleaning text | clean | current |
| Subtotals and outlines | guided | new: Subtotal, group and ungroup (MO-211) |
| Consolidate | guided | new (MO-211) |
| Case: Messy CRM export | case | current |

#### 11. Dynamic arrays

One formula, many results.

| Exercise | Format | Note |
|---|---|---|
| Spilling | explore | current |
| The spill range | predict | new: `A2#`, `#SPILL!` and `@` |
| FILTER | challenge | current (MO-211) |
| SORT and SORTBY | guided | current (MO-211) |
| UNIQUE | guided | current |
| SEQUENCE | guided | current |
| RANDARRAY | guided | new (MO-211) |
| VSTACK and HSTACK | guided | current |
| TAKE, DROP and CHOOSECOLS | challenge | new |
| TOCOL and WRAPROWS | guided | new |
| GROUPBY | pivot | current |
| PIVOTBY and PERCENTOF | challenge | new |
| Trim references | predict | new: TRIMRANGE and `A:.A` |
| Case: Festival tickets | case | current |

#### 12. LET and LAMBDA

Name the parts of a formula, then write functions of your own.

| Exercise | Format | Note |
|---|---|---|
| LET | assemble | moved from Dynamic arrays (MO-211) |
| LAMBDA | guided | moved from Dynamic arrays |
| Named functions | guided | new: a LAMBDA saved in Name Manager |
| BYROW and BYCOL | guided | new |
| MAP | challenge | new |
| REDUCE | challenge | new |
| SCAN | guided | new: running totals |
| MAKEARRAY | explore | new |
| Fix a LAMBDA | fix | new |
| Case: Commission rules | case | new |

#### 13. PivotTables

Summarise thousands of rows in a few clicks.

| Exercise | Format | Note |
|---|---|---|
| Your first PivotTable | pivot | current (MO-211) |
| Rows, columns, values | pivot | current (MO-211) |
| Summarise values by | pivot | new: sum, count, average and number format (MO-211) |
| Sort and filter a pivot | pivot | new |
| Grouping dates | pivot | current (MO-211) |
| Show Values As | pivot | current |
| Calculated fields | pivot | current (MO-211) |
| Layout and totals | pivot | new: report layout, subtotals, grand totals |
| Refresh and change source | choice | new |
| Show details | pivot | new: drill down to the rows behind a value |
| Slicers and timelines | pivot | changed: merges Slicers and Timelines (MO-211) |
| GETPIVOTDATA | guided | current |
| PivotCharts | chart | new (MO-211) |
| Case: Coffee chain | case | current |

#### 14. Charts

Pick the right chart, build it from the right range and make it say one thing.

| Exercise | Format | Note |
|---|---|---|
| Choosing a chart | chart | current |
| Column and bar | chart | current (MO-200) |
| Line charts | chart | current |
| Pie, used carefully | chart | new |
| Chart elements | chart | new: titles, labels, legend, axes (MO-200) |
| Switch rows and columns | chart | new (MO-200) |
| Add a series | chart | new (MO-200) |
| Styles, layouts and alt text | format | new: includes chart sheets (MO-200) |
| Combo and secondary axis | chart | current (MO-211) |
| Scatter | chart | current |
| Sparklines | guided | current (MO-200) |
| Dynamic charts | chart | current |
| Case: Monthly sales pack | case | new |

#### 15. Charts in depth and dashboards

The newer chart types and one-page dashboards driven by slicers and dropdowns.

| Exercise | Format | Note |
|---|---|---|
| Waterfall | chart | moved from Charts (MO-211) |
| Histogram and Pareto | chart | new (MO-211) |
| Box and whisker | chart | new (MO-211) |
| Funnel | chart | new (MO-211) |
| Treemap and sunburst | chart | new (MO-211 sunburst) |
| Map charts | choice | new |
| Dashboard layout | concept | new |
| Slicers that drive charts | guided | new |
| A chart that follows a dropdown | challenge | new: INDEX and data validation |
| Case: Board dashboard | case | moved from Charts |

#### 16. Power Query

Repeatable cleaning: import, reshape and refresh.

| Exercise | Format | Note |
|---|---|---|
| Importing data | clean | current: a CSV as a query |
| Data types and headers | clean | new |
| Cleaning steps | clean | current |
| Split and merge columns | clean | new |
| Fill down and replace values | clean | new |
| Unpivot | guided | current |
| Group By | guided | new |
| Merge queries | guided | current |
| Append queries | choice | current |
| Combine files from a folder | guided | new |
| Reading the M | predict | new: the Advanced Editor, read only |
| Other ways in | concept | new: web, linked data types, IMPORTCSV (dated) |
| Refresh | guided | current |
| Case: Monthly reports | case | current |

#### 17. Data Model and DAX

Relate several tables and write measures over them.

| Exercise | Format | Note |
|---|---|---|
| Why a data model | concept | new |
| Relationships | guided | new |
| A PivotTable from two tables | pivot | new |
| Measures or calculated columns | choice | new |
| SUM and COUNTROWS measures | assemble | new |
| CALCULATE | explore | new |
| Distinct count | pivot | new |
| Year to date | predict | new: TOTALYTD |
| Case: Sales against target | case | new |

#### 18. What-if analysis

Change the inputs and see what happens, or ask Excel for the input you need.

| Exercise | Format | Note |
|---|---|---|
| Goal Seek | explore | moved from Modelling (MO-211) |
| Data tables | explore | moved from Modelling: one input |
| Two-input data tables | guided | new |
| Scenario Manager | guided | new (MO-211) |
| Scenarios | explore | moved from Modelling: a switch cell with CHOOSE |
| Solver | guided | new |
| Solver constraints | challenge | new |
| Forecast Sheet | concept | new |
| Case: Pricing decision | case | new |

#### 19. Financial functions

Loans, savings and investments with the time value of money.

| Exercise | Format | Note |
|---|---|---|
| Time value of money | concept | new |
| PMT | guided | new (MO-211) |
| NPER and RATE | challenge | new (MO-211 NPER) |
| PV and FV | guided | new |
| Loan schedule | challenge | new: IPMT and PPMT in an amortisation table |
| NPV | guided | new |
| IRR | guided | new |
| XNPV and XIRR | challenge | new |
| Depreciation | guided | new: SLN and DB |
| Case: Lease or buy | case | new |

#### 20. Statistics

Describe a dataset and spot what's unusual in it.

| Exercise | Format | Note |
|---|---|---|
| Mean, median, mode | explore | new |
| Spread | explore | new: STDEV.S and VAR.S |
| RANK and PERCENTILE | challenge | new |
| Frequency and bins | guided | new: FREQUENCY and COUNTIFS bins |
| Correlation | guided | new: CORREL and a scatter |
| Trend and forecast | guided | new: FORECAST.LINEAR and a trendline |
| Random samples | guided | new: RAND and RANDBETWEEN |
| Analysis ToolPak | concept | new |
| Case: Survey results | case | new |

#### 21. Checking formulas

Find out why a workbook gives the answer it does, and make it tell you when it's wrong.

| Exercise | Format | Note |
|---|---|---|
| Trace a formula | predict | moved from Formulas (MO-211) |
| Evaluate Formula | guided | new (MO-211) |
| Watch Window | guided | new (MO-211) |
| Error checking rules | fix | new (MO-211) |
| Name Manager and scope | guided | new |
| Circular references | fix | new: and iterative calculation |
| Calculation options | explore | new: manual calculation and F9 (MO-211) |
| Case: Inherited workbook | case | new |

#### 22. Modelling

Build models other people can read, check and change.

| Exercise | Format | Note |
|---|---|---|
| Layout conventions | concept | current |
| Inputs and assumptions | guided | current |
| One formula per row | fix | new |
| Timelines and flags | guided | new: period headers and on/off flags |
| Error checks | fix | current |
| Sensitivity on one page | explore | new: uses a data table from What-if analysis |
| Three statements | guided | current |
| Balance the balance sheet | fix | new |
| Review a model | fix | new |
| Case: Startup model | case | current |

#### 23. Workbook setup and printing

Open, set up, print and save a workbook the way the reader needs it.

| Exercise | Format | Note |
|---|---|---|
| Open a text or CSV file | guided | new: Data > From Text/CSV (MO-200) |
| Hyperlinks | guided | new (MO-200) |
| Views, properties and Show Formulas | choice | new: Quick Access Toolbar, workbook views and properties, Ctrl+` (MO-200) |
| Page setup | guided | new: orientation, margins, fit to page (MO-200) |
| Print area and titles | guided | new (MO-200) |
| Headers and footers | guided | new (MO-200) |
| Page breaks | guided | new |
| Print settings | choice | new (MO-200) |
| Save in other formats | choice | new: PDF, CSV, .xlsm (MO-200) |
| Inspect before you send | choice | new: Inspect Document (MO-200) |
| Case: Print the invoice | case | new |

#### 24. Protect and share

Decide who can change what, and work on one workbook with other people.

| Exercise | Format | Note |
|---|---|---|
| Lock cells, protect a sheet | guided | new (MO-211) |
| Allow edit ranges | guided | new (MO-211) |
| Protect the structure | guided | new (MO-211) |
| What protection does not do | concept | new: protection is not security, restrict editing (MO-211) |
| Comments and notes | guided | new |
| Co-authoring | concept | new |
| Version history | concept | new (MO-211) |
| Check Accessibility | fix | new: alt text, headers, merged cells |
| Case: Shared budget template | case | new |

#### 25. Macros and automation

Record, read and adjust small macros, and know when Office Scripts fit better.

| Exercise | Format | Note |
|---|---|---|
| What a macro is | concept | new |
| Record a macro | guided | new: simulated recorder (MO-211) |
| Relative or absolute recording | predict | new |
| Read the VBA | predict | new |
| Edit a recorded macro | fix | new (MO-211) |
| Macro files and security | choice | new: .xlsm, enabling, copying macros (MO-211) |
| Office Scripts | concept | new |
| Read an Office Script | predict | new |
| VBA or Office Scripts | choice | new |

#### 26. Python and Copilot

What Python in Excel and Copilot in Excel can do, and how to check their results. Dated; reviewed
every quarter.

| Exercise | Format | Note |
|---|---|---|
| Python in Excel | concept | new |
| Read a PY cell | predict | new: `xl()` and a DataFrame result |
| When Python fits | choice | new |
| Copilot in Excel | concept | new: modes, licence, verifying output |
| Check a suggested formula | fix | new: an assistant-written formula with a planted error |
| Ask a precise question | choice | new |
| Check the summary | challenge | new: reconcile a written summary with your own SUMIFS |
| Case: Check the analysis | case | new |

#### 27. Keyboard

The keys that matter, drilled until the hand finds them, then used in timed runs.

| Exercise | Format | Note |
|---|---|---|
| Move and select | drill | new |
| Edit without the mouse | drill | new: F2, Ctrl+Enter, Alt+Enter |
| Fill and copy | drill | new: Ctrl+D, Ctrl+R |
| Formatting keys | drill | new |
| Formula keys | drill | new: F4, Alt+=, Ctrl+` |
| Rows, columns and sheets | drill | new |
| Tables and filters | drill | new |
| KeyTips | drill | new: Windows only, shown as reference on Mac |
| Mac and Windows | choice | new: the shortcuts that differ |
| Run: Clean a list | run | new |
| Run: Build a summary | run | new |
| Run: Format a report | run | new |

### Counts

| # | Unit | Exercises | Rows from current | Minutes |
|---|---|---|---|---|
| 1 | Grid basics | 14 | 11 | 93 |
| 2 | Formatting | 10 | 5 | 69 |
| 3 | Conditional formatting | 9 | 3 | 63 |
| 4 | Tables | 10 | 2 | 69 |
| 5 | Formulas | 14 | 11 | 93 |
| 6 | Everyday functions | 14 | 10 | 93 |
| 7 | Text | 12 | 1 | 81 |
| 8 | Dates and times | 10 | 1 | 69 |
| 9 | Lookups | 13 | 9 | 87 |
| 10 | Data tools | 13 | 8 | 87 |
| 11 | Dynamic arrays | 14 | 8 | 93 |
| 12 | LET and LAMBDA | 10 | 2 | 69 |
| 13 | PivotTables | 14 | 8 | 93 |
| 14 | Charts | 13 | 7 | 87 |
| 15 | Charts in depth and dashboards | 10 | 2 | 69 |
| 16 | Power Query | 14 | 7 | 93 |
| 17 | Data Model and DAX | 9 | 0 | 63 |
| 18 | What-if analysis | 9 | 3 | 63 |
| 19 | Financial functions | 10 | 0 | 69 |
| 20 | Statistics | 9 | 0 | 63 |
| 21 | Checking formulas | 8 | 1 | 57 |
| 22 | Modelling | 10 | 5 | 69 |
| 23 | Workbook setup and printing | 11 | 0 | 75 |
| 24 | Protect and share | 9 | 0 | 63 |
| 25 | Macros and automation | 9 | 0 | 54 |
| 26 | Python and Copilot | 8 | 0 | 57 |
| 27 | Keyboard | 12 | 0 | 72 |
| | **Total** | **298** | **104** | **2,013 (about 34 hours)** |

All 105 current exercises are kept. Most keep their title; a few are renamed or widened (marked
changed), and Slicers and Timelines merge into one exercise, so the current exercises fill 104
rows.
Cases: 25 of 27 units end with one (Macros and automation and Keyboard don't).

## 4. Feasibility

### What the browser sheet does today

The playground engine (`.scratchpad/simple/engine.js`) is the starting point, and
`implementation-plan.md` keeps our own engine for the first release, adding functions as units
need them. From the code and the docs:

- It has 40 functions: SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, PRODUCT, ROUND, ABS, INT, MOD, IF,
  AND, OR, NOT, IFERROR, SUMIF, COUNTIF, AVERAGEIF, XLOOKUP, VLOOKUP, MATCH, INDEX, LEN, LEFT,
  RIGHT, MID, FIND, SEARCH, UPPER, LOWER, PROPER, TRIM, CONCAT, TEXTJOIN, TEXTBEFORE, TEXTAFTER,
  SUBSTITUTE and a fixed TODAY. `spec/lesson-types-learn.md` says "about 50".
- A formula that returns an array keeps only its top-left value (`engine.js` line 244), so
  nothing spills.
- A bare name raises `#NAME?` (line 272), so defined names and structured references don't
  evaluate.
- References are A1 only with no sheet prefix. `product.md` confirms no cross-sheet references,
  `#REF!` or numbers stored as text in the engine; the lesson types draw those in a display
  layer.
- Pivot supports one field per area. Format matching compares number format, bold, bottom
  border, fill and whether a highlight rule applies.
- The chart step renders column, line and pie in build mode and offers five types in pick
  mode (`lt-skill.js`).

Several current exercises already depend on things the engine lacks: SUMIFS, COUNTIFS and
AVERAGEIFS, named ranges, other sheets, every dynamic array exercise, LAMBDA, GROUPBY, data
tables and Goal Seek. So the engine work below is needed for the current 11 units, not only for
the new ones.

### Tiers

| Tier | Areas | What it takes |
|---|---|---|
| Runs in the engine once functions are added | Everyday functions, Text (except REGEX), Dates and times, Lookups, Financial functions, Statistics, most of Formulas | Function implementations with Excel's coercion and error rules. Volatile functions (TODAY, NOW, RAND, RANDARRAY) need a seed or fixed clock so the changed-input re-run is repeatable |
| Needs engine architecture | Dynamic arrays, LET and LAMBDA, Tables and structured references, named ranges, other sheets and 3-D references, `#REF!` and text numbers, circular references and calculation options | Array values that occupy cells, `#SPILL!` and `A2#`; a scope for LET and closures for LAMBDA; a workbook of several sheets with a name table; manual calculation mode. These are the largest single pieces of engine work and unlock the most exercises |
| Our grid simulates the Excel feature | Formatting, Conditional formatting, Data tools (sort, filter, validation, Remove Duplicates, Text to Columns, Flash Fill, checkboxes, Subtotals, Consolidate), freeze panes, Find and Replace, Go To Special, PivotTables, Charts, sparklines, Goal Seek, data tables, Scenario Manager, Solver, comments, protection | Each is UI plus state in our own grid and is checkable on the outcome. Goal Seek is a one-variable root finder. Data tables need a TABLE-style re-evaluation over our engine. Solver needs a small linear and nonlinear solver for sheets of a few dozen cells. The pivot engine needs several fields per area, grouping and value field settings. Charts need more types in the SVG renderer |
| A reduced editor of our own | Power Query, Data Model and DAX | A step-list editor over in-memory tables with a fixed set of transforms (types, split, fill, replace, unpivot, group, merge, append, combine). M is shown read-only. For DAX, a small evaluator for SUM, COUNTROWS, DISTINCTCOUNT, CALCULATE with simple filters and TOTALYTD over related tables, feeding the pivot |
| Concept, predict and choice only | Macros and VBA, Office Scripts, Python in Excel, Copilot in Excel, co-authoring, version history, printing output, map charts, Forecast Sheet, Analysis ToolPak, linked data types, external workbook links | The learner reads code or a screen and answers, or fixes a formula in our sheet. See below |
| Leave out | Engineering, cube, web and compatibility functions, ActiveX and form controls, legacy shared workbooks, 3D Maps, Inquire, Power View | Little value for the audience, or retired or Windows-only tools |

### Areas that need special handling

- **PivotTables.** The pivot step already works and is the right base. It needs several fields
  per area, date and number grouping, value field settings, Show Values As, calculated fields,
  slicers and PivotCharts. The check stays on the resulting table, as `packaging.md` describes.
- **Charts.** Our SVG renderer covers three types. The new types (waterfall, histogram, box and
  whisker, funnel, treemap, sunburst) are each a renderer plus a check on type and series. Map
  charts need geographic data and a map service, so they stay as choice exercises.
- **Power Query.** A full M engine is out of scope. A step editor with a dozen transforms covers
  the common cleaning work and can be checked with the existing `shape` and `column` checks on
  the loaded table. The Advanced Editor is a read-only view used in predict steps.
- **Data Model and DAX.** This is the most expensive specialist unit relative to its audience.
  I'd build it only after the pivot engine is mature, and keep it to measures over two or three
  related tables.
- **VBA and Office Scripts.** Running VBA in the browser would mean writing an interpreter, and
  Excel for the web can't run VBA either. A simulated recorder can produce a fixed macro listing
  from the learner's actions, and the edit exercise can be checked by matching a small set of
  known edits. Office Scripts are TypeScript, so a sandboxed subset of the script API over our
  grid is possible later; for now they are concept and predict exercises.
- **Python in Excel.** It runs in Microsoft's cloud. Running Python in the browser with a
  WebAssembly build would differ from Microsoft's environment and add a large download, so the
  unit reads code and its output rather than running it.
- **Copilot in Excel.** We can't run Copilot, and an exercise should not imitate its interface
  or present invented output as Microsoft's. The useful skill we can teach is checking an
  assistant's formula or summary against the sheet, which our engine can do. The unit is
  dated and needs a quarterly review: the COPILOT function was retired in September 2026, and
  Copilot's modes and skills changed several times this year.
- **Printing and page layout.** Page setup is state we can store and check (orientation,
  print area, titles, scaling). A print preview can be drawn from that state. Actual printing
  and PDF output stay out.
- **Protection and collaboration.** Locked cells and sheet protection are flags our grid can
  enforce and check. Comments and notes are simple to simulate. Co-authoring and version history
  need a server and other people, so they are concept exercises.
- **Keyboard.** `plan.md` notes that browsers reserve some combinations. Drills mark those as
  "practise in real Excel", and KeyTips are Windows-only, so Mac learners see them as reference.
- **Mac and Windows.** Key labels already follow the learner's platform setting. Content that
  differs by platform (Power Pivot, KeyTips, map charts) should say so in the exercise.

### Checks to add

The content model in `packaging.md` has value, column, format, shape, chart, pivot, choice, keys
and tokens checks. The new units also need checks for validation rules, sort and filter state,
defined names, protection flags, page setup, outline groups, query steps and a measure's result.
Each is declarative and fits the existing pattern.

## 5. Writing order

### Changes to the launch plan

`implementation-plan.md` says all 11 current units are written before launch (105 exercises).
I'd change that in four ways:

1. **Split the overloaded units.** Formatting becomes Formatting, Conditional formatting and
   Tables. Functions becomes Everyday functions, Text and Dates and times. This adds most of the
   missing MO-200 objectives and gives text and dates the room they need.
2. **Add two small units.** Workbook setup and printing (11 exercises) closes the rest of the MO-200
   gaps, most of them in the first domain, Manage worksheets and workbooks. Keyboard (12 exercises, mostly drills) makes the Keyboard only course more than one
   unit, and drills are mostly data: a shortcut list per exercise.
3. **Move Power Query and Modelling to the second wave.** Power Query needs the step editor, and
   Modelling needs several sheets, Goal Seek and data tables working together. Both are
   valuable, but they need the most new machinery, and launching without them doesn't leave a
   course half-built if Financial modelling waits for wave 2 and Data analysis launches in a
   smaller form (see below).
4. **Keep Dynamic arrays at launch.** The engine needs spill support anyway for TEXTSPLIT, the
   current FILTER and UNIQUE exercises and GROUPBY, and modern functions are where experienced
   users have gaps (`plan.md`).

### Wave 1: launch

15 units, 183 exercises, about 20 hours.

| Unit | Exercises | Why now |
|---|---|---|
| Grid basics | 14 | Free course; mostly works in the current grid |
| Formatting | 10 | Free course; format check exists |
| Conditional formatting | 9 | MO-200; highlight rule check exists |
| Tables | 10 | MO-200; needed by Data tools and PivotTables |
| Formulas | 14 | The core concept; first unit written in full per the plan |
| Everyday functions | 14 | Everyday use; mostly function additions |
| Text | 12 | MO-200; mostly function additions |
| Dates and times | 10 | Common; mostly function additions |
| Lookups | 13 | Everyday use; engine already has the main lookups |
| Data tools | 13 | Everyday use |
| Dynamic arrays | 14 | Spill support unlocks it and parts of Text |
| PivotTables | 14 | Common; pivot step exists |
| Charts | 13 | MO-200; chart step exists |
| Workbook setup and printing | 11 | Closes MO-200 |
| Keyboard | 12 | Drills are cheap to write; core to the product |

At launch, courses that reference wave 2 units either wait or show with the units that exist.
I'd show Excel starter, Excel foundations, Excel Associate exam practice and Keyboard only at
launch, plus a Data analysis course of Tables, Dynamic arrays, PivotTables, Charts and
Conditional formatting, which gains Statistics later.

If the launch budget has to be smaller, the order to cut is: Keyboard (keep the Grid basics
drills), then Dynamic arrays, then the new PivotTables exercises and Pie, used carefully. That
brings wave 1 to about 150 exercises. Getting close to 105 would also mean moving Dates and
times and PivotTables to wave 2.

### Wave 2: soon after launch

Power Query, What-if analysis, Financial functions, Checking formulas, Modelling, LET and LAMBDA,
Charts in depth and dashboards, Protect and share. 80 exercises, about 9 hours. This completes the
Financial modelling, Reports and dashboards and Text, dates and clean data courses, and most of
the Excel Expert exam practice course.

### Wave 3: later

Statistics, Data Model and DAX, Macros and automation, Python and Copilot. 35 exercises, about 4 hours.
Python and Copilot should be written last and reviewed every quarter, in line with the release
cadence in `packaging.md`, because both change faster than the rest of Excel.

### Writing order inside wave 1

1. Formulas, as the model unit the plan already names.
2. Grid basics and Formatting, so the free course is complete early.
3. Everyday functions, Text, Dates and times and Lookups, written alongside the function
   additions they need.
4. Tables, Conditional formatting and Data tools, which need grid features more than engine
   work.
5. Dynamic arrays, once spill support lands.
6. PivotTables and Charts, after their step types are extended.
7. Workbook setup and printing, then Keyboard.

## Sources

Microsoft documentation and announcements, read on 27 November 2026:

- [Excel functions by category](https://support.microsoft.com/en-us/office/excel-functions-by-category-5f91f4e9-7b42-46d2-9bd1-63f26a86c0eb)
- [MO-200 certification page](https://learn.microsoft.com/en-us/credentials/certifications/mos-excel-2019/) and [skills outline](https://arch-center.azureedge.net/Learning/Credentials/mo-200-microsoft-excel-2019-skills-measured.pdf)
- [MO-210 certification page](https://learn.microsoft.com/en-us/credentials/certifications/mos-excel-associate-m365-apps/)
- [MO-201 exam page](https://learn.microsoft.com/en-us/credentials/certifications/exams/mo-201/)
- [MO-211 exam page](https://learn.microsoft.com/en-us/credentials/certifications/exams/mo-211/) and [skills outline](https://arch-center.azureedge.net/Learning/Credentials/MO-211_OD_MOS365_ExcelExpert.pdf)
- [TRIMRANGE function](https://support.microsoft.com/en-us/office/trimrange-function-d7812248-3bc5-4c6b-901c-1afa9564f999)
- [PIVOTBY function](https://support.microsoft.com/en-US/excel/functions/pivotby-function) and [GROUPBY and PIVOTBY announcement](https://techcommunity.microsoft.com/blog/excelblog/new-aggregation-functions-groupby-and-pivotby/3965765)
- [REGEXEXTRACT function](https://support.microsoft.com/en-us/Excel/functions/regexextract-function)
- [IMPORTCSV function](https://support.microsoft.com/en-us/excel/importcsv-function)
- [Using check boxes in Excel](https://support.microsoft.com/en-us/Excel/using-check-boxes-in-excel)
- [Available chart types in Office](https://support.microsoft.com/en-us/office/available-chart-types-in-office-a6187218-807e-4103-9e0a-27cdb19afb90)
- [Introduction to What-If Analysis](https://support.microsoft.com/en-us/office/introduction-to-what-if-analysis-22bffa5f-e891-4acc-bf7a-e4645c446fb4)
- [About Power Query in Excel](https://support.microsoft.com/en-us/office/about-power-query-in-excel-7104fbee-9e62-4cb9-a02e-5bfb1a6c536a)
- [Power Pivot](https://support.microsoft.com/en-us/office/power-pivot-powerful-data-analysis-and-data-modeling-in-excel-d7b119ed-1b3b-4f23-b634-445ab141b59b) and a [Microsoft Q&A answer on Mac](https://learn.microsoft.com/en-gb/answers/questions/5819949/power-pivot-on-macos)
- [Work with VBA macros in Excel for the web](https://support.microsoft.com/en-us/excel/work-with-vba-macros-in-excel-for-the-web)
- [Office Scripts in Excel](https://learn.microsoft.com/en-us/office/dev/scripts/overview/excel)
- [Introduction to Python in Excel](https://support.microsoft.com/en-us/office/introduction-to-python-in-excel-55643c2e-ff56-4168-b1ce-9428c8308545)
- [Copilot in Excel FAQ](https://support.microsoft.com/excel/copilot/frequently-asked-questions-about-copilot-in-excel)
- [COPILOT function (retired)](https://support.microsoft.com/en-us/excel/copilot-function)
- [Co-authoring in Excel](https://support.microsoft.com/office/7152aa8b-b791-414c-a3bb-3024e46fb104)
- [Keyboard shortcuts in Excel](https://support.microsoft.com/en-us/office/keyboard-shortcuts-in-excel-1798d9d5-842a-42b8-9c99-9b7213f0040f)
- What's new in Excel: [January 2026](https://techcommunity.microsoft.com/blog/excelblog/whats-new-in-excel-january-2026/4474246), [September 2026](https://techcommunity.microsoft.com/blog/excelblog/whats-new-in-excel-september-2026/4549755), [October 2026](https://techcommunity.microsoft.com/blog/ExcelBlog/whats-new-in-excel-october-2026/4549758)
