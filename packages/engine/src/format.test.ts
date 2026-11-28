import { describe, expect, it } from "vitest";
import { formatValue } from "./format";
import { Workbook } from "./workbook";

describe("number formats", () => {
    it.each([
        [1500000, "0.0,,", "1.5"],
        [1500000, "0,", "1500"],
        [1234567, "#,##0,", "1,235"],
        [1234567, "#,##0.0,,", "1.2"],
        [999, "0.0,", "1.0"],
        [-2500000, "0.0,,", "-2.5"],
        [1500000, '0.0,,"M"', "1.5M"],
        [1500000, "#,##0", "1,500,000"],
        [12, "0.00", "12.00"],
        [0.25, "0%", "25%"],
        [1234.5, "$#,##0.00", "$1,234.50"],
        [3, "0, ", "0 "],
    ])("%s in %s is %s", (value, code, out) => {
        expect(formatValue(value, code)).toBe(out);
    });

    it("scales with commas in TEXT", () => {
        const wb = new Workbook();
        wb.setInput("Sheet1", "A1", '=TEXT(2750000,"0.00,,")');
        expect(wb.getValue("Sheet1", "A1")).toBe("2.75");
    });
});
