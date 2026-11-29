import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { money, MONTHS, percent, SALES, STORES, total, totals } from "./sales";
import type { CellEntry } from "./sales";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;
const R = (row: number) => String(row);

const byStore = totals(SALES, "Store", "Revenue");
const grand = total(SALES, "Revenue");
const harbour = byStore.get("Harbour") ?? 0;
const downtown = byStore.get("Downtown") ?? 0;

/** Revenue by store as a PivotTable lays it out, with a second copy of the field beside it. */
const SHARE: SheetSpec = {
    rows: 7,
    cols: 3,
    cells: {
        A1: "Store",
        B1: "Sum of Revenue",
        C1: "% of Grand Total",
        ...Object.fromEntries(
            STORES.flatMap((store, i): CellEntry[] => [
                [`A${R(i + 2)}`, store],
                [`B${R(i + 2)}`, byStore.get(store) ?? 0],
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
    start: "C3",
};

const share: PredictStep = {
    format: "predict",
    title: "Percent of the grand total",
    task: "Revenue is in Values twice. The second copy is set to Show Values As, **% of Grand Total**.",
    concept:
        "Show Values As keeps the same totals underneath and shows each one compared with something else: the grand total, the row above, or a running total.",
    sheet: SHARE,
    question: "What does Harbour show in `C3`?",
    options: [percent(harbour / grand), "25.0%", percent(harbour / downtown)],
    answer: 0,
    reveal: [2, 3, 4, 5, 6].map((r) => [`C${R(r)}`, `=B${R(r)}/$B$6`] as const),
    explain: `Harbour's ${money(harbour)} over the grand total of ${money(grand)} is ${percent(harbour / grand)}. The column adds up to 100%.`,
    hints: ["Each store's revenue is divided by the same number."],
    solution: [{ do: "press", key: "1" }],
};

const byMonth = totals(SALES, "Month", "Revenue");
const toMarch = (byMonth.get("Jan") ?? 0) + (byMonth.get("Feb") ?? 0) + (byMonth.get("Mar") ?? 0);

const RUNNING: SheetSpec = {
    rows: 8,
    cols: 3,
    cells: {
        A1: "Month",
        B1: "Sum of Revenue",
        C1: "Running Total In",
        ...Object.fromEntries(
            MONTHS.flatMap((month, i): CellEntry[] => [
                [`A${R(i + 2)}`, month],
                [`B${R(i + 2)}`, byMonth.get(month) ?? 0],
            ]),
        ),
    },
    formats: Object.fromEntries(
        [2, 3, 4, 5, 6, 7].flatMap((r) => [
            [`B${R(r)}`, cur],
            [`C${R(r)}`, cur],
        ]),
    ),
    widths: { A: 90, B: 130, C: 130 },
    headers: ["A1:C1"],
    locked: ["A1:C7"],
    start: "C4",
};

const running: PredictStep = {
    format: "predict",
    title: "Running total",
    task: "Here the second copy of Revenue is set to **Running Total In**, with Month as the base field.",
    sheet: RUNNING,
    question: "What does March show in `C4`?",
    options: [money(byMonth.get("Mar") ?? 0), money(toMarch), money(grand)],
    answer: 1,
    reveal: [
        ["C2", "=B2"],
        ...[3, 4, 5, 6, 7].map((r) => [`C${R(r)}`, `=C${R(r - 1)}+B${R(r)}`] as const),
    ],
    explain: `A running total adds each month to the ones before it, so March shows January to March: ${money(toMarch)}. June shows the half year.`,
    hints: ["Running means everything so far, not just this month."],
    solution: [{ do: "press", key: "2" }],
};

const rowShare: ChoiceStep = {
    format: "choice",
    title: "Which percent?",
    cols: 1,
    task: "Store is in Rows, Product in Columns and Sum of Revenue in Values. You want to know what share of Harbour's own revenue came from coffee.",
    question: "Which Show Values As setting answers that?",
    options: [
        {
            label: "% of Grand Total",
            why: "That compares Harbour's coffee with the whole chain's revenue, so the answer comes out much smaller.",
        },
        {
            label: "% of Column Total",
            why: "That gives Harbour's share of all the coffee sold, which answers a different question.",
        },
        {
            label: "% of Row Total",
            why: "Each row is one store, so every row adds up to 100% and Coffee shows its share of Harbour.",
        },
    ],
    answer: 2,
    explain: `Harbour's row reads Coffee ${percent(total(SALES, "Revenue", { Store: "Harbour", Product: "Coffee" }) / harbour)}. Ask which total the share is of, then pick the setting that divides by it.`,
    hints: ["Harbour is a row. The share is of Harbour's total."],
    solution: [{ do: "press", key: "3" }],
};

export default defineExercise({
    slug: "show-values-as",
    title: "Show Values As",
    description: "Percent of total and running totals.",
    level: "core",
    minutes: 6,
    icon: "percent",
    access: "pro",
    format: "pivot",
    steps: [share, running, rowShare],
});
