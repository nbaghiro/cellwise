// The orders table several Data tools exercises share, and a helper that lays rows out as a sheet.
import type { CellInput, SheetSpec } from "@cellwise/exercises";

export const cur = { number: "currency" } as const;
export const R = (row: number) => String(row);

export const COLUMNS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;

/** Order, Region, Rep, Product, Amount. */
export type OrderRow = readonly [string, string, string, string, number];

export const ORDER_HEADERS = ["Order", "Region", "Rep", "Product", "Amount"] as const;

export const ORDER_ROWS: readonly OrderRow[] = [
    ["SO-1041", "North", "Ana", "Laptop", 1280],
    ["SO-1042", "East", "Ben", "Monitor", 315],
    ["SO-1043", "South", "Chen", "Laptop", 2140],
    ["SO-1044", "West", "Dee", "Dock", 95],
    ["SO-1045", "East", "Ana", "Laptop", 1875],
    ["SO-1046", "North", "Ben", "Monitor", 420],
    ["SO-1047", "West", "Chen", "Monitor", 760],
    ["SO-1048", "South", "Dee", "Dock", 640],
    ["SO-1049", "East", "Chen", "Dock", 180],
    ["SO-1050", "North", "Dee", "Laptop", 1490],
];

/** Header row in row 1 and data from row 2, one column per value. */
export function tableCells(
    headers: readonly string[],
    rows: readonly (readonly CellInput[])[],
): Record<string, CellInput> {
    const cells: Record<string, CellInput> = {};
    headers.forEach((h, c) => {
        cells[`${COLUMNS[c] ?? "A"}1`] = h;
    });
    rows.forEach((row, r) => {
        row.forEach((value, c) => {
            cells[`${COLUMNS[c] ?? "A"}${R(r + 2)}`] = value;
        });
    });
    return cells;
}

/** The orders table in A1:E11, in the given order, with room for totals underneath. */
export function ordersSheet(
    rows: readonly OrderRow[] = ORDER_ROWS,
    extra: Partial<SheetSpec> = {},
): SheetSpec {
    const last = rows.length + 1;
    return {
        rows: last + 3,
        cols: 7,
        widths: { A: 90, B: 80, C: 70, D: 90, E: 90 },
        headers: ["A1:E1"],
        locked: [`A1:E${R(last)}`],
        start: "A2",
        ...extra,
        cells: { ...tableCells(ORDER_HEADERS, rows), ...extra.cells },
        formats: {
            ...Object.fromEntries(rows.map((_, i) => [`E${R(i + 2)}`, cur])),
            ...extra.formats,
        },
    };
}
