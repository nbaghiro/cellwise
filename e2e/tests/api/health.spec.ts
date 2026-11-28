import { expect, test } from "@playwright/test";

test("the health check answers", async ({ request }) => {
    const res = await request.get("/health");
    expect(res.ok()).toBe(true);
    expect(await res.json()).toEqual({ ok: true });
});
