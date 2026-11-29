// Expected values come from Excel's own function reference examples where one exists.
import { describe, expect, it } from "vitest";
import { shiftFormula } from "./formula-text";
import { ERR, type Scalar } from "./values";
import { type RawInput, Workbook } from "./workbook";

function calc(formula: string, cells: Record<string, RawInput> = {}): Scalar {
    const wb = new Workbook({ now: 46350 });
    wb.setInputs("Sheet1", { ...cells, Z100: formula });
    return wb.getValue("Sheet1", "Z100");
}

function spill(formula: string, range: string, cells: Record<string, RawInput> = {}): Scalar[][] {
    const wb = new Workbook({ now: 46350 });
    wb.setInputs("Sheet1", { ...cells, AA1: formula });
    return wb.getRange("Sheet1", range);
}

const column = (start: string, values: RawInput[]): Record<string, RawInput> => {
    const col = start.replace(/\d+$/, "");
    const row = Number(start.replace(/^\D+/, ""));
    return Object.fromEntries(values.map((v, i) => [`${col}${row + i}`, v]));
};

describe("math", () => {
    it.each([
        ["=ROUND(2.15,1)", 2.2],
        ["=ROUND(2.149,1)", 2.1],
        ["=ROUND(-1.475,2)", -1.48],
        ["=ROUND(21.5,-1)", 20],
        ["=ROUND(2.675,2)", 2.68],
        ["=ROUNDUP(3.2,0)", 4],
        ["=ROUNDUP(-3.14159,1)", -3.2],
        ["=ROUNDDOWN(-3.14159,1)", -3.1],
        ["=ROUNDDOWN(31415.92654,-2)", 31400],
        ["=MROUND(10,3)", 9],
        ["=MROUND(-10,-3)", -9],
        ["=MROUND(1.3,0.2)", 1.4],
        ["=INT(-8.9)", -9],
        ["=TRUNC(-8.9)", -8],
        ["=MOD(3,2)", 1],
        ["=MOD(-3,2)", 1],
        ["=MOD(3,-2)", -1],
        ["=MOD(-3,-2)", -1],
        ["=CEILING(2.5,1)", 3],
        ["=CEILING(-2.5,-2)", -4],
        ["=CEILING(-2.5,2)", -2],
        ["=CEILING(0.234,0.01)", 0.24],
        ["=FLOOR(3.7,2)", 2],
        ["=FLOOR(-2.5,-2)", -2],
        ["=CEILING.MATH(-5.5,2,-1)", -6],
        ["=FLOOR.MATH(-5.5,2,-1)", -4],
        ["=EVEN(1.5)", 2],
        ["=EVEN(-1)", -2],
        ["=ODD(1.5)", 3],
        ["=ODD(2)", 3],
        ["=ODD(-2)", -3],
        ["=GCD(24,36)", 12],
        ["=LCM(24,36)", 72],
        ["=FACT(5)", 120],
        ["=POWER(5,2)", 25],
        ["=SQRT(16)", 4],
        ["=QUOTIENT(-10,3)", -3],
        ["=SUMPRODUCT({3,4;8,6;1,9},{2,7;6,7;5,3})", 156],
        ["=SUMSQ(3,4)", 25],
        ["=LOG(8,2)", 3],
        ["=ABS(-4)", 4],
        ["=SIGN(-0.5)", -1],
        ["=COMBIN(8,2)", 28],
        ["=PERMUT(100,3)", 970200],
        ["=DEGREES(PI())", 180],
        ["=SIN(RADIANS(30))", 0.5],
        ["=ATAN2(1,1)", Math.PI / 4],
    ])("%s is %s", (f, v) => {
        expect(calc(f)).toBeCloseTo(v, 10);
    });

    it.each([
        ["=MROUND(5,-2)", ERR.NUM],
        ["=FLOOR(2.5,-2)", ERR.NUM],
        ["=SQRT(-16)", ERR.NUM],
        ["=MOD(3,0)", ERR.DIV0],
        ["=0^0", ERR.NUM],
        ["=LN(0)", ERR.NUM],
    ])("%s is an error", (f, e) => {
        expect(calc(f)).toBe(e);
    });

    it("counts typed arguments but skips text and logicals in cells", () => {
        expect(calc('=SUM("5",TRUE,1)')).toBe(7);
        expect(calc("=SUM(A1:A3)", { A1: "'5", A2: true, A3: 2 })).toBe(2);
        expect(calc('=SUM("x")')).toBe(ERR.VALUE);
        expect(calc("=SUM(A1:A2)", { A1: 1, A2: "=1/0" })).toBe(ERR.DIV0);
    });

    it("totals visible rows with SUBTOTAL 109 and skips nested subtotals", () => {
        const wb = new Workbook();
        wb.setInputs("Sheet1", {
            A1: 1,
            A2: 2,
            A3: 3,
            A4: "=SUBTOTAL(9,A1:A3)",
            A5: "=SUBTOTAL(9,A1:A4)",
            A6: "=SUBTOTAL(109,A1:A3)",
        });
        expect(wb.getValue("Sheet1", "A5")).toBe(6);
        wb.setRowHidden("Sheet1", 2, true);
        expect(wb.getValue("Sheet1", "A4")).toBe(6);
        expect(wb.getValue("Sheet1", "A6")).toBe(4);
    });

    it("leaves filtered rows out of SUBTOTAL 9 and 109, and of AGGREGATE only when asked", () => {
        const wb = new Workbook();
        wb.setInputs("Sheet1", {
            A1: 1,
            A2: 2,
            A3: 3,
            B1: "=SUBTOTAL(9,A1:A3)",
            B2: "=SUBTOTAL(109,A1:A3)",
            B3: "=AGGREGATE(9,0,A1:A3)",
            B4: "=AGGREGATE(9,5,A1:A3)",
        });
        wb.setRowFiltered("Sheet1", 2, true);
        expect(wb.getValue("Sheet1", "B1")).toBe(4);
        expect(wb.getValue("Sheet1", "B2")).toBe(4);
        expect(wb.getValue("Sheet1", "B3")).toBe(6);
        expect(wb.getValue("Sheet1", "B4")).toBe(4);
    });

    it("ignores errors in AGGREGATE when asked", () => {
        expect(calc("=AGGREGATE(9,6,A1:A3)", { A1: 1, A2: "=1/0", A3: 2 })).toBe(3);
        expect(calc("=AGGREGATE(14,6,A1:A3,1)", { A1: 1, A2: "=NA()", A3: 5 })).toBe(5);
    });

    it("draws seeded random numbers in range", () => {
        const v = calc("=RANDBETWEEN(1,6)");
        expect(typeof v === "number" && v >= 1 && v <= 6 && Number.isInteger(v)).toBe(true);
    });
});

