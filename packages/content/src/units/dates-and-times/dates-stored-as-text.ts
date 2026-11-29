import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5];

const EXPORT: SheetSpec = {
    rows: 6,
    cols: 9,
    cells: {
        A1: "Order",
        B1: "Ordered (export)",
        C1: "Ordered",
        D1: "Shipped (export)",
        E1: "Shipped",
        F1: "Days to ship",
        H1: "Orders in March",
        A2: "1001",
        B2: "'2026-03-02",
        D2: "'05.03.2026",
        A3: "1002",
        B3: "'2026-03-09",
        D3: "'11.03.2026",
        A4: "1003",
        B4: "'2026-03-16",
        D4: "'23.03.2026",
        A5: "1004",
        B5: "'2026-03-27",
        D5: "'01.04.2026",
        ...Object.fromEntries(rows.map((r) => [`C${R(r)}`, `=B${R(r)}`])),
        ...Object.fromEntries(rows.map((r) => [`E${R(r)}`, `=DATEVALUE(D${R(r)})`])),
        ...Object.fromEntries(rows.map((r) => [`F${R(r)}`, `=E${R(r)}-C${R(r)}`])),
        H2: '=COUNTIFS(C2:C5,">="&DATE(2026,3,1),C2:C5,"<"&DATE(2026,4,1))',
    },
    formats: Object.fromEntries(["C", "E", "F"].flatMap((c) => rows.map((r) => [c + R(r), date]))),
    widths: { B: 130, C: 110, D: 140, E: 110, F: 110, H: 130 },
    headers: ["A1:F1", "H1"],
    locked: ["A1:F1", "A2:B5", "D2:D5", "H1:H2"],
    start: "C2",
};

const ISSUES: readonly FixIssue[] = [
    {
        cell: "C2",
        symptom: "Orders in March shows 0, but all four orders were placed in March.",
        checks: [
            {
                kind: "value",
                cells: "C2:C5",
                expect: { formula: "=DATEVALUE(B2)" },
                formula: true,
                changes: [
                    { set: { B3: "'2026-04-09" }, label: "order 1002's date changed to 9 April" },
                ],
            },
        ],
        hint: "Select `C2`. It copies `B2`, which the export wrote as text that only looks like a date.",
        answer: "`=DATEVALUE(B2)` in `C2`, filled down to `C5`.",
        why: "Text that looks like a date isn't one, so COUNTIFS and sorting skip it. DATEVALUE reads the text and returns a real date. Text to Columns in Excel can convert a whole column in place as well.",
    },
    {
        cell: "E2",
        symptom: "Shipped shows #VALUE! on every row.",
        checks: [
            {
                kind: "value",
                cells: "E2:E5",
                expect: { formula: "=DATE(RIGHT(D2,4),MID(D2,4,2),LEFT(D2,2))" },
                formula: true,
                changes: [
                    {
                        set: { D4: "'20.03.2026" },
                        label: "order 1003's ship date changed to 20.03.2026",
                    },
                ],
                messages: {
                    error: {
                        lead: "{cell} shows {value}.",
                        detail: "DATEVALUE can't read day.month.year text. Take the text apart and rebuild it with DATE.",
                    },
                },
            },
        ],
        hint: "The export writes day, month and year with dots between them. Pull out each part with LEFT, MID and RIGHT.",
        answer: "`=DATE(RIGHT(D2,4),MID(D2,4,2),LEFT(D2,2))` in `E2`, filled down to `E5`.",
        why: "DATEVALUE reads dates the way your computer's settings write them, and this export uses a different order. Rebuilding the date with DATE works whatever the settings are.",
    },
    {
        cell: "F2",
        symptom:
            "Once the dates work, Days to ship shows dates in January 1900 instead of a number of days.",
        checks: [
            {
                kind: "format",
                cells: "F2:F5",
                number: "integer",
                messages: {
                    format: {
                        lead: "{cell} is still formatted as a date.",
                        detail: "Select `F2:F5` and press [[number]].",
                    },
                },
            },
        ],
        hint: "The formula is right. Look at how the cells are formatted.",
        answer: "Select `F2:F5` and press [[number]].",
        why: "The difference between two dates is a number of days. Formatted as a date, a small count of days reads as a day early in Excel's calendar, which starts in January 1900.",
    },
];

const fix: FixStep = {
    format: "fix",
    title: "Fix the order export",
    task: "This export from the online shop wrote its dates as text. Three problems were reported. Find each cause and fix it.",
    sheet: EXPORT,
    issues: ISSUES,
    checks: ISSUES.flatMap((issue) => issue.checks),
    done: "Every date is a real date, March shows four orders and each order took 2 to 7 days to ship.",
    solution: [
        { do: "enter", cell: "C2", text: "=DATEVALUE(B2)" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
        { do: "enter", cell: "E2", text: "=DATE(RIGHT(D2,4),MID(D2,4,2),LEFT(D2,2))" },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
        { do: "select", range: "F2:F5" },
        { do: "keys", shortcut: "number" },
    ],
};

export default defineExercise({
    slug: "dates-stored-as-text",
    title: "Dates stored as text",
    description: "Turn text that looks like a date into a real one with DATEVALUE and DATE.",
    level: "stretch",
    minutes: 7,
    icon: "type",
    access: "pro",
    format: "fix",
    steps: [fix],
});
