import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

/** An order with one SKU that isn't in the price list. */
const ORDER: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: {
        A1: "SKU",
        B1: "Item",
        C1: "Price",
        A2: "P-101",
        B2: "Notebook",
        C2: 4.5,
        A3: "P-102",
        B3: "Pens",
        C3: 1.2,
        A4: "P-103",
        B4: "Stapler",
        C4: 8,
        A5: "P-104",
        B5: "Folders",
        C5: 2.75,
        A6: "P-105",
        B6: "Tape",
        C6: 3.1,
        E1: "Order SKU",
        F1: "Price",
        E2: "P-104",
        E3: "P-120",
        E4: "P-105",
        E5: "P-101",
        E6: "Total",
    },
    formats: {
        ...Object.fromEntries(
            ["C2", "C3", "C4", "C5", "C6", "F2", "F3", "F4", "F5", "F6"].map((a) => [a, cur]),
        ),
        E6: { bold: true },
    },
    widths: { B: 96, E: 100, F: 100 },
    locked: ["A1:C6", "E1:F1", "E2:E6"],
    headers: ["A1:C1", "E1:F1"],
    start: "F2",
};

const notListed: GuidedStep = {
    format: "guided",
    title: "Say it isn't listed",
    task: "In `F2:F5`, look up each price with XLOOKUP. Show **Not listed** when the SKU isn't in the price list.",
    concept:
        'XLOOKUP\'s fourth argument is what to show when nothing matches: `=XLOOKUP(E2, $A$2:$A$6, $C$2:$C$6, "Not listed")`. Without it, a missing SKU shows #N/A.',
    keys: [["Fill down", "[[fillDown]]"]],
    start: "F2",
    cells: ["F2", "F3", "F4", "F5"],
    hints: [
        "P-120 isn't in the price list, so its row needs the fourth argument.",
        'Add `"Not listed"` as the fourth argument, lock the ranges with $ and fill down.',
        '`=XLOOKUP(E2, $A$2:$A$6, $C$2:$C$6, "Not listed")` in `F2`, then fill down to `F5`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2",
            functions: ["XLOOKUP"],
            messages: {
                empty: { lead: "`F2` is still empty.", detail: "Type `=XLOOKUP(` to start." },
                function: {
                    lead: "`F2` doesn't use XLOOKUP.",
                    detail: "This step uses XLOOKUP's own not-found argument. IFNA comes next.",
                },
            },
        },
        {
            kind: "value",
            cells: "F2:F5",
            expect: { formula: '=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6,"Not listed")' },
            formula: true,
            changes: [
                {
                    set: { E3: "P-103" },
                    label: "the second SKU changed to P-103, which is listed",
                    tip: "Type the message only as XLOOKUP's fourth argument, so a listed SKU still gets its price.",
                },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: 'Add `"Not listed"` as the fourth argument.',
                },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should show {expected}. Check the message is spelled Not listed and the ranges are locked.",
                },
            },
        },
    ],
    pass: {
        lead: "P-120 says Not listed.",
        detail: "The other three rows still show their prices.",
    },
    solution: [
        { do: "enter", cell: "F2", text: '=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6,"Not listed")' },
        { do: "select", range: "F2:F5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const total: PredictStep = {
    format: "predict",
    title: "Total with a message in it",
    task: "`F6` will add up the prices, with **Not listed** in `F3`.",
    sheet: "keep",
    start: "F6",
    question: "What does `=SUM(F2:F5)` show?",
    options: ["$10.35", "#VALUE!", "#N/A", "$0.00"],
    answer: 0,
    reveal: [["F6", "=SUM(F2:F5)"]],
    explain:
        "SUM skips text, so it adds the three prices: $2.75, $3.10 and $4.50. A #N/A in the column would have made the total #N/A too.",
    solution: [{ do: "press", key: "1" }],
};

const blank: GuidedStep = {
    format: "guided",
    title: "Show nothing instead",
    task: "In `E2:E4`, look up each person's extension with VLOOKUP. Wrap it in IFNA so a name that isn't in the list shows an empty cell.",
    concept:
        'Older workbooks use VLOOKUP, which has no not-found argument. **IFNA** catches its #N/A and shows something else. Two double quotes, `""`, show nothing: `=IFNA(VLOOKUP(D2, $A$2:$B$6, 2, FALSE), "")`.',
    sheet: {
        rows: 7,
        cols: 5,
        cells: {
            A1: "Name",
            B1: "Extension",
            A2: "Amara",
            B2: 214,
            A3: "Jonas",
            B3: 237,
            A4: "Priya",
            B4: 205,
            A5: "Tomás",
            B5: 262,
            A6: "Wen",
            B6: 219,
            D1: "Visitor asks for",
            E1: "Extension",
            D2: "Priya",
            D3: "Marco",
            D4: "Amara",
        },
        widths: { D: 130, E: 100 },
        locked: ["A1:B6", "D1:E1", "D2:D4"],
        headers: ["A1:B1", "D1:E1"],
        start: "E2",
    },
    start: "E2",
    cells: ["E2", "E3", "E4"],
    hints: [
        "Write the VLOOKUP first, then put IFNA round it.",
        'IFNA takes the formula to try, then what to show instead: `""` for nothing.',
        '`=IFNA(VLOOKUP(D2, $A$2:$B$6, 2, FALSE), "")` in `E2`, then fill down to `E4`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "E2:E4",
            functions: ["IFNA", "VLOOKUP"],
            messages: {
                empty: { lead: "{cell} is empty.", detail: "Start with `=IFNA(VLOOKUP(`." },
                function: {
                    lead: "{cell} needs both IFNA and VLOOKUP.",
                    detail: "Put the VLOOKUP inside IFNA.",
                },
            },
        },
        {
            kind: "value",
            cells: "E2:E4",
            expect: { formula: '=IFNA(VLOOKUP(D2,$A$2:$B$6,2,FALSE),"")' },
            formula: true,
            changes: [{ set: { D3: "Wen" }, label: "the second visitor asked for Wen" }],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: 'Wrap the lookup in IFNA, with `""` as the second argument.',
                },
            },
        },
    ],
    pass: {
        lead: "Marco isn't on the list, so `E3` is empty.",
        detail: "An empty result keeps a printed list tidy. When people need to notice the gap, show a message instead.",
    },
    solution: [
        { do: "enter", cell: "E2", text: '=IFNA(VLOOKUP(D2,$A$2:$B$6,2,FALSE),"")' },
        { do: "select", range: "E2:E4" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const which: ChoiceStep = {
    format: "choice",
    title: "IFNA or IFERROR?",
    cols: 1,
    task: "A price column has one #DIV/0! from a broken formula, and the lookups on it sometimes miss.",
    question: "Which wrapper shows a message for missing SKUs but still lets you see the #DIV/0!?",
    options: [
        {
            label: "IFNA",
            why: "Right. IFNA catches only #N/A, the error a lookup gives when nothing matches.",
        },
        {
            label: "IFERROR",
            why: "IFERROR catches every error, so the #DIV/0! would be hidden behind the message too.",
        },
    ],
    answer: 0,
    explain:
        "Catch only the error you expect. A lookup that misses gives #N/A; anything else is a problem worth seeing.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "when-nothing-is-found",
    title: "When nothing is found",
    description: "Say what to show when a lookup misses.",
    level: "core",
    minutes: 6,
    icon: "search-x",
    access: "pro",
    format: "guided",
    sheet: ORDER,
    steps: [notListed, total, blank, which],
});
