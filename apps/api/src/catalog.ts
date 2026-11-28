// Content delivery: the catalogue outline for everyone, exercise bodies by plan, so Pro exercises
// only reach Pro and trial accounts, and a preview of any exercise for the read-only view. Content lives in @cellwise/content; this module
// also knows when an exercise joined a published unit, so a unit badge earned before stays earned.
import { createHash } from "node:crypto";
import { catalog as contentCatalog, exerciseId } from "@cellwise/content";
import type { Catalog, ExerciseEntry, Unit } from "@cellwise/content";
import type { SheetSpec, StepBase } from "@cellwise/exercises";
import { planOf } from "@cellwise/contract";
import { users } from "@cellwise/db";
import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { Hono } from "hono";
import { accountContext, requireStore } from "./auth";
import type { AccountDeps, AppEnv } from "./auth";
import { ApiFailure } from "./errors";
import { requireOpen } from "./limits";

/**
 * Exercises added to a unit after it was published, by id, with the date they went live. A learner
 * who finished the unit before that date keeps its badge. Add an entry when a release adds an
 * exercise to a unit people may have finished.
 */
export const ADDED: Readonly<Record<string, string>> = {};

/** Exercise ids taken out of the catalogue. Their badges stay, marked retired. */
export const RETIRED: readonly string[] = [];

export interface ExerciseInfo {
    readonly id: string;
    readonly unit: Unit;
    readonly index: number;
    readonly entry: ExerciseEntry;
    /** When it joined its unit; null for the unit's first release. */
    readonly since: Date | null;
}

export interface Content {
    readonly catalog: Catalog;
    /** Changes whenever any exercise, unit or course changes. */
    readonly version: string;
    exercise(id: string): ExerciseInfo | undefined;
    readonly exercises: readonly ExerciseInfo[];
    readonly retired: ReadonlySet<string>;
}

function build(
    catalog: Catalog,
    added: Readonly<Record<string, string>>,
    retired: Iterable<string>,
) {
    const exercises: ExerciseInfo[] = catalog.units.flatMap((unit) =>
        unit.exercises.map((entry, index) => {
            const id = exerciseId(unit.slug, entry.slug);
            const since = added[id] ? new Date(added[id]) : null;
            return { id, unit, index, entry, since };
        }),
    );
    const byId = new Map(exercises.map((e) => [e.id, e]));
    const version = createHash("sha256").update(JSON.stringify(catalog)).digest("hex").slice(0, 16);
    return {
        catalog,
        version,
        exercises,
        exercise: (id: string) => byId.get(id),
        retired: new Set(retired),
    } satisfies Content;
}

let base: Content | null = null;

/** The catalogue as shipped. */
export function shippedContent(): Content {
    base ??= build(contentCatalog(), ADDED, RETIRED);
    return base;
}

const TEST_CONTENT = "X-Cellwise-Test-Content";

/**
 * The content for this request. Under stand-ins a request can add an exercise to a unit, dated
 * now, or retire one, through X-Cellwise-Test-Content ("add=<id>", "retire=<id>").
 */
export function contentFor(c: Context<AppEnv>, deps: AccountDeps): Content {
    const header = deps.config.standIns ? c.req.header(TEST_CONTENT) : undefined;
    const shipped = shippedContent();
    if (!header) return shipped;
    const added: Record<string, string> = { ...ADDED };
    const retired = new Set(RETIRED);
    const units = shipped.catalog.units.map((u) => ({ ...u, exercises: [...u.exercises] }));
    for (const part of header.split(",")) {
        const [op, id = ""] = part.trim().split("=");
        const [unitSlug, slug] = id.split("/");
        const unit = units.find((u) => u.slug === unitSlug);
        if (!unit || !slug) continue;
        if (op === "add") {
            const model = unit.exercises[0];
            if (!model) continue;
            unit.exercises.push({ ...model, slug, title: `Added: ${slug}`, access: "pro" });
            added[id] = c.var.now.toISOString();
        } else if (op === "retire") {
            unit.exercises = unit.exercises.filter((e) => e.slug !== slug);
            retired.add(id);
        }
    }
    return build({ ...shipped.catalog, units }, added, retired);
}

