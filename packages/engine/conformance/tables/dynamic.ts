import { block, col, e, err, group, row, s, sheet, v } from "../build";
import type { CellInput, ConformanceCase } from "../types";

// Names, scores and teams in A1:C7, with a header row. Ben and Dee tie on 95.
const scores = block("A1", [
    ["Name", "Score", "Team"],
    ["Ana", 82, "Red"],
    ["Ben", 95, "Blue"],
    ["Cy", 67, "Red"],
    ["Dee", 95, "Blue"],
    ["Eli", 74, "Red"],
    ["Fay", 88, "Blue"],
]);
const book = sheet(scores);
const plus = (cells: Record<string, CellInput>) => sheet({ ...scores, ...cells });

const seq = group("sequence", "dynamic-arrays", "dynamic-arrays", book, "H1");
seq.add("=SEQUENCE(3)", col(1, 2, 3));
seq.add(
    "=SEQUENCE(2,3)",
    s([
        [1, 2, 3],
        [4, 5, 6],
    ]),
);
seq.add("=SEQUENCE(3,1,10,5)", col(10, 15, 20));
seq.add("=SEQUENCE(1,4,0,-1)", row(0, -1, -2, -3));
seq.add("=SUM(SEQUENCE(100))", v(5050));
seq.add("=INDEX(SEQUENCE(5),3)", v(3));
seq.add("=SEQUENCE(3)*2", col(2, 4, 6));
seq.add("=SEQUENCE(0)", e("#CALC!"), {
    confidence: "check",
    note: "A zero-row array is expected to give #CALC! for an empty array.",
});
seq.add("=TRANSPOSE(SEQUENCE(3))", row(1, 2, 3));
seq.add(
    "=SEQUENCE(3)+SEQUENCE(1,3)",
    s([
        [2, 3, 4],
        [3, 4, 5],
        [4, 5, 6],
    ]),
    { note: "A column and a row broadcast to a grid." },
);
seq.add(
    "={1,2,3}+{10;20}",
    s([
        [11, 12, 13],
        [21, 22, 23],
    ]),
);
seq.add("={1,2}+{1,2,3}", row(2, 4, err("#N/A")), {
    note: "Arrays of different lengths pad the missing items with #N/A.",
});
seq.add(
    "={1,2;3,4}",
    s([
        [1, 2],
        [3, 4],
    ]),
);
seq.add("=A2:A4", col("Ana", "Ben", "Cy"), { note: "A plain range reference spills." });
seq.add("=B2:B4*2", col(164, 190, 134));
seq.add('=SUM(B2:B7*(C2:C7="Red"))', v(223), {
    note: "Array arithmetic needs no Ctrl+Shift+Enter in dynamic-array Excel.",
});
seq.add("=B2:B7>80", col(true, true, false, true, false, true));
seq.add(
    "=SEQUENCE(2,2,1,0)",
    s([
        [1, 1],
        [1, 1],
    ]),
);

const filt = group("filter", "dynamic-arrays", "dynamic-arrays", book, "H1");
filt.add("=FILTER(A2:A7,B2:B7>85)", col("Ben", "Dee", "Fay"));
filt.add(
    '=FILTER(A2:B7,C2:C7="Red")',
    s([
        ["Ana", 82],
        ["Cy", 67],
        ["Eli", 74],
    ]),
);
filt.add("=FILTER(A2:A7,B2:B7>100)", e("#CALC!"), {
    note: "No rows and no if_empty give #CALC! (FILTER docs).",
});
filt.add('=FILTER(A2:A7,B2:B7>100,"None")', v("None"));
filt.add('=FILTER(A2:A7,(C2:C7="Blue")*(B2:B7>90))', col("Ben", "Dee"), {
    note: "Multiplying conditions is AND.",
});
filt.add('=FILTER(A2:A7,(C2:C7="Red")+(B2:B7>90))', col("Ana", "Ben", "Cy", "Dee", "Eli"), {
    note: "Adding conditions is OR.",
});
filt.add("=FILTER(A2:A7,B2:B6>85)", e("#VALUE!"), {
    note: "An include array of the wrong size gives #VALUE!.",
});
filt.add('=FILTER(A2:A7,C2:C7="red")', col("Ana", "Cy", "Eli"));
filt.add('=MAX(FILTER(B2:B7,C2:C7="Red"))', v(82));
filt.add("=ROWS(FILTER(A2:A7,B2:B7>85))", v(3));
filt.add("=UNIQUE(FILTER(C2:C7,B2:B7>80))", col("Red", "Blue"));
filt.add('=FILTER(A1:C1,A1:C1<>"Score")', row("Name", "Team"), {
    note: "A row-shaped include array filters columns.",
});
filt.add('=SUM(FILTER(B2:B7,C2:C7="Blue"))', v(278));
filt.add('=FILTER(A2:A7,B2:B7>=95,"")', col("Ben", "Dee"));

