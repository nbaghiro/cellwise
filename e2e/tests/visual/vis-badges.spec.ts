import { ATTR, BADGE } from "../../src/contract/testids";
import {
    attachReference,
    expect,
    REFERENCES,
    selector,
    snapshot,
    surface,
    test,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, VIS-BADGES. The badge harness renders every badge kind at every
// size, earned and not yet, in dev and test builds; baselines come from CI and are approved against
// .scratchpad/badges.

const BADGE_HARNESS = "/dev/badges";
const KINDS = ["exercise", "unit", "course"];
const SIZES = ["22", "40", "64", "96", "140"];
const STATES = ["earned", "not-yet"];

surface("VIS-BADGES", () => {
    test("VIS-BADGES-01 every badge kind, size and state matches the postmark art", async ({
        page,
    }) => {
        await page.goto(BADGE_HARNESS);
        for (const kind of KINDS) {
            for (const size of SIZES) {
                for (const state of STATES) {
                    const css = `${selector(BADGE.art, ATTR.badge, kind)}[${ATTR.size}="${size}"][${ATTR.state}="${state}"]`;
                    const badge = page.locator(css).first();
                    await expect(badge, `${kind} ${size} ${state}`).toBeVisible();
                    const box = await badge.boundingBox();
                    expect(Math.round(box?.width ?? 0), `${kind} ${size}px wide`).toBe(
                        Number(size),
                    );
                    await snapshot(page, "VIS-BADGES", `${kind}-${size}-${state}`, {
                        target: badge,
                    });
                }
            }
        }
        await snapshot(page, "VIS-BADGES", "sheet", { fullPage: true });
        const [ref] = REFERENCES["VIS-BADGES"] ?? [];
        if (ref) await attachReference(page, ref, "badges");
    });
});
