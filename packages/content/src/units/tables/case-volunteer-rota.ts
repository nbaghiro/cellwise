import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const shifts = [2, 3, 4, 5, 6, 7, 8, 9];
const R = (row: number) => String(row);

const SHIFTS: Readonly<Record<string, CellInput>> = {
    A1: "Volunteer",
    B1: "Day",
    C1: "Start",
    D1: "End",
    E1: "Hours",
    A2: "Amara",
    B2: "Sat",
    C2: 9,
    D2: 13,
    A3: "Ben",
    B3: "Sat",
    C3: 13,
    D3: 17,
    A4: "Chloe",
    B4: "Sat",
    C4: 9,
    D4: 12,
    A5: "Amara",
    B5: "Sun",
    C5: 10,
    D5: 14,
    A6: "Dev",
    B6: "Sun",
    C6: 9,
    D6: 15,
    A7: "Ben",
    B7: "Sun",
    C7: 14,
    D7: 17,
    A8: "Chloe",
    B8: "Sun",
    C8: 12,
    D8: 16,
    A9: "Dev",
    B9: "Sat",
    C9: 12,
    D9: 14,
    A10: "Total",
    G1: "Volunteer",
    H1: "Hours",
    G2: "Amara",
    G3: "Ben",
    G4: "Chloe",
    G5: "Dev",
};

const DONE: Readonly<Record<string, CellInput>> = {
    ...Object.fromEntries(shifts.map((r) => [`E${R(r)}`, "=[@End]-[@Start]"])),
    E10: "=SUBTOTAL(109,[Hours])",
    ...Object.fromEntries(
        [2, 3, 4, 5].map((r) => [`H${R(r)}`, `=SUMIFS(Rota[Hours],Rota[Volunteer],G${R(r)})`]),
    ),
};

/** A food bank's weekend rota, as a table called Rota with a total row. */
const ROTA: SheetSpec = {
    sheets: [{ name: "Rota", cells: SHIFTS, formats: { A10: { bold: true } } }],
    rows: 11,
    cols: 8,
    tables: [{ name: "Rota", range: "A1:E10", totals: true }],
    widths: { A: 96, G: 96 },
    locked: ["Rota!A1:D10", "Rota!E1", "Rota!G1:H1", "Rota!G2:G5"],
    headers: ["Rota!A1:E1", "Rota!G1:H1"],
    start: "E2",
};

const TABLE_ADDRESSES = "(^|[^A-Za-z0-9_])\\$?[A-E]\\$?[0-9]";

const noAddresses = {
    pattern: TABLE_ADDRESSES,
    flags: "i",
    message: {
        lead: "{cell} uses cell addresses.",
        detail: "Use the table's column names, so the rota can grow.",
    },
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Volunteer rota",
    where: "Rota!A1",
    minutes: 15,
    text: "A food bank's weekend rota is already a table called Rota. Shifts start and end on the hour, written as 9 for 9:00 and 13 for 13:00. Work out each shift's hours, total them, see who gives the most time and check what a filter does to the total. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Predict", "eye"],
    ],
    layout: "center",
};

const hours: GuidedStep = {
    format: "guided",
    title: "Hours per shift",
    task: "In `E2:E9`, work out each shift's hours from its start and end, using column names.",
    start: "E2",
    cells: shifts.map((r) => `E${R(r)}`),
    checks: [
        {
            kind: "value",
            cells: "E2:E9",
            expect: { formula: "=[@End]-[@Start]" },
            formula: true,
            changes: [{ set: { "Rota!D3": 18 }, label: "Ben's Saturday shift now ends at 18" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Take the start from the end: {expected}.",
                },
            },
        },
        { kind: "formula", cells: "E2:E9", banned: [noAddresses] },
    ],
    pass: { lead: "Dev's Sunday shift is the longest, at 6 hours." },
    solution: [
        { do: "enter", cell: "E2", text: "=[@End]-[@Start]" },
        { do: "select", range: "E2:E9" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const total: GuidedStep = {
    format: "guided",
    title: "The total row",
    task: "In `E10`, total the hours the way the table's total row does.",
    sheet: "keep",
    start: "E10",
    cells: ["E10"],
    checks: [
        {
            kind: "value",
            cells: "E10",
            expect: { formula: "=SUBTOTAL(109,[Hours])" },
            formula: true,
            changes: [{ set: { "Rota!D3": 18 }, label: "Ben's Saturday shift now ends at 18" }],
        },
        {
            kind: "formula",
            cells: "E10",
            functions: ["SUBTOTAL"],
            banned: [noAddresses],
            messages: {
                function: {
                    lead: "`E10` doesn't use SUBTOTAL.",
                    detail: "The total row uses SUBTOTAL so it follows a filter.",
                },
            },
        },
    ],
    pass: { lead: "30 hours across the weekend." },
    solution: [{ do: "enter", cell: "E10", text: "=SUBTOTAL(109,[Hours])" }],
};

const byVolunteer: GuidedStep = {
    format: "guided",
    title: "Hours by volunteer",
    task: "In `H2:H5`, total each volunteer's hours from the Rota table, reading the name from column G.",
    sheet: "keep",
    start: "H2",
    cells: ["H2", "H3", "H4", "H5"],
    checks: [
        {
            kind: "value",
            cells: "H2:H5",
            expect: { formula: "=SUMIFS(Rota[Hours],Rota[Volunteer],G2)" },
            formula: true,
            changes: [{ set: { "Rota!D2": 14 }, label: "Amara's Saturday shift now ends at 14" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}, that volunteer's hours over both days.",
                },
            },
        },
        { kind: "formula", cells: "H2:H5", functions: ["SUMIFS"], banned: [noAddresses] },
    ],
    pass: { lead: "Amara and Dev give 8 hours each." },
    solution: [
        { do: "enter", cell: "H2", text: "=SUMIFS(Rota[Hours],Rota[Volunteer],G2)" },
        { do: "select", range: "H2:H5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const saturday: PredictStep = {
    format: "predict",
    title: "Filter to Saturday",
    task: "The coordinator filters the rota to Saturday, so the Sunday rows are hidden.",
    sheet: {
        ...ROTA,
        sheets: [
            {
                name: "Rota",
                cells: { ...SHIFTS, ...DONE, E10: "" },
                formats: { A10: { bold: true } },
            },
        ],
        hidden: { Rota: [5, 6, 7, 8] },
        features: { filter: { Rota: { range: "A1:E9", columns: { B: { values: ["Sat"] } } } } },
        start: "E10",
    },
    question: "What does the total row in `E10` show now?",
    answer: 13,
    reveal: [["E10", "=SUBTOTAL(109,[Hours])"]],
    explain:
        "SUBTOTAL leaves out the hidden rows: 4 + 4 + 3 + 2 is 13 hours on Saturday. The totals in `H2:H5` use SUMIFS, which still count Sunday.",
    solution: [{ do: "type", text: "13" }],
};

export default defineExercise({
    slug: "case-volunteer-rota",
    title: "Case: Volunteer rota",
    description: "A timed case on a food bank's weekend rota.",
    level: "stretch",
    minutes: 15,
    icon: "users",
    access: "pro",
    format: "case",
    sheet: ROTA,
    steps: [intro, hours, total, byVolunteer, saturday],
});
