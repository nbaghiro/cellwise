import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { tableCells } from "./orders";

/** Support tickets with a priority, and the order the priorities should sort in. */
const TICKETS: SheetSpec = {
    rows: 10,
    cols: 7,
    cells: {
        ...tableCells(
            ["Ticket", "Customer", "Priority", "Rank"],
            [
                ["T-201", "Harbour Café", "Low"],
                ["T-202", "Pine Dental", "High"],
                ["T-203", "Northside Gym", "Medium"],
                ["T-204", "Lark Books", "Low"],
                ["T-205", "Pine Dental", "Medium"],
                ["T-206", "Quay Florist", "High"],
                ["T-207", "Harbour Café", "Medium"],
                ["T-208", "Lark Books", "High"],
            ],
        ),
        G1: "Order",
        G2: "High",
        G3: "Medium",
        G4: "Low",
    },
    widths: { A: 70, B: 120, C: 80, D: 70, G: 80 },
    headers: ["A1:D1", "G1"],
    locked: ["A1:D1", "A2:C9", "G1:G4"],
    start: "D2",
};

const alphabetical: PredictStep = {
    format: "predict",
    title: "A to Z isn't always the order you mean",
    task: "You sort the tickets by Priority from A to Z.",
    sheet: TICKETS,
    question: "In what order do the priority groups come out?",
    options: ["High, Low, Medium", "High, Medium, Low", "Low, Medium, High", "Medium, High, Low"],
    answer: 0,
    explain:
        "A to Z compares letters, so Low comes before Medium. In the Sort box, set Order to **Custom List** and enter High, Medium, Low to sort them the way people read them.",
    solution: [{ do: "press", key: "1" }],
};

const rank: GuidedStep = {
    format: "guided",
    title: "A rank column",
    task: "In `D2:D9`, give each ticket the position of its priority in the list in `G2:G4`. Then a sort by Rank puts High first.",
    concept:
        "A custom list lives on one computer. A rank column works anywhere: `MATCH` returns where a value sits in a list, so High is 1, Medium 2 and Low 3.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9"],
    hints: [
        "Look up `C2` in `G2:G4` and return its position.",
        "`=MATCH(C2,$G$2:$G$4,0)`. The $ signs keep the list in place as you fill down.",
        "`=MATCH(C2,$G$2:$G$4,0)` in `D2`, then select `D2:D9` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "formula",
            cells: "D2:D9",
            functions: ["MATCH"],
            refs: [{ ref: "G2:G4", style: "absolute" }],
            messages: {
                reference: {
                    lead: "{cell} reads the list without $ signs.",
                    detail: "Lock it as `$G$2:$G$4` so it stays put when you fill down.",
                },
            },
        },
        {
            kind: "value",
            cells: "D2:D9",
            expect: { formula: "=MATCH(C2,$G$2:$G$4,0)" },
            formula: true,
            changes: [{ set: { G2: "Urgent", C3: "Urgent" }, label: "High was renamed Urgent" }],
        },
    ],
    pass: {
        lead: "High is 1, Medium 2 and Low 3.",
        detail: "Sort by Rank from smallest to largest and the tickets come out in priority order.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=MATCH(C2,$G$2:$G$4,0)" },
        { do: "select", range: "D2:D9" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const colour: ChoiceStep = {
    format: "choice",
    title: "Sort by colour",
    cols: 1,
    task: "Overdue tickets have a red fill. You want them at the top, and every group in rank order.",
    question: "How do you set up the Sort box?",
    options: [
        {
            label: "First level: Cell Colour, red on top. Second level: Rank, smallest to largest",
            why: "The first level decides the groups, so the red rows come first and each group is ranked.",
        },
        {
            label: "First level: Rank. Second level: Cell Colour, red on top",
            why: "Rank goes first here, so colour only reorders tickets with the same rank. Red rows end up spread through the list.",
        },
        {
            label: "One level: Rank, then filter by colour",
            why: "A filter hides the other rows rather than putting the red ones on top.",
        },
    ],
    answer: 0,
    explain:
        "In the Sort box, set Sort On to **Cell Colour** and pick red for On Top. The level that decides the groups goes first.",
    hints: [
        "Which level should decide the groups?",
        "The red rows have to come before everything else.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "custom-sort-orders",
    title: "Custom sort orders",
    description: "Sort by your own list or by colour.",
    level: "starter",
    minutes: 6,
    icon: "list-ordered",
    access: "pro",
    format: "guided",
    sheet: TICKETS,
    steps: [alphabetical, rank, colour],
});