describe("statistics", () => {
    const sales = [1345, 1301, 1368, 1322, 1310, 1370, 1318, 1350, 1303, 1299];
    it.each([
        ["=AVERAGE(1,2,3,4)", 2.5],
        ["=MEDIAN(1,2,3,4,5,6)", 3.5],
        ["=MODE(5.6,4,4,3,2,4)", 4],
        ["=LARGE({3,5,3,5,4},3)", 4],
        ["=SMALL({3,4,5,2,3,4,6,4,7},4)", 4],
        ["=RANK.EQ(7,{7,3.5,3.5,1,2},1)", 5],
        ["=RANK.AVG(94,{89,88,92,101,94,97,95})", 4],
        ["=PERCENTILE.INC({1,3,2,4},0.3)", 1.9],
        ["=QUARTILE.INC({1,2,4,7,8,9,10,12},1)", 3.5],
        ["=PERCENTILE.EXC({1,2,3,6,6,6,7,8,9},0.25)", 2.5],
        ["=CORREL({3,2,4,5,6},{9,7,12,15,17})", 0.997054486],
        ["=FORECAST.LINEAR(30,{6,7,9,15,21},{20,28,31,38,40})", 10.607253],
        ["=SLOPE({2,3,9,1,8,7,5},{6,5,11,7,5,4,4})", 0.305556],
        ["=INTERCEPT({2,3,9,1,8},{6,5,11,7,5})", 0.0483871],
        ["=MAX(A1:A10)", 1370],
        ["=MIN(A1:A10)", 1299],
        ["=STDEV.S(A1:A10)", 27.46391572],
        ["=STDEV.P(A1:A10)", 26.05455814],
        ["=VAR.S(A1:A10)", 754.2666667],
        ["=VAR.P(A1:A10)", 678.84],
    ])("%s is %s", (f, v) => {
        expect(calc(f, column("A1", sales))).toBeCloseTo(v, 5);
    });

    it("bins values with FREQUENCY", () => {
        const scores = column("A1", [79, 85, 78, 85, 50, 81, 95, 88, 97]);
        const bins = column("B1", [70, 79, 89]);
        expect(spill("=FREQUENCY(A1:A9,B1:B3)", "AA1:AA4", { ...scores, ...bins })).toEqual([
            [1],
            [2],
            [4],
            [2],
        ]);
    });

    it("counts numbers, non-empty cells and blanks", () => {
        const cells = { A1: 1, A2: "'2", A3: "x", A4: true, A5: '=""', A7: "=1/0" };
        expect(calc("=COUNT(A1:A7)", cells)).toBe(1);
        expect(calc("=COUNTA(A1:A7)", cells)).toBe(6);
        expect(calc("=COUNTBLANK(A1:A7)", cells)).toBe(2);
        expect(calc('=COUNT(1,"2",TRUE,"x")')).toBe(3);
        expect(calc("=AVERAGE(A1:A3)", { A1: "x" })).toBe(ERR.DIV0);
    });

    it("counts text as 0 and TRUE as 1 in the A family", () => {
        const cells = { A1: 10, A2: "'20", A3: true, A4: false, A5: '=""', A7: "x" };
        expect(calc("=AVERAGEA(A1:A7)", cells)).toBeCloseTo(11 / 6, 12);
        expect(calc("=MAXA(A1:A7)", cells)).toBe(10);
        expect(calc("=MINA(A1:A7)", cells)).toBe(0);
        expect(calc("=MINA(A1:A2)", { A1: 5, A2: true })).toBe(1);
        expect(calc("=MAXA(A1:A2)", { A1: -5, A2: "x" })).toBe(0);
        expect(calc("=MAXA(A1:A3)")).toBe(0);
        expect(calc("=AVERAGEA(A1:A3)")).toBe(ERR.DIV0);
        expect(calc("=AVERAGEA(A1:A2)", { A1: 1, A2: "=1/0" })).toBe(ERR.DIV0);
    });

    it("coerces typed arguments in the A family", () => {
        expect(calc('=AVERAGEA(1,"3",TRUE)')).toBeCloseTo(5 / 3, 12);
        expect(calc('=MAXA("x")')).toBe(ERR.VALUE);
        expect(calc('=AVERAGEA({1,TRUE,"x"})')).toBeCloseTo(2 / 3, 12);
        expect(calc('=COUNTA(1,"",FALSE)')).toBe(3);
    });
});

describe("conditional aggregates", () => {
    const values = {
        ...column("A2", [100000, 200000, 300000, 400000]),
        ...column("B2", [7000, 14000, 21000, 28000]),
    };
    it("SUMIF", () => {
        expect(calc('=SUMIF(A2:A5,">160000",B2:B5)', values)).toBe(63000);
        expect(calc('=SUMIF(A2:A5,">160000")', values)).toBe(900000);
        expect(calc("=SUMIF(A2:A5,300000,B2:B5)", values)).toBe(21000);
        expect(calc('=SUMIF(A2:A5,">"&C1,B2:B5)', { ...values, C1: 250000 })).toBe(49000);
    });

    const fruit = {
        ...column("A2", ["apples", "oranges", "peaches", "apples"]),
        ...column("B2", [32, 54, 75, 86]),
    };
    it("COUNTIF with operators and wildcards", () => {
        expect(calc('=COUNTIF(A2:A5,"apples")', fruit)).toBe(2);
        expect(calc('=COUNTIF(A2:A5,"APPLES")', fruit)).toBe(2);
        expect(calc('=COUNTIF(B2:B5,">55")', fruit)).toBe(2);
        expect(calc('=COUNTIF(B2:B5,"<>"&B4)', fruit)).toBe(3);
        expect(calc('=COUNTIF(A2:A5,"?????es")', fruit)).toBe(2);
        expect(calc('=COUNTIF(A2:A5,"*")', fruit)).toBe(4);
        expect(calc('=COUNTIF(A2:A5,"*an*")', fruit)).toBe(1);
        expect(calc('=COUNTIF(A1:A3,"~*")', { A1: "*", A2: "a*" })).toBe(1);
    });

    it("COUNTIF on blanks and non-blanks", () => {
        const cells = { A1: 1, A3: '=""', A4: "x" };
        expect(calc('=COUNTIF(A1:A4,"")', cells)).toBe(2);
        expect(calc('=COUNTIF(A1:A4,"<>")', cells)).toBe(2);
    });

    const sold = {
        ...column("A2", [5, 4, 15, 3, 22, 12, 10, 33]),
        ...column("B2", [
            "Apples",
            "Apples",
            "Artichokes",
            "Artichokes",
            "Bananas",
            "Bananas",
            "Carrots",
            "Carrots",
        ]),
        ...column("C2", ["Tom", "Sarah", "Tom", "Sarah", "Tom", "Sarah", "Tom", "Sarah"]),
    };
    it("SUMIFS, COUNTIFS and AVERAGEIFS", () => {
        expect(calc('=SUMIFS(A2:A9,B2:B9,"=A*",C2:C9,"Tom")', sold)).toBe(20);
        expect(calc('=SUMIFS(A2:A9,B2:B9,"<>Bananas",C2:C9,"Tom")', sold)).toBe(30);
        expect(calc('=COUNTIFS(B2:B9,"*a*",C2:C9,"Sarah")', sold)).toBe(4);
        expect(calc('=AVERAGEIFS(A2:A9,C2:C9,"Tom")', sold)).toBe(13);
        expect(calc('=AVERAGEIFS(A2:A9,C2:C9,"Nobody")', sold)).toBe(ERR.DIV0);
        expect(calc('=SUMIFS(A2:A9,B2:B8,"Apples")', sold)).toBe(ERR.VALUE);
    });

    it("MAXIFS and MINIFS", () => {
        const cells = {
            ...column("A2", [89, 93, 96, 85, 91, 88]),
            ...column("B2", [1, 2, 2, 3, 1, 1]),
        };
        expect(calc("=MAXIFS(A2:A7,B2:B7,1)", cells)).toBe(91);
        expect(calc("=MINIFS(A2:A7,B2:B7,1)", cells)).toBe(88);
        expect(calc("=MAXIFS(A2:A7,B2:B7,9)", cells)).toBe(0);
    });

    it("matches dates against date criteria", () => {
        const cells = {
            ...column("A1", ["2026-01-05", "2026-02-10", "2026-03-15"]),
            ...column("B1", [10, 20, 30]),
            C1: "2026-02-01",
        };
        expect(calc('=SUMIFS(B1:B3,A1:A3,">="&C1)', cells)).toBe(50);
        expect(calc('=SUMIFS(B1:B3,A1:A3,">=2026-02-01")', cells)).toBe(50);
    });

    it("matches numbers stored as text with a number criterion", () => {
        expect(calc("=COUNTIF(A1:A3,5)", { A1: 5, A2: "'5", A3: 6 })).toBe(2);
        expect(calc("=SUMIF(A1:A3,5,B1:B3)", { A1: 5, A2: "'5", B1: 1, B2: 2 })).toBe(3);
    });
});

