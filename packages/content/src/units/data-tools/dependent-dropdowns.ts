import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** A category picked in A2, and the models for each category in E:G. */
const LISTS: SheetSpec = {
    rows: 6,
    cols: 7,
    cells: {
        A1: "Category",
        B1: "Model",
        C1: "Second list shows",
        A2: "Monitors",
        E1: "Laptops",
        F1: "Monitors",
        G1: "Docks",
        E2: "Air 13",
        E3: "Pro 14",
        E4: "Pro 16",
        F2: "24-inch",
        F3: "27-inch",
        F4: "32-inch",
        F5: "Ultrawide",
        G2: "USB-C dock",
        G3: "Travel hub",
    },
    widths: { A: 100, B: 80, C: 280, D: 24, E: 70, F: 90, G: 100 },
    headers: ["A1:C1", "E1:G1"],
    locked: ["A1:C1", "E1:G5"],
    start: "E2",
};

const names: GuidedStep = {
    format: "guided",
    title: "Name each list",
    task: "Name the models under each heading after the heading: `E2:E4` is **Laptops**, `F2:F5` is **Monitors** and `G2:G3` is **Docks**.",
    concept:
        "Select the models, click the Name Box left of the formula bar, type the name and press Enter. A name can't contain spaces, so keep the categories to one word, or use an underscore.",
    keys: [["Confirm the name", "Enter"]],
    start: "E2",
    hints: [
        "Select only the models, not the heading above them.",
        "Select `E2:E4`, click the Name Box, type `Laptops` and press Enter. Then the same for the other two.",
        "`E2:E4` as Laptops, `F2:F5` as Monitors and `G2:G3` as Docks, each named in the Name Box.",
    ],
    checks: [
        { kind: "name", name: "Laptops", refersTo: "E2:E4" },
        { kind: "name", name: "Monitors", refersTo: "F2:F5" },
        { kind: "name", name: "Docks", refersTo: "G2:G3" },
    ],
    pass: { lead: "Three named lists.", detail: "Each name matches a category word exactly." },
    solution: [
        { do: "select", range: "E2:E4" },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "Laptops" },
        { do: "press", key: "Enter" },
        { do: "select", range: "F2:F5" },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "Monitors" },
        { do: "press", key: "Enter" },
        { do: "select", range: "G2:G3" },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "Docks" },
        { do: "press", key: "Enter" },
    ],
};

const follow: GuidedStep = {
    format: "guided",
    title: "Point the second list at the first",
    task: "The Model dropdown in `B2` will use `=INDIRECT(A2)` as its source. In `C2`, show what that list holds, joined with a comma and a space.",
    concept:
        "`INDIRECT` turns text into a reference, so when `A2` says Monitors, `INDIRECT(A2)` means the range named Monitors. `TEXTJOIN` puts a range into one cell so you can read it.",
    sheet: "keep",
    start: "C2",
    cells: ["C2"],
    hints: [
        "Join the range that `INDIRECT(A2)` points at.",
        '`TEXTJOIN(", ",TRUE, ...)` joins a range with a separator.',
        '`=TEXTJOIN(", ",TRUE,INDIRECT(A2))` in `C2`.',
    ],
    checks: [
        { kind: "formula", cells: "C2", functions: ["INDIRECT", "TEXTJOIN"] },
        {
            kind: "value",
            cells: "C2",
            expect: { formula: '=TEXTJOIN(", ",TRUE,INDIRECT(A2))' },
            formula: true,
            changes: [{ set: { A2: "Docks" }, label: "the category changed to Docks" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should list the models for the category in `A2`: {expected}.",
                },
            },
        },
    ],
    pass: {
        lead: "Four monitor models.",
        detail: "Change `A2` to Laptops and the list follows. In Excel, put `=INDIRECT(A2)` in the Source box of a List rule on `B2`.",
    },
    solution: [{ do: "enter", cell: "C2", text: '=TEXTJOIN(", ",TRUE,INDIRECT(A2))' }],
};

const renamed: PredictStep = {
    format: "predict",
    title: "When a category is renamed",
    task: "Someone changes the first list's items, so `A2` now says **Screens** instead of Monitors. The names stay as they were.",
    sheet: "keep",
    question: "What does the Model dropdown offer now?",
    options: [
        "Nothing: there's no range called Screens",
        "The four monitor models",
        "Every model on the sheet",
    ],
    answer: 0,
    reveal: [["A2", "Screens"]],
    explain:
        "`INDIRECT` looks for a name that matches the text exactly, and there isn't one called Screens, so the dropdown is empty and `C2` shows #REF!. Rename the range in Formulas > Name Manager whenever a category changes.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "dependent-dropdowns",
    title: "Dependent dropdowns",
    description: "A second list that follows the first.",
    level: "core",
    minutes: 7,
    icon: "square-chevron-down",
    access: "pro",
    format: "guided",
    sheet: LISTS,
    steps: [names, follow, renamed],
});
