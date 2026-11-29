import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { fieldsOf, money, pick, SALES, STORES, tick, top, total } from "./sales";

const pastries = top(SALES, "Store", "Revenue", { Product: "Pastries" });

const find: PivotStep = {
    format: "pivot",
    title: "Find the number",
    task: "Build a PivotTable of revenue with stores down the side and products across the top.",
    source: SALES,
    fields: fieldsOf(SALES),
    question: "Which store took the most from pastries?",
    options: [...STORES],
    answer: pastries,
    needs: {
        value: "Revenue",
        dims: ["Store", "Product"],
        dimWhy: {
            Store: "The question compares stores. Put Store in Rows.",
            Product: "You need pastries on their own. Put Product in Columns.",
        },
    },
    hints: [
        "Revenue split by store and by product.",
        "Rows: Store. Columns: Product. Values: Revenue.",
        "Read down the Pastries column.",
    ],
    done: {
        lead: `${pastries}, with ${money(total(SALES, "Revenue", { Store: pastries, Product: "Pastries" }))}.`,
        detail: "Next, see which rows make up that number.",
    },
    solution: [tick("Store"), tick("Product"), tick("Revenue"), pick(pastries)],
};

const doubleClick: ChoiceStep = {
    format: "choice",
    title: "Double-click a total",
    cols: 1,
    task: `You double-click ${pastries}'s pastries total in the PivotTable.`,
    question: "What happens?",
    options: [
        {
            label: "A new sheet opens listing the source rows behind that number",
            why: "Excel copies every row that adds up to the total onto a new sheet.",
        },
        {
            label: "The source list filters down to those rows",
            why: "The source is left as it is. The rows go onto a sheet of their own.",
        },
        {
            label: "Value Field Settings opens",
            why: "That happens when you double-click the Sum of Revenue header, not a total.",
        },
    ],
    answer: 0,
    explain:
        "This is called Show Details. Right-click the total and choose Show Details to do the same without double-clicking.",
    hints: ["You want to see what the number is made of."],
    solution: [{ do: "press", key: "1" }],
};

const behind = SALES.filter((r) => r["Store"] === pastries && r["Product"] === "Pastries");
const COLUMNS = ["A", "B", "C", "D", "E", "F"] as const;
const HEADS = fieldsOf(SALES);

/** The sheet Show Details makes, waiting for its rows. */
const DETAIL: SheetSpec = {
    sheets: [
        {
            name: "Sheet2",
            cells: Object.fromEntries(COLUMNS.map((c, i) => [`${c}1`, HEADS[i] ?? ""])),
            formats: Object.fromEntries(
                behind.map((_, i) => [`F${String(i + 2)}`, { number: "currency" } as const]),
            ),
        },
    ],
    rows: behind.length + 2,
    cols: 6,
    widths: { A: 100, B: 100 },
    headers: ["A1:F1"],
    locked: ["A1:F1"],
    start: "A2",
};

const count: PredictStep = {
    format: "predict",
    title: "How many rows?",
    task: "This is the new sheet Show Details makes. The source has one row for each store, product and month, January to June.",
    sheet: DETAIL,
    question: "How many rows of data will it list?",
    answer: behind.length,
    reveal: behind.flatMap((row, i) =>
        COLUMNS.map((c, j) => {
            const v = row[HEADS[j] ?? ""];
            return [
                `${c}${String(i + 2)}`,
                typeof v === "number" ? String(v) : `'${String(v)}`,
            ] as const;
        }),
    ),
    explain: `One row for each month: ${String(behind.length)} rows that add up to the total you double-clicked.`,
    hints: ["The total is one store and one product. What's left to split it?"],
    solution: [{ do: "type", text: String(behind.length) }],
};

const copy: ChoiceStep = {
    format: "choice",
    title: "Editing the details",
    cols: 1,
    task: `You spot a wrong month on the details sheet and fix it there. ${pastries}'s pastries total in the PivotTable stays the same, even after a refresh.`,
    question: "Why?",
    options: [
        {
            label: "The details sheet is a copy, not the source",
            why: "Show Details copies the rows out. Changing the copy changes nothing else.",
        },
        {
            label: "The PivotTable needs to be rebuilt",
            why: "A rebuild reads the same source, which still has the mistake.",
        },
        {
            label: "Details sheets are read-only",
            why: "You can type on it freely. It just isn't connected to anything.",
        },
    ],
    answer: 0,
    explain:
        "Fix the source, then refresh. Delete the details sheet when you're done with it, so nobody mistakes it for the data.",
    hints: ["Where does the PivotTable read its rows from?"],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "show-details",
    title: "Show details",
    description: "See the rows behind a value.",
    level: "core",
    minutes: 6,
    icon: "scan-eye",
    access: "pro",
    format: "pivot",
    steps: [find, doubleClick, count, copy],
});
