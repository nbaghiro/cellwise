import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const SCORES: SheetSpec = {
    rows: 8,
    cols: 6,
    cells: {
        A1: "Student",
        B1: "Score",
        C1: "Result",
        E1: "Pass mark",
        F1: 60,
        A2: "Ana",
        B2: 72,
        A3: "Ben",
        B3: 58,
        A4: "Chloe",
        B4: 91,
        A5: "Dev",
        B5: 60,
        A6: "Elif",
        B6: 45,
        A7: "Femi",
        B7: 66,
    },
    widths: { E: 100 },
    locked: ["A1:C1", "A2:B7", "E1:F1"],
    headers: ["A1:C1", "E1"],
    start: "C2",
};

const passOrRetake: ChallengeStep = {
    format: "challenge",
    title: "Pass or retake",
    task: "Fill `C2:C7` with **Pass** when the score is at least the pass mark in `F1`, and **Retake** when it isn't.",
    concept:
        "**IF** takes a test, what to show when it's TRUE and what to show when it's FALSE: `=IF(test, if true, if false)`. Text goes in double quotes.",
    sheet: SCORES,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7"],
    hints: [
        "The test compares the score with `F1`. Lock `F1` with $ so it stays put when you fill down.",
        "Start with `=IF(B2>=$F$1,` and then the two results in quotes.",
        '`=IF(B2>=$F$1,"Pass","Retake")` in `C2`, filled down to `C7`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C7",
            expect: { formula: '=IF(B2>=$F$1,"Pass","Retake")' },
            formula: true,
            changes: [
                {
                    set: { F1: 70 },
                    label: "the pass mark changed to 70",
                    tip: "Point at `$F$1` rather than typing 60, so the results follow the pass mark.",
                },
                { set: { B3: 64 }, label: "Ben's score changed to 64" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Dev scored exactly 60, which passes, so use `>=`.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ['=IF(B2>=$F$1,"Pass","Retake")', '=IF(B2<$F$1,"Retake","Pass")'],
    solution: [
        { do: "enter", cell: "C2", text: '=IF(B2>=$F$1,"Pass","Retake")' },
        { do: "select", range: "C2:C7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const BONUS: SheetSpec = {
    rows: 7,
    cols: 7,
    cells: {
        A1: "Rep",
        B1: "Sales",
        C1: "Target",
        D1: "Bonus",
        F1: "Bonus rate",
        G1: 0.1,
        A2: "Ana",
        B2: 12400,
        C2: 12000,
        A3: "Ben",
        B3: 9800,
        C3: 11000,
        A4: "Chloe",
        B4: 15000,
        C4: 15000,
        A5: "Dev",
        B5: 7200,
        C5: 8000,
        A6: "Elif",
        B6: 13900,
        C6: 12500,
    },
    formats: {
        ...Object.fromEntries(
            ["B", "C", "D"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [c + R(r), cur])),
        ),
        G1: pct,
    },
    widths: { F: 96 },
    locked: ["A1:D1", "A2:C6", "F1:G1"],
    headers: ["A1:D1", "F1"],
    start: "D2",
};

const bonus: ChallengeStep = {
    format: "challenge",
    title: "Bonus on target",
    task: "Fill `D2:D6` with each rep's bonus: their sales times the rate in `G1` when they reach target, and 0 when they don't.",
    sheet: BONUS,
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6"],
    hints: [
        "The test is whether sales are at least the target.",
        "When it's TRUE, the result is `B2*$G$1`. When it's FALSE, it's 0.",
        "`=IF(B2>=C2,B2*$G$1,0)` in `D2`, filled down to `D6`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D6",
            expect: { formula: "=IF(B2>=C2,B2*$G$1,0)" },
            formula: true,
            changes: [
                { set: { G1: 0.05 }, label: "the bonus rate changed to 5%" },
                { set: { B3: 11500 }, label: "Ben's sales changed to $11,500.00" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Chloe is exactly on target, which earns the bonus.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ["=IF(B2>=C2,B2*$G$1,0)", "=(B2>=C2)*B2*$G$1", "=IF(B2<C2,0,B2*$G$1)"],
    solution: [
        { do: "enter", cell: "D2", text: "=IF(B2>=C2,B2*$G$1,0)" },
        { do: "select", range: "D2:D6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "if",
    title: "IF",
    description: "Return one value or another.",
    level: "starter",
    minutes: 6,
    icon: "split",
    access: "pro",
    format: "challenge",
    steps: [passOrRetake, bonus],
});
