import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const RAW_NAMES = [
    "  Maya Chen",
    "Tomás  Reyes ",
    " Grace   Okafor",
    "Liam Byrne   ",
    "Ana  Silva",
];
const NAMES = ["Maya Chen", "Tomás Reyes", "Grace Okafor", "Liam Byrne", "Ana Silva"];

const spaces: CleanStep = {
    format: "clean",
    title: "Remove the extra spaces",
    task: "These names were pasted from a web form. Put each one in `B` with no spaces at the ends and one space between the words.",
    concept:
        "**TRIM** removes spaces from the start and end and turns every run of spaces inside into one.",
    keys: [["Flash Fill", "[[flashFill]]"]],
    sheet: {
        rows: 7,
        cols: 2,
        cells: {
            A1: "Name (raw)",
            B1: "Name",
            ...Object.fromEntries(RAW_NAMES.map((n, i) => [`A${String(i + 2)}`, n])),
        },
        widths: { A: 190, B: 190 },
        headers: ["A1:B1"],
        locked: ["A1:A6", "B1"],
        start: "B2",
    },
    source: "A",
    column: "B",
    expected: NAMES,
    problems: "spaces before, after and between the words",
    formula: "=TRIM(A2)",
    checks: [{ kind: "value", cells: "B2:B6", expect: NAMES }],
    cells: ["B2", "B3", "B4", "B5", "B6"],
    pass: { lead: "Five tidy names.", detail: "They'll match the same names typed elsewhere now." },
    solution: [
        { do: "enter", cell: "B2", text: "Maya Chen" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

/** Codes copied from another system: some carry a line break or spaces you can't see. */
const SKUS: SheetSpec = {
    rows: 6,
    cols: 3,
    cells: {
        A1: "SKU (raw)",
        B1: "Length",
        C1: "SKU",
        A2: "SKU-1042\n",
        A3: " SKU-1043",
        A4: "SKU-1044 \n",
        A5: "SKU-1045",
    },
    widths: { A: 130, B: 80, C: 130 },
    headers: ["A1:C1"],
    locked: ["A1:C1", "A2:A5"],
    start: "B2",
};

const hidden: PredictStep = {
    format: "predict",
    title: "A character you can't see",
    task: "`A2` looks like SKU-1042, which is eight characters. Read the formula in `B2` before it runs.",
    sheet: SKUS,
    question: "What does `=LEN(A2)` return? Type the number.",
    answer: 9,
    reveal: [["B2", "=LEN(A2)"]],
    explain:
        "There's a line break at the end, copied in from the other system. It doesn't show, but LEN counts it, and a lookup for SKU-1042 won't match it.",
    solution: [{ do: "type", text: "9" }],
};

const both: GuidedStep = {
    format: "guided",
    title: "Clean and trim",
    task: "In `C2`, remove the line breaks and the extra spaces from the SKU. Then fill it down to `C5`.",
    concept:
        "**CLEAN** removes characters that don't print, such as line breaks. It leaves spaces alone, so wrap it in TRIM: `TRIM(CLEAN(A2))`.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: SKUS,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "CLEAN removes the line breaks and TRIM removes the spaces. You need both.",
        "Put CLEAN inside TRIM, so the spaces left behind are trimmed too.",
        "`=TRIM(CLEAN(A2))` in `C2`, then select `C2:C5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=TRIM(CLEAN(A2))" },
            formula: true,
            changes: [{ set: { A2: "SKU-2001\n" }, label: "the SKU in A2 changed to SKU-2001" }],
            messages: {
                wrong: {
                    lead: "{cell} still has characters it shouldn't.",
                    detail: "It should read {expected}. TRIM alone keeps line breaks, and CLEAN alone keeps spaces.",
                },
            },
        },
    ],
    pass: {
        lead: "Four clean SKUs, eight characters each.",
        detail: "Check with `=LEN(C2)` if you like.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=TRIM(CLEAN(A2))" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "trim-and-clean",
    title: "TRIM and CLEAN",
    description: "Remove extra spaces and characters that don't print.",
    level: "starter",
    minutes: 6,
    icon: "eraser",
    access: "pro",
    format: "clean",
    steps: [spaces, hidden, both],
});
