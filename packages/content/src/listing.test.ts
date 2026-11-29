import { describe, expect, it } from "vitest";
import { catalog } from "./catalog";
import { LISTING } from "./listing";
import { listingOf } from "./listing-of";

describe("the light listing", () => {
    it("matches the written units; run pnpm content:listing when it doesn't", () => {
        expect(LISTING).toEqual(listingOf(catalog()));
    });
});
