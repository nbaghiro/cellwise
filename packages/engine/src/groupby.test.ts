import { describe, expect, it } from "vitest";
import { ERR, type Scalar } from "./values";
import { type RawInput, Workbook } from "./workbook";

// Name, score, team and year, with headers in row 1.
const DATA: Record<string, RawInput> = {
    A1: "Name",
    B1: "Score",
    C1: "Team",
    D1: "Year",
    A2: "Ana",
    B2: 82,
    C2: "Red",
    D2: 2025,
    A3: "Ben",
    B3: 95,
    C3: "Blue",
    D3: 2026,
    A4: "Cy",
    B4: 67,
    C4: "Red",
    D4: 2026,
    A5: "Dee",
    B5: 95,
    C5: "Blue",
    D5: 2025,
    A6: "Eli",
    B6: 74,
    C6: "red",
    D6: 2025,
    A7: "Fay",
    B7: 88,
    C7: "Blue",
    D7: 2026,
};

function groupby(formula: string, extra: Record<string, RawInput> = {}): Scalar[][] | Scalar {
    const wb = new Workbook();
    wb.setInputs("Sheet1", { ...DATA, ...extra, H1: formula });
    const info = wb.getCell("Sheet1", "H1");
    if (!info.spillRange) return info.value;
    return wb.getRange("Sheet1", info.spillRange);
}

