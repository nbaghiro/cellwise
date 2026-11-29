import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { Expected, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/**
 * What each cell of a spilled split should hold, in reading order. Each formula is written for
 * the range's first cell and shifted to its own, so a source such as `$A2` follows the row. With
 * `perRow`, every row splits its own source; otherwise one source spills down all the rows.
 */
function splitCells(
    source: string,
    delims: string,
    rows: number,
    cols: number,
    perRow: boolean,
): Expected[] {
    return Array.from({ length: rows * cols }, (_, i) => {
        const row = perRow ? 1 : Math.floor(i / cols) + 1;
        const col = (i % cols) + 1;
        return { formula: `=INDEX(TEXTSPLIT(${source},${delims}),${String(row)},${String(col)})` };
    });
}

/** Staff records with three fields in one cell. */
const STAFF: SheetSpec = {
    rows: 6,
    cols: 4,
    cells: {
        A1: "Record",
        B1: "Name",
        C1: "Role",
        D1: "City",
        A2: "Maya Chen, Designer, Lisbon",
        A3: "Tomás Reyes, Analyst, Madrid",
        A4: "Grace Okafor, Engineer, Lagos",
        A5: "Liam Byrne, Sales lead, Dublin",
    },
    widths: { A: 250, B: 120, C: 110, D: 90 },
    locked: ["A1:D1", "A2:A5"],
    headers: ["A1:D1"],
    start: "B2",
};

const columns: GuidedStep = {
    format: "guided",
    title: "Split into columns",
    task: 'In `B2`, split the record at each `", "` so the name, role and city land in `B2:D2`. Then fill it down to `B5`.',
    concept:
        "**TEXTSPLIT** cuts text at a delimiter and spills the pieces into the cells to its right. You write one formula and it fills three cells.",
    keys: [["Fill down", "[[fillDown]]"]],
    start: "B2",
    cells: ["B2", "C2", "D2", "B3", "C3", "D3", "B4", "C4", "D4", "B5", "C5", "D5"],
    hints: [
        'The delimiter is a comma followed by a space: `", "`.',
        'Type `=TEXTSPLIT(A2,", ")` in `B2`. It spills into `C2` and `D2` by itself.',
        '`=TEXTSPLIT(A2,", ")` in `B2`, then select `B2:B5` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:D5",
            expect: splitCells("$A2", '", "', 4, 3, true),
            formula: true,
            changes: [
                {
                    set: { A3: "Tomás Reyes, Lead analyst, Seville" },
                    label: "the record in A3 changed to Tomás Reyes, Lead analyst, Seville",
                },
            ],
            messages: {
                empty: {
                    lead: "{cell} is empty.",
                    detail: "Write TEXTSPLIT in column `B` and let it spill. Fill it down for the other rows.",
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: 'It should read {expected}. If there\'s a space in front, split at `", "` rather than `","`.',
                },
            },
        },
    ],
    pass: {
        lead: "Twelve cells from four formulas.",
        detail: "Change a record in column `A` and its row follows.",
    },
    solution: [
        { do: "enter", cell: "B2", text: '=TEXTSPLIT(A2,", ")' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const blocked: PredictStep = {
    format: "predict",
    title: "Something in the way",
    task: "Someone typed a note in `C2`. Read the formula in `B2` before it runs.",
    sheet: {
        ...STAFF,
        cells: { ...STAFF.cells, C2: "Check role" },
        start: "B2",
    },
    question: 'What does `=TEXTSPLIT(A2,", ")` show in `B2`?',
    options: ["Maya Chen", "#SPILL!", "#VALUE!", "Maya Chen, Designer, Lisbon"],
    answer: 1,
    reveal: [["B2", '=TEXTSPLIT(A2,", ")']],
    explain:
        "A spilling formula needs every cell it would fill to be empty. `C2` holds a note, so nothing spills and `B2` shows #SPILL!. Clear `C2` and the pieces appear.",
    solution: [{ do: "press", key: "2" }],
};

const ORDER = "Oat milk, 3; Bagels, 12; Coffee beans, 2; Napkins, 500";

const rows: GuidedStep = {
    format: "guided",
    title: "Split into rows and columns",
    task: 'The order in `A2` lists items separated by `"; "`, each with its quantity after `", "`. In `C2`, split it into one row per item, with the item and quantity side by side.',
    concept:
        'TEXTSPLIT takes a second delimiter for rows. `TEXTSPLIT(A2,", ","; ")` starts a new row at each `"; "` and a new column at each `", "`.',
    sheet: {
        rows: 7,
        cols: 4,
        cells: { A1: "Order", C1: "Item", D1: "Qty", A2: ORDER },
        widths: { A: 220, B: 24, C: 120, D: 70 },
        locked: ["A1:D1", "A2"],
        headers: ["A1", "C1:D1"],
        start: "C2",
    },
    start: "C2",
    cells: ["C2", "D2", "C3", "D3", "C4", "D4", "C5", "D5"],
    hints: [
        "The column delimiter comes first, then the row delimiter.",
        'Columns split at `", "` and rows at `"; "`.',
        '`=TEXTSPLIT(A2,", ","; ")` in `C2`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:D5",
            expect: splitCells("$A$2", '", ","; "', 4, 2, false),
            formula: true,
            changes: [
                {
                    set: { A2: "Tea, 4; Bagels, 6; Coffee beans, 1; Cups, 250" },
                    label: "the order changed to Tea, 4; Bagels, 6; Coffee beans, 1; Cups, 250",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Check that the column delimiter comes before the row delimiter.",
                },
            },
        },
    ],
    pass: {
        lead: "Four items, one row each.",
        detail: "The quantities are text, because TEXTSPLIT always returns text. Wrap it in VALUE before you add them up.",
    },
    solution: [{ do: "enter", cell: "C2", text: '=TEXTSPLIT(A2,", ","; ")' }],
};

export default defineExercise({
    slug: "textsplit",
    title: "TEXTSPLIT",
    description: "Split one cell into columns, rows or both.",
    level: "stretch",
    minutes: 7,
    icon: "split",
    access: "pro",
    format: "guided",
    sheet: STAFF,
    steps: [columns, blocked, rows],
});
