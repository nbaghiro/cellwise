import { ATTR, SITE } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    expectAppLink,
    openHome,
    SITE_ROUTES,
    STILL,
    surface,
    test,
    tid,
    unitSlugs,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-UNITPAGE. Formulas is the model unit.

const UNIT = "formulas";

// The browser logs the real 404 status of /units/not-a-unit as a console error.
test.use({ allowedErrors: [/status of 404 \(Not Found\) \S+\/units\/not-a-unit/] });

surface("SITE-UNITPAGE", () => {
    test.use(STILL);

    test("SITE-UNITPAGE-01 the unit page shows the unit, its exercises and its courses", async ({
        page,
    }) => {
        await page.goto(SITE_ROUTES.unit(UNIT));
        const root = tid(page, SITE.unitPage);
        await expect(root.getByRole("heading", { level: 1 })).toContainText("Formulas");
        await expect(root.locator("svg").first()).toBeVisible();
        const rows = tid(root, SITE.unitPageExercise);
        expect(await rows.count()).toBeGreaterThan(0);
        let minutes = 0;
        for (const row of await rows.all()) {
            await expect(row).toHaveAttribute(ATTR.format, /^[a-z-]+$/);
            const text = await row.innerText();
            const mins = /(\d+) min/.exec(text);
            expect(mins, text).not.toBeNull();
            minutes += Number(mins?.[1]);
        }
        const shown = (await root.innerText()).replace(/\s+/g, " ");
        expect(shown).toContain(`${String(minutes)} min`);
        const courses = root.locator(`a[href*="/course/"]`);
        expect(await courses.count()).toBeGreaterThan(0);
        for (const link of await courses.all()) await expectAppLink(link, /^\/course\/[a-z0-9-]+$/);
    });

    test("SITE-UNITPAGE-02 the free exercise is labelled", async ({ page }) => {
        await page.goto(SITE_ROUTES.unit(UNIT));
        const rows = tid(tid(page, SITE.unitPage), SITE.unitPageExercise);
        await expect(rows.first()).toContainText("Free");
        const count = await rows.count();
        for (let i = 1; i < count; i++) await expect(rows.nth(i)).not.toContainText("Free");
    });

    test("SITE-UNITPAGE-03 exercises and the CTA open the app", async ({ page }) => {
        await page.goto(SITE_ROUTES.unit(UNIT));
        const root = tid(page, SITE.unitPage);
        await expectAppLink(tid(root, SITE.unitPageCta), APP_ROUTES.unit(UNIT));
        for (const row of await tid(root, SITE.unitPageExercise).all()) {
            const id = await row.getAttribute(ATTR.exercise);
            expect(id).toMatch(new RegExp(`^${UNIT}/[a-z0-9-]+$`));
            const link = row.getByRole("link").first();
            await expectAppLink(link, APP_ROUTES.exercise(id ?? ""));
        }
    });

    test("SITE-UNITPAGE-04 the page is server-rendered with title, meta and JSON-LD", async ({
        request,
        baseURL,
    }) => {
        const response = await request.get(SITE_ROUTES.unit(UNIT));
        expect(response.status()).toBe(200);
        const html = await response.text();
        expect(html).toMatch(/<title>Formulas exercises · Cellwise<\/title>/);
        expect(html).toMatch(/<meta name="description" content="[^"]+"/);
        const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1] ?? "";
        expect(new URL(canonical, baseURL).pathname).toBe(SITE_ROUTES.unit(UNIT));
        expect(html).toContain(`data-testid="${SITE.unitPageExercise}"`);
        const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
        expect(ld, "JSON-LD").toBeTruthy();
        const data = JSON.parse(ld ?? "{}") as Record<string, unknown>;
        expect(data["@type"]).toBe("Course");
        expect(String(data["name"])).toContain("Formulas");
    });

    test("SITE-UNITPAGE-05 an unknown unit is the site's 404", async ({ page }) => {
        const response = await page.goto(SITE_ROUTES.unit("not-a-unit"));
        expect(response?.status()).toBe(404);
        await expect(tid(page, SITE.notFound)).toBeVisible();
    });

    test("SITE-UNITPAGE-06 every launch unit has a page", async ({ page, request }) => {
        await openHome(page);
        const slugs = await unitSlugs(page);
        expect(slugs.length).toBe(15);
        for (const slug of slugs) {
            expect((await request.get(SITE_ROUTES.unit(slug))).status(), slug).toBe(200);
        }
    });
});
