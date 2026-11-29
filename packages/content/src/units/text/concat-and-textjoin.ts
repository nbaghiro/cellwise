import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** Address parts in their own columns. Halifax has no region yet. */
const PARTS: Readonly<Record<string, CellInput>> = {
    A1: "Street",
    B1: "City",
    C1: "Region",
    D1: "Postcode",
    E1: "Short address",
    F1: "Full address",
    A2: "12 Oak Street",
    B2: "Vancouver",
    C2: "BC",
    D2: "V5K 0A1",
    A3: "4 Elm Road",
    B3: "Calgary",
    C3: "AB",
    D3: "T2P 1J9",
    A4: "88 Pine Avenue",
    B4: "Halifax",
    D4: "B3H 2Y9",
    A5: "7 Birch Lane",
    B5: "Toronto",
    C5: "ON",
    D5: "M5V 2T6",
    A7: "Cities",
};

const ADDRESSES: SheetSpec = {
    rows: 8,
    cols: 6,
    cells: PARTS,
    formats: { A7: { bold: true } },
    widths: { A: 130, B: 90, C: 70, D: 90, E: 200, F: 300 },
    locked: ["A1:F1", "A2:D5", "A7"],
    headers: ["A1:F1"],
    start: "E2",
};

const short: GuidedStep = {
    format: "guided",
    title: "Join with CONCAT",
    task: "In `E2`, join the street, a comma and a space, and the city with CONCAT. Then fill it down to `E5`.",
    concept:
        '**CONCAT** joins everything you give it, in order, with nothing in between. `CONCAT(A2,", ",B2)` does what `A2&", "&B2` does.',
    keys: [["Fill down", "[[fillDown]]"]],
    start: "E2",
    cells: ["E2", "E3", "E4", "E5"],
    hints: [
        'CONCAT takes three pieces here: the street, `", "` and the city.',
        'Type `=CONCAT(A2,", ",B2)` in `E2`, then fill down.',
        '`=CONCAT(A2,", ",B2)` in `E2`, then select `E2:E5` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "formula",
            cells: "E2:E5",
            functions: ["CONCAT"],
            messages: {
                function: {
                    lead: "{cell} doesn't use CONCAT.",
                    detail: "The result may look right, but this step is about CONCAT. Rewrite it with the function.",
                },
            },
        },
        {
            kind: "value",
            cells: "E2:E5",
            expect: { formula: '=CONCAT(A2,", ",B2)' },
            formula: true,
            changes: [{ set: { B2: "Victoria" }, label: "the city in B2 changed to Victoria" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}, with a comma and one space between the parts.",
                },
            },
        },
    ],
    pass: { lead: "12 Oak Street, Vancouver.", detail: "Four short addresses from one formula." },
    solution: [
        { do: "enter", cell: "E2", text: '=CONCAT(A2,", ",B2)' },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const gap: PredictStep = {
    format: "predict",
    title: "An empty part",
    task: "Halifax has no region yet, so `C4` is empty. Read the formula in `F4` before it runs.",
    sheet: { ...ADDRESSES, start: "F4" },
    question: 'What does `=CONCAT(A4,", ",B4,", ",C4,", ",D4)` show?',
    options: [
        "88 Pine Avenue, Halifax, B3H 2Y9",
        "88 Pine Avenue, Halifax, , B3H 2Y9",
        "88 Pine Avenue, Halifax",
        "#VALUE!",
    ],
    answer: 1,
    reveal: [["F4", '=CONCAT(A4,", ",B4,", ",C4,", ",D4)']],
    explain:
        "CONCAT adds every separator you typed, even round an empty cell, so two commas end up side by side. TEXTJOIN can skip empty cells.",
    solution: [{ do: "press", key: "2" }],
};

const full: GuidedStep = {
    format: "guided",
    title: "Join a range with TEXTJOIN",
    task: "In `F2`, join `A2:D2` with a comma and a space between the parts, skipping empty cells. Then fill it down to `F5`.",
    concept:
        '**TEXTJOIN** takes the separator, then TRUE to skip empty cells, then the cells to join. A whole range counts: `TEXTJOIN(", ",TRUE,A2:D2)`.',
    sheet: { ...ADDRESSES, cells: { ...PARTS, E2: '=CONCAT(A2,", ",B2)' } },
    start: "F2",
    cells: ["F2", "F3", "F4", "F5"],
    hints: [
        'The separator is `", "`, and TRUE tells TEXTJOIN to skip `C4`.',
        'Type `=TEXTJOIN(", ",TRUE,A2:D2)` in `F2`, then fill down.',
        '`=TEXTJOIN(", ",TRUE,A2:D2)` in `F2`, then select `F2:F5` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "formula",
            cells: "F2:F5",
            functions: ["TEXTJOIN"],
            messages: {
                function: {
                    lead: "{cell} doesn't use TEXTJOIN.",
                    detail: "TEXTJOIN puts the separator in for you and can skip the empty region.",
                },
            },
        },
        {
            kind: "value",
            cells: "F2:F5",
            expect: { formula: '=TEXTJOIN(", ",TRUE,A2:D2)' },
            formula: true,
            changes: [{ set: { C4: "NS" }, label: "Halifax's region was filled in as NS" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. If there are two commas together, set the second argument to TRUE.",
                },
            },
        },
    ],
    pass: {
        lead: "88 Pine Avenue, Halifax, B3H 2Y9.",
        detail: "No double comma where the region is missing.",
    },
    solution: [
        { do: "enter", cell: "F2", text: '=TEXTJOIN(", ",TRUE,A2:D2)' },
        { do: "select", range: "F2:F5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const cities: GuidedStep = {
    format: "guided",
    title: "Join a column into one cell",
    task: "In `B7`, list every city in one cell, separated by a comma and a space.",
    concept: "TEXTJOIN works down a column as well as across a row.",
    sheet: "keep",
    start: "B7",
    cells: ["B7"],
    hints: [
        "The cities are in `B2:B5`.",
        'Use TEXTJOIN with `", "` as the separator and `B2:B5` as the range.',
        '`=TEXTJOIN(", ",TRUE,B2:B5)` in `B7`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "B7",
            expect: { formula: '=TEXTJOIN(", ",TRUE,B2:B5)' },
            formula: true,
            changes: [{ set: { B3: "Edmonton" }, label: "Calgary changed to Edmonton" }],
        },
    ],
    pass: {
        lead: "Vancouver, Calgary, Halifax, Toronto.",
        detail: "Add a city to the range and it joins the list.",
    },
    solution: [{ do: "enter", cell: "B7", text: '=TEXTJOIN(", ",TRUE,B2:B5)' }],
};

export default defineExercise({
    slug: "concat-and-textjoin",
    title: "CONCAT and TEXTJOIN",
    description: "Join cells and ranges, with or without a separator.",
    level: "core",
    minutes: 7,
    icon: "merge",
    access: "pro",
    format: "guided",
    sheet: ADDRESSES,
    steps: [short, gap, full, cities],
});
