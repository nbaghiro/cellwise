import { block, e, group, sheet, v } from "../build";
import type { CellInput, ConformanceCase, WorkbookSetup } from "../types";

const withActions = (cells: Record<string, CellInput>, actions: WorkbookSetup["actions"]) => {
    const setup = sheet(cells);
    if (actions) setup.actions = actions;
    return setup;
};
const copy = (from: string, to: string) => ({ copy: { sheet: "Sheet1", from, to } });
const deleteRows = (first: number, count = 1) => ({
    deleteRows: { sheet: "Sheet1", first, count },
});

// A multiplication table: A2:A4 down the side, B1:D1 across the top.
const table = {
    ...block("A1", [
        [null, 10, 20, 30],
        [1, null, null, null],
        [2, null, null, null],
        [3, null, null, null],
    ]),
};

const cp = group("copy", "references", "formulas");
cp.add(undefined, v(40), {
    setup: withActions({ ...table, B2: "=$A2*B$1" }, [copy("B2", "C3")]),
    target: "C3",
    note: "Mixed references: $A2 keeps its column and B$1 keeps its row.",
});
cp.add(undefined, v(90), {
    setup: withActions({ ...table, B2: "=$A2*B$1" }, [copy("B2", "D4")]),
    target: "D4",
});
cp.add(undefined, v(20), {
    setup: withActions({ ...table, B2: "=A2*B1" }, [copy("B2", "B3")]),
    target: "B3",
    note: "All relative: B3 becomes =A3*B2, so 2 * 10.",
});
cp.add(undefined, v(30), {
    setup: withActions({ ...table, B2: "=$A$4*$B$1" }, [copy("B2", "D3")]),
    target: "D3",
    note: "Absolute references do not move.",
});
cp.add(undefined, e("#REF!"), {
    setup: withActions({ ...table, B2: "=A1" }, [copy("B2", "A1")]),
    target: "A1",
    note: "A reference shifted off the sheet's edge becomes #REF!.",
});
cp.add(undefined, v(6), {
    setup: withActions({ ...table, F2: "=SUM(A$2:A2)" }, [copy("F2", "F4")]),
    target: "F4",
    note: "A running total: the anchored start stays at A$2.",
});
cp.add(undefined, v(3), {
    setup: withActions({ ...table, F2: "=SUM(A$2:A2)" }, [copy("F2", "F3")]),
    target: "F3",
});
cp.add(undefined, v(60), {
    setup: withActions({ ...table, F1: "=SUM($B$1:$D$1)" }, [copy("F1", "G5")]),
    target: "G5",
});
cp.add(undefined, v(40), {
    setup: withActions({ ...table, B5: "=B1*2" }, [copy("B5", "C5")]),
    target: "C5",
    note: "Copied one column right, B1 becomes C1.",
});
cp.add(undefined, v(3), {
    setup: withActions({ ...table, B2: "=$A2" }, [copy("B2", "D4")]),
    target: "D4",
});
cp.add(undefined, v(30), {
    setup: withActions({ ...table, B2: "=B$1" }, [copy("B2", "D4")]),
    target: "D4",
});

