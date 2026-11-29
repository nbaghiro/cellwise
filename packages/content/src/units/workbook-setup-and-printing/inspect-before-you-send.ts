import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;

/** A quote for a client, with the internal cost rows hidden. */
const QUOTE: SheetSpec = {
    rows: 9,
    cols: 2,
    cells: {
        A1: "Item",
        B1: "Price",
        A2: "Design",
        B2: 2400,
        A3: "Build",
        B3: 6800,
        A4: "Testing",
        B4: 1200,
        A5: "Our cost: contractor",
        B5: 4100,
        A6: "Our margin",
        B6: 0.35,
        A7: "Total",
        B7: "=SUM(B2:B4)",
    },
    formats: { B2: cur, B3: cur, B4: cur, B5: cur, B6: { number: "percent" }, B7: cur },
    hidden: { Sheet1: [5, 6] },
    widths: { A: 170, B: 100 },
    headers: ["A1:B1"],
    start: "A1",
};

const hidden: PredictStep = {
    format: "predict",
    title: "Hidden isn't gone",
    task: "Rows 5 and 6 hold your contractor's cost and your margin. They're hidden, and the quote is about to go to the client as an .xlsx.",
    sheet: QUOTE,
    question: "Can the client see what's in rows 5 and 6?",
    options: [
        "No, hidden rows are left out of the file",
        "Yes, anyone can unhide them",
        "Only if they know the password",
    ],
    answer: 1,
    explain:
        "Hiding changes what shows, not what's saved. Select rows 4 to 7, right-click and Unhide, and the cost and margin are there. Delete what the client shouldn't have, or send a PDF.",
    hints: ["Think about what Unhide does.", "Hidden rows are still saved in the workbook."],
    solution: [{ do: "press", key: "2" }],
};

const finds: ChoiceStep = {
    format: "choice",
    title: "What Inspect Document looks for",
    cols: 1,
    task: "File > Info > Check for Issues > Inspect Document scans the workbook before you share it.",
    question: "Which of these does it find and offer to remove?",
    options: [
        {
            label: "Comments, personal details, and hidden rows, columns and sheets",
            why: "Those are the things that travel with a file without anyone seeing them on screen.",
        },
        {
            label: "Formulas that return errors",
            why: "That's Error Checking, on the Formulas tab.",
        },
        {
            label: "Missing alt text and merged cells",
            why: "That's Check Accessibility, the next item in the same menu.",
        },
    ],
    answer: 0,
    explain:
        "Inspect Document also lists headers and footers, hidden names and invisible objects. Each category has its own Remove All button.",
    hints: [
        "It looks for things a reader might not see on screen.",
        "Errors and accessibility have tools of their own.",
    ],
    solution: [{ do: "press", key: "1" }],
};

const removeRows: PredictStep = {
    format: "predict",
    title: "Remove with care",
    task: "Inspect Document finds the hidden rows and offers Remove All. Suppose rows 5 and 6 held part of the price instead, and the total read them with `=SUM(B2:B6)`.",
    sheet: QUOTE,
    question: "What happens to the total if you click Remove All?",
    options: [
        "It stays the same, because Excel keeps the old result",
        "It changes, because the rows and their numbers are deleted",
        "It shows #REF!, because the rows are hidden",
    ],
    answer: 1,
    explain:
        "Remove All deletes the hidden rows, and formulas recalculate without them. Excel warns about this, and it can't be undone, so check what the totals read first.",
    hints: ["Removing the rows deletes them.", "SUM adds whatever is still in its range."],
    solution: [{ do: "press", key: "2" }],
};

const copy: ChoiceStep = {
    format: "choice",
    title: "Inspect a copy",
    cols: 1,
    task: "Microsoft suggests running Inspect Document on a copy of the workbook.",
    question: "Why?",
    options: [
        {
            label: "What it removes can't be brought back with Undo",
            why: "Removed comments, rows and properties are gone from that file, so keep the original as your working copy.",
        },
        {
            label: "It only runs on files saved as copies",
            why: "It runs on any workbook. The copy is to protect what you remove.",
        },
        {
            label: "It changes the file to read-only",
            why: "Inspecting doesn't change how the file opens. Mark as Final, under Protect Workbook, is a different command.",
        },
    ],
    answer: 0,
    explain:
        "Save As a new file, inspect that, then send it. Your working copy keeps its notes, comments and hidden workings.",
    hints: ["Think about what Undo can and can't reach.", "Removing is permanent in that file."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "inspect-before-you-send",
    title: "Inspect before you send",
    description: "Find hidden rows, comments and personal details before a file leaves your hands.",
    level: "stretch",
    minutes: 6,
    icon: "eye",
    access: "pro",
    format: "choice",
    steps: [hidden, finds, removeRows, copy],
});
