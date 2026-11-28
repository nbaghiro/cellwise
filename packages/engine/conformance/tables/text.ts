import { e, group, row, s, serial, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

const book = sheet({
    A1: "Cellwise",
    A2: "  two   spaces  ",
    A3: "ana.lee@example.com",
    A4: 1234.5,
    A5: "a",
    A7: "b",
    A8: true,
    B1: "1,234.5",
    B2: "42",
    C1: serial(2026, 11, 28),
});

const cut = group("text-cut", "text", "text", book, "J1");
cut.add("=LEFT(A1,4)", v("Cell"));
cut.add("=LEFT(A1)", v("C"), { note: "num_chars defaults to 1." });
cut.add('=LEFT("abc",10)', v("abc"));
cut.add('=LEFT("abc",-1)', e("#VALUE!"));
cut.add('=LEFT("abc",0)', v(""));
cut.add("=RIGHT(A1,4)", v("wise"));
cut.add("=RIGHT(12345,2)", v("45"), { note: "Numbers are converted to text first." });
cut.add("=MID(A1,5,2)", v("wi"));
cut.add('=MID("abc",5,2)', v(""), { note: "A start beyond the end gives empty text." });
cut.add('=MID("abc",0,1)', e("#VALUE!"));
cut.add('=MID("abc",2,100)', v("bc"));
cut.add('=LEFT(A3,FIND("@",A3)-1)', v("ana.lee"));
cut.add('=MID(A3,FIND("@",A3)+1,100)', v("example.com"));
cut.add("=LEFT(A4,3)", v("123"));
cut.add("=RIGHT(A8,2)", v("UE"), { note: "TRUE is converted to the text TRUE." });

const len = group("text-len", "text", "text", book, "J1");
len.add("=LEN(A1)", v(8));
len.add('=LEN("")', v(0));
len.add("=LEN(123.40)", v(5), { note: "123.40 is the number 123.4, so its text is 123.4." });
len.add("=LEN(A6)", v(0), { note: "An empty cell has length 0." });
len.add("=LEN(TRUE)", v(4));
len.add("=LEN(A2)", v(16));
len.add("=LEN(TRIM(A2))", v(10));
len.add("=TRIM(A2)", v("two spaces"), {
    note: "TRIM removes leading and trailing spaces and reduces inner runs to one space.",
});
len.add('=LEN(TRIM(CHAR(160)&"a"))', v(2), {
    note: "TRIM leaves the non-breaking space (CHAR(160)) in place (TRIM docs).",
});
len.add('=CLEAN(CHAR(9)&"a")', v("a"));
len.add('=EXACT("a","A")', v(false));
len.add('=EXACT("abc","abc")', v(true));
len.add("=CHAR(65)", v("A"));
len.add('=CODE("A")', v(65));
len.add('=REPT("ab",3)', v("ababab"));
len.add('=REPT("x",0)', v(""));

const kase = group("text-case", "text", "text", book, "J1");
kase.add('=UPPER("ab c1")', v("AB C1"));
kase.add('=LOWER("MiXeD")', v("mixed"));
kase.add('=PROPER("hello WORLD")', v("Hello World"));
kase.add('=PROPER("o\'neil 2nd-place")', v("O'Neil 2Nd-Place"), {
    note: "PROPER capitalises any letter that follows a non-letter, so 2nd becomes 2Nd (PROPER docs: 76BudGet gives 76Budget).",
});
kase.add("=UPPER(A1)", v("CELLWISE"));
kase.add("=LOWER(12)", v("12"));
kase.add('=PROPER("ANA LEE")', v("Ana Lee"));

const fmt = group("text-format", "text", "text", book, "J1");
fmt.add('=TEXT(1234.567,"#,##0.00")', v("1,234.57"));
fmt.add('=TEXT(0.256,"0.0%")', v("25.6%"));
fmt.add('=TEXT(C1,"yyyy-mm-dd")', v("2026-11-28"));
fmt.add('=TEXT(C1,"dddd")', v("Saturday"));
fmt.add('=TEXT(C1,"ddd")', v("Sat"));
fmt.add('=TEXT(C1,"mmm d, yyyy")', v("Nov 28, 2026"));
fmt.add('=TEXT(C1,"mmmm")', v("November"));
fmt.add('=TEXT(C1,"d/m/yy")', v("28/11/26"));
fmt.add('=TEXT(5,"000")', v("005"));
fmt.add('=TEXT(1234.5,"$#,##0")', v("$1,235"));
fmt.add('=TEXT(-3.2,"0.0;(0.0)")', v("(3.2)"));
fmt.add('=TEXT(0.5,"h:mm")', v("12:00"));
fmt.add('=TEXT(0.75,"h:mm AM/PM")', v("6:00 PM"));
fmt.add('=TEXT("abc","0.00")', v("abc"), { note: "Text passes through unchanged." });
fmt.add('=TEXT(3.14159,"0.00")', v("3.14"));
fmt.add('=TEXT(1234567,"#,##0")', v("1,234,567"));
fmt.add('=TEXT(0.5,"0%")', v("50%"));
fmt.add('=TEXT(42,"0.0")', v("42.0"));
fmt.add('=TEXT(1500000,"0.0,,")&"M"', v("1.5M"), {
    note: "Each trailing comma scales by 1,000.",
});
fmt.add('=TEXT(0,"0.0;-0.0;""zero""")', v("zero"), {
    note: "The third section formats zero.",
});

const join = group("text-join", "text", "text", book, "J1");
join.add('=TEXTJOIN(", ",TRUE,"a","","b")', v("a, b"));
join.add('=TEXTJOIN(", ",FALSE,"a","","b")', v("a, , b"));
join.add('=TEXTJOIN("-",TRUE,A5:A7)', v("a-b"), { note: "The empty A6 is skipped." });
join.add('=TEXTJOIN("-",FALSE,A5:A7)', v("a--b"));
join.add('=TEXTJOIN(", ",TRUE,{1,2,3})', v("1, 2, 3"));
join.add('=CONCAT("a",1,TRUE)', v("a1TRUE"));
join.add("=CONCAT(A5:A7)", v("ab"));
join.add('="a"&1.50', v("a1.5"));
join.add('=CONCATENATE("a","b")', v("ab"));
join.add('=A5&" "&A7', v("a b"));
join.add('=TEXTJOIN("",TRUE,A1,"!")', v("Cellwise!"));
join.add('="Total: "&TEXT(A4,"$#,##0.00")', v("Total: $1,234.50"));
join.add('="x"&A6&"y"', v("xy"), { note: "An empty cell joins as empty text." });

const sub = group("text-substitute", "text", "text", book, "J1");
sub.add('=SUBSTITUTE("a-b-c","-","+")', v("a+b+c"));
sub.add('=SUBSTITUTE("a-b-c","-","+",2)', v("a-b+c"), { note: "Only the second instance." });
sub.add('=SUBSTITUTE("aaa","a","")', v(""));
sub.add('=SUBSTITUTE("Aa","a","x")', v("Ax"), { note: "SUBSTITUTE is case-sensitive." });
sub.add('=SUBSTITUTE("abc","b","x",0)', e("#VALUE!"));
sub.add('=SUBSTITUTE("abc","z","x")', v("abc"));
sub.add('=REPLACE("abcdef",2,3,"X")', v("aXef"));
sub.add('=LEN(A2)-LEN(SUBSTITUTE(A2," ",""))', v(7));
sub.add('=SUBSTITUTE(A3,"@example.com","")', v("ana.lee"));

const find = group("text-find", "text", "text", book, "J1");
find.add('=FIND("w",A1)', v(5));
find.add('=FIND("W",A1)', e("#VALUE!"), { note: "FIND is case-sensitive." });
find.add('=FIND("l",A1,4)', v(4));
find.add('=FIND("","abc")', v(1), { note: "Empty find_text matches at start_num." });
find.add('=FIND("z","abc")', e("#VALUE!"));
find.add('=SEARCH("W",A1)', v(5), { note: "SEARCH ignores case." });
find.add('=SEARCH("l*s",A1)', v(3));
find.add('=SEARCH("?w",A1)', v(4));
find.add('=SEARCH("~*","a*b")', v(2));
find.add('=SEARCH("x",A1)', e("#VALUE!"));
find.add('=FIND("a","banana",3)', v(4));
find.add('=FIND("a","abc",5)', e("#VALUE!"));
find.add('=ISNUMBER(SEARCH("wise",A1))', v(true));

const val = group("text-value", "text", "text", book, "J1");
val.add("=VALUE(B1)", v(1234.5));
val.add('=VALUE("12%")', v(0.12));
val.add('=VALUE("abc")', e("#VALUE!"));
val.add('=VALUE(" 42 ")', v(42));
val.add('=VALUE("$1,000")', v(1000));
val.add('=VALUE("1e3")', v(1000));
val.add('=VALUE("(5)")', v(-5), {
    confidence: "check",
    note: "Parentheses are expected to read as a negative number, as typing (5) into a cell does.",
});
val.add('=VALUE("2026-11-28")', v(serial(2026, 11, 28)));
val.add("=VALUE(B2)+1", v(43));
val.add('=NUMBERVALUE("1.234,5",",",".")', v(1234.5));
val.add('=VALUE("12:00")', v(0.5));

const split = group("text-split", "text", "text", book, "J1");
split.add('=TEXTBEFORE(A3,"@")', v("ana.lee"));
split.add('=TEXTAFTER(A3,"@")', v("example.com"));
split.add('=TEXTBEFORE("abc","z")', e("#N/A"), { note: "Delimiter not found gives #N/A." });
split.add('=TEXTAFTER("a.b.c",".",-1)', v("c"), {
    note: "A negative instance counts from the end.",
});
split.add('=TEXTBEFORE("a.b.c",".",2)', v("a.b"));
split.add('=TEXTSPLIT("a,b,c",",")', row("a", "b", "c"));
split.add(
    '=TEXTSPLIT("a,b;c,d",",",";")',
    s([
        ["a", "b"],
        ["c", "d"],
    ]),
);
split.add('=TEXTSPLIT("a,,b",",",,TRUE)', row("a", "b"), {
    note: "ignore_empty drops the empty item.",
});
split.add('=TEXTSPLIT("a,,b",",")', row("a", "", "b"));
split.add('=TEXTAFTER("Ana Lee"," ")', v("Lee"));

export const textCases: ConformanceCase[] = [
    ...cut.cases,
    ...len.cases,
    ...kase.cases,
    ...fmt.cases,
    ...join.cases,
    ...sub.cases,
    ...find.cases,
    ...val.cases,
    ...split.cases,
];
