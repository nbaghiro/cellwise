import type { Browser, Page } from "@playwright/test";
import { ACCOUNT, ATTR, BADGE, NOTFOUND, PROFILE, SETTINGS } from "../../src/contract/testids";
import {
    API_ROUTES,
    APP_ROUTES,
    complete,
    expect,
    FIXED_NOW,
    IDS,
    selector,
    signIn,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-PUBLIC. Public pages are checked from a second, signed-out
// browser context.

async function visitor(browser: Browser): Promise<Page> {
    const baseURL = test.info().project.use.baseURL;
    const context = await browser.newContext(baseURL ? { baseURL } : {});
    const page = await context.newPage();
    await page.clock.install({ time: FIXED_NOW });
    return page;
}

const handleFor = (tag: string) => `${tag}-${test.info().project.name}`;

surface("ACCT-PUBLIC", () => {
    // A handle with no public profile answers 404, which the browser logs; the page says not found.
    test.use({ allowedErrors: [/status of 404 \(Not Found\) \S+\/api\/v1\/profiles\//] });

    test("ACCT-PUBLIC-01 the profile's link shows name and badges to a visitor", async ({
        page,
        browser,
    }) => {
        const handle = handleFor("public-on");
        await signIn(page, test.info(), { name: "Ada Lovelace", handle });
        expect((await complete(page.request, IDS.firstOfUnit)).status()).toBe(201);

        await page.goto(APP_ROUTES.profile);
        const share = tid(page, PROFILE.shareLink);
        await expect(share).toContainText(APP_ROUTES.publicProfile(handle));

        const guest = await visitor(browser);
        await guest.goto(APP_ROUTES.publicProfile(handle));
        const root = tid(guest, ACCOUNT.publicProfile);
        await expect(root).toBeVisible();
        await expect(root.getByRole("heading", { level: 1 })).toHaveText("Ada Lovelace");
        const earned = `${selector(BADGE.art, ATTR.badge, "exercise")}[${ATTR.state}="earned"]`;
        // The one finished exercise, which the profile shows both pinned and under recent badges.
        await expect(root.locator(earned).first()).toBeVisible();
        const names = await root
            .locator(earned)
            .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("aria-label")));
        expect(new Set(names).size).toBe(1);
        await guest.context().close();
    });

    test("ACCT-PUBLIC-02 with the public profile off, the link shows not found", async ({
        page,
        browser,
    }) => {
        const handle = handleFor("public-off");
        await signIn(page, test.info(), { handle });
        const off = await page.request.patch(API_ROUTES.me, { data: { handle: null } });
        expect(off.status()).toBe(200);
        const guest = await visitor(browser);
        await guest.goto(APP_ROUTES.publicProfile(handle));
        await expect(tid(guest, NOTFOUND.root)).toBeVisible();
        await expect(tid(guest, ACCOUNT.publicProfile)).toHaveCount(0);
        await guest.context().close();
    });

    test("ACCT-PUBLIC-03 the public page shows no email, answers or settings", async ({
        page,
        browser,
    }) => {
        const handle = handleFor("public-private");
        const user = await signIn(page, test.info(), { handle });
        const answer = "=B2*C2+0.5";
        const res = await complete(page.request, IDS.firstOfUnit, { sheet: { D2: answer } });
        expect(res.status()).toBe(201);

        const guest = await visitor(browser);
        await guest.goto(APP_ROUTES.publicProfile(handle));
        const root = tid(guest, ACCOUNT.publicProfile);
        await expect(root).toBeVisible();
        const html = await guest.content();
        expect(html).not.toContain(user.email);
        expect(html).not.toContain(answer);
        await expect(tid(guest, SETTINGS.root)).toHaveCount(0);
        await expect(guest.getByRole("textbox")).toHaveCount(0);
        await guest.context().close();
    });

    test("ACCT-PUBLIC-04 an unknown handle shows not found", async ({ page }) => {
        await page.goto(APP_ROUTES.publicProfile("nobody-has-this-handle"));
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
    });
});
