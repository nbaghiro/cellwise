import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { R, tableCells } from "./orders";

const pct = { number: "percent" } as const;

/** Discounts a sales team has given, and the most they may give without a manager. */
const DISCOUNTS: SheetSpec = {
    rows: 8,
    cols: 7,
    cells: {
        ...tableCells(
            ["Customer", "Discount", "Check"],
            [
                ["Harbour Café", 0.05],
                ["Pine Dental", 0.2],
                ["Northside Gym", 0.1],
                ["Lark Books", 0.15],
                ["Quay Florist", 0.3],
                ["Mill Bakery", 0.12],
            ],
        ),
        F1: "Approval over",
        G1: 0.15,
    },
    formats: { ...Object.fromEntries([2, 3, 4, 5, 6, 7].map((r) => [`B${R(r)}`, pct])), G1: pct },
    widths: { A: 120, B: 80, C: 130, F: 110, G: 60 },
    headers: ["A1:C1", "F1"],
    locked: ["A1:C1", "A2:B7", "F1:G1"],
    start: "C2",
};

const style: ChoiceStep = {
    format: "choice",
    title: "Pick the alert style",
    cols: 1,
    task: "Discounts above 15% are allowed, but only after someone stops to think about it. You're setting the Error Alert tab of the rule on column `B`.",
    question: "Which style fits?",
    options: [
        {
            label: "Warning: it asks whether to continue, and Yes keeps the entry",
            why: "The person has to confirm, and the discount still goes in when it's meant.",
        },
        {
            label: "Stop: it refuses the entry",
            why: "Stop never lets an entry outside the rule in, and these discounts are allowed.",
        },
        {
            label: "Information: it shows a note, and OK keeps the entry",
            why: "Information keeps the entry with one click, so it's easy to skip past without reading.",
        },
    ],
    answer: 0,
    explain:
        "Warning asks Continue? with Yes, No and Cancel. Stop only offers Retry and Cancel. Information shows a message with OK, which keeps the entry.",
    hints: [
        "The entry has to be possible, but not without a decision.",
        "One style asks a yes or no question.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const information: PredictStep = {
    format: "predict",
    title: "An Information alert",
    task: "Suppose the rule on column `B` allows decimals from 0% to 15% with the **Information** style. Someone types 30% in `B6` and clicks OK on the message.",
    sheet: DISCOUNTS,
    question: "What does `B6` hold afterwards?",
    options: ["30%", "15%", "Nothing", "What it held before"],
    answer: 0,
    explain:
        "Information only tells the person. OK keeps 30%, and Cancel would put back what was there before. Add an Input Message on the same dialog too, so the limit shows as soon as the cell is selected.",
    solution: [{ do: "press", key: "1" }],
};

const flag: GuidedStep = {
    format: "guided",
    title: "Flag what needs approval",
    task: "A Warning lets large discounts through, so the manager needs a list. In `C2:C7`, show **Approve** when the discount is over the limit in `G1`, and leave the cell empty otherwise.",
    concept:
        'Two quote marks with nothing between them, `""`, return empty text. Read the limit from `$G$1` so changing it updates every row.',
    keys: [
        ["Cycle $ on a reference", "[[cycleRef]]"],
        ["Fill down", "[[fillDown]]"],
    ],
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6", "C7"],
    hints: [
        "Use IF: is `B2` greater than the limit?",
        '`=IF(B2>$G$1,"Approve","")`. Lock `G1` so every row reads it.',
        '`=IF(B2>$G$1,"Approve","")` in `C2`, then select `C2:C7` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "formula",
            cells: "C2:C7",
            functions: ["IF"],
            noNumbers: [0.15],
            refs: [{ ref: "G1", style: "absolute" }],
            messages: {
                constant: {
                    lead: "{cell} has 0.15 typed into the formula.",
                    detail: "Read the limit from `$G$1`, so the list follows it when it changes.",
                },
            },
        },
        {
            kind: "value",
            cells: "C2:C7",
            expect: { formula: '=IF(B2>$G$1,"Approve","")' },
            formula: true,
            changes: [{ set: { G1: 0.1 }, label: "the limit in G1 changed to 10%" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Exactly 15% is allowed. Only discounts greater than `G1` need approval.",
                },
            },
        },
    ],
    pass: {
        lead: "Pine Dental and Quay Florist need approval.",
        detail: "Lark Books is exactly 15%, so it's within the limit.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=IF(B2>$G$1,"Approve","")' },
        { do: "select", range: "C2:C7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "input-messages-and-alerts",
    title: "Input messages and alerts",
    description: "Tell people what to enter, and choose how firmly to refuse.",
    level: "core",
    minutes: 6,
    icon: "info",
    access: "pro",
    format: "guided",
    sheet: DISCOUNTS,
    steps: [style, information, flag],
});
