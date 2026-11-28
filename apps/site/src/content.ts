import type { IconName } from "@cellwise/brand";

// The launch catalogue from catalog-review.md section 5, as the site needs it. The outline in
// @cellwise/content replaces this file once it carries the same fields.

export type Format =
    | "concept"
    | "guided"
    | "predict"
    | "explore"
    | "choice"
    | "assemble"
    | "fix"
    | "challenge"
    | "format"
    | "clean"
    | "chart"
    | "pivot"
    | "drill"
    | "run"
    | "case";

export const FORMAT_LABELS: Record<Format, string> = {
    concept: "Concept",
    guided: "Guided",
    predict: "Predict",
    explore: "Explore",
    choice: "Choice",
    assemble: "Build the formula",
    fix: "Fix the sheet",
    challenge: "Challenge",
    format: "Format",
    clean: "Clean",
    chart: "Chart",
    pivot: "PivotTable",
    drill: "Drill",
    run: "Timed run",
    case: "Case",
};

export interface Exercise {
    /** "unit/exercise", the id the app routes by. */
    id: string;
    title: string;
    format: Format;
    minutes: number;
    /** Free users can open it: every exercise in the starter course, else the first of a unit. */
    free: boolean;
}

export interface Unit {
    slug: string;
    name: string;
    icon: IconName;
    color: string;
    summary: string;
    exercises: Exercise[];
    minutes: number;
}

export interface Course {
    id: string;
    name: string;
    free: boolean;
    units: string[];
}

type Outline = [slug: string, name: string, icon: IconName, color: string, summary: string];
type Row = [title: string, format: Format];

