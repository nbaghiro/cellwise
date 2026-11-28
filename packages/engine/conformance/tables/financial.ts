import { block, e, group, sheet, v } from "../build";
import type { ConformanceCase } from "../types";

// B1:B5 is a cash flow; D1:D4 holds a note in D2 that NPV skips.
const book = sheet({
    ...block("B1", [[-10000], [3000], [4200], [6800]]),
    ...block("D1", [[3000], ["n/a"], [4200], [6800]]),
    ...block("F1", [[-70000], [12000], [15000], [18000], [21000], [26000]]),
    H1: 0.05,
    H2: 360,
    H3: 200000,
});

const cents = 1e-6;
const fin = group("financial", "financial", "financial-functions", book, "J1");
fin.add("=PMT(0.05/12,360,200000)", v(-1073.6432460242795), { tolerance: cents });
fin.add("=PMT(H1/12,H2,H3)", v(-1073.6432460242795), { tolerance: cents });
fin.add("=PMT(0.08/12,10,10000)", v(-1037.0320893591636), {
    tolerance: cents,
    note: "PMT docs example: -1,037.03.",
});
fin.add("=PMT(0.08/12,10,10000,0,1)", v(-1030.1643271779772), {
    tolerance: cents,
    note: "PMT docs example with payments at the start of each period: -1,030.16.",
});
fin.add("=PMT(0.06/12,18*12,0,50000)", v(-129.0811608679954), {
    tolerance: cents,
    note: "PMT docs example: saving 50,000 over 18 years needs -129.08 a month.",
});
fin.add("=PMT(0,12,1200)", v(-100), { note: "A zero rate divides evenly." });
fin.add("=-PMT(0.05/12,360,200000)*360", v(386511.5685687406), { tolerance: 1e-4 });
fin.add("=FV(0.06/12,10,-200,-500,1)", v(2581.4033740601362), {
    tolerance: cents,
    note: "FV docs example: 2,581.40.",
});
fin.add("=FV(0.12/12,12,-1000)", v(12682.503013196976), {
    tolerance: cents,
    note: "FV docs example: 12,682.50.",
});
fin.add("=FV(0.11/12,35,-2000,,1)", v(82846.24637190059), {
    tolerance: cents,
    note: "FV docs example: 82,846.25.",
});
fin.add("=FV(0,10,-100)", v(1000));
fin.add("=PV(0.08/12,12*20,500,,0)", v(-59777.14585118777), {
    tolerance: cents,
    note: "PV docs example: -59,777.15.",
});
fin.add("=PV(0.1,5,0,-1000)", v(620.9213230591549), { tolerance: cents });
fin.add("=PV(0,10,-100)", v(1000));
fin.add("=NPER(0.12/12,-100,-1000,10000,1)", v(59.67386567429457), {
    tolerance: cents,
    note: "NPER docs example: 59.6739.",
});
fin.add("=NPER(0.12/12,-100,-1000,10000)", v(60.08212285376166), {
    tolerance: cents,
    note: "NPER docs example: 60.0821.",
});
fin.add("=NPER(0.05/12,-500,20000)", v(43.848271234390815), { tolerance: cents });
fin.add("=RATE(4*12,-200,8000)", v(0.00770147248820187), {
    tolerance: 1e-9,
    note: "RATE docs example: 1% monthly rounded, 0.77%.",
});
fin.add("=RATE(4*12,-200,8000)*12", v(0.09241766985842245), {
    tolerance: 1e-8,
    note: "RATE docs example: 9.24% a year.",
});
fin.add("=RATE(10,-100,800)", v(0.04277497803511144), { tolerance: 1e-9 });
fin.add("=NPV(0.1,-10000,3000,4200,6800)", v(1188.4434123352212), {
    tolerance: cents,
    note: "NPV docs example: 1,188.44.",
});
fin.add("=NPV(0.1,B1:B4)", v(1188.4434123352212), { tolerance: cents });
fin.add("=NPV(0.08,8000,9200,10000,12000,14500)-40000", v(1922.061554932363), {
    tolerance: cents,
    note: "NPV docs example: 1,922.06.",
});
fin.add("=NPV(0.05,100,100)", v(185.94104308390024), { tolerance: cents });
fin.add("=NPV(0.1,D1:D4)", v(3000 / 1.1 + 4200 / 1.21 + 6800 / 1.331), {
    tolerance: cents,
    note: "Text in a reference is skipped and does not take a period (NPV docs).",
});
fin.add("=IRR(F1:F5)", v(-0.021244848273410943), {
    tolerance: 1e-8,
    note: "IRR docs example: -2.1% after four years.",
});
fin.add("=IRR(F1:F6)", v(0.08663094803653161), {
    tolerance: 1e-8,
    note: "IRR docs example: 8.7% after five years.",
});
fin.add("=IRR(F1:F3,-10%)", v(-0.4435069413347405), {
    tolerance: 1e-8,
    note: "IRR docs example with a guess: -44.4% after two years.",
});
fin.add("=IRR({100,200})", e("#NUM!"), {
    note: "IRR needs at least one negative and one positive value.",
});
fin.add("=IPMT(0.1/12,1,3*12,8000)", v(-66.66666666666667), {
    tolerance: cents,
    note: "IPMT docs example: -66.67.",
});
fin.add("=IPMT(0.1,3,3,8000)", v(-292.4471299093658), {
    tolerance: cents,
    note: "IPMT docs example: -292.45.",
});
fin.add("=PPMT(0.1/12,1,2*12,2000)", v(-75.62318600836664), {
    tolerance: cents,
    note: "PPMT docs example: -75.62.",
});
fin.add("=PPMT(0.08,10,10,200000)", v(-27598.053462421365), {
    tolerance: cents,
    note: "PPMT docs example: -27,598.05.",
});
fin.add("=IPMT(0.1/12,1,36,8000)+PPMT(0.1/12,1,36,8000)-PMT(0.1/12,36,8000)", v(0), {
    tolerance: cents,
});
fin.add("=SLN(30000,7500,10)", v(2250), { note: "SLN docs example." });
fin.add("=PMT(0.05,0,1000)", e("#NUM!"), {
    confidence: "check",
    note: "Zero periods is expected to give #NUM!.",
});
fin.add('=PMT("abc",12,1000)', e("#VALUE!"));
fin.add("=ROUND(PMT(0.05/12,360,200000),2)", v(-1073.64));

export const financialCases: ConformanceCase[] = fin.cases;
