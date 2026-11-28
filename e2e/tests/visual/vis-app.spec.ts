import { DONE, PLAYER, SHELL, STEPSTRIP } from "../../src/contract/testids";
import {
    APP_ROUTES,
    attachReference,
    emptyProgress,
    expect,
    REFERENCES,
    snapshot,
    surface,
    test,
    tid,
} from "../../src/support";
import { catalog, doneState, IDS, merge, outline } from "../api/api-stand-ins";
import { playLockIt, signIn } from "../web/acct-helpers";

// Ids from .docs/e2e-surfaces.md, VIS-APP. Snapshots use the midway persona, the fixed clock and
// seed 7; baselines come from CI and are approved against .scratchpad/app.

const [explore, course, unit, , badges, reference, profile] = REFERENCES["VIS-APP"] ?? [];

const SCREENS: [name: string, path: string, ref: string | undefined][] = [
    ["library", APP_ROUTES.library, explore],
    ["course", APP_ROUTES.course(IDS.starterCourse), course],
    ["unit", APP_ROUTES.unit(IDS.unit), unit],
    ["badges", APP_ROUTES.badges, badges],
    ["reference", APP_ROUTES.reference, reference],
    ["profile", APP_ROUTES.profile, profile],
];

surface("VIS-APP", () => {
    test.beforeEach(async ({ seedRandom }) => {
        await seedRandom(7);
    });

    test("VIS-APP-01 the main screens match their baselines", async ({ page, seedProgress }) => {
        await seedProgress({ persona: "midway", catalog: await outline(page.request) });
        for (const [name, path, ref] of SCREENS) {
            await page.goto(path);
            await expect(tid(page, SHELL.screen).getByRole("heading", { level: 1 })).toBeVisible();
            await snapshot(page, "VIS-APP", name);
            if (ref) await attachReference(page, ref, name);
        }
    });

    test("VIS-APP-02 an exercise in layout B matches its baseline", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress({ persona: "midway", catalog: await outline(page.request) });
        await page.goto(APP_ROUTES.exercise(IDS.starterExercise));
        await expect(tid(page, PLAYER.stage)).toBeVisible();
        const toggle = tid(page, STEPSTRIP.toggle);
        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await snapshot(page, "VIS-APP", "exercise-guided");
        const exercise = REFERENCES["VIS-APP"]?.[3];
        if (exercise) await attachReference(page, exercise, "exercise");
    });

    test("VIS-APP-03 the completion moment matches its baseline", async ({ page }) => {
        // Every Formulas exercise but Lock it with $ done, so finishing it earns the unit badge.
        await signIn(page, test.info(), { plan: "pro" });
        const cat = await catalog(page.request);
        const others = (cat.units.find((u) => u.slug === IDS.unit)?.exercises ?? [])
            .map((e) => e.id)
            .filter((id) => id !== IDS.pro);
        expect((await merge(page.request, doneState(others))).status()).toBe(200);
        await page.goto(APP_ROUTES.exercise(IDS.pro));
        await playLockIt(page);
        await expect(tid(page, DONE.unitBadge)).toBeVisible();
        await snapshot(page, "VIS-APP", "done-unit-badge");
    });

    test("VIS-APP-04 the fresh library and badges match their baselines", async ({
        page,
        seedProgress,
    }) => {
        await seedProgress(emptyProgress());
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SHELL.badgeCount)).toHaveText("0 badges");
        await snapshot(page, "VIS-APP", "library-fresh");
        await page.goto(APP_ROUTES.badges);
        await expect(tid(page, SHELL.screen).getByRole("heading", { level: 1 })).toBeVisible();
        await snapshot(page, "VIS-APP", "badges-fresh");
    });
});
