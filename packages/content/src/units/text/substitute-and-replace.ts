import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const R = (row: number) => String(row);

/** A raw column in A and an answer column in B. */
function pair(header: readonly [string, string], raw: readonly string[], width = 190): SheetSpec {
    const cells: Record<string, string> = { A1: header[0], B1: header[1] };
    raw.forEach((text, i) => (cells[`A${R(i + 2)}`] = text));
    return {
        rows: raw.length + 2,
        cols: 2,
        cells,
        widths: { A: width, B: width },
        headers: ["A1:B1"],
        locked: [`A1:A${R(raw.length + 1)}`, "B1"],
        start: "B2",
    };
}

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

const phones: ChallengeStep = {
    format: "challenge",
    title: "Dots to hyphens",
    task: "The phone numbers in `A` use dots. In `B2:B5`, write them with hyphens instead, such as 604-555-0142.",
    concept:
        '**SUBSTITUTE** swaps every copy of one piece of text for another: `SUBSTITUTE(A2,".","-")`.',
    sheet: pair(
        ["Phone (raw)", "Phone"],
        ["604.555.0142", "403.555.0187", "902.555.0110", "416.555.0199"],
    ),
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "You want to swap every dot for a hyphen, wherever it is.",
        "SUBSTITUTE takes the text, what to find and what to put in its place.",
        '`=SUBSTITUTE(A2,".","-")` in `B2`, filled down to `B5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: '=SUBSTITUTE(A2,".","-")' },
            formula: true,
            changes: [
                { set: { A2: "778.555.0123" }, label: "the number in A2 changed to 778.555.0123" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}, with a hyphen where each dot was.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: ['=SUBSTITUTE(A2,".","-")', '=REGEXREPLACE(A2,"\\.","-")'],
    solution: [
        { do: "enter", cell: "B2", text: '=SUBSTITUTE(A2,".","-")' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const cards: ChallengeStep = {
    format: "challenge",
    title: "Hide the card numbers",
    task: "In `B2:B5`, hide all but the last four digits of each card, such as `**** **** **** 4444`.",
    concept:
        "**REPLACE** swaps characters by position: it takes the text, the start, how many characters to remove and what to put in.",
    sheet: pair(
        ["Card", "Shown as"],
        [
            "4111 2222 3333 4444",
            "5500 1234 5678 9012",
            "3400 0000 1111 2222",
            "6011 9876 5432 1098",
        ],
        210,
    ),
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "The first 15 characters, spaces included, need to become stars and spaces.",
        'REPLACE from position 1 for 15 characters with `"**** **** **** "`.',
        '`=REPLACE(A2,1,15,"**** **** **** ")` in `B2`, filled down to `B5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: '=REPLACE(A2,1,15,"**** **** **** ")' },
            formula: true,
            changes: [
                {
                    set: { A2: "4000 1111 2222 3456" },
                    label: "the card in A2 changed to one ending 3456",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Count the space before the last four digits.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=REPLACE(A2,1,15,"**** **** **** ")',
        '="**** **** **** "&RIGHT(A2,4)',
        '=CONCAT("**** **** **** ",RIGHT(A2,4))',
    ],
    solution: [
        { do: "enter", cell: "B2", text: '=REPLACE(A2,1,15,"**** **** **** ")' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const firstOnly: ChallengeStep = {
    format: "challenge",
    title: "Only the first one",
    task: "Product names use ` - ` between the item and its details. In `B2:B5`, change only the first ` - ` to `: `, such as **Desk: Oak - Large**.",
    concept:
        "SUBSTITUTE takes a fourth argument: which copy to change. `1` changes the first and leaves the rest.",
    sheet: pair(
        ["Product (raw)", "Product"],
        ["Desk - Oak - Large", "Chair - Black - Mesh", "Lamp - Brass", "Shelf - Pine - 4 tier"],
    ),
    cells: ["B2", "B3", "B4", "B5"],
    hints: [
        "Without the fourth argument SUBSTITUTE changes every ` - `.",
        'The fourth argument is the instance to change: `SUBSTITUTE(A2," - ",": ",1)`.',
        '`=SUBSTITUTE(A2," - ",": ",1)` in `B2`, filled down to `B5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "B2:B5",
            expect: { formula: '=SUBSTITUTE(A2," - ",": ",1)' },
            formula: true,
            changes: [
                {
                    set: { A3: "Chair - Red - Fabric" },
                    label: "the product in A3 changed to Chair - Red - Fabric",
                },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Change the first ` - ` and keep the others.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        '=SUBSTITUTE(A2," - ",": ",1)',
        '=TEXTBEFORE(A2," - ")&": "&TEXTAFTER(A2," - ")',
        '=REPLACE(A2,FIND(" - ",A2),3,": ")',
    ],
    solution: [
        { do: "enter", cell: "B2", text: '=SUBSTITUTE(A2," - ",": ",1)' },
        { do: "select", range: "B2:B5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "substitute-and-replace",
    title: "SUBSTITUTE and REPLACE",
    description: "Swap text by what it says or by where it sits.",
    level: "core",
    minutes: 7,
    icon: "arrow-left-right",
    access: "pro",
    format: "challenge",
    steps: [phones, cards, firstOnly],
});
