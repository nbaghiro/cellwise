import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { ATTR, DONE, FMT, PLAYER } from "../contract/testids";
import { expect } from "./fixtures";
import { SheetGrid } from "./grid";
import { chord } from "./keys";
import type { Os, ShortcutId } from "./keys";
import { APP_ROUTES } from "./routes";
import { item, selector, tid } from "./testid";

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
    /** A drill's cards: a chord, or a KeyTips sequence pressed one key after another. */
    drill?: { id: string; shortcut?: ShortcutId; sequence?: string[] }[];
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

/**
 * The learner's sheet in the current step. A format step shows a read-only target beside it, so
 * the learner's own grid is the one under FMT.format.yours when there is one.
 */
async function learnerGrid(page: Page): Promise<SheetGrid> {
    const stage = tid(page, PLAYER.stage);
    const yours = stage.getByTestId(FMT.format.yours);
    return new SheetGrid((await yours.count()) > 0 ? yours : stage);
}

const focusedTag = (page: Page): Promise<string> =>
    page.evaluate(() => document.activeElement?.tagName ?? "");

/**
 * Keys go to the learner's sheet when nothing in the step has focus yet, as they would once the
 * learner clicks into it; a step that opens straight into keys can otherwise beat the autofocus.
 */
async function focusStage(page: Page): Promise<void> {
    const stage = tid(page, PLAYER.stage);
    const inside = await stage.evaluate((el) => el.contains(document.activeElement));
    if (inside) return;
    const grid = await learnerGrid(page);
    if ((await grid.body.count()) > 0) await grid.body.focus();
}

/** Carries out one solution action in the current step. */
export async function act(page: Page, action: Action, os: Os): Promise<void> {
    switch (action.do) {
        case "enter":
            await (await learnerGrid(page)).enter(action.cell, action.text);
            return;
        case "select": {
            const grid = await learnerGrid(page);
            const [from, to] = action.range.split(":");
            if (!from) throw new Error(`Bad range ${action.range}`);
            if (to) await grid.selectRange(from, to);
            else await grid.select(from);
            return;
        }
        case "keys":
            await focusStage(page);
            await page.keyboard.press(chord(action.shortcut, os));
            return;
        case "press":
            // A dropdown takes its choice from typing; Enter would only open it again.
            if (action.key === "Enter" && (await focusedTag(page)) === "SELECT") return;
            // A single character can be an answer key, such as 2 for the second option.
            if (action.key.length > 1) await focusStage(page);
            await page.keyboard.press(action.key);
            return;
        case "type":
            if ((await focusedTag(page)) === "SELECT") {
                await page.locator(":focus").selectOption({ label: action.text });
                return;
            }
            await page.keyboard.type(action.text);
            return;
        case "click": {
            // Placed tokens stay in an assemble bank, disabled, and a field can sit in the list
            // and in an area at once, so the first one that can still be used is the one meant.
            const target = (
                action.attr === undefined
                    ? tid(page, action.testid)
                    : item(page, action.testid, action.attr, action.value ?? "")
            )
                .and(page.locator(":not(:disabled)"))
                .first();
            // Clicking a dropdown opens the browser's own list; focus it and type the choice.
            if ((await target.evaluate((el) => el.tagName)) === "SELECT") await target.focus();
            else await target.click();
            return;
        }
    }
}

/** Answers every card a drill brings up, whatever order the learner's history puts them in. */
async function playDrill(page: Page, step: ExportedStep, os: Os): Promise<void> {
    const cards = new Map((step.drill ?? []).map((card) => [card.id, card]));
    const now = page.locator(`${selector(FMT.drill.queueItem)}[${ATTR.state}="now"]`);
    const count = tid(page, FMT.drill.count);
    for (let guard = 0; guard < 60; guard++) {
        if ((await tid(page, PLAYER.feedback).getAttribute(ATTR.state)) === "ok") return;
        if ((await now.count()) === 0) return;
        const id = (await now.getAttribute(ATTR.shortcut)) ?? "";
        const card = cards.get(id);
        if (!card) throw new Error(`The drill shows a card the catalogue doesn't list: ${id}`);
        const before = await count.innerText();
        if (card.shortcut) await page.keyboard.press(chord(card.shortcut, os));
        else for (const key of card.sequence ?? []) await page.keyboard.press(key);
        await expect(count).not.toHaveText(before);
    }
    throw new Error("The drill didn't finish");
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
    if (step.drill) await playDrill(page, step, os);
    else for (const action of step.solution) await act(page, action, os);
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
