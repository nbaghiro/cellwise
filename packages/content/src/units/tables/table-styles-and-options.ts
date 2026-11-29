import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { CellStyle, FormatStep } from "@cellwise/exercises/formats/format";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const rows = [2, 3, 4, 5, 6, 7];
const R = (row: number) => String(row);

/** Six orders in a table called Sales, with plain numbers to format. */
const SALES: SheetSpec = {
    rows: 8,
    cols: 4,
    cells: {
        A1: "Order",
        B1: "Region",
        C1: "Qty",
        D1: "Amount",
        A2: "SO-1041",
        B2: "North",
        C2: 4,
        D2: 420,
        A3: "SO-1042",
        B3: "South",
        C3: 10,
        D3: 1280,
        A4: "SO-1043",
        B4: "East",
        C4: 3,
        D4: 315,
        A5: "SO-1044",
        B5: "North",
        C5: 6,
        D5: 760,
        A6: "SO-1045",
        B6: "West",
        C6: 15,
        D6: 2140,
        A7: "SO-1046",
        B7: "North",
        C7: 1,
        D7: 95,
    },
    formats: Object.fromEntries(["A1", "B1", "C1", "D1"].map((a) => [a, { bold: true }])),
    tables: [{ name: "Sales", range: "A1:D7" }],
    widths: { A: 90, B: 80, D: 100 },
    headers: ["A1:D1"],
    start: "A2",
};

const TARGET: Record<string, CellStyle> = {
    ...Object.fromEntries(["A1", "B1", "C1", "D1"].map((a) => [a, { bold: true }])),
    ...Object.fromEntries(
        rows.flatMap((r): [string, CellStyle][] => [
            [`A${R(r)}`, { bold: true }],
            [`D${R(r)}`, { number: "currency" }],
        ]),
    ),
};

const banded: ChoiceStep = {
    format: "choice",
    title: "Shade every other row",
    task: "The Table Design tab has a row of tick boxes called Table Style Options. Each one changes part of the table's look.",
    question: "Which option shades every other row so a long table is easier to read across?",
    options: [
        { label: "Header Row", why: "Header Row shows or hides the row of column names." },
        { label: "Banded Rows", why: "Right. Bands are the stripes on alternate rows." },
        { label: "First Column", why: "First Column makes the first column stand out in bold." },
        { label: "Filter Button", why: "Filter Button shows the arrows on the headers." },
    ],
    answer: 1,
    explain:
        "Banded Rows shades every other row in the style's colours. Because the table draws the shading, it stays correct when you sort, filter or add rows.",
    hints: [
        "Look for the option named after rows rather than one row or column.",
        "Bands are stripes.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const header: ChoiceStep = {
    format: "choice",
    title: "Hide the header row",
    task: "`G2` totals the amounts with `=SUM(Sales[Amount])`. You untick Header Row on the Table Design tab.",
    question: "What happens to `G2`?",
    options: [
        {
            label: "It shows #REF!",
            why: "The column names still exist, so the reference still works.",
        },
        {
            label: "It keeps working, because the column names still exist",
            why: "Right. Only the row is hidden.",
        },
        {
            label: "It changes to =SUM(D2:D7)",
            why: "Excel only rewrites structured references when the table becomes a range.",
        },
    ],
    answer: 1,
    explain:
        "Header Row only hides the row from view. The table keeps its column names, so formulas that use them carry on working.",
    hints: [
        "Think about whether the column names are gone or only hidden.",
        "Hiding a row of labels doesn't delete what the labels name.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const look: FormatStep = {
    format: "format",
    title: "Finish the look",
    task: "Match the target: show the amounts as Currency and make the first column bold, as First Column does.",
    concept:
        "A table style colours the rows and headers. Number formats are still yours to set, and they stay when you change the style.",
    sheet: SALES,
    compare: "A1:D7",
    target: TARGET,
    keys: [
        ["Currency", "[[currency]]"],
        ["Bold", "[[bold]]"],
    ],
    checks: [
        { kind: "format", cells: "D2:D7", number: "currency" },
        { kind: "format", cells: "A2:A7", bold: true },
    ],
    hints: [
        "Two columns differ from the target: Order and Amount.",
        "Select `D2:D7` and press [[currency]], then select `A2:A7` and press [[bold]].",
    ],
    done: {
        lead: "Matches the target.",
        detail: "Order numbers stand out and amounts read as money.",
    },
    solution: [
        { do: "select", range: "D2:D7" },
        { do: "keys", shortcut: "currency" },
        { do: "select", range: "A2:A7" },
        { do: "keys", shortcut: "bold" },
    ],
};

export default defineExercise({
    slug: "table-styles-and-options",
    title: "Table styles and options",
    description: "Banded rows, the header row and the first column.",
    level: "starter",
    minutes: 4,
    icon: "paint-bucket",
    access: "pro",
    format: "format",
    sheet: SALES,
    steps: [banded, header, look],
});
