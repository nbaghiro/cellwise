import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { ATTR, DONE, PLAYER } from "../contract/testids";
import { expect } from "./fixtures";
import { SheetGrid } from "./grid";
import { chord } from "./keys";
import type { Os, ShortcutId } from "./keys";
import { APP_ROUTES } from "./routes";
import { item, tid } from "./testid";

// The content journeys play every exercise from its reference solution. The e2e workspace can't
// import @cellwise/content, so a script exports the catalogue, with each step's solution written
// as UI actions, to e2e/.content/catalog.json before these journeys run.

export type Action =
    | { do: "enter"; cell: string; text: string }
    | { do: "select"; range: string }
    | { do: "keys"; shortcut: ShortcutId }
    | { do: "press"; key: string }
    | { do: "type"; text: string }
    | { do: "click"; testid: string; attr?: string; value?: string };

export interface ExportedStep {
    format: string;
    title: string;
    /** False for steps that pass without a check, such as a concept card. */
    checked: boolean;
    /** True when the step checks for a formula, so typed values must not pass. */
    checksFormulas: boolean;
    hints: number;
    /** Shortcuts the step's copy names, for the Mac and Windows labels. */
    keys: ShortcutId[];
    solution: Action[];
    /** The expected values typed in place of formulas. Present when checksFormulas is true. */
    typedValues?: Action[];
}

export interface ExportedExercise {
    id: string;
    title: string;
    access: "free" | "pro";
    format: string;
    formatIcon: string;
    level: string;
    minutes: number;
    steps: ExportedStep[];
}

export interface ExportedUnit {
    slug: string;
    title: string;
    color: string;
    icon: string;
    exercises: ExportedExercise[];
}

export interface ExportedCatalog {
    units: ExportedUnit[];
    courses: { id: string; title: string; free: boolean; units: string[] }[];
}

const CATALOG = fileURLToPath(new URL("../../.content/catalog.json", import.meta.url));

/** Reads the exported catalogue. Call it inside a test, so listing the suite never needs it. */
export function loadCatalog(): ExportedCatalog {
    return JSON.parse(readFileSync(CATALOG, "utf8")) as ExportedCatalog;
}

/**
 * The keyboard the app picks for this browser with nothing stored: Mac on Apple devices by the user
 * agent, the same test as apps/web's detectedKeyboard (APP-KEYBOARD-01).
 */
export const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.userAgent))) ? "mac" : "win";

/** Carries out one solution action in the current step. */
export async function act(page: Page, action: Action, os: Os): Promise<void> {
    const grid = new SheetGrid(tid(page, PLAYER.stage));
    switch (action.do) {
        case "enter":
            await grid.enter(action.cell, action.text);
            return;
        case "select": {
            const [from, to] = action.range.split(":");
            if (!from) throw new Error(`Bad range ${action.range}`);
            if (to) await grid.selectRange(from, to);
            else await grid.select(from);
            return;
        }
        case "keys":
            await page.keyboard.press(chord(action.shortcut, os));
            return;
        case "press":
            await page.keyboard.press(action.key);
            return;
        case "type":
            await page.keyboard.type(action.text);
            return;
        case "click": {
            const target =
                action.attr === undefined
                    ? tid(page, action.testid)
                    : item(page, action.testid, action.attr, action.value ?? "");
            await target.click();
            return;
        }
    }
}

/** Waits for the step to be current. */
export async function atStep(page: Page, index: number): Promise<void> {
    await expect(item(page, PLAYER.progressStep, ATTR.step, String(index))).toHaveAttribute(
        ATTR.state,
        "now",
    );
}

/** Waits two animation frames, after any edit and the live check it starts have been applied. */
export async function settle(page: Page): Promise<void> {
    await page.evaluate(
        () =>
            new Promise<void>((done) => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        done();
                    });
                });
            }),
    );
}

/** Plays one step from its solution and checks it passes. Leaves the step ready to continue. */
export async function solveStep(page: Page, step: ExportedStep, os: Os): Promise<void> {
    for (const action of step.solution) await act(page, action, os);
    if (!step.checked) return;
    const feedback = tid(page, PLAYER.feedback);
    // Live checks run on the microtask after an edit, so two frames later the state is final and
    // a click on primary can only be Check, never a Continue that skips the step.
    await settle(page);
    if ((await feedback.getAttribute(ATTR.state)) !== "ok") {
        await expect(tid(page, PLAYER.primary)).toHaveText(/check/i);
        await tid(page, PLAYER.primary).click();
    }
    await expect(feedback).toHaveAttribute(ATTR.state, "ok");
}

/** Plays every step of an exercise that's already open, pressing Continue between steps. */
export async function playExercise(
    page: Page,
    exercise: ExportedExercise,
    os: Os,
    options: { hintOnStep?: number } = {},
): Promise<void> {
    for (const [i, step] of exercise.steps.entries()) {
        await atStep(page, i);
        if (options.hintOnStep === i) await tid(page, PLAYER.hint).click();
        await solveStep(page, step, os);
        await tid(page, PLAYER.primary).click();
    }
}

/** The harness path that plays one exercise in the real player. */
export const harnessExercise = (exercise: ExportedExercise): string => {
    const format = exercise.steps[0]?.format ?? exercise.format;
    return `${APP_ROUTES.harnessFormat(format)}?exercise=${encodeURIComponent(exercise.id)}`;
};

/** Plays an exercise from the exported catalogue to its completion moment, on the open page. */
export async function playById(page: Page, id: string): Promise<void> {
    const exercise = loadCatalog()
        .units.flatMap((u) => u.exercises)
        .find((e) => e.id === id);
    if (!exercise) throw new Error(`${id} is missing from the exported catalogue`);
    await playExercise(page, exercise, await osOf(page));
    await expect(tid(page, DONE.root)).toBeVisible();
}
