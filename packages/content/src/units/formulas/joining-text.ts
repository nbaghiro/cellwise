import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const rows = [2, 3, 4, 5];

const STAFF: SheetSpec = {
    rows: 6,
    cols: 7,
    cells: {
        A1: "First",
        B1: "Last",
        C1: "Hours",
        D1: "Pay",
        E1: "Name",
        F1: "Hours note",
        G1: "Pay note",
        A2: "Maya",
        B2: "Chen",
        C2: 32,
        D2: 704,
        A3: "Tomás",
        B3: "Reyes",
        C3: 18.5,
        D3: 407,
        A4: "Grace",
        B4: "Okafor",
        C4: 40,
        D4: 960,
        A5: "Liam",
        B5: "Byrne",
        C5: 25,
        D5: 550,
    },
    formats: Object.fromEntries(rows.map((r) => [`D${String(r)}`, cur])),
    widths: { E: 130, F: 190, G: 220 },
    locked: ["A1:G1", "A2:D5"],
    headers: ["A1:G1"],
    start: "E2",
};

const fullName: GuidedStep = {
    format: "guided",
    title: "Join first and last names",
    task: "In `E2`, join the first name, a space and the last name. Then fill it down to `E5`.",
    concept:
        'The **&** operator joins values into one piece of text. Text you type goes in double quotes, so a space is `" "`: `=A2&" "&B2`.',
    keys: [["Fill down", "[[fillDown]]"]],
    start: "E2",
    cells: ["E2", "E3", "E4", "E5"],
    hints: [
        "Join three things: the first name, a space in quotes and the last name.",
        'Type `=A2&" "&B2` in `E2`, then fill down.',
        '`=A2&" "&B2` in `E2`, then select `E2:E5` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:E5",
            expect: { formula: '=A2&" "&B2' },
            formula: true,
            changes: [{ set: { A2: "Mei" }, label: "the first name in A2 changed to Mei" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}, with one space between the names.",
                },
            },
        },
    ],
    pass: {
        lead: "Four full names.",
        detail: "Change a first name in column `A` and the full name follows it.",
    },
    solution: [
        { do: "enter", cell: "E2", text: '=A2&" "&B2' },
        { do: "select", range: "E2:E5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const hoursNote: GuidedStep = {
    format: "guided",
    title: "Write a sentence with a number",
    task: "In `F2`, write a note such as **Maya worked 32 hours**. Then fill it down to `F5`.",
    concept:
        "A number joins as its digits, so `C2` adds 32 to the text. Put the spaces inside the quoted words so they don't run together.",
    sheet: "keep",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5"],
    hints: [
        'Join the first name, the words `" worked "`, the hours and `" hours"`.',
        'Mind the spaces: `" worked "` has one on each side, and `" hours"` starts with one.',
        '`=A2&" worked "&C2&" hours"` in `F2`, then fill down to `F5`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:F5",
            expect: { formula: '=A2&" worked "&C2&" hours"' },
            formula: true,
            changes: [{ set: { C2: 36 }, label: "Maya's hours changed to 36" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}. Check the spaces inside the quotes.",
                },
            },
        },
    ],
    pass: {
        lead: "Tomás worked 18.5 hours.",
        detail: "The number came through as it is stored, decimals and all.",
    },
    solution: [
        { do: "enter", cell: "F2", text: '=A2&" worked "&C2&" hours"' },
        { do: "select", range: "F2:F5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const payNote: GuidedStep = {
    format: "guided",
    title: "Keep the money format",
    task: "In `G2`, write a note such as **Maya is paid $704.00**. Then fill it down to `G5`.",
    concept:
        'Joining drops the cell\'s number format, so `D2` would come through as 704. **TEXT** turns a number into text in the format you give it: `TEXT(D2,"$#,##0.00")` gives $704.00.',
    sheet: "keep",
    start: "G2",
    cells: ["G2", "G3", "G4", "G5"],
    hints: [
        "Wrap `D2` in TEXT so the dollar sign and the cents come through.",
        'The format code for dollars and cents is `"$#,##0.00"`.',
        '`=A2&" is paid "&TEXT(D2,"$#,##0.00")` in `G2`, then fill down to `G5`.',
    ],
    checks: [
        {
            kind: "formula",
            cells: "G2:G5",
            functions: ["TEXT"],
            messages: {
                function: {
                    lead: "{cell} doesn't use TEXT.",
                    detail: "Without it the pay shows as a plain number. Wrap `D2` in TEXT.",
                },
            },
        },
        {
            kind: "value",
            cells: "G2:G5",
            expect: { formula: '=A2&" is paid "&TEXT(D2,"$#,##0.00")' },
            formula: true,
            changes: [{ set: { D2: 1250 }, label: "Maya's pay changed to $1,250.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should read {expected}.",
                },
            },
        },
    ],
    pass: {
        lead: "Grace is paid $960.00.",
        detail: "TEXT kept the dollar sign and the cents that a plain join would drop.",
    },
    solution: [
        { do: "enter", cell: "G2", text: '=A2&" is paid "&TEXT(D2,"$#,##0.00")' },
        { do: "select", range: "G2:G5" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "joining-text",
    title: "Joining text",
    description: "The & operator and readable labels.",
    level: "starter",
    minutes: 6,
    icon: "link",
    access: "pro",
    format: "guided",
    sheet: STAFF,
    steps: [fullName, hoursNote, payNote],
});
