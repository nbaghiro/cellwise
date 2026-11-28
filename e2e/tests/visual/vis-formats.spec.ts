import { ATTR, PLAYER } from "../../src/contract/testids";
import {
    APP_ROUTES,
    attachReference,
    expect,
    item,
    REFERENCES,
    snapshot,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, VIS-FORMATS. Each format's sample plays in the format harness,
// with seed 7; baselines come from CI and are approved against .scratchpad/simple.

const FORMATS = [
    "concept",
    "guided",
    "predict",
    "explore",
    "fix",
    "challenge",
    "assemble",
    "choice",
    "format",
    "clean",
    "chart",
    "pivot",
    "drill",
    "run",
    "case",
    "exam-task",
];

/** Formats answered by picking an option, so a pass is found by trying each in turn. */
const OPTION_FORMATS: Record<string, string> = {
    predict: "fmt-predict-option",
    choice: "fmt-choice-card",
    chart: "fmt-chart-pick",
};

surface("VIS-FORMATS", () => {
    test.beforeEach(async ({ seedRandom }) => {
        await seedRandom(7);
    });

    test("VIS-FORMATS-01 every format at its first step matches its baseline", async ({ page }) => {
        for (const format of FORMATS) {
            await page.goto(APP_ROUTES.harnessFormat(format));
            await expect(tid(page, PLAYER.stage), format).toBeVisible();
            await snapshot(page, "VIS-FORMATS", `${format}-first`);
        }
        const [ref] = REFERENCES["VIS-FORMATS"] ?? [];
        if (ref) await attachReference(page, ref, "formats");
    });

    test("VIS-FORMATS-02 every format after a failed check and after a pass matches", async ({
        page,
    }) => {
        const primary = tid(page, PLAYER.primary);
        const feedback = tid(page, PLAYER.feedback);
        for (const format of FORMATS) {
            await page.goto(APP_ROUTES.harnessFormat(format));
            await expect(tid(page, PLAYER.stage), format).toBeVisible();
            if ((await primary.innerText()).trim() === "Check") {
                await primary.click();
                await expect(feedback, format).toHaveAttribute(ATTR.state, /bad|live/);
                await snapshot(page, "VIS-FORMATS", `${format}-failed`);
            }
            const option = OPTION_FORMATS[format];
            if (!option) continue;
            for (let i = 0; i < 6; i++) {
                await page.goto(APP_ROUTES.harnessFormat(format));
                const choice = item(page, option, ATTR.option, String(i));
                if ((await choice.count()) === 0) break;
                await choice.click();
                await primary.click();
                await expect(feedback).toHaveAttribute(ATTR.state, /ok|bad/);
                if ((await feedback.getAttribute(ATTR.state)) !== "ok") continue;
                await snapshot(page, "VIS-FORMATS", `${format}-passed`);
                break;
            }
        }
    });
});
