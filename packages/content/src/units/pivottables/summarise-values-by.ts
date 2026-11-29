import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { fieldsOf, MONTHS, pick, SALES, STORES, tick, top, totals } from "./sales";
import type { CellEntry } from "./sales";

const cur = { number: "currency" } as const;
const bestMonth = top(SALES, "Month", "Revenue");

const sum: PivotStep = {
    format: "pivot",
    title: "Sum is the default",
    task: "Total revenue by month.",
    concept:
        "A number field in Values is added up, so the header reads Sum of Revenue. Value Field Settings changes Sum to Count, Average, Max and others.",
    source: SALES,
    fields: fieldsOf(SALES),
    question: "Which month took the most revenue?",
    options: [...MONTHS],
    answer: bestMonth,
    needs: {
        value: "Revenue",
        dims: ["Month"],
        dimWhy: { Month: "The question compares months. Put Month in Rows." },
    },
    hints: [
        "One row per month, with revenue added up.",
        "Rows: Month. Values: Revenue.",
        "Read down Sum of Revenue for the shaded cell.",
    ],
    done: {
        lead: `${bestMonth}.`,
        detail: "Every total here is a sum of the rows for that month.",
    },
    solution: [tick("Month"), tick("Revenue"), pick(bestMonth)],
};

const byStore = totals(SALES, "Store", "Revenue");
const rows = SALES.filter((r) => r["Store"] === "Harbour").length;
const harbour = byStore.get("Harbour") ?? 0;

/** A PivotTable of revenue by store, copied out as values, with room for two more summaries. */
const SUMMARY: SheetSpec = {
    rows: 7,
    cols: 4,
    cells: {
        A1: "Store",
        B1: "Sum of Revenue",
        C1: "Count of Revenue",
        D1: "Average of Revenue",
        ...Object.fromEntries(
            STORES.flatMap((store, i): CellEntry[] => [
                [`A${String(i + 2)}`, store],
                [`B${String(i + 2)}`, byStore.get(store) ?? 0],
            ]),
        ),
        A6: "Grand Total",
        B6: "=SUM(B2:B5)",
    },
    formats: {
        ...Object.fromEntries(
            [2, 3, 4, 5, 6].flatMap((r) => [
                [`B${String(r)}`, cur],
                [`D${String(r)}`, cur],
            ]),
        ),
        A6: { bold: true },
        B6: { bold: true, number: "currency" },
    },
    widths: { A: 110, B: 130, C: 130, D: 140 },
    headers: ["A1:D1"],
    locked: ["A1:D6"],
    start: "C3",
};

const count: PredictStep = {
    format: "predict",
    title: "Count instead of sum",
    task: "Here is revenue by store. The source has one row for each store, product and month: four products over six months.",
    sheet: SUMMARY,
    question: "Revenue goes into Values a second time, set to **Count**. What does Harbour show?",
    answer: rows,
    reveal: [
        ["C2", String(rows)],
        ["C3", String(rows)],
        ["C4", String(rows)],
        ["C5", String(rows)],
        ["C6", String(rows * STORES.length)],
    ],
    explain: `Count gives the number of rows behind each total, not an amount. Four products over six months is ${String(rows)} rows for every store.`,
    hints: ["Count doesn't look at the amounts, only at how many rows there are."],
    solution: [{ do: "type", text: String(rows) }],
};

const average: PredictStep = {
    format: "predict",
    title: "Average",
    task: "A third copy of Revenue goes into Values, set to **Average**.",
    sheet: "keep",
    start: "D3",
    question: "What does Harbour show for Average of Revenue? Round to the cent.",
    answer: Math.round((harbour / rows) * 100) / 100,
    answerFormat: cur,
    reveal: [2, 3, 4, 5, 6].map((r) => [`D${String(r)}`, `=B${String(r)}/C${String(r)}`] as const),
    explain:
        "Average is the sum divided by the count: Harbour's revenue over its 24 rows. That's the average month for one product, not the average sale, because each row is already a month's total.",
    hints: ["Average is Sum divided by Count.", "Divide `B3` by `C3`."],
    solution: [{ do: "type", text: (Math.round((harbour / rows) * 100) / 100).toFixed(2) }],
};

const format: ChoiceStep = {
    format: "choice",
    title: "Format the numbers",
    cols: 1,
    task: "Sum of Revenue shows numbers like 46381.5. You want them as currency, and to stay that way when someone adds Product to Columns.",
    question: "Where do you set the format?",
    options: [
        {
            label: "Select the totals and click Currency on the Home tab",
            why: "That formats the cells that are there now. New cells the PivotTable adds when its layout changes come out plain.",
        },
        {
            label: "Value Field Settings, then Number Format",
            why: "The format belongs to Sum of Revenue, so it follows the field wherever it goes.",
        },
        {
            label: "Format the Revenue column in the source",
            why: "A PivotTable doesn't take number formats from its source. The totals still come out plain.",
        },
    ],
    answer: 1,
    explain:
        "A number format set on the field belongs to Sum of Revenue itself, so every cell it fills is formatted, however the layout changes.",
    hints: ["The format should belong to the field, not to cells."],
    solution: [{ do: "press", key: "2" }],
};

const counted: ChoiceStep = {
    format: "choice",
    title: "Count when you expected Sum",
    cols: 1,
    task: "You drag Revenue into Values and the header reads **Count of Revenue** instead of Sum of Revenue.",
    question: "What is the most likely cause?",
    options: [
        {
            label: "Some Revenue cells in the source are blank or hold text",
            why: "One cell that isn't a number is enough to make Excel pick Count.",
        },
        {
            label: "The source is too long for Sum",
            why: "There's no size limit that switches Sum off. A million rows still sum.",
        },
        {
            label: "Count is the default for every field",
            why: "Sum is the default for a column of numbers. Count is the default when the column isn't all numbers.",
        },
    ],
    answer: 0,
    explain:
        "Excel uses Sum only when every cell in the column is a number. One blank or one number stored as text and it picks Count. Fill the gaps, or change it to Sum in Value Field Settings.",
    hints: ["Excel picks Sum or Count by looking at what's in the column."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "summarise-values-by",
    title: "Summarise values by",
    description: "Sum, count, average and number formats.",
    level: "starter",
    minutes: 6,
    icon: "sigma",
    access: "pro",
    format: "pivot",
    steps: [sum, count, average, format, counted],
});