describe("logical and information", () => {
    it.each<[string, Scalar]>([
        ['=IF(1>2,"a")', false],
        ['=IF(1<2,,"b")', 0],
        ['=IF("x",1,2)', ERR.VALUE],
        ['=IFS(1>2,"a",2>1,"b")', "b"],
        ['=IFS(1>2,"a")', ERR.NA],
        ['=SWITCH(2,1,"one",2,"two","other")', "two"],
        ['=SWITCH(9,1,"one","other")', "other"],
        ['=SWITCH(9,1,"one")', ERR.NA],
        ['=IFERROR(1/0,"bad")', "bad"],
        ['=IFNA(NA(),"none")', "none"],
        ['=IFNA(1/0,"none")', ERR.DIV0],
        ["=AND(TRUE,1)", true],
        ["=OR(FALSE,0)", false],
        ["=XOR(TRUE,TRUE,TRUE)", true],
        ["=NOT(0)", true],
        ['=AND("x")', ERR.VALUE],
        ["=ISBLANK(B1)", true],
        ['=ISTEXT("1")', true],
        ['=ISNUMBER("1")', false],
        ["=ISERR(NA())", false],
        ["=ISERROR(NA())", true],
        ["=ISNA(NA())", true],
        ["=ISEVEN(-2.5)", true],
        ["=ISODD(3)", true],
        ['=TYPE("a")', 2],
        ["=TYPE({1,2})", 64],
        ["=ERROR.TYPE(1/0)", 2],
        ["=N(TRUE)", 1],
        ["=T(1)", ""],
        ['=CHOOSE(2,"a","b","c")', "b"],
        ['=CHOOSE(4,"a","b")', ERR.VALUE],
    ])("%s", (f, v) => {
        expect(calc(f)).toBe(v);
    });

    it("AND and OR read logicals from ranges and skip text", () => {
        expect(calc("=AND(A1:A3)", { A1: true, A2: "x", A3: 1 })).toBe(true);
        expect(calc("=OR(A1:A2)", { A1: "x" })).toBe(ERR.VALUE);
    });

    it("compares text without case and orders numbers before text", () => {
        expect(calc('="abc"="ABC"')).toBe(true);
        expect(calc('=1<"a"')).toBe(true);
        expect(calc('="a"<TRUE')).toBe(true);
        expect(calc('="42"=42')).toBe(false);
        expect(calc("=0.1+0.2=0.3")).toBe(true);
        expect(calc("=A1=0", {})).toBe(true);
        expect(calc('=A1=""', {})).toBe(true);
    });

    it("lifts IF over arrays", () => {
        expect(calc("=SUM(IF(A1:A3>1,A1:A3,0))", { A1: 1, A2: 2, A3: 3 })).toBe(5);
        expect(calc("=SUM(IFERROR(1/A1:A3,0))", { A1: 1, A2: 0, A3: 2 })).toBe(1.5);
    });
});

describe("text", () => {
    it.each<[string, Scalar]>([
        ['=LEFT("Sale Price",4)', "Sale"],
        ['=RIGHT("Stock Number")', "r"],
        ['=MID("Fluid Flow",7,20)', "Flow"],
        ['=LEN("Phoenix, AZ")', 11],
        ['=FIND("M","Miriam McGovern")', 1],
        ['=FIND("m","Miriam McGovern")', 6],
        ['=FIND("M","Miriam McGovern",3)', 8],
        ['=FIND("z","abc")', ERR.VALUE],
        ['=SEARCH("e","Statements",6)', 7],
        ['=SEARCH("margin","Profit Margin")', 8],
        ['=SEARCH("p?o","Profit")', 1],
        ['=UPPER("total")', "TOTAL"],
        ['=LOWER("E. E. Cummings")', "e. e. cummings"],
        ['=PROPER("this is a TITLE")', "This Is A Title"],
        ['=PROPER("2-way street")', "2-Way Street"],
        ['=PROPER("76BudGet")', "76Budget"],
        ['=TRIM("  First Quarter   Earnings ")', "First Quarter Earnings"],
        ['=CLEAN(CHAR(9)&"Monthly report"&CHAR(10))', "Monthly report"],
        ['=SUBSTITUTE("Sales Data","Sales","Cost")', "Cost Data"],
        ['=SUBSTITUTE("Quarter 1, 2011","1","2",3)', "Quarter 1, 2012"],
        ['=REPLACE("abcdefghijk",6,5,"*")', "abcde*k"],
        ['=TEXTJOIN(", ",TRUE,"a","","b")', "a, b"],
        ['=TEXTJOIN(", ",FALSE,"a","","b")', "a, , b"],
        ['=CONCATENATE("Stream ","population")', "Stream population"],
        ['=REPT("*-",3)', "*-*-*-"],
        ['=EXACT("word","Word")', false],
        ["=CHAR(65)", "A"],
        ['=CODE("A")', 65],
        ['=TEXTBEFORE("Red riding hood\'s, red hood","hood")', "Red riding "],
        ['=TEXTAFTER("Red riding hood\'s, red hood","hood")', "'s, red hood"],
        ['=TEXTBEFORE("Red riding hood\'s, red hood","hood",2)', "Red riding hood's, red "],
        ['=TEXTAFTER("Red riding hood\'s, red hood","red",2)', ERR.NA],
        ['=TEXTAFTER("Red riding hood\'s, red hood","red",2,1)', " hood"],
        ['=TEXTAFTER("a-b-c","-",-1)', "c"],
        ['=TEXTBEFORE("abc","x",,,,"none")', "none"],
        ['=TEXTBEFORE("abc","x",,,1)', "abc"],
        ['=VALUE("1,000")', 1000],
        ['=VALUE("$1,000")', 1000],
        ['=VALUE("abc")', ERR.VALUE],
        ['=NUMBERVALUE("2.500,27",",",".")', 2500.27],
        ['=NUMBERVALUE("3.5%")', 0.035],
        ["=FIXED(1234.567,1)", "1,234.6"],
        ["=FIXED(1234.567,-1)", "1,230"],
        ["=FIXED(-1234.567,-1,TRUE)", "-1230"],
        ["=DOLLAR(1234.567,2)", "$1,234.57"],
        ['=REGEXTEST("alpha","^a")', true],
        ['=REGEXEXTRACT("Call 555-0100 now","\\d{3}-\\d{4}")', "555-0100"],
        ['=REGEXREPLACE("abc123","[0-9]","#")', "abc###"],
        ['="Total: "&1/4', "Total: 0.25"],
        ['=1/3&""', "0.333333333333333"],
    ])("%s", (f, v) => {
        expect(calc(f)).toBe(v);
    });

    it("splits text into a spill", () => {
        expect(spill('=TEXTSPLIT("Dakota Texas Oklahoma"," ")', "AA1:AC1")).toEqual([
            ["Dakota", "Texas", "Oklahoma"],
        ]);
        expect(spill('=TEXTSPLIT("1,2;3,4",",",";")', "AA1:AB2")).toEqual([
            ["1", "2"],
            ["3", "4"],
        ]);
        expect(spill('=TEXTSPLIT("a,b;c",",",";")', "AA1:AB2")).toEqual([
            ["a", "b"],
            ["c", ERR.NA],
        ]);
    });

    it.each<[string, string]>([
        ['=TEXT(1234.567,"$#,##0.00")', "$1,234.57"],
        ['=TEXT(0.285,"0.0%")', "28.5%"],
        ['=TEXT(1234.5678,"0.00E+00")', "1.23E+03"],
        ['=TEXT(-5,"0;(0)")', "(5)"],
        ['=TEXT(7,"000")', "007"],
        ['=TEXT(1234567,"#,##0,")', "1,235"],
        ['=TEXT(0.75,"h:mm AM/PM")', "6:00 PM"],
        ['=TEXT(DATE(2026,11,20),"yyyy-mm-dd")', "2026-11-20"],
        ['=TEXT(DATE(2026,11,20),"dddd, mmmm d")', "Friday, November 20"],
        ['=TEXT(DATE(2026,3,5),"dd/mm/yy")', "05/03/26"],
        ['=TEXT(1.5,"[h]:mm")', "36:00"],
        ['=TEXT(3.14159,"0.00")', "3.14"],
        ['=TEXT(0.5,"#.##")', ".5"],
        ['=TEXT(-1234.5,"#,##0.00")', "-1,234.50"],
        ['=TEXT("abc","0.00")', "abc"],
        ['=TEXT("12","0.0")', "12.0"],
        ['=TEXT(5,"""Qty: ""0")', "Qty: 5"],
    ])("%s", (f, v) => {
        expect(calc(f)).toBe(v);
    });
});

