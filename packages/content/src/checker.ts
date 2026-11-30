// check:content. Every exercise is replayed headlessly from its reference solution: each checked
// step must pass with it, refuse typed values where it asks for a formula, and show every hint it
// has. The catalogue must fit the schema, follow the Free and Pro rules and match the outline.
// The same pass exports the catalogue the e2e content journeys play.
import {
    formulaCells,
    isShortcutId,
    messageText,
    replayStep,
    SheetDriver,
    StepSession,
    valueText,
} from "@cellwise/exercises";
import type {
    Check,
    ExerciseSheet,
    FormatDefinition,
    ShortcutId,
    SolutionAction,
    StepBase,
} from "@cellwise/exercises";
import { COURSES, UNITS } from "./outline";
import type { CourseOutline, UnitOutline } from "./outline";
import { accessByRule, CatalogSchema, exerciseId, LEVEL_LABELS, Slug } from "./schema";
import type { Catalog, ExerciseEntry, Unit } from "./schema";
import drill, { drillItems } from "@cellwise/exercises/formats/drill";

export interface ContentProblem {
    /** "formulas/lock-it-with-dollar, step 2", "course core" or "catalogue". */
    readonly where: string;
    readonly message: string;
}

/** The shapes e2e/src/support/content.ts reads from e2e/.content/catalog.json. */
export interface ExportedStep {
    readonly format: string;
    readonly title: string;
    readonly checked: boolean;
    readonly checksFormulas: boolean;
    readonly hints: number;
    readonly keys: readonly ShortcutId[];
    readonly solution: readonly SolutionAction[];
    readonly typedValues?: readonly SolutionAction[];
    /** A drill's cards, so a journey can answer whichever card comes up. */
    readonly drill?: readonly ExportedDrillItem[];
}

export interface ExportedDrillItem {
    readonly id: string;
    readonly shortcut?: ShortcutId;
    readonly sequence?: readonly string[];
}

export interface ExportedExercise {
    readonly id: string;
    readonly title: string;
    readonly access: "free" | "pro";
    readonly format: string;
    readonly formatIcon: string;
    readonly level: string;
    readonly minutes: number;
    readonly steps: readonly ExportedStep[];
}

export interface ExportedUnit {
    readonly slug: string;
    readonly title: string;
    readonly color: string;
    readonly icon: string;
    readonly exercises: readonly ExportedExercise[];
}

export interface ExportedCatalog {
    readonly units: readonly ExportedUnit[];
    readonly courses: readonly {
        readonly id: string;
        readonly title: string;
        readonly free: boolean;
        readonly units: readonly string[];
    }[];
}

export interface ContentReport {
    readonly problems: readonly ContentProblem[];
    readonly exported: ExportedCatalog;
    readonly exercises: number;
}

export interface CheckerOptions {
    readonly formats: (id: string) => FormatDefinition | undefined;
    /** The outline the catalogue must match; the launch outline when left out. */
    readonly outline?: {
        readonly units: readonly UnitOutline[];
        readonly courses: readonly CourseOutline[];
    };
    /**
     * Which units to replay; every unit when left out. Units it skips still get the schema,
     * outline and access checks, but are left out of the export.
     */
    readonly replay?: (unit: string) => boolean;
}

const MAX_HINTS = 3;
const SHORTCUT_MARK = /\[\[([^\]]*)\]\]/g;

/** Checks the whole catalogue and exports it for the e2e suite. */
export function checkCatalog(catalog: Catalog, options: CheckerOptions): ContentReport {
    const problems: ContentProblem[] = [];
    const parsed = CatalogSchema.safeParse(catalog);
    if (!parsed.success) {
        for (const issue of parsed.error.issues)
            problems.push({ where: pathLabel(catalog, issue.path), message: issue.message });
        problems.push(...slugProblems(catalog));
        return { problems, exported: { units: [], courses: [] }, exercises: 0 };
    }
    problems.push(...checkOutline(catalog, options.outline ?? { units: UNITS, courses: COURSES }));
    const units: ExportedUnit[] = [];
    let count = 0;
    for (const unit of catalog.units) {
        const replays = options.replay?.(unit.slug) ?? true;
        const exercises: ExportedExercise[] = [];
        unit.exercises.forEach((entry, index) => {
            const where = exerciseId(unit.slug, entry.slug);
            const expected = accessByRule(catalog, unit.slug, index);
            if (entry.access !== expected)
                problems.push({
                    where,
                    message: `Access is ${entry.access}; the plan rules make it ${expected}`,
                });
            count++;
            if (!replays) return;
            const result = checkExercise(unit, entry, options);
            problems.push(...result.problems);
            exercises.push(result.exported);
        });
        if (!replays) continue;
        units.push({
            slug: unit.slug,
            title: unit.title,
            color: unit.color,
            icon: unit.icon,
            exercises,
        });
    }
    const courses = catalog.courses.map((c) => ({
        id: c.slug,
        title: c.title,
        free: c.free,
        units: [...c.units],
    }));
    return { problems, exported: { units, courses }, exercises: count };
}

