import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const quarter = (name: string, total: number) => ({
    name,
    cells: { A1: `${name} sales`, A3: "Total", B3: total },
    formats: { B3: cur },
});

/** A contents sheet that links to one sheet per quarter, and a supplier's price list address. */
const BOOK: SheetSpec = {
    sheets: [
        {
            name: "Contents",
            cells: {
                A1: "Sheet",
                B1: "Link",
                D1: "Supplier",
                E1: "Address",
                A2: "Q1",
                A3: "Q2",
                A4: "Q3",
                A5: "Q4",
                D2: "Price list",
                E2: "https://example.com/prices",
            },
        },
        quarter("Q1", 48200),
        quarter("Q2", 51750),
        quarter("Q3", 46900),
        quarter("Q4", 60300),
    ],
    rows: 6,
    cols: 6,
    widths: { A: 70, B: 110, D: 90, E: 220, F: 110 },
    locked: ["Contents!A1:F1", "Contents!A2:A5", "Contents!D2:E2"],
    headers: ["Contents!A1:F1"],
    start: "B2",
};

const toSheet: GuidedStep = {
    format: "guided",
    title: "Link to a sheet",
    task: "In `B2`, add a link that jumps to cell `A1` on the Q1 sheet and reads **Go to Q1**.",
    concept:
        '`HYPERLINK` takes where to go and the text to show. A `#` at the start of the address means a place in this workbook, so `"#Q1!A1"` is cell `A1` on Q1.',
    start: "B2",
    cells: ["B2"],
    hints: [
        "The address goes first, in quotes, and starts with `#`.",
        'Type `=HYPERLINK("#Q1!A1","Go to Q1")` in `B2`.',
        '`=HYPERLINK("#Q1!A1","Go to Q1")` in `B2`, then Enter.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "B2",
            functions: ["HYPERLINK"],
            messages: {
                function: {
                    lead: "{cell} doesn't use HYPERLINK.",
                    detail: 'Start with `=HYPERLINK(` and give it `"#Q1!A1"` first.',
                },
            },
        },
        {
            kind: "value",
            cells: "B2",
            expect: { formula: '=HYPERLINK("#Q1!A1","Go to Q1")' },
            formula: true,
        },
    ],
    pass: {
        lead: "`B2` reads Go to Q1.",
        detail: "Click it and Excel selects `A1` on Q1.",
    },
    solution: [{ do: "enter", cell: "B2", text: '=HYPERLINK("#Q1!A1","Go to Q1")' }],
};

const fromCells: GuidedStep = {
    format: "guided",
    title: "Build the rest from column A",
    task: "In `B3:B5`, link to each quarter's sheet using its name in column `A`, so `B3` reads **Go to Q2** and jumps to Q2. Write it once and fill down.",
    concept:
        'Both parts of `HYPERLINK` can be built with `&`. `"#"&A3&"!A1"` makes `#Q2!A1` from the name in `A3`, so one formula fills down the list.',
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: "keep",
    start: "B3",
    cells: ["B3", "B4", "B5"],
    hints: [
        'Join `"#"`, the sheet name in `A3` and `"!A1"` with `&`.',
        'Type `=HYPERLINK("#"&A3&"!A1","Go to "&A3)` in `B3`, then fill down.',
        '`=HYPERLINK("#"&A3&"!A1","Go to "&A3)` in `B3`, then select `B3:B5` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "formula",
            cells: "B3:B5",
            functions: ["HYPERLINK"],
            refs: [{ ref: "A3", style: "relative" }],
        },
        {
            kind: "value",
            cells: "B3:B5",
            expect: { formula: '=HYPERLINK("#"&A3&"!A1","Go to "&A3)' },
            formula: true,
        },
    ],
    pass: {
        lead: "Three more links, one per quarter.",
        detail: "Add a fifth sheet and a row for it, fill down once more, and its link is ready.",
    },
    solution: [
        { do: "enter", cell: "B3", text: '=HYPERLINK("#"&A3&"!A1","Go to "&A3)' },
        { do: "select", range: "B3:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const toWeb: GuidedStep = {
    format: "guided",
    title: "Link to a web page",
    task: "In `F2`, link to the address in `E2` and show the text in `D2`, so it reads **Price list**.",
    concept:
        "An address that starts with `https://` opens in the browser. Reading it from a cell means you change the address in one place.",
    sheet: "keep",
    start: "F2",
    cells: ["F2"],
    hints: [
        "Give `HYPERLINK` the cell with the address, then the cell with the text.",
        "Type `=HYPERLINK(E2,D2)` in `F2`.",
        "`=HYPERLINK(E2,D2)` in `F2`, then Enter.",
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            functions: ["HYPERLINK"],
            refs: [
                { ref: "E2", style: "any" },
                { ref: "D2", style: "any" },
            ],
        },
        { kind: "value", cells: "F2", expect: { formula: "=HYPERLINK(E2,D2)" }, formula: true },
    ],
    pass: {
        lead: "`F2` reads Price list.",
        detail: "Insert > Link, or Ctrl+K, makes the same kind of link without a formula.",
    },
    solution: [{ do: "enter", cell: "F2", text: "=HYPERLINK(E2,D2)" }],
};

const rename: ChoiceStep = {
    format: "choice",
    title: "When a sheet is renamed",
    cols: 1,
    task: "Someone renames the Q1 sheet to Jan to Mar.",
    question: "Which kind of link still jumps to the right place?",
    options: [
        {
            label: "A link to a defined name, such as Q1Total",
            why: "The name follows its cells when the sheet is renamed, so the link still finds them.",
        },
        {
            label: 'A link with the sheet written in, such as "#Q1!A1"',
            why: "The address is text, so it still says Q1. Excel can't find that sheet and says the reference isn't valid.",
        },
        {
            label: "Any link made with Insert > Link",
            why: "A link to a cell made with Insert > Link stores the sheet name as text too, so it breaks the same way.",
        },
    ],
    answer: 0,
    explain:
        "Links store addresses as text, and renaming a sheet doesn't update that text. Link to a name when the sheet might be renamed.",
    hints: [
        "Think about which of these Excel updates when a sheet is renamed.",
        "Formulas update on a rename, and so do names. Link addresses are text.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "hyperlinks",
    title: "Hyperlinks",
    description: "Link to other sheets and to web pages, and keep the links working.",
    level: "starter",
    minutes: 6,
    icon: "globe",
    access: "pro",
    format: "guided",
    sheet: BOOK,
    steps: [toSheet, fromCells, toWeb, rename],
});
