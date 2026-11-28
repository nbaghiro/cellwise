// A1 addresses and rectangular ranges. Rows and columns are zero-based inside the grid.

export interface CellAddress {
    row: number;
    col: number;
}

export interface CellRange {
    top: number;
    left: number;
    bottom: number;
    right: number;
}

export function columnName(col: number): string {
    let name = "";
    let n = col + 1;
    while (n > 0) {
        const rem = (n - 1) % 26;
        name = String.fromCharCode(65 + rem) + name;
        n = Math.floor((n - 1) / 26);
    }
    return name;
}

export function columnIndex(name: string): number {
    let n = 0;
    for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
}

export function toA1(row: number, col: number): string {
    return `${columnName(col)}${String(row + 1)}`;
}

/** Parses "B2" or "$B$2"; null for anything else. */
export function parseA1(text: string): CellAddress | null {
    const m = /^\$?([A-Z]{1,3})\$?(\d{1,7})$/i.exec(text.trim());
    if (!m?.[1] || !m[2]) return null;
    const row = Number(m[2]) - 1;
    if (row < 0) return null;
    return { row, col: columnIndex(m[1]) };
}

export function rangeOf(a: CellAddress, b: CellAddress = a): CellRange {
    return {
        top: Math.min(a.row, b.row),
        left: Math.min(a.col, b.col),
        bottom: Math.max(a.row, b.row),
        right: Math.max(a.col, b.col),
    };
}

/** Parses "B2", "B2:D5" or "$B$2:$D$5"; null for anything else. */
export function parseRange(text: string): CellRange | null {
    const [first, second, extra] = text.split(":");
    if (first === undefined || extra !== undefined) return null;
    const a = parseA1(first);
    const b = second === undefined ? a : parseA1(second);
    return a && b ? rangeOf(a, b) : null;
}

export function isSingleCell(range: CellRange): boolean {
    return range.top === range.bottom && range.left === range.right;
}

/** "B2" for one cell, "B2:D5" for a block. */
export function rangeLabel(range: CellRange): string {
    const start = toA1(range.top, range.left);
    return isSingleCell(range) ? start : `${start}:${toA1(range.bottom, range.right)}`;
}

export function inRange(range: CellRange, row: number, col: number): boolean {
    return row >= range.top && row <= range.bottom && col >= range.left && col <= range.right;
}

/** Every A1 address in the range, row by row. */
export function addressesIn(range: CellRange): string[] {
    const out: string[] = [];
    for (let r = range.top; r <= range.bottom; r++)
        for (let c = range.left; c <= range.right; c++) out.push(toA1(r, c));
    return out;
}

/** A sheet name as a formula writes it: quoted when it has anything but letters, digits or _. */
export function sheetPrefix(sheet: string): string {
    return /^[A-Za-z_][A-Za-z0-9_.]*$/.test(sheet)
        ? `${sheet}!`
        : `'${sheet.replace(/'/g, "''")}'!`;
}
