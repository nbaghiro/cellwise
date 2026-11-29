import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

/** Support tickets with a priority, a status and how many days each has been open. */
const TICKETS: SheetSpec = {
    rows: 11,
    cols: 6,
    cells: {
        A1: "Priority",
        B1: "Status",
        C1: "Days open",
        A2: "High",
        B2: "Open",
        C2: 2,
        A3: "Low",
        B3: "Closed",
        C3: 1,
        A4: "High",
        B4: "Closed",
        C4: 4,
        A5: "Medium",
        B5: "Open",
        C5: 9,
        A6: "High",
        B6: "Open",
        C6: 7,
        A7: "Low",
        B7: "Open",
        C7: 12,
        A8: "Medium",
        B8: "Closed",
        C8: 3,
        A9: "High",
        B9: "Open",
        C9: 6,
        A10: "Low",
        B10: "Open",
        C10: 1,
        A11: "Medium",
        B11: "Open",
        C11: 5,
        E1: "Open, high priority",
        E2: "Open over 5 days",
    },
    widths: { C: 90, E: 160 },
    locked: ["A1:C11", "E1:E2"],
    headers: ["A1:C1"],
    start: "F1",
};

const urgent: ChallengeStep = {
    format: "challenge",
    title: "Open and urgent",
    task: "In `F1`, count the tickets that are open and high priority.",
    concept:
        '**COUNTIFS** takes pairs of a range and a condition, and counts the rows where every pair matches: `=COUNTIFS(A2:A11,"High",B2:B11,"Open")`.',
    start: "F1",
    cells: ["F1"],
    hints: [
        "You need one pair for the priority and one for the status.",
        'The first pair is `A2:A11,"High"`.',
        '`=COUNTIFS(A2:A11,"High",B2:B11,"Open")`',
    ],
    checks: [
        {
            kind: "value",
            cells: "F1",
            expect: { formula: '=COUNTIFS(A2:A11,"High",B2:B11,"Open")' },
            formula: true,
            changes: [
                { set: { B4: "Open" }, label: "a closed high-priority ticket was reopened" },
                { set: { A10: "High" }, label: "a low-priority ticket was raised to High" },
            ],
            messages: {
                wrong: {
                    lead: "`F1` shows {value}.",
                    detail: "It should be {expected}. Each condition goes straight after its range.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=COUNTIFS(A2:A11,"High",B2:B11,"Open")',
        '=SUMPRODUCT((A2:A11="High")*(B2:B11="Open"))',
    ],
    solution: [{ do: "enter", cell: "F1", text: '=COUNTIFS(A2:A11,"High",B2:B11,"Open")' }],
};

const old: ChallengeStep = {
    format: "challenge",
    title: "Open too long",
    task: "In `F2`, count the open tickets that have been open for more than 5 days.",
    concept:
        'A condition can compare as well as match. Put the operator and the number in quotes together: `">5"`.',
    sheet: "keep",
    start: "F2",
    cells: ["F2"],
    hints: [
        "One pair checks the status, the other checks the days.",
        'The days pair is `C2:C11,">5"`.',
        '`=COUNTIFS(B2:B11,"Open",C2:C11,">5")`',
    ],
    checks: [
        {
            kind: "value",
            cells: "F2",
            expect: { formula: '=COUNTIFS(B2:B11,"Open",C2:C11,">5")' },
            formula: true,
            changes: [
                {
                    set: { C11: 8 },
                    label: "the last ticket has now been open 8 days",
                    tip: 'More than 5 means `">5"`. A ticket open exactly 5 days doesn\'t count.',
                },
                { set: { B7: "Closed" }, label: "the 12-day ticket was closed" },
            ],
            messages: {
                wrong: {
                    lead: "`F2` shows {value}.",
                    detail: 'It should be {expected}. More than 5 is `">5"`, so a ticket open exactly 5 days is left out.',
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ['=COUNTIFS(B2:B11,"Open",C2:C11,">5")', '=SUMPRODUCT((B2:B11="Open")*(C2:C11>5))'],
    solution: [{ do: "enter", cell: "F2", text: '=COUNTIFS(B2:B11,"Open",C2:C11,">5")' }],
};

export default defineExercise({
    slug: "countifs",
    title: "COUNTIFS",
    description: "Count the rows that meet several conditions.",
    level: "core",
    minutes: 6,
    icon: "list-ordered",
    access: "pro",
    format: "challenge",
    sheet: TICKETS,
    steps: [urgent, old],
});
