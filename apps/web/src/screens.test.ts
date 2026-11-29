import { describe, expect, it } from "vitest";
import { canonicalPath, nameBox, SCREENS } from "./screens";

describe("canonicalPath", () => {
    it("drops trailing slashes", () => {
        expect(canonicalPath("/badges/")).toBe("/badges");
        expect(canonicalPath("/")).toBe("/");
        expect(canonicalPath("//")).toBe("/");
    });

    it("lower-cases course, unit and exercise slugs only", () => {
        expect(canonicalPath("/unit/Formulas/")).toBe("/unit/formulas");
        expect(canonicalPath("/Exercise/Formulas/Lock-It")).toBe("/exercise/formulas/lock-it");
        expect(canonicalPath("/reference/SUMIFS")).toBe("/reference/SUMIFS");
    });
});

describe("nameBox", () => {
    it("writes the screen as a cell address", () => {
        expect(nameBox(SCREENS.library)).toBe("Library!A1");
        expect(nameBox(SCREENS.reference)).toBe("Reference!A1");
        expect(nameBox(SCREENS["not-found"])).toBe("#REF!");
    });
});
