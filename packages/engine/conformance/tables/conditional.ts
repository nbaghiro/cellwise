import { block, e, group, row, serial, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

// Region, rep, product, units, amount, date. D9 is empty. Amounts total 549.
export const orders = block("A1", [
    ["Region", "Rep", "Product", "Units", "Amount", "Date"],
    ["North", "Ana", "Tea", 10, 120, serial(2026, 1, 5)],
    ["South", "Ben", "Coffee", 5, 75, serial(2026, 1, 12)],
    ["North", "Cy", "Coffee", 8, 96, serial(2026, 2, 3)],
    ["East", "Ana", "Tea", 3, 36, serial(2026, 2, 14)],
    ["North", "Ben", "Cake", 12, 60, serial(2026, 3, 1)],
    ["South", "Cy", "Tea", 7, 84, serial(2026, 3, 9)],
    ["North East", "Dee", "Coffee", 4, 48, serial(2026, 3, 20)],
    ["West", "Ana", "Tea", null, 30, serial(2026, 4, 2)],
]);

const book = sheet({ ...orders, H1: "South", H2: 5 });

const sumifs = group("sumifs", "conditional-aggregates", "everyday-functions", book, "J1");
sumifs.add('=SUMIFS(E2:E9,A2:A9,"North")', v(276));
sumifs.add('=SUMIFS(E2:E9,A2:A9,"north")', v(276), {
    note: "Criteria text matches regardless of case.",
});
sumifs.add('=SUMIFS(E2:E9,A2:A9,"North",C2:C9,"Coffee")', v(96));
sumifs.add('=SUMIFS(E2:E9,A2:A9,"North*")', v(324), {
    note: "* matches any run of characters, so North East counts.",
});
sumifs.add('=SUMIFS(E2:E9,A2:A9,"*th*")', v(483));
sumifs.add('=SUMIFS(E2:E9,D2:D9,">5")', v(360));
sumifs.add('=SUMIFS(E2:E9,D2:D9,">=5")', v(435));
sumifs.add('=SUMIFS(E2:E9,D2:D9,"<>5")', v(474), {
    note: '"<>5" also matches the empty D9.',
});
sumifs.add('=SUMIFS(E2:E9,F2:F9,">="&DATE(2026,2,1),F2:F9,"<"&DATE(2026,3,1))', v(132));
sumifs.add('=SUMIFS(E2:E9,B2:B9,"Ana",A2:A9,"<>North")', v(66));
sumifs.add("=SUMIFS(E2:E9,A2:A9,H1)", v(159));
sumifs.add('=SUMIFS(E2:E9,A2:A9,"Nowhere")', v(0));
sumifs.add('=SUMIFS(E2:E9,A2:A9,"North",C2:C8,"Tea")', e("#VALUE!"), {
    note: "Every criteria range must be the same size as sum_range.",
});
sumifs.add('=SUMIFS(E2:E9,D2:D9,"")', v(30), { note: '"" matches empty cells.' });
sumifs.add('=SUMIFS(E2:E9,D2:D9,"<>")', v(519), { note: '"<>" matches non-empty cells.' });
sumifs.add('=SUMIFS(E2:E9,C2:C9,"?ea")', v(270));
sumifs.add("=SUMIFS(E2:E9,D2:D9,10)", v(120));
sumifs.add('=SUMIFS(E2:E9,D2:D9,"10")', v(120), {
    note: 'The criterion "10" is read as the number 10.',
});
sumifs.add('=SUMIFS(E2:E9,A2:A9,"=North")', v(276));
sumifs.add('=SUMIFS(E2:E9,D2:D9,">"&H2)', v(360));
sumifs.add('=SUMIFS(E2:E9,A2:A9,{"North","South"})', row(276, 159), {
    note: "An array criterion returns one total per element, which spills.",
});
sumifs.add('=SUM(SUMIFS(E2:E9,A2:A9,{"North","South"}))', v(435));
sumifs.add('=SUMIFS(E2:E9,A2:A9,"North",B2:B9,"Ben",C2:C9,"Cake")', v(60));
sumifs.add('=SUMIFS(E:E,A:A,"South")', v(159), { note: "Whole-column ranges." });
sumifs.add('=SUMIFS(E2:E9,F2:F9,"<"&DATE(2026,1,31))', v(195));

const sumif = group("sumif", "conditional-aggregates", "everyday-functions", book, "J1");
sumif.add('=SUMIF(A2:A9,"South",E2:E9)', v(159));
sumif.add('=SUMIF(E2:E9,">50")', v(435), { note: "Without sum_range, the range itself sums." });
sumif.add('=SUMIF(A2:A9,"North",E2)', v(276), {
    note: "A short sum_range is resized from its top-left cell to the criteria range's size (SUMIF docs, Remarks).",
});
sumif.add('=SUMIF(C2:C9,"<>Tea",E2:E9)', v(279));

const countifs = group("countifs", "conditional-aggregates", "everyday-functions", book, "J1");
countifs.add('=COUNTIFS(A2:A9,"North")', v(3));
countifs.add('=COUNTIFS(A2:A9,"North",D2:D9,">8")', v(2));
countifs.add('=COUNTIFS(D2:D9,"")', v(1));
countifs.add('=COUNTIFS(C2:C9,"T*")', v(4));
countifs.add('=COUNTIFS(F2:F9,"<"&DATE(2026,2,1))', v(2));
countifs.add('=COUNTIFS(B2:B9,"ana")', v(3));
countifs.add('=COUNTIFS(A2:A9,"*")', v(8));
countifs.add('=COUNTIFS(D2:D9,"*")', v(0), { note: "Wildcards match text only, never numbers." });
countifs.add('=COUNTIFS(D2:D9,"<>")', v(7));
countifs.add('=COUNTIFS(A2:A9,"North",B2:B9,"Ben",C2:C9,"Cake")', v(1));
countifs.add('=COUNTIFS(A2:A9,"<>North")', v(5));
countifs.add('=COUNTIF(E2:E9,">"&AVERAGE(E2:E9))', v(4));
countifs.add('=COUNTIF(A2:A9,"North")', v(3));
countifs.add('=COUNTIF(A1:F9,"Ana")', v(3), { note: "A two-dimensional range is fine." });
countifs.add('=COUNTIFS(A2:A9,"North",C2:C8,"Tea")', e("#VALUE!"));
countifs.add('=COUNTIF(D2:D9,"<5")', v(2));
countifs.add('=COUNTIF(A2:A9,"????")', v(2), { note: "Exactly four characters: East, West." });

const texts = sheet({
    ...block("A1", [
        ["x", 10],
        ["x", "20"],
        ["y", 5],
        ["A*B", 20],
        ["AxB", true],
        ["A?B", { error: "#N/A" }],
    ]),
});
const wild = group("criteria", "conditional-aggregates", "everyday-functions", texts, "J1");
wild.add('=SUMIFS(B1:B3,A1:A3,"x")', v(10), {
    note: "Text in sum_range, even a number stored as text, is ignored.",
});
wild.add('=COUNTIF(A4:A6,"A*B")', v(3));
wild.add('=COUNTIF(A4:A6,"A~*B")', v(1), { note: "~ escapes a wildcard." });
wild.add('=COUNTIF(A4:A6,"A?B")', v(3));
wild.add('=COUNTIF(A4:A6,"A~?B")', v(1));
wild.add("=COUNTIF(B1:B6,TRUE)", v(1));
wild.add('=COUNTIF(B1:B6,"#N/A")', v(1), { note: "An error criterion counts matching errors." });
wild.add('=COUNTIF(B1:B4,"20")', v(2), {
    confidence: "check",
    note: 'An equality criterion that looks numeric is expected to match both the number 20 and the text "20".',
});
wild.add('=COUNTIF(B1:B4,">15")', v(1), {
    confidence: "check",
    note: "Comparison criteria are expected to skip numbers stored as text.",
});
wild.add('=SUMIFS(B1:B6,A1:A6,"y")', v(5), {
    note: "Unmatched rows are not read, so the #N/A in B6 does not matter.",
    confidence: "check",
});
wild.add('=SUMIFS(B1:B6,A1:A6,"A~?B")', e("#N/A"), {
    note: "A matched cell holding an error makes the total that error.",
});

const avg = group("averageifs", "conditional-aggregates", "everyday-functions", book, "J1");
avg.add('=AVERAGEIFS(E2:E9,A2:A9,"North")', v(92));
avg.add('=AVERAGEIFS(E2:E9,C2:C9,"Tea")', v(67.5));
avg.add('=AVERAGEIFS(E2:E9,A2:A9,"Nowhere")', e("#DIV/0!"), {
    note: "No matching cells: #DIV/0! (AVERAGEIFS docs).",
});
avg.add('=AVERAGEIFS(D2:D9,C2:C9,"Tea")', v(20 / 3), {
    note: "Empty cells in average_range are ignored (AVERAGEIFS docs).",
});
avg.add('=AVERAGEIF(D2:D9,">4")', v(8.4));
avg.add('=AVERAGEIFS(E2:E9,F2:F9,">="&DATE(2026,3,1))', v(55.5));
avg.add('=AVERAGEIF(A2:A9,"South",E2:E9)', v(79.5));
avg.add('=AVERAGEIFS(E2:E9,A2:A9,"North",C2:C9,"Tea")', v(120));

const maxifs = group("maxifs", "conditional-aggregates", "everyday-functions", book, "J1");
maxifs.add('=MAXIFS(E2:E9,A2:A9,"North")', v(120));
maxifs.add('=MINIFS(E2:E9,A2:A9,"North")', v(60));
maxifs.add('=MAXIFS(E2:E9,A2:A9,"Nowhere")', v(0), {
    note: "No match returns 0 (MAXIFS docs).",
});
maxifs.add('=MINIFS(D2:D9,C2:C9,"Tea")', v(3));
maxifs.add('=MAXIFS(E2:E9,C2:C9,"Coffee",F2:F9,"<"&DATE(2026,3,1))', v(96));
maxifs.add('=MAXIFS(E2:E9,A2:A9,"North",C2:C8,"Tea")', e("#VALUE!"), {
    note: "max_range and every criteria range must match in size and shape (MAXIFS docs).",
});
maxifs.add('=MINIFS(E2:E9,A2:A9,"Nowhere")', v(0));
maxifs.add('=MAXIFS(F2:F9,B2:B9,"Ana")', v(serial(2026, 4, 2)));

const product = group("sumproduct", "aggregates", "everyday-functions", book, "J1");
product.add("=SUMPRODUCT(D2:D9,E2:E9)", v(3951), {
    note: "Empty cells count as 0.",
});
product.add('=SUMPRODUCT((A2:A9="North")*E2:E9)', v(276));
product.add('=SUMPRODUCT(--(C2:C9="Tea"))', v(4));
product.add("=SUMPRODUCT(D2:D5,E2:E4)", e("#VALUE!"), {
    note: "Arrays must have the same dimensions (SUMPRODUCT docs).",
});
product.add('=SUMPRODUCT((A2:A9="North")*(C2:C9="Coffee"),E2:E9)', v(96));
product.add("=SUMPRODUCT({1,2,3},{4,5,6})", v(32));
product.add("=SUMPRODUCT(A2:A3,E2:E3)", v(0), {
    note: "Non-numeric entries are treated as zero (SUMPRODUCT docs).",
});

export const conditionalCases: ConformanceCase[] = [
    ...sumifs.cases,
    ...sumif.cases,
    ...countifs.cases,
    ...wild.cases,
    ...avg.cases,
    ...maxifs.cases,
    ...product.cases,
];
