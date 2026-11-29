import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (row: number) => String(row);

const CONTRACTS: SheetSpec = {
    rows: 6,
    cols: 6,
    cells: {
        A1: "Client",
        B1: "Start",
        C1: "Months",
        D1: "Renewal",
        E1: "Month end",
        F1: "Check-in",
        A2: "Harbour Dental",
        B2: "2026-01-31",
        C2: 12,
        A3: "Lime Studio",
        B3: "2026-03-15",
        C3: 6,
        A4: "Northgate Legal",
        B4: "2026-05-01",
        C4: 24,
        A5: "Pine & Co",
        B5: "2026-08-20",
        C5: 3,
    },
    formats: Object.fromEntries(
        ["B", "D", "E", "F"].flatMap((c) => [2, 3, 4, 5].map((r) => [c + R(r), date])),
    ),
    widths: { A: 130, B: 110, D: 110, E: 110, F: 110 },
    locked: ["A1:F1", "A2:C5"],
    headers: ["A1:F1"],
    start: "D2",
};

const renewal: GuidedStep = {
    format: "guided",
    title: "Months from a date",
    task: "In `D2`, work out when each contract renews: the start date plus its length in months. Fill it down to `D5`.",
    concept:
        "**EDATE** moves a date by whole months: `=EDATE(B2,C2)`. Adding `C2*30` days drifts, because months aren't all 30 days long.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "EDATE takes a start date and a number of months.",
        "The start is in column B and the months are in column C.",
        "`=EDATE(B2,C2)` in `D2`, then fill down to `D5`.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "D2:D5",
            functions: ["EDATE"],
            messages: {
                function: {
                    lead: "{cell} doesn't use EDATE.",
                    detail: "Adding days drifts across months of different lengths. EDATE moves by whole months.",
                },
            },
        },
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: "=EDATE(B2,C2)" },
            formula: true,
            changes: [{ set: { C3: 9 }, label: "Lime Studio's contract changed to 9 months" }],
        },
    ],
    pass: {
        lead: "Northgate Legal renews on 1 May 2028.",
        detail: "Harbour Dental started on 31 January and renews exactly a year later.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=EDATE(B2,C2)" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const monthEnd: GuidedStep = {
    format: "guided",
    title: "The last day of the month",
    task: "Invoices go out on the last day of the month each contract starts. In `E2`, find that day and fill it down to `E5`.",
    concept:
        "**EOMONTH** returns the last day of a month: `=EOMONTH(B2,0)` for the start's own month, 1 for the month after, -1 for the month before.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: "keep",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5"],
    hints: [
        "EOMONTH takes a date and how many months to move first.",
        "The month you want is the start's own month, so move 0 months.",
        "`=EOMONTH(B2,0)` in `E2`, then fill down to `E5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:E5",
            expect: { formula: "=EOMONTH(B2,0)" },
            formula: true,
            changes: [
                { set: { B5: "2026-09-04" }, label: "Pine & Co's start moved to 4 September" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}, the last day of the start's own month. Check the second argument is 0.",
                },
            },
        },
    ],
    pass: {
        lead: "Every invoice date is a month end.",
        detail: "February, April and other short months take care of themselves.",
    },
    solution: [
        { do: "enter", cell: "E2", text: "=EOMONTH(B2,0)" },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const shortMonth: PredictStep = {
    format: "predict",
    title: "One month after 31 January",
    task: "Harbour Dental wants a check-in one month after it starts. February has no 31st.",
    sheet: "keep",
    start: "F2",
    question: "`F2` will hold `=EDATE(B2,1)`. What does it show?",
    options: ["28 Feb 2026", "3 Mar 2026", "1 Mar 2026", "#NUM!"],
    answer: 0,
    reveal: [["F2", "=EDATE(B2,1)"]],
    explain:
        "When the day doesn't exist in the new month, EDATE uses that month's last day. Adding 31 days instead would land on 3 March.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "date-functions",
    title: "Date functions",
    description: "Move dates by months with EDATE and find month ends with EOMONTH.",
    level: "starter",
    minutes: 5,
    icon: "calendar-clock",
    access: "pro",
    format: "guided",
    sheet: CONTRACTS,
    steps: [renewal, monthEnd, shortMonth],
});
