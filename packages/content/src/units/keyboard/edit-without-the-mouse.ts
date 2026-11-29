import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const ORDERS: SheetSpec = {
    rows: 7,
    cols: 3,
    cells: {
        A1: "Order",
        B1: "Customer",
        C1: "Status",
        A2: 1041,
        B2: "Harbour Café",
        A3: 1042,
        B3: "Green Street Bakery",
        A4: 1043,
        B4: "Nortside Deli",
        A5: 1044,
        B5: "Elm Road School",
        A6: 1045,
        B6: "Riverside Gym",
    },
    widths: { B: 170, C: 100 },
    locked: ["A1:C1", "A2:A6", "B2:B3", "B5:B6"],
    headers: ["A1:C1"],
    start: "B4",
};

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "Edit keys",
    task: "Press each shortcut when its card comes up. The ones you miss come back a few cards later.",
    concept:
        "Typing into a cell replaces what's there. [[edit]] opens the cell with the cursor at the end, so you can change one word and keep the rest.",
    items: ["edit", "fillsel"],
    layout: "split",
});

const fixTypo: GuidedStep = {
    format: "guided",
    title: "Fix a typo in place",
    task: "`B4` should read Northside Deli. Press [[edit]], fix the spelling and press Enter.",
    concept:
        "In edit mode the arrow keys move the cursor inside the text instead of moving to another cell. Home and End go to the start and end of the text.",
    keys: [
        ["Edit the active cell", "[[edit]]"],
        ["Keep the change", "Enter"],
        ["Cancel the edit", "Esc"],
    ],
    sheet: ORDERS,
    start: "B4",
    cells: ["B4"],
    hints: [
        "Select `B4` and press [[edit]] instead of typing over it.",
        "The missing letter is an h after the t.",
        "Make `B4` read Northside Deli, then press Enter.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B4",
            expect: "Northside Deli",
            messages: {
                wrong: {
                    lead: "{cell} reads {value}.",
                    detail: "It should read Northside Deli.",
                },
            },
        },
    ],
    pass: { lead: "Fixed without retyping the name." },
    solution: [{ do: "enter", cell: "B4", text: "Northside Deli" }],
};

const fillSelection: GuidedStep = {
    format: "guided",
    title: "Enter one value in many cells",
    task: "Mark every order as Pending. Select `C2:C6`, type Pending and press [[fillSelection]].",
    concept:
        "[[fillSelection]] puts what you typed into every selected cell at once. Enter on its own would fill only the active cell.",
    keys: [
        ["Extend the selection", "Shift+↓"],
        ["Enter in every selected cell", "[[fillSelection]]"],
    ],
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6"],
    hints: [
        "Select all five status cells before you type.",
        "From `C2`, hold Shift and press ↓ four times, then type Pending.",
        "Select `C2:C6`, type Pending and press [[fillSelection]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: "Pending",
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Select `C2:C6` first, then type Pending and press [[fillSelection]].",
                },
                wrong: { lead: "{cell} reads {value}.", detail: "Every status should be Pending." },
            },
        },
    ],
    pass: { lead: "Five cells filled with one entry." },
    solution: [
        { do: "enter", cell: "C2", text: "Pending" },
        { do: "select", range: "C2:C6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "edit-without-the-mouse",
    title: "Edit without the mouse",
    description: "Edit a cell in place and fill a selection in one go.",
    level: "starter",
    minutes: 6,
    icon: "type",
    access: "pro",
    format: "drill",
    steps: [drill, fixTypo, fillSelection],
});
