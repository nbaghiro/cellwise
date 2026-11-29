import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** Full names in one column, to be measured and split at the space. */
const NAMES: SheetSpec = {
    rows: 6,
    cols: 5,
    cells: {
        A1: "Full name",
        B1: "Length",
        C1: "Space at",
        D1: "First",
        E1: "Last",
        A2: "Maya Chen",
        A3: "Tomás Reyes",
        A4: "Grace Okafor",
        A5: "Liam Byrne",
    },
    widths: { A: 130, B: 80, C: 84, D: 90, E: 100 },
    locked: ["A1:E1", "A2:A5"],
    headers: ["A1:E1"],
    start: "B2",
};

const length: GuidedStep = {
    format: "guided",
    title: "Count the characters",
    task: "In `B2`, count the characters in the name. Then fill it down to `B5`.",
    concept: "**LEN** counts every character in some text, spaces included.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "B2",
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "LEN takes one argument: the text to measure.",
        "Type `=LEN(A2)` in `B2`, then fill down.",
        "`=LEN(A2)` in `B2`, then select `B2:B5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: "=LEN(A2)" },
            formula: true,
            changes: [{ set: { A2: "Mei Chen" }, label: "the name in A2 changed to Mei Chen" }],
        },
    ],
    pass: {
        lead: "Maya Chen is 9 characters.",
        detail: "Eight letters and the space between them.",
    },
    solution: [
        { do: "enter", cell: "B2", text: "=LEN(A2)" },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const space: GuidedStep = {
    format: "guided",
    title: "Find the space",
    task: "In `C2`, find the position of the space in the name. Then fill it down to `C5`.",
    concept:
        'FIND returns where one piece of text first appears inside another, counting from 1. A space is `" "`, so `FIND(" ",A2)` gives its position.',
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "FIND takes what to look for first, then the text to look in.",
        'What you look for is a space in quotes: `" "`.',
        '`=FIND(" ",A2)` in `C2`, then fill down to `C5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: '=FIND(" ",A2)' },
            formula: true,
            changes: [{ set: { A2: "Mei Chen" }, label: "the name in A2 changed to Mei Chen" }],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "FIND couldn't find what you asked for. Put the space first and the name second.",
                },
            },
        },
    ],
    pass: {
        lead: "The space is at 5, 6, 6 and 5.",
        detail: "Each first name ends one character before it.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=FIND(" ",A2)' },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const first: GuidedStep = {
    format: "guided",
    title: "Take the first name",
    task: "In `D2`, take the first name: everything before the space. Then fill it down to `D5`.",
    concept:
        "The first name is as long as the space's position minus one. LEFT can use that number as its length.",
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "`C2` already holds the space's position. The first name is one character shorter.",
        "Use LEFT with `C2-1` as the length.",
        "`=LEFT(A2,C2-1)` in `D2`, then fill down to `D5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: '=LEFT(A2,FIND(" ",A2)-1)' },
            formula: true,
            changes: [{ set: { A3: "Ana Reyes" }, label: "the name in A3 changed to Ana Reyes" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. If there's a space at the end, take one off the length.",
                },
            },
        },
    ],
    pass: {
        lead: "Maya, Tomás, Grace and Liam.",
        detail: "Change a name in column `A` and the first name follows.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=LEFT(A2,C2-1)" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const last: GuidedStep = {
    format: "guided",
    title: "Take the last name",
    task: "In `E2`, take the last name: everything after the space. Then fill it down to `E5`.",
    concept:
        "The last name is the length of the whole name minus the space's position. RIGHT can take that many characters from the end.",
    sheet: "keep",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5"],
    hints: [
        "You know the full length in `B2` and where the space is in `C2`.",
        "Use RIGHT with `B2-C2` as the length.",
        "`=RIGHT(A2,B2-C2)` in `E2`, then fill down to `E5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:E5",
            expect: { formula: '=RIGHT(A2,LEN(A2)-FIND(" ",A2))' },
            formula: true,
            changes: [
                { set: { A4: "Grace Adeyemi" }, label: "the name in A4 changed to Grace Adeyemi" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}, with no space in front.",
                },
            },
        },
    ],
    pass: {
        lead: "Chen, Reyes, Okafor and Byrne.",
        detail: "Both halves come from the same space.",
    },
    solution: [
        { do: "enter", cell: "E2", text: "=RIGHT(A2,B2-C2)" },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const findOrSearch: PredictStep = {
    format: "predict",
    title: "FIND or SEARCH",
    task: "`A2` holds Maya Chen. Read the formula in `B2` before it runs.",
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "Full name", B1: "FIND", C1: "SEARCH", A2: "Maya Chen" },
        widths: { A: 130, B: 90, C: 90 },
        headers: ["A1:C1"],
        start: "B2",
    },
    question: 'What does `=FIND("m",A2)` return?',
    options: ["1", "3", "#VALUE!", "0"],
    answer: 2,
    reveal: [
        ["B2", '=FIND("m",A2)'],
        ["C2", '=SEARCH("m",A2)'],
    ],
    explain:
        "FIND matches case, and Maya Chen has a capital M but no small m, so it returns #VALUE!. SEARCH ignores case, so it finds the M at 1. SEARCH also accepts wildcards such as `*`.",
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "len-find-search",
    title: "LEN, FIND, SEARCH",
    description: "Measure text and find where something sits inside it.",
    level: "starter",
    minutes: 7,
    icon: "search",
    access: "pro",
    format: "guided",
    sheet: NAMES,
    steps: [length, space, first, last, findOrSearch],
});
