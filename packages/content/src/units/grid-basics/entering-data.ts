import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const ROTA: SheetSpec = {
    rows: 7,
    cols: 5,
    cells: {
        A1: "Name",
        B1: "Day",
        C1: "Shift",
        D1: "Staff code",
        C2: "Morning",
        C3: "Afternon",
        C4: "Morning",
    },
    widths: { A: 90, B: 80, C: 100, D: 100 },
    locked: ["A1:D1"],
    headers: ["A1:D1"],
    start: "A2",
};

const down: GuidedStep = {
    format: "guided",
    title: "Enter moves down",
    task: "Type the three volunteers into `A2:A4`: **Ana**, **Ben** and **Chen**. Press Enter after each one.",
    concept:
        "Enter confirms what you typed and moves down one cell, which suits filling a column. Shift+Enter moves up instead.",
    keys: [
        ["Confirm and move down", "Enter"],
        ["Confirm and move up", "Shift+Enter"],
    ],
    start: "A2",
    cells: ["A2", "A3", "A4"],
    hints: [
        "Start in `A2` and type a name, then press Enter.",
        "Type `Ana`, Enter, `Ben`, Enter, `Chen`, Enter.",
        "`Ana` in `A2`, `Ben` in `A3` and `Chen` in `A4`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "A2:A4",
            expect: ["Ana", "Ben", "Chen"],
            messages: {
                empty: {
                    lead: "{cell} is still empty.",
                    detail: "Type a name and press Enter to move down to the next cell.",
                },
                wrong: { lead: "{cell} shows {value}.", detail: "It should read {expected}." },
            },
        },
    ],
    pass: { lead: "Three names, without touching the mouse." },
    solution: [
        { do: "enter", cell: "A2", text: "Ana" },
        { do: "enter", cell: "A3", text: "Ben" },
        { do: "enter", cell: "A4", text: "Chen" },
    ],
};

const across: GuidedStep = {
    format: "guided",
    title: "Tab moves right",
    task: "Add Dee's row: **Dee** in `A5`, **Sat** in `B5` and **Morning** in `C5`. Press Tab between them.",
    concept:
        "Tab confirms and moves one cell right, which suits filling a row. When you press Enter at the end of the row, Excel goes back to the column you started in, one row down.",
    keys: [
        ["Confirm and move right", "Tab"],
        ["Confirm and move left", "Shift+Tab"],
    ],
    sheet: "keep",
    start: "A5",
    cells: ["A5", "B5", "C5"],
    hints: [
        "Start in `A5` and use Tab instead of Enter.",
        "Type `Dee`, Tab, `Sat`, Tab, `Morning`, then Enter.",
        "`Dee` in `A5`, `Sat` in `B5` and `Morning` in `C5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "A5:C5",
            expect: ["Dee", "Sat", "Morning"],
            messages: {
                empty: {
                    lead: "{cell} is still empty.",
                    detail: "Type the value and press Tab to move right.",
                },
                wrong: { lead: "{cell} shows {value}.", detail: "It should read {expected}." },
            },
        },
    ],
    pass: { lead: "Dee's row is in." },
    solution: [
        { do: "enter", cell: "A5", text: "Dee" },
        { do: "enter", cell: "B5", text: "Sat" },
        { do: "enter", cell: "C5", text: "Morning" },
    ],
};

const many: GuidedStep = {
    format: "guided",
    title: "One entry, many cells",
    task: "Ana, Ben and Chen are on Saturday too. Select `B2:B4`, type **Sat** and press [[fillSelection]].",
    concept:
        "[[fillSelection]] puts what you typed into every selected cell at once, instead of only the active one.",
    keys: [
        ["Extend the selection", "Shift+↓"],
        ["Fill the selection", "[[fillSelection]]"],
    ],
    sheet: "keep",
    start: "B2",
    cells: ["B2", "B3", "B4"],
    hints: [
        "Select all three cells before you type.",
        "With `B2` selected, press Shift+↓ twice, then type `Sat`.",
        "Select `B2:B4`, type `Sat` and press [[fillSelection]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B4",
            expect: "Sat",
            messages: {
                empty: {
                    lead: "{cell} is still empty.",
                    detail: "Select `B2:B4` first, then type and press [[fillSelection]].",
                },
                wrong: { lead: "{cell} shows {value}.", detail: "It should read Sat." },
            },
        },
    ],
    pass: { lead: "Three cells from one entry." },
    solution: [
        { do: "enter", cell: "B2", text: "Sat" },
        { do: "enter", cell: "B3", text: "Sat" },
        { do: "enter", cell: "B4", text: "Sat" },
    ],
};

const edit: GuidedStep = {
    format: "guided",
    title: "Fix a typo in place",
    task: "`C3` says **Afternon**. Correct it to **Afternoon**.",
    concept:
        "Typing into a cell replaces everything in it. [[edit]] opens the cell for editing instead, with the cursor at the end, so you can fix one letter and keep the rest.",
    keys: [
        ["Edit the active cell", "[[edit]]"],
        ["Cancel the edit", "Esc"],
    ],
    sheet: "keep",
    start: "C3",
    cells: ["C3"],
    hints: [
        "Select `C3` and open it for editing rather than retyping it.",
        "Press [[edit]], move the cursor with ← and add the missing o.",
        "`C3` should read `Afternoon`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C3",
            expect: "Afternoon",
            messages: {
                wrong: { lead: "{cell} shows {value}.", detail: "It should read Afternoon." },
            },
        },
    ],
    pass: { lead: "Fixed without retyping the word." },
    solution: [{ do: "enter", cell: "C3", text: "Afternoon" }],
};

const zeros: PredictStep = {
    format: "predict",
    title: "Where did the zeros go?",
    task: "Ana's staff code is 0042. Think about what Excel does with it before you type it.",
    sheet: "keep",
    start: "D2",
    question: "You type `0042` into a cell and press Enter. What does the cell show?",
    options: ["0042", "42", "#VALUE!", "0.042"],
    answer: 1,
    explain:
        "Excel reads `0042` as the number 42, and numbers don't keep leading zeros. That's fine for amounts but wrong for codes, phone numbers and postcodes.",
    solution: [{ do: "press", key: "2" }],
};

const text: GuidedStep = {
    format: "guided",
    title: "Keep it as text",
    task: "Type Ana's staff code in `D2` so it shows **0042**.",
    concept:
        "Start with an apostrophe: `'0042`. The apostrophe tells Excel to keep what follows as text. It doesn't show in the cell.",
    sheet: "keep",
    start: "D2",
    cells: ["D2"],
    hints: [
        "Something typed before the zeros keeps them.",
        "An apostrophe at the start stores the entry as text.",
        "Type `'0042` in `D2`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2",
            expect: "0042",
            messages: {
                empty: {
                    lead: "{cell} is still empty.",
                    detail: "Type the code with an apostrophe.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Excel read it as a number. Type an apostrophe first: `'0042`.",
                },
            },
        },
    ],
    pass: { lead: "0042, zeros and all." },
    solution: [{ do: "enter", cell: "D2", text: "'0042" }],
};

export default defineExercise({
    slug: "entering-data",
    title: "Entering data",
    description: "Enter, Tab and Ctrl+Enter, and when to use each.",
    level: "starter",
    minutes: 6,
    icon: "keyboard",
    access: "free",
    format: "guided",
    sheet: ROTA,
    steps: [down, across, many, edit, zeros, text],
});
