import {
    ATTR,
    BILLING,
    COURSE,
    EXTABLE,
    LIBRARY,
    PLAYER,
    REFERENCE,
} from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    catalog,
    expect,
    IDS,
    item,
    SheetGrid,
    pending,
    signIn,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Catalog } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, BILL-GATE. The free tier is the Excel starter course plus the
// first exercise of every unit.

const exercisesOf = (cat: Catalog, slug: string) =>
    cat.units.find((u) => u.slug === slug)?.exercises.map((e) => e.id) ?? [];

surface("BILL-GATE", () => {
    test("BILL-GATE-01 on Free, every starter exercise is open", async ({ page }) => {
        pending("CONTENT-CATALOG");
        await signIn(page, test.info(), { plan: "free" });
        const cat = await catalog(page.request);
        const starter = cat.courses.find((c) => c.id === IDS.starterCourse);
        expect(starter?.units.length).toBeGreaterThan(0);
        for (const slug of starter?.units ?? []) {
            expect(exercisesOf(cat, slug).length, slug).toBeGreaterThan(0);
            await page.goto(APP_ROUTES.unit(slug));
            await expect(tid(page, EXTABLE.row)).toHaveCount(exercisesOf(cat, slug).length);
            await expect(tid(page, BILLING.lock), slug).toHaveCount(0);
        }
    });

    test("BILL-GATE-02 on Free, other units open their first exercise and lock the rest", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "free" });
        const ids = exercisesOf(await catalog(page.request), IDS.unit);
        await page.goto(APP_ROUTES.unit(IDS.unit));
        await expect(tid(page, EXTABLE.row)).toHaveCount(ids.length);
        const [first, ...rest] = ids;
        const firstRow = item(page, EXTABLE.row, ATTR.exercise, first ?? "");
        await expect(tid(firstRow, BILLING.lock)).toHaveCount(0);
        for (const id of rest) {
            const lock = tid(item(page, EXTABLE.row, ATTR.exercise, id), BILLING.lock);
            await expect(lock, id).toBeVisible();
            await expect(lock, id).toContainText("Pro");
        }
    });

    test("BILL-GATE-03 on Free, a locked exercise opens the upgrade dialog", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.unit(IDS.unit));
        await item(page, BILLING.lock, ATTR.exercise, IDS.pro).click();
        const dialog = tid(page, BILLING.upgradeDialog);
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAttribute("role", "dialog");
        await expect(dialog).toContainText(/All units and courses/);
        await expect(tid(dialog, BILLING.startTrial)).toHaveText(/Try Pro free for 14 days/);
        await expect(tid(dialog, BILLING.checkout)).toHaveText(/Upgrade/);
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(IDS.unit)}$`));
    });

    test("BILL-GATE-04 on Free, a locked exercise URL shows it read-only", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free" });
        const completions: string[] = [];
        page.on("request", (req) => {
            if (req.url().endsWith(API_ROUTES.completions)) completions.push(req.url());
        });
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await expect(tid(page, PLAYER.task)).toBeVisible();
        await expect(tid(page, PLAYER.upgrade)).toBeVisible();
        const grid = new SheetGrid(tid(page, PLAYER.stage));
        await grid.ready();
        const before = await grid.value("D2");
        await grid.cell("D2").click();
        await page.keyboard.type("=B2*C2");
        await page.keyboard.press("Enter");
        await grid.expectValue("D2", before);
        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.primary)).toHaveCount(0);
        expect(completions).toEqual([]);
    });

    test("BILL-GATE-05 on Free, the API refuses a locked exercise", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free" });
        const res = await page.request.get(API_ROUTES.exercise(IDS.pro));
        expect(res.status()).toBe(403);
        expect(await res.json()).toEqual({ error: "plan_required" });
    });

    test("BILL-GATE-06 on Pro, nothing is locked", async ({ page }) => {
        await signIn(page, test.info(), { plan: "pro" });
        const cat = await catalog(page.request);
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, LIBRARY.unitCard).first()).toBeVisible();
        await expect(tid(page, BILLING.lock)).toHaveCount(0);
        for (const unit of cat.units) {
            await page.goto(APP_ROUTES.unit(unit.slug));
            await expect(tid(page, EXTABLE.row)).toHaveCount(unit.exercises.length);
            await expect(tid(page, BILLING.lock), unit.slug).toHaveCount(0);
        }
    });

    test("BILL-GATE-07 a new account before any plan counts as Free", async ({ page }) => {
        const ids = exercisesOf(await catalog(page.request), IDS.unit);
        await page.goto(APP_ROUTES.unit(IDS.unit));
        await expect(
            tid(item(page, EXTABLE.row, ATTR.exercise, ids[0] ?? ""), BILLING.lock),
        ).toHaveCount(0);
        await expect(item(page, BILLING.lock, ATTR.exercise, IDS.pro)).toBeVisible();
        await expect(tid(page, BILLING.lock)).toHaveCount(ids.length - 1);
    });

    test("BILL-GATE-08 on Free, library and unit counts still include every exercise", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "free" });
        const cat = await catalog(page.request);
        const total = exercisesOf(cat, IDS.unit).length;
        await page.goto(APP_ROUTES.library);
        const card = item(page, LIBRARY.unitCard, ATTR.unit, IDS.unit);
        await expect(tid(card, LIBRARY.unitCount)).toContainText(
            new RegExp(`\\b${String(total)}\\b`),
        );
        const all = cat.units.reduce((sum, u) => sum + u.exercises.length, 0);
        await expect(tid(page, LIBRARY.summary)).toContainText(new RegExp(`\\b${String(all)}\\b`));
    });

    test("BILL-GATE-09 on Free, a course with Pro exercises shows its badge as reachable with Pro", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.course(IDS.proCourse));
        const badge = tid(page, COURSE.badge);
        await expect(badge).toBeVisible();
        await expect(badge).not.toHaveAttribute(ATTR.state, "earned");
        await expect(tid(page, COURSE.status)).toContainText(/with Pro/i);
    });

    test("BILL-GATE-10 on Free, the function reference is fully open", async ({ page }) => {
        await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.referenceFn(IDS.fn));
        await expect(tid(page, REFERENCE.detail)).toBeVisible();
        await expect(tid(page, REFERENCE.name)).toHaveText(IDS.fn);
        await new SheetGrid(tid(page, REFERENCE.sheet)).ready();
        await expect(tid(page, BILLING.lock)).toHaveCount(0);
        await expect(tid(page, BILLING.upgradeDialog)).toHaveCount(0);
    });

    test("BILL-GATE-12 the body comes from the API on Pro, and only the preview on Free", async ({
        page,
    }) => {
        const asked: string[] = [];
        page.on("request", (req) => {
            const path = new URL(req.url()).pathname;
            if (path.startsWith(API_ROUTES.exercise(""))) asked.push(path);
        });
        const full = API_ROUTES.exercise(IDS.pro);
        const preview = `${full}/preview`;

        await signIn(page, test.info(), { plan: "pro" });
        const body = page.waitForResponse((res) => new URL(res.url()).pathname === full);
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        expect((await body).status()).toBe(200);
        await expect(tid(page, PLAYER.stage)).toBeVisible();
        await expect(tid(page, PLAYER.readOnly)).toHaveCount(0);
        expect(asked).toEqual([full]);

        asked.length = 0;
        await signIn(page, test.info(), { plan: "free", reset: false });
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await expect(tid(page, PLAYER.readOnly)).toBeVisible();
        expect(asked).toEqual([preview]);
        // Only the preview's step has a task or a sheet: the rest are titles.
        await expect(tid(page, PLAYER.task)).toHaveCount(1);
    });
});
