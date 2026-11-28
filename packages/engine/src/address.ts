export const MAX_ROWS = 1048576;
export const MAX_COLS = 16384;

export function colName(c: number): string {
    let s = "";
    let n = c + 1;
    while (n > 0) {
        const m = (n - 1) % 26;
        s = String.fromCharCode(65 + m) + s;
        n = Math.floor((n - 1) / 26);
    }
    return s;
}

export function colIndex(s: string): number {
    let n = 0;
    for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
}

export interface CellAddress {
    row: number;
    col: number;
}

export function formatAddress(row: number, col: number): string {
    return colName(col) + String(row + 1);
}

const ADDR = /^\$?([A-Za-z]{1,3})\$?(\d{1,7})$/;

export function parseAddress(a: string): CellAddress | null {
    const m = ADDR.exec(a.trim());
    if (!m?.[1] || !m[2]) return null;
    const row = parseInt(m[2], 10) - 1;
    const col = colIndex(m[1]);
    if (row < 0 || row >= MAX_ROWS || col >= MAX_COLS) return null;
    return { row, col };
}

export interface RangeAddress {
    r1: number;
    c1: number;
    r2: number;
    c2: number;
}

/** Parses "A1" or "A1:C5" (no sheet). */
export function parseRange(a: string): RangeAddress | null {
    const [p, q] = a.split(":");
    const s = parseAddress(p ?? "");
    if (!s) return null;
    const e = q === undefined ? s : parseAddress(q);
    if (!e) return null;
    return {
        r1: Math.min(s.row, e.row),
        c1: Math.min(s.col, e.col),
        r2: Math.max(s.row, e.row),
        c2: Math.max(s.col, e.col),
    };
}

export function formatRange(r: RangeAddress): string {
    const a = formatAddress(r.r1, r.c1);
    return r.r1 === r.r2 && r.c1 === r.c2 ? a : `${a}:${formatAddress(r.r2, r.c2)}`;
}

/** Quotes a sheet name for use in a formula when it needs it. */
export function quoteSheet(name: string): string {
    return /^[A-Za-z_][A-Za-z0-9_.]*$/.test(name) && !ADDR.test(name)
        ? name
        : `'${name.replace(/'/g, "''")}'`;
}
