import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const cur = { number: "currency" } as const;
const LINES = [4, 5, 6, 7, 8];
const R = (row: number) => String(row);

/** A studio's invoice in A1:D10, with internal notes in column F. */
const INVOICE: SheetSpec = {
    sheets: [
        {
            name: "Invoice",
            cells: {
                A1: "Invoice INV-2026-031",
                A3: "Item",
                B3: "Qty",
                C3: "Price",
                D3: "Amount",
                A4: "Logo design",
                B4: 1,
                C4: 850,
                A5: "Business cards",
                B5: 500,
                C5: 0.32,
                A6: "Letterhead",
                B6: 250,
                C6: 0.48,
                A7: "Design hours",
                B7: 6,
                C7: 75,
                A8: "Delivery",
                B8: 1,
                C8: 18,
                A10: "Total",
                F1: "Internal notes",
                F2: "Chase if unpaid by 30 April",
                F3: "Client asked for a PDF",
            },
            formats: {
                ...Object.fromEntries(
                    LINES.flatMap((r) => [`C${R(r)}`, `D${R(r)}`]).map((a) => [a, cur]),
                ),
                D10: cur,
                A1: { bold: true },
                A10: { bold: true },
            },
        },
    ],
    rows: 11,
    cols: 6,
    widths: { A: 160, D: 100, F: 230 },
    locked: ["Invoice!A1", "Invoice!A3:D3", "Invoice!A4:C8", "Invoice!A10", "Invoice!F1:F3"],
    headers: ["Invoice!A3:D3", "Invoice!F1"],
    start: "D4",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Set up the invoice",
    where: "Invoice!A1",
    minutes: 15,
    text: "A design studio needs this invoice finished and sent today. Work out the amounts and the total, set it up to print on one page without the internal notes, and choose how to send it. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Choice", "list-checks"],
    ],
    layout: "center",
};

const amounts: GuidedStep = {
    format: "guided",
    title: "Amount for each line",
    task: "In `D4:D8`, work out each line's amount: the quantity times the price.",
    start: "D4",
    cells: LINES.map((r) => `D${R(r)}`),
    checks: [
        {
            kind: "value",
            cells: "D4:D8",
            expect: { formula: "=B4*C4" },
            formula: true,
            changes: [{ set: { B5: 1000 }, label: "the business cards changed to 1,000" }],
        },
    ],
    pass: { lead: "Five amounts, from $18.00 to $850.00." },
    solution: [
        { do: "enter", cell: "D4", text: "=B4*C4" },
        { do: "select", range: "D4:D8" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const total: GuidedStep = {
    format: "guided",
    title: "Total the invoice",
    task: "In `D10`, total the five amounts.",
    sheet: "keep",
    start: "D10",
    cells: ["D10"],
    checks: [
        {
            kind: "value",
            cells: "D10",
            expect: { formula: "=SUM(D4:D8)" },
            formula: true,
            changes: [{ set: { C7: 80 }, label: "the hourly rate changed to $80.00" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "The total should cover `D4:D8`, every line.",
                },
            },
        },
    ],
    pass: { lead: "The invoice comes to $1,598.00." },
    solution: [{ do: "enter", cell: "D10", text: "=SUM(D4:D8)" }],
};

const area: GuidedStep = {
    format: "guided",
    title: "Leave the notes off",
    task: "Make `A1:D10` the print area, so the internal notes in column `F` don't reach the client.",
    sheet: "keep",
    start: "A1",
    checks: [
        {
            kind: "name",
            name: "Print_Area",
            refersTo: "Invoice!A1:D10",
            messages: {
                missing: {
                    lead: "There's no print area yet.",
                    detail: "Select `A1:D10` and type Print_Area in the Name Box.",
                },
                mismatch: {
                    lead: "The print area covers {have}.",
                    detail: "It should be `A1:D10`: the invoice without the notes.",
                },
            },
        },
    ],
    pass: { lead: "Only the invoice will print." },
    solution: [
        { do: "select", range: "A1:D10" },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: "Print_Area" },
        { do: "press", key: "Enter" },
    ],
};

const onePage: ChoiceStep = {
    format: "choice",
    title: "One page",
    cols: 1,
    task: "With the studio's letterhead margins, the last two rows of the invoice spill onto a second page. An invoice should be one sheet of paper.",
    question: "Which scaling keeps it on one page?",
    options: [
        {
            label: "Fit to 1 page wide by 1 page tall",
            why: "The invoice is short and won't grow, so shrinking it a little onto one page is right here.",
        },
        {
            label: "Fit to 1 page wide by Automatic tall",
            why: "That holds the width, but the height is free, so the last rows still go to page 2.",
        },
        {
            label: "Insert a page break above row 9",
            why: "That forces a second page. A manual break adds pages; it can't remove one.",
        },
    ],
    answer: 0,
    explain:
        "For long reports, leave the height on Automatic. For a short document that must be one page, such as an invoice, fit it to one page both ways.",
    solution: [{ do: "press", key: "1" }],
};

const send: ChoiceStep = {
    format: "choice",
    title: "Send it",
    cols: 2,
    task: "The client asked for a file they can open on any computer and forward to their accounts team, with nothing they can edit by mistake.",
    question: "How do you send the invoice?",
    options: [
        {
            label: "Save as PDF",
            why: "The PDF prints the print area on one page, exactly as set up, and opens anywhere.",
        },
        {
            label: "Send the .xlsx",
            why: "The client could change the amounts, and the internal notes in column F would go with it.",
        },
        {
            label: "Save as CSV",
            why: "A CSV loses the layout and the formatting, and still includes the notes as plain values.",
        },
    ],
    answer: 0,
    explain:
        "A PDF follows the page setup you just made, so the client gets one page with none of the notes on it.",
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "case-print-the-invoice",
    title: "Case: Print the invoice",
    description: "A timed case: finish an invoice and get it onto one printed page.",
    level: "stretch",
    minutes: 15,
    icon: "credit-card",
    access: "pro",
    format: "case",
    sheet: INVOICE,
    steps: [intro, amounts, total, area, onePage, send],
});
