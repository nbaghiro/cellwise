// Where Excel's keys land: Ctrl+arrow edges, the current region and the last used cell. Pure
// functions over a "is this cell filled" test, so they run without a DOM.
import type { CellAddress, CellRange } from "./address";
import { parseA1 } from "./address";

export interface Bounds {
    readonly rows: number;
    readonly cols: number;
}

export type Filled = (row: number, col: number) => boolean;

const inside = (b: Bounds, r: number, c: number) => r >= 0 && c >= 0 && r < b.rows && c < b.cols;

/** Ctrl+arrow: to the end of a filled block, to the start of the next one, or to the sheet edge. */
export function edge(
    filled: Filled,
    bounds: Bounds,
    from: CellAddress,
    dr: number,
    dc: number,
): CellAddress {
    let r = from.row + dr;
    let c = from.col + dc;
    if (!inside(bounds, r, c)) return from;
    if (filled(from.row, from.col) && filled(r, c)) {
        while (inside(bounds, r + dr, c + dc) && filled(r + dr, c + dc)) {
            r += dr;
            c += dc;
        }
        return { row: r, col: c };
    }
    while (!filled(r, c) && inside(bounds, r + dr, c + dc)) {
        r += dr;
        c += dc;
    }
    return { row: r, col: c };
}

/** Ctrl+A inside data: the block of filled cells around the cell, joined across diagonals. */
export function currentRegion(filled: Filled, bounds: Bounds, at: CellAddress): CellRange {
    let { row: top, col: left } = at;
    let bottom = top;
    let right = left;
    const any = (r1: number, r2: number, c1: number, c2: number) => {
        for (let r = r1; r <= r2; r++)
            for (let c = c1; c <= c2; c++) if (inside(bounds, r, c) && filled(r, c)) return true;
        return false;
    };
    let grew = true;
    while (grew) {
        grew = false;
        if (top > 0 && any(top - 1, top - 1, left - 1, right + 1)) {
            top--;
            grew = true;
        }
        if (bottom < bounds.rows - 1 && any(bottom + 1, bottom + 1, left - 1, right + 1)) {
            bottom++;
            grew = true;
        }
        if (left > 0 && any(top - 1, bottom + 1, left - 1, left - 1)) {
            left--;
            grew = true;
        }
        if (right < bounds.cols - 1 && any(top - 1, bottom + 1, right + 1, right + 1)) {
            right++;
            grew = true;
        }
    }
    return { top, left, bottom, right };
}

/** Ctrl+End: the last used row and the last used column, which may be an empty cell. */
export function lastUsed(used: readonly string[]): CellAddress {
    let row = 0;
    let col = 0;
    for (const addr of used) {
        const at = parseA1(addr);
        if (!at) continue;
        row = Math.max(row, at.row);
        col = Math.max(col, at.col);
    }
    return { row, col };
}

/** Rows and columns of tab-separated text, as a spreadsheet copies it. */
export function parseTsv(text: string): string[][] {
    const rows = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
    return rows.map((row) => row.split("\t"));
}

export const toTsv = (rows: readonly (readonly string[])[]): string =>
    rows.map((row) => row.join("\t")).join("\n");
