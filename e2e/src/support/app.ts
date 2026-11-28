// Helpers shared by the app's specs: the catalogue outline read from the app itself, seeded
// progress, the player and a full play-through of the model exercise, "Lock it with $".

import type { Locator, Page } from "@playwright/test";
import {
    ATTR,
    BADGE,
    COURSE,
    DONE,
    EXTABLE,
    FMT,
    LIBRARY,
    PLAYER,
    REFERENCE,
    SHELL,
    UNIT,
} from "../contract/testids";
import { expect, isSignedIn } from "./fixtures";
import type { Fixtures } from "./fixtures";
import { SheetGrid } from "./grid";
import type { Os } from "./keys";
import { emptyProgress, FIXED_NOW, personaProgress, STORAGE } from "./progress";
import type { CatalogOutline, Completion, LocalProgress, Persona } from "./progress";
import { API_ROUTES, APP_ROUTES } from "./routes";
import { item, tid } from "./testid";

/** The model exercise: Formulas, exercise 5, five steps (reference lesson "lock-it"). */
export const LOCK = {
    id: "formulas/lock-it-with-dollar",
    unit: "formulas",
    unitName: "Formulas",
    title: "Lock it with $",
    where: "Formulas, exercise 5",
    steps: [
        "Subtotal for one row",
        "Fill it down",
        "What happens to G1?",
        "Lock the tax rate",
        "Total the tax",
    ],
} as const;

/** Units in the launch catalogue (.docs/catalog-review.md, wave 1). */
export const UNIT_TOTAL = 15;

/** The free course: Grid basics and Formatting. */
export const STARTER = {
    id: "starter",
    name: "Excel starter",
    units: ["Grid basics", "Formatting"],
};

/** Formats the design marks as desktop only. */
export const DESKTOP_ONLY = ["format", "pivot", "drill", "run"] as const;

/** Postmark dates are read in the order the reference prints them, "3 Nov". */
export const DATE_LOCALE = "en-GB";

/** "20 Nov 2026", as a badge's accessible name prints a date. */
export function badgeDate(iso: string | Date): string {
    const d = typeof iso === "string" ? new Date(iso) : iso;
    return d.toLocaleDateString(DATE_LOCALE, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    });
}

type Seed = Fixtures["seedProgress"];

/** Runs a read in a second tab, so the test's own tab and history start clean. */
async function inTab<T>(page: Page, path: string, read: (tab: Page) => Promise<T>): Promise<T> {
    const tab = await page.context().newPage();
    try {
        await tab.goto(path);
        return await read(tab);
    } finally {
        await tab.close();
    }
}

/**
 * The catalogue outline in catalogue order, read from the Library's unit cards and their badge
 * rows, so personas follow whatever content the app serves.
 */
export async function readOutline(page: Page): Promise<CatalogOutline> {
    return inTab(page, APP_ROUTES.library, async (tab) => {
        const cards = tid(tab, LIBRARY.unitCard);
        await expect(cards.first()).toBeVisible();
        const units = await cards.evaluateAll(
            (els, [unitAttr, rowItem, exAttr]) =>
                els.map((el) => ({
                    slug: el.getAttribute(unitAttr) ?? "",
                    exercises: [...el.querySelectorAll(`[data-testid="${rowItem}"]`)].map(
                        (i) => i.getAttribute(exAttr) ?? "",
                    ),
                })),
            [ATTR.unit, BADGE.rowItem, ATTR.exercise] as const,
        );
        return { units };
    });
}

/** Values of one data attribute on every match of a test id, in page order. */
export async function attrs(scope: Locator | Page, id: string, attr: string): Promise<string[]> {
    return tid(scope, id).evaluateAll(
        (els, name) => els.map((el) => el.getAttribute(name) ?? ""),
        attr,
    );
}

/** Course ids in catalogue order, read from the Library's course cards. */
export async function readCourses(page: Page): Promise<string[]> {
    return inTab(page, APP_ROUTES.library, async (tab) => {
        await expect(tid(tab, LIBRARY.courseCard).first()).toBeVisible();
        return attrs(tab, LIBRARY.courseCard, ATTR.course);
    });
}

/** Every course with its unit slugs. */
export async function readCourseMap(page: Page): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    for (const course of await readCourses(page))
        map.set(course, await readCourseUnits(page, course));
    return map;
}

