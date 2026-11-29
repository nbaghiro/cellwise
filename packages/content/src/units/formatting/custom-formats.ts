import type { SheetSpec } from "@cellwise/exercises";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

/** A value in B2 and, once revealed, how a format code shows it in C2. */
const codeSheet = (label: string, value: number, code: string): SheetSpec => ({
    rows: 3,
    cols: 3,
    cells: { A1: "Item", B1: "Value", C1: `'${code}`, A2: label, B2: value },
    widths: { A: 110, B: 100, C: 150 },
    headers: ["A1:C1"],
    start: "C2",
});

/** TEXT applies a format code the same way a cell's format does, so the reveal can show it. */
const shown = (code: string): [string, string] => ["C2", `=TEXT(B2,"${code.replace(/"/g, '""')}")`];

const MILLIONS = '#,##0.0,,"M"';

const millions: PredictStep = {
    format: "predict",
    title: "Show millions",
    task: `\`B2\` holds 1250000. \`C2\` will show it through the custom format \`${MILLIONS}\`.`,
    concept:
        "A custom format is a code typed in Format Cells > Number > Custom. Each comma at the end divides what you see by 1,000, and text in quotes is shown as it is.",
    sheet: codeSheet("Revenue", 1250000, MILLIONS),
    question: "What does `C2` show?",
    options: ["1.2M", "1.3M", "1,250,000M", "1.25M"],
    answer: 1,
    reveal: [shown(MILLIONS)],
    explain:
        "Two commas divide by a million, giving 1.25, and `0.0` keeps one decimal place, so it rounds to 1.3. The cell still holds 1250000, so formulas use the full value.",
    solution: [{ do: "press", key: "2" }],
};

const HIDE_ZERO = "0;-0;;@";

const sections: PredictStep = {
    format: "predict",
    title: "Hide zeros",
    task: `\`B2\` holds 0. \`C2\` will show it through \`${HIDE_ZERO}\`.`,
    concept:
        "A code can have up to four sections split by semicolons: positive numbers, negative numbers, zero and text, in that order.",
    sheet: codeSheet("Returns", 0, HIDE_ZERO),
    question: "What does `C2` show?",
    options: ["0", "-0", "Nothing", "@"],
    answer: 2,
    reveal: [shown(HIDE_ZERO)],
    explain:
        "The third section is for zero, and it's empty, so a zero shows as a blank cell. `@` in the fourth section shows text as it was typed. The cell still holds 0.",
    solution: [{ do: "press", key: "3" }],
};

const negatives: ChoiceStep = {
    format: "choice",
    title: "Colour negatives",
    cols: 1,
    task: "A profit column should show losses in red and in brackets, such as **(45)** for -45, with thousands separators on every number.",
    question: "Which custom format does that?",
    options: [
        {
            label: "#,##0;[Red](#,##0)",
            why: "The first section covers positive numbers and the second covers negatives, in red and in brackets.",
        },
        {
            label: "[Red]#,##0",
            why: "With one section the code applies to every number, so profits turn red too, and losses keep their minus sign.",
        },
        {
            label: "#,##0;(#,##0)",
            why: "That gives the brackets but no colour. A colour goes in square brackets at the start of a section.",
        },
        {
            label: "(#,##0);[Red]#,##0",
            why: "The sections are the wrong way round: profits would get brackets and losses would show in red without them.",
        },
    ],
    answer: 0,
    explain:
        "The first section is for positive numbers and the second for negatives. `[Red]` at the start of a section colours it, and the brackets replace the minus sign.",
    hints: [
        "Positive numbers come first and negatives second.",
        "The colour goes in square brackets at the start of the negative section.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const PROFIT_CODE = "#,##0;[Red](#,##0)";

const PROFITS: SheetSpec = {
    rows: 6,
    cols: 2,
    cells: {
        A1: "Month",
        B1: "Profit",
        A2: "Jan",
        B2: 12400,
        A3: "Feb",
        B3: -3150,
        A4: "Mar",
        B4: 8020,
        A5: "Apr",
        B5: -45,
        A6: "May",
        B6: 15700,
    },
    widths: { A: 90, B: 110 },
    headers: ["A1:B1"],
    locked: ["A1:A6", "B1"],
    start: "B2",
};

const writeCode: FormatStep = {
    format: "format",
    title: "Type the code",
    task: `Give \`B2:B6\` the custom format \`${PROFIT_CODE}\`, so losses show in brackets.`,
    sheet: PROFITS,
    compare: "B2:B6",
    target: Object.fromEntries(
        [2, 3, 4, 5, 6].map((r) => [`B${String(r)}`, { code: PROFIT_CODE }]),
    ),
    keys: [["Custom format", "Home, Custom format"]],
    hints: [
        "Select `B2:B6`, then choose Custom format on the Home tab.",
        `Type \`${PROFIT_CODE}\` in the Type box and choose OK.`,
    ],
    checks: [{ kind: "format", cells: "B2:B6", code: PROFIT_CODE }],
    pass: {
        lead: "Losses read (3,150) and (45).",
        detail: "The cells still hold -3150 and -45, so totals are right.",
    },
    solution: [
        { do: "select", range: "B2:B6" },
        { do: "click", testid: "ribbon-action", attr: "data-value", value: "fmtcode" },
        { do: "click", testid: "format-code-input" },
        { do: "type", text: PROFIT_CODE },
        { do: "click", testid: "format-code-ok" },
    ],
};

const ZEROS = "000";

const leadingZeros: PredictStep = {
    format: "predict",
    title: "Keep leading zeros",
    task: `Locker numbers are always three digits. \`B2\` holds 7, and \`C2\` will show it through \`${ZEROS}\`.`,
    sheet: codeSheet("Locker", 7, ZEROS),
    question: "What does `C2` show?",
    options: ["7", "007", "700", "000"],
    answer: 1,
    reveal: [shown(ZEROS)],
    explain:
        "Each `0` is a digit that always shows, padded with zeros when the number is shorter. The cell still holds 7, so it sorts and adds as a number.",
    solution: [{ do: "press", key: "2" }],
};

const units: ChoiceStep = {
    format: "choice",
    title: "Units on a number",
    cols: 1,
    task: 'Two people record parcel weights. One types **1200 kg** into each cell. The other types 1200 and gives the cells the format `#,##0 "kg"`, so they show **1,200 kg**.',
    question: "Whose column can SUM add up?",
    options: [
        {
            label: "The one with the custom format",
            why: "Those cells hold numbers. The format adds the unit only to what you see.",
        },
        {
            label: "The one typed as 1200 kg",
            why: "Typing the unit makes the cell text, and SUM skips text.",
        },
        {
            label: "Both of them",
            why: "Only one column holds numbers. The other holds text that looks like a number.",
        },
    ],
    answer: 0,
    explain:
        "Put units in the format, not the cell. The value stays a number, so SUM, sorting and charts all work.",
    hints: [
        "Think about what each cell holds, not what it shows.",
        "A cell with letters typed into it holds text.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "custom-formats",
    title: "Custom formats",
    description: "Show 1.2M, hide zeros and colour negatives.",
    level: "starter",
    minutes: 6,
    icon: "code",
    access: "free",
    format: "predict",
    steps: [millions, sections, negatives, writeCode, leadingZeros, units],
});
