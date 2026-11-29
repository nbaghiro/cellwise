import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addFormulaRule, addRule, column, rowsAt, rule } from "./rules";

/** Item, supplier, in stock, reorder point and days of cover at the current rate of use. */
const ITEMS: readonly (readonly [string, string, number, number, number])[] = [
    ["Oat milk 1L", "Northfield", 24, 30, 4],
    ["Espresso beans 1kg", "Bean & Co", 18, 10, 12],
    ["Paper cups 12oz", "PackRight", 640, 500, 9],
    ["Lids 12oz", "PackRight", 410, 500, 6],
    ["Frozen croissants", "Bakehouse", 36, 40, 3],
    ["Sugar sachets", "Sweetline", 1200, 400, 30],
    ["Napkins", "PackRight", 900, 600, 15],
    ["Chai concentrate", "Northfield", 6, 8, 5],
    ["Whole milk 2L", "Northfield", 30, 24, 8],
    ["Hot chocolate mix", "Sweetline", 9, 6, 11],
    ["Stirrers", "PackRight", 2500, 1000, 40],
    ["Cold brew 5L", "Bean & Co", 3, 4, 2],
];

const STOCK: SheetSpec = {
    sheets: [
        {
            name: "Stock",
            cells: {
                A1: "Item",
                B1: "Supplier",
                C1: "In stock",
                D1: "Reorder at",
                E1: "Days of cover",
                F1: "To order",
                H1: "Lead time (days)",
                I1: 7,
                ...rowsAt(ITEMS),
            },
        },
    ],
    rows: 14,
    cols: 9,
    widths: { A: 150, B: 100, E: 110, H: 130 },
    locked: ["Stock!A1:F1", "Stock!A2:E13", "Stock!H1"],
    headers: ["Stock!A1:F1", "Stock!H1"],
    start: "F2",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Stock levels",
    where: "Stock!A1",
    minutes: 15,
    text: "A café's stock sheet needs to show at a glance what to reorder. Work out the order quantities, highlight the rows below their reorder point, add data bars to the days of cover and flag anything that runs out before a delivery could arrive. Hints are off, but feedback still names the range. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the range"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Format to match", "paintbrush"],
    ],
    layout: "center",
};

const toOrder: GuidedStep = {
    format: "guided",
    title: "How many to order",
    task: "In `F2:F13`, work out how many of each item to order: twice the reorder point less what's in stock, and never below 0.",
    sheet: STOCK,
    start: "F2",
    cells: column("F", 2, 13),
    checks: [
        {
            kind: "value",
            cells: "Stock!F2:F13",
            expect: { formula: "=MAX(0,2*D2-C2)" },
            formula: true,
            changes: [{ set: { "Stock!C3": 0 }, label: "the espresso beans ran out" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Take the stock off twice the reorder point. If that's below 0, show 0. The answer is {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Lids need the biggest order: 590." },
    solution: [
        { do: "enter", cell: "F2", text: "=MAX(0,2*D2-C2)" },
        { do: "select", range: "F2:F13" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const REORDER_DONE: Message = {
    lead: "Five rows are below their reorder point.",
    detail: "Oat milk, lids, croissants, chai and cold brew.",
};

const reorderRows: FormatStep = {
    format: "format",
    title: "Highlight what to reorder",
    task: "Highlight every row in `A2:F13` where the stock is below the reorder point.",
    sheet: "keep",
    start: "A2",
    compare: "A2:F13",
    target: {},
    targetRules: [rule({ range: "A2:F13", type: "formula", formula: "=$C2<$D2" }, "Stock")],
    checks: [
        {
            kind: "conditional",
            cells: "Stock!A2:F13",
            type: "formula",
            formula: "=$C2<$D2",
            messages: {
                missing: {
                    lead: "{range} has no rule yet.",
                    detail: "Select {range} and add a rule that uses a formula.",
                },
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: "Compare the stock in column C with the reorder point in column D, with the columns locked.",
                },
            },
        },
    ],
    done: REORDER_DONE,
    pass: REORDER_DONE,
    solution: addFormulaRule("A2:F13", "=$C2<$D2"),
};

const COVER_DONE: Message = {
    lead: "Days of cover have bars.",
    detail: "Stirrers and sugar last for weeks. Cold brew lasts 2 days.",
};

const coverBars: FormatStep = {
    format: "format",
    title: "Bars for days of cover",
    task: "Add data bars to the days of cover in `E2:E13`.",
    sheet: "keep",
    start: "E2",
    compare: "E2:E13",
    target: {},
    targetRules: [rule({ range: "E2:E13", type: "dataBar" }, "Stock")],
    checks: [
        {
            kind: "conditional",
            cells: "Stock!E2:E13",
            type: "dataBar",
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't data bars.",
                    detail: "Select {range} and use Data bars on the Format tab.",
                },
            },
        },
    ],
    done: COVER_DONE,
    pass: COVER_DONE,
    solution: addRule("E2:E13", "bars"),
};

const LEAD_DONE: Message = {
    lead: "Five items run out within the lead time.",
    detail: "They're the same five that are below their reorder point.",
};

const leadTime: FormatStep = {
    format: "format",
    title: "Runs out before a delivery",
    task: "A delivery takes the number of days in `I1`. Highlight the days of cover in `E2:E13` that are below it, so changing `I1` moves the highlight.",
    sheet: "keep",
    start: "E2",
    compare: "E2:E13",
    target: {},
    targetRules: [
        rule({ range: "E2:E13", type: "dataBar" }, "Stock"),
        rule({ range: "E2:E13", type: "cellIs", operator: "less", values: ["=$I$1"] }, "Stock"),
    ],
    checks: [
        {
            kind: "conditional",
            cells: "Stock!E2:E13",
            type: "cellIs",
            operator: "less",
            values: ["=$I$1"],
            messages: {
                missing: {
                    lead: "{range} has no highlight rule yet.",
                    detail: "Add a Less than rule to {range}.",
                },
                mismatch: {
                    lead: "The rule on {range} doesn't read `I1`.",
                    detail: "Type `=$I$1` in the rule box, so the rule follows the lead time.",
                },
            },
        },
    ],
    done: LEAD_DONE,
    pass: LEAD_DONE,
    solution: addRule("E2:E13", "less", "=$I$1"),
};

export default defineExercise({
    slug: "case-stock-levels",
    title: "Case: Stock levels",
    description: "Make a stock sheet show what to reorder at a glance.",
    level: "stretch",
    minutes: 15,
    icon: "boxes",
    access: "pro",
    format: "case",
    steps: [intro, toOrder, reorderRows, coverBars, leadTime],
});
