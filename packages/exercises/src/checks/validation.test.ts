import { describe, expect, it } from "vitest";
import { createSheet } from "../core/sheet";
import { messageText } from "../core/text";
import { allows, evaluateCheck, ruleFor } from "./index";

const regions = () => createSheet({ cells: { F2: "North", F3: "South", F4: "East", F5: "West" } });

describe("the validation check", () => {
    it("fails until a rule covers every cell", () => {
        const sheet = regions();
        const check = {
            kind: "validation",
            cells: "A2:A4",
            type: "list",
            values: ["North", "South", "East", "West"],
        } as const;
        const r = evaluateCheck(check, { sheet });
        expect(r.ok ? "" : messageText(r.message, "win")).toBe(
            "A2 has no validation rule. Select A2:A4 and add the rule.",
        );
        sheet.updateFeatures((f) => ({
            ...f,
            validation: [
                {
                    sheet: "Sheet1",
                    range: "A2:A3",
                    type: "list",
                    values: ["North", "South", "East", "West"],
                },
            ],
        }));
        expect(evaluateCheck(check, { sheet }).ok ? "" : "A4").toBe("A4");
    });

    it("accepts a list typed in or read from cells, in any order and case", () => {
        const sheet = regions();
        const check = {
            kind: "validation",
            cells: "A2:A4",
            type: "list",
            values: ["west", "East", "south", "North"],
        } as const;
        sheet.updateFeatures((f) => ({
            ...f,
            validation: [{ sheet: "Sheet1", range: "A2:A10", type: "list", source: "=$F$2:$F$5" }],
        }));
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
        expect(evaluateCheck({ ...check, values: ["North", "South"] }, { sheet }).ok).toBe(false);
        expect(evaluateCheck({ ...check, type: "whole" }, { sheet }).ok).toBe(false);
    });

    it("compares operators, bounds and the error style", () => {
        const sheet = createSheet();
        sheet.updateFeatures((f) => ({
            ...f,
            validation: [
                {
                    sheet: "Sheet1",
                    range: "B2:B9",
                    type: "whole",
                    operator: "between",
                    min: 1,
                    max: 10,
                    error: { style: "warning" },
                },
            ],
        }));
        const check = {
            kind: "validation",
            cells: "B2",
            type: "whole",
            operator: "between",
            min: 1,
            max: 10,
        } as const;
        expect(evaluateCheck(check, { sheet }).ok).toBe(true);
        expect(evaluateCheck({ ...check, max: 20 }, { sheet }).ok).toBe(false);
        expect(evaluateCheck({ ...check, style: "stop" }, { sheet }).ok).toBe(false);
    });

    it("tells the grid whether a typed value is allowed", () => {
        const sheet = regions();
        sheet.updateFeatures((f) => ({
            ...f,
            validation: [
                { sheet: "Sheet1", range: "A2:A10", type: "list", source: "=F2:F5" },
                {
                    sheet: "Sheet1",
                    range: "B2:B10",
                    type: "whole",
                    operator: "between",
                    min: 1,
                    max: 5,
                },
            ],
        }));
        const list = ruleFor(sheet, "Sheet1", "A3");
        const whole = ruleFor(sheet, "Sheet1", "B3");
        expect(list && allows(sheet, list, "north")).toBe(true);
        expect(list && allows(sheet, list, "Up")).toBe(false);
        expect(whole && allows(sheet, whole, 3)).toBe(true);
        expect(whole && allows(sheet, whole, 3.5)).toBe(false);
        expect(whole && allows(sheet, whole, 9)).toBe(false);
        expect(ruleFor(sheet, "Sheet1", "C3")).toBeNull();
    });
});
