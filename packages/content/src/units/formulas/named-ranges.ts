import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const rows = [2, 3, 4, 5, 6];
const R = (row: number) => String(row);

const ORDER: SheetSpec = {
    rows: 8,
    cols: 7,
    cells: {
        A1: "Item",
        B1: "Price",
        C1: "Qty",
        D1: "Subtotal",
        E1: "Tax",
        F1: "Tax rate",
        G1: 0.08,
        A2: "Notebook",
        B2: 4.5,
        C2: 12,
        A3: "Pens",
        B3: 1.2,
        C3: 40,
        A4: "Stapler",
        B4: 8,
        C4: 3,
        A5: "Folders",
        B5: 2.75,
        C5: 20,
        A6: "Tape",
        B6: 3.1,
        C6: 15,
        A7: "Total",
        ...Object.fromEntries(rows.map((r) => [`D${R(r)}`, `=B${R(r)}*C${R(r)}`])),
    },
    formats: {
        ...Object.fromEntries(["B", "D", "E"].flatMap((c) => rows.map((r) => [c + R(r), cur]))),
        D7: cur,
        A7: { bold: true },
        G1: { number: "percent" },
    },
    widths: { A: 110, F: 84, G: 72 },
    locked: ["A1:G1", "A2:D6", "A7"],
    headers: ["A1:F1"],
    start: "G1",
};

const nameIt: GuidedStep = {
    format: "guided",
    title: "Name the tax rate",
    task: "Give `G1` the name **TaxRate**.",
    concept:
        "The Name Box, left of the formula bar, shows the selected cell's address. Select `G1`, click the Name Box, type a name and press Enter. Names start with a letter and can't contain spaces.",
    keys: [["Confirm the name", "Enter"]],
    start: "G1",
    cells: ["G1"],
    hints: [
        "Select `G1` first. The name goes on whatever is selected.",
        "Click the Name Box, where it says G1, and type over it.",
        "Select `G1`, click the Name Box, type `TaxRate` and press Enter.",
    ],
    checks: [{ kind: "name", name: "TaxRate", refersTo: "G1" }],
    pass: {
        lead: "`G1` is now called TaxRate.",
        detail: "Type TaxRate in the Name Box at any time to jump back to it.",
    },
    solution: [
        { do: "select", range: "G1" },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "TaxRate" },
        { do: "press", key: "Enter" },
    ],
};

const useIt: GuidedStep = {
    format: "guided",
    title: "Use the name",
    task: "In `E2`, multiply the subtotal by **TaxRate**. Then fill it down to `E6`.",
    concept:
        "A name always means the same cell, so it doesn't move when you fill and needs no $ signs. `=D2*TaxRate` also says what it does to anyone who reads it.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: "keep",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6"],
    hints: [
        "Write the name in the formula where you'd write `$G$1`.",
        "Type `=D2*TaxRate` in `E2`, then fill down.",
        "`=D2*TaxRate` in `E2`, then select `E2:E6` and press [[fillDown]].",
    ],
    checks: [
        { kind: "name", name: "TaxRate", usedIn: "E2:E6" },
        {
            kind: "value",
            cells: "E2:E6",
            expect: { formula: "=D2*$G$1" },
            formula: true,
            changes: [{ set: { G1: 0.1 }, label: "the rate in G1 changed to 10%" }],
        },
    ],
    pass: {
        lead: "Five tax amounts read TaxRate.",
        detail: "No $ signs were needed, and the formula says which number it uses.",
    },
    solution: [
        { do: "enter", cell: "E2", text: "=D2*TaxRate" },
        { do: "select", range: "E2:E6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const nameRange: GuidedStep = {
    format: "guided",
    title: "Name a range",
    task: "Name `D2:D6` **Subtotals**, then total it in `D7` with `=SUM(Subtotals)`.",
    concept:
        "A name can cover a range as well as one cell. Select the range first, then type the name in the Name Box.",
    sheet: "keep",
    start: "D2",
    cells: ["D7"],
    hints: [
        "Select `D2:D6` before you click the Name Box.",
        "Type `Subtotals` in the Name Box and press Enter. Then write the SUM in `D7`.",
        "Select `D2:D6`, name it `Subtotals`, then `=SUM(Subtotals)` in `D7`.",
    ],
    checks: [
        {
            kind: "name",
            name: "Subtotals",
            refersTo: "D2:D6",
            usedIn: "D7",
            messages: {
                mismatch: {
                    lead: "{name} refers to {have}.",
                    detail: "Select `D2:D6`, all five subtotals, and name that range.",
                },
            },
        },
        {
            kind: "value",
            cells: "D7",
            expect: { formula: "=SUM(D2:D6)" },
            formula: true,
            changes: [{ set: { C4: 10 }, label: "the stapler quantity changed to 10" }],
        },
    ],
    pass: {
        lead: "Subtotals add up to $227.50.",
        detail: "In Excel, Formulas > Name Manager lists every name and lets you change what it covers.",
    },
    solution: [
        { do: "select", range: "D2:D6" },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "Subtotals" },
        { do: "press", key: "Enter" },
        { do: "enter", cell: "D7", text: "=SUM(Subtotals)" },
    ],
};

export default defineExercise({
    slug: "named-ranges",
    title: "Named ranges",
    description: "Give a cell a name and use it in formulas.",
    level: "stretch",
    minutes: 6,
    icon: "tag",
    access: "pro",
    format: "guided",
    sheet: ORDER,
    steps: [nameIt, useIt, nameRange],
});
