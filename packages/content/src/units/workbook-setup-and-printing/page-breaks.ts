import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const REGIONS = ["North", "South", "East"];
const PER_REGION = 6;

/** Six orders for each of three regions, one after another. */
const BY_REGION: SheetSpec = {
    rows: REGIONS.length * PER_REGION + 2,
    cols: 4,
    cells: {
        A1: "Region",
        B1: "Order",
        C1: "Rep",
        D1: "Amount",
        ...Object.fromEntries(
            Array.from({ length: REGIONS.length * PER_REGION }, (_, i): [string, CellInput][] => {
                const r = String(i + 2);
                return [
                    [`A${r}`, REGIONS[Math.floor(i / PER_REGION)] ?? ""],
                    [`B${r}`, `SO-${String(1041 + i)}`],
                    [`C${r}`, ["Ana", "Ben", "Chen", "Dee"][i % 4] ?? ""],
                    [`D${r}`, 240 + ((i * 41) % 17) * 65],
                ];
            }).flat(),
        ),
    },
    formats: Object.fromEntries(
        Array.from({ length: REGIONS.length * PER_REGION }, (_, i) => [`D${String(i + 2)}`, cur]),
    ),
    widths: { A: 80, B: 90, D: 100 },
    headers: ["A1:D1"],
    start: "A8",
};

const where: PredictStep = {
    format: "predict",
    title: "Start South on a new page",
    task: "North's orders are in rows 2 to 7 and South's start in row 8. You'll use Page Layout > Breaks > Insert Page Break.",
    sheet: BY_REGION,
    question:
        "Which cell do you select first, so South starts page 2 and the columns stay together?",
    options: ["A8", "B8", "A7"],
    answer: 0,
    explain:
        "Excel puts the break above the selected row and to the left of the selected column. In column A there's nothing to the left, so `A8` gives one break, above row 8. `B8` would also split column A from the rest.",
    hints: [
        "The break goes above the selected row.",
        "Selecting outside column A adds a second break to the left of that column.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const lines: ChoiceStep = {
    format: "choice",
    title: "Read Page Break Preview",
    cols: 1,
    task: "In View > Page Break Preview, the sheet shows blue lines between pages. Some are dashed and some are solid.",
    question: "What does a solid line mean?",
    options: [
        {
            label: "A break you inserted or dragged",
            why: "Manual breaks are solid. Excel keeps them where you put them.",
        },
        {
            label: "A break Excel placed because the page is full",
            why: "Those are the dashed ones. They move as rows, margins or scaling change.",
        },
        {
            label: "A page that will print blank",
            why: "Blank pages don't get a line of their own. Cells outside the print area are greyed out instead.",
        },
    ],
    answer: 0,
    explain:
        "Drag a dashed line and it turns solid, because it's now a manual break. Drag a manual break out of the print area to remove it.",
    hints: [
        "Two kinds of break: ones Excel adds and ones you add.",
        "Dashed lines move by themselves as the page fills.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const reset: ChoiceStep = {
    format: "choice",
    title: "Start again",
    cols: 1,
    task: "The sheet has five manual breaks from last quarter's layout, and none of them are right any more.",
    question: "What removes every manual break at once and leaves Excel's own?",
    options: [
        {
            label: "Page Layout > Breaks > Reset All Page Breaks",
            why: "It clears every manual break on the sheet. Excel then places its own as the pages fill.",
        },
        {
            label: "Page Layout > Breaks > Remove Page Break",
            why: "That removes one break, next to the selected cell. You'd need it five times.",
        },
        {
            label: "Page Layout > Print Area > Clear Print Area",
            why: "That clears the print area. Manual breaks stay where they are.",
        },
    ],
    answer: 0,
    explain:
        "Reset All Page Breaks works on the active sheet. Excel's automatic breaks come back wherever the page is full.",
    hints: ["You want all of them, not one.", "Look for the command that resets."],
    solution: [{ do: "press", key: "1" }],
};

const fitWins: PredictStep = {
    format: "predict",
    title: "Breaks and fit to page",
    task: "This sheet is set to Fit to 1 page wide by 1 page tall. Then someone inserts a page break above row 8.",
    sheet: BY_REGION,
    question: "How many pages print? Type the number.",
    answer: 1,
    explain:
        "When Fit to is set to a number of pages, Excel ignores manual breaks. Set Height to Automatic and the break above row 8 starts a new page again.",
    hints: ["One setting asks for a fixed number of pages.", "Fit to wins over manual breaks."],
    solution: [{ do: "type", text: "1" }],
};

export default defineExercise({
    slug: "page-breaks",
    title: "Page breaks",
    description: "Choose where each page starts, and know which settings move the breaks.",
    level: "core",
    minutes: 6,
    icon: "rows-2",
    access: "pro",
    format: "choice",
    steps: [where, lines, reset, fitWins],
});
