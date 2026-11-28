import { test } from "@playwright/test";
import { SURFACES } from "../surfaces";
import type { SurfaceId } from "../surfaces";

// CELLWISE_E2E_FORCE runs pending tests anyway: a comma-separated list of surface ids, milestones
// from surfaces.ts, or "all". It's for a worker checking its surface before flipping it live.
const forced = new Set(
    (process.env["CELLWISE_E2E_FORCE"] ?? "")
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean),
);

/** True when the surface is marked live in surfaces.ts, or forced on. */
export function isLive(id: SurfaceId): boolean {
    const surface = SURFACES[id];
    return surface.live || forced.has("all") || forced.has(id) || forced.has(surface.milestone);
}

/**
 * Marks the current test, or every test in the current describe block, as fixme until every
 * surface named is live. Tests name surfaces only, never milestones, so a renumbered plan doesn't
 * leave stale ids in specs.
 */
export function pending(...ids: SurfaceId[]): void {
    const waiting = ids.filter((id) => !isLive(id));
    test.fixme(waiting.length > 0, `Waiting on ${waiting.join(", ")}`);
}

/** A describe block for one surface, titled with its id and pending until it's live. */
export function surface(id: SurfaceId, body: () => void): void {
    test.describe(`${id} ${SURFACES[id].title}`, () => {
        pending(id);
        body();
    });
}

/**
 * The body of a journey that is listed but not written yet. It fails when forced or flipped live,
 * so a surface can't go green on placeholders.
 */
export function notWritten(): never {
    throw new Error("Journey not written yet");
}
