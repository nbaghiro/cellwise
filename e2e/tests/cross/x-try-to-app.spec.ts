import { ATTR, DONE, PLAYER, SITE } from "../../src/contract/testids";
import { URLS } from "../../urls";
import {
    emptyProgress,
    expect,
    pending,
    SheetGrid,
    shellScreen,
    SITE_ROUTES,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import { STILL } from "../site/site";

// Ids from .docs/e2e-surfaces.md, X-TRY-TO-APP.

surface("X-TRY-TO-APP", () => {
    test.use(STILL);

    test("X-TRY-TO-APP-01 Keep going opens the same exercise, which earns the badge there", async ({
        page,
        seedProgress,
    }) => {
        pending("SITE-TRY", "APP-EXERCISE", "APP-DONE", "CONTENT-FORMULAS");
        await seedProgress(emptyProgress());
        await page.goto(new URL(SITE_ROUTES.home, URLS.site).href);
        const tryIt = new SheetGrid(tid(page, SITE.try));
        await tryIt.root.scrollIntoViewIfNeeded();
        await tryIt.enter("D2", "=B2*C2");
        await expect(tid(page, SITE.tryStatus)).toContainText("Right: $54.00.");

        await tid(page, SITE.tryContinue).click();
        await expect(page).toHaveURL(new RegExp(`^${URLS.web}/exercise/formulas/[a-z0-9-]+$`));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "exercise");
        await expect(tid(page, PLAYER.title)).toHaveText("Subtotal for one row");
        const id = new URL(page.url()).pathname.replace("/exercise/", "");

        // The try-it saved nothing, so the app starts the exercise fresh.
        const sheet = new SheetGrid(tid(page, PLAYER.stage));
        await sheet.expectValue("D2", "");
        await sheet.select("D2");
        await sheet.type("=");
        await sheet.cell("B2").click();
        await sheet.type("*");
        await sheet.cell("C2").click();
        await sheet.commit();
        await sheet.expectValue("D2", "$54.00");
        // A one-step exercise may pass live; otherwise Check submits it.
        const check = tid(page, PLAYER.primary).filter({ hasText: /^Check$/ });
        if ((await check.count()) > 0) await check.click();
        await expect(tid(page, DONE.root)).toBeVisible();
        await expect(tid(page, DONE.badge)).toBeVisible();
        const progress = await page.evaluate((key) => localStorage.getItem(key), STORAGE.progress);
        expect(
            Object.keys((JSON.parse(progress ?? "{}") as { done?: object }).done ?? {}),
        ).toContain(id);
    });
});