describe("dates", () => {
    it.each<[string, Scalar]>([
        ["=DATE(2008,7,8)", 39637],
        ["=DATE(1900,1,1)", 1],
        ["=DATE(1900,3,1)", 61],
        ["=DATE(108,1,2)", 39449],
        ["=YEAR(DATE(2026,2,30))", 2026],
        ["=MONTH(DATE(2026,2,30))", 3],
        ["=DAY(DATE(2026,2,30))", 2],
        ["=DAY(DATE(2026,13,1)-1)", 31],
        ["=EDATE(DATE(2011,1,31),1)", 40602],
        ["=EOMONTH(DATE(2011,1,1),1)", 40602],
        ["=EOMONTH(DATE(2011,1,1),-3)", 40482],
        ["=WEEKDAY(DATE(2008,2,14))", 5],
        ["=WEEKDAY(DATE(2008,2,14),2)", 4],
        ["=WEEKDAY(DATE(2008,2,14),3)", 3],
        ["=WEEKNUM(DATE(2012,3,9))", 10],
        ["=WEEKNUM(DATE(2012,3,9),2)", 11],
        ["=ISOWEEKNUM(DATE(2012,3,9))", 10],
        ["=NETWORKDAYS(DATE(2012,10,1),DATE(2013,3,1))", 110],
        ["=NETWORKDAYS(DATE(2012,10,1),DATE(2013,3,1),DATE(2012,11,22))", 109],
        ["=NETWORKDAYS.INTL(DATE(2006,1,1),DATE(2006,1,31))", 22],
        ['=NETWORKDAYS.INTL(DATE(2006,1,1),DATE(2006,2,1),7,{"2006/1/2","2006/1/16"})', 22],
        ['=NETWORKDAYS.INTL(DATE(2006,1,1),DATE(2006,2,1),"0010001",{"2006/1/2","2006/1/16"})', 20],
        ["=WORKDAY(DATE(2008,10,1),151)", 39933],
        ["=WORKDAY(DATE(2008,10,1),-5)", 39715],
        ['=DATEDIF(DATE(2001,1,1),DATE(2003,1,1),"Y")', 2],
        ['=DATEDIF(DATE(2001,6,1),DATE(2002,8,15),"D")', 440],
        ['=DATEDIF(DATE(2001,6,1),DATE(2002,8,15),"YD")', 75],
        ['=DATEDIF(DATE(2001,6,1),DATE(2002,8,15),"MD")', 14],
        ['=DATEDIF(DATE(2001,6,1),DATE(2002,8,15),"YM")', 2],
        ['=DATEDIF(DATE(2003,1,1),DATE(2001,1,1),"Y")', ERR.NUM],
        ['=DAYS("3/15/2021","2/1/2021")', 42],
        ["=DAYS360(DATE(2011,1,1),DATE(2011,12,31))", 360],
        ["=TIME(12,0,0)", 0.5],
        ["=TIME(27,0,0)", 0.125],
        ["=HOUR(0.75)", 18],
        ['=MINUTE("12:45 PM")', 45],
        ["=SECOND(TIME(1,2,3))", 3],
        ["=TODAY()", 46350],
        ['=DATEVALUE("2008-08-22")', 39682],
        ['=DATEVALUE("22-Aug-2008")', 39682],
        ['=TIMEVALUE("6:00 PM")', 0.75],
        ['="2026-01-10"-"2026-01-01"', 9],
    ])("%s", (f, v) => {
        expect(calc(f)).toBe(v);
    });

    it("finds working days with holidays from a range", () => {
        const cells = { A1: "2008-11-26", A2: "2008-12-04", A3: "2009-01-21" };
        expect(calc("=WORKDAY(DATE(2008,10,1),151,A1:A3)", cells)).toBe(39938);
        expect(
            calc("=NETWORKDAYS(DATE(2012,10,1),DATE(2013,3,1),A1:A3)", {
                A1: "2012-11-22",
                A2: "2012-12-04",
                A3: "2013-01-21",
            }),
        ).toBe(107);
    });

    it.each([
        [0, 0.58055556],
        [1, 0.57650273],
        [2, 0.58611111],
        [3, 0.57808219],
        [4, 0.58055556],
    ])("YEARFRAC basis %s", (basis, v) => {
        expect(calc(`=YEARFRAC(DATE(2012,1,1),DATE(2012,7,30),${basis})`)).toBeCloseTo(v, 7);
    });
});

