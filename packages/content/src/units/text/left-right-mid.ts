import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** Document codes in one column: type, year and number joined by hyphens. */
const CODES: SheetSpec = {
    rows: 6,
    cols: 4,
    cells: {
        A1: "Code",
        B1: "Type",
        C1: "Year",
        D1: "Number",
        A2: "INV-2026-0042",
        A3: "CRN-2026-0107",
        A4: "INV-2025-0981",
        A5: "QTE-2026-0015",
    },
    widths: { A: 140, B: 80, C: 80, D: 90 },
    locked: ["A1:D1", "A2:A5"],
    headers: ["A1:D1"],
    start: "B2",
};

const type: GuidedStep = {
    format: "guided",
    title: "Take the first three",
    task: "In `B2`, take the first three characters of the code. Then fill it down to `B5`.",
    concept:
        "**LEFT** returns characters from the start of some text. `LEFT(A2,3)` gives the first three.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "B2",
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "LEFT takes the text and how many characters you want.",
        "Type `=LEFT(A2,3)` in `B2`, then fill down.",
        "`=LEFT(A2,3)` in `B2`, then select `B2:B5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: "=LEFT(A2,3)" },
            formula: true,
            changes: [
                { set: { A2: "CRN-2026-0042" }, label: "the code in A2 changed to CRN-2026-0042" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}: the first three characters of the code.",
                },
            },
        },
    ],
    pass: { lead: "INV, CRN, INV and QTE.", detail: "Each row read its own code." },
    solution: [
        { do: "enter", cell: "B2", text: "=LEFT(A2,3)" },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const year: GuidedStep = {
    format: "guided",
    title: "Take the year from the middle",
    task: "In `C2`, take the four-digit year from the middle of the code. Then fill it down to `C5`.",
    concept:
        "**MID** starts at a position you give and takes a number of characters. The year starts at character 5, after `INV-`, so `MID(A2,5,4)` returns it.",
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "Count along the code: the year starts at the fifth character and is four long.",
        "MID takes the text, the start position and the length.",
        "`=MID(A2,5,4)` in `C2`, then fill down to `C5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=MID(A2,5,4)" },
            formula: true,
            changes: [
                { set: { A3: "CRN-2027-0107" }, label: "the code in A3 changed to CRN-2027-0107" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Check the start position and the length.",
                },
            },
        },
    ],
    pass: {
        lead: "Three from 2026, one from 2025.",
        detail: "MID found the year at the same place in every code.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=MID(A2,5,4)" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const number: GuidedStep = {
    format: "guided",
    title: "Take the last four",
    task: "In `D2`, take the last four characters of the code. Then fill it down to `D5`.",
    concept: "**RIGHT** works like LEFT from the other end: `RIGHT(A2,4)` gives the last four.",
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "This time you want characters from the end.",
        "Type `=RIGHT(A2,4)` in `D2`, then fill down.",
        "`=RIGHT(A2,4)` in `D2`, then select `D2:D5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: "=RIGHT(A2,4)" },
            formula: true,
            changes: [
                { set: { A4: "INV-2025-0990" }, label: "the code in A4 changed to INV-2025-0990" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}: the last four characters.",
                },
            },
        },
    ],
    pass: {
        lead: "0042, 0107, 0981 and 0015.",
        detail: "The leading zeros stay, because LEFT, MID and RIGHT always return text.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=RIGHT(A2,4)" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const asNumber: PredictStep = {
    format: "predict",
    title: "Text that looks like a number",
    task: "`D2` holds `=RIGHT(A2,4)` and shows 0042. Read the formula in `E2` before it runs.",
    sheet: {
        rows: 3,
        cols: 5,
        cells: { A1: "Code", D1: "Number", E1: "Next", A2: "INV-2026-0042", D2: "=RIGHT(A2,4)" },
        widths: { A: 140, D: 90, E: 90 },
        headers: ["A1:E1"],
        start: "E2",
    },
    question: "What does `=D2+1` return?",
    options: ["0043", "43", "#VALUE!", "00421"],
    answer: 1,
    reveal: [["E2", "=D2+1"]],
    explain:
        "Arithmetic turns text that looks like a number into the number, so 0042 becomes 42 and the result is 43. The leading zeros are gone, because they only existed in the text.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "left-right-mid",
    title: "LEFT, RIGHT, MID",
    description: "Take characters from the start, the end or the middle of some text.",
    level: "starter",
    minutes: 6,
    icon: "square-split-vertical",
    access: "free",
    format: "guided",
    sheet: CODES,
    steps: [type, year, number, asNumber],
});