const OUTLINE: [Outline, Row[]][] = [
    [
        [
            "grid-basics",
            "Grid basics",
            "layout-grid",
            "#2f5f8f",
            "Moving, selecting and entering data without fighting the grid.",
        ],
        [
            ["Cells and ranges", "guided"],
            ["Moving around", "drill"],
            ["Selecting fast", "drill"],
            ["Entering data", "guided"],
            ["Dates are numbers", "predict"],
            ["AutoFill and series", "guided"],
            ["Flash Fill", "clean"],
            ["Paste Special", "guided"],
            ["Find and Replace", "guided"],
            ["Go To Special", "guided"],
            ["Rows, columns, sheets", "guided"],
            ["Freeze panes and views", "guided"],
            ["Grid run", "run"],
            ["Case: Shelter intake", "case"],
        ],
    ],
    [
        [
            "formatting",
            "Formatting",
            "paintbrush",
            "#8a5a2e",
            "Number formats, alignment and styles that make a sheet readable.",
        ],
        [
            ["Number formats", "format"],
            ["Custom formats", "format"],
            ["Date and time formats", "format"],
            ["Alignment and wrap", "format"],
            ["Merge or centre across", "format"],
            ["Borders and styles", "format"],
            ["Cell styles", "format"],
            ["Format Painter and clear", "format"],
            ["Row height and column width", "guided"],
            ["Case: Gym roster", "case"],
        ],
    ],
    [
        [
            "conditional-formatting",
            "Conditional formatting",
            "highlighter",
            "#8f3d64",
            "Rules that highlight what needs attention and keep working when the data changes.",
        ],
        [
            ["Conditional formatting", "format"],
            ["Top and bottom rules", "format"],
            ["Colour scales and data bars", "format"],
            ["Icon sets", "format"],
            ["Duplicates and dates", "format"],
            ["Formula-based rules", "guided"],
            ["A rule that reads an input", "challenge"],
            ["Managing rules", "fix"],
            ["Case: Stock levels", "case"],
        ],
    ],
    [
        [
            "tables",
            "Tables",
            "table-properties",
            "#6b4f8f",
            "Ranges that grow with the data, with formulas that read by column name.",
        ],
        [
            ["Tables", "guided"],
            ["Name a table", "guided"],
            ["Table styles and options", "format"],
            ["Total row", "guided"],
            ["Structured references", "guided"],
            ["Calculated columns", "predict"],
            ["Tables that grow", "explore"],
            ["Sort and filter a table", "guided"],
            ["Convert to range", "choice"],
            ["Case: Volunteer rota", "case"],
        ],
    ],
    [
        [
            "formulas",
            "Formulas",
            "sigma",
            "#0b3d6e",
            "Operators, references and errors. Write a formula once and fill it without it breaking.",
        ],
        [
            ["Order of operations", "predict"],
            ["Joining text", "guided"],
            ["Comparing values", "explore"],
            ["Fill down", "guided"],
            ["Lock it with $", "guided"],
            ["Mixed references", "guided"],
            ["Reading errors", "fix"],
            ["Catching errors", "guided"],
            ["Other sheets", "guided"],
            ["3-D references", "guided"],
            ["Other workbooks", "concept"],
            ["Named ranges", "guided"],
            ["Fix the budget", "fix"],
            ["Case: Café books", "case"],
        ],
    ],
    [
        [
            "everyday-functions",
            "Everyday functions",
            "square-function",
            "#16706a",
            "The functions most jobs use every day, and how to combine them.",
        ],
        [
            ["SUM, AVERAGE, COUNT", "guided"],
            ["COUNTA and COUNTBLANK", "guided"],
            ["MIN, MAX, LARGE", "guided"],
            ["Rounding", "explore"],
            ["IF", "challenge"],
            ["AND, OR, NOT", "challenge"],
            ["IFS and SWITCH", "assemble"],
            ["SUMIFS", "challenge"],
            ["COUNTIFS", "challenge"],
            ["AVERAGEIFS, MAXIFS, MINIFS", "challenge"],
            ["Wildcards and date criteria", "fix"],
            ["SUMPRODUCT", "challenge"],
            ["SUBTOTAL and AGGREGATE", "predict"],
            ["Case: Bakery orders", "case"],
        ],
    ],
    [
        ["text", "Text", "type", "#5a5f8f", "Split, join, clean and reshape text with formulas."],
        [
            ["LEFT, RIGHT, MID", "guided"],
            ["LEN, FIND, SEARCH", "guided"],
            ["UPPER, LOWER, PROPER", "clean"],
            ["TRIM and CLEAN", "clean"],
            ["CONCAT and TEXTJOIN", "guided"],
            ["TEXT", "predict"],
            ["SUBSTITUTE and REPLACE", "challenge"],
            ["Text functions", "challenge"],
            ["TEXTSPLIT", "guided"],
            ["Numbers stored as text", "fix"],
            ["Regular expressions", "guided"],
            ["Case: Mailing list", "case"],
        ],
    ],
    [
        [
            "dates-and-times",
            "Dates and times",
            "calendar-days",
            "#4d6b7a",
            "Build, shift and count dates and times without counting on your fingers.",
        ],
        [
            ["Building dates", "guided"],
            ["TODAY and NOW", "predict"],
            ["Date functions", "guided"],
            ["Working days", "challenge"],
            ["WEEKDAY and WEEKNUM", "challenge"],
            ["Age and tenure", "challenge"],
            ["Times and durations", "predict"],
            ["Dates stored as text", "fix"],
            ["Due dates and overdue", "challenge"],
            ["Case: Staff rota", "case"],
        ],
    ],
    [
        [
            "lookups",
            "Lookups",
            "search",
            "#a24b2a",
            "Find a value in one table and bring it into another.",
        ],
        [
            ["VLOOKUP exact match", "guided"],
            ["The approximate-match trap", "fix"],
            ["Approximate match on purpose", "explore"],
            ["HLOOKUP", "guided"],
            ["INDEX and MATCH", "assemble"],
            ["Look it up", "guided"],
            ["When nothing is found", "guided"],
            ["Two-way lookups", "challenge"],
            ["XMATCH", "guided"],
            ["Lookups on two conditions", "challenge"],
            ["Lookups across sheets", "guided"],
            ["CHOOSE, OFFSET and INDIRECT", "predict"],
            ["Case: Parts catalogue", "case"],
        ],
    ],
    [
        [
            "data-tools",
            "Data tools",
            "filter",
            "#5f7316",
            "Sort, filter, validate and summarise data someone else made.",
        ],
        [
            ["Sort", "guided"],
            ["Custom sort orders", "guided"],
            ["Filter", "guided"],
            ["Remove duplicates", "clean"],
            ["Data validation", "guided"],
            ["Input messages and alerts", "guided"],
            ["Dependent dropdowns", "guided"],
            ["Checkboxes", "guided"],
            ["Text to Columns", "clean"],
            ["Cleaning text", "clean"],
            ["Subtotals and outlines", "guided"],
            ["Consolidate", "guided"],
            ["Case: Messy CRM export", "case"],
        ],
    ],
    [
        ["dynamic-arrays", "Dynamic arrays", "brackets", "#3f6e4a", "One formula, many results."],
        [
            ["Spilling", "explore"],
            ["The spill range", "predict"],
            ["FILTER", "challenge"],
            ["SORT and SORTBY", "guided"],
            ["UNIQUE", "guided"],
            ["SEQUENCE", "guided"],
            ["RANDARRAY", "guided"],
            ["VSTACK and HSTACK", "guided"],
            ["TAKE, DROP and CHOOSECOLS", "challenge"],
            ["TOCOL and WRAPROWS", "guided"],
            ["GROUPBY", "pivot"],
            ["PIVOTBY and PERCENTOF", "challenge"],
            ["Trim references", "predict"],
            ["Case: Festival tickets", "case"],
        ],
    ],
    [
        [
            "pivottables",
            "PivotTables",
            "table-2",
            "#8c6a1c",
            "Summarise thousands of rows in a few clicks.",
        ],
        [
            ["Your first PivotTable", "pivot"],
            ["Rows, columns, values", "pivot"],
            ["Summarise values by", "pivot"],
            ["Sort and filter a pivot", "pivot"],
            ["Grouping dates", "pivot"],
            ["Show Values As", "pivot"],
            ["Calculated fields", "pivot"],
            ["Layout and totals", "pivot"],
            ["Refresh and change source", "choice"],
            ["Show details", "pivot"],
            ["Slicers and timelines", "pivot"],
            ["GETPIVOTDATA", "guided"],
            ["PivotCharts", "chart"],
            ["Case: Coffee chain", "case"],
        ],
    ],
    [
        [
            "charts",
            "Charts",
            "chart-column",
            "#2c6a86",
            "Pick the right chart, build it from the right range and make it say one thing.",
        ],
        [
            ["Choosing a chart", "chart"],
            ["Column and bar", "chart"],
            ["Line charts", "chart"],
            ["Pie, used carefully", "chart"],
            ["Chart elements", "chart"],
            ["Switch rows and columns", "chart"],
            ["Add a series", "chart"],
            ["Styles, layouts and alt text", "format"],
            ["Combo and secondary axis", "chart"],
            ["Scatter", "chart"],
            ["Sparklines", "guided"],
            ["Dynamic charts", "chart"],
            ["Case: Monthly sales pack", "case"],
        ],
    ],
    [
        [
            "workbook-setup-and-printing",
            "Workbook setup and printing",
            "file-down",
            "#6a5d4d",
            "Open, set up, print and save a workbook the way the reader needs it.",
        ],
        [
            ["Open a text or CSV file", "guided"],
            ["Hyperlinks", "guided"],
            ["Views, properties and Show Formulas", "choice"],
            ["Page setup", "guided"],
            ["Print area and titles", "guided"],
            ["Headers and footers", "guided"],
            ["Page breaks", "guided"],
            ["Print settings", "choice"],
            ["Save in other formats", "choice"],
            ["Inspect before you send", "choice"],
            ["Case: Print the invoice", "case"],
        ],
    ],
    [
        [
            "keyboard",
            "Keyboard",
            "keyboard",
            "#3d4a5c",
            "The keys that matter, drilled until the hand finds them, then used in timed runs.",
        ],
        [
            ["Move and select", "drill"],
            ["Edit without the mouse", "drill"],
            ["Fill and copy", "drill"],
            ["Formatting keys", "drill"],
            ["Formula keys", "drill"],
            ["Rows, columns and sheets", "drill"],
            ["Tables and filters", "drill"],
            ["KeyTips", "drill"],
            ["Mac and Windows", "choice"],
            ["Run: Clean a list", "run"],
            ["Run: Build a summary", "run"],
            ["Run: Format a report", "run"],
        ],
    ],
];