describe("financial", () => {
    it.each([
        ["=PMT(0.08/12,10,10000)", -1037.032089],
        ["=PMT(0.05/12,60,10000)", -188.7123364],
        ["=PMT(0.06/12,18*12,0,50000)", -129.0811609],
        ["=FV(0.06/12,10,-200,-500,1)", 2581.403374],
        ["=FV(0,12,-100)", 1200],
        ["=PV(0.08/12,12*20,500,,0)", -59777.14585],
        ["=NPER(0.12/12,-100,-1000,10000,1)", 59.6738657],
        ["=NPER(0.12/12,-100,-1000)", -9.57859404],
        ["=RATE(4*12,-200,8000)", 0.00770147],
        ["=IPMT(0.1/12,1,3*12,8000)", -66.66666667],
        ["=IPMT(0.1,3,3,8000)", -292.4471299],
        ["=PPMT(0.1/12,1,2*12,2000)", -75.62318601],
        ["=PPMT(0.08,10,10,200000)", -27598.05346],
        ["=NPV(0.1,-10000,3000,4200,6800)", 1188.443412],
        ["=IRR({-70000,12000,15000,18000,21000,26000})", 0.086630948],
        ["=IRR({-70000,12000,15000,18000,21000})", -0.021244848],
        ["=SLN(30000,7500,10)", 2250],
        ["=DB(1000000,100000,6,1,7)", 186083.3333],
        ["=DB(1000000,100000,6,2,7)", 259639.4167],
        ["=DDB(2400,300,10,1)", 480],
        ["=DDB(2400,300,10*12,1)", 40],
    ])("%s", (f, v) => {
        expect(calc(f)).toBeCloseTo(v, 4);
    });

    it("XNPV and XIRR", () => {
        const cells = {
            ...column("A1", [-10000, 2750, 4250, 3250, 2750]),
            ...column("B1", ["2008-01-01", "2008-03-01", "2008-10-30", "2009-02-15", "2009-04-01"]),
        };
        expect(calc("=XNPV(0.09,A1:A5,B1:B5)", cells)).toBeCloseTo(2086.647602, 4);
        expect(calc("=XIRR(A1:A5,B1:B5)", cells)).toBeCloseTo(0.373362535, 6);
    });
});

describe("lookups", () => {
    const table = {
        ...column("A1", [101, 102, 103, 104]),
        ...column("B1", ["Kale", "Leeks", "Okra", "Peas"]),
        ...column("C1", [2.5, 3, 4.25, 1.75]),
    };
    it("VLOOKUP and HLOOKUP", () => {
        expect(calc("=VLOOKUP(103,A1:C4,2,FALSE)", table)).toBe("Okra");
        expect(calc("=VLOOKUP(103,A1:C4,3,0)", table)).toBe(4.25);
        expect(calc("=VLOOKUP(105,A1:C4,2,FALSE)", table)).toBe(ERR.NA);
        expect(calc("=VLOOKUP(103.5,A1:C4,2)", table)).toBe("Okra");
        expect(calc("=VLOOKUP(100,A1:C4,2)", table)).toBe(ERR.NA);
        expect(calc("=VLOOKUP(101,A1:C4,4,FALSE)", table)).toBe(ERR.REF);
        expect(calc('=VLOOKUP("ok*",B1:C4,2,FALSE)', table)).toBe(4.25);
        expect(calc('=VLOOKUP("103",A1:C4,2,FALSE)', table)).toBe(ERR.NA);
        expect(
            calc('=HLOOKUP("b",A1:C2,2,FALSE)', { A1: "a", B1: "b", C1: "c", A2: 1, B2: 2, C2: 3 }),
        ).toBe(2);
    });

    it("MATCH and XMATCH", () => {
        expect(calc("=MATCH(39,{25,38,40,41},1)")).toBe(2);
        expect(calc("=MATCH(41,{25,38,40,41},0)")).toBe(4);
        expect(calc("=MATCH(40,{41,40,38,25},-1)")).toBe(2);
        expect(calc('=XMATCH("Gr*",{"Apple","Grape","Pear","Banana","Cherry"},2)')).toBe(2);
        expect(calc('=XMATCH("Gra?",{"Apple","Grape","Pear","Banana","Cherry"},2)')).toBe(ERR.NA);
        expect(calc("=XMATCH(4,{1,3,5,7},1)")).toBe(3);
        expect(calc("=XMATCH(4,{1,3,5,7},-1)")).toBe(2);
        expect(calc("=XMATCH(3,{3,1,3},0,-1)")).toBe(3);
    });

    it("XLOOKUP", () => {
        expect(calc("=XLOOKUP(102,A1:A4,B1:B4)", table)).toBe("Leeks");
        expect(calc('=XLOOKUP(109,A1:A4,B1:B4,"none")', table)).toBe("none");
        expect(calc("=XLOOKUP(109,A1:A4,B1:B4)", table)).toBe(ERR.NA);
        expect(calc("=XLOOKUP(102.5,A1:A4,B1:B4,,-1)", table)).toBe("Leeks");
        expect(calc("=XLOOKUP(102.5,A1:A4,B1:B4,,1)", table)).toBe("Okra");
        expect(calc("=XLOOKUP(103,A1:A4,B1:B4,,0,2)", table)).toBe("Okra");
        expect(calc('=XLOOKUP("*s",B1:B4,A1:A4,,2,-1)', table)).toBe(104);
        expect(spill("=XLOOKUP(102,A1:A4,B1:C4)", "AA1:AB1", table)).toEqual([["Leeks", 3]]);
        expect(calc("=SUM(XLOOKUP(102,A1:A4,C1:C4):C4)", table)).toBe(9);
    });

    it("INDEX, ROW, COLUMN, ROWS, COLUMNS", () => {
        expect(calc("=INDEX(A1:C4,3,2)", table)).toBe("Okra");
        expect(calc("=INDEX(B1:B4,2)", table)).toBe("Leeks");
        expect(calc("=SUM(INDEX(A1:C4,0,3))", table)).toBe(11.5);
        expect(calc("=INDEX(A1:C4,5,1)", table)).toBe(ERR.REF);
        expect(calc("=INDEX(A1:C4,MATCH(104,A1:A4,0),3)", table)).toBe(1.75);
        expect(calc("=SUM(A1:INDEX(A1:A4,2))", table)).toBe(203);
        expect(calc("=ROW(C7)")).toBe(7);
        expect(calc("=COLUMN(D2)")).toBe(4);
        expect(calc("=ROW()")).toBe(100);
        expect(calc("=ROWS(A1:C4)")).toBe(4);
        expect(calc("=COLUMNS(A1:C4)")).toBe(3);
        expect(spill("=ROW(A3:A5)", "AA1:AA3")).toEqual([[3], [4], [5]]);
    });

    it("OFFSET, INDIRECT, ADDRESS and LOOKUP", () => {
        expect(calc("=SUM(OFFSET(A1,1,0,2,1))", table)).toBe(205);
        expect(calc("=OFFSET(A1,-1,0)", table)).toBe(ERR.REF);
        expect(calc('=INDIRECT("B"&3)', table)).toBe("Okra");
        expect(calc('=INDIRECT("nope")', table)).toBe(ERR.REF);
        expect(calc("=ADDRESS(2,3)")).toBe("$C$2");
        expect(calc("=ADDRESS(2,3,2)")).toBe("C$2");
        expect(calc("=ADDRESS(2,3,1,FALSE)")).toBe("R2C3");
        expect(calc('=ADDRESS(2,3,1,TRUE,"[Book1]Sheet1")')).toBe("'[Book1]Sheet1'!$C$2");
        expect(calc('=ADDRESS(2,3,4,TRUE,"EXCEL SHEET")')).toBe("'EXCEL SHEET'!C2");
        expect(calc("=LOOKUP(103.2,A1:A4,B1:B4)", table)).toBe("Okra");
    });

    it("returns plausible but wrong results for approximate match on unsorted data", () => {
        const unsorted = {
            ...column("A1", [30, 10, 20, 40]),
            ...column("B1", ["c", "a", "b", "d"]),
        };
        expect(calc("=VLOOKUP(30,A1:B4,2,TRUE)", unsorted)).not.toBe("c");
        expect(calc("=VLOOKUP(30,A1:B4,2,FALSE)", unsorted)).toBe("c");
    });
});

