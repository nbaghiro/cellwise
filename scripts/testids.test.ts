import { describe, expect, it } from "vitest";
import * as web from "../apps/web/src/testids";
import * as contract from "../e2e/src/contract/testids";

// The web app keeps its own copy of the test ids it renders. Every one must match the contract the
// e2e suite reads, so a rename can't slip past the tests that don't touch that id yet.
describe("the web app's test ids", () => {
    it.each(Object.entries(web))("%s matches the e2e contract", (group, ids) => {
        const expected = (contract as Record<string, unknown>)[group];
        expect(expected, `${group} is missing from e2e/src/contract/testids.ts`).toBeDefined();
        expect(expected).toMatchObject(ids);
    });
});
