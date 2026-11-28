// Sorting, filtering and the rows a range holds. Sort is checked on the data itself, so the Sort
// dialog, a header button or a SORT formula pasted as values all pass; it also confirms every row
// the step started with is still there. Filters are checked on the filter state and on which rows
// are hidden.
import { columnIndex, columnName as colName, isError, parseRange } from "@cellwise/grid/model";
import type { CellRange, CellValue } from "@cellwise/grid/model";
import type { FilterCriteria } from "../core/features";
import type { ExerciseSheet } from "../core/sheet";
import { sameText, sameValue, toCellValue, valueText } from "../core/values";
import { code, fail, pass } from "./shared";
import type { CheckContext, CheckResult, FilterCheck, RowsCheck, SortCheck } from "./types";

function rank(v: CellValue): number {
    if (typeof v === "number") return 0;
    if (typeof v === "string") return v === "" ? 4 : 1;
    if (typeof v === "boolean") return 2;
    if (isError(v)) return 3;
    return 4;
}

/** Excel's ascending order: numbers, text without case, TRUE and FALSE, errors, then blanks. */
export function compareCells(a: CellValue, b: CellValue): number {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (typeof a === "string" && typeof b === "string")
        return a.localeCompare(b, "en", { sensitivity: "base" });
    if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
    return 0;
}

function rowsOf(sheet: ExerciseSheet, sheetName: string, range: CellRange): CellValue[][] {
    const out: CellValue[][] = [];
    for (let r = range.top; r <= range.bottom; r++) {
        const row: CellValue[] = [];
        for (let c = range.left; c <= range.right; c++)
            row.push(sheet.getValue(sheetName, `${colName(c)}${String(r + 1)}`));
        out.push(row);
    }
    return out;
}

const rowKey = (row: readonly CellValue[]) => JSON.stringify(row.map(valueText));

function areaOf(sheet: ExerciseSheet, ref: string): { sheet: string; area: CellRange } {
    const resolved = sheet.resolve(ref);
    const area = parseRange(resolved.range);
    if (!area) throw new Error(`Not a range: ${ref}`);
    return { sheet: resolved.sheet, area };
}

const isBlankRow = (row: readonly CellValue[]) => row.every((v) => v === null || v === "");

export function checkSort(check: SortCheck, ctx: CheckContext): CheckResult {
    const { sheet: name, area } = areaOf(ctx.sheet, check.range);
    const body = { ...area, top: area.top + (check.header === false ? 0 : 1) };
    const rows = rowsOf(ctx.sheet, name, body);
    const range = code(check.range);
    if (ctx.initial) {
        const before = rowsOf(ctx.initial, name, body).map(rowKey).sort();
        const now = rows.map(rowKey).sort();
        if (before.join("\n") !== now.join("\n"))
            return fail(
                check,
                "rows",
                {
                    lead: "Some rows in {range} changed.",
                    detail: "Sorting moves whole rows. Undo and sort the full range, headers included.",
                },
                { range },
            );
    }
    const cols = check.keys.map((k) => columnIndex(k.column.toUpperCase()) - area.left);
    for (let i = 1; i < rows.length; i++) {
        const prev = rows[i - 1] ?? [];
        const row = rows[i] ?? [];
        for (const [k, key] of check.keys.entries()) {
            const c = cols[k] ?? 0;
            const diff = compareCells(prev[c] ?? null, row[c] ?? null);
            const signed = key.order === "asc" ? diff : -diff;
            if (signed < 0) break;
            if (signed > 0) {
                const cell = `${key.column.toUpperCase()}${String(body.top + i + 1)}`;
                return fail(
                    check,
                    "order",
                    {
                        lead: "{range} isn't sorted yet.",
                        detail: "{cell} is out of order. Sort by {keys}.",
                    },
                    {
                        range,
                        cell: code(cell),
                        keys: check.keys
                            .map(
                                (x) =>
                                    `${x.column.toUpperCase()} ${x.order === "asc" ? "A to Z" : "Z to A"}`,
                            )
                            .join(", then "),
                    },
                    [cell],
                );
            }
        }
    }
    return pass();
}

function sameCriteria(state: FilterCriteria | undefined, check: FilterCheck): boolean {
    if (!state) return false;
    if (check.values) {
        const values = state.values ?? [];
        return (
            values.length === check.values.length &&
            check.values.every((v) => values.some((s) => sameText(s, v)))
        );
    }
    if (check.condition) {
        return (
            state.condition?.operator === check.condition.operator &&
            String(state.condition.value) === String(check.condition.value)
        );
    }
    return true;
}