describe("dynamic arrays", () => {
    it("SEQUENCE, TRANSPOSE and RANDARRAY", () => {
        expect(spill("=SEQUENCE(2,3)", "AA1:AC2")).toEqual([
            [1, 2, 3],
            [4, 5, 6],
        ]);
        expect(spill("=SEQUENCE(3,1,10,-2)", "AA1:AA3")).toEqual([[10], [8], [6]]);
        expect(spill("=TRANSPOSE({1,2,3})", "AA1:AA3")).toEqual([[1], [2], [3]]);
        const r = spill("=RANDARRAY(2,2,1,6,TRUE)", "AA1:AB2").flat();
        expect(
            r.every((x) => typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 6),
        ).toBe(true);
    });

    const data = {
        ...column("A1", ["Ann", "Bo", "Cy", "Di"]),
        ...column("B1", ["East", "West", "East", "North"]),
        ...column("C1", [300, 120, 450, 120]),
    };
    it("FILTER", () => {
        expect(spill('=FILTER(A1:A4,B1:B4="East")', "AA1:AA2", data)).toEqual([["Ann"], ["Cy"]]);
        expect(spill('=FILTER(A1:C4,(B1:B4="East")*(C1:C4>400))', "AA1:AC1", data)).toEqual([
            ["Cy", "East", 450],
        ]);
        expect(calc('=FILTER(A1:A4,B1:B4="South","none")', data)).toBe("none");
        expect(calc('=FILTER(A1:A4,B1:B4="South")', data)).toBe(ERR.CALC);
        expect(calc("=FILTER(A1:A4,C1:C3>0)", data)).toBe(ERR.VALUE);
    });

    it("SORT, SORTBY and UNIQUE", () => {
        expect(spill("=SORT(C1:C4,1,-1)", "AA1:AA4", data)).toEqual([[450], [300], [120], [120]]);
        expect(spill("=SORT(A1:C4,3,1)", "AA1:AA4", data)).toEqual([
            ["Bo"],
            ["Di"],
            ["Ann"],
            ["Cy"],
        ]);
        expect(spill("=SORTBY(A1:A4,C1:C4,-1)", "AA1:AA4", data)).toEqual([
            ["Cy"],
            ["Ann"],
            ["Bo"],
            ["Di"],
        ]);
        expect(spill("=SORTBY(A1:A4,B1:B4,1,C1:C4,-1)", "AA1:AA4", data)).toEqual([
            ["Cy"],
            ["Ann"],
            ["Di"],
            ["Bo"],
        ]);
        expect(spill("=UNIQUE(B1:B4)", "AA1:AA3", data)).toEqual([["East"], ["West"], ["North"]]);
        expect(spill("=UNIQUE(B1:B4,,TRUE)", "AA1:AA2", data)).toEqual([["West"], ["North"]]);
        expect(spill('=UNIQUE({"a";"A";"b"})', "AA1:AA2")).toEqual([["a"], ["b"]]);
        expect(calc("=ROWS(UNIQUE(C1:C4))", data)).toBe(3);
    });

    it("stacking and reshaping", () => {
        expect(spill("=VSTACK({1,2},{3})", "AA1:AB2")).toEqual([
            [1, 2],
            [3, ERR.NA],
        ]);
        expect(spill("=HSTACK({1;2},{3;4})", "AA1:AB2")).toEqual([
            [1, 3],
            [2, 4],
        ]);
        expect(spill("=TAKE({1,2;3,4;5,6},2)", "AA1:AB2")).toEqual([
            [1, 2],
            [3, 4],
        ]);
        expect(spill("=TAKE({1,2;3,4;5,6},-1,-1)", "AA1:AA1")).toEqual([[6]]);
        expect(spill("=DROP({1,2;3,4;5,6},1,1)", "AA1:AA2")).toEqual([[4], [6]]);
        expect(spill("=CHOOSECOLS({1,2,3;4,5,6},3,1)", "AA1:AB2")).toEqual([
            [3, 1],
            [6, 4],
        ]);
        expect(spill("=CHOOSEROWS({1,2;3,4;5,6},-1)", "AA1:AB1")).toEqual([[5, 6]]);
        expect(spill("=TOCOL(A1:B2,1)", "AA1:AA3", { A1: 1, B1: 2, B2: 4 })).toEqual([
            [1],
            [2],
            [4],
        ]);
        expect(spill("=TOROW({1,2;3,4})", "AA1:AD1")).toEqual([[1, 2, 3, 4]]);
        expect(spill("=WRAPROWS({1,2,3,4,5},2,0)", "AA1:AB3")).toEqual([
            [1, 2],
            [3, 4],
            [5, 0],
        ]);
        expect(spill("=WRAPCOLS({1,2,3},2)", "AA1:AB2")).toEqual([
            [1, 3],
            [2, ERR.NA],
        ]);
        expect(spill("=EXPAND({1},2,2,0)", "AA1:AB2")).toEqual([
            [1, 0],
            [0, 0],
        ]);
    });

    it("lifts single-value functions over arrays", () => {
        expect(spill('=LEN({"a","bb","ccc"})', "AA1:AC1")).toEqual([[1, 2, 3]]);
        expect(spill("=A1:A3*2", "AA1:AA3", { A1: 1, A2: 2, A3: 3 })).toEqual([[2], [4], [6]]);
        expect(spill("={1,2}+{10;20}", "AA1:AB2")).toEqual([
            [11, 12],
            [21, 22],
        ]);
        expect(spill("={1,2,3}+{1,2}", "AA1:AC1")).toEqual([[2, 4, ERR.NA]]);
        expect(spill('=COUNTIF(B1:B4,{"East","West"})', "AA1:AB1", data)).toEqual([[2, 1]]);
    });

    it("LET and LAMBDA helpers", () => {
        expect(calc("=LET(x,2,y,x+3,x*y)")).toBe(10);
        expect(calc("=LET(r,A1:A3,SUM(r)/ROWS(r))", { A1: 1, A2: 2, A3: 6 })).toBe(3);
        expect(calc("=LET(1x,2,1)")).toBe(ERR.NAME);
        expect(calc("=LAMBDA(x,x*2)(5)")).toBe(10);
        expect(calc("=LET(f,LAMBDA(a,b,a+b),f(2,3))")).toBe(5);
        expect(calc("=LAMBDA(x,x)")).toBe(ERR.CALC);
        expect(spill("=MAP({1,2,3},LAMBDA(v,v*v))", "AA1:AC1")).toEqual([[1, 4, 9]]);
        expect(calc("=REDUCE(0,{1,2,3,4},LAMBDA(a,v,a+v))")).toBe(10);
        expect(spill("=SCAN(0,{1,2,3},LAMBDA(a,v,a+v))", "AA1:AC1")).toEqual([[1, 3, 6]]);
        expect(spill("=BYROW({1,2;3,4},LAMBDA(r,SUM(r)))", "AA1:AA2")).toEqual([[3], [7]]);
        expect(spill("=BYCOL({1,2;3,4},LAMBDA(c,SUM(c)))", "AA1:AB1")).toEqual([[4, 6]]);
        expect(spill("=MAKEARRAY(2,2,LAMBDA(r,c,r*10+c))", "AA1:AB2")).toEqual([
            [11, 12],
            [21, 22],
        ]);
    });
});

