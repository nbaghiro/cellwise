// The coffee chain's sales that every exercise in this unit pivots, made from a fixed seed so the
// answers never move, plus small helpers that work out those answers.
import type { SheetSpec, SolutionAction } from "@cellwise/exercises";
import type { PivotRecord } from "@cellwise/exercises/formats/pivot";

export const STORES = ["Downtown", "Harbour", "Campus", "Airport"] as const;
export const PRODUCTS = ["Coffee", "Tea", "Pastries", "Sandwiches"] as const;
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"] as const;

const PRICE: Readonly<Record<string, number>> = {
    Coffee: 4,
    Tea: 3.5,
    Pastries: 3.75,
    Sandwiches: 8.5,
};

/** What each item costs the chain to make, for profit. */
const COST: Readonly<Record<string, number>> = {
    Coffee: 1.2,
    Tea: 0.8,
    Pastries: 1.9,
    Sandwiches: 5.6,
};

/** How busy each store is for each product, so the answers differ from question to question. */
const BASE: Readonly<Record<string, Readonly<Record<string, number>>>> = {
    Downtown: { Coffee: 900, Tea: 260, Pastries: 380, Sandwiches: 300 },
    Harbour: { Coffee: 640, Tea: 310, Pastries: 470, Sandwiches: 220 },
    Campus: { Coffee: 820, Tea: 450, Pastries: 300, Sandwiches: 160 },
    Airport: { Coffee: 560, Tea: 200, Pastries: 260, Sandwiches: 420 },
};

/** A small linear congruential generator, so the data is the same on every run. */
function seeded(seed: number): () => number {
    let s = seed >>> 0 || 1;
    return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** 96 rows: every store, product and month from January to June. */
export const SALES: readonly PivotRecord[] = (() => {
    const r = seeded(2026);
    const rows: PivotRecord[] = [];
    for (const store of STORES)
        for (const product of PRODUCTS)
            MONTHS.forEach((month, m) => {
                const base = BASE[store]?.[product] ?? 0;
                // Campus is quiet in the summer months, when students are away.
                const season = store === "Campus" && m >= 4 ? 0.55 : 1 + m * 0.03;
                const units = Math.round(base * season * (0.9 + r() * 0.2));
                rows.push({
                    Store: store,
                    Product: product,
                    Month: month,
                    Quarter: m < 3 ? "Q1" : "Q2",
                    Units: units,
                    Revenue: round2(units * (PRICE[product] ?? 0)),
                });
            });
    return rows;
})();

/** The same rows with what the items cost, and the Profit a calculated field adds. */
export const SALES_WITH_PROFIT: readonly PivotRecord[] = SALES.map((row) => {
    const cost = round2(Number(row["Units"]) * (COST[String(row["Product"])] ?? 0));
    return { ...row, Cost: cost, Profit: round2(Number(row["Revenue"]) - cost) };
});

const WEEK_STARTS = (() => {
    const out: { date: string; month: string; quarter: string }[] = [];
    const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    // 5 January 2026 is a Monday; 26 weeks run to the end of June.
    const day = new Date(Date.UTC(2026, 0, 5));
    for (let w = 0; w < 26; w++) {
        const m = day.getUTCMonth();
        out.push({
            date: `${String(day.getUTCDate())} ${names[m] ?? ""} 2026`,
            month: names[m] ?? "",
            quarter: m < 3 ? "Qtr1" : "Qtr2",
        });
        day.setUTCDate(day.getUTCDate() + 7);
    }
    return out;
})();

/**
 * Weekly takings by store, with Months and Quarters as Excel adds them when the Date field is
 * grouped.
 */
export const WEEKLY: readonly PivotRecord[] = (() => {
    const r = seeded(511);
    const rows: PivotRecord[] = [];
    for (const store of STORES)
        WEEK_STARTS.forEach((week, w) => {
            const base = Object.values(BASE[store] ?? {}).reduce((a, b) => a + b, 0);
            const spring = week.month === "Mar" || week.month === "Apr" ? 1.12 : 1;
            const quiet = store === "Campus" && w >= 17 ? 0.5 : 1;
            rows.push({
                Date: week.date,
                Months: week.month,
                Quarters: week.quarter,
                Store: store,
                Revenue: round2(base * 1.1 * spring * quiet * (0.92 + r() * 0.16)),
            });
        });
    return rows;
})();

/** A cell and its input, for building a sheet's cells from a list. */
export type CellEntry = readonly [string, string | number];

/** A cell and its format, for building a sheet's formats from a list. */
export type FormatEntry = readonly [string, NonNullable<SheetSpec["formats"]>[string]];

type Filter = Readonly<Record<string, string>>;

const matches = (row: PivotRecord, where: Filter) =>
    Object.entries(where).every(([field, value]) => String(row[field]) === value);

/** Totals of a number field by one grouping field, after an optional filter. */
export function totals(
    rows: readonly PivotRecord[],
    by: string,
    value: string,
    where: Filter = {},
): Map<string, number> {
    const out = new Map<string, number>();
    for (const row of rows)
        if (matches(row, where)) {
            const key = String(row[by]);
            out.set(key, round2((out.get(key) ?? 0) + Number(row[value])));
        }
    return out;
}

/** The group with the largest total. */
export function top(
    rows: readonly PivotRecord[],
    by: string,
    value: string,
    where: Filter = {},
): string {
    return [...totals(rows, by, value, where)].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

/** One total, such as Harbour's revenue. */
export function total(rows: readonly PivotRecord[], value: string, where: Filter = {}): number {
    return round2(rows.filter((r) => matches(r, where)).reduce((a, r) => a + Number(r[value]), 0));
}

/** The fields of a source, in the order the field list shows them. */
export const fieldsOf = (rows: readonly PivotRecord[]): string[] => Object.keys(rows[0] ?? {});

/** A total as a PivotTable formatted as currency shows it: "$46,381.50". */
export const money = (n: number): string =>
    `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** A share to one decimal place: "24.8%". */
export const percent = (n: number): string => `${(n * 100).toFixed(1)}%`;

/** Ticks a field in the field list: numbers go to Values, text to Rows, then Columns. */
export const tick = (field: string): SolutionAction => ({
    do: "click",
    testid: "fmt-pivot-field-check",
    attr: "data-field",
    value: field,
});

/** Moves a field into Filters with the F key, then chooses one value in its dropdown. */
export const filterTo = (field: string, value: string): SolutionAction[] => [
    { do: "click", testid: "fmt-pivot-field", attr: "data-field", value: field },
    { do: "press", key: "f" },
    { do: "click", testid: "fmt-pivot-quarter-filter", attr: "data-field", value: field },
    { do: "type", text: value },
    { do: "press", key: "Enter" },
];

/** Picks the answer the PivotTable shows, then checks it. */
export const pick = (value: string): SolutionAction => ({
    do: "click",
    testid: "fmt-pivot-answer",
    attr: "data-value",
    value,
});
