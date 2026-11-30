import { defineFormat, FormatRegistry } from "@cellwise/exercises";
import type { Check, SheetSpec, StepBase } from "@cellwise/exercises";
import { describe, expect, it } from "vitest";
import { checkCatalog } from "./checker";
import type { CheckerOptions } from "./checker";
import type { CourseOutline, UnitOutline } from "./outline";
import type { Catalog, ExerciseEntry } from "./schema";

// Fixture formats and a two-unit catalogue, so the checker is tested before any unit is written.

const base = { family: "learn" as const, description: "Test." };
const sample = { format: "guided", steps: [{ format: "guided", title: "x" }] };
const guided = defineFormat({
    ...base,
    id: "guided",
    label: "Guided build",
    icon: "footprints",
    kicker: "Do it",
    sample,
});
const challenge = defineFormat({
    ...base,
    id: "challenge",
    label: "Formula challenge",
    icon: "target",
    kicker: "Challenge",
    live: false,
    sample,
});
const concept = defineFormat({
    ...base,
    id: "concept",
    label: "Concept",
    icon: "lightbulb",
    kicker: "The idea",
    checked: false,
    sample,
});
interface ChoiceStep extends StepBase {
    readonly answer: string;
}
const choice = defineFormat<ChoiceStep>({
    ...base,
    id: "choice",
    label: "Choice",
    icon: "list-checks",
    kicker: "Choose",
    sample,
    validate: (step) => (step.answer ? [] : ["A choice needs an answer"]),
    replay: (step, action, session) => {
        if (action.do !== "click") return false;
        if (action.value === step.answer) session.pass();
        else session.fail({ lead: "Not that one." });
        return true;
    },
});

const FORMATS = FormatRegistry.fromModules(
    Object.fromEntries(
        [guided, challenge, concept, choice].map((f) => [`./${f.id}.ts`, { default: f }]),
    ),
);
const options = (outline?: CheckerOptions["outline"]): CheckerOptions => ({
    formats: (id) => FORMATS.get(id),
    outline: outline ?? OUTLINE,
});

const SHEET: SheetSpec = {
    cells: {
        A1: "Item",
        B1: "Price",
        C1: "Qty",
        D1: "Total",
        A2: "Pens",
        B2: 2,
        C2: 10,
        A3: "Pads",
        B3: 4,
        C3: 3,
        A4: "Ink",
        B4: 7,
        C4: 2,
    },
};

const totals: Check = {
    kind: "value",
    cells: "D2:D4",
    expect: { formula: "=B2*C2" },
    formula: true,
};

const totalsStep = (patch: Partial<StepBase> = {}): StepBase =>
    guided.step({
        title: "Work out each total",
        task: "Multiply price by quantity in `D2`, then fill down with [[fillDown]].",
        checks: [totals],
        hints: [
            "A total is price times quantity.",
            "Start with `=B2*C2`.",
            "Type `=B2*C2` in `D2`, select `D2:D4` and press [[fillDown]].",
        ],
        solution: [
            { do: "enter", cell: "D2", text: "=B2*C2" },
            { do: "select", range: "D2:D4" },
            { do: "keys", shortcut: "fillDown" },
        ],
        ...patch,
    });

const entry = (slug: string, patch: Partial<ExerciseEntry> = {}): ExerciseEntry => ({
    slug,
    title: "Totals",
    description: "Multiply and fill.",
    level: "starter",
    minutes: 4,
    icon: "sigma",
    access: "free",
    format: "guided",
    sheet: SHEET,
    steps: [
        concept.step({ title: "A formula follows its data", task: "Read this." }),
        totalsStep(),
    ],
    ...patch,
});

const unit = (slug: string, exercises: ExerciseEntry[]) => ({
    slug,
    title: slug,
    blurb: "A unit.",
    icon: "sigma",
    color: "#0b3d6e",
    planned: 5,
    exercises,
});

const OUTLINE = {
    units: [
        { slug: "basics", title: "basics", blurb: "", icon: "sigma", color: "#000000", planned: 5 },
        {
            slug: "formulas",
            title: "formulas",
            blurb: "",
            icon: "sigma",
            color: "#000000",
            planned: 5,
        },
    ] satisfies UnitOutline[],
    courses: [
        {
            slug: "starter",
            title: "Starter",
            description: "",
            icon: "sprout",
            free: true,
            units: ["basics"],
        },
        {
            slug: "core",
            title: "Core",
            description: "",
            icon: "book",
            free: false,
            units: ["basics", "formulas"],
        },
    ] satisfies CourseOutline[],
};