describe("empty arguments", () => {
    it.each<[string, Scalar]>([
        ["=ROUND(2.5,)", 3],
        ["=ROUND(,)", 0],
        ['=LEFT("abc",)', ""],
        ["=SUM(1,,2)", 3],
        ["=COUNTA(1,)", 2],
        ['=FIND("a","abc",)', ERR.VALUE],
        ["=INDEX(A1:B3,2,)", 2],
        ["=IF(FALSE,1,)", 0],
        ["=IF(TRUE,,1)", 0],
        ["=VLOOKUP(2,A1:B3,2,)", "b"],
        ["=MATCH(2,A1:A3,)", 2],
        ["=SORT(A1:A3,,-1)", 3],
        ["=TRUNC(2.7,)", 2],
    ])("%s is %s", (f, v) => {
        const cells = { A1: 3, A2: 2, A3: 1, B1: "c", B2: "b", B3: "a" };
        expect(calc(f, cells)).toBe(v);
    });

    it("leaves an empty optional argument at its default in the newer functions", () => {
        expect(spill("=SEQUENCE(3,,10)", "AA1:AB3")).toEqual([
            [10, null],
            [11, null],
            [12, null],
        ]);
        expect(calc("=XLOOKUP(9,A1:A3,B1:B3,,-1)", { A1: 1, A2: 5, A3: 10, B2: "x" })).toBe("x");
        expect(calc("=PV(0.1,2,-100,,0)")).toBeCloseTo(173.553719, 6);
    });
});

describe("LAMBDA parameters", () => {
    const names = (wb: Workbook) => {
        wb.defineName("Double", "=LAMBDA(x,x*2)");
        wb.defineName("Greet", '=LAMBDA(name,[greeting],IF(ISOMITTED(greeting),"Hi","")&name)');
    };
    const run = (formula: string): Scalar => {
        const wb = new Workbook();
        names(wb);
        wb.setInput("Sheet1", "A1", formula);
        return wb.getValue("Sheet1", "A1");
    };

    it.each<[string, Scalar]>([
        ["=LAMBDA(x,[y],IF(ISOMITTED(y),x,x+y))(1)", 1],
        ["=LAMBDA(x,[y],IF(ISOMITTED(y),x,x+y))(1,2)", 3],
        ["=LAMBDA(x,[y],IF(ISOMITTED(y),x,x+y))(1,)", 1],
        ["=LAMBDA(x,y,ISOMITTED(y))(1,)", true],
        ["=LAMBDA(x,[y],x+y)(1)", 1],
        ["=LAMBDA([x],ISOMITTED(x))()", true],
        ["=LAMBDA(x,ISOMITTED(x))(0)", false],
        ["=LET(y,1,ISOMITTED(y))", false],
        ["=ISOMITTED(A1)", false],
        ["=LAMBDA([x],y,1)(1,2)", ERR.VALUE],
        ["=LAMBDA(x,x,1)(1,2)", ERR.VALUE],
        ["=LAMBDA(x,y,x+y)(1)", ERR.VALUE],
        ["=LAMBDA(x,x)(1,2)", ERR.VALUE],
        ["=Double()", ERR.VALUE],
        ["=Double(4)", 8],
        ['=Greet("Ana")', "HiAna"],
        ['=Greet("Ana","x")', "Ana"],
        ["=MAP({1,2},LAMBDA(a,b,a))", ERR.VALUE],
    ])("%s is %s", (f, v) => {
        expect(run(f)).toBe(v);
    });

    it("lists ISOMITTED among the functions", () => {
        expect(Workbook.functions()).toContain("ISOMITTED");
    });
});

describe("reference operators", () => {
    const grid = { A1: 1, B1: 2, C1: 3, A2: 4, B2: 5, C2: 6, A3: 7, B3: 8, C3: 9 };

    it.each<[string, Scalar]>([
        ["=A1:C1 B1:B3", 2],
        ["=SUM(A1:C2 B1:C3)", 16],
        ["=SUM(A1:A2 C1:C2)", ERR.NULL],
        ["=A1:A3 A2:C2", 4],
        ["=SUM((A1,C3))", 10],
        ["=SUM((A1:B1,C3),A2)", 16],
        ["=COUNT((A1:A3,C1:C3))", 6],
        ["=MAX((A1,C3,B2))", 9],
        ["=(A1,C3)+1", ERR.VALUE],
        ["=SUM((A1:C1,A3:C3) B1:B3)", 10],
        ["=SUM((A1,1))", ERR.VALUE],
        ["=AREAS((A1,B2:C3,C1))", 3],
        ["=AREAS(A1:C3)", 1],
        ["=INDEX((A1:A3,C1:C3),2,1,2)", 6],
        ["=INDEX((A1:A3,C1:C3),2,1,3)", ERR.REF],
        ["=INDEX(A1:C3,2,2,1)", 5],
        ['=SUM(A1:C3 INDIRECT("B:B"))', 15],
    ])("%s is %s", (f, v) => {
        expect(calc(f, grid)).toBe(v);
    });

    it("recalculates when a cell in the intersection or union changes", () => {
        const wb = new Workbook();
        wb.setInputs("Sheet1", { ...grid, E1: "=SUM(A1:C1 B1:B3)", E2: "=SUM((A1,C3))" });
        wb.setInput("Sheet1", "B1", 20);
        wb.setInput("Sheet1", "C3", 90);
        expect(wb.getValue("Sheet1", "E1")).toBe(20);
        expect(wb.getValue("Sheet1", "E2")).toBe(91);
    });

    it("rejects a union across sheets", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Sheet2"] });
        wb.setInput("Sheet1", "C5", "=SUM((A1,Sheet2!A1))");
        expect(wb.getValue("Sheet1", "C5")).toBe(ERR.VALUE);
    });
});

