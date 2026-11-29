import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (row: number) => String(row);

const HOLIDAYS = {
    F1: "Holiday",
    G1: "Date",
    F2: "Spring holiday",
    G2: "2026-05-25",
    F3: "Summer holiday",
    G3: "2026-07-03",
    F4: "Autumn holiday",
    G4: "2026-09-07",
} as const;

const holidayFormats = Object.fromEntries([2, 3, 4].map((r) => [`G${R(r)}`, date]));

const PLAN: SheetSpec = {
    rows: 6,
    cols: 7,
    cells: {
        A1: "Task",
        B1: "Start",
        C1: "Work days",
        D1: "Finish",
        A2: "Design",
        B2: "2026-05-18",
        C2: 5,
        A3: "Build",
        B3: "2026-05-26",
        C3: 15,
        A4: "Test",
        B4: "2026-06-22",
        C4: 8,
        A5: "Launch prep",
        B5: "2026-06-29",
        C5: 6,
        ...HOLIDAYS,
    },
    formats: {
        ...Object.fromEntries(["B", "D"].flatMap((c) => [2, 3, 4, 5].map((r) => [c + R(r), date]))),
        ...holidayFormats,
    },
    widths: { A: 110, B: 110, C: 90, D: 110, F: 120, G: 110 },
    locked: ["A1:D1", "A2:C5", "F1:G4"],
    headers: ["A1:D1", "F1:G1"],
    start: "D2",
};

const finish: ChallengeStep = {
    format: "challenge",
    title: "Finish dates",
    task: "In `D2:D5`, work out when each task finishes: its start plus its work days, skipping weekends and the holidays in `G2:G4`.",
    concept:
        "**WORKDAY** counts forward in working days from a start date and skips any dates you list as holidays. The start day itself isn't counted.",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "WORKDAY takes a start date, a number of working days and an optional list of holidays.",
        "Lock the holiday list with $ so it stays put when you fill down: `$G$2:$G$4`.",
        "`=WORKDAY(B2,C2,$G$2:$G$4)` in `D2`, filled down to `D5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: "=WORKDAY(B2,C2,$G$2:$G$4)" },
            formula: true,
            changes: [
                { set: { C3: 20 }, label: "Build changed to 20 work days" },
                {
                    set: { G3: "2026-06-30" },
                    label: "the summer holiday moved to 30 June",
                    tip: "Include the holiday list, locked with $, so a moved holiday is skipped too.",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check the holidays in `G2:G4` are skipped, and that the list is locked with $.",
                },
            },
        },
    ],
    pass: {
        lead: "Launch prep finishes on 8 July 2026.",
        detail: "The summer holiday on 3 July pushed it back a day.",
    },
    solutions: ["=WORKDAY(B2,C2,$G$2:$G$4)", "=WORKDAY.INTL(B2,C2,1,$G$2:$G$4)"],
    solution: [
        { do: "enter", cell: "D2", text: "=WORKDAY(B2,C2,$G$2:$G$4)" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const SPRINTS: SheetSpec = {
    rows: 6,
    cols: 7,
    cells: {
        A1: "Sprint",
        B1: "Start",
        C1: "End",
        D1: "Work days",
        A2: "Sprint 1",
        B2: "2026-05-11",
        C2: "2026-05-29",
        A3: "Sprint 2",
        B3: "2026-06-01",
        C3: "2026-06-19",
        A4: "Sprint 3",
        B4: "2026-06-22",
        C4: "2026-07-10",
        A5: "Sprint 4",
        B5: "2026-08-31",
        C5: "2026-09-18",
        ...HOLIDAYS,
    },
    formats: {
        ...Object.fromEntries(["B", "C"].flatMap((c) => [2, 3, 4, 5].map((r) => [c + R(r), date]))),
        ...holidayFormats,
    },
    widths: { A: 90, B: 110, C: 110, D: 90, F: 120, G: 110 },
    locked: ["A1:D1", "A2:C5", "F1:G4"],
    headers: ["A1:D1", "F1:G1"],
    start: "D2",
};

const count: ChallengeStep = {
    format: "challenge",
    title: "Working days in a sprint",
    task: "In `D2:D5`, count the working days in each sprint, from start to end, leaving out weekends and the holidays in `G2:G4`.",
    concept:
        "**NETWORKDAYS** counts the working days between two dates, and counts both the start and the end.",
    sheet: SPRINTS,
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "NETWORKDAYS takes a start date, an end date and an optional list of holidays.",
        "Lock the holiday list with $: `$G$2:$G$4`.",
        "`=NETWORKDAYS(B2,C2,$G$2:$G$4)` in `D2`, filled down to `D5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: "=NETWORKDAYS(B2,C2,$G$2:$G$4)" },
            formula: true,
            changes: [
                { set: { C3: "2026-06-26" }, label: "Sprint 2 now ends on 26 June" },
                {
                    set: { G2: "2026-06-03" },
                    label: "the spring holiday moved to 3 June",
                    tip: "Include the holiday list, locked with $, so every sprint skips it.",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Subtracting the dates counts weekends too.",
                },
            },
        },
    ],
    pass: {
        lead: "Sprints 1, 3 and 4 have 14 working days. Sprint 2 has 15.",
        detail: "Each sprint with a holiday in it loses a day.",
    },
    solutions: ["=NETWORKDAYS(B2,C2,$G$2:$G$4)", "=NETWORKDAYS.INTL(B2,C2,1,$G$2:$G$4)"],
    solution: [
        { do: "enter", cell: "D2", text: "=NETWORKDAYS(B2,C2,$G$2:$G$4)" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "working-days",
    title: "Working days",
    description: "Count and add working days with NETWORKDAYS and WORKDAY, holidays included.",
    level: "core",
    minutes: 6,
    icon: "calendar-range",
    access: "pro",
    format: "challenge",
    sheet: PLAN,
    steps: [finish, count],
});