/** The outline the app lists: no steps, checks, hints or solutions. */
export function outline(content: Content) {
    const { catalog } = content;
    return {
        version: content.version,
        courses: catalog.courses.map((c) => ({
            id: c.slug,
            title: c.title,
            units: [...c.units],
            free: c.free,
        })),
        units: catalog.units.map((u) => ({
            slug: u.slug,
            title: u.title,
            exercises: u.exercises.map((e) => ({
                id: exerciseId(u.slug, e.slug),
                title: e.title,
                format: e.format,
                level: e.level,
                minutes: e.minutes,
                free: e.access === "free",
            })),
        })),
    };
}

const PREVIEW_FIELDS = ["title", "kicker", "task", "keys", "start", "layout"] as const;

/**
 * The read-only view of an exercise. Every step keeps only its title, as a plain guided step; the
 * first checked step also keeps its task, key tips and the sheet it starts on. No checks, hints,
 * solutions, answers or format fields that give them away.
 */
export function preview(entry: ExerciseEntry): { format: string; steps: StepBase[] } {
    const { steps } = entry;
    const at = Math.max(
        0,
        steps.findIndex((s) => (s.checks?.length ?? 0) > 0),
    );
    const step = steps[at];
    let sheet: SheetSpec | undefined;
    for (let i = at; i >= 0 && !sheet; i--) {
        const own = steps[i]?.sheet;
        if (own && own !== "keep") sheet = own;
    }
    sheet ??= entry.sheet;
    const kept: Record<string, unknown> = {};
    for (const key of PREVIEW_FIELDS) if (step?.[key] !== undefined) kept[key] = step[key];
    return {
        format: "guided",
        steps: steps.map((s, i): StepBase =>
            i === at
                ? { ...kept, format: "guided", title: s.title, ...(sheet ? { sheet } : {}) }
                : { format: "guided", title: s.title },
        ),
    };
}

const etagOf = (body: string) =>
    `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`;

const matches = (header: string | undefined, etag: string) =>
    header
        ?.split(",")
        .map((t) => t.trim().replace(/^W\//, ""))
        .some((t) => t === etag || t === "*") ?? false;

export function catalogRoutes(deps: AccountDeps) {
    const app = new Hono<AppEnv>();
    app.use(accountContext(deps));

    app.get("/catalog", (c) => {
        const body = JSON.stringify(outline(contentFor(c, deps)));
        const etag = etagOf(body);
        c.header("ETag", etag);
        c.header("Cache-Control", "no-cache");
        if (deps.config.standIns) c.header("Vary", TEST_CONTENT, { append: true });
        if (matches(c.req.header("if-none-match"), etag)) return c.body(null, 304);
        return c.body(body, 200, { "Content-Type": "application/json" });
    });

    app.get("/exercises/:unit/:slug", async (c) => {
        const content = contentFor(c, deps);
        const info = content.exercise(`${c.req.param("unit")}/${c.req.param("slug")}`);
        if (!info) throw new ApiFailure(404, "not_found");
        if (info.entry.access === "pro") {
            const session = await c.var.session();
            const row = session
                ? (
                      await requireStore(deps)
                          .select()
                          .from(users)
                          .where(eq(users.id, session.identity.id))
                  )[0]
                : undefined;
            requireOpen("pro", planOf(row ?? null, c.var.now));
            c.header("Cache-Control", "private, no-store");
        } else {
            c.header("Cache-Control", "no-cache");
        }
        const { entry } = info;
        return c.json({
            ...entry,
            id: info.id,
            unit: info.unit.slug,
            free: entry.access === "free",
            version: content.version,
        });
    });

    // Anyone may read the preview, which is all the read-only view of a Pro exercise shows.
    app.get("/exercises/:unit/:slug/preview", (c) => {
        const content = contentFor(c, deps);
        const info = content.exercise(`${c.req.param("unit")}/${c.req.param("slug")}`);
        if (!info) throw new ApiFailure(404, "not_found");
        const { entry } = info;
        c.header("Cache-Control", "no-cache");
        return c.json({
            id: info.id,
            unit: info.unit.slug,
            slug: entry.slug,
            title: entry.title,
            description: entry.description,
            level: entry.level,
            minutes: entry.minutes,
            icon: entry.icon,
            access: entry.access,
            free: entry.access === "free",
            version: content.version,
            preview: true,
            ...preview(entry),
        });
    });

    return app;
}
