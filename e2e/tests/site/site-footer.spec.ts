import type { Page } from "@playwright/test";
import { ATTR, SITE } from "../../src/contract/testids";
import {
    APP_ORIGIN,
    APP_ROUTES,
    expect,
    expectAppLink,
    item,
    linkUrl,
    openHome,
    SITE_ROUTES,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-FOOTER.

const COLUMNS = [
    ["product", "Product"],
    ["courses", "Courses"],
    ["learn", "Learn"],
    ["teams", "Teams"],
    ["company", "Company"],
] as const;

const column = (page: Page, value: (typeof COLUMNS)[number][0]) =>
    item(tid(page, SITE.footer), SITE.footerColumn, ATTR.value, value);

surface("SITE-FOOTER", () => {
    test.use(STILL);

    test("SITE-FOOTER-01 the footer has the brand, five columns and the notices", async ({
        page,
    }) => {
        await openHome(page);
        const footer = tid(page, SITE.footer);
        await expect(tid(footer, SITE.brand)).toContainText("Cellwise");
        await expect(footer).toContainText(
            "Short Excel exercises in a real sheet, checked on the result.",
        );
        const columns = tid(footer, SITE.footerColumn);
        await expect(columns).toHaveCount(COLUMNS.length);
        for (const [value, heading] of COLUMNS) {
            const text = (await column(page, value).innerText()).trim();
            expect(text.split("\n")[0]?.trim()).toBe(heading);
        }
        await expect(tid(footer, SITE.copyright)).toHaveText("© 2026 GalleoApp, Inc.");
        await expect(tid(footer, SITE.disclaimer)).toHaveText(
            "Cellwise is practice for Microsoft Excel. It isn't made by or affiliated with Microsoft.",
        );
    });

    test("SITE-FOOTER-02 the Courses column links each launch course to the app", async ({
        page,
    }) => {
        await openHome(page);
        const links = tid(column(page, "courses"), SITE.footerLink);
        expect(await links.count()).toBeGreaterThan(0);
        const ids: string[] = [];
        for (const link of await links.all()) {
            const url = await expectAppLink(link, /^\/course\/[a-z0-9-]+$/);
            ids.push(url.pathname.replace("/course/", ""));
        }
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids).toContain("starter");
    });

    test("SITE-FOOTER-03 every footer link resolves", async ({ page, request }) => {
        await openHome(page);
        const footer = tid(page, SITE.footer);
        const site = new URL(page.url()).origin;
        for (const link of await footer.getByRole("link").all()) {
            const url = await linkUrl(link);
            const name = (await link.innerText()).trim();
            if (url.origin === APP_ORIGIN) continue;
            expect(url.origin, name).toBe(site);
            if (url.hash && url.pathname === "/") {
                await expect(page.locator(url.hash), name).toHaveCount(1);
            } else {
                expect((await request.get(url.href)).status(), name).toBe(200);
            }
        }
        const company = column(page, "company");
        for (const [name, path] of [
            ["Privacy", SITE_ROUTES.privacy],
            ["Terms", SITE_ROUTES.terms],
            ["Cookies", SITE_ROUTES.cookies],
        ] as const) {
            const url = await linkUrl(footer.getByRole("link", { name, exact: true }));
            expect(url.pathname, name).toBe(path);
        }
        for (const name of ["About", "Contact"]) {
            const link = company.getByRole("link", { name, exact: true });
            if ((await link.count()) > 0) expect((await linkUrl(link)).origin, name).toBe(site);
        }
    });

    test("SITE-FOOTER-04 Learn links open the app reference and badges", async ({ page }) => {
        await openHome(page);
        const learn = column(page, "learn");
        await expectAppLink(
            learn.getByRole("link", { name: "Function reference" }),
            /^\/reference/,
        );
        await expectAppLink(
            learn.getByRole("link", { name: "Keyboard shortcuts" }),
            /^\/reference/,
        );
        await expectAppLink(learn.getByRole("link", { name: "Badges" }), APP_ROUTES.badges);
    });
});
