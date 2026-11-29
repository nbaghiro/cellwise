import { ATTR, BADGE, GRID, PLAYER, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    edgeContrast,
    emptyProgress,
    expect,
    IDS,
    isPhone,
    lowContrast,
    outline,
    personaProgress,
    selector,
    authForm,
    signIn,
    signOutContext,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, A11Y-CONTRAST. The site's green band and nav (-02, -05) are in
// tests/site. Badge art carries its own unit colours, so its text is measured as shapes in -04.

const SCREENS = [
    APP_ROUTES.library,
    APP_ROUTES.course(IDS.starterCourse),
    APP_ROUTES.unit(IDS.unit),
    APP_ROUTES.exercise(IDS.firstOfUnit),
    APP_ROUTES.badges,
    APP_ROUTES.reference,
    APP_ROUTES.profile,
    APP_ROUTES.signIn,
    "/nothing-here",
];

surface("A11Y-CONTRAST", () => {
    test("A11Y-CONTRAST-01 every text node on app screens meets 4.5:1", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(personaProgress("midway", await outline(page.request)));
        for (const path of SCREENS) {
            await page.goto(path);
            await expect(tid(page, SHELL.screen)).toBeVisible();
            expect(await lowContrast(page, { skip: selector(BADGE.art) }), path).toEqual([]);
        }
    });

    test("A11Y-CONTRAST-03 focus rings, the cell cursor and form borders meet 3:1", async ({
        page,
    }) => {
        test.skip(isPhone(page), "Focus rings are reached with a keyboard");
        await page.goto(APP_ROUTES.library);
        for (const id of [SHELL.skipLink, SHELL.brand, SHELL.accountButton]) {
            const target = tid(page, id);
            await target.focus();
            await page.keyboard.press("Shift+Tab");
            await page.keyboard.press("Tab");
            await expect(target).toBeFocused();
            expect(await edgeContrast(target, "outlineColor"), id).toBeGreaterThanOrEqual(3);
        }

        await page.goto(APP_ROUTES.exercise(IDS.firstOfUnit));
        const cursor = tid(tid(page, PLAYER.stage), GRID.cursor);
        await expect(cursor).toBeVisible();
        expect(await edgeContrast(cursor, "borderTopColor"), "cell cursor").toBeGreaterThanOrEqual(
            3,
        );

        await signOutContext(page);
        await page.goto(APP_ROUTES.signIn);
        const email = authForm(page).email;
        expect(await edgeContrast(email, "borderTopColor"), "email field").toBeGreaterThanOrEqual(
            3,
        );
        await signIn(page, test.info());
        await page.goto(APP_ROUTES.profile);
        const name = tid(page, SETTINGS.name);
        expect(await edgeContrast(name, "borderTopColor"), "name field").toBeGreaterThanOrEqual(3);
    });

    test("A11Y-CONTRAST-04 not-yet badges and muted labels keep 3:1 shapes", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.badges);
        const notYet = page.locator(`${selector(BADGE.art)}[${ATTR.state}="not-yet"]`);
        await expect(notYet.first()).toBeVisible();
        const count = Math.min(await notYet.count(), 12);
        for (let i = 0; i < count; i++) {
            const shape = notYet.nth(i).locator("[stroke]:not([stroke='none'])").first();
            expect(
                await edgeContrast(shape, "stroke"),
                `not-yet badge ${String(i)}`,
            ).toBeGreaterThanOrEqual(3);
        }
        expect(await lowContrast(page, { skip: selector(BADGE.art) })).toEqual([]);
    });
});
