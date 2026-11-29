import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import {
    fieldsOf,
    filterTo,
    money,
    MONTHS,
    percent,
    pick,
    PRODUCTS,
    SALES,
    STORES,
    tick,
    top,
    total,
    totals,
} from "./sales";
import type { CellEntry } from "./sales";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);
const FIELDS = fieldsOf(SALES);
const COLUMNS = ["A", "B", "C", "D", "E", "F"] as const;

/** The first rows of the source, so the case opens on the data it's about. */
const SOURCE: SheetSpec = {
    sheets: [
        {
            name: "Sales",
            cells: {
                ...Object.fromEntries(COLUMNS.map((c, i) => [`${c}1`, FIELDS[i] ?? ""])),
                ...Object.fromEntries(
                    SALES.slice(0, 12).flatMap((row, r) =>
                        COLUMNS.map((c, i) => [`${c}${R(r + 2)}`, row[FIELDS[i] ?? ""] ?? ""]),
                    ),
                ),
            },
            formats: Object.fromEntries(
                Array.from({ length: 12 }, (_, r) => [`F${R(r + 2)}`, cur]),
            ),
        },
    ],
    rows: 14,
    cols: 6,
    widths: { A: 100, B: 100 },
    headers: ["A1:F1"],
    locked: ["A1:F13"],
    start: "A1",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Coffee chain",
    where: "Sales!A1",
    minutes: 15,
    text: `The owner of a chain of four coffee shops has sent ${String(SALES.length)} rows of sales from January to June. Answer the owner's questions with PivotTables, check a share and sort out next month's data. Hints are off, but feedback still says what's missing. There's no pass mark: finish and the badge is yours.`,
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still says what's missing"],
        ["Any layout", "Only the answer and what the table needs are checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Pivot it", "table-2"],
        ["Predict", "eye"],
        ["Choice", "list-checks"],
    ],
    layout: "center",
};

const pastries = top(SALES, "Store", "Units", { Product: "Pastries" });

const bakery: PivotStep = {
    format: "pivot",
    title: "Pastry orders",
    task: "The bakery that supplies the chain wants to know which store to deliver the most to.",
    source: SALES,
    fields: FIELDS,
    question: "Which store sold the most pastries?",
    options: [...STORES],
    answer: pastries,
    needs: {
        value: "Units",
        dims: ["Store"],
        filter: { field: "Product", value: "Pastries" },
        dimWhy: { Store: "The question compares stores. Put Store in Rows." },
    },
    done: {
        lead: `${pastries}: ${total(SALES, "Units", { Store: pastries, Product: "Pastries" }).toLocaleString("en-US")} pastries.`,
    },
    solution: [tick("Store"), tick("Units"), ...filterTo("Product", "Pastries"), pick(pastries)],
};

const campus = top(SALES, "Month", "Revenue", { Store: "Campus" });

const bestMonth: PivotStep = {
    format: "pivot",
    title: "Campus by month",
    task: "The owner wants each store's months side by side, to plan staff rotas.",
    source: SALES,
    fields: FIELDS,
    question: "Which was Campus's best month for revenue?",
    options: [...MONTHS],
    answer: campus,
    needs: {
        value: "Revenue",
        dims: ["Month", "Store"],
        dimWhy: {
            Month: "The question compares months. Put Month in Rows.",
            Store: "The owner wants every store side by side. Put Store in Columns.",
        },
    },
    done: {
        lead: `${campus}, with ${money(total(SALES, "Revenue", { Store: "Campus", Month: campus }))}.`,
    },
    solution: [tick("Month"), tick("Store"), tick("Revenue"), pick(campus)],
};

const byProduct = totals(SALES, "Product", "Revenue");
const grand = total(SALES, "Revenue");
const coffee = byProduct.get("Coffee") ?? 0;

const SHARE: SheetSpec = {
    rows: 7,
    cols: 3,
    cells: {
        A1: "Product",
        B1: "Sum of Revenue",
        C1: "% of Grand Total",
        ...Object.fromEntries(
            PRODUCTS.flatMap((product, i): CellEntry[] => [
                [`A${R(i + 2)}`, product],
                [`B${R(i + 2)}`, byProduct.get(product) ?? 0],
            ]),
        ),
        A6: "Grand Total",
        B6: "=SUM(B2:B5)",
    },
    formats: {
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`B${R(r)}`, cur])),
        ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`C${R(r)}`, pct])),
        A6: { bold: true },
    },
    widths: { A: 110, B: 130, C: 130 },
    headers: ["A1:C1"],
    locked: ["A1:C6"],
    start: "C2",
};

const share: PredictStep = {
    format: "predict",
    title: "Coffee's share",
    task: "The owner thinks coffee brings in half the revenue. The second copy of Revenue is set to % of Grand Total.",
    sheet: SHARE,
    question: "What does Coffee show in `C2`?",
    options: ["50.0%", percent(coffee / grand), "25.0%"],
    answer: 1,
    reveal: [2, 3, 4, 5, 6].map((r) => [`C${R(r)}`, `=B${R(r)}/$B$6`] as const),
    explain: `${money(coffee)} of ${money(grand)} is ${percent(coffee / grand)}. Coffee is the biggest earner, but sandwiches bring in almost as much from far fewer sales.`,
    solution: [{ do: "press", key: "2" }],
};

const july: ChoiceStep = {
    format: "choice",
    title: "Next month's data",
    cols: 1,
    task: "July's sales will be pasted under the source every month from now on. The owner wants the PivotTables to include them without anyone changing a range.",
    question: "What do you set up?",
    options: [
        {
            label: "Make the source a table and point the PivotTables at it, then refresh after each paste",
            why: "The table grows with every paste, so a refresh always reads all of it.",
        },
        {
            label: "Rebuild the PivotTables every month",
            why: "That works, but it's the setup the owner wants to avoid, and the layouts have to be made again each time.",
        },
        {
            label: "Change Data Source to run to row 2000",
            why: "Blank rows inside the range show up as (blank) in every PivotTable until they're filled.",
        },
    ],
    answer: 0,
    explain:
        "A table as the source and Refresh All after each paste keeps every PivotTable current, with nothing to change by hand.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "case-coffee-chain",
    title: "Case: Coffee chain",
    description: "A timed case on store sales.",
    level: "stretch",
    minutes: 15,
    icon: "store",
    access: "pro",
    format: "case",
    sheet: SOURCE,
    steps: [intro, bakery, bestMonth, share, july],
});
