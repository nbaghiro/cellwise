import { describe, expect, it } from "vitest";
import { defineFormat } from "./format";
import { describeReads, readsOf, stepHint } from "./hints";
import { shortcutLabel } from "./keys";
import { FormatLoader, FormatRegistry, formatIdFromPath } from "./registry";
import { createSheet } from "./sheet";
import { fillTemplate, messageText, plainText, richParts } from "./text";
import type { StepBase } from "./types";

describe("rich text", () => {
    it("reads code, bold and shortcuts for each keyboard", () => {
        const text = "In `D2`, press [[fillDown]] or **AutoSum** with [[autoSum]].";
        expect(plainText(text, "win")).toBe("In D2, press Ctrl+D or AutoSum with Alt+=.");
        expect(plainText(text, "mac")).toBe("In D2, press Cmd+D or AutoSum with Cmd+Shift+T.");
        expect(richParts("`A1`", "win")).toEqual([{ kind: "code", text: "A1" }]);
        expect(plainText("[[notAKey]]", "win")).toBe("[[notAKey]]");
    });

    it("labels shortcuts as the e2e suite does", () => {
        expect(shortcutLabel("edit", "mac")).toBe("Ctrl+U");
        expect(shortcutLabel("cycleRef", "win")).toBe("F4");
        expect(shortcutLabel("currency", "win")).toBe("Ctrl+Shift+$");
    });

    it("fills placeholders and joins messages", () => {
        expect(fillTemplate("{cell} is {what}.", { cell: "`B2`" })).toBe("`B2` is {what}.");
        expect(messageText({ lead: "Right.", detail: "It's `54`." }, "win")).toBe(
            "Right. It's 54.",
        );
    });
});

describe("the exercise sheet", () => {
    const spec = {
        sheets: [
            {
                name: "Sheet1",
                cells: { A1: 2, B1: "=A1*Rate", C1: "'123", D1: true },
                formats: { B1: { number: "currency" as const } },
            },
            { name: "Inputs", cells: { A1: 3 } },
        ],
        names: { Rate: "Inputs!A1" },
        tables: [{ name: "T", range: "A1:B2" }],
        locked: ["A1"],
        start: "B1",
    };

    it("loads several sheets, names, tables and formats", () => {
        const sheet = createSheet(spec);
        expect(sheet.sheets()).toEqual(["Sheet1", "Inputs"]);
        expect(sheet.getValue("Sheet1", "B1")).toBe(6);
        expect(sheet.display("Sheet1", "B1")).toBe("$6.00");
        expect(sheet.getValue("Sheet1", "C1")).toBe("123");
        expect(sheet.getValue("Sheet1", "D1")).toBe(true);
        expect(sheet.value("Inputs!A1")).toBe(3);
        expect(sheet.engine.tables()).toEqual([
            { name: "T", sheet: "Sheet1", range: "A1:B2", totals: false },
        ]);
    });

    it("clones without sharing state, keeping view settings and features", () => {
        const sheet = createSheet(spec);
        sheet.setFormat("Sheet1", "E5", { bold: true });
        sheet.setRowHidden("Sheet1", 3, true);
        sheet.updateFeatures((f) => ({ ...f, freeze: { Sheet1: { rows: 1, cols: 0 } } }));
        const copy = sheet.clone();
        copy.setInput("Inputs", "A1", "10");
        expect(copy.getValue("Sheet1", "B1")).toBe(20);
        expect(sheet.getValue("Sheet1", "B1")).toBe(6);
        expect(copy.explicitFormat("Sheet1", "E5")).toEqual({ bold: true });
        expect(copy.isRowHidden("Sheet1", 3)).toBe(true);
        expect(copy.features().freeze).toEqual({ Sheet1: { rows: 1, cols: 0 } });
        expect(copy.spec.locked).toEqual(["A1"]);
        expect(copy.spec.start).toBe("B1");
        expect(copy.getInput("Sheet1", "C1")).toBe("'123");
    });

    it("clones tables with a totals row and sheet-scoped names", () => {
        const sheet = createSheet({
            sheets: [
                {
                    name: "Sheet1",
                    cells: {
                        A1: "Item",
                        B1: "Cost",
                        B2: 10,
                        B3: 20,
                        B4: 30,
                        D1: "=SUM(Sales[Cost])",
                    },
                },
                { name: "Inputs", cells: { A1: 5, B1: "=Cap*2", C1: "=ROWS(Sales)" } },
            ],
            sheetNames: { Inputs: { Cap: "Inputs!A1" } },
            tables: [{ name: "Sales", range: "A1:B4", totals: true }],
        });
        const copy = sheet.clone();
        for (const s of [sheet, copy]) {
            expect(s.getValue("Sheet1", "D1")).toBe(30);
            expect(s.getValue("Inputs", "C1")).toBe(2);
            expect(s.getValue("Inputs", "B1")).toBe(10);
        }
        expect(copy.engine.listNames()).toEqual([
            { name: "Cap", refersTo: "=Inputs!$A$1", scope: "Inputs" },
        ]);
    });

    it("tells listeners about edits and feature changes", () => {
        const sheet = createSheet({ cells: { A1: 1 } });
        const seen: string[] = [];
        sheet.onChange((c) => seen.push(c.kind));
        sheet.setInput("Sheet1", "A2", "=A1+1");
        sheet.updateFeatures((f) => f);
        expect(seen).toContain("cells");
        expect(seen.at(-1)).toBe("all");
    });
});

