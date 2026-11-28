import { e, group, row, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

// A1 is a score, A2 is empty, A3 is text, A4 is #DIV/0!, A5 is TRUE.
const book = sheet({ A1: 85, A3: "abc", A4: "=1/0", A5: true, B1: "abc", B2: "def" });

const ifs = group("if", "logical", "everyday-functions", book, "J1");
ifs.add('=IF(1>2,"a","b")', v("b"));
ifs.add("=IF(TRUE,1)", v(1));
ifs.add("=IF(FALSE,1)", v(false), { note: "Without value_if_false, IF returns FALSE." });
ifs.add("=IF(FALSE,1,)", v(0), { note: "An empty value_if_false argument returns 0." });
ifs.add('=IF("abc",1,2)', e("#VALUE!"));
ifs.add('=IF(0,"y","n")', v("n"));
ifs.add('=IF(-3,"y","n")', v("y"), { note: "Any non-zero number is TRUE." });
ifs.add('=IF(A2="","blank","x")', v("blank"));
ifs.add('=IF(A2,"y","n")', v("n"), { note: "An empty cell is FALSE." });
ifs.add("=IF(1/0>1,1,2)", e("#DIV/0!"));
ifs.add('=IF(TRUE,"ok",1/0)', v("ok"), { note: "Only the chosen branch is evaluated." });
ifs.add('=IF(A1>=80,"Pass","Fail")', v("Pass"));
ifs.add('=IF(A4>0,"y","n")', e("#DIV/0!"));
ifs.add('=IF(A5,"y","n")', v("y"));
ifs.add('=IF(A1>90,"A",IF(A1>80,"B","C"))', v("B"));
ifs.add('=IF("TRUE",1,2)', v(1), {
    confidence: "check",
    note: 'Text "TRUE" is expected to be read as the logical TRUE.',
});
ifs.add('=IF({1,0,1},"y","n")', row("y", "n", "y"), {
    note: "An array condition returns an array, which spills.",
});
ifs.add("=IF(A2=0,1,2)", v(1), { note: "An empty cell equals 0." });

const multi = group("ifs", "logical", "everyday-functions", book, "J1");
multi.add('=IFS(A1>=90,"A",A1>=80,"B",TRUE,"C")', v("B"));
multi.add("=IFS(FALSE,1)", e("#N/A"), { note: "No TRUE condition gives #N/A (IFS docs)." });
multi.add('=IFS(1,"x")', v("x"));
multi.add('=IFS(A1>90,"A",A1>95,"A+")', e("#N/A"));
multi.add('=IFS("abc",1)', e("#VALUE!"), {
    note: "A condition that is not logical gives #VALUE! (IFS docs).",
});
multi.add('=SWITCH(2,1,"a",2,"b","z")', v("b"));
multi.add('=SWITCH(9,1,"a",2,"b")', e("#N/A"), {
    note: "No match and no default gives #N/A (SWITCH docs).",
});
multi.add('=SWITCH(9,1,"a","z")', v("z"));
multi.add('=SWITCH("b","a",1,"B",2)', v(2), {
    confidence: "check",
    note: "SWITCH is expected to compare text as = does, regardless of case.",
});

const errs = group("iferror", "logical", "formulas", book, "J1");
errs.add('=IFERROR(1/0,"none")', v("none"));
errs.add('=IFERROR(5,"none")', v(5));
errs.add('=IFERROR(A2,"x")', v(0), {
    note: "An empty cell passes through as 0.",
});
errs.add('=IFERROR(NA(),"n")', v("n"));
errs.add('=IFNA(NA(),"n")', v("n"));
errs.add('=IFNA(1/0,"n")', e("#DIV/0!"), { note: "IFNA catches only #N/A." });
errs.add("=IFERROR(1/0,1/0)", e("#DIV/0!"));
errs.add('=IFERROR(A4,"bad")', v("bad"));
errs.add('=IFERROR(VLOOKUP("z",B1:B2,1,FALSE),"missing")', v("missing"));
errs.add('=IFNA(A3,"n")', v("abc"));
errs.add('=IFERROR({1,2}/{1,0},"x")', row(1, "x"), {
    note: "IFERROR works element by element on an array.",
});

const bools = group("boolean", "logical", "everyday-functions", book, "J1");
bools.add("=AND(TRUE,1)", v(true));
bools.add("=AND(TRUE,0)", v(false));
bools.add('=AND("abc")', e("#VALUE!"));
bools.add("=AND(B1:B2)", e("#VALUE!"), {
    note: "A range with no logical values gives #VALUE! (AND docs).",
});
bools.add("=AND(A3,A5)", v(true), { note: "Text in a reference is ignored." });
bools.add("=AND(A2)", e("#VALUE!"), {
    note: "An empty reference holds no logical values.",
    confidence: "check",
});
bools.add("=OR(FALSE,0)", v(false));
bools.add("=OR(FALSE,2)", v(true));
bools.add("=OR(A1>90,A1<90)", v(true));
bools.add("=NOT(0)", v(true));
bools.add('=NOT("abc")', e("#VALUE!"));
bools.add("=NOT(A1>80)", v(false));
bools.add("=XOR(TRUE,TRUE)", v(false));
bools.add("=XOR(TRUE,FALSE,TRUE)", v(false));
bools.add("=XOR(TRUE,TRUE,TRUE)", v(true), { note: "TRUE when an odd number of inputs is TRUE." });
bools.add("=AND(A1>80,A1<90)", v(true));
bools.add("=OR(A4,TRUE)", e("#DIV/0!"), { note: "An error argument propagates." });
bools.add("=AND({TRUE,TRUE,FALSE})", v(false));
bools.add("=OR({0,0,1})", v(true));
bools.add("=TRUE()", v(true));
bools.add("=FALSE()", v(false));

export const logicalCases: ConformanceCase[] = [
    ...ifs.cases,
    ...multi.cases,
    ...errs.cases,
    ...bools.cases,
];
