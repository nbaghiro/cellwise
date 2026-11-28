// The function reference, ported from MO.FNS in .scratchpad/simple/more.js. Each function has a
// small sheet with its formula in one cell, and the exercises that focus on it by id. Ids the
// catalogue doesn't have yet are left out when the page is drawn.

export type FnCategory = "Maths" | "Statistics" | "Logic" | "Conditional" | "Lookup" | "Text";

export interface RefFunction {
    readonly name: string;
    readonly category: FnCategory;
    /** Without the leading "=". */
    readonly syntax: string;
    readonly description: string;
    /** The example's inputs by cell. */
    readonly cells: Readonly<Record<string, string | number>>;
    /** The cell that holds the formula. */
    readonly cell: string;
    readonly formula: string;
    /** Exercise ids, "unit/slug". */
    readonly practise: readonly string[];
}

const fn = (
    name: string,
    category: FnCategory,
    syntax: string,
    description: string,
    cells: Readonly<Record<string, string | number>>,
    cell: string,
    formula: string,
    practise: readonly string[],
): RefFunction => ({ name, category, syntax, description, cells, cell, formula, practise });

const MONTHS = { A1: "Jan", B1: 420, A2: "Feb", B2: 385, A3: "Mar", B3: 510 };
const DAYS = { A1: "Mon", B1: 12, A2: "Tue", B2: 18, A3: "Wed", B3: 9 };
const SCORES = { A1: "Ana", B1: 4, A2: "Ben", B2: "absent", A3: "Chen", B3: 7 };
const REGIONS = { A1: "North", B1: 120, A2: "South", B2: 80, A3: "East", B3: 145 };
const ITEMS = { A1: "Pen", A2: "Tape", A3: "Clip" };
const INVOICE = { A1: "INV-2026-0042" };

/** The first function, shown when the path names none or one the reference doesn't have. */
export const FIRST_FUNCTION = fn(
    "SUM",
    "Maths",
    "SUM(number1, [number2], ...)",
    "Adds numbers, cells and ranges.",
    MONTHS,
    "B4",
    "=SUM(B1:B3)",
    ["everyday-functions/sum-average-count"],
);

