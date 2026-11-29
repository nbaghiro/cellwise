import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { ExploreStep } from "@cellwise/exercises/formats/explore";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const pct = { number: "percent" } as const;

const tiers: ExploreStep = {
    format: "explore",
    title: "Watch the discount tiers",
    task: "Bigger orders get a bigger discount. Drag the quantity and watch which tier the lookup picks.",
    concept:
        "`C2` holds `=VLOOKUP(B2, $D$2:$E$5, 2, TRUE)`. With TRUE, VLOOKUP finds the largest quantity in `D2:D5` that isn't more than `B2`.",
    sheet: {
        rows: 6,
        cols: 5,
        cells: {
            A1: "Order",
            B1: "Qty",
            C1: "Discount",
            D1: "From qty",
            E1: "Discount",
            A2: "Pens",
            B2: 60,
            C2: "=VLOOKUP(B2,$D$2:$E$5,2,TRUE)",
            D2: 0,
            E2: 0,
            D3: 10,
            E3: 0.05,
            D4: 50,
            E4: 0.1,
            D5: 100,
            E5: 0.15,
        },
        formats: { C2: pct, E2: pct, E3: pct, E4: pct, E5: pct },
        widths: { C: 90, D: 90, E: 90 },
        headers: ["A1:C1", "D1:E1"],
        locked: ["A1:E1", "A2", "C2", "D2:E5"],
        start: "B2",
    },
    input: { cell: "B2", min: 0, max: 120, step: 5, label: "Quantity" },
    watch: { cells: ["C2"], names: ["Discount"], label: "Discount", format: pct, max: 0.15 },
    question: "What discount does an order of 99 pens get?",
    options: ["15%", "10%", "0%", "#N/A"],
    answer: 1,
    explain:
        "99 isn't in the tier list, so approximate match takes the largest tier that isn't more than 99. That's the 50 row, at 10%. The 15% tier starts at exactly 100.",
    miss: "Move the quantity to 95 and then 100, and watch which row of the tier list `C2` reads.",
    hints: [
        "Watch `C2` as the quantity crosses 50 and then 100.",
        "At 95 the discount is still 10%. It only changes at 100.",
    ],
    solution: [
        { do: "click", testid: "fmt-explore-slider" },
        ...Array.from({ length: 8 }, () => ({ do: "press" as const, key: "ArrowRight" })),
        { do: "click", testid: "fmt-explore-option", attr: "data-option", value: "1" },
    ],
};

const shipping: GuidedStep = {
    format: "guided",
    title: "Price the parcels",
    task: "In `C2`, look up the shipping cost for the weight in `B2` from the bands in `D2:E5`. Use approximate match, then fill it down to `C6`.",
    concept:
        "A band table lists where each band starts, smallest first. Approximate match finds the band a value falls into, so 3.4 kg lands in the band that starts at 2 kg. In XLOOKUP the same idea is match mode -1: `=XLOOKUP(B2, $D$2:$D$5, $E$2:$E$5, , -1)`.",
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    sheet: {
        rows: 7,
        cols: 5,
        cells: {
            A1: "Parcel",
            B1: "Weight (kg)",
            C1: "Shipping",
            D1: "From kg",
            E1: "Cost",
            A2: "Order 1041",
            B2: 0.4,
            A3: "Order 1042",
            B3: 3.4,
            A4: "Order 1043",
            B4: 12,
            A5: "Order 1044",
            B5: 2,
            A6: "Order 1045",
            B6: 7.5,
            D2: 0,
            E2: 4.5,
            D3: 2,
            E3: 7.25,
            D4: 5,
            E4: 11,
            D5: 10,
            E5: 18.5,
        },
        formats: {
            ...Object.fromEntries(["C2", "C3", "C4", "C5", "C6"].map((a) => [a, cur])),
            E2: cur,
            E3: cur,
            E4: cur,
            E5: cur,
        },
        widths: { A: 100, B: 100, C: 90 },
        headers: ["A1:C1", "D1:E1"],
        locked: ["A1:E1", "A2:B6", "D2:E5"],
        start: "C2",
    },
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6"],
    hints: [
        "It's a lookup like the discount tiers, with TRUE at the end and the bands locked with $.",
        "The bands are `$D$2:$E$5` and the cost is their second column.",
        "`=VLOOKUP(B2, $D$2:$E$5, 2, TRUE)` in `C2`, then select `C2:C6` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: { formula: "=VLOOKUP(B2,$D$2:$E$5,2,TRUE)" },
            formula: true,
            changes: [
                { set: { B3: 5.2 }, label: "the second parcel's weight changed to 5.2 kg" },
                { set: { E3: 8 }, label: "the 2 kg band's cost changed to $8.00" },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: "An exact match only finds weights that are in the band list. Use TRUE, or match mode -1 in XLOOKUP.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check the bands are locked with $ so they don't slide as you fill down.",
                },
            },
        },
    ],
    pass: {
        lead: "Five parcels, five bands.",
        detail: "Order 1044 weighs exactly 2 kg, so it starts the second band at $7.25.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=VLOOKUP(B2,$D$2:$E$5,2,TRUE)" },
        { do: "select", range: "C2:C6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const sorted: ChoiceStep = {
    format: "choice",
    title: "Keep the bands in order",
    cols: 1,
    task: "Someone sorts the band table from heaviest to lightest, so 10 kg is at the top.",
    question: "What happens to the shipping costs in column C?",
    options: [
        {
            label: "They still work, because VLOOKUP checks every row",
            why: "Approximate match doesn't check every row. It halves the list each time, which only works when it's sorted.",
        },
        {
            label: "Some return wrong costs or #N/A, because approximate match needs the bands smallest first",
            why: "Right. Approximate match assumes the first column is sorted smallest to largest.",
        },
        {
            label: "Excel sorts the table back before it looks anything up",
            why: "Excel never reorders your data for a lookup.",
        },
    ],
    answer: 1,
    explain:
        "Approximate match is the right tool for bands and tiers, as long as the first column is sorted smallest to largest. For a list of codes, use an exact match.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "approximate-match-on-purpose",
    title: "Approximate match on purpose",
    description: "Look up discount tiers and shipping bands.",
    level: "starter",
    minutes: 6,
    icon: "percent",
    access: "pro",
    format: "explore",
    steps: [tiers, shipping, sorted],
});