/** The catalogue's units and courses are the outline's, in its order. */
export function checkOutline(
    catalog: Pick<Catalog, "units" | "courses">,
    outline: NonNullable<CheckerOptions["outline"]>,
): ContentProblem[] {
    const problems: ContentProblem[] = [];
    const units = new Set(catalog.units.map((u) => u.slug));
    const outlined = new Set(outline.units.map((u) => u.slug));
    for (const u of outline.units)
        if (!units.has(u.slug))
            problems.push({
                where: `unit ${u.slug}`,
                message: "The outline lists it but the catalogue has no such unit",
            });
    for (const u of catalog.units)
        if (!outlined.has(u.slug))
            problems.push({ where: `unit ${u.slug}`, message: "It isn't in the outline" });
    const order = catalog.units.map((u) => u.slug).filter((s) => outlined.has(s));
    const want = outline.units.map((u) => u.slug).filter((s) => units.has(s));
    if (order.join() !== want.join())
        problems.push({ where: "catalogue", message: "Units aren't in the outline's order" });

    const courses = new Map(catalog.courses.map((c) => [c.slug, c]));
    for (const c of outline.courses) {
        const found = courses.get(c.slug);
        if (!found) {
            problems.push({
                where: `course ${c.slug}`,
                message: "The outline lists it but the catalogue has no such course",
            });
            continue;
        }
        if (found.units.join() !== c.units.join())
            problems.push({
                where: `course ${c.slug}`,
                message: "Its units differ from the outline's",
            });
        if (found.free !== c.free)
            problems.push({ where: `course ${c.slug}`, message: "Free differs from the outline" });
    }
    const outlinedCourses = new Set(outline.courses.map((c) => c.slug));
    for (const c of catalog.courses) {
        if (!outlinedCourses.has(c.slug))
            problems.push({ where: `course ${c.slug}`, message: "It isn't in the outline" });
        for (const slug of c.units)
            if (!units.has(slug))
                problems.push({
                    where: `course ${c.slug}`,
                    message: `It lists ${slug}, which isn't a unit`,
                });
    }
    return problems;
}

interface ExerciseResult {
    readonly problems: ContentProblem[];
    readonly exported: ExportedExercise;
}

