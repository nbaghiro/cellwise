import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const delimiter: ChoiceStep = {
    format: "choice",
    title: "Pick the delimiter",
    cols: 2,
    task: "A supplier sends `orders.csv`. The first two lines read `Order;Postcode;Amount` and `SO-1041;02134;1.250,40`.",
    question: "In Data > From Text/CSV, which delimiter splits these lines into columns?",
    options: [
        {
            label: "Comma",
            why: "The comma here is the decimal mark inside the amount. Splitting on it would cut 1.250,40 in two.",
        },
        {
            label: "Semicolon",
            why: "Each field ends with a semicolon, so this gives Order, Postcode and Amount.",
        },
        {
            label: "Tab",
            why: "There are no tabs in these lines, so everything would land in one column.",
        },
        {
            label: "Space",
            why: "There are no spaces between the fields, so nothing would split.",
        },
    ],
    answer: 1,
    explain:
        "Files from places that write decimals with a comma usually separate fields with semicolons. The import preview shows the split before anything loads, so check it there.",
    hints: [
        "Look at what sits between Order, Postcode and Amount.",
        "One of the commas in the second line is part of a number.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const POSTCODES: SheetSpec = {
    rows: 7,
    cols: 3,
    cells: {
        A1: "Order",
        B1: "Postcode",
        C1: "Postcode (fixed)",
        A2: "SO-1041",
        B2: 2134,
        A3: "SO-1042",
        B3: 2139,
        A4: "SO-1043",
        B4: 10001,
        A5: "SO-1044",
        B5: 7030,
        A6: "SO-1045",
        B6: 94110,
    },
    widths: { A: 90, B: 90, C: 130 },
    locked: ["A1:C1", "A2:B6"],
    headers: ["A1:C1"],
    start: "C2",
};

const zeros: GuidedStep = {
    format: "guided",
    title: "Put the zeros back",
    task: "Someone opened the file by double-clicking it, and postcodes such as 02134 lost their first zero. In `C2:C6`, show each postcode as five digits. Write it once and fill down.",
    concept:
        'When Excel opens a CSV directly, it reads 02134 as the number 2134, and a number has no leading zero. `TEXT` with the format `"00000"` pads it back to five digits, as text.',
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: POSTCODES,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6"],
    hints: [
        "`TEXT` turns a number into text in a format you give it.",
        'Type `=TEXT(B2,"00000")` in `C2`, then fill down.',
        '`=TEXT(B2,"00000")` in `C2`, then select `C2:C6` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: { formula: '=TEXT(B2,"00000")' },
            formula: true,
            changes: [{ set: { B2: 2210 }, label: "the first postcode changed to 2210" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: 'It should read {expected}. Use the format `"00000"`, five zeros in quotes.',
                },
            },
        },
    ],
    pass: {
        lead: "`C2` reads 02134 again.",
        detail: "Next time, set the column to Text in the import preview and the zeros are never lost.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=TEXT(B2,"00000")' },
        { do: "select", range: "C2:C6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const AMOUNTS: SheetSpec = {
    rows: 7,
    cols: 3,
    cells: {
        A1: "Order",
        B1: "Amount (as read)",
        C1: "Amount",
        A2: "SO-1041",
        B2: "1.250,40",
        A3: "SO-1042",
        B3: "86,15",
        A4: "SO-1043",
        B4: "2.004,00",
        A5: "SO-1044",
        B5: "312,90",
        A6: "SO-1045",
        B6: "4.780,25",
    },
    widths: { A: 90, B: 130, C: 100 },
    locked: ["A1:C1", "A2:B6"],
    headers: ["A1:C1"],
    start: "C2",
};

const amounts: GuidedStep = {
    format: "guided",
    title: "Turn the amounts into numbers",
    task: "The amounts came in as text, because they use a comma for decimals and a full stop for thousands. In `C2:C6`, turn each one into a number.",
    concept:
        '`NUMBERVALUE` reads text as a number using the separators you name: `=NUMBERVALUE(B2,",",".")` takes the comma as the decimal mark and the full stop as the thousands mark.',
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: AMOUNTS,
    start: "C2",
    cells: ["C2", "C3", "C4", "C5", "C6"],
    hints: [
        "`NUMBERVALUE` takes the text, then the decimal mark, then the thousands mark.",
        'Type `=NUMBERVALUE(B2,",",".")` in `C2`, then fill down.',
        '`=NUMBERVALUE(B2,",",".")` in `C2`, then select `C2:C6` and press [[fillDown]].',
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C6",
            expect: { formula: '=NUMBERVALUE(B2,",",".")' },
            formula: true,
            changes: [{ set: { B2: "2.000,50" }, label: "the first amount changed to 2.000,50" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. Check the decimal mark comes before the thousands mark.",
                },
            },
        },
    ],
    pass: {
        lead: "`C2` is 1250.4, a number you can add up.",
        detail: "Text amounts sit on the left of a cell and SUM skips them. Numbers sit on the right.",
    },
    solution: [
        { do: "enter", cell: "C2", text: '=NUMBERVALUE(B2,",",".")' },
        { do: "select", range: "C2:C6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const nextMonth: ChoiceStep = {
    format: "choice",
    title: "Get it right next month",
    cols: 1,
    task: "Next month's file arrives with the same columns.",
    question: "Which way brings in the postcodes and amounts right, without fixing them again?",
    options: [
        {
            label: "Data > From Text/CSV, then Transform Data: set Postcode to Text and Amount to a decimal number using the file's locale",
            why: "The query keeps those steps. Refresh on the Data tab runs them on the new file.",
        },
        {
            label: "Double-click the file and fix the columns with formulas again",
            why: "It works, but you redo the fixes every month, and the zeros are lost before you start.",
        },
        {
            label: "Rename the file from .csv to .xlsx before opening it",
            why: "Renaming doesn't change what's inside. Excel warns that the format and the extension don't match.",
        },
    ],
    answer: 0,
    explain:
        "In Power Query, Change Type > Using Locale reads 1.250,40 the way the supplier wrote it. The query is saved with the workbook, so next month is one Refresh.",
    hints: [
        "Look for the answer that saves the fixes with the workbook.",
        "Power Query records each step and can run them again.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "open-a-text-or-csv-file",
    title: "Open a text or CSV file",
    description: "Bring in a CSV so postcodes and amounts arrive as they should.",
    level: "starter",
    minutes: 6,
    icon: "file-down",
    access: "free",
    format: "guided",
    steps: [delimiter, zeros, amounts, nextMonth],
});
