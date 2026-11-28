import { describe, expect, it } from "vitest";
import * as site from "../apps/site/src/testids";
import * as web from "../apps/web/src/testids";
import * as contract from "../e2e/src/contract/testids";

// The web app and the site keep their own copies of the test ids they render. Every one must match
// the contract the e2e suite reads, so a rename can't slip past the tests that don't touch that id yet.
const copies = { "the web app": web, "the site": site };

describe.each(Object.entries(copies))("%s's test ids", (_, ids) => {
    it.each(Object.entries(ids))("%s matches the e2e contract", (group, values) => {
        const expected = (contract as Record<string, unknown>)[group];
        expect(expected, `${group} is missing from e2e/src/contract/testids.ts`).toBeDefined();
        expect(expected).toMatchObject(values);
    });
});
