import { SITE } from "../../src/contract/testids";
import {
    SITE_ROUTES,
    expect,
    expectNoAxeViolations,
    selector,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, A11Y-AXE, for the site. The app's passes are in tests/web.
// Reduced motion shows every section at once instead of fading each in.

test.use({ contextOptions: { reducedMotion: "reduce" } });

const PAGES = [
    SITE_ROUTES.home,
    SITE_ROUTES.pricing,
    SITE_ROUTES.unit("formulas"),
    SITE_ROUTES.privacy,
    SITE_ROUTES.terms,
    SITE_ROUTES.cookies,
    "/nothing-here",
];

// The hero sheet is a decorative canvas behind the headline.
const exclude = [`${selector(SITE.heroSheet)} canvas`];

surface("A11Y-AXE", () => {
    test("A11Y-AXE-04 every site page, with the questions open, has no violations", async ({
        page,
    }) => {
        for (const path of PAGES) {
            await page.goto(path);
            await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
            for (const faq of await tid(page, SITE.faqItem).all()) {
                await faq.locator("summary").click();
                await expect(faq).toHaveAttribute("open", "");
            }
            await expectNoAxeViolations(page, { exclude });
        }
    });
});