const sort = group("sort", "dynamic-arrays", "dynamic-arrays", book, "H1");
sort.add("=SORT(B2:B7)", col(67, 74, 82, 88, 95, 95));
sort.add("=SORT(B2:B7,,-1)", col(95, 95, 88, 82, 74, 67));
sort.add(
    "=SORT(A2:B7,2,-1)",
    s([
        ["Ben", 95],
        ["Dee", 95],
        ["Fay", 88],
        ["Ana", 82],
        ["Eli", 74],
        ["Cy", 67],
    ]),
    {
        confidence: "check",
        note: "Ties are expected to keep their original order (Ben before Dee).",
    },
);
sort.add("=SORT(A2:A7)", col("Ana", "Ben", "Cy", "Dee", "Eli", "Fay"));
sort.add("=SORT(A2:A7,,-1)", col("Fay", "Eli", "Dee", "Cy", "Ben", "Ana"));
sort.add("=SORTBY(A2:A7,B2:B7,1)", col("Cy", "Eli", "Ana", "Fay", "Ben", "Dee"), {
    confidence: "check",
    note: "Ben and Dee tie; original order is expected to hold.",
});
sort.add("=SORTBY(A2:A7,C2:C7,1,B2:B7,-1)", col("Ben", "Dee", "Fay", "Ana", "Eli", "Cy"), {
    confidence: "check",
    note: "Team ascending, then score descending; Ben and Dee tie on both.",
});
sort.add("=SORT({3,1,2},1,1,TRUE)", row(1, 2, 3), { note: "by_col sorts across a row." });
sort.add("=SORTBY(A2:A4,{3;1;2})", col("Ben", "Cy", "Ana"));
sort.add("=SORT(B2:B7,2)", e("#VALUE!"), {
    confidence: "check",
    note: "A sort_index beyond the array's columns gives #VALUE!.",
});
sort.add("=INDEX(SORT(B2:B7,,-1),1)", v(95));
sort.add("=TAKE(SORTBY(A2:A7,B2:B7,-1),3)", col("Ben", "Dee", "Fay"), {
    confidence: "check",
    note: "Ties keep their original order.",
});

const uniq = group("unique", "dynamic-arrays", "dynamic-arrays", book, "H1");
uniq.add("=UNIQUE(C2:C7)", col("Red", "Blue"));
uniq.add("=UNIQUE(B2:B7)", col(82, 95, 67, 74, 88));
uniq.add("=UNIQUE(B2:B7,,TRUE)", col(82, 67, 74, 88), {
    note: "exactly_once keeps values that appear once only.",
});
uniq.add("=COUNTA(UNIQUE(C2:C7))", v(2));
uniq.add("=SORT(UNIQUE(C2:C7))", col("Blue", "Red"));
uniq.add('=UNIQUE({"a";"A";"b"})', col("a", "b"), { note: "UNIQUE ignores case." });
uniq.add("=UNIQUE({1,1,2},TRUE)", row(1, 2), { note: "by_col compares columns." });
uniq.add("=ROWS(UNIQUE(A2:A7))", v(6));

const stack = group("stack", "dynamic-arrays", "dynamic-arrays", book, "H1");
stack.add("=VSTACK({1;2},{3})", col(1, 2, 3));
stack.add("=HSTACK({1,2},{3})", row(1, 2, 3));
stack.add(
    "=VSTACK({1,2},{3})",
    s([
        [1, 2],
        [3, err("#N/A")],
    ]),
    { note: "Narrower arrays are padded with #N/A." },
);
stack.add("=TAKE(SEQUENCE(5),2)", col(1, 2));
stack.add("=TAKE(SEQUENCE(5),-2)", col(4, 5));
stack.add("=DROP(SEQUENCE(5),3)", col(4, 5));
stack.add(
    "=CHOOSECOLS(A2:C3,1,3)",
    s([
        ["Ana", "Red"],
        ["Ben", "Blue"],
    ]),
);
stack.add("=CHOOSEROWS(A2:A7,2,-1)", col("Ben", "Fay"));
stack.add("=TOCOL({1,2;3,4})", col(1, 2, 3, 4));
stack.add("=TOROW({1;2;3})", row(1, 2, 3));
stack.add(
    "=WRAPROWS(SEQUENCE(5),2)",
    s([
        [1, 2],
        [3, 4],
        [5, err("#N/A")],
    ]),
);
stack.add(
    "=VSTACK(A1:C1,FILTER(A2:C7,B2:B7>90))",
    s([
        ["Name", "Score", "Team"],
        ["Ben", 95, "Blue"],
        ["Dee", 95, "Blue"],
    ]),
);
stack.add(
    "=EXPAND({1,2},2,3,0)",
    s([
        [1, 2, 0],
        [0, 0, 0],
    ]),
);
stack.add(
    "=GROUPBY(C2:C7,B2:B7,SUM)",
    s([
        ["Blue", 278],
        ["Red", 223],
        ["Total", 501],
    ]),
    {
        confidence: "check",
        note: "Groups sort ascending with a grand total row by default; with no header row detected none is shown (GROUPBY docs).",
    },
);

