import { ATTR, BADGE, NOTFOUND, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    isPhone,
    pending,
    shellScreen,
    showsFormula,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-NOTFOUND. Also runs in web-build, against the production build.

test.describe("APP-NOTFOUND Unknown routes, units and exercises inside the app", () => {
    pending("APP-NOTFOUND");

    test("APP-NOTFOUND-01 an unknown path shows the not-found screen inside the shell", async ({
        page,
    }) => {
        await page.goto("/nothing-here");
        const root = tid(page, NOTFOUND.root);
        await expect(root).toBeVisible();
        await expect(tid(page, SHELL.topbar)).toBeVisible();
        await expect(tid(root, NOTFOUND.heading)).toHaveText("This page doesn't exist");
        if (!isPhone(page)) await expect(tid(page, SHELL.nameBox)).toHaveText("#REF!");
        if (showsFormula(page)) await expect(tid(page, SHELL.formulaText)).toHaveText("=#REF!");
        await tid(root, NOTFOUND.home).click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
    });

    test("APP-NOTFOUND-02 an unknown course, unit or exercise names what's missing", async ({
        page,
    }) => {
        pending("APP-COURSE", "APP-UNIT", "APP-EXERCISE");
        const cases = [
            [APP_ROUTES.course("not-a-course"), "not-a-course", "Library", "library"],
            [APP_ROUTES.unit("not-a-unit"), "not-a-unit", "Library", "library"],
            [APP_ROUTES.exercise("formulas/not-real"), "not-real", "Formulas", "unit"],
        ] as const;
        for (const [path, missing, parent, screen] of cases) {
            await page.goto(path);
            const root = tid(page, NOTFOUND.root);
            await expect(root, path).toBeVisible();
            await expect(tid(root, NOTFOUND.heading), path).toHaveText("This page doesn't exist");
            await expect(root, path).toContainText(missing);
            await root.getByRole("link", { name: new RegExp(parent) }).click();
            await expect(shellScreen(page), path).toHaveAttribute(ATTR.screen, screen);
        }
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit("formulas")}$`));
    });

    test("APP-NOTFOUND-03 the not-found screen is titled and served as the app", async ({
        page,
    }) => {
        const res = await page.goto("/nothing-here/at-all");
        expect(res?.status()).toBe(200);
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
        await expect(page).toHaveTitle("Not found · Cellwise");
    });

    test("APP-NOTFOUND-04 a retired exercise says so and links to its unit", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        // "Trace a formula" left Formulas for Checking formulas in the launch catalogue
        // (.docs/catalog-review.md), so its old id is retired.
        const retired = "formulas/trace-a-formula";
        await seedProgress({
            version: 1,
            started: {},
            done: {
                [retired]: {
                    finishedAt: "2026-10-12T10:00:00Z",
                    hints: 0,
                    seconds: 240,
                    firstTry: true,
                },
            },
        });
        await page.goto(APP_ROUTES.exercise(retired));
        const root = tid(page, NOTFOUND.root);
        await expect(root).toContainText(/retired/i);
        await expect(tid(root, BADGE.art)).toHaveAttribute(ATTR.state, "earned");
        await root.getByRole("link", { name: /Formulas/ }).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit("formulas")}$`));
    });
});
