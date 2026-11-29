import type { ExamTaskStep } from "@cellwise/exercises/formats/exam-task";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const rows = [2, 3, 4, 5, 6, 7];
const R = (row: number) => String(row);

/** A stationery order with an empty Total column, ready to become a table. */
const ORDER: SheetSpec = {
    rows: 9,
    cols: 7,
    cells: {
        A1: "Item",
        B1: "Price",
        C1: "Qty",
        D1: "Total",
        A2: "Notebook",
        B2: 4.5,
        C2: 12,
        A3: "Pens",
        B3: 1.2,
        C3: 40,
        A4: "Stapler",
        B4: 8,
        C4: 3,
        A5: "Folders",
        B5: 2.75,
        C5: 20,
        A6: "Tape",
        B6: 3.1,
        C6: 15,
        A7: "Markers",
        B7: 6.4,
        C7: 5,
        F2: "Order total",
    },
    formats: {
        ...Object.fromEntries(["B", "D"].flatMap((c) => rows.map((r) => [c + R(r), cur]))),
        G2: cur,
    },
    widths: { A: 100, F: 116, G: 96 },
    locked: ["A1:D1", "A2:C7", "F2"],
    headers: ["A1:D1"],
    start: "A1",
};

const ADDRESSES = "(^|[^A-Za-z0-9_])\\$?[A-D]\\$?[0-9]";

const create: ExamTaskStep = {
    format: "exam-task",
    title: "Make it a table",
    objective: "Create and format tables",
    task: "Format `A1:D7` as a table. The headers in row 1 become the table's column names.",
    concept:
        "A table keeps its rows together, grows when you add data and lets formulas use column names. Select the data with its headers, then use Format as table.",
    tabs: ["Format", "Home"],
    start: "A1",
    checks: [
        {
            kind: "table",
            range: "A1:D7",
            messages: {
                missing: {
                    lead: "There's no table yet.",
                    detail: "Select `A1:D7` and use Format as table on the Format tab.",
                },
                mismatch: {
                    lead: "The table covers {have}.",
                    detail: "It should cover `A1:D7`, headers included.",
                },
            },
        },
    ],
    pass: { lead: "`A1:D7` is a table called Table1." },
    hints: [
        "Select any cell in the data and press [[selectRegion]] to select all of it.",
        "With `A1:D7` selected, open the Format tab and use Format as table.",
    ],
    solution: [
        { do: "select", range: "A1:D7" },
        { do: "click", testid: "ribbon-action", attr: "data-value", value: "table" },
    ],
};

const total: GuidedStep = {
    format: "guided",
    title: "Total each row by name",
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6", "D7"],
    task: "In `D2`, multiply the price by the quantity with column names: `=[@Price]*[@Qty]`. The table fills the rest of the column for you.",
    concept:
        "Inside a table, `[@Price]` means the Price cell in this row. The formula reads the same in every row, so it's easy to check at a glance.",
    keys: [
        ["Start a formula", "="],
        ["Confirm", "Enter"],
        ["Fill down", "[[fillDown]]"],
    ],
    hints: [
        "Type the column name in square brackets, with @ in front for this row.",
        "Type `=[@Price]*[@Qty]` in `D2`.",
        "`=[@Price]*[@Qty]` in `D2`, then Enter. If the column already holds numbers, select `D2:D7` and press [[fillDown]] as well.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D7",
            expect: { formula: "=[@Price]*[@Qty]" },
            formula: true,
            changes: [{ set: { B3: 1.5 }, label: "the price of pens changed to $1.50" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be that row's price times its quantity: {expected}.",
                },
            },
        },
        {
            kind: "formula",
            cells: "D2:D7",
            banned: [
                {
                    pattern: ADDRESSES,
                    flags: "i",
                    message: {
                        lead: "{cell} uses cell addresses.",
                        detail: "The total is right. Now write it with column names: `[@Price]` and `[@Qty]`.",
                    },
                },
            ],
        },
    ],
    pass: {
        lead: "Six totals, one formula.",
        detail: "A formula typed into an empty table column fills the whole column, and every row reads `=[@Price]*[@Qty]`.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=[@Price]*[@Qty]" },
        { do: "select", range: "D2:D7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const sum: GuidedStep = {
    format: "guided",
    title: "Total the column",
    sheet: "keep",
    start: "G2",
    cells: ["G2"],
    task: "In `G2`, add up the Total column with `Table1[Total]`.",
    concept:
        "Outside the table, put the table's name before the column: `Table1[Total]` is every value in the Total column, without the header.",
    hints: [
        "Use SUM with the table's name and the column in square brackets.",
        "`=SUM(Table1[Total])` in `G2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "G2",
            expect: { formula: "=SUM(Table1[Total])" },
            formula: true,
            changes: [{ set: { B2: 5 }, label: "the notebook's price changed to $5.00" }],
            messages: {
                wrong: { lead: "`G2` shows {value}.", detail: "It should total `D2:D7`." },
            },
        },
        {
            kind: "formula",
            cells: "G2",
            functions: ["SUM"],
            banned: [
                {
                    pattern: ADDRESSES,
                    flags: "i",
                    message: {
                        lead: "`G2` uses cell addresses.",
                        detail: "Write the column as `Table1[Total]` so it grows with the table.",
                    },
                },
            ],
        },
    ],
    pass: {
        lead: "Order total: $259.50.",
        detail: "`Table1[Total]` grows when rows are added, so the total keeps up.",
    },
    solution: [{ do: "enter", cell: "G2", text: "=SUM(Table1[Total])" }],
};

export default defineExercise({
    slug: "tables",
    title: "Tables",
    description: "Turn a range into a table that grows with your data.",
    level: "starter",
    minutes: 5,
    icon: "table",
    access: "free",
    format: "guided",
    sheet: ORDER,
    steps: [create, total, sum],
});
