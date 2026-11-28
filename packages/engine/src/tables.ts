import { toText } from "./coerce";
import { CellError, ERR, RefValue, type Scalar, type Value } from "./values";

/** An Excel table: the first row holds the headers, and the last row the totals when it has them. */
export interface TableDef {
    name: string;
    sheet: number;
    r1: number;
    c1: number;
    r2: number;
    c2: number;
    totals: boolean;
}

const unescape = (s: string) => s.replace(/'(.)/g, "$1").trim();

/** Splits `[#Headers],[Price]:[Qty]` into its bracketed items and the colons between them. */
function items(inner: string): string[] {
    const out: string[] = [];
    let i = 0;
    while (i < inner.length) {
        const ch = inner.charAt(i);
        if (ch === "[") {
            let j = i + 1;
            while (j < inner.length && inner.charAt(j) !== "]")
                j += inner.charAt(j) === "'" ? 2 : 1;
            out.push(inner.slice(i + 1, j));
            i = j + 1;
        } else if (ch === ":") {
            out.push(":");
            i++;
        } else i++;
    }
    return out;
}

/** Resolves a structured reference against a table, from the cell the formula is in. */
export function resolveStructured(
    t: TableDef,
    spec: string,
    sheet: number,
    row: number,
    read: (r: number, c: number) => Scalar,
): Value {
    let inner = spec.slice(1, -1).trim();
    let thisRow = false;
    if (inner.startsWith("@")) {
        thisRow = true;
        inner = inner.slice(1).trim();
    }
    const parts = inner.startsWith("[") ? items(inner) : inner === "" ? [] : [inner];
    const dataTop = t.r1 + 1;
    const dataBottom = t.totals ? t.r2 - 1 : t.r2;
    let rows = null as [number, number] | null;
    const addRows = (a: number, b: number) => {
        rows = rows ? [Math.min(rows[0], a), Math.max(rows[1], b)] : [a, b];
    };
    const cols: number[] = [];
    let range = false;
    for (const p of parts) {
        if (p === ":") {
            range = true;
            continue;
        }
        const name = unescape(p);
        const special = name.toUpperCase();
        if (special.startsWith("#")) {
            if (special === "#ALL") addRows(t.r1, t.r2);
            else if (special === "#DATA") addRows(dataTop, dataBottom);
            else if (special === "#HEADERS") addRows(t.r1, t.r1);
            else if (special === "#TOTALS") {
                if (!t.totals) return ERR.REF;
                addRows(t.r2, t.r2);
            } else if (special === "#THIS ROW") thisRow = true;
            else return ERR.REF;
            continue;
        }
        let found = -1;
        for (let c = t.c1; c <= t.c2; c++) {
            const h = read(t.r1, c);
            if (
                !(h instanceof CellError) &&
                toText(h).trim().toLowerCase() === name.toLowerCase()
            ) {
                found = c;
                break;
            }
        }
        if (found < 0) return ERR.REF;
        cols.push(found);
    }
    let r: [number, number] = rows ?? [dataTop, dataBottom];
    if (thisRow) {
        if (sheet !== t.sheet || row < dataTop || row > dataBottom) return ERR.VALUE;
        r = [row, row];
    }
    let c1 = t.c1;
    let c2 = t.c2;
    if (cols.length) {
        c1 = Math.min(...cols);
        c2 = range || cols.length > 1 ? Math.max(...cols) : c1;
    }
    return new RefValue([{ sheet: t.sheet, r1: r[0], c1, r2: r[1], c2 }]);
}
