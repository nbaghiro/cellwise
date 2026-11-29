import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addRule, column, rule, styleAll } from "./rules";

const cur = { number: "currency" } as const;
const AMOUNTS = column("C", 2, 11);

const ORDERS: SheetSpec = {
    rows: 12,
    cols: 5,
    cells: {
        A1: "Order",
        B1: "Customer",
        C1: "Amount",
        D1: "Rating",
        E1: "Status",
        A2: "SO-1041",
        B2: "Harper",
        C2: 1240,
        D2: 5,
        E2: "Delivered",
        A3: "SO-1042",
        B3: "Okafor",
        C3: 86,
        D3: 2,
        E3: "Refund requested",
        A4: "SO-1043",
        B4: "Lindqvist",
        C4: 2310,
        D4: 4,
        E4: "Delivered",
        A5: "SO-1044",
        B5: "Moreau",
        C5: 415,
        D5: 3,
        E5: "Shipped",
        A6: "SO-1045",
        B6: "Tanaka",
        C6: 1075,
        D6: 5,
        E6: "Delivered",
        A7: "SO-1046",
        B7: "Silva",
        C7: 192,
        D7: 1,
        E7: "Refund requested",
        A8: "SO-1047",
        B8: "Novak",
        C8: 680,
        D8: 4,
        E8: "Shipped",
        A9: "SO-1048",
        B9: "Byrne",
        C9: 3150,
        D9: 5,
        E9: "Delivered",
        A10: "SO-1049",
        B10: "Haddad",
        C10: 54,
        D10: 2,
        E10: "Refund issued",
        A11: "SO-1050",
        B11: "Kowalski",
        C11: 960,
        D11: 3,
        E11: "Delivered",
    },
    formats: Object.fromEntries(AMOUNTS.map((a) => [a, cur])),
    widths: { A: 80, B: 90, C: 100, D: 64, E: 130 },
    headers: ["A1:E1"],
    start: "C2",
};

const BIG_DONE: Message = {
    lead: "Four orders are over $1,000.00.",
    detail: "`C11` stays plain: $960.00 is under the threshold.",
};
const LOW_DONE: Message = {
    lead: "Three ratings are below 3.",
    detail: "Moreau and Kowalski gave a 3, so they stay plain.",
};
const REFUND_DONE: Message = {
    lead: "Three orders mention a refund.",
    detail: "They're the same three with a rating below 3.",
};

const bigOrders: FormatStep = {
    format: "format",
    title: "Highlight the big orders",
    task: "Highlight every amount over **$1,000** in `C2:C11` with a rule.",
    concept:
        "A conditional format is a rule, not a colour. When an amount changes, the highlight follows it.",
    sheet: ORDERS,
    start: "C2",
    compare: "C2:C11",
    target: styleAll(AMOUNTS, cur),
    targetRules: [rule({ range: "C2:C11", type: "cellIs", operator: "greater", values: [1000] })],
    checks: [
        {
            kind: "conditional",
            cells: "C2:C11",
            type: "cellIs",
            operator: "greater",
            values: [1000],
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: "It should be Greater than, with 1000 in the rule box.",
                },
            },
        },
    ],
    done: BIG_DONE,
    pass: BIG_DONE,
    solution: addRule("C2:C11", "greater", "1000"),
};

const lowRatings: FormatStep = {
    format: "format",
    title: "Flag the low ratings",
    task: "Highlight every rating below **3** in `D2:D11`.",
    concept:
        "Less than works the same way. A rating of exactly 3 stays plain, because 3 isn't below 3.",
    sheet: "keep",
    start: "D2",
    compare: "D2:D11",
    target: {},
    targetRules: [rule({ range: "D2:D11", type: "cellIs", operator: "less", values: [3] })],
    checks: [
        {
            kind: "conditional",
            cells: "D2:D11",
            type: "cellIs",
            operator: "less",
            values: [3],
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: "It should be Less than, with 3 in the rule box.",
                },
            },
        },
    ],
    done: LOW_DONE,
    pass: LOW_DONE,
    solution: addRule("D2:D11", "less", "3"),
};

const refunds: FormatStep = {
    format: "format",
    title: "Find the refunds",
    task: "Highlight every status in `E2:E11` that contains the word **Refund**.",
    concept:
        "Text that contains matches the word anywhere in the cell, so Refund requested and Refund issued both count. Case doesn't matter.",
    sheet: "keep",
    start: "E2",
    compare: "E2:E11",
    target: {},
    targetRules: [
        rule({ range: "E2:E11", type: "text", operator: "contains", values: ["Refund"] }),
    ],
    checks: [
        {
            kind: "conditional",
            cells: "E2:E11",
            type: "text",
            operator: "contains",
            values: ["Refund"],
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: "It should be Text that contains, with Refund in the rule box.",
                },
            },
        },
    ],
    done: REFUND_DONE,
    pass: REFUND_DONE,
    solution: addRule("E2:E11", "text", "Refund"),
};

export default defineExercise({
    slug: "conditional-formatting",
    title: "Conditional formatting",
    description: "Highlight the cells that need attention.",
    level: "starter",
    minutes: 5,
    icon: "highlighter",
    access: "free",
    format: "format",
    steps: [bigOrders, lowRatings, refunds],
});