export const COURSES: Course[] = [
    { id: "starter", name: "Excel starter", free: true, units: ["grid-basics", "formatting"] },
    {
        id: "core",
        name: "Excel foundations",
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
        id: "data",
        name: "Data analysis",
        free: false,
        units: ["tables", "dynamic-arrays", "pivottables", "charts", "conditional-formatting"],
    },
    {
        id: "cert",
        name: "Excel Associate exam practice",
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
    { id: "keys", name: "Keyboard only", free: false, units: ["keyboard", "grid-basics"] },
];

/** An exercise slug from its title, such as "lock-it-with-dollar" for "Lock it with $". */
export function exerciseSlug(title: string): string {
    return title
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/\$/g, " dollar ")
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

const minutesFor = (format: Format): number => (format === "case" ? 15 : 6);

const freeUnits = new Set(COURSES.filter((course) => course.free).flatMap((c) => c.units));

export const UNITS: Unit[] = OUTLINE.map(([[slug, name, icon, color, summary], rows]) => {
    const exercises = rows.map(([title, format], index) => ({
        id: `${slug}/${exerciseSlug(title)}`,
        title,
        format,
        minutes: minutesFor(format),
        free: freeUnits.has(slug) || index === 0,
    }));
    const minutes = exercises.reduce((sum, exercise) => sum + exercise.minutes, 0);
    return { slug, name, icon, color, summary, exercises, minutes };
});

export const EXERCISE_COUNT = UNITS.reduce((sum, unit) => sum + unit.exercises.length, 0);

export const unitBySlug = (slug: string): Unit | undefined =>
    UNITS.find((unit) => unit.slug === slug);

export const coursesWith = (slug: string): Course[] =>
    COURSES.filter((course) => course.units.includes(slug));
