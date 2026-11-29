import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { FixIssue, FixStep } from "@cellwise/exercises/formats/fix";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6, 7];

/** A week of shifts at a small bakery. */
const ROTA: SheetSpec = {
    rows: 8,
    cols: 6,
    cells: {
        A1: "Name",
        B1: "Date",
        C1: "Start",
        D1: "End",
        E1: "Hours",
        F1: "Paid hours",
        A2: "Noor",
        B2: "2026-11-16",
        C2: "6:00",
        D2: "14:00",
        A3: "Tomás",
        B3: "2026-11-17",
        C3: "7:30",
        D3: "15:00",
        A4: "Noor",
        B4: "2026-11-19",
        C4: "6:00",
        D4: "12:30",
        A5: "Ivy",
        B5: "2026-11-20",
        C5: "11:00",
        D5: "19:00",
        A6: "Tomás",
        B6: "2026-11-21",
        C6: "6:00",
        D6: "14:00",
        A7: "Ivy",
        B7: "2026-11-22",
        C7: "8:00",
        D7: "13:00",
    },
    formats: Object.fromEntries(rows.map((r) => [`B${R(r)}`, date])),
    widths: { B: 110, F: 100 },
    locked: ["A1:F1", "A2:D7"],
    headers: ["A1:F1"],
    start: "E2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Staff rota",
    where: "Sheet1!A1",
    minutes: 15,
    text: "A bakery owner has shared a week of shifts. Work out the hours, pay weekend shifts at time and a half, check a night shift and fix the leave sheet. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Challenge", "flask-conical"],
        ["Predict", "eye"],
        ["Fix the sheet", "wrench"],
    ],
    layout: "center",
};

