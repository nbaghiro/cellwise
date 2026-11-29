import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { money, SALES, STORES, totals } from "./sales";
import type { CellEntry } from "./sales";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const byStore = totals(SALES, "Store", "Revenue");
const at = (store: string) => byStore.get(store) ?? 0;

/** A PivotTable of revenue by store from `A3`, and a summary that reads from it in column `E`. */
const pivotSheet = (order: readonly string[]): SheetSpec => ({
    rows: 9,
    cols: 6,
    cells: {
        A1: "Revenue by store",
        A3: "Store",
        B3: "Sum of Revenue",
        ...Object.fromEntries(
            order.flatMap((store, i): CellEntry[] => [
                [`A${R(i + 4)}`, store],
                [`B${R(i + 4)}`, at(store)],
            ]),
        ),
        A8: "Grand Total",
        B8: "=SUM(B4:B7)",
        E1: "Store",
        F1: "Revenue",
        E2: "Harbour",
    },
    formats: {
        ...Object.fromEntries([4, 5, 6, 7, 8].map((r) => [`B${R(r)}`, cur])),
        F2: cur,
        A1: { bold: true },
        A8: { bold: true },
    },
    widths: { A: 120, B: 130, F: 120 },
    headers: ["A3:B3", "E1:F1"],
    locked: ["A1:B8", "E1:F1"],
    start: "F2",
});

const sorted = [...STORES].sort((a, b) => at(b) - at(a));

const fragile: PredictStep = {
    format: "predict",
    title: "A plain reference",
    task: "Harbour used to be in row 5, so `F2` read its revenue with `=B5`. Then someone sorted the PivotTable largest to smallest, as it is now.",
    sheet: pivotSheet(sorted),
    question: "What does `=B5` in `F2` show now?",
    options: [
        `Harbour's revenue, ${money(at("Harbour"))}`,
        `${sorted[1] ?? ""}'s revenue, ${money(at(sorted[1] ?? ""))}`,
        "#REF!",
    ],
    answer: 1,
    reveal: [["F2", "=B5"]],
    explain: `\`=B5\` reads whatever is in \`B5\`, and after the sort that's ${sorted[1] ?? ""}. Nothing warns you. The same happens when a filter or a new field moves the rows.`,
    hints: ["A reference points at a cell, not at a store."],
    solution: [{ do: "press", key: "2" }],
};

const harbour: GuidedStep = {
    format: "guided",
    title: "Ask for Harbour by name",
    task: "In `F2`, get Harbour's revenue with GETPIVOTDATA, so it's right wherever Harbour ends up.",
    concept:
        '`=GETPIVOTDATA("Revenue",$A$3,"Store","Harbour")` asks the PivotTable that starts at `A3` for Sum of Revenue where Store is Harbour. Type `=` and click a total, and Excel writes it for you.',
    sheet: pivotSheet(sorted),
    start: "F2",
    cells: ["F2"],
    hints: [
        "Name the value field, any cell in the PivotTable, then the field and item you want.",
        'Start with `=GETPIVOTDATA("Revenue",$A$3,` and add the store.',
        '`=GETPIVOTDATA("Revenue",$A$3,"Store","Harbour")` in `F2`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            functions: ["GETPIVOTDATA"],
            messages: {
                function: {
                    lead: "{cell} doesn't use GETPIVOTDATA.",
                    detail: "A cell reference breaks when the PivotTable moves. Ask for Harbour by name.",
                },
            },
        },
        {
            kind: "value",
            cells: "F2",
            expect: at("Harbour"),
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: 'Ask for the Store field and the item "Harbour".',
                },
            },
        },
    ],
    pass: { lead: `Harbour: ${money(at("Harbour"))}.`, detail: "Sort or filter all you like." },
    solution: [
        { do: "enter", cell: "F2", text: '=GETPIVOTDATA("Revenue",$A$3,"Store","Harbour")' },
    ],
};

const fromCell: GuidedStep = {
    format: "guided",
    title: "Read the store from a cell",
    task: "Change the formula in `F2` so it reads the store's name from `E2`. Then any store typed in `E2` shows its revenue.",
    sheet: "keep",
    start: "F2",
    cells: ["F2"],
    hints: [
        'Replace `"Harbour"` with a reference.',
        '`=GETPIVOTDATA("Revenue",$A$3,"Store",E2)` in `F2`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            functions: ["GETPIVOTDATA"],
            refs: [{ ref: "E2", style: "any" }],
            messages: {
                reference: {
                    lead: "{cell} doesn't read `E2`.",
                    detail: 'Use `E2` in place of `"Harbour"`.',
                },
            },
        },
        {
            kind: "value",
            cells: "F2",
            expect: { formula: '=GETPIVOTDATA("Revenue",$A$3,"Store",E2)' },
            formula: true,
            changes: [{ set: { E2: "Campus" }, label: "the store in E2 changed to Campus" }],
        },
    ],
    pass: {
        lead: "Type any store in `E2` and `F2` follows.",
        detail: "A name that isn't in the PivotTable gives #REF!.",
    },
    solution: [{ do: "enter", cell: "F2", text: '=GETPIVOTDATA("Revenue",$A$3,"Store",E2)' }],
};

export default defineExercise({
    slug: "getpivotdata",
    title: "GETPIVOTDATA",
    description: "Pull one number out of a pivot.",
    level: "stretch",
    minutes: 6,
    icon: "pointer",
    access: "pro",
    format: "guided",
    steps: [fragile, harbour, fromCell],
});
