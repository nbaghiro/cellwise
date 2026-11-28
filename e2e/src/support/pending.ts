import { test } from "@playwright/test";
import { isSurfaceId, SURFACES, surfacesIn } from "../surfaces";
import type { Milestone, SurfaceId } from "../surfaces";

export type Target = SurfaceId | Milestone;

// CELLWISE_E2E_FORCE runs pending tests anyway: a comma-separated list of surface ids and
// milestones, or "all". It's for a worker checking its surface before flipping it live.
const forced = new Set(
    (process.env["CELLWISE_E2E_FORCE"] ?? "")
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean),
);

/** True when the target's surfaces are marked live in surfaces.ts, or forced on. */
export function isLive(target: Target): boolean {
    if (forced.has("all") || forced.has(target)) return true;
    if (isSurfaceId(target)) {
        const surface = SURFACES[target];
        return surface.live || forced.has(surface.milestone);
    }
    const ids = surfacesIn(target);
    return ids.length > 0 && ids.every((id) => SURFACES[id].live);
}

function describe(target: Target): string {
    return isSurfaceId(target) ? `${target} (${SURFACES[target].milestone})` : target;
}

/**
 * Marks the current test, or every test in the current describe block, as fixme until all the
 * targets are live. Takes surface ids, milestones, or both.
 */
export function pending(...targets: Target[]): void {
    const waiting = targets.filter((target) => !isLive(target));
    test.fixme(waiting.length > 0, `Waiting on ${waiting.map(describe).join(", ")}`);
}

/** A describe block for one surface, titled with its id and pending until it's live. */
export function surface(id: SurfaceId, body: () => void): void {
    test.describe(`${id} ${SURFACES[id].title}`, () => {
        pending(id);
        body();
    });
}
