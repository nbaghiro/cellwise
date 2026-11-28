import type { IconName } from "@cellwise/brand";

// The launch catalogue as the home page shows it: 15 units and 183 exercises, in the order and
// with the counts set by .docs/catalog-review.md section 5. It moves to @cellwise/content once
// the catalogue is written there.

export interface Unit {
    slug: string;
    name: string;
    blurb: string;
    icon: IconName;
    color: string;
    exercises: number;
    minutes: number;
}

export const UNITS: readonly Unit[] = [
    {
        slug: "grid-basics",
        name: "Grid basics",
        blurb: "Moving, selecting and entering data without fighting the grid.",
        icon: "layout-grid",
        color: "#2f5f8f",
        exercises: 14,
        minutes: 93,
    },
    {
        slug: "formatting",
        name: "Formatting",
        blurb: "Number formats, alignment and styles that make a sheet readable.",
        icon: "paintbrush",
        color: "#8a5a2e",
        exercises: 10,
        minutes: 69,
    },
    {
        slug: "conditional-formatting",
        name: "Conditional formatting",
        blurb: "Rules that highlight what needs attention and keep working when the data changes.",
        icon: "highlighter",
        color: "#8f3d64",
        exercises: 9,
        minutes: 63,
    },
    {
        slug: "tables",
        name: "Tables",
        blurb: "Ranges that grow with the data, with formulas that read by column name.",
        icon: "table",
        color: "#6b4f8f",
        exercises: 10,
        minutes: 69,
    },
    {
        slug: "formulas",
        name: "Formulas",
        blurb: "Operators, references and errors. Write a formula once and fill it without it breaking.",
        icon: "sigma",
        color: "#0b3d6e",
        exercises: 14,
        minutes: 93,
    },
    {
        slug: "everyday-functions",
        name: "Everyday functions",
        blurb: "The functions most jobs use every day, and how to combine them.",
        icon: "square-function",
        color: "#16706a",
        exercises: 14,
        minutes: 93,
    },
    {
        slug: "text",
        name: "Text",
        blurb: "Split, join, clean and reshape text with formulas.",
        icon: "type",
        color: "#5a5f8f",
        exercises: 12,
        minutes: 81,
    },
    {
        slug: "dates-and-times",
        name: "Dates and times",
        blurb: "Build, shift and count dates and times without counting on your fingers.",
        icon: "calendar-days",
        color: "#7d4e57",
        exercises: 10,
        minutes: 69,
    },
    {
        slug: "lookups",
        name: "Lookups",
        blurb: "Find a value in one table and bring it into another.",
        icon: "search",
        color: "#a24b2a",
        exercises: 13,
        minutes: 87,
    },
    {
        slug: "data-tools",
        name: "Data tools",
        blurb: "Sort, filter, validate and summarise data someone else made.",
        icon: "filter",
        color: "#5f7316",
        exercises: 13,
        minutes: 87,
    },
    {
        slug: "dynamic-arrays",
        name: "Dynamic arrays",
        blurb: "One formula, many results.",
        icon: "brackets",
        color: "#3f6e4a",
        exercises: 14,
        minutes: 93,
    },
    {
        slug: "pivottables",
        name: "PivotTables",
        blurb: "Summarise thousands of rows in a few clicks.",
        icon: "table-2",
        color: "#8c6a1c",
        exercises: 14,
        minutes: 93,
    },
    {
        slug: "charts",
        name: "Charts",
        blurb: "Pick the right chart, build it from the right range and make it say one thing.",
        icon: "chart-column",
        color: "#2c6a86",
        exercises: 13,
        minutes: 87,
    },
    {
        slug: "workbook-setup-and-printing",
        name: "Workbook setup and printing",
        blurb: "Open, set up, print and save a workbook the way the reader needs it.",
        icon: "printer",
        color: "#5c6470",
        exercises: 11,
        minutes: 75,
    },
    {
        slug: "keyboard",
        name: "Keyboard",
        blurb: "The keys that matter, drilled until the hand finds them, then used in timed runs.",
        icon: "keyboard",
        color: "#3d4a5c",
        exercises: 12,
        minutes: 72,
    },
];

export const TOTAL_EXERCISES = UNITS.reduce((sum, unit) => sum + unit.exercises, 0);

export const unitBySlug = (slug: string): Unit => {
    const unit = UNITS.find((u) => u.slug === slug);
    if (!unit) throw new Error(`No unit ${slug}`);
    return unit;
};

/** An exercise someone has finished, for the decorative badges on the page. */
export interface Earned {
    title: string;
    icon: IconName;
    unit: string;
    /** Days before today it was earned. */
    ago: number;
}

export const EARNED: readonly Earned[] = [
    { title: "Your first PivotTable", icon: "table-2", unit: "pivottables", ago: 0 },
    { title: "Choosing a chart", icon: "chart-pie", unit: "charts", ago: 0 },
    { title: "Look it up", icon: "search-check", unit: "lookups", ago: 1 },
    { title: "VLOOKUP exact match", icon: "search", unit: "lookups", ago: 1 },
    { title: "SUMIFS", icon: "square-sigma", unit: "everyday-functions", ago: 3 },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A postmark date such as "26 Nov 2026", counted back from the given day. */
export function stampDate(today: Date, ago: number): string {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
    return `${String(d.getDate())} ${MONTHS[d.getMonth()] ?? ""} ${String(d.getFullYear())}`;
}
