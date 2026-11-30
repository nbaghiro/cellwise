import {
    ATTR,
    BADGE,
    BADGES,
    COURSE,
    DONE,
    EXTABLE,
    LIBRARY,
    UNIT,
} from "../../src/contract/testids";
import {
    APP_ROUTES,
    badgeDate,
    DATE_LOCALE,
    doneWith,
    emptyProgress,
    expect,
    finishLock,
    item,
    LOCK,
    openExercise,
    seedPersona,
    STARTER,
    surface,
    test,
    tid,
    pending,
} from "../../src/support";
import type { Locator } from "@playwright/test";

// Ids from .docs/e2e-surfaces.md, APP-POSTMARK. Reference: data.js badge() and .scratchpad/badges.

// Lock it with $ is a Pro exercise: see proWhenGated.
test.use({ pro: true });

test.use({ locale: DATE_LOCALE });

/** What a badge's SVG draws, outside its defs: waves are paths, rings and frames are shapes. */
const drawing = (art: Locator) =>
    art.evaluate((el) => {
        const svg = el.querySelector("svg");
        const outside = (tag: string) =>
            [...(svg?.querySelectorAll(tag) ?? [])].filter((n) => !n.closest("defs")).length;
        const circles = [...(svg?.querySelectorAll("circle") ?? [])];
        return {
            paths: outside("path"),
            circles: circles.length,
            dashed: circles.some((c) => {
                const dash =
                    c.getAttribute("stroke-dasharray") ?? getComputedStyle(c).strokeDasharray;
                return Boolean(dash) && dash !== "none";
            }),
            rects: outside("rect"),
            words: [...(svg?.querySelectorAll("textPath") ?? [])].map((t) => t.textContent),
            text: el.textContent.trim(),
            icon: el.querySelectorAll("svg[data-icon]").length,
        };
    });

surface("APP-POSTMARK", () => {
    test("APP-POSTMARK-01 a large earned badge has the unit, the date and three waves", async ({
        page,
        seedProgress,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await seedProgress(emptyProgress());
        await openExercise(page, LOCK.id);
        await finishLock(page, "win");
        const art = tid(tid(page, DONE.badge), BADGE.art);
        await expect(art).toHaveAttribute(ATTR.badge, "exercise");
        expect(Number(await art.getAttribute(ATTR.size))).toBeGreaterThanOrEqual(96);
        const d = await drawing(art);
        expect(d.paths, "three cancellation waves").toBe(3);
        expect(d.words).toEqual([LOCK.unitName, badgeDate(new Date("2026-11-20T10:00:00Z"))]);
        expect(d.icon, "the exercise icon").toBe(1);
    });

    test("APP-POSTMARK-02 a mid-size earned badge has waves and no words", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.badges);
        const art = tid(tid(page, BADGES.recentItem).first(), BADGE.art);
        const size = Number(await art.getAttribute(ATTR.size));
        expect(size).toBeGreaterThanOrEqual(40);
        expect(size).toBeLessThan(96);
        await expect(art).toHaveAttribute(ATTR.state, "earned");
        const d = await drawing(art);
        expect(d.paths).toBe(3);
        expect(d.words).toEqual([]);
    });

    test("APP-POSTMARK-03 a small earned badge is the icon and ring only", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.library);
        const art = tid(tid(page, LIBRARY.badgesCard), BADGE.art).first();
        expect(Number(await art.getAttribute(ATTR.size))).toBeLessThan(40);
        await expect(art).toHaveAttribute(ATTR.state, "earned");
        const d = await drawing(art);
        expect(d.paths, "no waves").toBe(0);
        expect(d.words).toEqual([]);
        expect(d.circles).toBeGreaterThan(0);
        expect(d.icon).toBe(1);
    });

    test("APP-POSTMARK-04 a badge not yet earned is a dashed grey circle", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const art = tid(item(page, EXTABLE.row, ATTR.exercise, LOCK.id), BADGE.art);
        await expect(art).toHaveAttribute(ATTR.state, "not-yet");
        const d = await drawing(art);
        expect(d.dashed).toBe(true);
        expect(d.paths).toBe(0);
    });

    test("APP-POSTMARK-05 unit and course badges are perforated stamps with their frames", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        await seedPersona(page, seedProgress, "complete");
        await page.goto(APP_ROUTES.course(STARTER.id));
        const course = tid(tid(page, COURSE.badge), BADGE.art);
        await expect(course).toHaveAttribute(ATTR.badge, "course");
        await expect(course).toHaveAttribute(ATTR.state, "earned");
        const c = await drawing(course);
        expect(c.paths, "perforated edge").toBe(1);
        expect(c.rects, "double frame").toBe(2);
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        const unit = tid(page, UNIT.root).locator(
            `[data-testid="${BADGE.art}"][${ATTR.badge}="unit"][${ATTR.size}="72"]`,
        );
        await expect(unit).toHaveAttribute(ATTR.state, "earned");
        const u = await drawing(unit);
        expect(u.paths).toBe(1);
        expect(u.rects, "single frame").toBe(1);
        // At 96px and up the name sits inside the frame.
        for (const big of await page
            .locator(`[data-testid="${BADGE.art}"][${ATTR.badge}="unit"]`)
            .all()) {
            if (Number(await big.getAttribute(ATTR.size)) >= 96)
                expect((await drawing(big)).text).toContain(LOCK.unitName);
        }
    });

    test("APP-POSTMARK-06 every badge has an accessible name", async ({ page, seedProgress }) => {
        await seedProgress(doneWith([LOCK.id], "2026-11-12T10:00:00Z"));
        await page.goto(APP_ROUTES.unit(LOCK.unit));
        await expect(
            tid(item(page, EXTABLE.row, ATTR.exercise, LOCK.id), BADGE.art),
        ).toHaveAccessibleName(`${LOCK.title} badge, earned 12 Nov 2026`);
        for (const art of await tid(page, BADGE.art).all())
            await expect(art).toHaveAccessibleName(
                / badge, (earned \d{1,2} \w{3} \d{4}|not yet earned)$/,
            );
        // The unit's first exercise isn't "Lock it with $", so it isn't earned.
        await expect(tid(tid(page, EXTABLE.row).first(), BADGE.art)).toHaveAccessibleName(
            /^.+ badge, not yet earned$/,
        );
    });

    test("APP-POSTMARK-07 a date prints in the reference's day-month order", async ({
        page,
        seedProgress,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await seedProgress(doneWith([LOCK.id], "2026-11-03T10:00:00Z"));
        await openExercise(page, LOCK.id);
        await finishLock(page, "win");
        const d = await drawing(tid(tid(page, DONE.badge), BADGE.art));
        expect(d.words[1]).toMatch(/^3 Nov\b/);
    });
});
