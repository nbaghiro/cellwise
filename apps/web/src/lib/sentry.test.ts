import { describe, expect, it } from "vitest";
import { maskPath, scrub } from "./sentry";

describe("scrub", () => {
    it("sends the route pattern a screen tagged, and only the account id", () => {
        const event = scrub({
            type: undefined,
            tags: { route: "/exercise/:unit/:exercise" },
            user: { id: "user_1", email: "ada@example.test" },
            request: {
                url: "https://app.example.test/exercise/u1/e1?x=1",
                headers: { Referer: "https://app.example.test/u/ada" },
            },
        });
        expect(event.user).toEqual({ id: "user_1" });
        expect(event.request).toEqual({ url: "/exercise/:unit/:exercise" });
    });

    it("masks the handle when an error is caught outside a screen", () => {
        const event = scrub({
            type: undefined,
            transaction: "/u/ada",
            request: { url: "https://app.example.test/u/ada#top" },
        });
        expect(event.request).toEqual({ url: "/u/:handle" });
        expect(event.transaction).toBe("/u/:handle");
    });
});

describe("maskPath", () => {
    it("keeps paths that name nobody and drops the origin, query and hash", () => {
        expect(maskPath("https://app.example.test/badges?a=1")).toBe("/badges");
        expect(maskPath("/u/ada/extra")).toBe("/u/:handle/extra");
        expect(maskPath("https://app.example.test")).toBe("/");
    });
});
