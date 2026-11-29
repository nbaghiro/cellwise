import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** Notes from a support inbox. Some mention a four-digit order number. */
const NOTES: SheetSpec = {
    rows: 6,
    cols: 3,
    cells: {
        A1: "Note",
        B1: "Has order",
        C1: "Order",
        A2: "Order 4471 shipped on Monday",
        A3: "Customer asked about order 3920",
        A4: "No order number given",
        A5: "Refund for 5088 approved",
    },
    widths: { A: 260, B: 100, C: 90 },
    locked: ["A1:C1", "A2:A5"],
    headers: ["A1:C1"],
    start: "B2",
};

const test: GuidedStep = {
    format: "guided",
    title: "Test for a pattern",
    task: "In `B2`, show TRUE when the note contains four digits in a row and FALSE when it doesn't. Then fill it down to `B5`.",
    concept:
        'A regular expression describes a pattern rather than exact text. `\\d` means any digit and `{4}` means four of them. **REGEXTEST** returns TRUE when the pattern appears: `REGEXTEST(A2,"\\d{4}")`.',
    keys: [["Fill down", "[[fillDown]]"]],
    start: "B2",
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "REGEXTEST takes the text and the pattern, in quotes.",
        'The pattern for four digits is `"\\d{4}"`.',
        '`=REGEXTEST(A2,"\\d{4}")` in `B2`, then select `B2:B5` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: '=REGEXTEST(A2,"\\d{4}")' },
            formula: true,
            changes: [
                {
                    set: { A4: "Order 6102 is late" },
                    label: "the note in A4 changed to Order 6102 is late",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check the pattern is `\\d{4}`, with a backslash before the d.",
                },
            },
        },
    ],
    pass: { lead: "Three notes have an order number.", detail: "The note in row 4 has none." },
    solution: [
        { do: "enter", cell: "B2", text: '=REGEXTEST(A2,"\\d{4}")' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const extract: GuidedStep = {
    format: "guided",
    title: "Pull out the match",
    task: "In `C2`, take the four-digit order number out of the note, or show **None** when there isn't one. Then fill it down to `C5`.",
    concept:
        "**REGEXEXTRACT** returns the first part of the text that matches the pattern. When nothing matches it returns #N/A, so wrap it in IFERROR to show something friendlier.",
    sheet: "keep",
    start: "C2",
    cells: ["C2", "C3", "C4", "C5"],
    hints: [
        "Use the same pattern as before, this time with REGEXEXTRACT.",
        'Wrap it in IFERROR with `"None"` as the second argument.',
        '`=IFERROR(REGEXEXTRACT(A2,"\\d{4}"),"None")` in `C2`, then fill down to `C5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C5",
            expect: { formula: '=IFERROR(REGEXEXTRACT(A2,"\\d{4}"),"None")' },
            formula: true,
            changes: [
                {
                    set: { A3: "Customer asked about order 3977" },
                    label: "the order in A3 changed to 3977",
                },
            ],
            messages: {
                error: {
                    lead: "{cell} shows {value}.",
                    detail: 'Nothing matched in that note. Wrap the formula in IFERROR with `"None"`.',
                },
            },
        },
    ],
    pass: {
        lead: "4471, 3920, None and 5088.",
        detail: "The numbers are text, as with every text function.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=IFERROR(REGEXEXTRACT(A2,"\\d{4}"),"None")' },
        { do: "select", range: "C2:C5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const replace: GuidedStep = {
    format: "guided",
    title: "Replace by pattern",
    task: "The phone numbers in `A` are written in different ways. In `B2`, keep only the digits. Then fill it down to `B5`.",
    concept:
        '**REGEXREPLACE** swaps every match for something else. `\\D` means any character that isn\'t a digit, so replacing it with `""` leaves only the digits.',
    sheet: {
        rows: 6,
        cols: 2,
        cells: {
            A1: "Phone (raw)",
            B1: "Digits",
            A2: "(604) 555-0142",
            A3: "604.555.0187",
            A4: "604 555 0110",
            A5: "+1 604-555-0199",
        },
        widths: { A: 160, B: 140 },
        headers: ["A1:B1"],
        locked: ["A1:A5", "B1"],
        start: "B2",
    },
    start: "B2",
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "REGEXREPLACE takes the text, the pattern and what to put in place of each match.",
        'The pattern is `"\\D"` and the replacement is empty: `""`.',
        '`=REGEXREPLACE(A2,"\\D","")` in `B2`, then fill down to `B5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: '=REGEXREPLACE(A2,"\\D","")' },
            formula: true,
            changes: [
                { set: { A3: "778.555.0123" }, label: "the number in A3 changed to 778.555.0123" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. A capital `\\D` matches what isn't a digit.",
                },
            },
        },
    ],
    pass: {
        lead: "Every number is plain digits.",
        detail: "The last one keeps its country code, so it has 11 digits.",
    },
    solution: [
        { do: "enter", cell: "B2", text: '=REGEXREPLACE(A2,"\\D","")' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "regular-expressions",
    title: "Regular expressions",
    description: "Test, extract and replace text by pattern with the REGEX functions.",
    level: "stretch",
    minutes: 8,
    icon: "scan-search",
    access: "pro",
    format: "guided",
    sheet: NOTES,
    steps: [test, extract, replace],
});
