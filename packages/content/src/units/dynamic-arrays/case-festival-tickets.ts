import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spilled, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

/** A weekend festival's ticket orders. */
const ORDERS: Readonly<Record<string, CellInput>> = {
    A1: "Order",
    B1: "Day",
    C1: "Ticket",
    D1: "Qty",
    E1: "Amount",
    ...Object.fromEntries(
        (
            [
                [1001, "Fri", "Day pass", 2, 120],
                [1002, "Sat", "Weekend", 1, 145],
                [1003, "Sat", "VIP", 2, 480],
                [1004, "Fri", "Weekend", 4, 580],
                [1005, "Sun", "Day pass", 3, 180],
                [1006, "Sat", "Day pass", 2, 120],
                [1007, "Fri", "VIP", 1, 240],
                [1008, "Sun", "Weekend", 2, 290],
                [1009, "Sat", "Day pass", 5, 300],
                [1010, "Sun", "VIP", 3, 720],
                [1011, "Fri", "Day pass", 1, 60],
                [1012, "Sat", "Weekend", 3, 435],
            ] as const
        ).flatMap((row, i) =>
            row.map((value, c) => [`${"ABCDE".charAt(c)}${String(i + 2)}`, value]),
        ),
    ),
};

const TICKETS: SheetSpec = {
    rows: 14,
    cols: 14,
    cells: {
        ...ORDERS,
        G1: "Ticket",
        H1: "Takings",
        J1: "Order",
        K1: "Amount",
        M1: "Day",
        N1: "Takings",
    },
    formats: formatCells(["E", "H", "K", "N"], rowsFrom(2, 13), cur),
    widths: { C: 90, G: 90, H: 100, K: 100, N: 100 },
    headers: ["A1:E1", "G1:H1", "J1:K1", "M1:N1"],
    locked: ["A1:E13", "G1:H1", "J1:K1", "M1:N1"],
    start: "G2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Count the tickets",
    where: "Sheet1!A1",
    minutes: 15,
    text: "A weekend festival has sent you its ticket orders. List the ticket types, total the takings, find the biggest orders and check one of the organiser's formulas. Every answer should update when an order changes. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Formula challenge", "flask-conical"],
        ["Predict", "eye"],
    ],
    layout: "center",
};

const types: GuidedStep = {
    format: "guided",
    title: "Ticket types",
    task: "In `G2`, list each ticket type once, from A to Z.",
    start: "G2",
    cells: ["G2"],
    checks: [
        {
            kind: "value",
            cells: "G2:G4",
            expect: spilled("=SORT(UNIQUE($C$2:$C$13))", 3),
            formula: true,
            changes: [
                {
                    set: { C3: "Camping", C8: "Camping" },
                    label: "two orders changed to Camping tickets",
                },
            ],
            messages: spillMessages("G2"),
        },
    ],
    pass: { lead: "Day pass, VIP and Weekend." },
    solution: [{ do: "enter", cell: "G2", text: "=SORT(UNIQUE(C2:C13))" }],
};

const takings: GuidedStep = {
    format: "guided",
    title: "Takings by ticket",
    task: "In `H2`, total the amount for each ticket type in `G2#`.",
    sheet: "keep",
    start: "H2",
    cells: ["H2"],
    checks: [
        {
            kind: "value",
            cells: "H2:H4",
            expect: spilled("=SUMIF($C$2:$C$13,$G$2#,$E$2:$E$13)", 3),
            formula: true,
            changes: [{ set: { E6: 240 }, label: "order 1005 changed to $240.00" }],
            messages: spillMessages(
                "H2",
                "It should be {expected}. Total column E for each ticket type in `G2#`.",
            ),
        },
    ],
    pass: { lead: "Weekend tickets took the most: $1,450.00." },
    solution: [{ do: "enter", cell: "H2", text: "=SUMIF(C2:C13,G2#,E2:E13)" }],
};

const top: ChallengeStep = {
    format: "challenge",
    title: "The three biggest orders",
    task: "In `J2`, list the order number and amount of the three biggest orders, biggest first.",
    sheet: "keep",
    start: "J2",
    cells: ["J2"],
    checks: [
        {
            kind: "value",
            cells: "J2:K4",
            expect: spilled("=TAKE(SORT(CHOOSECOLS($A$2:$E$13,1,5),2,-1),3)", 3, 2),
            formula: true,
            changes: [
                {
                    set: { E3: 900 },
                    label: "order 1002 changed to $900.00",
                    tip: "Sort the orders by amount and take the top rows, so the list follows the data.",
                },
            ],
            messages: spillMessages(
                "J2",
                "It should be {expected}. Sort by amount, biggest first, and keep three orders.",
            ),
        },
    ],
    pass: { lead: "Order 1010 is the biggest at $720.00." },
    solutions: [
        "=TAKE(SORT(CHOOSECOLS(A2:E13,1,5),2,-1),3)",
        "=CHOOSECOLS(TAKE(SORT(A2:E13,5,-1),3),1,5)",
        "=TAKE(SORTBY(HSTACK(A2:A13,E2:E13),E2:E13,-1),3)",
    ],
    solution: [{ do: "enter", cell: "J2", text: "=TAKE(SORT(CHOOSECOLS(A2:E13,1,5),2,-1),3)" }],
};

const days: GuidedStep = {
    format: "guided",
    title: "Takings by day",
    task: "In `M2`, total the takings for each day, with a total row at the bottom.",
    sheet: "keep",
    start: "M2",
    cells: ["M2"],
    checks: [
        {
            kind: "value",
            cells: "M2:N5",
            expect: spilled("=GROUPBY($B$2:$B$13,$E$2:$E$13,SUM)", 4, 2),
            formula: true,
            changes: [{ set: { E12: 120 }, label: "order 1011 changed to $120.00" }],
            messages: spillMessages(
                "M2",
                "It should be {expected}. Group by day and total the amounts.",
            ),
        },
    ],
    pass: { lead: "Saturday took $1,480.00 of the $3,670.00." },
    solution: [{ do: "enter", cell: "M2", text: "=GROUPBY(B2:B13,E2:E13,SUM)" }],
};

const organiser: PredictStep = {
    format: "predict",
    title: "Check the organiser's formula",
    task: "The organiser wants every Saturday order plus every VIP order, and wrote a formula to count them.",
    sheet: {
        rows: 14,
        cols: 8,
        cells: { ...ORDERS, G1: "Orders" },
        formats: formatCells(["E"], rowsFrom(2, 13), cur),
        widths: { C: 90, G: 90 },
        headers: ["A1:E1", "G1"],
        start: "G2",
    },
    question:
        '`G2` will hold `=ROWS(FILTER(A2:A13,(B2:B13="Sat")+(C2:C13="VIP")))`. What does it show?',
    options: ["2", "5", "7", "8"],
    answer: 2,
    reveal: [["G2", '=ROWS(FILTER(A2:A13,(B2:B13="Sat")+(C2:C13="VIP")))']],
    explain:
        "Adding the tests keeps a row that passes either one. Five Saturday orders and two VIP orders on other days make 7. Order 1003 is both, but FILTER returns each row once.",
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "case-festival-tickets",
    title: "Case: Festival tickets",
    description: "A timed case on ticket sales.",
    level: "stretch",
    minutes: 15,
    icon: "ticket",
    access: "pro",
    format: "case",
    sheet: TICKETS,
    steps: [intro, types, takings, top, days, organiser],
});
