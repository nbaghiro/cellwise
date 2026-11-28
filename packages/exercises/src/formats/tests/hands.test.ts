import { describe, expect, it } from "vitest";
import { runChecks } from "../../core/runner";
import { createSheet } from "../../core/sheet";
import type { SheetSpec } from "../../core/sheet";
import type { FormatDefinition } from "../../core/format";
import type { StepBase } from "../../core/types";
import challenge from "../challenge";
import chart, { judgeChart, judgePick, seriesFrom } from "../chart";
import type { ChartStep } from "../chart";
import clean, { acceptFlashFill, cleanOutcome, flashFillSuggestions } from "../clean";
import type { CleanStep } from "../clean";
import fix, { fixHint, fixOutcome } from "../fix";
import type { FixStep } from "../fix";
import format, { differingCells, diffMessage, formatDiffs, targetSheet } from "../format";
import type { FormatStep } from "../format";
import pivot, { EMPTY_LAYOUT, judgePivot, pivotTable, place, tickZone } from "../pivot";
import type { PivotStep } from "../pivot";

function stepOf<S extends StepBase>(def: FormatDefinition<S>, i: number): S {
    const step = def.sample.steps[i];
    if (!step || !def.is(step)) throw new Error(`No step ${String(i)}`);
    return step;
}

const sheetOf = (step: StepBase) => createSheet(step.sheet as SheetSpec);

describe("fix", () => {
    const step: FixStep = stepOf(fix, 0);

    it("counts open problems and passes once all are fixed", () => {
        const sheet = sheetOf(step);
        const first = fixOutcome(step, sheet);
        expect(first.ok).toBe(false);
        expect(first.message.lead).toBe("4 still open.");
        sheet.setInput("Sheet1", "C4", "=VLOOKUP(A4,$G$4:$H$8,2,FALSE)");
        expect(fixOutcome(step, sheet).fixed).toEqual([true, false, false, false]);
        sheet.setInput("Sheet1", "E4", "=D4*$H$1");
        sheet.setInput("Sheet1", "D6", "=B6*C6");
        sheet.setInput("Sheet1", "F5", "12");
        expect(fixOutcome(step, sheet).message.lead).toBe("All 4 problems fixed.");
        expect(fix.validate?.(step)).toEqual([]);
    });

    it("doesn't take a typed price for the lookup", () => {
        const sheet = sheetOf(step);
        sheet.setInput("Sheet1", "C4", "8");
        expect(fixOutcome(step, sheet).fixed[0]).toBe(false);
    });

    it("names the first open cell, then its answer", () => {
        const fixed = [false, false, false, false];
        expect(fixHint(step, 2, fixed).lead).toBe("Start with `C4`.");
        expect(fixHint(step, 3, fixed).detail).toContain("FALSE");
    });
});

describe("challenge", () => {
    const north = challenge.sample.steps[0];
    const order = challenge.sample.steps[1];
    if (!north?.checks || !order?.checks) throw new Error("No sample");

    const run = (step: StepBase, inputs: Record<string, string>) => {
        const sheet = sheetOf(step);
        for (const [a, v] of Object.entries(inputs)) sheet.setInput("Sheet1", a, v);
        return runChecks(step.checks ?? [], sheet);
    };

    it("passes any correct method and fails typed or hard-coded answers", () => {
        expect(run(north, { E2: '=SUMIFS(C2:C8,A2:A8,"North")' }).ok).toBe(true);
        expect(run(north, { E2: "2590" }).first?.reason).toBe("typed");
        expect(run(north, { E2: "=2590" }).first?.reason).toBe("banned");
        expect(run(north, { E2: "=C2+C4+C6" }).first?.reason).toBe("stale");
    });

    it("asks to fill from the first target", () => {
        const out = run(order, { F2: "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)" });
        expect(out.first?.message.lead).toBe("`F3` is empty.");
    });
});

describe("clean", () => {
    const names: CleanStep = stepOf(clean, 0);
    const amounts: CleanStep = stepOf(clean, 2);

    it("suggests the rest once the first value is typed, and accepts them", () => {
        const sheet = sheetOf(names);
        expect(flashFillSuggestions(names, sheet).size).toBe(0);
        sheet.setInput("Sheet1", "B2", "Ada Lovelace");
        expect(flashFillSuggestions(names, sheet).size).toBe(4);
        expect(acceptFlashFill(names, sheet)).toBe(4);
        expect(cleanOutcome(names, sheet).ok).toBe(true);
    });

    it("names extra spaces and numbers stored as text", () => {
        const sheet = sheetOf(names);
        sheet.setInput("Sheet1", "B2", "Ada Lovelace ");
        expect(cleanOutcome(names, sheet).message.detail).toBe("There are extra spaces.");
        const nums = sheetOf(amounts);
        nums.setInput("Sheet1", "B2", "'1200");
        expect(cleanOutcome(amounts, nums).message.detail).toBe(
            "It's still text, so SUM will skip it.",
        );
    });
});