const nums = block("A1", [[1], [2], [3], [4], [5]]);
const del = group("delete-rows", "references", "formulas");
del.add(undefined, e("#REF!"), {
    setup: withActions({ ...nums, B1: "=A5" }, [deleteRows(5)]),
    target: "B1",
    note: "Deleting the row a reference points at turns it into #REF!.",
});
del.add(undefined, v(10), {
    setup: withActions({ ...nums, B1: "=SUM(A1:A5)" }, [deleteRows(5)]),
    target: "B1",
    note: "Deleting the last row of a range shrinks the range to A1:A4.",
});
del.add(undefined, e("#REF!"), {
    setup: withActions({ ...nums, C10: "=SUM(A1:A5)" }, [deleteRows(1, 5)]),
    target: "C5",
    note: "Deleting every row of the range leaves =SUM(#REF!); the formula moves up to C5.",
});
del.add(undefined, v(6), {
    setup: withActions({ ...nums, C10: "=A3*2" }, [deleteRows(1)]),
    target: "C9",
    note: "References below a deleted row shift up with their cells.",
});
del.add(undefined, v(15), {
    setup: withActions({ ...nums, C10: "=SUM(A1:A5)" }, [
        { insertRows: { sheet: "Sheet1", before: 3, count: 2 } },
    ]),
    target: "C12",
    note: "Inserting rows inside a range widens it to A1:A7.",
});
del.add(undefined, v(5), {
    setup: withActions({ ...nums, C10: "=A5" }, [
        { insertRows: { sheet: "Sheet1", before: 3, count: 2 } },
    ]),
    target: "C12",
    note: "C12 now holds =A7, which holds the 5.",
});
del.add(undefined, v(12), {
    setup: withActions({ ...nums, B1: "=SUM(A1:A5)" }, [deleteRows(3)]),
    target: "B1",
    note: "Deleting a middle row shrinks the range and drops its value.",
});
del.add(undefined, e("#REF!"), {
    setup: withActions({ D1: 7, B1: "=D1" }, [
        { deleteColumns: { sheet: "Sheet1", first: "D", count: 1 } },
    ]),
    target: "B1",
});
del.add(undefined, v(7), {
    setup: withActions({ D1: 7, B1: "=D1" }, [
        { deleteColumns: { sheet: "Sheet1", first: "C", count: 1 } },
    ]),
    target: "B1",
    note: "B1 now holds =C1, the cell that moved left.",
});
del.add(undefined, v(0), {
    setup: withActions({ ...nums, B1: '=INDIRECT("A5")' }, [deleteRows(5)]),
    target: "B1",
    note: "INDIRECT text is not adjusted, so it reads the now-empty A5.",
});
del.add(undefined, e("#REF!"), {
    setup: withActions({ ...nums, B1: "=A5+A1" }, [deleteRows(5)]),
    target: "B1",
});
del.add(undefined, e("#REF!"), {
    setup: withActions({ ...nums, B1: "=IFERROR(A5,0)+A5" }, [deleteRows(5)]),
    target: "B1",
});
del.add(undefined, v(0), {
    setup: withActions({ ...nums, B1: "=IFERROR(A5,0)" }, [deleteRows(5)]),
    target: "B1",
    note: "IFERROR catches the #REF! a deleted row leaves.",
});

const book = sheet({ ...nums, B1: 10, C1: 20 });
const ref = group("ref-functions", "references", "lookups", book, "J1");
ref.add("=OFFSET(A1,2,0)", v(3));
ref.add("=SUM(OFFSET(A1,0,0,3,1))", v(6));
ref.add("=OFFSET(A1,-1,0)", e("#REF!"));
ref.add('=INDIRECT("A"&2)', v(2));
ref.add('=INDIRECT("Nope!A1")', e("#REF!"));
ref.add('=INDIRECT("R2C1",FALSE)', v(2));
ref.add('=SUM(INDIRECT("A1:A3"))', v(6));
ref.add("=ROW(A5)", v(5), { unit: "formulas" });
ref.add("=COLUMN(D1)", v(4), { unit: "formulas" });
ref.add("=ROWS(A1:A5)", v(5), { unit: "formulas" });
ref.add("=COLUMNS(A1:C1)", v(3), { unit: "formulas" });
ref.add("=ROW()", v(1), { unit: "formulas" });
ref.add("=A10", v(0), { unit: "formulas", note: "A reference to an empty cell is 0." });
ref.add('=A10&""', v(""), { unit: "formulas" });
ref.add("=SUM(1:1)", v(31), { unit: "formulas", target: "J3", note: "A whole-row reference." });
ref.add("=SUM(A:A)", v(15), { unit: "formulas" });
ref.add("=SUM($A$1:A3)", v(6), { unit: "formulas" });
ref.add("=ADDRESS(2,3)", v("$C$2"));
ref.add("=ADDRESS(2,3,4)", v("C2"));

export const referenceCases: ConformanceCase[] = [...cp.cases, ...del.cases, ...ref.cases];
