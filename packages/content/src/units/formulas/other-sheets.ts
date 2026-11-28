import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);

/** An order on the first sheet, its prices on a second and the tax rate on a third. */
const BOOK: SheetSpec = {
    sheets: [
        {
            name: "Orders",
            cells: {
                A1: "Item",
                B1: "Qty",
                C1: "Price",
                D1: "Total with tax",
                A2: "Notebook",
                B2: 12,
                A3: "Pens",
                B3: 40,
                A4: "Stapler",
                B4: 3,
                A5: "Folders",
                B5: 20,
            },
            formats: Object.fromEntries(
                ["C", "D"].flatMap((c) => [2, 3, 4, 5].map((r) => [c + R(r), cur])),
            ),
        },
        {
            name: "Prices",
            cells: {
                A1: "Item",
                B1: "Price",
                A2: "Notebook",
                B2: 4.5,
                A3: "Pens",
                B3: 1.2,
                A4: "Stapler",
                B4: 8,
                A5: "Folders",
                B5: 2.75,
            },
            formats: Object.fromEntries([2, 3, 4, 5].map((r) => [`B${R(r)}`, cur])),
        },
        {
            name: "Settings",
            cells: { A1: "Tax rate", B1: 0.05 },
            formats: { B1: { number: "percent" } },
        },
    ],
    rows: 6,
    cols: 4,
    widths: { A: 100, D: 120 },
    locked: ["Orders!A1:D1", "Orders!A2:B5", "Prices!A1:B5", "Settings!A1:B1"],
    headers: ["Orders!A1:D1", "Prices!A1:B1", "Settings!A1"],
    start: "C2",
};

const prices: GuidedStep = {
    format: "guided",
    title: "Bring the prices across",
    task: "In `C2` on Orders, show the Notebook's price from the Prices sheet. Then fill it down to `C5`.",
    concept:
        "Put the sheet's name and an exclamation mark before the address: `=Prices!B2`. You can also type `=`, click the Prices tab, click `B2` and press Enter.",
    keys: [
        ["Start a formula", "="],
        ["Fill down", "[[fillDown]]"],
    ],
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "The prices are in column `B` of the Prices sheet, in the same order as the items here.",
        "Type `=Prices!B2` in `C2`, or type `=` and click the cell on the Prices tab.",
        "`=Prices!B2` in `C2`, then select `C2:C5` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: "=Prices!B2" },
            formula: true,
            changes: [{ set: { "Prices!B3": 1.5 }, label: "the price of pens changed to $1.50" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should show {expected}, the price in the same row of the Prices sheet.",
                },
            },
        },
    ],
    pass: {
        lead: "Four prices, read from another sheet.",
        detail: "Change a price on Prices and the order follows it.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=Prices!B2" },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const withTax: GuidedStep = {
    format: "guided",
    title: "Add the tax from Settings",
    task: "In `D2`, multiply quantity by price and add the tax rate from `B1` on the Settings sheet. Fill it down to `D5`.",
    concept:
        "A reference to another sheet moves when you fill it, like any other. Lock it with $ when every row should read the same cell: `Settings!$B$1`.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D3", "D4", "D5"],
    hints: [
        "Quantity times price, times one plus the tax rate.",
        "The rate is `Settings!$B$1`. Without the $ signs it slides to `B2` as you fill down.",
        "`=B2*C2*(1+Settings!$B$1)` in `D2`, then fill down to `D5`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D5",
            expect: { formula: "=B2*C2*(1+Settings!$B$1)" },
            formula: true,
            changes: [{ set: { "Settings!B1": 0.12 }, label: "the tax rate changed to 12%" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If the rows below `D2` are wrong, the rate reference slid; lock it with $.",
                },
            },
        },
    ],
    pass: {
        lead: "Every row reads the rate on Settings.",
        detail: "Change it there and the four totals follow.",
    },
    solution: [
        { do: "enter", cell: "D2", text: "=B2*C2*(1+Settings!$B$1)" },
        { do: "select", range: "D2:D5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const rename: PredictStep = {
    format: "predict",
    title: "Renaming a sheet",
    task: "Someone renames the Prices sheet to **Price list**.",
    sheet: "keep",
    start: "C2",
    question: "What happens to `=Prices!B2` in `C2`?",
    options: [
        "It shows #REF!",
        "It becomes ='Price list'!B2 and keeps working",
        "It keeps the old name and shows #NAME?",
        "It changes to the value $4.50",
    ],
    answer: 1,
    explain:
        "Excel updates every reference when a sheet is renamed. A name with a space needs single quotes, so Excel adds them: `='Price list'!B2`.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "other-sheets",
    title: "Other sheets",
    description: "Refer to cells on another sheet.",
    level: "core",
    minutes: 6,
    icon: "layers",
    access: "pro",
    format: "guided",
    sheet: BOOK,
    steps: [prices, withTax, rename],
});
