import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const R = (row: number) => String(row);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SALES = [8200, 7900, 9100, 9600, 10400, 11800, 12500, 12100, 10900, 9800, 9300, 13200];

/** A year of monthly sales, with a few cells to the right for the formulas to read. */
const YEAR: SheetSpec = {
    rows: 14,
    cols: 5,
    cells: {
        A1: "Month",
        B1: "Sales",
        ...Object.fromEntries(MONTHS.map((m, i) => [`A${R(i + 2)}`, m])),
        ...Object.fromEntries(SALES.map((v, i) => [`B${R(i + 2)}`, v])),
        D1: "Quarter",
        E1: 3,
        D2: "Season",
        D4: "Row",
        E4: 5,
        D5: "Value",
        D7: "Last 3 months",
        E7: "=SUM(OFFSET(B2,9,0,3,1))",
    },
    formats: {
        ...Object.fromEntries(SALES.map((_, i) => [`B${R(i + 2)}`, cur])),
        E5: cur,
        E7: cur,
    },
    widths: { D: 110, E: 100 },
    headers: ["A1:B1", "D1:D7"],
    locked: ["A1:B13", "D1:D7", "E1", "E4"],
    start: "E2",
};

const choose: PredictStep = {
    format: "predict",
    title: "CHOOSE picks from a list",
    task: "CHOOSE takes a number and a list of values, and returns the value at that position.",
    start: "E2",
    question:
        '`E2` will hold `=CHOOSE(E1, "Winter", "Spring", "Summer", "Autumn")`. What does it show?',
    options: ["Spring", "Summer", "Autumn", "#VALUE!"],
    answer: 1,
    reveal: [["E2", '=CHOOSE(E1,"Winter","Spring","Summer","Autumn")']],
    explain:
        "`E1` holds 3, so CHOOSE returns the third value in its list, Summer. It suits a short, fixed list. For anything longer, a lookup table is easier to change.",
    solution: [{ do: "press", key: "2" }],
};

const offset: PredictStep = {
    format: "predict",
    title: "OFFSET moves from a starting cell",
    task: "`E7` holds `=SUM(OFFSET(B2, 9, 0, 3, 1))`. OFFSET starts at `B2`, moves 9 rows down and 0 across, and returns a range 3 rows tall and 1 column wide.",
    sheet: "keep",
    start: "E7",
    question: "Which months does `E7` add up?",
    options: ["Jan to Mar", "Oct to Dec", "Sep to Nov", "Nov and Dec"],
    answer: 1,
    explain:
        "9 rows down from `B2` is `B11`, October. Three rows from there is `B11:B13`, October to December, so `E7` shows $32,300.00.",
    solution: [{ do: "press", key: "2" }],
};

const indirect: PredictStep = {
    format: "predict",
    title: "INDIRECT reads an address from text",
    task: 'INDIRECT turns text into a reference. `"B"&E4` joins B with the number in `E4`.',
    sheet: "keep",
    start: "E5",
    question: '`E5` will hold `=INDIRECT("B"&E4)`. What does it show? Type the number.',
    answer: 9600,
    answerFormat: cur,
    reveal: [["E5", '=INDIRECT("B"&E4)']],
    explain:
        "`E4` holds 5, so the text is B5 and INDIRECT returns what's in `B5`: April's $9,600.00. Because the address is text, Excel can't see which cell it reads until it works it out.",
    solution: [{ do: "type", text: "9600" }],
};

const slow: ChoiceStep = {
    format: "choice",
    title: "Why they slow a workbook",
    cols: 1,
    task: "OFFSET and INDIRECT are volatile. CHOOSE and INDEX are not.",
    question: "Why can a workbook full of OFFSET and INDIRECT become slow?",
    options: [
        {
            label: "They recalculate after every change anywhere in the workbook, along with every formula that depends on them",
            why: "Right. Excel can't tell which cells they read until it runs them, so it runs them every time.",
        },
        {
            label: "They read every cell on the sheet each time they run",
            why: "They only read the cells they point at. The cost is how often they run.",
        },
        {
            label: "They only work with manual calculation turned on",
            why: "They work in automatic calculation. Some people switch to manual because of them, which is a sign of the problem.",
        },
    ],
    answer: 0,
    explain:
        "A normal formula recalculates only when a cell it reads changes. A volatile one recalculates after any edit, so thousands of them make every keystroke slower.",
    solution: [{ do: "press", key: "1" }],
};

const rewrite: GuidedStep = {
    format: "guided",
    title: "Write it without OFFSET",
    task: "Rewrite `E7` so it still adds up October to December, without OFFSET or INDIRECT.",
    concept:
        "When the range doesn't need to move, a plain range does the job and only recalculates when its cells change: `=SUM(B11:B13)`. When it does need to move, INDEX can return a range without being volatile.",
    sheet: "keep",
    start: "E7",
    cells: ["E7"],
    hints: [
        "Which three cells does the OFFSET end up reading?",
        "October to December are `B11:B13`.",
        "`=SUM(B11:B13)`",
    ],
    checks: [
        {
            kind: "formula",
            cells: "E7",
            avoid: ["OFFSET", "INDIRECT"],
            messages: {
                empty: { lead: "`E7` is empty.", detail: "Write a SUM of the last three months." },
                avoid: {
                    lead: "`E7` still uses {fn}.",
                    detail: "Replace it with the range it ends up reading.",
                },
            },
        },
        {
            kind: "value",
            cells: "E7",
            expect: { formula: "=SUM(B11:B13)" },
            formula: true,
            changes: [{ set: { B13: 14000 }, label: "December's sales changed to $14,000.00" }],
            messages: {
                wrong: {
                    lead: "`E7` shows {value}.",
                    detail: "It should add October to December, `B11:B13`.",
                },
            },
        },
    ],
    pass: { lead: "Same total, $32,300.00.", detail: "And it's no longer volatile." },
    solution: [{ do: "enter", cell: "E7", text: "=SUM(B11:B13)" }],
};

export default defineExercise({
    slug: "choose-offset-and-indirect",
    title: "CHOOSE, OFFSET and INDIRECT",
    description: "What they do, and why volatile ones slow a workbook.",
    level: "stretch",
    minutes: 7,
    icon: "file-symlink",
    access: "pro",
    format: "predict",
    sheet: YEAR,
    steps: [choose, offset, indirect, slow, rewrite],
});
