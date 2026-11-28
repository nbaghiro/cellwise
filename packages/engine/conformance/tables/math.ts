import { e, group, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

const book = sheet({ A1: 2.345, A2: "2.5", A3: -7.5 });

const round = group("round", "math", "everyday-functions", book, "J1");
round.add("=ROUND(2.5,0)", v(3), { note: "Halves round away from zero." });
round.add("=ROUND(-2.5,0)", v(-3));
round.add("=ROUND(1234.567,-2)", v(1200));
round.add("=ROUND(A1,2)", v(2.35), {
    note: "2.345 rounds to 2.35 in Excel, although the binary double sits just below 2.345.",
});
round.add("=ROUND(1.005,2)", v(1.01), {
    confidence: "check",
    note: "Excel rounds the 15-digit decimal value, so 1.005 gives 1.01.",
});
round.add("=ROUND(3.14159,3)", v(3.142));
round.add("=ROUND(A2,0)", v(3), { note: "A number stored as text is converted." });
round.add("=ROUND(A3,0)", v(-8));
round.add("=ROUNDUP(3.2,0)", v(4));
round.add("=ROUNDUP(-3.2,0)", v(-4), { note: "ROUNDUP rounds away from zero." });
round.add("=ROUNDUP(3.14159,2)", v(3.15));
round.add("=ROUNDDOWN(-3.7,0)", v(-3), { note: "ROUNDDOWN rounds toward zero." });
round.add("=ROUNDDOWN(3.789,1)", v(3.7));
round.add("=ROUNDUP(1234,-2)", v(1300));
round.add("=INT(-3.2)", v(-4), { note: "INT rounds down to the next lower integer." });
round.add("=INT(3.9)", v(3));
round.add("=TRUNC(-3.7)", v(-3));
round.add("=TRUNC(3.14159,2)", v(3.14));
round.add("=MROUND(10,3)", v(9));
round.add("=MROUND(-10,3)", e("#NUM!"), {
    note: "Number and multiple with different signs give #NUM! (MROUND docs).",
});
round.add("=MROUND(7.5,5)", v(10), { note: "A midpoint rounds away from zero." });
round.add("=MROUND(1.3,0.2)", v(1.4));
round.add("=CEILING(2.5,1)", v(3));
round.add("=FLOOR(2.5,1)", v(2));
round.add("=CEILING.MATH(-4.2)", v(-4));
round.add("=FLOOR.MATH(-4.2)", v(-5));
round.add("=CEILING(4.42,0.05)", v(4.45));
round.add("=EVEN(3)", v(4));
round.add("=ODD(2)", v(3));
round.add("=ROUND(2.5,)", v(3), { note: "An empty num_digits argument is 0." });

const math = group("math", "math", "everyday-functions", book, "J1");
math.add("=MOD(10,3)", v(1));
math.add("=MOD(-10,3)", v(2), { note: "The result has the sign of the divisor (MOD docs)." });
math.add("=MOD(10,-3)", v(-2));
math.add("=MOD(5,0)", e("#DIV/0!"));
math.add("=MOD(7.5,2)", v(1.5));
math.add("=ABS(-4)", v(4));
math.add("=SQRT(16)", v(4));
math.add("=SQRT(-1)", e("#NUM!"));
math.add("=POWER(2,10)", v(1024));
math.add("=2^0.5", v(Math.SQRT2));
math.add("=PRODUCT(2,3,4)", v(24));
math.add("=QUOTIENT(7,2)", v(3));
math.add("=QUOTIENT(-7,2)", v(-3), { note: "QUOTIENT drops the remainder toward zero." });
math.add("=SUMSQ(3,4)", v(25));
math.add("=SIGN(-12)", v(-1));
math.add("=ROUND(PI(),4)", v(3.1416));
math.add("=GCD(24,36)", v(12));
math.add("=LCM(4,6)", v(12));
math.add("=1/3*3", v(1));
math.add("=0.1+0.2=0.3", v(true), {
    confidence: "check",
    note: "Excel is expected to treat the two sides as equal because it compares to 15 significant digits.",
});
math.add("=10^400", e("#NUM!"), { note: "Results beyond about 1.8E308 give #NUM!." });
math.add("=EXP(0)", v(1));
math.add("=LN(EXP(2))", v(2));
math.add("=LOG(1000)", v(3));
math.add("=LOG10(0.01)", v(-2));
math.add("=LN(0)", e("#NUM!"));
math.add("=FACT(5)", v(120));
math.add("=FACT(-1)", e("#NUM!"));
math.add("=COMBIN(5,2)", v(10));
math.add("=ABS(A2)", v(2.5));

export const mathCases: ConformanceCase[] = [...round.cases, ...math.cases];
