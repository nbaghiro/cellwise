import type { Page } from "@playwright/test";
import { ATTR, DONE, PLAYER } from "../../src/contract/testids";
import {
    act,
    APP_ROUTES,
    atStep,
    expect,
    label,
    loadCatalog,
    osOf,
    pending,
    playExercise,
    settle,
    solveStep,
    surface,
    test,
    tid,
} from "../../src/support";
import type { ExportedExercise, Os } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, CONTENT-PLAYTHROUGH. Every launch exercise, played through the
// exercise page from its reference solution in the exported catalogue (see src/support/content.ts).

// Most exercises are Pro: see proWhenGated. One account plays the whole catalogue in minutes,
// faster than the API's progress limit allows, and the outbox sends those again later.
test.use({
    pro: true,
    allowedErrors: [/status of 429 \(Too Many Requests\) \S+\/api\/v1\/progress\//],
});

// One test per unit and journey, so CI shards share the catalogue instead of one taking all of it.
const UNITS = loadCatalog().units;
const allExercises = (): ExportedExercise[] => UNITS.flatMap((u) => u.exercises);

async function open(page: Page, exercise: ExportedExercise): Promise<void> {
    await page.goto(APP_ROUTES.exercise(exercise.id));
    await expect(tid(page, PLAYER.title)).toHaveText(exercise.title);
}

async function playAll(page: Page, os: Os, exercises: ExportedExercise[]): Promise<void> {
    for (const exercise of exercises) {
        await test.step(exercise.id, async () => {
            await open(page, exercise);
            await playExercise(page, exercise, os);
            await expect(tid(page, DONE.root)).toBeVisible();
        });
    }
}

surface("CONTENT-PLAYTHROUGH", () => {
    test.describe.configure({ timeout: 900_000 });
    // Formats, charts, PivotTables, drills and runs need a keyboard and a wide screen.
    test.skip(({ isMobile }) => isMobile, "Playing every exercise needs a desktop");

    for (const unit of UNITS) {
        test(`CONTENT-PLAYTHROUGH-01 every exercise passes with its reference solution, ${unit.slug}`, async ({
            page,
        }) => {
            pending("APP-EXERCISE", "APP-DONE");
            await playAll(page, await osOf(page), unit.exercises);
        });

        test(`CONTENT-PLAYTHROUGH-02 typed values don't pass steps that check formulas, ${unit.slug}`, async ({
            page,
        }) => {
            pending("APP-EXERCISE");
            const os = await osOf(page);
            for (const exercise of unit.exercises) {
                if (!exercise.steps.some((s) => s.checksFormulas)) continue;
                await test.step(exercise.id, async () => {
                    await open(page, exercise);
                    for (const [i, step] of exercise.steps.entries()) {
                        await atStep(page, i);
                        if (step.checksFormulas) {
                            for (const action of step.typedValues ?? [])
                                await act(page, action, os);
                            await settle(page);
                            // A step that checks as you type shows no Check button until it passes,
                            // and a task run's button restarts the run.
                            const primary = tid(page, PLAYER.primary);
                            const check =
                                (await primary.isVisible()) &&
                                /check/i.test(await primary.innerText());
                            if (check) {
                                await primary.click();
                                await expect(tid(page, PLAYER.feedback)).toHaveAttribute(
                                    ATTR.state,
                                    "bad",
                                );
                            } else
                                await expect(tid(page, PLAYER.feedback)).not.toHaveAttribute(
                                    ATTR.state,
                                    "ok",
                                );
                        }
                        await solveStep(page, step, os);
                        await tid(page, PLAYER.primary).click();
                    }
                });
            }
        });

        test(`CONTENT-PLAYTHROUGH-03 every hint level shows on every step with hints, ${unit.slug}`, async ({
            page,
        }) => {
            pending("APP-EXERCISE", "APP-HINTS");
            const os = await osOf(page);
            for (const exercise of unit.exercises) {
                if (!exercise.steps.some((s) => s.hints > 0)) continue;
                await test.step(exercise.id, async () => {
                    await open(page, exercise);
                    for (const [i, step] of exercise.steps.entries()) {
                        await atStep(page, i);
                        const seen = new Set<string>();
                        for (let level = 1; level <= step.hints; level++) {
                            await tid(page, PLAYER.hint).click();
                            const text = (await tid(page, PLAYER.feedback).innerText()).trim();
                            expect(text, `hint ${String(level)} of step ${String(i + 1)}`).not.toBe(
                                "",
                            );
                            expect(seen.has(text), `hint ${String(level)} repeats`).toBe(false);
                            seen.add(text);
                        }
                        await solveStep(page, step, os);
                        await tid(page, PLAYER.primary).click();
                    }
                });
            }
        });
    }

    test("CONTENT-PLAYTHROUGH-04 copy that names keys shows the Mac and Windows labels", async ({
        page,
        setKeyboard,
    }) => {
        pending("APP-EXERCISE", "APP-KEYBOARD");
        const withKeys = allExercises().filter((e) => e.steps[0]?.keys.length);
        expect(withKeys.length).toBeGreaterThan(0);
        for (const os of ["mac", "win"] as Os[]) {
            // Signed in, the account's keyboard is the one the app uses.
            await setKeyboard(os);
            for (const exercise of withKeys) {
                await test.step(`${os} ${exercise.id}`, async () => {
                    await open(page, exercise);
                    // The task and its How to do it panel, where a first step's keys are listed.
                    const head = tid(page, PLAYER.taskHead);
                    await expect(head).toBeVisible();
                    const howTo = tid(page, PLAYER.howTo);
                    const copy =
                        (await head.innerText()) +
                        ((await howTo.count()) > 0 ? await howTo.innerText() : "");
                    for (const id of exercise.steps[0]?.keys ?? [])
                        expect(copy, id).toContain(label(id, os));
                    expect(copy).not.toContain(os === "mac" ? "Win+" : "Cmd+");
                });
            }
        }
    });

    test("CONTENT-PLAYTHROUGH-05 against staging every exercise passes the same way", async ({
        page,
    }) => {
        pending("X-SMOKE");
        test.skip(!process.env["CELLWISE_WEB_URL"], "Set CELLWISE_WEB_URL to the staging app");
        await playAll(page, await osOf(page), allExercises());
    });
});