/** Whether a value passes a column's filter criteria. */
export function passesFilter(criteria: FilterCriteria, value: CellValue): boolean {
    if (criteria.values) return criteria.values.some((v) => sameText(v, valueText(value)));
    const cond = criteria.condition;
    if (!cond) return true;
    const n = typeof value === "number" ? value : Number(value);
    const t = Number(cond.value);
    switch (cond.operator) {
        case "equal":
            return sameText(valueText(value), String(cond.value));
        case "notEqual":
            return !sameText(valueText(value), String(cond.value));
        case "greater":
            return n > t;
        case "less":
            return n < t;
        case "greaterOrEqual":
            return n >= t;
        case "lessOrEqual":
            return n <= t;
        case "between":
        case "notBetween":
            return true;
    }
}

export function checkFilter(check: FilterCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const entries = Object.entries(sheet.features().filter);
    const wanted = check.range ? sheet.resolve(check.range) : null;
    const found = entries.find(
        ([name, f]) =>
            !wanted || (name === wanted.sheet && f.range.replace(/\$/g, "") === wanted.range),
    );
    const column = check.column.toUpperCase();
    const vars = { column: code(column), range: code(check.range ?? "") };
    if (!found)
        return fail(
            check,
            "missing",
            {
                lead: "There's no filter on the data yet.",
                detail: "Select a cell in the table and turn on the filter.",
            },
            vars,
        );
    const [name, state] = found;
    if (!sameCriteria(state.columns[column], check))
        return fail(
            check,
            "mismatch",
            {
                lead: "Column {column} isn't filtered as asked.",
                detail: "Open its filter list and compare it with the task.",
            },
            vars,
        );
    const area = parseRange(state.range.replace(/\$/g, ""));
    if (!area) return pass();
    const col = columnIndex(column);
    for (let r = area.top + 1; r <= area.bottom; r++) {
        const value = sheet.getValue(name, `${column}${String(r + 1)}`);
        const show = Object.entries(state.columns).every(([c, crit]) =>
            passesFilter(crit, c === column ? value : sheet.getValue(name, `${c}${String(r + 1)}`)),
        );
        if (sheet.isRowHidden(name, r + 1) === show) {
            const cell = `${colName(col)}${String(r + 1)}`;
            return fail(
                check,
                "hidden",
                { lead: "Row {row} should be {state}.", detail: "Apply the filter again." },
                { ...vars, row: String(r + 1), state: show ? "showing" : "hidden" },
                [cell],
            );
        }
    }
    return pass();
}

export function checkRows(check: RowsCheck, ctx: CheckContext): CheckResult {
    const { sheet: name, area } = areaOf(ctx.sheet, check.range);
    const rows = rowsOf(ctx.sheet, name, area);
    while (rows.length && isBlankRow(rows.at(-1) ?? [])) rows.pop();
    const options = check.ignoreCase === undefined ? {} : { ignoreCase: check.ignoreCase };
    const expected = check.expect.map((row) => row.map(toCellValue));
    const same = (a: readonly CellValue[], b: readonly CellValue[]) =>
        a.length >= b.length && b.every((v, i) => sameValue(a[i] ?? null, v, options));
    const range = code(check.range);
    if (rows.length !== expected.length)
        return fail(
            check,
            "rows",
            {
                lead: "{range} has {count} rows.",
                detail: "It should have {expected}.",
            },
            { range, count: String(rows.length), expected: String(expected.length) },
        );
    if ((check.order ?? "exact") === "exact") {
        const bad = expected.findIndex((row, i) => !same(rows[i] ?? [], row));
        if (bad >= 0) {
            const cell = `${colName(area.left)}${String(area.top + bad + 1)}`;
            return fail(
                check,
                "rows",
                {
                    lead: "Row {row} of {range} isn't right yet.",
                    detail: "Compare it with the task.",
                },
                { range, row: String(bad + 1) },
                [cell],
            );
        }
        return pass();
    }
    const left = [...rows];
    for (const row of expected) {
        const at = left.findIndex((r) => same(r, row));
        if (at < 0)
            return fail(
                check,
                "rows",
                { lead: "{range} is missing a row.", detail: "Look for {row}." },
                { range, row: code(row.map(valueText).join(", ")) },
            );
        left.splice(at, 1);
    }
    return pass();
}