/** Replays one exercise: solutions pass, typed values fail, hints show. */
export function checkExercise(
    unit: Pick<Unit, "slug">,
    entry: ExerciseEntry,
    options: CheckerOptions,
): ExerciseResult {
    const id = exerciseId(unit.slug, entry.slug);
    const problems: ContentProblem[] = [];
    const main = options.formats(entry.format);
    if (!main) problems.push({ where: id, message: `No format called ${entry.format}` });
    const exported = (steps: ExportedStep[]): ExportedExercise => ({
        id,
        title: entry.title,
        access: entry.access,
        format: entry.format,
        formatIcon: main?.icon ?? "",
        level: LEVEL_LABELS[entry.level],
        minutes: entry.minutes,
        steps,
    });

    const steps: ExportedStep[] = [];
    const ready = entry.steps.every((step) => options.formats(step.format));
    entry.steps.forEach((step, i) => {
        const where = `${id}, step ${String(i + 1)}`;
        const say = (message: string) => problems.push({ where, message });
        const format = options.formats(step.format);
        if (!format) say(`No format called ${step.format}`);
        for (const message of format?.validate?.(step) ?? []) say(message);
        for (const name of unknownShortcuts(step)) say(`[[${name}]] isn't a shortcut`);
        if ((step.hints?.length ?? 0) > MAX_HINTS)
            say(`It has ${String(step.hints?.length)} hints; only ${String(MAX_HINTS)} can show`);
        if (new Set(step.hints).size !== (step.hints?.length ?? 0)) say("Two hints are the same");
        const checked = format?.checked ?? true;
        if (!checked && step.hints?.length)
            say("It has hints, but a step that isn't checked never shows them");
        if (checked && !step.solution?.length) say("It has no solution");
        steps.push({
            format: step.format,
            title: step.title,
            checked,
            checksFormulas: false,
            hints: Math.min(step.hints?.length ?? 0, MAX_HINTS),
            keys: copyShortcuts(step),
            solution: [...(step.solution ?? [])],
            ...(drill.is(step)
                ? {
                      drill: drillItems(step).map((item) =>
                          item.shortcut !== undefined
                              ? { id: item.id, shortcut: item.shortcut }
                              : { id: item.id, sequence: item.sequence },
                      ),
                  }
                : {}),
        });
    });
    if (!ready) return { problems, exported: exported(steps) };

    const session = new StepSession(entry, { formats: options.formats });
    for (const [i, step] of entry.steps.entries()) {
        const where = `${id}, step ${String(i + 1)}`;
        const say = (message: string) => problems.push({ where, message });
        const state = session.state;
        const checked = state.format?.checked ?? true;
        if (checked) {
            if (session.runChecks()?.ok) say("Its checks pass before anything is done");
            problems.push(...probeHints(session, step).map((message) => ({ where, message })));
        }
        const before = state.sheet?.clone() ?? null;
        const { unhandled } = replayStep(session);
        for (const action of unhandled) say(`The checker can't play ${actionLabel(action)}`);
        if (checked && !session.state.passed) {
            const failure = session.runChecks()?.first;
            say(
                failure
                    ? `The solution doesn't pass: ${messageText(failure.message, "win")}`
                    : "The solution doesn't pass",
            );
            return { problems, exported: exported(steps) };
        }

        const after = session.state.sheet;
        const typed = checked && before && after ? typedCells(step, before, after) : [];
        if (typed.length && after) {
            const typedValues = typed.map((cell) => ({
                do: "enter" as const,
                cell,
                text: valueText(after.value(cell)),
            }));
            const exportedStep = steps[i];
            if (exportedStep) steps[i] = { ...exportedStep, checksFormulas: true, typedValues };
            // The same values written as constant formulas, such as "=18.2", must fail too.
            const asFormulas = typed.map((cell) => ({
                do: "enter" as const,
                cell,
                text: constantFormula(after.value(cell)),
            }));
            const found = [
                ...probeTyped(entry, i, typedValues, options),
                ...probeTyped(entry, i, asFormulas, options).map((m) =>
                    m.replace("Typed values", "Constant formulas"),
                ),
            ];
            problems.push(...[...new Set(found)].map((message) => ({ where, message })));
        }
        session.next();
    }
    if (!session.state.done) problems.push({ where: id, message: "It doesn't finish" });
    session.destroy();
    return { problems, exported: exported(steps) };
}

/** Takes every hint the step has and confirms each shows its own words. */
function probeHints(session: StepSession, step: StepBase): string[] {
    const hints = (step.hints ?? []).slice(0, MAX_HINTS);
    const problems: string[] = [];
    for (const [i, text] of hints.entries()) {
        if (!session.state.hintAvailable) {
            problems.push(`Hint ${String(i + 1)} can't be reached`);
            break;
        }
        session.hint();
        if (session.state.hint?.message.detail !== text)
            problems.push(`Hint ${String(i + 1)} shows something else`);
    }
    return problems;
}

/**
 * Cells where a typed value must fail: those the solution wrote a formula into that the checks
 * require formulas in, or that a value or formula check reads. A formula the sheet starts with is
 * setup, so typing over it isn't a way to answer.
 */
function typedCells(step: StepBase, before: ExerciseSheet, after: ExerciseSheet): string[] {
    const checks = step.checks ?? [];
    const label = (sheet: string, addr: string) =>
        sheet === after.firstSheet ? addr : `${sheet}!${addr}`;
    const read = new Set(
        checks.filter(readsValues).flatMap((c) => {
            const { sheet, addrs } = after.resolve(c.cells);
            return addrs.map((a) => label(sheet, a));
        }),
    );
    const out = new Set<string>();
    for (const ref of formulaCells(checks)) {
        const { sheet, addrs } = after.resolve(ref);
        for (const addr of addrs) {
            const input = after.getInput(sheet, addr);
            if (input.startsWith("=") && input !== before.getInput(sheet, addr))
                out.add(label(sheet, addr));
        }
    }
    for (const sheet of after.sheets())
        for (const addr of after.usedCells(sheet)) {
            const input = after.getInput(sheet, addr);
            const cell = label(sheet, addr);
            if (input.startsWith("=") && input !== before.getInput(sheet, addr) && read.has(cell))
                out.add(cell);
        }
    return [...out];
}

