import { beforeAll, describe, expect, it, vi } from "vitest";
import { afterAuth, authHref, safeReturn } from "./return";

beforeAll(() => {
    vi.stubGlobal("location", { origin: "https://app.example" });
});

describe("safeReturn", () => {
    it.each([
        ["/", "/"],
        ["/badges", "/badges"],
        ["/unit/formulas?q=sum", "/unit/formulas?q=sum"],
        [
            "/exercise/formulas/lock-it-with-dollar#step-2",
            "/exercise/formulas/lock-it-with-dollar#step-2",
        ],
        ["/billing?start=checkout&interval=monthly", "/billing?start=checkout&interval=monthly"],
        ["/a/../badges", "/badges"],
        // Encoded or stripped characters still leave a path on this origin.
        ["/%5Celsewhere.example", "/%5Celsewhere.example"],
        ["/\telsewhere.example", "/elsewhere.example"],
    ])("keeps the in-app path %s", (value, kept) => {
        expect(safeReturn(value)).toBe(kept);
    });

    it.each([
        [null],
        [undefined],
        [""],
        ["badges"],
        ["#top"],
        ["?q=1"],
        ["https://elsewhere.example/"],
        ["//elsewhere.example/"],
        ["/\\elsewhere.example"],
        ["/\t/elsewhere.example"],
        ["\t//elsewhere.example"],
        ["javascript:alert(1)"],
        ["/sign-in"],
        ["/sign-up?return=/badges"],
        ["/forgot-password"],
        ["/auth/google"],
        ["/auth/google/callback"],
        ["/sign-in/"],
    ])("refuses %j", (value) => {
        expect(safeReturn(value)).toBeNull();
    });
});

describe("afterAuth", () => {
    it("goes to the library when the value isn't safe", () => {
        expect(afterAuth("//elsewhere.example")).toBe("/");
        expect(afterAuth("/badges")).toBe("/badges");
    });
});

describe("authHref", () => {
    it("carries a safe return path, encoded", () => {
        expect(authHref("/sign-in", "/unit/formulas?q=sum")).toBe(
            "/sign-in?return=%2Funit%2Fformulas%3Fq%3Dsum",
        );
    });

    it("leaves out the library and anything unsafe", () => {
        expect(authHref("/sign-in", "/")).toBe("/sign-in");
        expect(authHref("/sign-in", "https://elsewhere.example/")).toBe("/sign-in");
        expect(authHref("/sign-up", "/sign-in")).toBe("/sign-up");
        expect(authHref("/sign-up", null)).toBe("/sign-up");
    });
});
