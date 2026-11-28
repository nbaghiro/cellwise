import { e, group, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

const book = sheet({
    A1: "=1/0",
    A2: 5,
    A3: "abc",
    A4: { error: "#N/A" },
    B1: 10,
});

const err = group("errors", "errors", "formulas", book, "J1");
err.add("=1/0", e("#DIV/0!"));
err.add("=0/0", e("#DIV/0!"));
err.add("=B1/B2", e("#DIV/0!"), { note: "An empty divisor is 0." });
err.add('=1/"0"', e("#DIV/0!"));
err.add("=NA()", e("#N/A"));
err.add("=FOO(1)", e("#NAME?"), { note: "An unknown function gives #NAME?." });
err.add("=SUMM(B1)", e("#NAME?"));
err.add("=undefinedName*2", e("#NAME?"), { note: "An undefined name gives #NAME?." });
err.add('="a"+1', e("#VALUE!"));
err.add("=A3*2", e("#VALUE!"));
err.add("=SQRT(-1)", e("#NUM!"));
err.add("=A1+1", e("#DIV/0!"), { note: "An error in an operand propagates." });
err.add("=SUM(1,NA())", e("#N/A"));
err.add("=SUM(A1:A3)", e("#DIV/0!"), { note: "An error in a summed range propagates." });
err.add("=NA()+1/0", e("#N/A"), {
    confidence: "check",
    note: "With an error on both sides, the left operand's error is expected to win.",
});
err.add("=1/0+NA()", e("#DIV/0!"), {
    confidence: "check",
    note: "The mirror of the case above: the left operand's error is expected to win.",
});
err.add("=ISERROR(A1)", v(true));
err.add("=ISERR(A4)", v(false), { note: "ISERR excludes #N/A." });
err.add("=ISNA(A4)", v(true));
err.add("=ISNA(A1)", v(false));
err.add("=ISERROR(A2)", v(false));
err.add("=ERROR.TYPE(A1)", v(2));
err.add("=ERROR.TYPE(NA())", v(7));
err.add("=ERROR.TYPE(#VALUE!)", v(3));
err.add("=ERROR.TYPE(#REF!)", v(4));
err.add("=ERROR.TYPE(#NAME?)", v(5));
err.add("=ERROR.TYPE(#NUM!)", v(6));
err.add("=ERROR.TYPE(#NULL!)", v(1));
err.add("=ERROR.TYPE(1)", e("#N/A"), { note: "A value that is not an error gives #N/A." });
err.add("=#REF!+1", e("#REF!"));
err.add("=#N/A", e("#N/A"));
err.add("=COUNT(A1:A4)", v(1));
err.add("=COUNTA(A1:A4)", v(4));
err.add("=AVERAGE(A3)", e("#DIV/0!"));
err.add("=ISBLANK(B2)", v(true));
err.add("=ISBLANK(A3)", v(false));
err.add("=A4", e("#N/A"));
err.add("=IF(ISERROR(A1),0,A1)", v(0));
err.add("=MAX(A1:A2)", e("#DIV/0!"));
err.add("=VLOOKUP(A4,A1:A3,1,FALSE)", e("#N/A"));
err.add("=SUM(A1:A2 B1:B2)", e("#NULL!"));
err.add(undefined, v(0), {
    setup: sheet({ C1: "=D1", D1: "=C1" }),
    target: "C1",
    confidence: "check",
    note: "C1 and D1 refer to each other. Excel warns about the circular reference and shows 0 in both cells.",
});
err.add("=ERROR.TYPE(SQRT(-1))", v(6));
err.add("=ISERROR(FOO())", v(true), { note: "ISERROR catches #NAME? too." });
err.add('=IFERROR(FOO(),"caught")', v("caught"));

export const errorCases: ConformanceCase[] = err.cases;
