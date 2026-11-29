import { ATTR, PLAYER } from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    pending,
    railTab,
    screenHeading,
    shellScreen,
    signOutContext,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-ROUTES. Also runs in web-build, against the production build.

const UNIT = "formulas";
const EXERCISE = "formulas/lock-it-with-dollar";

// Every route in apps/web/src/app.tsx, with its screen and title.
const PATHS: readonly [path: string, screen: string, title: string][] = [
    [APP_ROUTES.library, "library", "Library · Cellwise"],
    [APP_ROUTES.course("starter"), "course", "Course · Cellwise"],
    [APP_ROUTES.unit(UNIT), "unit", "Unit · Cellwise"],
    [APP_ROUTES.exercise(EXERCISE), "exercise", ""],
    [APP_ROUTES.badges, "badges", "Badges · Cellwise"],
    [APP_ROUTES.reference, "reference", "Reference · Cellwise"],
    [APP_ROUTES.referenceFn("SUMIFS"), "reference", "Reference · Cellwise"],
    [APP_ROUTES.profile, "profile", "Profile · Cellwise"],
    [APP_ROUTES.billing, "billing", "Billing · Cellwise"],
    [APP_ROUTES.publicProfile("ada"), "public-profile", "Profile · Cellwise"],
    ["/no-such-screen", "not-found", "Not found · Cellwise"],
];

interface Marked {
    cellwiseMarker?: string;
}

test.describe("APP-ROUTES Client routes, deep links, history and the title per screen", () => {
    pending("APP-ROUTES");
    // /u/ada has no public profile, so the profile request answers 404 and the page says not found.
    test.use({ allowedErrors: [/status of 404 \(Not Found\) \S+\/api\/v1\/profiles\/ada\b/] });

    test("APP-ROUTES-01 every path opens its screen directly", async ({ page }) => {
        for (const [path, id] of PATHS) {
            const res = await page.goto(path);
            expect(res?.status(), path).toBe(200);
            await expect(shellScreen(page), path).toHaveAttribute(ATTR.screen, id);
        }
    });

    test("APP-ROUTES-02 moves happen without a page load, and Back and Forward walk them", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        await page.evaluate(() => {
            (window as Marked).cellwiseMarker = "same page";
        });
        const marker = () => page.evaluate(() => (window as Marked).cellwiseMarker);
        await railTab(page, "badges").click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "badges");
        await railTab(page, "reference").click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "reference");
        expect(await marker()).toBe("same page");
        await page.goBack();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "badges");
        await page.goBack();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
        await page.goForward();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "badges");
        expect(await marker()).toBe("same page");
    });

    test("APP-ROUTES-03 a reload keeps the screen", async ({ page }) => {
        await page.goto(APP_ROUTES.unit(UNIT));
        await page.reload();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(UNIT)}$`));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
    });

    test("APP-ROUTES-04 each screen sets its title", async ({ page }) => {
        for (const [path, , title] of PATHS) {
            if (!title) continue;
            await page.goto(path);
            await expect(page, path).toHaveTitle(title);
        }
        await signOutContext(page);
        await page.goto(APP_ROUTES.signIn);
        await expect(page).toHaveTitle("Sign in · Cellwise");
    });

    test("APP-ROUTES-05 a new screen starts at the top with focus on its heading", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        // A spacer inside the screen container outlives the screen change, so both screens are
        // taller than the window and the reset is real rather than a short page clamping to 0.
        const scrolled = await shellScreen(page).evaluate((main) => {
            const spacer = document.createElement("div");
            spacer.style.height = "4000px";
            main.append(spacer);
            main.scrollTop = main.scrollHeight;
            window.scrollTo(0, document.documentElement.scrollHeight);
            return main.scrollTop + window.scrollY;
        });
        expect(scrolled).toBeGreaterThan(0);
        await railTab(page, "badges").click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "badges");
        await expect(screenHeading(page)).toBeFocused();
        const positions = await shellScreen(page).evaluate((main) => [main.scrollTop, scrollY]);
        expect(positions).toEqual([0, 0]);
    });

    test("APP-ROUTES-06 an exercise link opens straight away, closing to its unit", async ({
        page,
    }) => {
        pending("APP-EXERCISE");
        await page.goto(APP_ROUTES.exercise(EXERCISE));
        await expect(tid(page, PLAYER.root)).toBeVisible();
        await tid(page, PLAYER.close).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(UNIT)}$`));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
    });

    test("APP-ROUTES-07 trailing slashes and upper-case slugs resolve to the canonical path", async ({
        page,
    }) => {
        await page.goto("/unit/Formulas/");
        await expect(page).toHaveURL(/\/unit\/formulas$/);
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
        await page.goto("/badges/");
        await expect(page).toHaveURL(/\/badges$/);
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "badges");
    });

    test("APP-ROUTES-08 an exercise is titled with its own name", async ({ page }) => {
        pending("APP-EXERCISE");
        await page.goto(APP_ROUTES.exercise(EXERCISE));
        await expect(page).toHaveTitle(/ · Cellwise$/);
        expect(await page.title()).not.toBe("Exercise · Cellwise");
    });

    test("APP-ROUTES-09 the web app's server proxies /health to the API", async ({ request }) => {
        const res = await request.get("/health");
        expect(res.status()).toBe(200);
        expect(await res.json()).toEqual({ ok: true, db: expect.stringMatching(/^(up|skipped)$/) });
    });
});
