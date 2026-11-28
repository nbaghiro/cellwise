import { Health } from "@cellwise/contract";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("the API", () => {
    it("answers its health check", async () => {
        const res = await createApp().request("/health");
        expect(res.status).toBe(200);
        expect(Health.parse(await res.json())).toEqual({ ok: true });
    });
});
