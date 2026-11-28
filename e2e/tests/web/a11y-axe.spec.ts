import type { Page } from "@playwright/test";
import {
    ATTR,
    BILLING,
    ERROR,
    NOTFOUND,
    PLAYER,
    PROFILE,
    SHELL,
    STEPSTRIP,
} from "../../src/contract/testids";
import {
    APP_ROUTES,
    expect,
    expectNoAxeViolations,
    item,
    personaProgress,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";
import type { Persona } from "../../src/support";
import { IDS, outline } from "../api/api-stand-ins";
import { openAccountMenu, signIn, signInForm } from "./acct-helpers";
import { openUpgrade, toCheckout } from "./bill-helpers";
import { THROW_MESSAGE, throwInScreen } from "./obs-helpers";

// Ids from .docs/e2e-surfaces.md, A11Y-AXE. A11Y-AXE-04 (the site) is in tests/site.

// A11Y-AXE-05 throws inside a screen on purpose to reach the error screen.
test.use({ allowedErrors: [THROW_MESSAGE] });

const SCREENS = [
    APP_ROUTES.library,
    APP_ROUTES.course(IDS.starterCourse),
    APP_ROUTES.unit(IDS.unit),
    APP_ROUTES.exercise(IDS.firstOfUnit),
    APP_ROUTES.badges,
    APP_ROUTES.reference,
    APP_ROUTES.referenceFn(IDS.fn),
    APP_ROUTES.profile,
];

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

/** Formats answered by picking an option, so a pass can be found by trying each one. */
const OPTION_FORMATS: Record<string, string> = {
    predict: "fmt-predict-option",
    choice: "fmt-choice-card",
    chart: "fmt-chart-pick",
};

async function axeScreen(page: Page, path: string, label: string) {
    await page.goto(path);
    await expect(tid(page, SHELL.screen), label).toBeVisible();
    await expect(tid(page, SHELL.screen).getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoAxeViolations(page);
}

const primary = (page: Page) => tid(page, PLAYER.primary);

surface("A11Y-AXE", () => {
    test("A11Y-AXE-01 every app screen has no violations for three personas", async ({ page }) => {
        const catalog = await outline(page.request);
        await page.goto(APP_ROUTES.library);
        for (const persona of ["fresh", "midway", "complete"] as Persona[]) {
            const state = JSON.stringify(personaProgress(persona, catalog));
            await page.evaluate(
                ([key, value]) => {
                    localStorage.setItem(key, value);
                },
                [STORAGE.progress, state] as const,
            );
            for (const path of SCREENS) await axeScreen(page, path, `${persona} ${path}`);
        }
    });

    test("A11Y-AXE-02 every format before and after its check has no violations", async ({
        page,
    }) => {
        for (const format of FORMATS) {
            await page.goto(APP_ROUTES.harnessFormat(format));
            await expect(tid(page, PLAYER.stage), format).toBeVisible();
            await expectNoAxeViolations(page);

            // A check with nothing done fails on every format that has a Check button.
            if ((await primary(page).innerText()).trim() === "Check") {
                await primary(page).click();
                await expect(tid(page, PLAYER.feedback), format).toHaveAttribute(
                    ATTR.state,
                    /bad|live/,
                );
                await expectNoAxeViolations(page);
            }

            const option = OPTION_FORMATS[format];
            if (option) {
                // Try each option on a fresh load until one passes, then scan the pass state.
                for (let i = 0; i < 6; i++) {
                    await page.goto(APP_ROUTES.harnessFormat(format));
                    const choice = item(page, option, ATTR.option, String(i));
                    if ((await choice.count()) === 0) break;
                    await choice.click();
                    await primary(page).click();
                    const feedback = tid(page, PLAYER.feedback);
                    await expect(feedback).toHaveAttribute(ATTR.state, /ok|bad/);
                    await expectNoAxeViolations(page);
                    if ((await feedback.getAttribute(ATTR.state)) === "ok") break;
                }
            }
        }
    });

    test("A11Y-AXE-03 open menus, dialogs, toasts and the step strip have no violations", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.unit(IDS.unit));
        await item(page, BILLING.lock, ATTR.exercise, IDS.pro).click();
        await expect(tid(page, BILLING.upgradeDialog)).toBeVisible();
        await expectNoAxeViolations(page);
        await page.keyboard.press("Escape");

        const handle = `axe-${test.info().project.name}`;
        await signIn(page, test.info(), { plan: "pro", publicProfile: true, handle });
        await page.goto(APP_ROUTES.library);
        await openAccountMenu(page);
        await expectNoAxeViolations(page);
        await page.keyboard.press("Escape");

        await page.goto(APP_ROUTES.profile);
        await tid(page, PROFILE.shareLink).click();
        await expect(tid(page, SHELL.toast)).toBeVisible();
        await expectNoAxeViolations(page);

        await page.goto(APP_ROUTES.exercise(IDS.pro));
        const toggle = tid(page, STEPSTRIP.toggle);
        if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await expectNoAxeViolations(page);
    });

    test("A11Y-AXE-05 sign-in, billing returns, not-found and error screens have no violations", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.signIn);
        await expect(signInForm(page).root).toBeVisible();
        await expectNoAxeViolations(page);

        await page.goto("/nothing-here");
        await expect(tid(page, NOTFOUND.root)).toBeVisible();
        await expectNoAxeViolations(page);

        await page.goto(APP_ROUTES.library);
        await throwInScreen(page);
        await expect(tid(page, ERROR.root)).toBeVisible();
        await expectNoAxeViolations(page);

        await signIn(page, test.info(), { plan: "free" });
        await page.goto(APP_ROUTES.library);
        await toCheckout(page, await openUpgrade(page));
        await page.getByRole("button", { name: "Pay" }).click();
        await expect(tid(page, BILLING.success)).toBeVisible();
        await expectNoAxeViolations(page);

        await page.goto(APP_ROUTES.library);
        await toCheckout(page, await openUpgrade(page));
        await page.getByRole("button", { name: "Cancel" }).click();
        await expect(tid(page, BILLING.cancelled)).toBeVisible();
        await expectNoAxeViolations(page);
    });
});
