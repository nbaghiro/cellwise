import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const COLS = ["B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M"];
const STORES = ["Leeds", "York", "Hull", "Bath", "Derby", "Exeter", "Chester", "Durham"];

/** Monthly sales for eight stores: thirteen columns across, nine rows down. */
const REPORT: SheetSpec = {
    rows: 10,
    cols: 13,
    cells: {
        A1: "Store",
        ...Object.fromEntries(COLS.map((c, i) => [`${c}1`, MONTHS[i] ?? ""])),
        ...Object.fromEntries(
            STORES.flatMap((store, r): [string, CellInput][] => [
                [`A${String(r + 2)}`, store],
                ...COLS.map((c, i): [string, CellInput] => [
                    `${c}${String(r + 2)}`,
                    3200 + ((r * 7 + i * 13) % 19) * 110,
                ]),
            ]),
        ),
    },
    widths: { A: 80 },
    headers: ["A1:M1"],
    start: "A1",
};

const orientation: PredictStep = {
    format: "predict",
    title: "Portrait or landscape",
    task: "This report has a column for every month, thirteen columns in all, and only nine rows.",
    sheet: REPORT,
    question: "Which orientation fits more of it across one page?",
    options: ["Portrait", "Landscape"],
    answer: 1,
    explain:
        "Landscape turns the page on its side, so it's wider than it is tall. Set it in Page Layout > Orientation, or in File > Print.",
    hints: [
        "Compare how wide the report is with how long it is.",
        "One orientation makes the page wider.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const fit: ChoiceStep = {
    format: "choice",
    title: "Fit the columns",
    cols: 1,
    task: "In landscape, December still spills onto a second page. Later the report will grow to forty stores.",
    question:
        "Which scaling keeps every column on one page and lets the rows run on to more pages?",
    options: [
        {
            label: "Fit to 1 page wide by Automatic tall",
            why: "Width is held to one page and the height is left free, so long reports carry on to page 2.",
        },
        {
            label: "Fit to 1 page wide by 1 page tall",
            why: "It works for nine stores, but with forty Excel shrinks everything onto one page and the text gets too small to read.",
        },
        {
            label: "Adjust to 100% normal size",
            why: "That's the default, which is why December spills over.",
        },
    ],
    answer: 0,
    explain:
        "In Page Layout > Scale to Fit, set Width to 1 page and leave Height on Automatic. Excel works out the scale.",
    hints: [
        "Only the width needs to be held to one page.",
        "Leave the height free so more rows mean more pages.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const centre: ChoiceStep = {
    format: "choice",
    title: "Centre it on the page",
    cols: 1,
    task: "The report prints in the top left of the page with a wide empty strip down the right.",
    question: "What puts it in the middle, left to right?",
    options: [
        {
            label: "Page Setup > Margins > Center on page: Horizontally",
            why: "Excel splits the spare width evenly on both sides, whatever the paper size.",
        },
        {
            label: "Wide margins",
            why: "Wider margins move the left edge in, but the gap on the right stays bigger.",
        },
        {
            label: "Insert an empty column A",
            why: "It changes the data, and the report would still not be centred on another paper size.",
        },
    ],
    answer: 0,
    explain:
        "Center on page is in the Page Setup dialog, on the Margins tab. Tick Vertically too for a short report you want in the middle of the page.",
    hints: [
        "Look for a setting that centres, rather than one that moves the edges.",
        "It's on the Margins tab of Page Setup.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const paper: ChoiceStep = {
    format: "choice",
    title: "Paper size",
    cols: 1,
    task: "The report was set up in the New York office for US Letter. A colleague in Leeds prints it on A4, and the last column is cut off.",
    question: "What's the fix?",
    options: [
        {
            label: "Set Paper Size to A4 in Page Layout > Size",
            why: "Excel then lays out the pages for A4, which is narrower and taller than Letter.",
        },
        {
            label: "Switch to portrait",
            why: "A portrait page is narrower still, so more columns would be cut off.",
        },
        {
            label: "Set narrow margins",
            why: "It may rescue the last column this time, but the pages are still laid out for Letter.",
        },
    ],
    answer: 0,
    explain:
        "Page setup is saved with the sheet, so set the paper size people will print on. With Fit to 1 page wide, Excel rescales for A4 by itself.",
    hints: ["The two papers aren't the same shape.", "Tell Excel which paper it's printing on."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "page-setup",
    title: "Page setup",
    description: "Orientation, scaling, margins and paper size for a report that fits the page.",
    level: "core",
    minutes: 6,
    icon: "layout-panel-left",
    access: "pro",
    format: "choice",
    steps: [orientation, fit, centre, paper],
});
