import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** A day's delivery log in the order the stops happened. Drivers appear more than once. */
const LOG: SheetSpec = {
    rows: 10,
    cols: 6,
    cells: {
        A1: "Driver",
        B1: "Stop",
        A2: "Ben",
        B2: "Harbour St",
        A3: "Ana",
        B3: "Mill Lane",
        A4: "Chen",
        B4: "Station Rd",
        A5: "Ben",
        B5: "Park View",
        A6: "Dee",
        B6: "North Gate",
        A7: "Ana",
        B7: "Elm Court",
        A8: "Ben",
        B8: "Quay Road",
        A9: "Chen",
        B9: "Bridge St",
        D1: "Driver",
        E1: "First position",
        F1: "Last stop",
        D2: "Ben",
    },
    widths: { B: 100, D: 80, E: 110, F: 100 },
    headers: ["A1:B1", "D1:F1"],
    locked: ["A1:B9", "D1:F1"],
    start: "E2",
};

const first: GuidedStep = {
    format: "guided",
    title: "Find where it sits",
    task: "In `E2`, use XMATCH to find the position of the first stop for the driver in `D2`.",
    concept:
        "XMATCH finds a value in a range and returns its position, counted from the top. It uses exact match unless you ask for something else: `=XMATCH(D2, A2:A9)`.",
    start: "E2",
    cells: ["E2"],
    hints: [
        "XMATCH takes what to find and where to look.",
        "Look for `D2` in the driver column, `A2:A9`.",
        "`=XMATCH(D2, A2:A9)`",
    ],
    checks: [
        {
            kind: "formula",
            cells: "E2",
            functions: ["XMATCH"],
            messages: {
                empty: { lead: "`E2` is still empty.", detail: "Type `=XMATCH(` to start." },
                function: {
                    lead: "`E2` doesn't use XMATCH.",
                    detail: "This exercise is about XMATCH. MATCH works the same way for a first match.",
                },
            },
        },
        {
            kind: "value",
            cells: "E2",
            expect: { formula: "=XMATCH(D2,A2:A9)" },
            formula: true,
            changes: [{ set: { D2: "Dee" }, label: "the driver in D2 changed to Dee" }],
        },
    ],
    pass: {
        lead: "Ben's first stop is position 1.",
        detail: "XMATCH returns where the value is, not the value itself. The next steps put that position to use.",
    },
    solution: [{ do: "enter", cell: "E2", text: "=XMATCH(D2,A2:A9)" }],
};

const reverse: PredictStep = {
    format: "predict",
    title: "Search from the bottom",
    task: "XMATCH's fourth argument sets the direction. -1 searches from the last row up.",
    sheet: "keep",
    start: "F2",
    question: 'What does `=XMATCH("Ben", A2:A9, 0, -1)` return? Type the number.',
    answer: 7,
    explain:
        "Searching from the bottom, the first Ben it meets is in row 8 of the sheet, which is position 7 of `A2:A9`. Positions still count from the top.",
    solution: [{ do: "type", text: "7" }],
};

const last: GuidedStep = {
    format: "guided",
    title: "Use the position",
    task: "In `F2`, show the last stop for the driver in `D2`. Find the position with XMATCH searching from the bottom, and pass it to INDEX.",
    concept:
        "INDEX takes a range and a position. Give it the stop column and the position XMATCH found: `=INDEX(B2:B9, XMATCH(D2, A2:A9, 0, -1))`.",
    sheet: "keep",
    start: "F2",
    cells: ["F2"],
    hints: [
        "XMATCH finds the row; INDEX brings back the stop from it.",
        "The position is `XMATCH(D2, A2:A9, 0, -1)`. INDEX reads `B2:B9`.",
        "`=INDEX(B2:B9, XMATCH(D2, A2:A9, 0, -1))`",
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            functions: ["XMATCH"],
            messages: {
                function: {
                    lead: "`F2` doesn't use XMATCH.",
                    detail: "Find the position of the last stop with XMATCH and -1.",
                },
            },
        },
        {
            kind: "value",
            cells: "F2",
            expect: { formula: "=INDEX(B2:B9,XMATCH(D2,A2:A9,0,-1))" },
            formula: true,
            changes: [
                { set: { D2: "Ana" }, label: "the driver in D2 changed to Ana" },
                { set: { A9: "Ben" }, label: "Ben also drove the stop on Bridge St" },
            ],
            messages: {
                wrong: {
                    lead: "`F2` shows {value}.",
                    detail: "If that's the first stop, add 0 and -1 to XMATCH so it searches from the bottom.",
                },
            },
        },
    ],
    pass: {
        lead: "Ben's last stop was Quay Road.",
        detail: "XLOOKUP has the same direction argument: `=XLOOKUP(D2, A2:A9, B2:B9, , 0, -1)`.",
    },
    solution: [{ do: "enter", cell: "F2", text: "=INDEX(B2:B9,XMATCH(D2,A2:A9,0,-1))" }],
};

const wildcard: PredictStep = {
    format: "predict",
    title: "Match part of the text",
    task: "Match mode 2 lets `*` stand for any run of characters and `?` for any one character.",
    sheet: "keep",
    start: "D4",
    question: 'What does `=XMATCH("*Rd", B2:B9, 2)` return? Type the number.',
    answer: 3,
    explain:
        "`*Rd` matches any stop that ends in Rd. The first is Station Rd, position 3. Quay Road doesn't match, because it ends in Road.",
    solution: [{ do: "type", text: "3" }],
};

export default defineExercise({
    slug: "xmatch",
    title: "XMATCH",
    description: "Find a position, then use it.",
    level: "core",
    minutes: 6,
    icon: "scan-search",
    access: "pro",
    format: "guided",
    sheet: LOG,
    steps: [first, reverse, last, wildcard],
});
