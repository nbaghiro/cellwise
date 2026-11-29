import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const R = (i: number) => String(i + 2);

const CODES = ["HD-01", "HD-02-L", "CP-03", "HD-04", "SK-05"];
const PRODUCTS = ["Grey hoodie", "Grey hoodie, large", "Navy cap", "Grey zip hoodie", "Grey socks"];
const CITIES = ["Nairobi", "NA", "Nashville", "NA", "Lisbon"];
const BATCHES = ["2025-Q3", "2026-Q1", "2025-Q4", "2026-Q1", "2025-Q2"];

const STOCK: SheetSpec = {
    rows: 7,
    cols: 4,
    cells: {
        A1: "Code",
        B1: "Product",
        C1: "Supplier city",
        D1: "Batch",
        ...Object.fromEntries(CODES.map((v, i) => [`A${R(i)}`, v])),
        ...Object.fromEntries(PRODUCTS.map((v, i) => [`B${R(i)}`, v])),
        ...Object.fromEntries(CITIES.map((v, i) => [`C${R(i)}`, v])),
        ...Object.fromEntries(BATCHES.map((v, i) => [`D${R(i)}`, v])),
    },
    widths: { A: 90, B: 170, C: 120, D: 90 },
    locked: ["A1:D1", "A2:A6"],
    headers: ["A1:D1"],
    start: "B2",
};

const RENAMED = PRODUCTS.map((p) => p.replace("Grey", "Graphite"));

const enterAll = (column: string, values: readonly string[], from: readonly string[]) =>
    values.flatMap((text, i) =>
        text === from[i] ? [] : [{ do: "enter" as const, cell: `${column}${R(i)}`, text }],
    );

const replace: GuidedStep = {
    format: "guided",
    title: "Replace a word everywhere",
    task: "The supplier renamed the colour **Grey** to **Graphite**. Change it in every product name in column `B`.",
    concept:
        "Ctrl+H opens Find and Replace. Type what to find and what to put instead, then Replace All changes every match at once. Select the column first to keep the change inside it.",
    keys: [["Find and Replace", "Ctrl+H"]],
    start: "B2",
    cells: ["B2", "B3", "B5", "B6"],
    hints: [
        "Four of the five names need the same change.",
        "Select column `B`, press Ctrl+H, find `Grey`, replace with `Graphite`, then Replace All.",
        "`B2:B6` should read Graphite hoodie, Graphite hoodie, large, Navy cap, Graphite zip hoodie and Graphite socks.",
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B6",
            expect: RENAMED,
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Four names changed, and Navy cap left alone." },
    solution: enterAll("B", RENAMED, PRODUCTS),
};

const CITY_FIXED = CITIES.map((c) => (c === "NA" ? "Unknown" : c));

const whole: GuidedStep = {
    format: "guided",
    title: "Match the whole cell",
    task: "In column `C`, **NA** means nobody filled it in. Replace each cell that is exactly NA with **Unknown**, and leave Nairobi and Nashville as they are.",
    concept:
        "Find and Replace matches part of a cell unless you tick **Match entire cell contents** under Options. Without it, NA also matches the start of Nairobi and Nashville.",
    keys: [
        ["Find and Replace", "Ctrl+H"],
        ["Show the options", "Options >>"],
    ],
    sheet: "keep",
    start: "C2",
    cells: ["C3", "C5"],
    hints: [
        "A plain replace would turn Nairobi into Unknownirobi.",
        "In Find and Replace, open Options and tick Match entire cell contents.",
        "`C3` and `C5` should read Unknown. The other cities stay the same.",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: CITY_FIXED,
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Tick Match entire cell contents so only cells that are exactly NA change.",
                },
            },
        },
    ],
    pass: { lead: "Two blanks marked, two cities kept." },
    solution: enterAll("C", CITY_FIXED, CITIES),
};

const wildcard: PredictStep = {
    format: "predict",
    title: "Read a wildcard",
    task: "In Find, `?` stands for any one character and `*` for any number of characters. Look at the codes in column `A`.",
    sheet: "keep",
    start: "A2",
    question:
        "You search `A2:A6` for `HD-0?` with Match entire cell contents ticked. How many cells does it find? Type the number.",
    answer: 2,
    explain:
        "`?` matches exactly one character, so `HD-0?` finds HD-01 and HD-04. HD-02-L doesn't count: Match entire cell contents is ticked, and the cell carries on after the 2. `HD-0*` would find all three.",
    solution: [{ do: "type", text: "2" }],
};

const OLD = BATCHES.map((b) => (b.startsWith("2025") ? "Old stock" : b));

const star: GuidedStep = {
    format: "guided",
    title: "Replace with a wildcard",
    task: "Every batch from 2025 is now old stock. In column `D`, replace each 2025 batch with **Old stock** in one go.",
    concept:
        "Find `2025*` with Match entire cell contents ticked matches any cell that starts with 2025, whatever follows. Replace All then writes the same text into each of them.",
    keys: [["Find and Replace", "Ctrl+H"]],
    sheet: "keep",
    start: "D2",
    cells: ["D2", "D4", "D6"],
    hints: [
        "The three 2025 batches end differently, so a wildcard covers them all.",
        "Find `2025*`, replace with `Old stock`, tick Match entire cell contents, then Replace All.",
        "`D2`, `D4` and `D6` should read Old stock. The 2026 batches stay the same.",
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D6",
            expect: OLD,
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Only batches that start with 2025 change.",
                },
            },
        },
    ],
    pass: { lead: "Three batches marked as old stock." },
    solution: enterAll("D", OLD, BATCHES),
};

export default defineExercise({
    slug: "find-and-replace",
    title: "Find and Replace",
    description: "Change every match at once, with wildcards and whole-cell matching.",
    level: "core",
    minutes: 6,
    icon: "search",
    access: "free",
    format: "guided",
    sheet: STOCK,
    steps: [replace, whole, wildcard, star],
});
