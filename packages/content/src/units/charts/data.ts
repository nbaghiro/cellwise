// Sheets and solution actions the Charts exercises share.
import type { SheetSpec, SolutionAction } from "@cellwise/exercises";
import type { PickChart } from "@cellwise/exercises/formats/chart";

export const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
] as const;

/** A shop's revenue for the year: it roughly doubles, with a dip in August. */
export const REVENUE = [
    18000, 21600, 25200, 22200, 25800, 29400, 26400, 24000, 33600, 30600, 34200, 37800,
] as const;

export const ORDERS = [210, 236, 262, 241, 268, 290, 271, 255, 322, 301, 330, 352] as const;

export const COSTS = [
    14500, 15200, 16800, 15900, 17100, 18600, 17900, 17400, 20100, 19500, 20800, 22300,
] as const;

type CellFormat = NonNullable<SheetSpec["formats"]>[string];

const cur: CellFormat = { number: "currency" };
const R = (row: number) => String(row);

/** Months in column A, then one column per series, header in row 1. */
export function monthSheet(
    columns: readonly (readonly [header: string, values: readonly number[], money: boolean])[],
    options: {
        readonly rows?: number;
        readonly start?: string;
        /** Locks only the labels and headers, so the values can be formatted. */
        readonly editable?: boolean;
    } = {},
): SheetSpec {
    const letters = ["B", "C", "D", "E"];
    const cells: Record<string, string | number> = { A1: "Month" };
    const formats: Record<string, CellFormat> = {};
    const count = options.rows ?? 12;
    MONTHS.slice(0, count).forEach((m, i) => {
        cells[`A${R(i + 2)}`] = m;
    });
    columns.forEach(([header, values, money], c) => {
        const col = letters[c] ?? "B";
        cells[`${col}1`] = header;
        values.slice(0, count).forEach((v, i) => {
            cells[`${col}${R(i + 2)}`] = v;
            if (money) formats[`${col}${R(i + 2)}`] = cur;
        });
    });
    const last = letters[columns.length - 1] ?? "B";
    return {
        rows: Math.max(count + 2, 14),
        cols: columns.length + 2,
        widths: { A: 80, B: 112, C: 112, D: 112 },
        cells,
        formats,
        headers: [`A1:${last}1`],
        locked: options.editable
            ? [`A1:${last}1`, `A2:A${R(count + 1)}`]
            : [`A1:${last}${R(count + 1)}`],
        start: options.start ?? "A1",
    };
}

/** Clicks a chart card in a pick step. */
export const pickChart = (type: PickChart): SolutionAction => ({
    do: "click",
    testid: "fmt-chart-pick",
    attr: "data-value",
    value: type,
});

/**
 * Builds a chart in a build step: choose the type first, then select the range so the keys reach
 * the grid, then insert.
 */
export const buildChart = (type: PickChart, range: string): SolutionAction[] => [
    { do: "click", testid: "fmt-chart-type", attr: "data-value", value: type },
    { do: "select", range },
    { do: "keys", shortcut: "insertChart" },
];
