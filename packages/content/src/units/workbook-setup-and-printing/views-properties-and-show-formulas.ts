import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

const showFormulas: ChoiceStep = {
    format: "choice",
    title: "Show the formulas",
    cols: 2,
    task: "Before a sheet goes out, you want to read every formula in place rather than its result.",
    question: "What shows each formula in its cell instead of the value?",
    options: [
        {
            label: "Formulas > Show Formulas, or Ctrl and the grave accent key, left of 1",
            why: "It switches the whole sheet to formulas and widens the columns. Press it again to switch back.",
        },
        {
            label: "F2 on each cell",
            why: "F2 edits one cell at a time, and you'd have to leave each one without changing it.",
        },
        {
            label: "Format the cells as Text",
            why: "Text format stops new entries from calculating. Formulas already there keep showing results.",
        },
        {
            label: "View > Page Layout",
            why: "Page Layout shows the pages and margins, with results in the cells as usual.",
        },
    ],
    answer: 0,
    explain:
        "Show Formulas is a view, so nothing in the cells changes. It's the quickest way to spot a typed number among formulas.",
    hints: [
        "You want a view of the sheet, not a change to the cells.",
        "It's on the Formulas tab, in the Formula Auditing group.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const PRICES: SheetSpec = {
    rows: 5,
    cols: 3,
    cells: {
        A1: "Price",
        B1: "With tax",
        C1: "Formula",
        A2: 40,
        B2: "=A2*1.05",
        A3: 25,
        B3: "=A3*1.05",
        A4: 12.5,
        B4: "=ROUND(A4*1.05,2)",
    },
    formats: { A2: cur, A3: cur, A4: cur, B2: cur, B3: cur, B4: cur },
    widths: { B: 100, C: 170 },
    locked: ["A1:C1", "A2:B4"],
    headers: ["A1:C1"],
    start: "C2",
};

const formulaText: GuidedStep = {
    format: "guided",
    title: "List the formulas beside the results",
    task: "A reviewer wants the results and the formulas side by side on paper. In `C2:C4`, show the formula from column `B` as text. Write it once and fill down.",
    concept:
        "`FORMULATEXT` returns the formula in a cell as text. Unlike Show Formulas, it sits next to the results, so both print together.",
    keys: [["Fill down", "[[fillDown]]"]],
    sheet: PRICES,
    start: "C2",
    cells: ["C2", "C3", "C4"],
    hints: [
        "`FORMULATEXT` takes the cell whose formula you want.",
        "Type `=FORMULATEXT(B2)` in `C2`, then fill down.",
        "`=FORMULATEXT(B2)` in `C2`, then select `C2:C4` and press [[fillDown]].",
    ],
    checks: [
        {
            kind: "value",
            cells: "C2:C4",
            expect: { formula: "=FORMULATEXT(B2)" },
            formula: true,
            changes: [{ set: { B2: "=A2*1.08" }, label: "the formula in B2 changed to =A2*1.08" }],
        },
    ],
    pass: {
        lead: "`C4` shows the ROUND that the other rows don't have.",
        detail: "Reading formulas next to each other is how differences like that stand out.",
    },
    solution: [
        { do: "enter", cell: "C2", text: "=FORMULATEXT(B2)" },
        { do: "select", range: "C2:C4" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const views: ChoiceStep = {
    format: "choice",
    title: "Pick a view",
    cols: 1,
    task: "You're laying out a report and want to see the page edges, the margins and the header while you edit.",
    question: "Which view on the View tab shows that?",
    options: [
        {
            label: "Normal",
            why: "Normal is the plain grid. It shows page breaks as dashed lines once you've printed or previewed, but no margins or header.",
        },
        {
            label: "Page Layout",
            why: "Page Layout draws each page with its margins, and you can click into the header and footer to edit them.",
        },
        {
            label: "Page Break Preview",
            why: "It shows where pages split, as blue lines you can drag, but it doesn't draw the header or margins.",
        },
    ],
    answer: 1,
    explain:
        "Use Page Layout to see a page as it will print, and Page Break Preview to move where the pages split. The buttons at the bottom right of the window switch views too.",
    hints: [
        "You want to see the header, so the view must draw it.",
        "Only one of these lets you type into the header.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const properties: ChoiceStep = {
    format: "choice",
    title: "Set the workbook's properties",
    cols: 1,
    task: "Your manager asks for the file's title and tags to be filled in before it's shared, so it turns up in searches.",
    question: "Where do you set them?",
    options: [
        {
            label: "File > Info, in the Properties list",
            why: "Info lists Title, Tags, Categories and Author. Show All Properties opens the rest.",
        },
        {
            label: "Page Layout > Page Setup",
            why: "Page Setup controls how the sheet prints. It doesn't hold the file's details.",
        },
        {
            label: "A title typed into cell A1",
            why: "That's a heading on the sheet. Search tools and the file's details read the properties instead.",
        },
    ],
    answer: 0,
    explain:
        "Properties belong to the file, not to a sheet. File > Info shows them, and Inspect Document can remove the personal ones before you send it.",
    hints: [
        "Properties describe the whole file.",
        "Look on the File tab, where Excel shows information about the workbook.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const toolbar: ChoiceStep = {
    format: "choice",
    title: "Keep a command one click away",
    cols: 1,
    task: "You use Show Formulas many times a day and want it within reach whichever tab is open.",
    question: "What does that?",
    options: [
        {
            label: "Right-click the button and choose Add to Quick Access Toolbar",
            why: "The Quick Access Toolbar stays visible on every tab, so the button is always one click away.",
        },
        {
            label: "Keep the Formulas tab open",
            why: "The ribbon switches tabs as you work, for example to Table Design when you click a table.",
        },
        {
            label: "Collapse the ribbon",
            why: "Collapsing hides the ribbon to give the sheet more room. It doesn't add any buttons.",
        },
    ],
    answer: 0,
    explain:
        "Any ribbon button can go on the Quick Access Toolbar. File > Options > Quick Access Toolbar lets you reorder or remove them.",
    hints: [
        "Look for something that stays put while tabs change.",
        "It sits above or below the ribbon and holds Save and Undo by default.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "views-properties-and-show-formulas",
    title: "Views, properties and Show Formulas",
    description: "Read formulas in place, pick the right view and fill in the file's details.",
    level: "starter",
    minutes: 6,
    icon: "scan-eye",
    access: "pro",
    format: "choice",
    steps: [showFormulas, formulaText, views, properties, toolbar],
});