export const FUNCTIONS: readonly RefFunction[] = [
    FIRST_FUNCTION,
    fn(
        "AVERAGE",
        "Statistics",
        "AVERAGE(number1, [number2], ...)",
        "Returns the mean. Empty cells and text are ignored.",
        DAYS,
        "B4",
        "=AVERAGE(B1:B3)",
        ["everyday-functions/sum-average-count"],
    ),
    fn(
        "COUNT",
        "Statistics",
        "COUNT(value1, [value2], ...)",
        "Counts the cells that hold numbers.",
        SCORES,
        "B4",
        "=COUNT(B1:B3)",
        ["everyday-functions/sum-average-count"],
    ),
    fn(
        "COUNTA",
        "Statistics",
        "COUNTA(value1, [value2], ...)",
        "Counts the cells that aren't empty.",
        SCORES,
        "B4",
        "=COUNTA(B1:B3)",
        ["everyday-functions/counta-and-countblank"],
    ),
    fn(
        "MIN",
        "Statistics",
        "MIN(number1, [number2], ...)",
        "Returns the smallest number.",
        REGIONS,
        "B4",
        "=MIN(B1:B3)",
        ["everyday-functions/min-max-large"],
    ),
    fn(
        "MAX",
        "Statistics",
        "MAX(number1, [number2], ...)",
        "Returns the largest number.",
        REGIONS,
        "B4",
        "=MAX(B1:B3)",
        ["everyday-functions/min-max-large"],
    ),
    fn(
        "ROUND",
        "Maths",
        "ROUND(number, num_digits)",
        "Rounds to a number of digits. Negative digits round to tens, hundreds and so on.",
        { A1: "Price", B1: 3.14159 },
        "B2",
        "=ROUND(B1,2)",
        ["everyday-functions/rounding"],
    ),
    fn(
        "MOD",
        "Maths",
        "MOD(number, divisor)",
        "Returns the remainder after division. Handy for every-other-row patterns.",
        { A1: "Row", B1: 17 },
        "B2",
        "=MOD(B1,5)",
        [],
    ),
    fn(
        "IF",
        "Logic",
        "IF(test, value_if_true, [value_if_false])",
        "Returns one value when a test is TRUE and another when it's FALSE.",
        { A1: "Score", B1: 72 },
        "B2",
        '=IF(B1>=50,"Pass","Try again")',
        ["everyday-functions/if"],
    ),
    fn(
        "AND",
        "Logic",
        "AND(test1, [test2], ...)",
        "TRUE only when every test is TRUE.",
        { A1: "Score", B1: 72, A2: "Late", B2: 0 },
        "B3",
        "=AND(B1>50,B2=0)",
        ["everyday-functions/and-or-not"],
    ),
    fn(
        "OR",
        "Logic",
        "OR(test1, [test2], ...)",
        "TRUE when any test is TRUE.",
        { A1: "Score", B1: 30, A2: "Retake", B2: 1 },
        "B3",
        "=OR(B1>50,B2=1)",
        ["everyday-functions/and-or-not"],
    ),
    fn(
        "IFERROR",
        "Logic",
        "IFERROR(value, value_if_error)",
        "Shows your own value instead of an error. Use it sparingly, because it hides real mistakes too.",
        { A1: "Sales", B1: 900, A2: "Visits", B2: 0 },
        "B3",
        '=IFERROR(B1/B2,"No visits")',
        ["formulas/catching-errors", "lookups/when-nothing-is-found"],
    ),
    fn(
        "SUMIF",
        "Conditional",
        "SUMIF(range, criteria, [sum_range])",
        "Adds the cells that meet one condition. SUMIFS does the same for several conditions.",
        { A1: "North", B1: 120, A2: "South", B2: 80, A3: "North", B3: 45 },
        "B4",
        '=SUMIF(A1:A3,"North",B1:B3)',
        ["everyday-functions/sumifs"],
    ),
    fn(
        "SUMIFS",
        "Conditional",
        "SUMIFS(sum_range, criteria_range1, criteria1, ...)",
        "Adds the cells that meet every condition you give it. The range to add comes first.",
        {
            A1: "North",
            B1: "Paid",
            C1: 120,
            A2: "North",
            B2: "Due",
            C2: 80,
            A3: "South",
            B3: "Paid",
            C3: 45,
        },
        "C4",
        '=SUMIFS(C1:C3,A1:A3,"North",B1:B3,"Paid")',
        ["everyday-functions/sumifs"],
    ),
    fn(
        "COUNTIF",
        "Conditional",
        "COUNTIF(range, criteria)",
        "Counts the cells that meet one condition. COUNTIFS takes several.",
        { A1: "Paid", B1: 120, A2: "Due", B2: 80, A3: "Paid", B3: 45 },
        "B4",
        '=COUNTIF(A1:A3,"Paid")',
        ["everyday-functions/countifs"],
    ),
    fn(
        "AVERAGEIF",
        "Conditional",
        "AVERAGEIF(range, criteria, [average_range])",
        "Averages the cells that meet one condition.",
        { A1: "North", B1: 120, A2: "South", B2: 80, A3: "North", B3: 40 },
        "B4",
        '=AVERAGEIF(A1:A3,"North",B1:B3)',
        ["everyday-functions/averageifs-maxifs-minifs"],
    ),
    fn(
        "XLOOKUP",
        "Lookup",
        "XLOOKUP(lookup, lookup_array, return_array, [if_not_found])",
        "Finds a value in one range and returns the matching value from another.",
        { A1: "P-101", B1: 4.5, A2: "P-102", B2: 1.2, A3: "P-103", B3: 8 },
        "B4",
        '=XLOOKUP("P-103",A1:A3,B1:B3,"Not found")',
        ["lookups/look-it-up", "lookups/when-nothing-is-found"],
    ),
    fn(
        "VLOOKUP",
        "Lookup",
        "VLOOKUP(lookup, table, col_index, [range_lookup])",
        "Looks down the first column of a table. Add FALSE for an exact match, or it guesses.",
        { A1: "Pen", B1: 1.2, A2: "Tape", B2: 3.1, A3: "Clip", B3: 0.4 },
        "B4",
        '=VLOOKUP("Tape",A1:B3,2,FALSE)',
        ["lookups/vlookup-exact-match", "lookups/the-approximate-match-trap"],
    ),
    fn(
        "INDEX",
        "Lookup",
        "INDEX(array, row_num, [column_num])",
        "Returns the value at a position in a range.",
        ITEMS,
        "B1",
        "=INDEX(A1:A3,2)",
        ["lookups/index-and-match"],
    ),
    fn(
        "MATCH",
        "Lookup",
        "MATCH(lookup, lookup_array, [match_type])",
        "Returns the position of a value. Use 0 for an exact match.",
        ITEMS,
        "B1",
        '=MATCH("Clip",A1:A3,0)',
        ["lookups/index-and-match", "lookups/xmatch"],
    ),
    fn(
        "LEFT",
        "Text",
        "LEFT(text, [num_chars])",
        "Returns the first characters of some text.",
        INVOICE,
        "B1",
        "=LEFT(A1,3)",
        ["text/left-right-mid"],
    ),
    fn(
        "MID",
        "Text",
        "MID(text, start, num_chars)",
        "Returns characters from the middle of some text.",
        INVOICE,
        "B1",
        "=MID(A1,5,4)",
        ["text/left-right-mid"],
    ),
    fn(
        "LEN",
        "Text",
        "LEN(text)",
        "Counts the characters, spaces included.",
        { A1: "  Ada Lovelace " },
        "B1",
        "=LEN(A1)",
        ["text/len-find-search"],
    ),
    fn(
        "TRIM",
        "Text",
        "TRIM(text)",
        "Removes extra spaces, leaving single spaces between words.",
        { A1: "  Ada   Lovelace " },
        "B1",
        "=TRIM(A1)",
        ["text/trim-and-clean"],
    ),
    fn(
        "PROPER",
        "Text",
        "PROPER(text)",
        "Capitalises the first letter of each word.",
        { A1: "grace hopper" },
        "B1",
        "=PROPER(A1)",
        ["text/upper-lower-proper"],
    ),
    fn(
        "TEXTBEFORE",
        "Text",
        "TEXTBEFORE(text, delimiter)",
        "Returns the text before a delimiter.",
        { A1: "ada@example.com" },
        "B1",
        '=TEXTBEFORE(A1,"@")',
        ["text/text-functions"],
    ),
    fn(
        "TEXTJOIN",
        "Text",
        "TEXTJOIN(delimiter, ignore_empty, text1, ...)",
        "Joins text with a delimiter between each piece.",
        { A1: "Ada", A2: "Grace", A3: "Alan" },
        "B1",
        '=TEXTJOIN(", ",TRUE,A1:A3)',
        ["formulas/joining-text", "text/concat-and-textjoin"],
    ),
    fn(
        "SUBSTITUTE",
        "Text",
        "SUBSTITUTE(text, old, new)",
        "Replaces some text with other text.",
        { A1: "2026/11/26" },
        "B1",
        '=SUBSTITUTE(A1,"/","-")',
        ["text/substitute-and-replace"],
    ),
];

export const CATEGORIES: readonly ("All" | FnCategory)[] = [
    "All",
    ...new Set(FUNCTIONS.map((f) => f.category)),
];

/** The function a path names, in any case, or null. */
export const findFunction = (name: string | undefined): RefFunction | null =>
    name ? (FUNCTIONS.find((f) => f.name === name.toUpperCase()) ?? null) : null;
