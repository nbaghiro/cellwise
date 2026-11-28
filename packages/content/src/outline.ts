// The launch catalogue as an outline: the 15 units and 5 courses from catalog-review.md section 5,
// in the order a learner might meet them. Exercises live in units/<slug>/, one file each.
// This file holds no exercise bodies, so screens that only list units can import it alone.

export interface UnitOutline {
    readonly slug: string;
    readonly title: string;
    readonly blurb: string;
    readonly icon: string;
    readonly color: string;
    readonly planned: number;
}

export interface CourseOutline {
    readonly slug: string;
    readonly title: string;
    readonly description: string;
    readonly icon: string;
    readonly free: boolean;
    readonly units: readonly string[];
}

export const UNITS = [
    {
        slug: "grid-basics",
        title: "Grid basics",
        blurb: "Moving, selecting and entering data without fighting the grid.",
        icon: "layout-grid",
        color: "#2f5f8f",
        planned: 14,
    },
    {
        slug: "formatting",
        title: "Formatting",
        blurb: "Number formats, alignment and styles that make a sheet readable.",
        icon: "paintbrush",
        color: "#8a5a2e",
        planned: 10,
    },
    {
        slug: "conditional-formatting",
        title: "Conditional formatting",
        blurb: "Rules that highlight what needs attention and keep working when the data changes.",
        icon: "highlighter",
        color: "#8f3d64",
        planned: 9,
    },
    {
        slug: "tables",
        title: "Tables",
        blurb: "Ranges that grow with the data, with formulas that read by column name.",
        icon: "table",
        color: "#4a5f8a",
        planned: 10,
    },
    {
        slug: "formulas",
        title: "Formulas",
        blurb: "Operators, references and errors. Write a formula once and fill it without it breaking.",
        icon: "sigma",
        color: "#0b3d6e",
        planned: 14,
    },
    {
        slug: "everyday-functions",
        title: "Everyday functions",
        blurb: "The functions most jobs use every day, and how to combine them.",
        icon: "square-function",
        color: "#16706a",
        planned: 14,
    },
    {
        slug: "text",
        title: "Text",
        blurb: "Split, join, clean and reshape text with formulas.",
        icon: "type",
        color: "#6b4f8f",
        planned: 12,
    },
    {
        slug: "dates-and-times",
        title: "Dates and times",
        blurb: "Build, shift and count dates and times without counting on your fingers.",
        icon: "calendar-days",
        color: "#b06a1f",
        planned: 10,
    },
    {
        slug: "lookups",
        title: "Lookups",
        blurb: "Find a value in one table and bring it into another.",
        icon: "search",
        color: "#a24b2a",
        planned: 13,
    },
    {
        slug: "data-tools",
        title: "Data tools",
        blurb: "Sort, filter, validate and summarise data someone else made.",
        icon: "filter",
        color: "#5f7316",
        planned: 13,
    },
    {
        slug: "dynamic-arrays",
        title: "Dynamic arrays",
        blurb: "One formula, many results.",
        icon: "brackets",
        color: "#3f6e4a",
        planned: 14,
    },
    {
        slug: "pivottables",
        title: "PivotTables",
        blurb: "Summarise thousands of rows in a few clicks.",
        icon: "table-2",
        color: "#8c6a1c",
        planned: 14,
    },
    {
        slug: "charts",
        title: "Charts",
        blurb: "Pick the right chart, build it from the right range and make it say one thing.",
        icon: "chart-column",
        color: "#2c6a86",
        planned: 13,
    },
    {
        slug: "workbook-setup-and-printing",
        title: "Workbook setup and printing",
        blurb: "Open, set up, print and save a workbook the way the reader needs it.",
        icon: "printer",
        color: "#5a5f6e",
        planned: 11,
    },
    {
        slug: "keyboard",
        title: "Keyboard",
        blurb: "The keys that matter, drilled until the hand finds them, then used in timed runs.",
        icon: "keyboard",
        color: "#5a5f8f",
        planned: 12,
    },
] as const satisfies readonly UnitOutline[];

export type UnitSlug = (typeof UNITS)[number]["slug"];

export const COURSES = [
    {
        slug: "starter",
        title: "Excel starter",
        description: "Grid basics and formatting. A good first course.",
        icon: "sprout",
        free: true,
        units: ["grid-basics", "formatting"],
    },
    {
        slug: "core",
        title: "Excel foundations",
        description: "Build sheets that calculate correctly and keep working as the data changes.",
        icon: "graduation-cap",
        free: false,
        units: [
            "grid-basics",
            "formatting",
            "tables",
            "formulas",
            "everyday-functions",
            "lookups",
            "data-tools",
        ],
    },
    {
        slug: "cert",
        title: "Excel Associate exam practice",
        description:
            "Exercises that cover the Microsoft Office Specialist Excel Associate objectives.",
        icon: "badge-check",
        free: false,
        units: [
            "grid-basics",
            "formatting",
            "conditional-formatting",
            "tables",
            "formulas",
            "everyday-functions",
            "text",
            "charts",
            "workbook-setup-and-printing",
        ],
    },
    {
        slug: "keys",
        title: "Keyboard only",
        description: "Work through common tasks without the mouse.",
        icon: "keyboard",
        free: false,
        units: ["keyboard", "grid-basics"],
    },
    {
        slug: "data",
        title: "Data analysis",
        description: "Summarise and explore a dataset with formulas, PivotTables and charts.",
        icon: "chart-line",
        free: false,
        units: ["tables", "dynamic-arrays", "pivottables", "charts", "conditional-formatting"],
    },
] as const satisfies readonly CourseOutline[];
