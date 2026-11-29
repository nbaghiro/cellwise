import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (row: number) => String(row);
const rows = [2, 3, 4, 5, 6];

const STAFF: SheetSpec = {
    rows: 7,
    cols: 9,
    cells: {
        A1: "Name",
        B1: "Born",
        C1: "Started",
        D1: "Age",
        E1: "Tenure",
        F1: "Service",
        H1: "As of",
        I1: "2026-11-20",
        A2: "Amara",
        B2: "1991-11-21",
        C2: "2019-03-04",
        A3: "Bilal",
        B3: "1984-02-29",
        C3: "2023-11-20",
        A4: "Chloé",
        B4: "1999-07-15",
        C4: "2024-09-02",
        A5: "Dmitri",
        B5: "1976-11-20",
        C5: "2008-01-14",
        A6: "Esi",
        B6: "2002-12-05",
        C6: "2026-06-01",
    },
    formats: {
        ...Object.fromEntries(["B", "C"].flatMap((c) => rows.map((r) => [c + R(r), date]))),
        I1: date,
    },
    widths: { B: 110, C: 110, F: 150, I: 110 },
    locked: ["A1:F1", "A2:C6", "H1:I1"],
    headers: ["A1:F1", "H1"],
    start: "D2",
};

const age: ChallengeStep = {
    format: "challenge",
    title: "Age in whole years",
    task: "In `D2:D6`, work out each person's age in whole years on the date in `I1`.",
    concept:
        '**DATEDIF** counts whole units between two dates: `=DATEDIF(B2,$I$1,"Y")` gives complete years. In your own sheets, `TODAY()` can take the place of `$I$1`.',
    start: "D2",
    cells: ["D2", "D3", "D4", "D5", "D6"],
    hints: [
        "Dividing the days by 365 goes wrong near birthdays. Count whole years instead.",
        'DATEDIF takes a start date, an end date and a unit: `"Y"` for years.',
        '`=DATEDIF(B2,$I$1,"Y")` in `D2`, filled down to `D6`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "D2:D6",
            expect: { formula: '=DATEDIF(B2,$I$1,"Y")' },
            formula: true,
            changes: [
                { set: { I1: "2026-11-21" }, label: "the date in I1 moved to Amara's birthday" },
                { set: { B4: "1999-11-20" }, label: "Chloé's birthday changed to 20 November" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. A year only counts once the birthday has passed.",
                },
            },
        },
    ],
    pass: {
        lead: "Amara is 34 until tomorrow. Dmitri turns 50 today.",
        detail: "Whole years only change on the birthday itself.",
    },
    solutions: [
        '=DATEDIF(B2,$I$1,"Y")',
        "=INT(YEARFRAC(B2,$I$1,1))",
        "=YEAR($I$1)-YEAR(B2)-(DATE(YEAR($I$1),MONTH(B2),DAY(B2))>$I$1)",
    ],
    solution: [
        { do: "enter", cell: "D2", text: '=DATEDIF(B2,$I$1,"Y")' },
        { do: "select", range: "D2:D6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const tenure: ChallengeStep = {
    format: "challenge",
    title: "Tenure as a decimal",
    task: "The pay review needs tenure in years with a decimal, such as 2.5. In `E2:E6`, work out each person's tenure on the date in `I1`.",
    concept:
        "**YEARFRAC** returns the years between two dates as a decimal. Round it with ROUND if you only want one place.",
    sheet: "keep",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6"],
    hints: [
        "The start date is in column C and the end date is `$I$1`.",
        "YEARFRAC takes a start date and an end date.",
        "`=YEARFRAC(C2,$I$1)` in `E2`, filled down to `E6`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "E2:E6",
            expect: { formula: "=YEARFRAC(C2,$I$1)" },
            formula: true,
            tolerance: 0.051,
            changes: [
                { set: { I1: "2027-05-20" }, label: "the date in I1 moved to 20 May 2027" },
                { set: { C3: "2021-05-20" }, label: "Bilal's start moved to 20 May 2021" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be about {expected}. Check the start date comes from column C.",
                },
            },
        },
    ],
    pass: {
        lead: "Dmitri has 18.9 years. Bilal has exactly 3.",
        detail: "Rounded to one place or not, both pass.",
    },
    solutions: [
        "=YEARFRAC(C2,$I$1)",
        "=ROUND(YEARFRAC(C2,$I$1),1)",
        "=YEARFRAC(C2,$I$1,1)",
        "=($I$1-C2)/365.25",
    ],
    solution: [
        { do: "enter", cell: "E2", text: "=YEARFRAC(C2,$I$1)" },
        { do: "select", range: "E2:E6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const service: ChallengeStep = {
    format: "challenge",
    title: "Years and months",
    task: "Long-service cards read like **7 yrs 8 mths**. In `F2:F6`, write that text for each person, on the date in `I1`.",
    concept:
        'DATEDIF has units for the parts: `"Y"` for whole years and `"YM"` for the months left over after them. Join them with `&`.',
    sheet: "keep",
    start: "F2",
    cells: ["F2", "F3", "F4", "F5", "F6"],
    hints: [
        "Use DATEDIF twice: once for years, once for the months left over.",
        'Join the parts and the words with `&`: `DATEDIF(C2,$I$1,"Y")&" yrs "&...`',
        '`=DATEDIF(C2,$I$1,"Y")&" yrs "&DATEDIF(C2,$I$1,"YM")&" mths"`, filled down to `F6`.',
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:F6",
            expect: { formula: '=DATEDIF(C2,$I$1,"Y")&" yrs "&DATEDIF(C2,$I$1,"YM")&" mths"' },
            formula: true,
            ignoreCase: true,
            changes: [
                { set: { I1: "2027-02-20" }, label: "the date in I1 moved to 20 February 2027" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: 'It should show {expected}. Check the spaces inside the quotes, and that the months use `"YM"`.',
                },
            },
        },
    ],
    pass: {
        lead: "Amara's card reads 7 yrs 8 mths.",
        detail: "Esi's reads 0 yrs 5 mths. An IF could hide the zero years.",
    },
    solutions: [
        '=DATEDIF(C2,$I$1,"Y")&" yrs "&DATEDIF(C2,$I$1,"YM")&" mths"',
        '=CONCAT(DATEDIF(C2,$I$1,"Y")," yrs ",DATEDIF(C2,$I$1,"YM")," mths")',
    ],
    solution: [
        {
            do: "enter",
            cell: "F2",
            text: '=DATEDIF(C2,$I$1,"Y")&" yrs "&DATEDIF(C2,$I$1,"YM")&" mths"',
        },
        { do: "select", range: "F2:F6" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "age-and-tenure",
    title: "Age and tenure",
    description: "Count whole years with DATEDIF and fractions of a year with YEARFRAC.",
    level: "core",
    minutes: 7,
    icon: "sprout",
    access: "pro",
    format: "challenge",
    sheet: STAFF,
    steps: [age, tenure, service],
});
