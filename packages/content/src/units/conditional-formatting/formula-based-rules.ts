import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addFormulaRule, column, rowsAt, rule, styleAll } from "./rules";

const date = { number: "date" } as const;
const DUE = column("C", 2, 11);
/** 1 December 2026 as a date serial. */
const DEC_1 = 46357;

const DELIVERIES: readonly (readonly [string, string, number, string, string])[] = [
    ["SO-2201", "Harper", 0, "Delivered", "Sam"],
    ["SO-2202", "Okafor", 0, "Late", "Priya"],
    ["SO-2203", "Lindqvist", 1, "Out for delivery", "Sam"],
    ["SO-2204", "Moreau", 1, "Late", "Joel"],
    ["SO-2205", "Tanaka", 2, "Delivered", "Priya"],
    ["SO-2206", "Silva", 2, "Out for delivery", "Joel"],
    ["SO-2207", "Novak", 3, "Late", "Sam"],
    ["SO-2208", "Byrne", 3, "Delivered", "Priya"],
    ["SO-2209", "Haddad", 4, "Out for delivery", "Joel"],
    ["SO-2210", "Kowalski", 4, "Delivered", "Sam"],
];

const SCHEDULE: SheetSpec = {
    rows: 12,
    cols: 7,
    cells: {
        A1: "Order",
        B1: "Customer",
        C1: "Due",
        D1: "Status",
        E1: "Driver",
        G1: "Test",
        ...rowsAt(
            DELIVERIES.map(([order, customer, day, status, driver]) => [
                order,
                customer,
                DEC_1 + day,
                status,
                driver,
            ]),
        ),
    },
    formats: Object.fromEntries(DUE.map((a) => [a, date])),
    widths: { A: 80, B: 90, C: 100, D: 130, E: 70 },
    locked: ["A1:E11", "G1"],
    headers: ["A1:E1", "G1"],
    start: "G2",
};

const test: GuidedStep = {
    format: "guided",
    title: "Test the rule in a cell",
    task: "In `G2`, write a formula that returns TRUE when the status in `D2` is **Late**. Fill it down to `G11`.",
    concept:
        "A formula rule is a formula that returns TRUE or FALSE. Trying it in a spare column first shows exactly which rows it would catch. Write `$D2`: the $ keeps the column on D when the rule moves across a row.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: SCHEDULE,
    start: "G2",
    cells: column("G", 2, 11),
    hints: [
        'Compare `D2` with the text `"Late"` using an equals sign.',
        "Lock the column with `$D2`, then fill down.",
        '`=$D2="Late"` in `G2`, then select `G2:G11` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "G2:G11",
            expect: { formula: '=$D2="Late"' },
            formula: true,
            changes: [{ set: { D3: "Delivered" }, label: "Okafor's order was marked Delivered" }],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Write the formula in `G2` and fill it down to `G11`.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be TRUE only on rows where the status is Late.",
                },
            },
        },
        {
            kind: "formula",
            cells: "G2:G11",
            refs: [{ ref: "D2", style: "column" }],
            messages: {
                reference: {
                    lead: "{cell} reads {ref}.",
                    detail: "Write the status as `$D2`, so the rule keeps reading column D in every cell of a row.",
                },
            },
        },
    ],
    pass: {
        lead: "Three rows come out TRUE.",
        detail: "Okafor, Moreau and Novak are late. That's the formula the rule will use.",
    },
    solution: [
        { do: "enter", cell: "G2", text: '=$D2="Late"' },
        { do: "select", range: "G2:G11" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const dollar: PredictStep = {
    format: "predict",
    title: "Why the $ matters",
    task: "A rule's formula is written for the first cell of the range, `A2`, and moves to every other cell as if it were filled.",
    sheet: "keep",
    start: "A3",
    question:
        'If a rule on `A2:E11` used `=D2="Late"` without the $, which cells in a late row would light up?',
    options: [
        "The whole row",
        "Only the cell in column A",
        "Only the cell in column D",
        "None of them",
    ],
    answer: 1,
    explain:
        "Without the $, the reference moves with each cell. `A2` reads `D2`, but `B2` reads `E2` and `C2` reads `F2`. Only the cells in column A look at the status.",
    solution: [{ do: "press", key: "2" }],
};

const ROWS_DONE: Message = {
    lead: "Three late orders, highlighted across the row.",
    detail: "When a status changes to Late, its row lights up.",
};

const rowRule: FormatStep = {
    format: "format",
    title: "Highlight the late rows",
    task: 'Select `A2:E11` and add a rule that uses the formula `=$D2="Late"`, so every late order lights up across the row.',
    concept:
        "Use a formula is the last option in New rule. Select the whole table first, with `A2` as the active cell, because the formula is written for that cell.",
    sheet: "keep",
    start: "A2",
    compare: "A2:E11",
    target: styleAll(DUE, date),
    targetRules: [rule({ range: "A2:E11", type: "formula", formula: '=$D2="Late"' })],
    checks: [
        {
            kind: "conditional",
            cells: "A2:E11",
            type: "formula",
            formula: '=$D2="Late"',
            messages: {
                missing: {
                    lead: "{range} has no rule yet.",
                    detail: "Select {range}, then New rule, Use a formula.",
                },
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: 'It should be a formula rule with `=$D2="Late"`.',
                },
            },
        },
    ],
    pass: ROWS_DONE,
    done: ROWS_DONE,
    solution: addFormulaRule("A2:E11", '=$D2="Late"'),
};

export default defineExercise({
    slug: "formula-based-rules",
    title: "Formula-based rules",
    description: "Highlight whole rows with your own rule.",
    level: "core",
    minutes: 7,
    icon: "square-function",
    access: "pro",
    format: "guided",
    steps: [test, dollar, rowRule],
});
