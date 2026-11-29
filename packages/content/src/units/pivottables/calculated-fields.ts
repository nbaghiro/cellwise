import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import {
    fieldsOf,
    money,
    pick,
    PRODUCTS,
    SALES,
    SALES_WITH_PROFIT,
    tick,
    total,
    totals,
} from "./sales";
import type { CellEntry, FormatEntry } from "./sales";

const cur = { number: "currency" } as const;
const int = { number: "integer" } as const;
const R = (row: number) => String(row);

const where: ChoiceStep = {
    format: "choice",
    title: "Where profit goes",
    cols: 1,
    task: "The source has Revenue and Cost for every row. You want Profit in the PivotTable, without adding a column to the source.",
    question: "What do you use?",
    options: [
        {
            label: "A formula next to the PivotTable, such as `=B4-C4`",
            why: "It works until the layout changes. Add a field or filter and the rows move, but the formulas stay put.",
        },
        {
            label: "PivotTable Analyze, then Fields, Items & Sets, then Calculated Field",
            why: "A calculated field is a new field built from others, and it lives inside the PivotTable.",
        },
        {
            label: "Revenue and Cost both in Values, with Cost set to Show Values As Difference From",
            why: "Difference From compares one item with another item of the same field, such as each month with January. It can't take one field from another.",
        },
    ],
    answer: 1,
    explain:
        "Name it Profit and write `=Revenue-Cost`. It appears in the field list and goes into Values like any other field.",
    hints: ["You want a new field that only the PivotTable knows about."],
    solution: [{ do: "press", key: "2" }],
};

const profit = totals(SALES_WITH_PROFIT, "Store", "Profit");
const winner = (profit.get("Harbour") ?? 0) > (profit.get("Airport") ?? 0) ? "Harbour" : "Airport";

const useIt: PivotStep = {
    format: "pivot",
    title: "Profit by store",
    task: `Profit is now a calculated field. Airport took more revenue than Harbour: ${money(total(SALES, "Revenue", { Store: "Airport" }))} against ${money(total(SALES, "Revenue", { Store: "Harbour" }))}. Total profit by store.`,
    concept:
        "A calculated field sits in the field list beside the source's own fields. Tick it and it goes to Values.",
    source: SALES_WITH_PROFIT,
    fields: fieldsOf(SALES_WITH_PROFIT),
    question: "Which of the two made more profit?",
    options: ["Harbour", "Airport"],
    answer: winner,
    needs: {
        value: "Profit",
        dims: ["Store"],
        dimWhy: { Store: "The question compares stores. Put Store in Rows." },
    },
    hints: [
        "Use the Profit field, not Revenue.",
        "Rows: Store. Values: Profit.",
        "Compare the Harbour and Airport rows.",
    ],
    done: {
        lead: `${winner}, with ${money(profit.get(winner) ?? 0)}.`,
        detail: "Airport sells the most sandwiches, and a sandwich costs far more to make than a coffee.",
    },
    solution: [tick("Store"), tick("Profit"), pick(winner)],
};

const revenue = totals(SALES, "Product", "Revenue");
const units = totals(SALES, "Product", "Units");
const allRevenue = total(SALES, "Revenue");
const allUnits = total(SALES, "Units");
const prices = PRODUCTS.map((p) => (revenue.get(p) ?? 0) / (units.get(p) ?? 1));

const PRICES: SheetSpec = {
    rows: 7,
    cols: 4,
    cells: {
        A1: "Product",
        B1: "Sum of Revenue",
        C1: "Sum of Units",
        D1: "Price",
        ...Object.fromEntries(
            PRODUCTS.flatMap((product, i): CellEntry[] => [
                [`A${R(i + 2)}`, product],
                [`B${R(i + 2)}`, revenue.get(product) ?? 0],
                [`C${R(i + 2)}`, units.get(product) ?? 0],
                [`D${R(i + 2)}`, `=B${R(i + 2)}/C${R(i + 2)}`],
            ]),
        ),
        A6: "Grand Total",
        B6: "=SUM(B2:B5)",
        C6: "=SUM(C2:C5)",
    },
    formats: {
        ...Object.fromEntries(
            [2, 3, 4, 5, 6].flatMap((r): FormatEntry[] => [
                [`B${R(r)}`, cur],
                [`C${R(r)}`, int],
                [`D${R(r)}`, cur],
            ]),
        ),
        A6: { bold: true },
    },
    widths: { A: 110, B: 130, C: 110, D: 90 },
    headers: ["A1:D1"],
    locked: ["A1:D6"],
    start: "D6",
};

const totalsFirst: PredictStep = {
    format: "predict",
    title: "Totals first",
    task: "Price is a calculated field, `=Revenue/Units`. Each product's price is in column `D`.",
    sheet: PRICES,
    question: "What does the Grand Total row show for Price in `D6`?",
    options: [
        money(prices.reduce((a, b) => a + b, 0)),
        money(prices.reduce((a, b) => a + b, 0) / prices.length),
        money(allRevenue / allUnits),
    ],
    answer: 2,
    reveal: [["D6", "=B6/C6"]],
    explain:
        "A calculated field adds up each field first, then does the sum. The grand total is total revenue over total units, the average price paid per item. It's lower than the plain average of the four prices because coffee, one of the cheaper items, sells the most.",
    hints: ["Excel works out Sum of Revenue and Sum of Units for the row, then divides."],
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "calculated-fields",
    title: "Calculated fields",
    description: "Add your own measure.",
    level: "core",
    minutes: 7,
    icon: "calculator",
    access: "pro",
    format: "pivot",
    steps: [where, useIt, totalsFirst],
});
