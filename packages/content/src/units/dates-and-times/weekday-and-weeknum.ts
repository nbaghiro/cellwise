import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6, 7, 8, 9];

const DELIVERIES: SheetSpec = {
    rows: 10,
    cols: 8,
    cells: {
        A1: "Order",
        B1: "Delivery",
        C1: "Day type",
        D1: "Week",
        A2: "D-201",
        B2: "2026-06-01",
        A3: "D-202",
        B3: "2026-06-03",
        A4: "D-203",
        B4: "2026-06-06",
        A5: "D-204",
        B5: "2026-06-07",
        A6: "D-205",
        B6: "2026-06-08",
        A7: "D-206",
        B7: "2026-06-12",
        A8: "D-207",
        B8: "2026-06-13",
        A9: "D-208",
        B9: "2026-06-17",
        F1: "Week to count",
        G1: 24,
        F2: "Deliveries",
    },
    formats: Object.fromEntries(rows.map((r) => [`B${R(r)}`, date])),
    widths: { B: 110, C: 100, F: 120 },
    locked: ["A1:D1", "A2:B9", "F1:F2"],
    headers: ["A1:D1"],
    start: "C2",
};

const dayType: ChallengeStep = {
    format: "challenge",
    title: "Weekend or weekday",
    task: "Weekend deliveries cost extra. In `C2:C9`, show **Weekend** for deliveries on a Saturday or Sunday and **Weekday** for the rest.",
    concept:
        "**WEEKDAY** turns a date into a day number. `=WEEKDAY(B2,2)` counts Monday as 1 through Sunday as 7, so anything over 5 is a weekend.",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9"],
    hints: [
        "Work out the day number with WEEKDAY, then test it with IF.",
        "With a second argument of 2, Saturday is 6 and Sunday is 7.",
        '`=IF(WEEKDAY(B2,2)>5,"Weekend","Weekday")` in `C2`, filled down to `C9`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C9",
            expect: { formula: '=IF(WEEKDAY(B2,2)>5,"Weekend","Weekday")' },
            formula: true,
            ignoreCase: true,
            changes: [
                { set: { B3: "2026-06-14" }, label: "D-202 moved to Sunday 14 June" },
                { set: { B4: "2026-06-05" }, label: "D-203 moved to Friday 5 June" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should show {expected}. Without a second argument, WEEKDAY counts Sunday as 1, so check which numbers you test.",
                },
            },
        },
    ],
    pass: {
        lead: "Three weekend deliveries: D-203, D-204 and D-207.",
        detail: "Move a delivery and its day type follows.",
    },
    solutions: [
        '=IF(WEEKDAY(B2,2)>5,"Weekend","Weekday")',
        '=IF(OR(WEEKDAY(B2)=1,WEEKDAY(B2)=7),"Weekend","Weekday")',
        '=IF(NETWORKDAYS(B2,B2)=0,"Weekend","Weekday")',
    ],
    solution: [
        { do: "enter", cell: "C2", text: '=IF(WEEKDAY(B2,2)>5,"Weekend","Weekday")' },
        { do: "select", range: "C2:C9" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const week: ChallengeStep = {
    format: "challenge",
    title: "Week numbers",
    task: "The warehouse plans by week, with weeks starting on Monday. In `D2:D9`, show each delivery's week number.",
    concept:
        "**WEEKNUM** gives the week of the year. Its second argument sets the first day of the week: 1 for Sunday, 2 for Monday.",
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9"],
    hints: [
        "WEEKNUM takes a date and the day the week starts on.",
        "Use 2 so the week starts on Monday.",
        "`=WEEKNUM(B2,2)` in `D2`, filled down to `D9`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D9",
            expect: { formula: "=WEEKNUM(B2,2)" },
            formula: true,
            changes: [{ set: { B5: "2026-06-21" }, label: "D-204 moved to Sunday 21 June" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. With weeks starting on Sunday, a Sunday delivery lands a week later.",
                },
            },
        },
    ],
    pass: {
        lead: "June's deliveries fall in weeks 23 to 25.",
        detail: "Sunday 7 June stays in week 23 because the week starts on Monday.",
    },
    solutions: ["=WEEKNUM(B2,2)", "=WEEKNUM(B2,11)"],
    solution: [
        { do: "enter", cell: "D2", text: "=WEEKNUM(B2,2)" },
        { do: "select", range: "D2:D9" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const perWeek: ChallengeStep = {
    format: "challenge",
    title: "Deliveries in a week",
    task: "In `G2`, count the deliveries in the week number typed in `G1`.",
    sheet: "keep",
    start: "G2",
    cells: ["G2"],
    hints: [
        "Count the cells in the week column that match `G1`.",
        "COUNTIF takes the range to test and what to match.",
        "`=COUNTIF(D2:D9,G1)`",
    ],
    checks: [
        {
            kind: "value",
            cells: "G2",
            expect: { formula: "=COUNTIF(D2:D9,G1)" },
            formula: true,
            changes: [
                { set: { G1: 23 }, label: "the week to count changed to 23" },
                { set: { B9: "2026-06-10" }, label: "D-208 moved into week 24" },
            ],
        },
    ],
    pass: {
        lead: "Week 24 has three deliveries.",
        detail: "Change `G1` and the count follows.",
    },
    solutions: ["=COUNTIF(D2:D9,G1)", "=COUNTIFS(D2:D9,G1)", "=SUM(--(D2:D9=G1))"],
    solution: [{ do: "enter", cell: "G2", text: "=COUNTIF(D2:D9,G1)" }],
};

export default defineExercise({
    slug: "weekday-and-weeknum",
    title: "WEEKDAY and WEEKNUM",
    description: "Find the day of the week and the week of the year for any date.",
    level: "core",
    minutes: 6,
    icon: "list-ordered",
    access: "pro",
    format: "challenge",
    sheet: DELIVERIES,
    steps: [dayType, week, perWeek],
});