describe("chart", () => {
    const pick: ChartStep = stepOf(chart, 0);
    const build: ChartStep = stepOf(chart, 1);

    it("judges a pick", () => {
        expect(judgePick(pick, "line").ok).toBe(true);
        expect(judgePick(pick, "pie").message.lead).toBe("A pie shows parts of one total.");
    });

    it("reads labels and series from a range, and judges the insert", () => {
        const sheet = sheetOf(build);
        const data = seriesFrom(sheet, "A1:B13");
        expect(data.labels).toHaveLength(12);
        expect(data.series[0]?.name).toBe("Revenue");
        expect(judgeChart(build, sheet, "line", "A2:B13").ok).toBe(true);
        expect(judgeChart(build, sheet, "line", "B1:B13").message.lead).toBe(
            "The chart reads B1:B13, with no month labels.",
        );
        expect(judgeChart(build, sheet, "pie", "A1:B13").message.lead).toBe("A pie chart.");
    });
});

describe("pivot", () => {
    const step: PivotStep = stepOf(pivot, 0);

    it("totals by region and product and judges the answer", () => {
        let layout = place(EMPTY_LAYOUT, "Region", "rows");
        expect(judgePivot(step, layout, {}, null).message.lead).toBe(
            "The PivotTable doesn't total Revenue yet.",
        );
        layout = place(place(layout, "Product", "cols"), "Revenue", "vals");
        const table = pivotTable(step, layout, {});
        expect(table?.rowKeys).toEqual(["North", "South", "East", "West"]);
        expect(judgePivot(step, layout, {}, null).message.lead).toBe("The table is right.");
        expect(judgePivot(step, layout, {}, "North").message.lead).toBe("North isn't the highest.");
        expect(judgePivot(step, layout, {}, "East").ok).toBe(true);
    });

    it("filters before summing, and ticks fields into the right area", () => {
        const layout = place(place(EMPTY_LAYOUT, "Revenue", "vals"), "Quarter", "filter");
        const all = pivotTable(step, layout, {})?.total ?? 0;
        const q2 = pivotTable(step, layout, { Quarter: "Q2" })?.total ?? 0;
        const q1 = pivotTable(step, layout, { Quarter: "Q1" })?.total ?? 0;
        expect(q1 + q2).toBe(all);
        expect(tickZone(step, EMPTY_LAYOUT, "Units")).toBe("vals");
        expect(tickZone(step, place(EMPTY_LAYOUT, "Region", "rows"), "Product")).toBe("cols");
    });
});

describe("format", () => {
    const report: FormatStep = stepOf(format, 0);

    it("counts differences by cell and property, and clears as formats match", () => {
        const sheet = sheetOf(report);
        const target = targetSheet(report, sheet.spec);
        const diffs = formatDiffs(report, sheet, {}, target);
        expect(diffs).toHaveLength(26);
        expect(differingCells(diffs)).toHaveLength(19);
        expect(diffMessage(diffs).lead).toBe("A1 needs bold.");
        for (const c of ["C", "D"])
            for (const r of [2, 3, 4, 5])
                sheet.setFormat("Sheet1", `${c}${String(r)}`, { number: "currency" });
        expect(differingCells(formatDiffs(report, sheet, {}, target))).toHaveLength(12);
    });

    it("counts a highlight rule however it was added", () => {
        const step: FormatStep = stepOf(format, 1);
        const sheet = sheetOf(step);
        const target = targetSheet(step, sheet.spec);
        const decorations = step.decorations ?? {};
        expect(differingCells(formatDiffs(step, sheet, decorations, target))).toEqual(["D2", "D3"]);
        sheet.updateFeatures((f) => ({
            ...f,
            conditional: [
                {
                    sheet: "Sheet1",
                    range: "D2:D4",
                    type: "cellIs",
                    operator: "greater",
                    values: [15000],
                },
            ],
        }));
        expect(formatDiffs(step, sheet, decorations, target)).toEqual([]);
    });
});
