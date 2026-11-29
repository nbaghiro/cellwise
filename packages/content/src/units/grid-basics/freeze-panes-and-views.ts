import type { ExamTaskStep } from "@cellwise/exercises/formats/exam-task";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const LAST = 41;

/** Forty members over A1:D41, enough rows that the headers scroll out of view. */
const MEMBERS: SheetSpec = (() => {
    const first = ["Ana", "Ben", "Chen", "Dee", "Eli", "Fay", "Gus", "Hana"];
    const plans = ["Monthly", "Annual", "Student", "Monthly", "Off-peak"];
    const cells: Record<string, CellInput> = {
        A1: "Member",
        B1: "Plan",
        C1: "Joined",
        D1: "Visits",
    };
    for (let r = 2; r <= LAST; r++) {
        const row = String(r);
        cells[`A${row}`] = `${first[r % 8] ?? "Ana"} ${String.fromCharCode(65 + (r % 26))}.`;
        cells[`B${row}`] = plans[r % 5] ?? "Monthly";
        cells[`C${row}`] = 2019 + (r % 7);
        cells[`D${row}`] = 4 + ((r * 13) % 60);
    }
    return {
        cells,
        rows: LAST,
        cols: 4,
        widths: { A: 110, B: 90, C: 80, D: 80 },
        locked: [`A1:D${String(LAST)}`],
        headers: ["A1:D1"],
        start: "A2",
    };
})();

const freeze: ExamTaskStep = {
    format: "exam-task",
    title: "Keep the headers in view",
    objective: "1.4 Customize options and views",
    task: "Freeze the top row, then scroll down: the headers should stay at the top.",
    concept:
        "Freeze Top Row on the View tab keeps row 1 on screen however far you scroll, so you always know which column is which.",
    tabs: ["View", "Home"],
    start: "A2",
    checks: [
        {
            kind: "freeze",
            rows: 1,
            cols: 0,
            messages: {
                mismatch: {
                    lead: "The top row isn't frozen.",
                    detail: "Open the View tab and choose Freeze top row.",
                },
            },
        },
    ],
    pass: {
        lead: "Row 1 stays in view.",
        detail: "Scroll to row 41 and the headers are still there.",
    },
    hints: [
        "This is on the View tab.",
        "Open View and choose Freeze top row.",
        "View, then Freeze top row.",
    ],
    solution: [{ do: "click", testid: "ribbon-action", attr: "data-value", value: "freeze" }],
};

const both: PredictStep = {
    format: "predict",
    title: "Freeze a row and a column",
    task: "You want row 1 and column A to stay in view, so names and headers are always visible. Freeze Panes freezes around the active cell.",
    sheet: "keep",
    start: "A2",
    question: "Which cell do you select before choosing Freeze Panes?",
    options: ["A1", "A2", "B1", "B2"],
    answer: 3,
    explain:
        "Freeze Panes freezes the rows above the active cell and the columns to its left. With `B2` selected, that's row 1 and column A. `A2` would freeze only row 1, and `B1` only column A.",
    solution: [{ do: "press", key: "4" }],
};

const split: PredictStep = {
    format: "predict",
    title: "Split the window",
    task: "View, then Split divides the sheet into panes at the active cell.",
    sheet: "keep",
    start: "A20",
    question: "What does Split let you do that Freeze Panes doesn't?",
    options: [
        "Scroll each pane on its own, to compare row 3 with row 40",
        "Lock the cells in one pane against editing",
        "Print each pane on its own page",
        "Hide the rows between the panes",
    ],
    answer: 0,
    explain:
        "Each pane of a split scrolls separately, so two distant parts of the same sheet can sit side by side. Frozen panes don't scroll at all. Click Split again to remove it.",
    solution: [{ do: "press", key: "1" }],
};

const layout: PredictStep = {
    format: "predict",
    title: "Pick the view",
    task: "The sheet will be printed for the front desk, and you want to type a header at the top of each page.",
    sheet: "keep",
    start: "A2",
    question:
        "Which view shows the pages as they'll print and lets you click into the header to type?",
    options: ["Normal", "Page Layout", "Page Break Preview", "Full Screen"],
    answer: 1,
    explain:
        "Page Layout view draws each page with its margins, header and footer, and you can type straight into them. Page Break Preview shows where pages split but not the headers. Normal is the view for everyday work.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "freeze-panes-and-views",
    title: "Freeze panes and views",
    description: "Keep the headers in view while you scroll.",
    level: "stretch",
    minutes: 5,
    icon: "snowflake",
    access: "free",
    format: "exam-task",
    sheet: MEMBERS,
    steps: [freeze, both, split, layout],
});
