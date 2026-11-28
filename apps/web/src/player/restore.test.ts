import { createSheet } from "@cellwise/exercises";
import { describe, expect, it } from "vitest";
import { restoreSheet } from "./restore";

describe("restoreSheet", () => {
    it("puts back inputs and formats and clears cells typed since", () => {
        const sheet = createSheet({
            cells: { B2: 4.5, C2: 12, D2: "=B2*C2" },
            formats: { D2: { number: "currency" } },
        });
        const start = sheet.clone();
        const name = sheet.firstSheet;
        sheet.setInput(name, "D2", "=B2+C2");
        sheet.setInput(name, "D3", "5");
        sheet.setFormat(name, "D2", { bold: true });

        restoreSheet(sheet, start);

        expect(sheet.getInput(name, "D2")).toBe("=B2*C2");
        expect(sheet.getValue(name, "D2")).toBe(54);
        expect(sheet.getInput(name, "D3")).toBe("");
        expect(sheet.explicitFormat(name, "D2")).toEqual({ number: "currency" });
    });
});
