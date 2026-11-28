import { block, col, e, group, row, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

// A1:D6 parts list, F1:G4 tax bands (ascending), I1:J2 a code stored as text,
// L1:N2 quarters across, P1:Q4 a key that repeats.
const book = sheet({
    ...block("A1", [
        ["Code", "Item", "Price", "Stock"],
        ["P-01", "Apple", 1.2, 50],
        ["P-02", "Banana", 0.5, 0],
        ["P-03", "Cherry", 3, 12],
        ["P-04", "Date", 2.5, 7],
        ["P-05", "Elder", 4, 3],
    ]),
    ...block("F1", [
        [0, 0.1],
        [10000, 0.2],
        [40000, 0.3],
        [100000, 0.4],
    ]),
    ...block("I1", [
        ["1", "one"],
        [2, "two"],
    ]),
    ...block("L1", [
        ["Q1", "Q2", "Q3"],
        [100, 200, 300],
    ]),
    ...block("P1", [
        ["a", 1],
        ["b", 2],
        ["a", 3],
        ["c", 4],
    ]),
});

const vl = group("vlookup", "lookup", "lookups", book, "S1");
vl.add('=VLOOKUP("P-03",A2:D6,2,FALSE)', v("Cherry"));
vl.add('=VLOOKUP("p-03",A2:D6,3,FALSE)', v(3), { note: "Matching ignores case." });
vl.add('=VLOOKUP("P-09",A2:D6,2,FALSE)', e("#N/A"));
vl.add('=VLOOKUP("P-03",A2:D6,5,FALSE)', e("#REF!"), {
    note: "col_index_num beyond the table gives #REF! (VLOOKUP docs).",
});
vl.add('=VLOOKUP("P-03",A2:D6,0,FALSE)', e("#VALUE!"), {
    note: "col_index_num below 1 gives #VALUE! (VLOOKUP docs).",
});
vl.add("=VLOOKUP(25000,F1:G4,2,TRUE)", v(0.2));
vl.add("=VLOOKUP(25000,F1:G4,2)", v(0.2), { note: "range_lookup defaults to TRUE." });
vl.add("=VLOOKUP(-5,F1:G4,2,TRUE)", e("#N/A"), {
    note: "A value below the first row gives #N/A in approximate mode.",
});
vl.add("=VLOOKUP(500000,F1:G4,2,TRUE)", v(0.4));
vl.add('=VLOOKUP("P-0*",A2:D6,2,FALSE)', v("Apple"), {
    note: "Exact mode accepts wildcards in text and returns the first match.",
});
vl.add("=VLOOKUP(40000,F1:G4,2,TRUE)", v(0.3));
vl.add('=VLOOKUP("Cherry",A2:D6,1,FALSE)', e("#N/A"), {
    note: "Only the first column is searched.",
});
vl.add("=VLOOKUP(1,I1:J2,2,FALSE)", e("#N/A"), {
    note: 'The number 1 does not match the text "1".',
});
vl.add('=VLOOKUP("1",I1:J2,2,FALSE)', v("one"));
vl.add("=VLOOKUP(2,I1:J2,2,FALSE)", v("two"));
vl.add('=VLOOKUP("P-04",A2:D6,3,0)', v(2.5), { note: "0 works as FALSE." });
vl.add('=VLOOKUP("P-03",A2:D6,1.9,FALSE)', v("P-03"), {
    note: "col_index_num is truncated to an integer.",
    confidence: "check",
});
vl.add('=HLOOKUP("Q2",L1:N2,2,FALSE)', v(200));
vl.add('=HLOOKUP("Q4",L1:N2,2,FALSE)', e("#N/A"));
vl.add('=HLOOKUP("Q3",L1:N2,3,FALSE)', e("#REF!"));

const im = group("index-match", "lookup", "lookups", book, "S1");
im.add("=INDEX(B2:B6,3)", v("Cherry"));
im.add("=INDEX(A2:D6,2,3)", v(0.5));
im.add("=INDEX(A2:D6,6,1)", e("#REF!"));
im.add("=INDEX(A2:D6,0,3)", col(1.2, 0.5, 3, 2.5, 4), {
    note: "Row 0 returns the whole column, which spills.",
});
im.add("=SUM(INDEX(C2:D6,0,2))", v(72));
im.add('=MATCH("P-04",A2:A6,0)', v(4));
im.add('=MATCH("p-04",A2:A6,0)', v(4));
im.add('=MATCH("Z",A2:A6,0)', e("#N/A"));
im.add("=MATCH(25000,F1:F4,1)", v(2));
im.add("=MATCH(25000,F1:F4)", v(2), { note: "match_type defaults to 1." });
im.add("=MATCH(5,{9,7,5,3},-1)", v(3));
im.add("=MATCH(6,{9,7,5,3},-1)", v(2), {
    note: "-1 finds the smallest value greater than or equal to the lookup value.",
});
im.add('=MATCH("B*",B2:B6,0)', v(2));
im.add('=INDEX(C2:C6,MATCH("Date",B2:B6,0))', v(2.5));
im.add('=INDEX(A2:D6,MATCH("Elder",B2:B6,0),MATCH("Stock",A1:D1,0))', v(3));
im.add("=INDEX({1,2;3,4},2,2)", v(4));
im.add("=INDEX(L2:N2,2)", v(200), { note: "A one-row range takes the index as a column." });
im.add('=MATCH("Q3",L1:N1,0)', v(3));
im.add("=MATCH(-1,F1:F4,1)", e("#N/A"));
im.add("=INDEX(B2:B6,MATCH(MAX(D2:D6),D2:D6,0))", v("Apple"));
im.add('=CHOOSE(2,"a","b","c")', v("b"));
im.add('=CHOOSE(4,"a","b")', e("#VALUE!"));
im.add("=CHOOSE(1.7,10,20)", v(10), { note: "index_num is truncated." });
im.add("=INDEX(A2:D6,3,0)", row("P-03", "Cherry", 3, 12));

const xl = group("xlookup", "lookup", "lookups", book, "S1");
xl.add('=XLOOKUP("P-02",A2:A6,B2:B6)', v("Banana"));
xl.add('=XLOOKUP("P-09",A2:A6,B2:B6)', e("#N/A"));
xl.add('=XLOOKUP("P-09",A2:A6,B2:B6,"Not found")', v("Not found"));
xl.add('=XLOOKUP("P-09",A2:A6,B2:B6,"")', v(""));
xl.add("=XLOOKUP(25000,F1:F4,G1:G4,,-1)", v(0.2), {
    note: "match_mode -1: exact match or the next smaller item.",
});
xl.add("=XLOOKUP(25000,F1:F4,G1:G4,,1)", v(0.3), {
    note: "match_mode 1: exact match or the next larger item.",
});
xl.add("=XLOOKUP(25000,F1:F4,G1:G4)", e("#N/A"), { note: "The default is an exact match." });
xl.add('=XLOOKUP("*rr*",B2:B6,C2:C6,,2)', v(3));
xl.add('=XLOOKUP("*rr*",B2:B6,C2:C6)', e("#N/A"), {
    note: "Wildcards apply only with match_mode 2.",
});
xl.add('=XLOOKUP("P-03",A2:A6,B2:B5)', e("#VALUE!"), {
    note: "lookup_array and return_array of different sizes give #VALUE! (XLOOKUP docs).",
});
xl.add('=XLOOKUP("P-03",A2:A6,B2:D6)', row("Cherry", 3, 12), {
    note: "A return_array several columns wide returns the whole row, which spills.",
});
xl.add('=XLOOKUP("a",P1:P4,Q1:Q4,,0,-1)', v(3), { note: "search_mode -1 searches from last." });
xl.add('=XLOOKUP("a",P1:P4,Q1:Q4)', v(1));
xl.add('=XLOOKUP("P-04",A2:A6,C2:C6)*2', v(5));
xl.add("=XLOOKUP(40000,F1:F4,G1:G4,,0,2)", v(0.3), { note: "search_mode 2: binary search." });
xl.add('=XLOOKUP(1,{1,2,3},{"a","b","c"})', v("a"));
xl.add('=XLOOKUP("apple",B2:B6,A2:A6)', v("P-01"));
xl.add('=XLOOKUP("Q2",L1:N1,L2:N2)', v(200), { note: "Horizontal arrays work the same." });
xl.add('=XLOOKUP("Stock",A1:D1,A2:D6)', col(50, 0, 12, 7, 3), {
    note: "A horizontal lookup over a block returns the matching column, which spills.",
});
xl.add("=XLOOKUP(-5,F1:F4,G1:G4,,-1)", e("#N/A"));
xl.add("=XLOOKUP(999999,F1:F4,G1:G4,,1)", e("#N/A"));
xl.add('=XLOOKUP("b",P1:P4,Q1:Q4,0)', v(2));
xl.add("=XLOOKUP(MAX(Q1:Q4),Q1:Q4,P1:P4)", v("c"));

const xm = group("xmatch", "lookup", "lookups", book, "S1");
xm.add('=XMATCH("Cherry",B2:B6)', v(3));
xm.add("=XMATCH(25000,F1:F4,-1)", v(2));
xm.add("=XMATCH(25000,F1:F4,1)", v(3));
xm.add('=XMATCH("a",P1:P4,0,-1)', v(3));
xm.add('=XMATCH("Z*",B2:B6,2)', e("#N/A"));
xm.add('=XMATCH("E*",B2:B6,2)', v(5));
xm.add('=XMATCH("cherry",B2:B6)', v(3));
xm.add('=XMATCH("Q2",L1:N1)', v(2));

export const lookupCases: ConformanceCase[] = [...vl.cases, ...im.cases, ...xl.cases, ...xm.cases];