const readsValues = (c: Check): c is Extract<Check, { kind: "value" | "formula" }> =>
    c.kind === "value" || c.kind === "formula";

function constantFormula(value: Parameters<typeof valueText>[0]): string {
    if (typeof value === "string") return `="${value.replace(/"/g, '""')}"`;
    return `=${valueText(value)}`;
}

/** Opens the exercise at a step, types the values, presses Check, then plays the solution. */
function probeTyped(
    entry: ExerciseEntry,
    index: number,
    typedValues: readonly SolutionAction[],
    options: CheckerOptions,
): string[] {
    const session = new StepSession(entry, { formats: options.formats });
    try {
        for (let i = 0; i < index; i++) {
            replayStep(session);
            session.next();
        }
        const { sheet, step } = session.state;
        if (!sheet) return [];
        const driver = new SheetDriver(sheet, step.start ?? sheet.spec.start ?? "A1");
        for (const action of typedValues) driver.apply(action);
        session.check();
        const passed = () => session.state.passed;
        if (passed()) return ["Typed values pass where it asks for formulas"];
        replayStep(session);
        if (!passed()) return ["The solution doesn't pass after typed values"];
        return [];
    } finally {
        session.destroy();
    }
}

function copyOf(step: StepBase): string[] {
    return [
        step.task ?? "",
        step.concept ?? "",
        ...(step.keys ?? []).flatMap(([label, keys]) => [label, keys]),
    ];
}

/** Shortcuts the step's task, concept and key list name, which the task head shows. */
function copyShortcuts(step: StepBase): ShortcutId[] {
    const ids = copyOf(step).flatMap((text) =>
        [...text.matchAll(SHORTCUT_MARK)].map((m) => m[1] ?? ""),
    );
    return [...new Set(ids.filter(isShortcutId))];
}

function unknownShortcuts(step: StepBase): string[] {
    const texts = [
        ...copyOf(step),
        step.title,
        step.kicker ?? "",
        step.idle ?? "",
        ...(step.hints ?? []),
        step.pass?.lead ?? "",
        step.pass?.detail ?? "",
    ];
    const names = texts.flatMap((t) => [...t.matchAll(SHORTCUT_MARK)].map((m) => m[1] ?? ""));
    return [...new Set(names.filter((n) => !isShortcutId(n)))];
}

function actionLabel(action: SolutionAction): string {
    switch (action.do) {
        case "enter":
            return `enter ${action.text} in ${action.cell}`;
        case "select":
            return `select ${action.range}`;
        case "keys":
            return `the ${action.shortcut} shortcut`;
        case "press":
            return `press ${action.key}`;
        case "type":
            return `type ${action.text}`;
        case "click":
            return `click ${action.testid}${action.value === undefined ? "" : ` ${action.value}`}`;
    }
}

/** Exercise slugs that break the slug rule; the schema only says the exercise doesn't fit. */
function slugProblems(catalog: Catalog): ContentProblem[] {
    return catalog.units.flatMap((unit) =>
        unit.exercises.flatMap((ex) => {
            const message = Slug.safeParse(ex.slug).error?.issues[0]?.message;
            return message ? [{ where: `${unit.slug}/${ex.slug}`, message }] : [];
        }),
    );
}

/** Names the unit, exercise or course a schema issue is about. */
function pathLabel(catalog: Catalog, path: readonly PropertyKey[]): string {
    const [group, i, sub, j] = path;
    if (group === "units" && typeof i === "number") {
        const unit = catalog.units[i];
        const slug = unit?.slug ?? `unit ${String(i + 1)}`;
        if (sub === "exercises" && typeof j === "number")
            return `${slug}/${unit?.exercises[j]?.slug ?? `exercise ${String(j + 1)}`}`;
        return `unit ${slug}`;
    }
    if (group === "courses" && typeof i === "number")
        return `course ${catalog.courses[i]?.slug ?? String(i + 1)}`;
    return "catalogue";
}
