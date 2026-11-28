import { ATTR, BADGE, COURSE, NOTFOUND } from "../../src/contract/testids";
import {
    APP_ROUTES,
    emptyProgress,
    expect,
    item,
    screenHeading,
    shellScreen,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Locator } from "@playwright/test";
import { readOutline, seedPersona, STARTER } from "./app-support";

// Ids from .docs/e2e-surfaces.md, APP-COURSE. Reference: simple/simple.js initCourse.

const art = (scope: Locator) => tid(scope, BADGE.art).first();

/** How full the progress bar is, from 0 to 1. */
const filled = (bar: Locator) =>
    bar.evaluate((el) => {
        const now = el.getAttribute("aria-valuenow");
        const max = el.getAttribute("aria-valuemax");
        if (now !== null) return Number(now) / Number(max ?? 100);
        const fill = el.firstElementChild;
        const width = el.getBoundingClientRect().width;
        return fill && width ? fill.getBoundingClientRect().width / width : 0;
    });

surface("APP-COURSE", () => {
    test("APP-COURSE-01 fresh, the starter course explains the course badge", async ({
        page,
        seedProgress,
    }) => {
        const catalog = await readOutline(page);
        const total = catalog.units
            .filter((u) => u.slug === "grid-basics" || u.slug === "formatting")
            .reduce((sum, u) => sum + u.exercises.length, 0);
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.course(STARTER.id));
        const root = tid(page, COURSE.root);
        await expect(tid(root, COURSE.back)).toHaveText("Library");
        await expect(art(tid(root, COURSE.badge))).toHaveAttribute(ATTR.size, "88");
        await expect(art(tid(root, COURSE.badge))).toHaveAttribute(ATTR.badge, "course");
        await expect(root).toContainText("Course");
        await expect(screenHeading(page)).toHaveText(STARTER.name);
        await expect(tid(root, COURSE.status)).toHaveText(
            `Finish all ${String(total)} exercises in these 2 units to earn the course badge. ` +
                "Do them in any order; you have 0 so far.",
        );
        await expect(tid(root, COURSE.count)).toHaveText(`0/${String(total)}`);
        expect(await filled(tid(root, COURSE.bar))).toBe(0);
    });

    test("APP-COURSE-02 each unit row has its badge, count, blurb, row and Open unit", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.course(STARTER.id));
        const rows = tid(page, COURSE.unit);
        await expect(rows).toHaveCount(2);
        for (const [i, name] of STARTER.units.entries()) {
            const row = rows.nth(i);
            await expect(row.getByRole("heading")).toHaveText(name);
            await expect(
                row.locator(`[data-testid="${BADGE.art}"][${ATTR.badge}="unit"]`),
            ).toHaveCount(1);
            await expect(tid(row, COURSE.unitCount)).toHaveText(/^\d+\/\d+$/);
            await expect(row.locator("p").first()).not.toBeEmpty();
            await expect(tid(row, BADGE.row)).toBeVisible();
            await expect(tid(row, COURSE.unitOpen)).toHaveText("Open unit");
        }
    });

    test("APP-COURSE-03 Open unit opens the unit page", async ({ page }) => {
        await page.goto(APP_ROUTES.course(STARTER.id));
        const row = tid(page, COURSE.unit).first();
        const slug = (await row.getAttribute(ATTR.unit)) ?? "";
        await tid(row, COURSE.unitOpen).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(slug)}$`));
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "unit");
    });

    test("APP-COURSE-04 midway, the count and bar follow earned badges", async ({
        page,
        seedProgress,
    }) => {
        const catalog = await seedPersona(page, seedProgress, "midway");
        const [first, second] = catalog.units;
        const earned = (first?.exercises.length ?? 0) + 3;
        const total = (first?.exercises.length ?? 0) + (second?.exercises.length ?? 0);
        await page.goto(APP_ROUTES.course(STARTER.id));
        await expect(tid(page, COURSE.count)).toHaveText(`${String(earned)}/${String(total)}`);
        expect(await filled(tid(page, COURSE.bar))).toBeCloseTo(earned / total, 1);
        const row = item(page, COURSE.unit, ATTR.unit, first?.slug ?? "");
        await expect(art(row)).toHaveAttribute(ATTR.state, "earned");
        await expect(tid(row, COURSE.unitCount)).toHaveText(
            `${String(first?.exercises.length)}/${String(first?.exercises.length)}`,
        );
    });

    test("APP-COURSE-05 complete, the course badge is earned", async ({ page, seedProgress }) => {
        await seedPersona(page, seedProgress, "complete");
        await page.goto(APP_ROUTES.course(STARTER.id));
        await expect(tid(page, COURSE.status)).toHaveText(
            "Course badge earned. You finished every exercise in these units.",
        );
        await expect(art(tid(page, COURSE.badge))).toHaveAttribute(ATTR.state, "earned");
    });

    test("APP-COURSE-06 an unknown course shows the not-found screen", async ({ page }) => {
        await page.goto(APP_ROUTES.course("not-a-course"));
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
    });

    test("APP-COURSE-07 Back opens Library", async ({ page }) => {
        await page.goto(APP_ROUTES.course(STARTER.id));
        await tid(page, COURSE.back).click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
    });
});
