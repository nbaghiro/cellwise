import { ExerciseBody } from "@cellwise/contract";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { silent } from "./log";

const app = (standIns = false) =>
    createApp({
        config: loadConfig({ CELLWISE_STAND_INS: standIns ? "1" : "0" }),
        log: silent,
    });

interface Outline {
    version: string;
    units: { slug: string; exercises: { id: string; free: boolean }[] }[];
}

describe("GET /api/v1/catalog", () => {
    it("lists outlines with no steps, checks or solutions, and an ETag", async () => {
        const res = await app().request("/api/v1/catalog");
        expect(res.status).toBe(200);
        const text = await res.text();
        for (const secret of ['"steps"', '"checks"', '"solution"', '"hints"'])
            expect(text).not.toContain(secret);
        const body = JSON.parse(text) as Outline;
        expect(body.units.find((u) => u.slug === "formulas")?.exercises[0]?.free).toBe(true);
        const again = await app().request("/api/v1/catalog", {
            headers: { "If-None-Match": res.headers.get("etag") ?? "" },
        });
        expect(again.status).toBe(304);
    });

    it("adds and retires exercises for one request under stand-ins only", async () => {
        const headers = { "X-Cellwise-Test-Content": "add=formulas/new-one" };
        const ids = async (standIns: boolean) => {
            const res = await app(standIns).request("/api/v1/catalog", { headers });
            const body = (await res.json()) as Outline;
            return body.units.find((u) => u.slug === "formulas")?.exercises.map((e) => e.id);
        };
        expect(await ids(true)).toContain("formulas/new-one");
        expect(await ids(false)).not.toContain("formulas/new-one");
    });
});

describe("GET /api/v1/exercises/:id", () => {
    it("serves a free exercise to anyone, with the catalogue's version", async () => {
        const catalog = (await (await app().request("/api/v1/catalog")).json()) as Outline;
        const res = await app().request("/api/v1/exercises/formulas/order-of-operations");
        expect(res.status).toBe(200);
        const body = (await res.json()) as { version: string; steps: unknown[] };
        expect(body.version).toBe(catalog.version);
        expect(body.steps.length).toBeGreaterThan(0);
    });

    it("refuses a Pro exercise signed out, and doesn't know made-up ids", async () => {
        const pro = await app().request("/api/v1/exercises/formulas/lock-it-with-dollar");
        expect(pro.status).toBe(403);
        expect(await pro.json()).toEqual({ error: "plan_required" });
        const missing = await app().request("/api/v1/exercises/formulas/not-real");
        expect(missing.status).toBe(404);
    });
});

describe("GET /api/v1/exercises/:id/preview", () => {
    it("serves every Pro exercise's task and sheet with nothing that checks or answers it", async () => {
        const catalog = (await (await app().request("/api/v1/catalog")).json()) as Outline;
        const pro = catalog.units.flatMap((u) => u.exercises.filter((e) => !e.free));
        expect(pro.length).toBeGreaterThan(0);
        for (const { id } of pro) {
            const res = await app().request(`/api/v1/exercises/${id}/preview`);
            expect(res.status, id).toBe(200);
            const text = await res.text();
            for (const secret of [
                '"checks"',
                '"solution"',
                '"hints"',
                '"answer"',
                '"issues"',
                '"options"',
                '"explain"',
            ])
                expect(text, `${id} ${secret}`).not.toContain(secret);
            const body = ExerciseBody.parse(JSON.parse(text));
            expect(body).toMatchObject({ id, preview: true, format: "guided" });
            expect(body.steps.filter((step) => step["sheet"]).length).toBeLessThanOrEqual(1);
        }
    });

    it("keeps the starting sheet of the step it shows", async () => {
        const res = await app().request("/api/v1/exercises/formulas/lock-it-with-dollar/preview");
        const body = ExerciseBody.parse(await res.json());
        expect(body.steps).toHaveLength(5);
        expect(body.steps[0]?.["sheet"]).toBeDefined();
        expect(body.steps[0]?.["task"]).toBeDefined();
        expect(body.steps[1]).toEqual({ format: "guided", title: "Fill it down" });
    });
});