const spill = group("spill", "dynamic-arrays", "dynamic-arrays");
const seqAt = { E1: "=SEQUENCE(4)" };
spill.add("=SUM(E1#)", v(10), {
    setup: plus(seqAt),
    target: "F1",
    note: "E1# is the whole spill.",
});
spill.add("=E1#*10", col(10, 20, 30, 40), { setup: plus(seqAt), target: "F1" });
spill.add("=ROWS(E1#)", v(4), { setup: plus(seqAt), target: "F1" });
spill.add(undefined, v(3), {
    setup: plus(seqAt),
    target: "E3",
    note: "A spilled cell holds its value but no formula.",
});
spill.add(undefined, e("#SPILL!"), {
    setup: plus({ ...seqAt, E3: "x" }),
    target: "E1",
    note: "A value in the spill range blocks it (GRID-SPILL-02).",
});
spill.add(undefined, e("#SPILL!"), {
    setup: { ...plus(seqAt), actions: [{ set: { sheet: "Sheet1", cell: "E3", input: 5 } }] },
    target: "E1",
    note: "Typing into a spilled cell blocks the spill (GRID-SPILL-05).",
});
spill.add(undefined, e("#SPILL!"), {
    setup: plus({ ...seqAt, E3: '=""' }),
    target: "E1",
    confidence: "check",
    note: 'A formula returning "" is not blank, so it is expected to block the spill.',
});
spill.add("=SUM(E1#)", e("#REF!"), {
    setup: plus({ ...seqAt, E3: "x" }),
    target: "F1",
    confidence: "check",
    note: "A spill reference to a blocked anchor is expected to give #REF!.",
});
spill.add("=A2#", e("#REF!"), {
    setup: book,
    target: "H1",
    confidence: "check",
    note: "A spill reference to a cell that does not spill is expected to give #REF!.",
});
spill.add("=SEQUENCE(2)", e("#SPILL!"), {
    setup: book,
    target: "H1048576",
    note: "A spill past the last row cannot fit.",
});
spill.add("=SUM(E1#)", v(15), {
    setup: {
        ...plus({ E1: "=SEQUENCE(4)" }),
        actions: [{ set: { sheet: "Sheet1", cell: "E1", input: "=SEQUENCE(5)" } }],
    },
    target: "F1",
    note: "The spill reference follows the spill's new size (GRID-SPILL-03).",
});
spill.add("=COUNTA(F1#)", v(3), {
    setup: plus({ F1: "=FILTER(A2:A7,B2:B7>85)" }),
    target: "G1",
});
spill.add('=XLOOKUP("Dee",F1#,G1#)', v(95), {
    setup: plus({ F1: "=A2:A7", G1: "=B2:B7" }),
    target: "H1",
});
spill.add(undefined, v("Fay"), {
    setup: plus({ F1: '=SORT(FILTER(A2:A7,C2:C7="Blue"))' }),
    target: "F3",
});
spill.add("=E1#+F1#", col(11, 22, 33), {
    setup: plus({ E1: "=SEQUENCE(3)", F1: "=SEQUENCE(3)*10" }),
    target: "G1",
});
spill.add(undefined, e("#SPILL!"), {
    setup: plus({ E1: "=SEQUENCE(3)", E2: "=SEQUENCE(3)" }),
    target: "E1",
    note: "E2 is inside E1's spill range and holds a formula, so E1 is blocked.",
});
spill.add(undefined, col(1, 2, 3), {
    setup: plus({ E1: "=SEQUENCE(3)", E2: "=SEQUENCE(3)" }),
    target: "E2",
    note: "E2's own spill (E2:E4) is clear once E1 has failed.",
});

export const dynamicCases: ConformanceCase[] = [
    ...seq.cases,
    ...filt.cases,
    ...sort.cases,
    ...uniq.cases,
    ...stack.cases,
    ...spill.cases,
];
