import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { ExploreStep } from "@cellwise/exercises/formats/explore";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** A table called Sales that has just grown to take in a new order in row 8. */
const SALES: SheetSpec = {
    rows: 9,
    cols: 6,
    cells: {
        A1: "Order",
        B1: "Rep",
        C1: "Amount",
        A2: "SO-1041",
        B2: "Ana",
        C2: 420,
        A3: "SO-1042",
        B3: "Ben",
        C3: 1280,
        A4: "SO-1043",
        B4: "Chen",
        C4: 315,
        A5: "SO-1044",
        B5: "Dee",
        C5: 760,
        A6: "SO-1045",
        B6: "Ana",
        C6: 2140,
        A7: "SO-1046",
        B7: "Ben",
        C7: 95,
        A8: "SO-1047",
        B8: "Chen",
        C8: 600,
        E1: "Total",
        E2: "By name",
        F2: "=SUM(Sales[Amount])",
        E3: "Fixed range",
        F3: "=SUM(C2:C7)",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => [`C${R(r)}`, cur])),
        F2: cur,
        F3: cur,
    },
    tables: [{ name: "Sales", range: "A1:C8" }],
    widths: { A: 80, B: 64, C: 90, D: 24, E: 118, F: 96 },
    locked: ["A1:C8", "E1:F2", "E3"],
    headers: ["A1:C1", "E1"],
    start: "C8",
};

const grow: ExploreStep = {
    format: "explore",
    title: "A new order",
    task: "Order SO-1047 was just typed in row 8, under the table, and the table grew to take it in. Drag its amount and watch the two totals.",
    concept:
        "`F2` reads the column by name with `=SUM(Sales[Amount])`. `F3` was written as `=SUM(C2:C7)` before row 8 existed.",
    sheet: SALES,
    input: { cell: "C8", min: 0, max: 1200, step: 100, label: "New order", format: cur },
    watch: {
        cells: ["F2", "F3"],
        names: ["By name", "Fixed range"],
        label: "The two totals",
        format: cur,
        max: 6400,
    },
    question: "Why does only `F2` follow the new order?",
    options: [
        "F3 needs recalculating first",
        "The table now ends at row 8 and Sales[Amount] ends with it, but C2:C7 still stops at row 7",
        "F2 reads a larger range than it needs",
        "SUM can't read a row added later",
    ],
    answer: 1,
    explain:
        "A table grows when you type in the row under it, and every structured reference grows with it. A range written as addresses keeps the cells it was given.",
    miss: "Move the slider and compare the two bars. Which range includes row 8?",
    hints: [
        "Compare the two formulas in the task: one names the column, one lists cells.",
        "`C2:C7` was written before row 8 was added.",
    ],
    solution: [
        { do: "click", testid: "fmt-explore-slider" },
        { do: "press", key: "ArrowLeft" },
        { do: "press", key: "ArrowRight" },
        { do: "press", key: "ArrowRight" },
        { do: "click", testid: "fmt-explore-option", attr: "data-option", value: "1" },
    ],
};

const what: ChoiceStep = {
    format: "choice",
    title: "What else grows",
    cols: 1,
    task: "Several things read the Sales data. You add another order under the table.",
    question: "Which of these takes in the new order without any editing?",
    options: [
        {
            label: "A chart made from the table",
            why: "Right. A chart made from a table extends to new rows.",
        },
        {
            label: "A name defined as =Sheet1!$C$2:$C$8",
            why: "A name keeps the cells it was given. Point it at `Sales[Amount]` and it grows.",
        },
        {
            label: "A dropdown whose list is $B$2:$B$8",
            why: "A validation list made of addresses keeps its size. It grows only when it reads the table.",
        },
    ],
    answer: 0,
    explain:
        "Anything built on the table grows with it: formulas that use column names, charts made from it, and PivotTables when you refresh them. Ranges written as addresses keep the rows they were given.",
    hints: [
        "Two of these are written as fixed addresses.",
        "Which one was made from the table itself?",
    ],
    solution: [{ do: "press", key: "1" }],
};

const fix: GuidedStep = {
    format: "guided",
    title: "Make the fixed total grow",
    task: "Rewrite `F3` so it reads the Amount column by name, like `F2`.",
    concept:
        "Replace `C2:C7` with `Sales[Amount]`. From then on, new rows are counted as they arrive.",
    sheet: "keep",
    start: "F3",
    cells: ["F3"],
    hints: ["Swap the address for the table's column.", "`=SUM(Sales[Amount])` in `F3`."],
    checks: [
        {
            kind: "value",
            cells: "F3",
            expect: { formula: "=SUM(Sales[Amount])" },
            formula: true,
            changes: [{ set: { C8: 1000 }, label: "order SO-1047 changed to $1,000.00" }],
            messages: {
                wrong: {
                    lead: "`F3` shows {value}.",
                    detail: "It should include row 8 and match `F2`: {expected}.",
                },
            },
        },
        {
            kind: "formula",
            cells: "F3",
            functions: ["SUM"],
            banned: [
                {
                    pattern: "(^|[^A-Za-z0-9_])\\$?C\\$?[0-9]",
                    flags: "i",
                    message: {
                        lead: "`F3` still reads column C by address.",
                        detail: "Use `Sales[Amount]` so the next new row is counted too.",
                    },
                },
            ],
        },
    ],
    pass: { lead: "Both totals now follow new rows." },
    solution: [{ do: "enter", cell: "F3", text: "=SUM(Sales[Amount])" }],
};

export default defineExercise({
    slug: "tables-that-grow",
    title: "Tables that grow",
    description: "Formulas, charts and dropdowns that pick up a new row.",
    level: "stretch",
    minutes: 5,
    icon: "list-plus",
    access: "pro",
    format: "explore",
    sheet: SALES,
    steps: [grow, what, fix],
});
