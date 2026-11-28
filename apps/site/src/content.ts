import { isIconName } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import { COURSES as OUTLINE_COURSES, UNITS as OUTLINE_UNITS } from "@cellwise/content/outline";
import type { UnitSlug } from "@cellwise/content/outline";

// The launch catalogue as the site needs it: units and courses from the outline in
// @cellwise/content, with each exercise's title and format from catalog-review.md section 5.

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

type Row = [title: string, format: Format, slug?: string];

// Each unit's exercises from catalog-review.md, by title and format, until the unit folders in
// @cellwise/content are written.
const ROWS: Record<UnitSlug, Row[]> = {
    "grid-basics": [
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
    formatting: [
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
    "conditional-formatting": [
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
    tables: [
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
    formulas: [
        ["Order of operations", "predict"],
        ["Joining text", "guided"],
        ["Comparing values", "explore"],
        ["Fill down", "guided"],
        ["Lock it with $", "guided"],
        ["Mixed references", "guided"],
        ["Reading errors", "fix"],
        ["Catching errors", "guided"],
        ["Other sheets", "guided"],
        ["3-D references", "guided", "three-d-references"],
        ["Other workbooks", "concept"],
        ["Named ranges", "guided"],
        ["Fix the budget", "fix"],
        ["Case: Café books", "case"],
    ],
    "everyday-functions": [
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
    text: [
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
    "dates-and-times": [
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
    lookups: [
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
    "data-tools": [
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
    "dynamic-arrays": [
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
    pivottables: [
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
    charts: [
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
    "workbook-setup-and-printing": [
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
    keyboard: [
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
};

export const COURSES: Course[] = OUTLINE_COURSES.map((course) => ({
    id: course.slug,
    name: course.title,
    free: course.free,
    units: [...course.units],
}));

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

const iconFor = (name: string): IconName => {
    if (!isIconName(name)) throw new Error(`No icon ${name} in @cellwise/brand`);
    return name;
};

export const UNITS: Unit[] = OUTLINE_UNITS.map(({ slug, title, blurb, icon, color, planned }) => {
    const rows = ROWS[slug];
    if (rows.length !== planned) {
        throw new Error(`${slug} lists ${String(rows.length)} exercises, not ${String(planned)}`);
    }
    const exercises = rows.map(([name, format, own], index) => ({
        id: `${slug}/${own ?? exerciseSlug(name)}`,
        title: name,
        format,
        minutes: minutesFor(format),
        free: freeUnits.has(slug) || index === 0,
    }));
    const minutes = exercises.reduce((sum, exercise) => sum + exercise.minutes, 0);
    return { slug, name: title, icon: iconFor(icon), color, summary: blurb, exercises, minutes };
});

export const EXERCISE_COUNT = UNITS.reduce((sum, unit) => sum + unit.exercises.length, 0);

export const unitBySlug = (slug: string): Unit | undefined =>
    UNITS.find((unit) => unit.slug === slug);

/** A unit the page names in its own code, so a missing one is a build error. */
export function getUnit(slug: string): Unit {
    const unit = unitBySlug(slug);
    if (!unit) throw new Error(`No unit ${slug}`);
    return unit;
}

export const coursesWith = (slug: string): Course[] =>
    COURSES.filter((course) => course.units.includes(slug));