function catalogOf(formulas: ExerciseEntry[], basics: ExerciseEntry[] = [entry("first")]): Catalog {
    return {
        units: [unit("basics", basics), unit("formulas", formulas)],
        courses: OUTLINE.courses.map((c) => ({
            ...c,
            description: "A course.",
            units: [...c.units],
        })),
    };
}

const problemsOf = (formulas: ExerciseEntry[], basics?: ExerciseEntry[]) =>
    checkCatalog(catalogOf(formulas, basics), options()).problems;

const messages = (formulas: ExerciseEntry[]) => problemsOf(formulas).map((p) => p.message);

describe("checkCatalog", () => {
    it("passes a sound catalogue and exports it for the e2e suite", () => {
        const report = checkCatalog(
            catalogOf([entry("totals"), entry("again", { access: "pro" })]),
            options(),
        );
        expect(report.problems).toEqual([]);
        expect(report.exercises).toBe(3);
        const exercise = report.exported.units[1]?.exercises[0];
        expect(exercise).toMatchObject({
            id: "formulas/totals",
            format: "guided",
            formatIcon: "footprints",
            level: "Starter",
            minutes: 4,
        });
        expect(exercise?.steps[0]).toMatchObject({
            checked: false,
            checksFormulas: false,
            hints: 0,
        });
        expect(exercise?.steps[1]).toMatchObject({
            format: "guided",
            checked: true,
            checksFormulas: true,
            hints: 3,
            keys: ["fillDown"],
            typedValues: [
                { do: "enter", cell: "D2", text: "20" },
                { do: "enter", cell: "D3", text: "12" },
                { do: "enter", cell: "D4", text: "14" },
            ],
        });
        expect(report.exported.courses[0]).toEqual({
            id: "starter",
            title: "Starter",
            free: true,
            units: ["basics"],
        });
    });

    it("replays only the units asked for, but checks access on every unit", () => {
        const broken = totalsStep({ solution: [{ do: "enter", cell: "D2", text: "1" }] });
        const catalog = catalogOf([entry("totals", { steps: [broken] }), entry("again")]);
        const report = checkCatalog(catalog, {
            ...options(),
            replay: (slug) => slug === "basics",
        });
        expect(report.exported.units.map((u) => u.slug)).toEqual(["basics"]);
        expect(report.exercises).toBe(3);
        expect(report.problems.map((p) => p.where)).toEqual(["formulas/again"]);
    });

    it("names the exercise and step when a solution doesn't pass", () => {
        const broken = totalsStep({
            solution: [
                { do: "enter", cell: "D2", text: "=B2+C2" },
                { do: "select", range: "D2:D4" },
                { do: "keys", shortcut: "fillDown" },
            ],
        });
        const problems = problemsOf([entry("totals", { steps: [broken] })]);
        expect(problems).toHaveLength(1);
        expect(problems[0]?.where).toBe("formulas/totals, step 1");
        expect(problems[0]?.message).toMatch(/^The solution doesn't pass: /);
    });

    it("fails a step whose checks let typed values through", () => {
        const lax = totalsStep({
            checks: [{ kind: "value", cells: "D2:D4", expect: { formula: "=B2*C2" } }],
        });
        expect(messages([entry("totals", { steps: [lax] })])).toEqual([
            "Typed values pass where it asks for formulas",
            "Constant formulas pass where it asks for formulas",
        ]);
    });

    it("fails a step whose checks let a constant written as a formula through", () => {
        const lax = totalsStep({ checks: [{ kind: "formula", cells: "D2:D4" }] });
        expect(messages([entry("totals", { steps: [lax] })])).toEqual([
            "Constant formulas pass where it asks for formulas",
        ]);
    });

    it("probes typed values on a later step from the sheet the earlier steps left", () => {
        const first = totalsStep({
            checks: [{ ...totals, cells: "D2" }],
            solution: [{ do: "enter", cell: "D2", text: "=B2*C2" }],
        });
        const second = totalsStep({
            sheet: "keep",
            checks: [{ kind: "value", cells: "D3:D4", expect: { formula: "=B3*C3" } }],
            solution: [
                { do: "select", range: "D2:D4" },
                { do: "keys", shortcut: "fillDown" },
            ],
        });
        const problems = problemsOf([entry("totals", { steps: [first, second] })]);
        expect(problems).toEqual([
            {
                where: "formulas/totals, step 2",
                message: "Typed values pass where it asks for formulas",
            },
            {
                where: "formulas/totals, step 2",
                message: "Constant formulas pass where it asks for formulas",
            },
        ]);
    });

    it("waits for Check on formats that aren't live", () => {
        const step = challenge.step({ ...totalsStep(), format: "challenge" } as Omit<
            StepBase,
            "format"
        >);
        expect(problemsOf([entry("totals", { format: "challenge", steps: [step] })])).toEqual([]);
    });

    it("replays clicks through the format and runs its validation", () => {
        const pick = (answer: string, value: string) =>
            choice.step({
                title: "Which one sums?",
                answer,
                solution: [{ do: "click", testid: "fmt-choice-option", attr: "data-value", value }],
            });
        expect(messages([entry("pick", { format: "choice", steps: [pick("b", "b")] })])).toEqual(
            [],
        );
        expect(messages([entry("pick", { format: "choice", steps: [pick("b", "a")] })])).toEqual([
            "The solution doesn't pass",
        ]);
        expect(messages([entry("pick", { format: "choice", steps: [pick("", "")] })])).toContain(
            "A choice needs an answer",
        );
    });

    it("reports what it can't replay and steps without a solution", () => {
        const pressing = totalsStep({
            solution: [...(totalsStep().solution ?? []), { do: "press", key: "F9" }],
        });
        expect(messages([entry("totals", { steps: [pressing] })])).toEqual([
            "The checker can't play press F9",
        ]);
        expect(messages([entry("totals", { steps: [totalsStep({ solution: [] })] })])).toContain(
            "It has no solution",
        );
    });

    it("fails checks that hold before anything is done", () => {
        const already = totalsStep({ checks: [{ kind: "value", cells: "B2", expect: 2 }] });
        expect(messages([entry("totals", { steps: [already] })])).toContain(
            "Its checks pass before anything is done",
        );
    });

    it("finds hints that can't show", () => {
        const four = totalsStep({ hints: ["One.", "Two.", "Three.", "Four."] });
        const twice = totalsStep({ hints: ["Same.", "Same."] });
        const unchecked = concept.step({ title: "Read", hints: ["Never seen."] });
        expect(messages([entry("totals", { steps: [four] })])).toEqual([
            "It has 4 hints; only 3 can show",
        ]);
        expect(messages([entry("totals", { steps: [twice] })])).toEqual(["Two hints are the same"]);
        expect(messages([entry("totals", { steps: [unchecked] })])).toEqual([
            "It has hints, but a step that isn't checked never shows them",
        ]);
    });

    it("rejects formats and shortcuts that don't exist", () => {
        const odd = totalsStep({ task: "Press [[fillDwn]]." });
        expect(messages([entry("totals", { steps: [odd] })])).toEqual([
            "[[fillDwn]] isn't a shortcut",
        ]);
        expect(
            messages([
                entry("totals", { format: "pivot", steps: [{ ...totalsStep(), format: "pivot" }] }),
            ]),
        ).toEqual(["No format called pivot", "No format called pivot"]);
    });

    it("holds every exercise to the Free and Pro rules", () => {
        const problems = problemsOf(
            [entry("totals", { access: "pro" }), entry("again")],
            [entry("first"), entry("second", { access: "pro" })],
        );
        expect(problems).toEqual([
            { where: "basics/second", message: "Access is pro; the plan rules make it free" },
            { where: "formulas/totals", message: "Access is pro; the plan rules make it free" },
            { where: "formulas/again", message: "Access is free; the plan rules make it pro" },
        ]);
    });

    it("validates slugs and names where the bad one is", () => {
        const report = checkCatalog(catalogOf([entry("Bad Slug")]), options());
        expect(report.problems).toEqual([
            {
                where: "formulas/Bad Slug",
                message:
                    "An exercise needs a slug, title, description, level, minutes, icon, access, format and steps",
            },
            { where: "formulas/Bad Slug", message: "Use lower-case words joined by hyphens" },
        ]);
    });

    it("checks the catalogue against the outline", () => {
        const catalog = catalogOf([entry("totals")]);
        const outline = {
            units: [...OUTLINE.units].reverse(),
            courses: [
                ...OUTLINE.courses,
                { ...OUTLINE.courses[0], slug: "keys", units: ["keyboard"] } as CourseOutline,
            ],
        };
        const extra = { ...OUTLINE.units[0], slug: "charts" } as UnitOutline;
        expect(
            checkCatalog(catalog, options({ ...outline, units: [...outline.units, extra] }))
                .problems,
        ).toEqual([
            {
                where: "unit charts",
                message: "The outline lists it but the catalogue has no such unit",
            },
            { where: "catalogue", message: "Units aren't in the outline's order" },
            {
                where: "course keys",
                message: "The outline lists it but the catalogue has no such course",
            },
        ]);
        const unknown = {
            ...catalog,
            courses: [
                ...catalog.courses,
                { ...catalog.courses[0], slug: "keys", units: ["keyboard"] },
            ],
        } as Catalog;
        expect(checkCatalog(unknown, options()).problems).toEqual([
            { where: "course keys", message: "Course keys lists keyboard, which isn't a unit" },
        ]);
    });
});