describe("INDIRECT", () => {
    const cells = { A1: 1, A2: 2, A3: 3, B1: 10, B2: 20, B3: 30 };

    it.each<[string, Scalar]>([
        ['=INDIRECT("R2C1",FALSE)', 2],
        ['=INDIRECT("r3c2",FALSE)', 30],
        ['=SUM(INDIRECT("R1C1:R3C1",FALSE))', 6],
        ['=SUM(INDIRECT("R2",FALSE))', 22],
        ['=SUM(INDIRECT("C2",FALSE))', 60],
        ['=INDIRECT("R0C1",FALSE)', ERR.REF],
        ['=INDIRECT("A1",FALSE)', ERR.REF],
        ['=INDIRECT("R1C1",TRUE)', ERR.REF],
        ['=INDIRECT("A2")', 2],
    ])("%s is %s", (f, v) => {
        expect(calc(f, cells)).toBe(v);
    });

    it("reads R1C1 brackets relative to the formula's cell", () => {
        const wb = new Workbook();
        wb.setInputs("Sheet1", { ...cells, C2: '=INDIRECT("R[-1]C[-1]",FALSE)' });
        wb.setInput("Sheet1", "C3", '=INDIRECT("RC[-2]",FALSE)');
        expect(wb.getValue("Sheet1", "C2")).toBe(10);
        expect(wb.getValue("Sheet1", "C3")).toBe(3);
    });

    it("reads a sheet in R1C1 style", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Q1 Data"] });
        wb.setInput("Q1 Data", "B2", 42);
        wb.setInput("Sheet1", "A1", "=INDIRECT(\"'Q1 Data'!R2C2\",FALSE)");
        wb.setInput("Sheet1", "A2", '=INDIRECT("Nope!R1C1",FALSE)');
        expect(wb.getValue("Sheet1", "A1")).toBe(42);
        expect(wb.getValue("Sheet1", "A2")).toBe(ERR.REF);
    });

    it("resolves defined names and tables", () => {
        const wb = new Workbook({ sheets: ["Sheet1", "Sheet2"] });
        wb.setInputs("Sheet1", { ...cells, D1: "Qty", D2: 4, D3: 5 });
        wb.defineName("Sales", "=Sheet1!$B$1:$B$3");
        wb.defineName("Rate", "=0.1");
        wb.defineName("Local", "=Sheet2!$A$1", "Sheet2");
        wb.setInput("Sheet2", "A1", 7);
        wb.addTable("Orders", "Sheet1", "D1:D3");
        wb.setInputs("Sheet1", {
            F1: '=SUM(INDIRECT("Sales"))',
            F2: '=INDIRECT("Rate")',
            F3: '=INDIRECT("Sheet2!Local")',
            F4: '=INDIRECT("Local")',
            F5: '=SUM(INDIRECT("Orders[Qty]"))',
        });
        expect(wb.getValue("Sheet1", "F1")).toBe(60);
        expect(wb.getValue("Sheet1", "F2")).toBe(ERR.REF);
        expect(wb.getValue("Sheet1", "F3")).toBe(7);
        expect(wb.getValue("Sheet1", "F4")).toBe(ERR.REF);
        expect(wb.getValue("Sheet1", "F5")).toBe(9);
    });
});

describe("operators and errors", () => {
    it.each<[string, Scalar]>([
        ["=1+2*3", 7],
        ["=(1+2)*3", 9],
        ["=-2^2", 4],
        ["=0-2^2", -4],
        ["=2^3^2", 64],
        ["=50%", 0.5],
        ["=10%*200", 20],
        ['="a"&1+1', "a2"],
        ['="5"+1', 6],
        ['="x"+1', ERR.VALUE],
        ["=TRUE+TRUE", 2],
        ["=1/0", ERR.DIV0],
        ["=NOSUCH(1)", ERR.NAME],
        ["=nosuchname", ERR.NAME],
        ["=#N/A+1", ERR.NA],
        ["=SUM(1,#REF!)", ERR.REF],
        ["=ROUND(1)", ERR.VALUE],
        ["=10^400", ERR.NUM],
    ])("%s", (f, v) => {
        expect(calc(f)).toBe(v);
    });

    it("treats a blank reference as 0 in arithmetic and as empty text when joined", () => {
        expect(calc("=B1")).toBe(0);
        expect(calc("=B1+1")).toBe(1);
        expect(calc('="x"&B1')).toBe("x");
    });

    it("uses the formula's own row for implicit intersection", () => {
        const wb = new Workbook();
        wb.setInputs("Sheet1", { A1: 1, A2: 2, A3: 3, B2: "=@A1:A3*10" });
        expect(wb.getValue("Sheet1", "B2")).toBe(20);
    });
});

describe("HYPERLINK, TRIMRANGE, trim references and PIVOTBY", () => {
    it("shows a link's friendly name, or its address without one", () => {
        expect(calc('=HYPERLINK("#Q1!A1","Go to Q1")')).toBe("Go to Q1");
        expect(calc('=HYPERLINK("https://example.com")')).toBe("https://example.com");
    });

    it("trims blank rows from the ends of a range", () => {
        const cells = { A2: "Maya", A3: "Olu", A4: "Petra" };
        expect(calc("=ROWS(TRIMRANGE(A1:A100))", cells)).toBe(3);
        expect(calc("=ROWS(TRIMRANGE(A1:A100,2))", cells)).toBe(4);
        expect(calc("=ROWS(A1:.A100)", cells)).toBe(4);
        expect(calc("=ROWS(A1.:A100)", cells)).toBe(99);
        expect(calc("=ROWS(A1.:.A100)", cells)).toBe(3);
        expect(calc("=COUNTA(A:.A)", cells)).toBe(3);
        expect(calc("=ROWS(TRIMRANGE(B1:B9))")).toBe(ERR.REF);
    });

    it("keeps the dots of a trim reference when a formula is filled", () => {
        expect(shiftFormula("=SUM(A1:.A9)", 0, 1)).toBe("=SUM(B1:.B9)");
        expect(shiftFormula("=ROWS(A2.:.A9)+SUM(A:.A)", 1, 1)).toBe("=ROWS(B3.:.B10)+SUM(B:.B)");
    });

    it("counts each item of an array criterion with COUNTIF", () => {
        const cells = { A1: "a", A2: "b", A3: "a", A4: "c", D1: "=UNIQUE(A1:A4)" };
        expect(calc("=SUM(COUNTIF(A1:A4,D1#))", cells)).toBe(4);
    });

    it("pivots values by row and column keys, with totals", () => {
        const cells = {
            A1: "North",
            B1: "Online",
            C1: 10,
            A2: "South",
            B2: "Store",
            C2: 20,
            A3: "North",
            B3: "Store",
            C3: 5,
        };
        expect(spill("=PIVOTBY(A1:A3,B1:B3,C1:C3,SUM)", "AA1:AD4", cells)).toEqual([
            ["", "Online", "Store", "Total"],
            ["North", 10, 5, 15],
            ["South", "", 20, 20],
            ["Total", 10, 25, 35],
        ]);
        expect(spill("=PIVOTBY(A1:A3,B1:B3,C1:C3,SUM,,0,,0)", "AA1:AC3", cells)).toEqual([
            ["", "Online", "Store"],
            ["North", 10, 5],
            ["South", "", 20],
        ]);
    });
});
