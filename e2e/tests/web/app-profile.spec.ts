import { ATTR, BADGE, PROFILE, SETTINGS, SHELL } from "../../src/contract/testids";
import {
    APP_ROUTES,
    emptyProgress,
    expect,
    item,
    pending,
    personaProgress,
    railTab,
    readOutline,
    seedPersona,
    shellScreen,
    signIn,
    surface,
    test,
    tid,
    UNIT_TOTAL,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-PROFILE. Reference: simple/more.js initProfile.

surface("APP-PROFILE", () => {
    test("APP-PROFILE-01 a fresh account's profile shows initials, name and counts", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.profile);
        const root = tid(page, PROFILE.root);
        await expect(tid(root, PROFILE.name)).toHaveText("Ada Lovelace");
        await expect(tid(root, PROFILE.handle)).toContainText("Joined");
        await expect(tid(root, PROFILE.countExercise)).toContainText("0");
        await expect(tid(root, PROFILE.countExercise)).toContainText("Exercise badges");
        await expect(tid(root, PROFILE.countUnit)).toContainText("0");
        await expect(tid(root, PROFILE.countCourse)).toContainText("0");
        await tid(page, SETTINGS.name).fill("Ada Lovelace");
        await tid(page, SETTINGS.name).blur();
        await expect(root.getByText("AL", { exact: true })).toBeVisible();
    });

    test("APP-PROFILE-02 midway, Pinned leads with finished units, then recent badges", async ({
        page,
        seedProgress,
    }) => {
        pending("CONTENT-CATALOG");
        await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.profile);
        const pins = tid(tid(page, PROFILE.pinned), PROFILE.pinnedItem);
        await expect(pins.nth(1)).toBeVisible();
        const n = await pins.count();
        expect(n).toBeGreaterThan(1);
        expect(n).toBeLessThanOrEqual(6);
        const kinds = await pins.evaluateAll(
            (els, [art, kind]) =>
                els.map(
                    (el) => el.querySelector(`[data-testid="${art}"]`)?.getAttribute(kind) ?? "",
                ),
            [BADGE.art, ATTR.badge] as const,
        );
        // Courses, then units, then exercises: the kinds never go back up the order.
        const rank = { course: 0, unit: 1, exercise: 2 } as const;
        const ranks = kinds.map((k) => rank[k as keyof typeof rank]);
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
        expect(kinds[0]).toBe("unit");
        expect(kinds.at(-1)).toBe("exercise");
    });

    test("APP-PROFILE-03 fresh, Pinned points to the library", async ({ page, seedProgress }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.profile);
        const pinned = tid(page, PROFILE.pinned);
        await expect(tid(pinned, PROFILE.pinnedItem)).toHaveCount(0);
        await pinned.getByRole("link", { name: /library/i }).click();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
    });

    test("APP-PROFILE-04 By unit lists every unit and opens it", async ({ page, seedProgress }) => {
        pending("CONTENT-CATALOG");
        const catalog = await seedPersona(page, seedProgress, "midway");
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, PROFILE.byUnitItem)).toHaveCount(UNIT_TOTAL);
        const first = catalog.units[0];
        const n = String(first?.exercises.length);
        const entry = item(page, PROFILE.byUnitItem, ATTR.unit, first?.slug ?? "");
        await expect(entry).toContainText(`${n}/${n}`);
        await expect(tid(entry, BADGE.art)).toHaveAttribute(ATTR.state, "earned");
        await entry.click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(first?.slug ?? "")}$`));
    });

    test("APP-PROFILE-05 Recent badges lists up to eight", async ({ page, seedProgress }) => {
        pending("CONTENT-CATALOG");
        const catalog = await readOutline(page);
        const progress = personaProgress("midway", catalog);
        await seedProgress(progress);
        await page.goto(APP_ROUTES.profile);
        const recent = tid(page, PROFILE.recent);
        await expect(tid(recent, BADGE.art)).toHaveCount(
            Math.min(8, Object.keys(progress.done).length),
        );
        // Each row names its unit: the newest badge sits in the third unit.
        const third = item(page, PROFILE.byUnitItem, ATTR.unit, catalog.units[2]?.slug ?? "");
        const unitName = ((await third.innerText()).split("\n")[0] ?? "")
            .replace(/\d+\/\d+/, "")
            .trim();
        expect(unitName).not.toBe("");
        await expect(recent).toContainText(unitName);
    });

    test("APP-PROFILE-06 signed in, the handle and joined date show", async ({ page }) => {
        pending("ACCT-EMAIL");
        await signIn(page, test.info(), { handle: `profile-${test.info().project.name}` });
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, PROFILE.handle)).toHaveText(
            /^@[a-z0-9_-]+\. Joined \d{1,2} [A-Z][a-z]+ \d{4}\.$/,
        );
    });

    test("APP-PROFILE-07 the account menu opens the profile under Badges", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SHELL.accountButton).click();
        await tid(page, SHELL.menuProfile).click();
        await expect(tid(page, PROFILE.root)).toBeVisible();
        await expect(railTab(page, "badges")).toHaveAttribute(ATTR.state, "on");
    });
});