describe("GROUPBY", () => {
    it("sums each group in ascending order with a grand total", () => {
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM)")).toEqual([
            ["Blue", 278],
            ["Red", 223],
            ["Total", 501],
        ]);
    });

    it("detects a header row and leaves it out with one level", () => {
        expect(groupby("=GROUPBY(C1:C7,B1:B7,SUM)")).toEqual([
            ["Blue", 278],
            ["Red", 223],
            ["Total", 501],
        ]);
    });

    it("shows, hides or generates field headers on request", () => {
        expect(groupby("=GROUPBY(C1:C7,B1:B7,SUM,3)")).toEqual([
            ["Team", "Score"],
            ["Blue", 278],
            ["Red", 223],
            ["Total", 501],
        ]);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,2)")).toEqual([
            ["Row Field 1", "Value 1"],
            ["Blue", 278],
            ["Red", 223],
            ["Total", 501],
        ]);
        expect(groupby("=GROUPBY(C1:C7,B1:B7,SUM,0)")).toEqual([
            ["Blue", 278],
            ["Red", 223],
            ["Team", 0],
            ["Total", 501],
        ]);
    });

    it("takes a LAMBDA or another function by name", () => {
        expect(groupby("=GROUPBY(C2:C7,B2:B7,LAMBDA(x,MAX(x)),,0)")).toEqual([
            ["Blue", 95],
            ["Red", 82],
        ]);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,COUNT,,0)")).toEqual([
            ["Blue", 3],
            ["Red", 3],
        ]);
        expect(groupby('=GROUPBY(C2:C7,A2:A7,LAMBDA(x,TEXTJOIN(", ",,x)),,0)')).toEqual([
            ["Blue", "Ben, Dee, Fay"],
            ["Red", "Ana, Cy, Eli"],
        ]);
    });

    it("passes the whole column as well to a two-argument function such as PERCENTOF", () => {
        const out = groupby("=GROUPBY(C2:C7,B2:B7,PERCENTOF)");
        expect(Array.isArray(out) && out.map((r) => r[0])).toEqual(["Blue", "Red", "Total"]);
        expect(Array.isArray(out) && (out[0]?.[1] as number)).toBeCloseTo(278 / 501, 12);
        expect(Array.isArray(out) && out[2]?.[1]).toBe(1);
    });

    it("places totals at the top or leaves them out", () => {
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,,-1)")).toEqual([
            ["Total", 501],
            ["Blue", 278],
            ["Red", 223],
        ]);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,,0)")).toEqual([
            ["Blue", 278],
            ["Red", 223],
        ]);
    });

    it("sorts by a key or an aggregate, ascending or descending", () => {
        expect(groupby("=GROUPBY(C2:C7,B2:B7,AVERAGE,,0,-1)")).toEqual([
            ["Red", 223 / 3],
            ["Blue", 278 / 3],
        ]);
        expect(groupby("=GROUPBY(A2:A4,B2:B4,SUM,,0,-2)")).toEqual([
            ["Ben", 95],
            ["Ana", 82],
            ["Cy", 67],
        ]);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,,0,3)")).toEqual(ERR.VALUE);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,,0,{1,2})")).toEqual(ERR.VALUE);
    });

    it("considers only the rows filter_array keeps", () => {
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,,,,B2:B7>80)")).toEqual([
            ["Blue", 278],
            ["Red", 82],
            ["Total", 360],
        ]);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,,,,B2:B7>100)")).toEqual(ERR.CALC);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,SUM,,,,B2:B5>80)")).toEqual(ERR.VALUE);
    });

    it("subtotals each outer group when there are two key columns", () => {
        expect(groupby("=GROUPBY(C1:D7,B1:B7,SUM)")).toEqual([
            ["Team", "Year", "Score"],
            ["Blue", 2025, 95],
            ["Blue", 2026, 183],
            ["Blue", "", 278],
            ["Red", 2025, 156],
            ["Red", 2026, 67],
            ["Red", "", 223],
            ["Total", "", 501],
        ]);
        expect(groupby("=GROUPBY(C2:D7,B2:B7,SUM,,-2,{-1,-2})")).toEqual([
            ["Total", "", 501],
            ["Red", "", 223],
            ["Red", 2026, 67],
            ["Red", 2025, 156],
            ["Blue", "", 278],
            ["Blue", 2026, 183],
            ["Blue", 2025, 95],
        ]);
    });

    it("sorts a table relationship on the whole row and has no subtotals", () => {
        expect(groupby("=GROUPBY(C2:D7,B2:B7,SUM,,,-3,,1)")).toEqual([
            ["Blue", 2026, 183],
            ["Red", 2025, 156],
            ["Blue", 2025, 95],
            ["Red", 2026, 67],
            ["Total", "", 501],
        ]);
        expect(groupby("=GROUPBY(C2:D7,B2:B7,SUM,,2,,,1)")).toEqual(ERR.VALUE);
    });

    it("aggregates several value columns side by side", () => {
        expect(groupby("=GROUPBY(C2:C7,B2:D7,MAX,,0)")).toEqual([
            ["Blue", 95, 0, 2026],
            ["Red", 82, 0, 2026],
        ]);
    });

    it("rejects mismatched sizes and a missing function", () => {
        expect(groupby("=GROUPBY(C2:C7,B2:B6,SUM)")).toEqual(ERR.VALUE);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,1)")).toEqual(ERR.VALUE);
        expect(groupby("=GROUPBY(C2:C7,B2:B7,NOSUCH)")).toEqual(ERR.NAME);
    });

    it("recalculates when the data changes", () => {
        const wb = new Workbook();
        wb.setInputs("Sheet1", { ...DATA, H1: "=GROUPBY(C2:C7,B2:B7,SUM)" });
        wb.setInput("Sheet1", "B2", 100);
        expect(wb.getRange("Sheet1", "H1:I3")).toEqual([
            ["Blue", 278],
            ["Red", 241],
            ["Total", 519],
        ]);
    });

    it("lets BYROW and the other helpers take a function by name", () => {
        const wb = new Workbook();
        wb.setInput("Sheet1", "A1", "=BYROW({1,2;3,4},SUM)");
        wb.setInput("Sheet1", "C1", "=REDUCE(0,{1,2,3},SUM)");
        wb.setInput("Sheet1", "D1", "=Rate*2");
        expect(wb.getRange("Sheet1", "A1:A2")).toEqual([[3], [7]]);
        expect(wb.getValue("Sheet1", "C1")).toBe(6);
        expect(wb.getValue("Sheet1", "D1")).toBe(ERR.NAME);
    });
});
