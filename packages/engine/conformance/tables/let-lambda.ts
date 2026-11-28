import { block, col, e, group, row, s, v } from "../build";
import type { ConformanceCase, WorkbookSetup } from "../types";

const book: WorkbookSetup = {
    sheets: [
        {
            name: "Sheet1",
            cells: block("A1", [
                ["Name", "Score"],
                ["Ana", 82],
                ["Ben", 95],
                ["Cy", 67],
                ["Dee", 95],
            ]),
        },
    ],
    names: [
        { name: "TaxRate", refersTo: "=0.2" },
        { name: "Double", refersTo: "=LAMBDA(x,x*2)" },
        { name: "Fact", refersTo: "=LAMBDA(n,IF(n<=1,1,n*Fact(n-1)))" },
        { name: "Commission", refersTo: "=LAMBDA(sales,IF(sales>90,sales*0.1,sales*0.05))" },
    ],
};

const let_ = group("let", "let-lambda", "let-and-lambda", book, "H1");
let_.add("=LET(x,2,x*3)", v(6));
let_.add("=LET(x,2,y,x+1,x*y)", v(6), { note: "Later names can use earlier ones." });
let_.add("=LET(total,SUM(B2:B5),total/COUNT(B2:B5))", v(84.75));
let_.add("=LET(r,FILTER(A2:A5,B2:B5>90),ROWS(r))", v(2));
let_.add("=LET(s,SEQUENCE(3),s*s)", col(1, 4, 9), {
    note: "LET can return an array, which spills.",
});
let_.add("=LET(x,5,y)", e("#NAME?"));
let_.add("=LET(TaxRate,0.5,TaxRate*10)", v(5), { note: "A LET name shadows a defined name." });
let_.add("=LET(x,1,LET(x,2,x)+x)", v(3), { note: "An inner LET has its own scope." });
let_.add('=LET(n,"Ana",XLOOKUP(n,A2:A5,B2:B5))', v(82), { unit: "let-and-lambda" });
let_.add("=LET(a,B2:B5,MAX(a)-MIN(a))", v(28));
let_.add("=LET(x,10,y,x/0,IFERROR(y,0))", v(0));

const lam = group("lambda", "let-lambda", "let-and-lambda", book, "H1");
lam.add("=LAMBDA(x,x*2)(21)", v(42));
lam.add("=LAMBDA(x,y,x+y)(1,2)", v(3));
lam.add("=LAMBDA(x,x*2)", e("#CALC!"), {
    note: "A LAMBDA that is never called gives #CALC! in a cell (LAMBDA docs).",
});
lam.add("=LAMBDA(x,x)(1,2)", e("#VALUE!"), {
    note: "Too many arguments give #VALUE! (LAMBDA docs).",
});
lam.add("=Double(21)", v(42), { note: "A LAMBDA saved as a name works like a function." });
lam.add("=Fact(5)", v(120), { note: "A named LAMBDA may call itself." });
lam.add("=Commission(100)", v(10));
lam.add("=Double(B2:B3)", col(164, 190));
lam.add("=LET(f,LAMBDA(x,x+1),f(1))", v(2));
lam.add("=MAP(SEQUENCE(3),LAMBDA(x,x*10))", col(10, 20, 30));
lam.add("=REDUCE(0,SEQUENCE(4),LAMBDA(a,b,a+b))", v(10));
lam.add("=SCAN(0,{1,2,3},LAMBDA(a,b,a+b))", row(1, 3, 6), {
    note: "SCAN keeps each running total.",
});
lam.add("=BYROW({1,2;3,4},LAMBDA(r,SUM(r)))", col(3, 7));
lam.add("=BYCOL({1,2;3,4},LAMBDA(c,SUM(c)))", row(4, 6));
lam.add(
    "=MAKEARRAY(2,2,LAMBDA(r,c,r*c))",
    s([
        [1, 2],
        [2, 4],
    ]),
);
lam.add("=MAP(B2:B5,LAMBDA(x,Commission(x)))", col(4.1, 9.5, 3.35, 9.5), { tolerance: 1e-9 });
lam.add("=LAMBDA(x,[y],IF(ISOMITTED(y),x,x+y))(1)", v(1), {
    confidence: "check",
    note: "Optional parameters are written in brackets; ISOMITTED is TRUE when one is left out.",
});
lam.add("=REDUCE(1,SEQUENCE(5),LAMBDA(a,b,a*b))", v(120));
lam.add("=BYROW(B2:B5,LAMBDA(r,r>90))", col(false, true, false, true));
lam.add("=Double()", e("#VALUE!"), {
    confidence: "check",
    note: "Too few arguments to a named LAMBDA are expected to give #VALUE!.",
});

export const letLambdaCases: ConformanceCase[] = [...let_.cases, ...lam.cases];