/** Badges earned for a progress state: exercises, finished units and finished courses. */
export function earnedBadges(
    progress: LocalProgress,
    catalog: CatalogOutline,
    courses: Map<string, string[]>,
): number {
    const doneIds = new Set(Object.keys(progress.done));
    const known = catalog.units.flatMap((u) => u.exercises).filter((id) => doneIds.has(id));
    const units = new Set(
        catalog.units.filter((u) => u.exercises.every((id) => doneIds.has(id))).map((u) => u.slug),
    );
    const finishedCourses = [...courses.values()].filter((list) => list.every((u) => units.has(u)));
    return known.length + units.size + finishedCourses.length;
}

/** Unit slugs in a course, read from its course page. */
export async function readCourseUnits(page: Page, course: string): Promise<string[]> {
    return inTab(page, APP_ROUTES.course(course), async (tab) => {
        await expect(tid(tab, COURSE.unit).first()).toBeVisible();
        return attrs(tab, COURSE.unit, ATTR.unit);
    });
}

/** Courses that contain a unit, read from the unit page's course links. */
export async function readUnitCourses(page: Page, unit: string): Promise<string[]> {
    return inTab(page, APP_ROUTES.unit(unit), async (tab) => {
        await expect(tid(tab, UNIT.courseLink).first()).toBeVisible();
        return attrs(tab, UNIT.courseLink, ATTR.course);
    });
}

/** Exercises a function's Practise it list links to, read from the reference. */
export async function readPractise(page: Page, fn: string): Promise<string[]> {
    return inTab(page, APP_ROUTES.referenceFn(fn), async (tab) => {
        await expect(tid(tab, REFERENCE.detail)).toBeVisible();
        return attrs(tab, REFERENCE.practiseItem, ATTR.exercise);
    });
}

/** Exercise rows on a unit page with their format, read in a second tab. */
export async function readUnitRows(
    page: Page,
    unit: string,
): Promise<{ id: string; format: string; title: string }[]> {
    return inTab(page, APP_ROUTES.unit(unit), async (tab) => {
        const rows = tid(tab, EXTABLE.row);
        await expect(rows.first()).toBeVisible();
        return rows.evaluateAll(
            (els, [exAttr, fmtAttr, titleId]) =>
                els.map((el) => ({
                    id: el.getAttribute(exAttr) ?? "",
                    format: el.getAttribute(fmtAttr) ?? "",
                    title: el.querySelector(`[data-testid="${titleId}"]`)?.textContent.trim() ?? "",
                })),
            [ATTR.exercise, ATTR.format, EXTABLE.title] as const,
        );
    });
}

/** The first exercise in a unit with the given format, or the one with the given title. */
export async function findExercise(
    page: Page,
    unit: string,
    match: { format?: string; title?: string },
): Promise<string> {
    const rows = await readUnitRows(page, unit);
    const hit = rows.find(
        (r) =>
            (match.format === undefined || r.format === match.format) &&
            (match.title === undefined || r.title === match.title),
    );
    if (!hit) throw new Error(`No exercise in ${unit} matches ${JSON.stringify(match)}`);
    return hit.id;
}

/** Seeds a persona built from the outline the app serves, and returns that outline. */
export async function seedPersona(
    page: Page,
    seedProgress: Seed,
    persona: Persona,
): Promise<CatalogOutline> {
    const catalog = await readOutline(page);
    await seedProgress(personaProgress(persona, catalog));
    return catalog;
}

/** A first completion on the given date. */
export function completion(at: Date | string = FIXED_NOW): Completion {
    return { finishedAt: typeof at === "string" ? at : at.toISOString() };
}

/** Progress with these exercises done, each on the given date. */
export function doneWith(ids: readonly string[], at: Date | string = FIXED_NOW): LocalProgress {
    const progress = emptyProgress();
    for (const id of ids) progress.done[id] = completion(at);
    return progress;
}

export function unitOf(catalog: CatalogOutline, slug: string): readonly string[] {
    const unit = catalog.units.find((u) => u.slug === slug);
    if (!unit) throw new Error(`The catalogue has no unit "${slug}"`);
    return unit.exercises;
}

/**
 * Writes a raw string into localStorage once per tab, before the app's first script, for values
 * the typed seeds can't express: malformed JSON or a version from a newer deploy.
 */
export async function seedRaw(page: Page, key: string, value: string): Promise<void> {
    await page.addInitScript(
        ([name, raw]) => {
            const marker = `cellwise.e2e.raw:${name}`;
            if (sessionStorage.getItem(marker)) return;
            localStorage.setItem(name, raw);
            sessionStorage.setItem(marker, "1");
        },
        [key, value] as const,
    );
}

/** The raw stored string for a key, or null. */
export async function readRaw(page: Page, key: string): Promise<string | null> {
    return page.evaluate((name) => localStorage.getItem(name), key);
}

