import type { Page } from "@playwright/test";
import { ATTR, DONE, PLAYER } from "../../src/contract/testids";
import {
    act,
    APP_ROUTES,
    atStep,
    expect,
    harnessExercise,
    loadCatalog,
    osOf,
    pending,
    playExercise,
    settle,
    solveStep,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import type { ExportedExercise, LocalProgress } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, CONTENT-FORMULAS. Every exercise in the Formulas unit, played from
// its reference solution in the exported catalogue (see src/support/content.ts).

// Most Formulas exercises are Pro: see proWhenGated.
test.use({ pro: true });

function formulas(): ExportedExercise[] {
    const unit = loadCatalog().units.find((u) => u.slug === "formulas");
    if (!unit) throw new Error("The catalogue has no Formulas unit");
    expect(unit.exercises).toHaveLength(14);
    return unit.exercises;
}

async function openInHarness(page: Page, exercise: ExportedExercise): Promise<void> {
    await page.goto(harnessExercise(exercise));
    await expect(tid(page, PLAYER.title)).toHaveText(exercise.title);
}

surface("CONTENT-FORMULAS", () => {
    test.describe.configure({ timeout: 300_000 });

    test("CONTENT-FORMULAS-01 every Formulas exercise passes with its reference solution", async ({
        page,
    }) => {
        const os = await osOf(page);
        for (const exercise of formulas()) {
            await test.step(exercise.id, async () => {
                await openInHarness(page, exercise);
                await playExercise(page, exercise, os);
            });
        }
    });

    test("CONTENT-FORMULAS-02 typed values don't pass steps that check formulas", async ({
        page,
    }) => {
        const os = await osOf(page);
        let checked = 0;
        for (const exercise of formulas()) {
            await test.step(exercise.id, async () => {
                await openInHarness(page, exercise);
                for (const [i, step] of exercise.steps.entries()) {
                    await atStep(page, i);
                    if (step.checksFormulas) {
                        if (!step.typedValues?.length)
                            throw new Error(
                                `${exercise.id} step ${String(i + 1)} has no typed values`,
                            );
                        for (const action of step.typedValues) await act(page, action, os);
                        await settle(page);
                        await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(
                            ATTR.state,
                            "ok",
                        );
                        await tid(page, PLAYER.primary).click();
                        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
                        checked++;
                    }
                    await solveStep(page, step, os);
                    await tid(page, PLAYER.primary).click();
                }
            });
        }
        expect(checked).toBeGreaterThan(0);
    });

    test("CONTENT-FORMULAS-03 every Formulas exercise finishes through the exercise page", async ({
        page,
    }) => {
        pending("APP-EXERCISE", "APP-DONE");
        const os = await osOf(page);
        for (const exercise of formulas()) {
            await test.step(exercise.id, async () => {
                await page.goto(APP_ROUTES.exercise(exercise.id));
                await playExercise(page, exercise, os);
                await expect(tid(page, DONE.root)).toBeVisible();
                await expect(tid(page, DONE.badge)).toBeVisible();
                const stored = await page.evaluate(
                    (key) => localStorage.getItem(key),
                    STORAGE.progress,
                );
                const progress = JSON.parse(stored ?? "{}") as Partial<LocalProgress>;
                expect(progress.done?.[exercise.id]?.finishedAt).toBeTruthy();
            });
        }
    });
});
