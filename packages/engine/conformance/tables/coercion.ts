import { block, e, group, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

// A1:A3 mixes numbers stored as text with a real number. B1:B2 holds a logical and a number.
const book = sheet({
    ...block("A1", [["1"], ["2"], [3]]),
    ...block("B1", [[true], [2]]),
    C1: " 4 ",
    C2: "abc",
});

const text = group("text-numbers", "coercion", "text", book, "J1");
text.add("=SUM(A1:A3)", v(3), {
    note: "SUM skips numbers stored as text in a range (SUM docs).",
});
text.add("=A1+A2+A3", v(6), { note: "Arithmetic converts text that reads as a number." });
text.add("=SUMPRODUCT(--A1:A3)", v(6));
text.add("=SUM(VALUE(A1:A3))", v(6));
text.add("=SUM(A1:A3*1)", v(6));
text.add("=COUNT(A1:A3)", v(1));
text.add("=COUNTA(A1:A3)", v(3));
text.add("=ISNUMBER(A1)", v(false));
text.add("=ISTEXT(A1)", v(true));
text.add("=A1=1", v(false));
text.add("=MAX(A1:A3)", v(3));
text.add("=AVERAGE(A1:A3)", v(3));
text.add("=A1*1", v(1));
text.add("=SUM(A1,A2)", v(0), { note: "References to text are skipped even as single arguments." });
text.add("=N(A1)", v(0));
text.add("=VALUE(A1)+VALUE(A2)", v(3));
text.add("=AVERAGEA(A1:A3)", v(1), { note: "AVERAGEA reads text as 0." });
text.add("=SUM(B1:B2)", v(2), { note: "Logical values in a range are skipped." });
text.add("=SUM(TRUE,2)", v(3), { note: "A typed logical is counted (SUM docs)." });
text.add('=SUM("1",2)', v(3));
text.add("=B1+B2", v(3), { note: "TRUE is 1 in arithmetic." });
text.add("=TRUE+TRUE", v(2));
text.add('="3"+"4"', v(7));
text.add('="3"&"4"', v("34"));
text.add('="a"+1', e("#VALUE!"));
text.add('="TRUE"+1', e("#VALUE!"), { note: 'The text "TRUE" is not a number.' });
text.add('=2*"3"', v(6));
text.add('=-"3"', v(-3));
text.add("=C1+1", v(5), { note: "Spaces around a number stored as text are allowed." });
text.add("=C2*1", e("#VALUE!"));
text.add('=1&""', v("1"));
text.add('="1,000"+1', v(1001), { note: "Thousands separators are understood (en-US)." });
text.add('="50%"*2', v(1));
text.add('="$5"+1', v(6));
text.add("=ISNUMBER(A3)", v(true));
text.add("=LEN(A3)", v(1));
text.add("=ISNUMBER(--A2)", v(true));
text.add('=SUMIF(A1:A3,">0")', v(3), {
    confidence: "check",
    note: "A comparison criterion is expected to skip numbers stored as text.",
});
text.add("=SUM(A1:A3)<>A1+A2+A3", v(true), {
    note: "The trap the Numbers stored as text exercise teaches.",
});

const dates = group("dates-are-numbers", "coercion", "grid-basics", book, "J1");
dates.add('="2026-11-28"+1', v(46355), { note: "Date text converts to its serial number." });
dates.add("=DATE(2026,11,28)*1", v(46354));
dates.add('="12:00"*2', v(1));
dates.add("=INT(DATE(2026,11,28)+0.75)", v(46354));
dates.add("=DATE(2026,11,28)-DATE(2026,1,1)", v(331));

export const coercionCases: ConformanceCase[] = [...text.cases, ...dates.cases];
