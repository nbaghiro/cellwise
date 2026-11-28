import {
    fetchBadges,
    complete,
    expect,
    IDS,
    signInAs,
    surface,
    test,
    TEST_HEADERS,
    testEmail,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-RECHECK. The sheets are the cells a learner fills in the
// Lock it with $ exercise (.scratchpad/simple/lt-learn.js, LA_LOCK_STEPS): subtotals in D2:D6, tax
// against $G$1 in E2:E6 and the total in E7.

const rows = [2, 3, 4, 5, 6];
const solved: Record<string, string> = {
    ...Object.fromEntries(rows.map((r) => [`D${String(r)}`, `=B${String(r)}*C${String(r)}`])),
    ...Object.fromEntries(rows.map((r) => [`E${String(r)}`, `=D${String(r)}*$G$1`])),
    E7: "=SUM(E2:E6)",
};
// The obvious mistake the exercise teaches: G1 slides down as the formula fills.
const slid: Record<string, string> = {
    ...solved,
    ...Object.fromEntries(rows.map((r) => [`E${String(r)}`, `=D${String(r)}*G${String(r - 1)}`])),
};
const recheckOn = { [TEST_HEADERS.recheck]: "on" };

surface("API-RECHECK", () => {
    test("API-RECHECK-01 with re-check off, a completion needs no sheet", async ({ request }) => {
        await signInAs(request, testEmail(test.info()), { plan: "pro" });
        const res = await complete(request, IDS.pro);
        expect(res.status()).toBe(201);
    });

    test("API-RECHECK-02 with re-check on, a passing sheet is accepted", async ({ request }) => {
        await signInAs(request, testEmail(test.info()), { plan: "pro" });
        const res = await complete(request, IDS.pro, { sheet: solved, headers: recheckOn });
        expect(res.status()).toBe(201);
        expect((await fetchBadges(request)).exercises.map((b) => b.id)).toEqual([IDS.pro]);
    });

    test("API-RECHECK-03 with re-check on, a failing sheet answers 422 and earns nothing", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()), { plan: "pro" });
        const res = await complete(request, IDS.pro, { sheet: slid, headers: recheckOn });
        expect(res.status()).toBe(422);
        expect(await res.json()).toEqual({ error: "check_failed" });
        expect((await fetchBadges(request)).exercises).toEqual([]);
    });

    test("API-RECHECK-04 with re-check on, a completion without a sheet answers 400", async ({
        request,
    }) => {
        await signInAs(request, testEmail(test.info()), { plan: "pro" });
        const res = await complete(request, IDS.pro, { headers: recheckOn });
        expect(res.status()).toBe(400);
        expect((await fetchBadges(request)).exercises).toEqual([]);
    });
});
