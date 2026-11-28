import { ATTR, NOTFOUND, SHELL } from "../../src/contract/testids";
import {
    expect,
    isPhone,
    notWritten,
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

    test("APP-NOTFOUND-02 an unknown course, unit or exercise names what's missing", () => {
        pending("APP-COURSE", "APP-UNIT", "APP-EXERCISE");
        notWritten();
    });

    test("APP-NOTFOUND-03 the not-found screen is titled and served as the app", async ({
        page,
    }) => {
        const res = await page.goto("/nothing-here/at-all");
        expect(res?.status()).toBe(200);
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
        await expect(page).toHaveTitle("Not found · Cellwise");
    });

    test("APP-NOTFOUND-04 a retired exercise says so and links to its unit", () => {
        pending("CONTENT-CATALOG");
        notWritten();
    });
});
