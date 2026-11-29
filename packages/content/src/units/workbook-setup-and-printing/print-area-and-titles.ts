import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const ROWS = 40;
const REGIONS = ["North", "South", "East", "West"];

/** Forty orders in A to D, with working notes in F that shouldn't print. */
const ORDERS: SheetSpec = {
    rows: ROWS + 2,
    cols: 6,
    cells: {
        A1: "Order",
        B1: "Region",
        C1: "Rep",
        D1: "Amount",
        F1: "Working notes",
        F2: "Check SO-1044 with Ben",
        F3: "West target is 9000",
        ...Object.fromEntries(
            Array.from({ length: ROWS }, (_, i): [string, CellInput][] => {
                const r = String(i + 2);
                return [
                    [`A${r}`, `SO-${String(1041 + i)}`],
                    [`B${r}`, REGIONS[i % 4] ?? ""],
                    [`C${r}`, ["Ana", "Ben", "Chen", "Dee", "Eli"][i % 5] ?? ""],
                    [`D${r}`, 180 + ((i * 37) % 23) * 55],
                ];
            }).flat(),
        ),
    },
    formats: Object.fromEntries(Array.from({ length: ROWS }, (_, i) => [`D${String(i + 2)}`, cur])),
    widths: { A: 90, D: 100, F: 220 },
    headers: ["A1:D1", "F1"],
    start: "A1",
};

const LAST = `D${String(ROWS + 1)}`;

const area: GuidedStep = {
    format: "guided",
    title: "Set the print area",
    task: `Make \`A1:${LAST}\` the print area, so the working notes in column \`F\` stay off the page.`,
    concept:
        "Excel keeps the print area as a name called Print_Area. Page Layout > Print Area > Set Print Area makes it from the selection, and so does typing Print_Area in the Name Box.",
    start: "A1",
    hints: [
        `Select \`A1:${LAST}\`, the orders and their headings, first.`,
        "With the range selected, click the Name Box and type `Print_Area`.",
        `Select \`A1:${LAST}\`, click the Name Box, type \`Print_Area\` and press Enter.`,
    ],
    checks: [
        {
            kind: "name",
            name: "Print_Area",
            refersTo: `A1:${LAST}`,
            messages: {
                missing: {
                    lead: "There's no print area yet.",
                    detail: `Select \`A1:${LAST}\` and name it Print_Area in the Name Box.`,
                },
                mismatch: {
                    lead: "The print area covers {have}.",
                    detail: `It should be \`A1:${LAST}\`: the headings and every order, without the notes.`,
                },
            },
        },
    ],
    pass: {
        lead: `Only \`A1:${LAST}\` will print.`,
        detail: "Page Layout > Print Area > Clear Print Area goes back to printing everything.",
    },
    solution: [
        { do: "select", range: `A1:${LAST}` },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "Print_Area" },
        { do: "press", key: "Enter" },
    ],
};

const pageTwo: PredictStep = {
    format: "predict",
    title: "The top of page 2",
    task: "At this size the orders run to two pages, and page 2 starts at row 31.",
    sheet: "keep",
    question: "With no other settings, what's at the top of page 2?",
    options: ["The headings from row 1", "Row 31, with no headings", "A blank row, then row 31"],
    answer: 1,
    explain:
        "Excel prints each row once, so the headings appear only on page 1. A reader of page 2 sees amounts with nothing to say which column is which.",
    hints: [
        "Think about how many times row 1 is printed.",
        "Excel won't repeat a row unless you ask it to.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const titles: ChoiceStep = {
    format: "choice",
    title: "Repeat the headings",
    cols: 2,
    task: "In Page Layout > Print Titles, the box Rows to repeat at top takes a reference to whole rows.",
    question: "What goes in the box to print row 1 at the top of every page?",
    options: [
        {
            label: "$1:$1",
            why: "That's row 1 as whole rows, which is what the box expects. Clicking the row number fills it in.",
        },
        {
            label: "$A:$A",
            why: "That's column A. It belongs in Columns to repeat at left, for a sheet that runs across pages.",
        },
        {
            label: "$A$1:$D$1",
            why: "Print titles repeat whole rows, so Excel asks for rows rather than a range of cells.",
        },
        {
            label: "Row 1",
            why: "The box needs a reference, not words. Click row 1's number and Excel writes $1:$1.",
        },
    ],
    answer: 0,
    explain:
        "With `$1:$1` in Rows to repeat at top, every page starts with the headings. `$1:$2` would repeat two rows, such as a title and its headings.",
    hints: [
        "The box takes whole rows, written with dollar signs.",
        "Row 1 on its own is written as a range from row 1 to row 1.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "print-area-and-titles",
    title: "Print area and titles",
    description: "Print only the part that matters, with headings on every page.",
    level: "core",
    minutes: 6,
    icon: "frame",
    access: "pro",
    format: "guided",
    sheet: ORDERS,
    steps: [area, pageTwo, titles],
});
