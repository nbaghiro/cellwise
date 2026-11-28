import { describe, expect, it } from "vitest";
import { createSheet } from "../core/sheet";
import { messageText } from "../core/text";
import { evaluateCheck } from "./index";

describe("the format check", () => {
    it("passes number formats however they were set, including a typed $", () => {
        const sheet = createSheet({
            cells: { A1: 5, A2: "$7" },
            formats: { A1: { number: "currency" } },
        });
        expect(
            evaluateCheck({ kind: "format", cells: "A1:A2", number: "currency" }, { sheet }).ok,
        ).toBe(true);
    });

    it("names the first cell still in the wrong format", () => {
        const sheet = createSheet({
            cells: { A1: 5, A2: 6 },
            formats: { A1: { number: "percent" } },
        });
        const r = evaluateCheck({ kind: "format", cells: "A1:A2", number: "percent" }, { sheet });
        expect(r.ok ? "" : messageText(r.message, "win")).toBe(
            "A2 isn't shown as a percentage yet. Select it and apply the format.",
        );
        sheet.setFormat("Sheet1", "A2", { number: "percent" });
        expect(
            evaluateCheck({ kind: "format", cells: "A1:A2", number: "percent" }, { sheet }).ok,
        ).toBe(true);
    });

    it("checks bold both ways", () => {
        const sheet = createSheet({ cells: { A1: "Item" }, formats: { A1: { bold: true } } });
        expect(evaluateCheck({ kind: "format", cells: "A1", bold: true }, { sheet }).ok).toBe(true);
        expect(evaluateCheck({ kind: "format", cells: "A1", bold: false }, { sheet }).ok).toBe(
            false,
        );
        expect(evaluateCheck({ kind: "format", cells: "B1", bold: true }, { sheet }).ok).toBe(
            false,
        );
    });
});