/** The stored signed-out progress, parsed. */
export async function readProgress(page: Page): Promise<LocalProgress | null> {
    const raw = await readRaw(page, STORAGE.progress);
    return raw === null ? null : (JSON.parse(raw) as LocalProgress);
}

/**
 * The learner's progress wherever the app keeps it: the account's when proWhenGated signed the
 * context in, otherwise browser storage. Signed in, the account must answer; nothing falls back to
 * storage. Waits for the account to hold the exercise in the given state, since the app syncs in
 * the background.
 */
export async function learnerProgress(
    page: Page,
    waitFor?: { id: string; state: "started" | "done" },
): Promise<LocalProgress | null> {
    if (!isSignedIn(page)) return readProgress(page);
    const iso = (at: string) => new Date(at).toISOString().replace(".000Z", "Z");
    const read = async (): Promise<LocalProgress> => {
        const res = await page.request.get(API_ROUTES.progress, { failOnStatusCode: false });
        expect(res.status(), "the signed-in account's progress").toBe(200);
        const rows = (await res.json()) as {
            exerciseId: string;
            openedAt: string | null;
            finishedAt: string | null;
        }[];
        const out: LocalProgress = { version: 1, started: {}, done: {} };
        for (const row of rows) {
            if (row.finishedAt) out.done[row.exerciseId] = { finishedAt: iso(row.finishedAt) };
            else if (row.openedAt) out.started[row.exerciseId] = iso(row.openedAt);
        }
        return out;
    };
    if (waitFor) {
        await expect.poll(async () => waitFor.id in (await read())[waitFor.state]).toBe(true);
    }
    return read();
}

export const player = (page: Page): Locator => tid(page, PLAYER.root);
export const feedback = (page: Page): Locator => tid(page, PLAYER.feedback);
export const primary = (page: Page): Locator => tid(page, PLAYER.primary);
export const hintButton = (page: Page): Locator => tid(page, PLAYER.hint);
export const stepLabel = (page: Page): Locator => tid(page, PLAYER.stepLabel);
export const done = (page: Page): Locator => tid(page, DONE.root);
export const badgeCount = (page: Page): Locator => tid(page, SHELL.badgeCount);

/** The exercise's sheet: the first grid on the player's stage. */
export const sheet = (page: Page): SheetGrid => new SheetGrid(tid(page, PLAYER.stage));

/** "1 badge", "3 badges". */
export const badgeLabel = (n: number): RegExp => new RegExp(`^${String(n)} badges?$`);

export async function openExercise(page: Page, id: string): Promise<void> {
    await page.goto(APP_ROUTES.exercise(id));
    await expect(player(page)).toBeVisible();
}

/** Plays one step of "Lock it with $" to a pass, without pressing Continue. */
export async function passLockStep(page: Page, index: number, os: Os): Promise<void> {
    await expect(stepLabel(page)).toHaveText(
        `Step ${String(index + 1)} of ${String(LOCK.steps.length)}`,
    );
    const g = sheet(page);
    switch (index) {
        case 0:
            await g.enter("D2", "=B2*C2");
            break;
        case 1:
            await g.selectRange("D2", "D6");
            await g.press("fillDown", os);
            break;
        case 2:
            await item(page, FMT.predict.option, ATTR.option, "1").click();
            await primary(page).click();
            break;
        case 3:
            await g.enter("E2", "=D2*$G$1");
            await g.selectRange("E2", "E6");
            await g.press("fillDown", os);
            break;
        default:
            await g.enter("E7", "=SUM(E2:E6)");
    }
    await expect(feedback(page)).toHaveAttribute(ATTR.state, "ok");
}

/** Passes the first `count` steps, pressing Continue (or Finish) after each. */
export async function passLockSteps(page: Page, count: number, os: Os): Promise<void> {
    for (let i = 0; i < count; i++) {
        await passLockStep(page, i, os);
        await primary(page).click();
    }
}

/** Plays "Lock it with $" from step 1 to the completion moment. */
export async function finishLock(page: Page, os: Os): Promise<void> {
    await passLockSteps(page, LOCK.steps.length, os);
    await expect(done(page)).toBeVisible();
}

/**
 * Number of running animations inside an element, for burst, stamp and shake checks. With `name`,
 * only CSS animations whose keyframes name matches.
 */
export async function animations(locator: Locator, name?: RegExp): Promise<number> {
    return locator.evaluate(
        (el, source) =>
            el
                .getAnimations({ subtree: true })
                .filter((a) => a.playState === "running")
                .filter(
                    (a) =>
                        source === null ||
                        (a instanceof CSSAnimation && new RegExp(source).test(a.animationName)),
                ).length,
        name ? name.source : null,
    );
}
