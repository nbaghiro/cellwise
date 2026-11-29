import type { ExploreStep } from "@cellwise/exercises/formats/explore";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { formatCells, rowsFrom, spillMessages } from "./spill";

const cur = { number: "currency" } as const;

const weeks: ExploreStep = {
    format: "explore",
    title: "Watch a formula spill",
    task: "You save the same amount each week. Drag the number of weeks and watch the rows under `A5` and `B5`.",
    concept:
        "`A5` holds `=SEQUENCE(B1)`, which returns one number per week. `B5` holds `=A5#*B2`: the savings for every week in that list.",
    sheet: {
        rows: 12,
        cols: 3,
        cells: {
            A1: "Weeks",
            B1: 4,
            A2: "Each week",
            B2: 25,
            A4: "Week",
            B4: "Saved",
            A5: "=SEQUENCE(B1)",
            B5: "=A5#*B2",
        },
        formats: { B2: cur, ...formatCells(["B"], rowsFrom(5, 11), cur) },
        widths: { A: 100, B: 100 },
        headers: ["A4:B4"],
        locked: ["A1:B11"],
        start: "B1",
    },
    input: { cell: "B1", min: 1, max: 7, label: "Weeks" },
    watch: {
        cells: ["B5", "B6", "B7", "B8", "B9", "B10", "B11"],
        names: ["1", "2", "3", "4", "5", "6", "7"],
        label: "Saved by the end of each week",
        format: cur,
        max: 175,
    },
    question:
        "Only `A5` and `B5` hold formulas. What happens to the cells below them as you move the slider?",
    options: [
        "Nothing: each formula fills one cell",
        "They fill and clear to match the number of weeks",
        "Excel copies the formulas down to row 11",
        "They show #SPILL! after week 4",
    ],
    answer: 1,
    explain:
        "`SEQUENCE(B1)` returns as many numbers as there are weeks, and Excel spills them into the cells below `A5`. `B5` works on that whole list, so it grows and shrinks with it.",
    miss: "Move the slider from 1 to 7 and count the rows that fill in.",
    hints: [
        "Count how many rows fill in as the number of weeks changes.",
        "At 2 weeks two rows fill in. At 7 weeks, seven do. Nobody typed in those cells.",
    ],
    solution: [
        { do: "click", testid: "fmt-explore-slider" },
        { do: "press", key: "ArrowLeft" },
        { do: "press", key: "ArrowRight" },
        { do: "press", key: "ArrowRight" },
        { do: "click", testid: "fmt-explore-option", attr: "data-option", value: "1" },
    ],
};

const ORDER: SheetSpec = {
    rows: 8,
    cols: 7,
    cells: {
        A1: "Item",
        B1: "Price",
        C1: "Qty",
        D1: "Total",
        E1: "With tax",
        F1: "Tax rate",
        G1: 0.08,
        A2: "Notebook",
        B2: 4.5,
        C2: 12,
        A3: "Pens",
        B3: 1.2,
        C3: 40,
        A4: "Stapler",
        B4: 8,
        C4: 3,
        A5: "Folders",
        B5: 2.75,
        C5: 20,
        A6: "Tape",
        B6: 3.1,
        C6: 6,
    },
    formats: { ...formatCells(["B", "D", "E"], rowsFrom(2, 6), cur), G1: { number: "percent" } },
    widths: { A: 100, E: 100, F: 80 },
    headers: ["A1:F1"],
    locked: ["A1:G1", "A2:C6"],
    start: "D2",
};

const totals: GuidedStep = {
    format: "guided",
    title: "One formula for every row",
    task: "In `D2`, write one formula that multiplies every price by its quantity. Don't fill it down.",
    concept:
        "A formula that works on ranges returns one result per row. `=B2:B6*C2:C6` gives five totals, and Excel spills them into `D2:D6`.",
    sheet: ORDER,
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6"],
    hints: [
        "Use the whole Price and Qty ranges instead of single cells.",
        "Multiply `B2:B6` by `C2:C6`.",
        "`=B2:B6*C2:C6` in `D2`.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "D2",
            refs: [
                { ref: "B2:B6", style: "relative" },
                { ref: "C2:C6", style: "relative" },
            ],
            messages: {
                reference: {
                    lead: "`D2` doesn't multiply the whole ranges.",
                    detail: "Use `B2:B6` and `C2:C6`, so one formula covers every row.",
                },
            },
        },
        {
            kind: "value",
            cells: "D2:D6",
            expect: { formula: "=B2*C2" },
            formula: true,
            changes: [{ set: { B4: 10 }, label: "the stapler's price changed to $10.00" }],
            messages: spillMessages("D2"),
        },
    ],
    pass: {
        lead: "Five totals from one formula.",
        detail: "Only `D2` holds a formula. The cells below show its results.",
    },
    solution: [{ do: "enter", cell: "D2", text: "=B2:B6*C2:C6" }],
};

const tax: GuidedStep = {
    format: "guided",
    title: "Tax without the $",
    task: "In `E2`, add tax to every total with one formula. The rate is in `G1`.",
    concept:
        "Nothing gets copied, so no reference can slide. `=D2:D6*(1+G1)` reads `G1` for every row without any $ signs.",
    sheet: "keep",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6"],
    hints: [
        "Multiply the range of totals by 1 plus the rate.",
        "Use `D2:D6` and `(1+G1)`.",
        "`=D2:D6*(1+G1)` in `E2`.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "E2",
            banned: [
                {
                    pattern: "^[^:#]*$",
                    message: {
                        lead: "`E2` reads one total.",
                        detail: "Use the range `D2:D6` so one formula covers every row.",
                    },
                },
            ],
        },
        {
            kind: "value",
            cells: "E2:E6",
            expect: { formula: "=D2*(1+$G$1)" },
            formula: true,
            changes: [{ set: { G1: 0.1 }, label: "the tax rate changed to 10%" }],
            messages: spillMessages("E2"),
        },
    ],
    pass: {
        lead: "Every row has its tax, and `G1` needed no $.",
        detail: "Change the rate in `G1` and all five follow it.",
    },
    solution: [{ do: "enter", cell: "E2", text: "=D2:D6*(1+G1)" }],
};

export default defineExercise({
    slug: "spilling",
    title: "Spilling",
    description: "One formula fills many cells.",
    level: "starter",
    minutes: 5,
    icon: "waves",
    access: "free",
    format: "explore",
    steps: [weeks, totals, tax],
});
