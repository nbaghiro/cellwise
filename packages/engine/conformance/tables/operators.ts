import { block, e, group, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

// A1:C3 for the reference operators; A5 empty; B5 a number stored as text.
const book = sheet({
    ...block("A1", [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
    ]),
    B5: "3",
});

const ops = group("operators", "operators", "formulas", book, "J1");
ops.add("=2+3*4", v(14));
ops.add("=(2+3)*4", v(20));
ops.add("=-2^2", v(4), {
    note: "Negation binds tighter than ^ (Excel operator precedence docs).",
});
ops.add("=0-2^2", v(-4));
ops.add("=2^3^2", v(64), { note: "^ is evaluated left to right." });
ops.add("=10-2-3", v(5));
ops.add("=2*-3", v(-6));
ops.add("=10/4", v(2.5));
ops.add("=100/10/2", v(5));
ops.add('="a"&"b"&1+2', v("ab3"), { note: "& binds looser than +." });
ops.add("=1+2&3", v("33"));
ops.add("=5%", v(0.05));
ops.add("=50%*200", v(100));
ops.add("=2+3%", v(2.03), { note: "% binds tighter than +." });
ops.add("=2^-1", v(0.5));
ops.add("=-2^0.5", e("#NUM!"), { note: "(-2)^0.5 has no real result." });
ops.add("=-(2^2)", v(-4));
ops.add("=-3^2", v(9));
ops.add("=2*3^2", v(18));
ops.add("=(1+2)^2/3", v(3));
ops.add("=2^3*2", v(16));
ops.add("=1+2*3-4/2", v(5));
ops.add("=+5", v(5));
ops.add("=--5", v(5));
ops.add("=1+2=3", v(true), { note: "Comparison binds loosest." });
ops.add("=1&2=12", v(false), {
    note: 'The text "12" is not equal to the number 12.',
});
ops.add('=1&2="12"', v(true));

const cmp = group("compare", "operators", "formulas", book, "J1");
cmp.add("=1=1", v(true));
cmp.add("=1<2=TRUE", v(true));
cmp.add('="a"<"b"', v(true));
cmp.add('="Z"<"a"', v(false), { note: "Text compares without regard to case." });
cmp.add('="a"="A"', v(true));
cmp.add('=1<"a"', v(true), { note: "Numbers sort before text." });
cmp.add('="1"=1', v(false), { note: "Comparison does not convert text to numbers." });
cmp.add("=TRUE>1", v(true), { note: "Logical values sort after numbers and text." });
cmp.add('="abc">1000', v(true));
cmp.add('=TRUE>"zzz"', v(true));
cmp.add("=3>2>1", v(true), { note: "(3>2) is TRUE, and TRUE > 1." });
cmp.add("=A5=0", v(true), { note: "An empty cell compares equal to 0." });
cmp.add('=A5=""', v(true), { note: 'An empty cell compares equal to "".' });
cmp.add("=A5=FALSE", v(true), { note: "An empty cell compares equal to FALSE." });
cmp.add("=B5=3", v(false));
cmp.add("=B5>2", v(true), { note: "Text is greater than any number." });
cmp.add("=1<>1", v(false));
cmp.add('="apple"<"apples"', v(true));
cmp.add("=TRUE=1", v(false));
cmp.add('="b">="B"', v(true));
cmp.add("=FALSE<TRUE", v(true));

const refs = group("ref-operators", "operators", "formulas", book, "J1");
refs.add("=SUM(A1:C1 B1:B3)", v(2), { note: "A space is the intersection operator." });
refs.add("=SUM(A1:A2 C1:C2)", e("#NULL!"), { note: "Ranges that don't meet give #NULL!." });
refs.add("=SUM((A1,C3))", v(10), { note: "A comma inside parentheses is the union operator." });
refs.add("=SUM(A1:B2,C3)", v(21));
refs.add("=SUM(A1:C3)", v(45));
refs.add("=SUM(B2:B2)", v(5));
refs.add("=SUM(C3:A1)", v(45), { note: "Corners may be given in either order." });
refs.add("=A1:A3 A2:C2", v(4));

export const operatorCases: ConformanceCase[] = [...ops.cases, ...cmp.cases, ...refs.cases];