const shiftHours: GuidedStep = {
    format: "guided",
    title: "Hours per shift",
    task: "In `E2:E7`, work out how many hours each shift lasts, as a number such as 8.",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6", "E7"],
    checks: [
        {
            kind: "value",
            cells: "E2:E7",
            expect: { formula: "=(D2-C2)*24" },
            formula: true,
            tolerance: 0.0001,
            changes: [{ set: { D3: "16:00" }, label: "Tomás's Tuesday shift now ends at 16:00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. A time is a fraction of a day, so multiply the length by 24.",
                },
            },
        },
    ],
    pass: { lead: "Noor's Thursday shift is 6.5 hours." },
    solution: [
        { do: "enter", cell: "E2", text: "=(D2-C2)*24" },
        { do: "select", range: "E2:E7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const weekend: ChallengeStep = {
    format: "challenge",
    title: "Time and a half at weekends",
    task: "Weekend shifts are paid at time and a half. In `F2:F7`, show the hours each shift is paid for: hours times 1.5 on Saturday or Sunday, plain hours on other days.",
    sheet: "keep",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5", "F6", "F7"],
    checks: [
        {
            kind: "value",
            cells: "F2:F7",
            expect: { formula: "=IF(WEEKDAY(B2,2)>5,E2*1.5,E2)" },
            formula: true,
            tolerance: 0.0001,
            changes: [
                { set: { B4: "2026-11-21" }, label: "Noor's Thursday shift moved to Saturday" },
                { set: { B6: "2026-11-20" }, label: "Tomás's Saturday shift moved to Friday" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check which day numbers your WEEKDAY test treats as the weekend.",
                },
            },
        },
    ],
    pass: { lead: "The weekend shifts come to 19.5 paid hours." },
    solutions: [
        "=IF(WEEKDAY(B2,2)>5,E2*1.5,E2)",
        "=E2*IF(WEEKDAY(B2,2)>5,1.5,1)",
        "=IF(NETWORKDAYS(B2,B2)=0,E2*1.5,E2)",
    ],
    solution: [
        { do: "enter", cell: "F2", text: "=IF(WEEKDAY(B2,2)>5,E2*1.5,E2)" },
        { do: "select", range: "F2:F7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const nightShift: PredictStep = {
    format: "predict",
    title: "The overnight bake",
    task: "Before a market day, Ivy bakes overnight from 22:00 to 4:00. The owner copied the hours formula onto her row.",
    sheet: {
        rows: 3,
        cols: 5,
        cells: {
            A1: "Name",
            B1: "Date",
            C1: "Start",
            D1: "End",
            E1: "Hours",
            A2: "Ivy",
            B2: "2026-11-27",
            C2: "22:00",
            D2: "4:00",
        },
        formats: { B2: date },
        widths: { B: 110 },
        headers: ["A1:E1"],
        locked: ["A1:E1", "A2:D2"],
        start: "E2",
    },
    question: "`E2` will hold `=(D2-C2)*24`. What number does it show?",
    answer: -18,
    reveal: [["E2", "=(D2-C2)*24"]],
    explain:
        "4:00 is earlier in the day than 22:00, so the shift comes out 18 hours below zero. `=MOD(D2-C2,1)*24` wraps round midnight and gives the 6 hours Ivy worked.",
    solution: [{ do: "type", text: "-18" }],
};

const LEAVE: SheetSpec = {
    rows: 5,
    cols: 5,
    cells: {
        A1: "Name",
        B1: "First day off",
        C1: "Last day off",
        D1: "Days of leave",
        E1: "Back on",
        A2: "Noor",
        B2: "2026-12-03",
        C2: "2026-12-09",
        A3: "Tomás",
        B3: "2026-12-14",
        C3: "2026-12-18",
        A4: "Ivy",
        B4: "2027-01-11",
        C4: "2027-01-15",
        D2: "=C2-B2+1",
        D3: "=NETWORKDAYS(B3,C3)",
        D4: "=NETWORKDAYS(B4,C4)",
        E2: "=WORKDAY(C2,1)",
        E3: "=WORKDAY(C3,1)",
        E4: "=C4+1",
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C", "E"].flatMap((c) => [2, 3, 4].map((r) => [c + R(r), date])),
        ),
    },
    widths: { B: 120, C: 120, D: 110, E: 110 },
    headers: ["A1:E1"],
    locked: ["A1:E1", "A2:C4"],
    start: "D2",
};

const LEAVE_ISSUES: readonly FixIssue[] = [
    {
        cell: "D2",
        symptom: "Noor's leave counts the weekend days too, unlike everyone else's.",
        checks: [
            {
                kind: "value",
                cells: "D2",
                expect: { formula: "=NETWORKDAYS(B2,C2)" },
                formula: true,
                changes: [
                    { set: { C2: "2026-12-15" }, label: "Noor's leave now ends on 15 December" },
                ],
            },
        ],
        why: "Subtracting the dates counts every calendar day. NETWORKDAYS counts only working days, like the rows below.",
    },
    {
        cell: "E4",
        symptom: "Ivy is down to come back on a Saturday.",
        checks: [
            {
                kind: "value",
                cells: "E4",
                expect: { formula: "=WORKDAY(C4,1)" },
                formula: true,
                changes: [
                    { set: { C4: "2027-01-13" }, label: "Ivy's leave now ends on 13 January" },
                ],
            },
        ],
        why: "Adding 1 lands on the next calendar day, which is a Saturday here. WORKDAY moves to the next working day.",
    },
];

const leave: FixStep = {
    format: "fix",
    title: "Fix the leave sheet",
    task: "The owner's leave sheet has two problems. Find each one and fix it.",
    sheet: LEAVE,
    issues: LEAVE_ISSUES,
    checks: LEAVE_ISSUES.flatMap((issue) => issue.checks),
    done: "Every row counts working days, and everyone comes back on a weekday.",
    solution: [
        { do: "enter", cell: "D2", text: "=NETWORKDAYS(B2,C2)" },
        { do: "enter", cell: "E4", text: "=WORKDAY(C4,1)" },
    ],
};

export default defineExercise({
    slug: "case-staff-rota",
    title: "Case: Staff rota",
    description: "A timed case on a bakery's weekly rota and leave sheet.",
    level: "stretch",
    minutes: 15,
    icon: "users",
    access: "pro",
    format: "case",
    sheet: ROTA,
    steps: [intro, shiftHours, weekend, nightShift, leave],
});
