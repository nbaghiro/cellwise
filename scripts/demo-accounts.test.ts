import { describe, expect, it } from "vitest";
import { Handle, planOf, trialEndsAt } from "../packages/contract/src/index";
import { catalog, findExercise } from "../packages/content/src/catalog";
import { DEMO_ACCOUNTS, demoHistory, pickerList } from "./demo-accounts";
import type { DemoHistory, Stage } from "./demo-accounts";

const NOW = new Date("2026-11-29T15:00:00.000Z");
const DAY = 86_400_000;

const history = (stage: Stage): DemoHistory => {
    const account = DEMO_ACCOUNTS.find((a) => a.stage === stage);
    if (!account) throw new Error(`No ${stage} account`);
    return demoHistory(account, NOW);
};

const done = (h: DemoHistory) => h.progress.filter((p) => p.finishedAt !== null);
const open = (h: DemoHistory) => h.progress.filter((p) => p.finishedAt === null);

function badges(h: DemoHistory) {
    const finished = new Set(done(h).map((p) => p.exerciseId));
    const units = catalog()
        .units.filter((u) => u.exercises.every((e) => finished.has(`${u.slug}/${e.slug}`)))
        .map((u) => u.slug);
    const courses = catalog()
        .courses.filter((c) => c.units.every((slug) => units.includes(slug)))
        .map((c) => c.slug);
    return { units, courses };
}

describe("the demo accounts", () => {
    it("covers every stage once, at our own domain, with valid handles", () => {
        expect(DEMO_ACCOUNTS.map((a) => a.stage)).toEqual([
            "new",
            "starter",
            "trial",
            "trial-ended",
            "pro",
            "pro-nearly-all",
            "lapsed",
        ]);
        for (const a of DEMO_ACCOUNTS) {
            expect(a.email).toMatch(/^demo\+[a-z-]+@cellwise\.app$/);
            if (a.handle !== null) expect(Handle.safeParse(a.handle).success).toBe(true);
        }
        expect(new Set(DEMO_ACCOUNTS.map((a) => a.email)).size).toBe(DEMO_ACCOUNTS.length);
    });

    it.each(DEMO_ACCOUNTS.map((a) => [a.stage, a] as const))(
        "%s: every id is in the catalogue, once, with times in order",
        (_, account) => {
            const h = demoHistory(account, NOW);
            const ids = h.progress.map((p) => p.exerciseId);
            expect(new Set(ids).size).toBe(ids.length);
            for (const p of h.progress) {
                expect(findExercise(p.exerciseId), p.exerciseId).toBeDefined();
                expect(p.openedAt.getTime()).toBeGreaterThanOrEqual(h.createdAt.getTime());
                expect(p.openedAt.getTime()).toBeLessThanOrEqual(NOW.getTime());
                if (p.finishedAt) {
                    expect(p.finishedAt.getTime()).toBeGreaterThan(p.openedAt.getTime());
                    expect(p.finishedAt.getTime()).toBeLessThan(NOW.getTime());
                }
            }
            const finishes = done(h).map((p) => p.finishedAt?.getTime() ?? 0);
            expect(finishes).toEqual([...finishes].sort((a, b) => a - b));
            if (h.trialStartedAt)
                expect(h.trialStartedAt.getTime()).toBeGreaterThan(h.createdAt.getTime());
        },
    );

    it.each(DEMO_ACCOUNTS.map((a) => [a.stage, a] as const))(
        "%s: Pro exercises were only finished while the trial or Pro was on",
        (_, account) => {
            const h = demoHistory(account, NOW);
            for (const p of done(h)) {
                if (findExercise(p.exerciseId)?.exercise.access !== "pro" || !p.finishedAt)
                    continue;
                expect(planOf(h, p.finishedAt), p.exerciseId).not.toBe("free");
            }
        },
    );

    it("gives each stage the plan, counts and badges it's meant to show", () => {
        const plan = (stage: Stage) => planOf(history(stage), NOW);

        const fresh = history("new");
        expect(fresh.progress).toEqual([]);
        expect(NOW.getTime() - fresh.createdAt.getTime()).toBeLessThan(DAY);
        expect(plan("new")).toBe("free");

        const starter = history("starter");
        expect(plan("starter")).toBe("free");
        expect(starter.trialStartedAt).toBeNull();
        expect(done(starter)).toHaveLength(13);
        expect(open(starter)).toHaveLength(2);
        const starterUnits = new Set(starter.progress.map((p) => p.exerciseId.split("/")[0]));
        expect([...starterUnits].sort()).toEqual(["formatting", "grid-basics"]);
        expect(badges(starter)).toEqual({ units: [], courses: [] });

        const trial = history("trial");
        expect(plan("trial")).toBe("trial");
        expect(Math.round((NOW.getTime() - (trial.trialStartedAt?.getTime() ?? 0)) / DAY)).toBe(5);
        expect(done(trial)).toHaveLength(25);
        const trialUnits = new Set(done(trial).map((p) => p.exerciseId.split("/")[0]));
        expect([...trialUnits].sort()).toEqual(["everyday-functions", "formulas", "lookups"]);
        expect(open(trial).length).toBeGreaterThan(0);

        const ended = history("trial-ended");
        expect(plan("trial-ended")).toBe("free");
        expect(trialEndsAt(ended.trialStartedAt)?.getTime()).toBeLessThan(NOW.getTime());
        expect(ended.proUntil).toBeNull();
        expect(badges(ended).units).toEqual(["grid-basics", "tables"]);

        const pro = history("pro");
        expect(plan("pro")).toBe("pro");
        expect(done(pro)).toHaveLength(90);
        expect(badges(pro).units).toHaveLength(6);
        expect(badges(pro).courses).toEqual(["starter"]);

        const nearly = history("pro-nearly-all");
        expect(plan("pro-nearly-all")).toBe("pro");
        expect(done(nearly)).toHaveLength(170);
        expect(badges(nearly).units).toHaveLength(13);
        expect(badges(nearly).courses).toEqual(["starter", "core", "cert", "data"]);

        const lapsed = history("lapsed");
        expect(plan("lapsed")).toBe("free");
        expect(Math.round((NOW.getTime() - (lapsed.proUntil?.getTime() ?? 0)) / DAY)).toBe(10);
        expect(done(lapsed)).toHaveLength(40);
        expect(badges(lapsed).courses).toEqual(["starter"]);
    });

    it("spreads the longer histories over weeks and months", () => {
        const span = (h: DemoHistory) => {
            const times = done(h).map((p) => p.finishedAt?.getTime() ?? 0);
            return (Math.max(...times) - Math.min(...times)) / DAY;
        };
        expect(span(history("starter"))).toBeGreaterThan(7);
        expect(span(history("pro"))).toBeGreaterThan(90);
        expect(span(history("pro-nearly-all"))).toBeGreaterThan(200);
        const days = new Set(
            done(history("pro")).map((p) => p.finishedAt?.toISOString().slice(0, 10)),
        );
        expect(days.size).toBeGreaterThan(30);
    });

    it("gives the same history for the same moment", () => {
        for (const a of DEMO_ACCOUNTS) expect(demoHistory(a, NOW)).toEqual(demoHistory(a, NOW));
    });

    it("prints the picker's list with each account's label, email and password", () => {
        const list: unknown = JSON.parse(pickerList("pw-123456"));
        expect(list).toEqual(
            DEMO_ACCOUNTS.map((a) => ({ label: a.label, email: a.email, password: "pw-123456" })),
        );
    });
});
