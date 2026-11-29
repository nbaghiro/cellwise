import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

const leftNumber: PredictStep = {
    format: "predict",
    title: "Which way it lines up",
    task: "Excel lines numbers up on the right of a cell and text on the left. One amount in `B2:B5` sits on the left: it was typed as text.",
    sheet: {
        rows: 7,
        cols: 2,
        cells: {
            A1: "Order",
            B1: "Amount",
            A2: "SO-1041",
            B2: 310,
            A3: "SO-1042",
            B3: "'420",
            A4: "SO-1043",
            B4: 275,
            A5: "SO-1044",
            B5: 190,
            A6: "Total",
        },
        formats: { A6: { bold: true } },
        widths: { A: 100 },
        headers: ["A1:B1"],
        start: "B6",
    },
    question: "`B6` will hold `=SUM(B2:B5)`. What does it return? Type the number.",
    answer: 775,
    reveal: [["B6", "=SUM(B2:B5)"]],
    explain:
        "SUM skips the 420 in `B3` because it's text. That's why it's worth leaving numbers with their default alignment: one on the wrong side is easy to spot.",
    solution: [{ do: "type", text: "775" }],
};

const longHeader: ChoiceStep = {
    format: "choice",
    title: "A long header",
    cols: 1,
    task: "The header **Monthly recurring revenue** is much wider than the numbers under it. You want the whole label on show without making column B wider.",
    question: "What do you use?",
    options: [
        {
            label: "Wrap Text",
            why: "Wrap Text breaks the label onto more lines inside the cell, and the row grows to fit.",
        },
        {
            label: "Shrink to Fit",
            why: "Shrink to Fit makes the font smaller until the label fits on one line. A long label ends up too small to read.",
        },
        {
            label: "Merge & Center across B1:D1",
            why: "That borrows the next columns and leaves merged cells behind, which get in the way of sorting and selecting.",
        },
        {
            label: "Type spaces to push it onto a second line",
            why: "Spaces move with the column width and end up in lookups and filters. Wrap Text or Alt+Enter is the way to break a line.",
        },
    ],
    answer: 0,
    explain:
        "Home > Alignment > Wrap Text keeps the column narrow and the label whole. To choose where the line breaks, press Alt+Enter (Option+Return on a Mac) while typing.",
    hints: [
        "You want more lines in the cell, not a smaller font.",
        "The button sits in the Alignment group on the Home tab.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const indent: ChoiceStep = {
    format: "choice",
    title: "Indent a sub-item",
    cols: 1,
    task: "A cost list has **Travel** as a heading with **Flights** and **Hotels** under it. You want the sub-items to sit a little to the right of the heading.",
    question: "What's the best way?",
    options: [
        {
            label: "Type two spaces before Flights and Hotels",
            why: "The spaces become part of the text, so a lookup for Flights won't find it and sorting puts the rows out of place.",
        },
        {
            label: "Increase Indent on the Home tab",
            why: "Indent moves the text in without changing it, so lookups, filters and sorting still see Flights.",
        },
        {
            label: "Move them into column B",
            why: "That splits one list across two columns, which makes it harder to sort, filter or total.",
        },
    ],
    answer: 1,
    explain:
        "Increase Indent in Home > Alignment adds space as formatting, and the text stays exactly as typed.",
    hints: [
        "Think about what a lookup for Flights would need to match.",
        "Choose the option that changes how the text looks, not the text itself.",
    ],
    solution: [{ do: "press", key: "2" }],
};

const orientation: ChoiceStep = {
    format: "choice",
    title: "Narrow columns, long headers",
    cols: 1,
    task: "A sheet tracks twelve monthly checks in narrow columns, one per month. The headers are long names such as **Fire alarm test**.",
    question: "Which alignment keeps the columns narrow and the headers readable?",
    options: [
        {
            label: "Angle the headers with Orientation",
            why: "Orientation tilts or turns the text, so a long header takes height instead of width.",
        },
        {
            label: "Center the headers",
            why: "Centring changes where the text sits, not how much room it needs. A long header still spills over.",
        },
        {
            label: "Shrink to Fit",
            why: "The font gets smaller until the header fits the narrow column, which leaves it too small to read.",
        },
    ],
    answer: 0,
    explain:
        "Home > Alignment > Orientation offers Angle Counterclockwise and Rotate Text Up. Angled headers are common above narrow columns of ticks or numbers.",
    hints: [
        "The header needs to take less width.",
        "One option turns the text so it runs upwards.",
    ],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "alignment-and-wrap",
    title: "Alignment and wrap",
    description: "Make long labels readable.",
    level: "core",
    minutes: 5,
    icon: "wrap-text",
    access: "free",
    format: "choice",
    steps: [leftNumber, longHeader, indent, orientation],
});
