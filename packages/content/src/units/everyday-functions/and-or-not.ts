import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const column = (c: string) => [2, 3, 4, 5, 6, 7].map((r) => c + String(r));

/** Staff with years of service, a rating out of 5 and whether they're on probation. */
const STAFF: SheetSpec = {
    rows: 8,
    cols: 7,
    cells: {
        A1: "Name",
        B1: "Years",
        C1: "Rating",
        D1: "Probation",
        E1: "Bonus",
        F1: "Review",
        G1: "Mentor",
        A2: "Ana",
        B2: 4,
        C2: 5,
        D2: false,
        A3: "Ben",
        B3: 1,
        C3: 4,
        D3: true,
        A4: "Chloe",
        B4: 6,
        C4: 2,
        D4: false,
        A5: "Dev",
        B5: 2,
        C5: 3,
        D5: false,
        A6: "Elif",
        B6: 3,
        C6: 4,
        D6: true,
        A7: "Femi",
        B7: 1,
        C7: 5,
        D7: true,
    },
    widths: { D: 90 },
    locked: ["A1:G1", "A2:D7"],
    headers: ["A1:G1"],
    start: "E2",
};

const both: ChallengeStep = {
    format: "challenge",
    title: "Both conditions",
    task: "Fill `E2:E7` with TRUE for staff who get a bonus: at least 2 years **and** a rating of 4 or more.",
    concept: "**AND** returns TRUE only when every test inside it is TRUE: `=AND(B2>=2,C2>=4)`.",
    start: "E2",
    cells: column("E"),
    hints: [
        "Put both tests inside one AND, separated by a comma.",
        "The tests are `B2>=2` and `C2>=4`.",
        "`=AND(B2>=2,C2>=4)` in `E2`, filled down to `E7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:E7",
            expect: { formula: "=AND(B2>=2,C2>=4)" },
            formula: true,
            changes: [{ set: { B3: 3 }, label: "Ben's years changed to 3" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Both tests have to be TRUE.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ["=AND(B2>=2,C2>=4)", "=IF(B2>=2,C2>=4,FALSE)", "=(B2>=2)*(C2>=4)=1"],
    solution: [
        { do: "enter", cell: "E2", text: "=AND(B2>=2,C2>=4)" },
        { do: "select", range: "E2:E7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const either: ChallengeStep = {
    format: "challenge",
    title: "Either one",
    task: "Fill `F2:F7` with TRUE for staff who need a review: a rating of 2 or less, **or** on probation.",
    concept:
        "**OR** returns TRUE when at least one test is TRUE. Column D already holds TRUE or FALSE, so it can be a test on its own.",
    sheet: "keep",
    start: "F2",
    cells: column("F"),
    hints: [
        "One test is on the rating, the other is column D.",
        "`D2` is already TRUE or FALSE, so `=OR(C2<=2,D2)` works.",
        "`=OR(C2<=2,D2)` in `F2`, filled down to `F7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:F7",
            expect: { formula: "=OR(C2<=2,D2)" },
            formula: true,
            changes: [{ set: { C5: 1 }, label: "Dev's rating changed to 1" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Either test is enough.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ["=OR(C2<=2,D2)", "=OR(C2<=2,D2=TRUE)", "=IF(D2,TRUE,C2<=2)"],
    solution: [
        { do: "enter", cell: "F2", text: "=OR(C2<=2,D2)" },
        { do: "select", range: "F2:F7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const not: ChallengeStep = {
    format: "challenge",
    title: "Turn it round",
    task: "Fill `G2:G7` with TRUE for staff who can mentor: at least 3 years and **not** on probation.",
    concept: "**NOT** flips TRUE to FALSE and FALSE to TRUE, so `NOT(D2)` means not on probation.",
    sheet: "keep",
    start: "G2",
    cells: column("G"),
    hints: [
        "Combine a test on years with NOT on column D, inside AND.",
        "The second test is `NOT(D2)`.",
        "`=AND(B2>=3,NOT(D2))` in `G2`, filled down to `G7`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "G2:G7",
            expect: { formula: "=AND(B2>=3,NOT(D2))" },
            formula: true,
            changes: [{ set: { D6: false }, label: "Elif finished probation" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Elif has the years but is still on probation.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ["=AND(B2>=3,NOT(D2))", "=AND(B2>=3,D2=FALSE)", "=NOT(OR(B2<3,D2))"],
    solution: [
        { do: "enter", cell: "G2", text: "=AND(B2>=3,NOT(D2))" },
        { do: "select", range: "G2:G7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "and-or-not",
    title: "AND, OR, NOT",
    description: "Combine tests in one formula.",
    level: "core",
    minutes: 7,
    icon: "toggle-left",
    access: "pro",
    format: "challenge",
    sheet: STAFF,
    steps: [both, either, not],
});
