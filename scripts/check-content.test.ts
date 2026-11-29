import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkContent, describeProblems, loadFormats, writeExport } from "./check-content";

describe("check:content", () => {
    let dir: string;

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), "cellwise-content-"));
    });

    afterEach(() => {
        rmSync(dir, { recursive: true, force: true });
    });

    // It replays the whole catalogue, which takes several seconds on a busy machine.
    it("passes this repo's catalogue", { timeout: 120_000 }, async () => {
        const report = await checkContent();
        expect(report.problems).toEqual([]);
        expect(report.exported.units).toHaveLength(15);
    });

    it("loads every format file in a folder and skips tests", async () => {
        const format = (id: string) =>
            `export default { id: "${id}", label: "${id}", step: () => ({}), sample: {} };\n`;
        writeFileSync(join(dir, "guided.ts"), format("guided"));
        writeFileSync(join(dir, "guided.test.ts"), "throw new Error('not a format');\n");
        const formats = await loadFormats(dir);
        expect(formats.ids()).toEqual(["guided"]);
    });

    it("refuses a format file named after another id", async () => {
        writeFileSync(
            join(dir, "fix.ts"),
            `export default { id: "guided", label: "x", step: () => ({}), sample: {} };\n`,
        );
        await expect(loadFormats(dir)).rejects.toThrow(/the file name must match its id/);
    });

    it("groups problems by where they are", () => {
        expect(
            describeProblems([
                { where: "formulas/a, step 1", message: "It has no solution" },
                { where: "formulas/a, step 1", message: "Two hints are the same" },
                { where: "course core", message: "It isn't in the outline" },
            ]),
        ).toBe(
            [
                "  formulas/a, step 1",
                "    It has no solution",
                "    Two hints are the same",
                "  course core",
                "    It isn't in the outline",
            ].join("\n"),
        );
    });

    it("writes the export the e2e suite reads", { timeout: 120_000 }, async () => {
        const path = join(dir, "nested", "catalog.json");
        writeExport(await checkContent(), path);
        const written = JSON.parse(readFileSync(path, "utf8")) as {
            units: { slug: string }[];
            courses: { id: string; free: boolean }[];
        };
        expect(written.units[4]?.slug).toBe("formulas");
        expect(written.courses.filter((c) => c.free).map((c) => c.id)).toEqual(["starter"]);
    });
});
