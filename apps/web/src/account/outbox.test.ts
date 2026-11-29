import { describe, expect, it } from "vitest";
import { sendOutcome } from "./outbox";

describe("sendOutcome", () => {
    it.each([
        [null, "later"],
        [0, "later"],
        [500, "later"],
        [503, "later"],
        [429, "later"],
        [401, "expired"],
        [400, "sent"],
        [403, "sent"],
        [404, "sent"],
        [422, "sent"],
    ] as const)("status %j is %s", (status, outcome) => {
        expect(sendOutcome(status)).toBe(outcome);
    });
});
