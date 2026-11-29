import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const pageNumbers: ChoiceStep = {
    format: "choice",
    title: "Page numbers",
    cols: 1,
    task: "The report prints on three pages, and each footer should say where the reader is.",
    question: "Which footer prints **Page 2 of 3** on the second page?",
    options: [
        {
            label: "Page &[Page] of &[Pages]",
            why: "&[Page] is the page being printed and &[Pages] is how many there are, so both stay right as the report grows.",
        },
        {
            label: "Page &[Page] of 3",
            why: "It's right today. Add a fourth page and every footer still says of 3.",
        },
        {
            label: "Page 2 of 3",
            why: "Typed text prints the same on every page, so page 1 would say Page 2 of 3 too.",
        },
    ],
    answer: 0,
    explain:
        "In Page Layout view, click the footer and use Page Number and Number of Pages on the Header & Footer tab. Excel writes the codes for you.",
    hints: [
        "The footer has to change from page to page.",
        "Both numbers should come from codes, not typing.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const fileName: ChoiceStep = {
    format: "choice",
    title: "Which file is this?",
    cols: 2,
    task: "Printouts from several workbooks end up on the same desk. Finance wants each page to say which file it came from.",
    question: "Which code prints the workbook's file name?",
    options: [
        {
            label: "&[File]",
            why: "&[File] prints the workbook's name, such as Sales 2026.xlsx.",
        },
        {
            label: "&[Tab]",
            why: "&[Tab] prints the sheet's name, which can be the same in many files.",
        },
        {
            label: "&[Date]",
            why: "&[Date] prints the day it was printed, which helps but doesn't name the file.",
        },
        {
            label: "&[Picture]",
            why: "&[Picture] places an image, such as a logo.",
        },
    ],
    answer: 0,
    explain:
        "&[Path]&[File] prints the folder as well. Codes are filled in as each page prints, so a renamed file prints its new name.",
    hints: ["Each code names what it prints.", "You want the workbook, not the sheet."],
    solution: [{ do: "press", key: "1" }],
};

const SALES: SheetSpec = {
    rows: 7,
    cols: 6,
    cells: {
        B3: "Region",
        C3: "Sales",
        B4: "North",
        C4: 18400,
        B5: "South",
        C5: 15250,
        B6: "East",
        C6: 21900,
        E1: "Period",
        F1: "March 2026",
    },
    formats: { C4: cur, C5: cur, C6: cur, A1: { bold: true } },
    widths: { A: 220, F: 100 },
    locked: ["B3:C6", "E1"],
    headers: ["B3:C3", "E1"],
    start: "A1",
};

const title: GuidedStep = {
    format: "guided",
    title: "A title that follows the sheet",
    task: "In `A1`, build the report's title from the period in `F1`, so it reads **Sales report, March 2026**.",
    concept:
        "A header takes fixed text and codes such as &[Page], but it can't read a cell. When the title has to change with the sheet, build it in a cell and set that row as a print title, so it prints on every page.",
    sheet: SALES,
    start: "A1",
    cells: ["A1"],
    hints: [
        "Join the fixed words and `F1` with `&`.",
        'Type `="Sales report, "&F1` in `A1`.',
        '`="Sales report, "&F1` in `A1`, then Enter. Mind the space after the comma.',
    ],
    checks: [
        {
            kind: "value",
            cells: "A1",
            expect: { formula: '="Sales report, "&F1' },
            formula: true,
            changes: [{ set: { F1: "April 2026" }, label: "the period changed to April 2026" }],
            messages: {
                wrong: {
                    lead: "{cell} reads {value}.",
                    detail: "It should read {expected}, with a comma and a space before the period.",
                },
            },
        },
    ],
    pass: {
        lead: "`A1` reads Sales report, March 2026.",
        detail: "Change the period in `F1` and the title follows it. Set row 1 as a print title to repeat it on every page.",
    },
    solution: [{ do: "enter", cell: "A1", text: '="Sales report, "&F1' }],
};

const firstPage: ChoiceStep = {
    format: "choice",
    title: "Leave the cover page plain",
    cols: 1,
    task: "Page 1 is a cover sheet. The page numbers should start showing from page 2.",
    question: "Which setting does that?",
    options: [
        {
            label: "Different first page, on the Header & Footer tab",
            why: "Page 1 gets its own header and footer, which you can leave empty, and the rest keep the page numbers.",
        },
        {
            label: "Different odd and even pages",
            why: "That gives left and right pages their own footers, for printing on both sides. Page 1 still has one.",
        },
        {
            label: "First page number set to 0",
            why: "The numbering shifts by one, but page 1 still prints a number in its footer.",
        },
    ],
    answer: 0,
    explain:
        "With Different first page ticked, page 2 still prints as Page 2 of 3. Set First page number in Page Setup if you'd rather count from the page after the cover.",
    hints: [
        "You want page 1 to have its own footer.",
        "The setting's name says which page is different.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "headers-and-footers",
    title: "Headers and footers",
    description: "Page numbers, the file name and a title that prints on every page.",
    level: "core",
    minutes: 6,
    icon: "panel-top",
    access: "pro",
    format: "choice",
    steps: [pageNumbers, fileName, title, firstPage],
});