describe("hints", () => {
    const step: StepBase = {
        format: "guided",
        title: "Subtotal",
        hints: ["Select `D2` and type an equals sign.", "Type `=B2*C2`.", "`=B2*C2`, then Enter."],
    };

    it("labels the three levels and stays on the last", () => {
        expect(stepHint(step, 1, null).message).toEqual({
            lead: "Nudge.",
            detail: "Select `D2` and type an equals sign.",
        });
        expect(stepHint(step, 2, null).message.lead).toBe("More specific.");
        expect(stepHint(step, 3, null).message.lead).toBe("The answer.");
        expect(stepHint(step, 5, null).message.detail).toBe("`=B2*C2`, then Enter.");
    });

    it("falls back to the first failure, and points at what a formula reads", () => {
        const sheet = createSheet({ cells: { D4: 5, E4: "=D4*H2" } });
        const failure = {
            kind: "value" as const,
            reason: "wrong" as const,
            message: { lead: "E4 shows 0." },
            cells: ["E4"],
        };
        const hint = stepHint({ format: "fix", title: "Fix" }, 1, failure, sheet);
        expect(hint.message).toEqual({ lead: "E4 shows 0." });
        expect(hint.cells).toEqual(["E4", "D4", "H2"]);
        expect(readsOf(sheet, "E4")).toEqual(["D4", "H2"]);
        expect(describeReads(sheet, "E4")).toEqual({ lead: "`E4` reads `D4` and `H2`." });
    });
});

describe("the format registry", () => {
    const sample = { format: "demo", steps: [{ format: "demo", title: "One" }] };
    const demo = defineFormat({
        id: "demo",
        label: "Demo",
        icon: "square",
        kicker: "Try it",
        family: "learn",
        description: "A test format.",
        sample,
    });

    it("finds formats from glob results, keyed by file name", async () => {
        expect(formatIdFromPath("../../src/formats/exam-task.ts")).toBe("exam-task");
        const registry = FormatRegistry.fromModules({ "./formats/demo.ts": { default: demo } });
        expect(registry.ids()).toEqual(["demo"]);
        expect(registry.get("demo")?.kicker).toBe("Try it");
        const loader = new FormatLoader({
            "./formats/demo.ts": () => Promise.resolve({ default: demo }),
        });
        expect(loader.ids()).toEqual(["demo"]);
        expect(await loader.load("demo")).toBe(demo);
        expect(await loader.load("missing")).toBeNull();
    });

    it("refuses a file whose name doesn't match its format", () => {
        expect(() =>
            FormatRegistry.fromModules({ "./formats/other.ts": { default: demo } }),
        ).toThrow(/must match/);
        expect(() => FormatRegistry.fromModules({ "./formats/demo.ts": {} })).toThrow(
            /doesn't export/,
        );
    });

    it("builds and narrows steps", () => {
        const step = demo.step({ title: "Two" });
        expect(step.format).toBe("demo");
        expect(demo.is(step)).toBe(true);
        expect(demo.checked && demo.live && !demo.desktopOnly).toBe(true);
    });
});

describe("tables on an exercise sheet", () => {
    const orders = () =>
        createSheet({
            cells: { A1: "Qty", B1: "Price", A2: 2, B2: 5, A3: 3, B3: 4, A4: 1, B4: 10 },
            tables: [{ name: "Orders", range: "A1:B4" }],
        });

    it("says where a cell sits in its table", () => {
        const sheet = orders();
        expect(sheet.tableLook("Sheet1", "A1")).toMatchObject({ name: "Orders", header: true });
        expect(sheet.tableLook("Sheet1", "A2")).toMatchObject({ band: true, header: false });
        expect(sheet.tableLook("Sheet1", "A3")).toMatchObject({ band: false });
        expect(sheet.tableLook("Sheet1", "A5")).toBeNull();
    });

    it("fills a formula down a new column and grows the table to take it", () => {
        const sheet = orders();
        sheet.setInput("Sheet1", "C1", "Total");
        expect(sheet.afterEntry("Sheet1", "C1")).toEqual([]);
        expect(sheet.engine.tables()[0]?.range).toBe("A1:C4");
        sheet.setInput("Sheet1", "C2", "=[@Qty]*[@Price]");
        expect(sheet.afterEntry("Sheet1", "C2")).toEqual([
            { addr: "C3", input: "=[@Qty]*[@Price]" },
            { addr: "C4", input: "=[@Qty]*[@Price]" },
        ]);
    });

    it("takes in a row typed underneath, with its calculated columns", () => {
        const sheet = orders();
        for (const [addr, input] of [
            ["C1", "Total"],
            ["C2", "=A2*B2"],
            ["C3", "=A3*B3"],
            ["C4", "=A4*B4"],
        ] as const)
            sheet.setInput("Sheet1", addr, input);
        sheet.engine.resizeTable("Orders", "A1:C4");
        sheet.setInput("Sheet1", "A5", "6");
        expect(sheet.afterEntry("Sheet1", "A5")).toEqual([{ addr: "C5", input: "=A5*B5" }]);
        expect(sheet.engine.tables()[0]?.range).toBe("A1:C5");
    });
});
