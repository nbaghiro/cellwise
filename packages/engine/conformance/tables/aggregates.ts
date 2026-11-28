import { block, e, group, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

// A4 is empty and A2 holds the text "20". C3 is a SUBTOTAL; D2 is #DIV/0!.
const mixed = sheet({
    ...block("A1", [
        [10, '=""', 1, 1],
        ["20", null, 2, "=1/0"],
        [true, null, "=SUBTOTAL(9,C1:C2)", 3],
        [null, null, null, null],
        [5, null, null, null],
        ["abc", null, null, null],
    ]),
    F1: "abc",
    F2: "def",
});

const agg = group("aggregate", "aggregates", "everyday-functions", mixed, "J1");
agg.add("=SUM(A1:A6)", v(15), { note: "Text and logical values in a reference are ignored." });
agg.add('=SUM(10,"20",TRUE)', v(31), {
    note: "Arguments typed directly are converted (SUM docs).",
});
agg.add('=SUM("abc",1)', e("#VALUE!"));
agg.add("=COUNT(A1:A6)", v(2));
agg.add("=COUNTA(A1:A6)", v(5));
agg.add("=COUNTBLANK(A1:A6)", v(1));
agg.add("=AVERAGE(A1:A6)", v(7.5));
agg.add("=MAX(A1:A6)", v(10));
agg.add("=MIN(A1:A6)", v(5));
agg.add("=AVERAGE(A4)", e("#DIV/0!"));
agg.add('=COUNT(1,"2",TRUE,"x")', v(3), {
    note: "COUNT counts typed numbers, text that reads as a number and typed logicals (COUNT docs).",
});
agg.add("=COUNTBLANK(B1:B2)", v(2), {
    note: 'A formula returning "" counts as blank for COUNTBLANK (COUNTBLANK docs).',
});
agg.add("=COUNTA(B1:B2)", v(1), { note: 'COUNTA counts a formula returning "".' });
agg.add("=LARGE({5,9,1,7},2)", v(7));
agg.add("=SMALL({5,9,1,7},1)", v(1));
agg.add("=LARGE({5,9,1},4)", e("#NUM!"));
agg.add("=SUBTOTAL(9,C1:C3)", v(3), {
    note: "SUBTOTAL skips other SUBTOTAL results in its range (SUBTOTAL docs).",
});
agg.add("=SUBTOTAL(1,C1:C2)", v(1.5));
agg.add("=SUM(D1:D3)", e("#DIV/0!"));
agg.add("=AGGREGATE(9,6,D1:D3)", v(4), { note: "Option 6 ignores error values." });
agg.add("=MAX(F1:F2)", v(0), { note: "No numbers in the reference gives 0 (MAX docs)." });
agg.add("=COUNT(D1:D3)", v(2), { note: "Errors are not counted." });
agg.add("=COUNTA(D1:D3)", v(3), { note: "COUNTA counts errors." });
agg.add("=AVERAGEA(A1:A3)", v(11 / 3), {
    note: "AVERAGEA reads text as 0 and TRUE as 1: (10 + 0 + 1) / 3.",
});
agg.add("=SUM(1,2,3,4,5)", v(15));
agg.add("=AVERAGE(1,2,3,4)", v(2.5));
agg.add("=MAX(-1,-5)", v(-1));
agg.add("=SUM(A1:A6,10)", v(25));
agg.add("=PRODUCT(C1:C2,4)", v(8));
agg.add("=MEDIAN(5,1,9,3)", v(4));
agg.add("=LARGE(A1:A6,1)", v(10));
agg.add("=SUBTOTAL(109,C1:C2)", v(3));
agg.add("=SUM(A:A)", v(15));
agg.add("=COUNTA(F:F)", v(2));

export const aggregateCases: ConformanceCase[] = agg.cases;
