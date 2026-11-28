// Our engine against every conformance case. KNOWN_FAILURES only shrinks: a case on it that starts
// passing fails this suite until it is taken off.
import { describe, expect, it } from "vitest";
import { cases, runCase } from "./index";
import { createRunner } from "./runner";

const ROW_EDITS = "Row and column insert and delete";

const KNOWN_FAILURES: Record<string, string> = {
    "aggregate-24": "AVERAGEA",
    "text-numbers-17": "AVERAGEA",
    "text-format-19": "Scaling commas in TEXT formats",
    "round-30": "An empty argument as 0",
    "ref-operators-01": "Intersection operator",
    "ref-operators-02": "Intersection operator",
    "ref-operators-03": "Union operator",
    "ref-operators-08": "Union operator",
    "errors-41": "Intersection operator",
    "ref-functions-06": "INDIRECT in R1C1 style",
    "sheet-edits-02": "Deleting the end sheet of a 3-D range",
    "names-12": "INDIRECT on a defined name",
    "names-15": "A sheet-scoped name reached from another sheet",
    "delete-rows-01": ROW_EDITS,
    "delete-rows-02": ROW_EDITS,
    "delete-rows-03": ROW_EDITS,
    "delete-rows-04": ROW_EDITS,
    "delete-rows-05": ROW_EDITS,
    "delete-rows-06": ROW_EDITS,
    "delete-rows-07": ROW_EDITS,
    "delete-rows-08": ROW_EDITS,
    "delete-rows-09": ROW_EDITS,
    "delete-rows-10": ROW_EDITS,
    "delete-rows-11": ROW_EDITS,
    "delete-rows-12": ROW_EDITS,
    "delete-rows-13": ROW_EDITS,
    "sheet-edits-05": ROW_EDITS,
    "sheet-edits-08": ROW_EDITS,
    "name-edits-01": ROW_EDITS,
    "name-edits-02": ROW_EDITS,
    "name-edits-03": ROW_EDITS,
    "stack-14": "GROUPBY (check case)",
    "spill-08": "A reference to a blocked spill (check case)",
    "lambda-17": "ISOMITTED (check case)",
    "lambda-20": "A named LAMBDA called with too few arguments (check case)",
};

describe("our engine on the conformance tables", () => {
    const runner = createRunner();

    it("lists only cases that exist", () => {
        const ids = new Set(cases.map((item) => item.id));
        expect(Object.keys(KNOWN_FAILURES).filter((id) => !ids.has(id))).toEqual([]);
    });

    it.each(cases.map((item) => [item.id, item] as const))("%s", (id, item) => {
        const result = runCase(runner, item);
        if (id in KNOWN_FAILURES) {
            expect(result.pass, `${id} passes now: take it off KNOWN_FAILURES`).toBe(false);
        } else {
            expect(result.thrown).toBeUndefined();
            expect(result.mismatches).toEqual([]);
        }
    });
});
