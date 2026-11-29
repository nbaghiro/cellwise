import { ATTR, SITE } from "../../src/contract/testids";
import {
    APP_ROUTES,
    box,
    expect,
    expectAppLink,
    expectClearOfNav,
    isPhone,
    item,
    openHome,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-NAV.

const LINKS = [
    ["features", "How it works"],
    ["units", "Exercises"],
    ["pricing", "Pricing"],
] as const;

const WHITE = "rgb(255, 255, 255)";
const GREEN = "rgb(31, 77, 58)";
const INK = "rgb(22, 36, 28)";

surface("SITE-NAV", () => {
    test.use(STILL);

    test("SITE-NAV-01 the nav shows the brand, section links, Log in and Start", async ({
        page,
    }) => {
        await openHome(page);
        const nav = tid(page, SITE.nav);
        await expect(tid(nav, SITE.brand)).toContainText("Cellwise");
        await expect(tid(nav, SITE.brand).locator("svg")).toBeVisible();
        if (isPhone(page)) await tid(nav, SITE.menuToggle).click();
        for (const [value, label] of LINKS) {
            await expect(item(nav, SITE.navLink, ATTR.value, value)).toHaveText(label);
            await expect(item(nav, SITE.navLink, ATTR.value, value)).toBeVisible();
        }
        await expect(tid(nav, SITE.logIn)).toHaveText("Log in");
        await expect(tid(nav, SITE.start)).toHaveText("Start for free");
    });

    test("SITE-NAV-02 each link scrolls to its section, clear of the sticky nav", async ({
        page,
    }) => {
        await openHome(page);
        const nav = tid(page, SITE.nav);
        for (const [value] of LINKS) {
            if (isPhone(page)) await tid(nav, SITE.menuToggle).click();
            await item(nav, SITE.navLink, ATTR.value, value).click();
            await expect(page).toHaveURL(new RegExp(`#${value}$`));
            const heading = page.locator(`#${value}`).getByRole("heading", { level: 2 }).first();
            await expectClearOfNav(page, heading);
            await expect(nav).toBeInViewport();
        }
    });

    test("SITE-NAV-03 scrolling 10px gives the nav its border", async ({ page }) => {
        await openHome(page);
        const nav = tid(page, SITE.nav);
        const border = () => nav.evaluate((el) => getComputedStyle(el).borderBottomColor);
        expect(await border()).toBe("rgba(0, 0, 0, 0)");
        await page.mouse.wheel(0, 10);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(10);
        await expect.poll(border).not.toBe("rgba(0, 0, 0, 0)");
    });

    test("SITE-NAV-04 Log in and Start for free open the app's sign-in and sign-up", async ({
        page,
    }) => {
        await openHome(page);
        const nav = tid(page, SITE.nav);
        await expectAppLink(tid(nav, SITE.logIn), APP_ROUTES.signIn);
        await expectAppLink(tid(nav, SITE.start), APP_ROUTES.signUp);
    });

    test("SITE-NAV-05 on a phone the links fold into a menu that closes on Escape and a link", async ({
        page,
    }) => {
        test.skip(!isPhone(page), "Phone width only");
        await openHome(page);
        const nav = tid(page, SITE.nav);
        const toggle = tid(nav, SITE.menuToggle);
        const first = item(nav, SITE.navLink, ATTR.value, "features");
        await expect(toggle).toBeVisible();
        await expect(first).toBeHidden();
        await expect(toggle).toHaveAttribute("aria-expanded", "false");

        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        for (const [value] of LINKS)
            await expect(item(nav, SITE.navLink, ATTR.value, value)).toBeVisible();
        // Focus isn't trapped: Tab from the last control in the nav moves on into the page.
        await nav.evaluate((el) => {
            const focusable = el.querySelectorAll<HTMLElement>("a[href], button");
            [...focusable]
                .filter((node) => node.offsetParent !== null)
                .at(-1)
                ?.focus();
        });
        await page.keyboard.press("Tab");
        expect(
            await page.evaluate(
                (id) => document.activeElement?.closest(`[data-testid="${id}"]`) === null,
                SITE.nav,
            ),
        ).toBe(true);

        await toggle.focus();
        await page.keyboard.press("Escape");
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await expect(first).toBeHidden();

        await toggle.click();
        await item(nav, SITE.navLink, ATTR.value, "pricing").click();
        await expect(page).toHaveURL(/#pricing$/);
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await expect(item(nav, SITE.navLink, ATTR.value, "pricing")).toBeHidden();
    });

    test("SITE-NAV-06 the nav is inverted over the band, then dark on paper", async ({ page }) => {
        await openHome(page);
        const nav = tid(page, SITE.nav);
        const brand = tid(nav, SITE.brand);
        const colours = () =>
            nav.evaluate((el, id) => {
                const brandEl = el.querySelector(`[data-testid="${id}"]`);
                return {
                    background: getComputedStyle(el).backgroundColor,
                    brand: brandEl ? getComputedStyle(brandEl).color : "",
                };
            }, SITE.brand);
        await expect(brand).toBeVisible();
        expect(await colours()).toEqual({ background: GREEN, brand: WHITE });

        const hero = await box(tid(page, SITE.hero));
        await page.evaluate((y) => {
            scrollTo(0, y);
        }, hero.y + hero.height);
        await expect.poll(async () => (await colours()).brand).toBe(INK);
        expect((await colours()).background).not.toBe(GREEN);
    });
});
