import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const LUNCH: SheetSpec = {
    rows: 10,
    cols: 4,
    cells: {
        A1: "Name",
        B1: "Order",
        C1: "Price",
        A2: "Amara",
        B2: "Falafel wrap",
        C2: 9.5,
        A3: "Jonas",
        B3: "Soup and bread",
        C3: 7.25,
        A4: "Priya",
        B4: "Chicken salad",
        A5: "Tomás",
        B5: "Veggie burger",
        C5: 10.75,
        A6: "Wen",
        B6: "Noodle bowl",
        C6: 12,
        A8: "Total",
        A9: "Average",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6, 8, 9].map((r) => [`C${String(r)}`, cur])),
        A8: { bold: true },
        A9: { bold: true },
    },
    widths: { A: 90, B: 130, C: 90 },
    locked: ["A1:C1", "A2:B6", "C2:C3", "C5:C6", "A8:A9"],
    headers: ["A1:C1"],
    start: "A1",
};

const address: GuidedStep = {
    format: "guided",
    title: "Find a cell by its address",
    task: "Priya's chicken salad was $11.50. Type `11.5` in `C4`.",
    concept:
        "A cell's address is its column letter, then its row number: `C4` is column C, row 4. The Name Box at the top left shows the address of the active cell. Click it, type an address and press Enter to jump there.",
    keys: [
        ["Go to an address", "Name Box, then Enter"],
        ["Confirm and move down", "Enter"],
    ],
    start: "A1",
    cells: ["C4"],
    hints: [
        "Column C is Price. Row 4 is Priya's row.",
        "Click the Name Box, type `C4` and press Enter. Then type `11.5`.",
        "Type `11.5` in `C4` and press Enter.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C4",
            expect: 11.5,
            messages: {
                empty: {
                    lead: "{cell} is still empty.",
                    detail: "Select it and type `11.5`.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Priya's salad was $11.50.",
                },
            },
        },
    ],
    pass: { lead: "`C4` is $11.50.", detail: "Column first, then row, every time." },
    solution: [
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "C4" },
        { do: "press", key: "Enter" },
        { do: "enter", cell: "C4", text: "11.5" },
    ],
};

const range: GuidedStep = {
    format: "guided",
    title: "Add up a range",
    task: "In `C8`, add up the five prices in `C2:C6`.",
    concept:
        "`C2:C6` means every cell from `C2` down to `C6`. A range is written as its first and last cells with a colon between them, so one reference covers five cells.",
    sheet: "keep",
    start: "C8",
    cells: ["C8"],
    hints: [
        "SUM adds every cell in a range.",
        "Type `=SUM(` and drag from `C2` to `C6`, or type the range.",
        "`=SUM(C2:C6)` in `C8`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C8",
            expect: { formula: "=SUM(C2:C6)" },
            formula: true,
            changes: [{ set: { C2: 10 }, label: "Amara's price changed to $10.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "The range should start at `C2` and end at `C6`.",
                },
            },
        },
    ],
    pass: { lead: "Lunch comes to $51.00." },
    solution: [{ do: "enter", cell: "C8", text: "=SUM(C2:C6)" }],
};

const count: PredictStep = {
    format: "predict",
    title: "Count the cells in a block",
    task: "A range can span several columns. `A2:C6` starts at `A2` and ends at `C6`.",
    sheet: "keep",
    start: "A2",
    question: "How many cells does `A2:C6` cover? Type the number.",
    answer: 15,
    explain:
        "Three columns (A, B and C) times five rows (2 to 6) is 15 cells. The two addresses are opposite corners of the block.",
    solution: [{ do: "type", text: "15" }],
};

const average: GuidedStep = {
    format: "guided",
    title: "Average the same range",
    task: "In `C9`, work out the average price of the five lunches.",
    concept:
        "Any function that takes a range reads it the same way. `=AVERAGE(C2:C6)` adds the five prices and divides by five.",
    sheet: "keep",
    start: "C9",
    cells: ["C9"],
    hints: [
        "AVERAGE takes a range, just like SUM.",
        "Type `=AVERAGE(` and give it the same range as the total.",
        "`=AVERAGE(C2:C6)` in `C9`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C9",
            expect: { formula: "=AVERAGE(C2:C6)" },
            formula: true,
            changes: [{ set: { C6: 7 }, label: "Wen's price changed to $7.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Average the prices in `C2:C6`, not the total in `C8`.",
                },
            },
        },
    ],
    pass: { lead: "The average lunch is $10.20." },
    solution: [{ do: "enter", cell: "C9", text: "=AVERAGE(C2:C6)" }],
};

export default defineExercise({
    slug: "cells-and-ranges",
    title: "Cells and ranges",
    description: "Name any cell or block of cells by its address.",
    level: "starter",
    minutes: 4,
    icon: "grid-3x3",
    access: "free",
    format: "guided",
    sheet: LUNCH,
    steps: [address, range, count, average],
});
