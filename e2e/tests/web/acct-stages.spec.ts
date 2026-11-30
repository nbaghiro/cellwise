import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import {
    ATTR,
    BADGES,
    BILLING,
    LIBRARY,
    PLAYER,
    PROFILE,
    SETTINGS,
    SHELL,
} from "../../src/contract/testids";
import {
    APP_ROUTES,
    authForm,
    expect,
    item,
    requireStandIns,
    standInsOn,
    surface,
    test,
    tid,
} from "../../src/support";
import { API_TARGET } from "../../urls";

// Ids from .docs/e2e-surfaces.md, ACCT-STAGES. The accounts come from scripts/demo-accounts.ts,
// seeded once with pnpm demo:seed against this run's API and database, then signed into through
// the ordinary sign-in form. Only the web project runs them, since the seed resets these accounts.

const PASSWORD = "cellwise-demo";
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const email = (stage: string) => `demo+${stage}@cellwise.app`;

async function signInAs(page: Page, stage: string): Promise<void> {
    await page.goto(APP_ROUTES.signIn);
    const form = authForm(page);
    await form.email.fill(email(stage));
    await form.password.fill(PASSWORD);
    await form.submit.click();
    await expect(tid(page, SHELL.root)).toBeVisible();
}

const plan = (page: Page) => tid(page, SHELL.planChip);

async function expectTallies(page: Page, exercise: number, unit: number, course: number) {
    await page.goto(APP_ROUTES.badges);
    await expect(tid(page, BADGES.tallyExercise)).toContainText(`${String(exercise)}/`);
    await expect(tid(page, BADGES.tallyUnit)).toContainText(`${String(unit)}/`);
    await expect(tid(page, BADGES.tallyCourse)).toContainText(`${String(course)}/`);
}

async function expectContinue(page: Page, heading: string, count: number) {
    await page.goto(APP_ROUTES.library);
    const card = tid(page, LIBRARY.continueCard);
    await expect(card.getByRole("heading")).toHaveText(heading);
    await expect(tid(card, LIBRARY.continueItem)).toHaveCount(count);
}

async function expectReadOnly(page: Page, id: string) {
    await page.goto(APP_ROUTES.exercise(id));
    await expect(tid(page, PLAYER.task)).toBeVisible();
    await expect(tid(page, PLAYER.upgrade)).toBeVisible();
}

surface("ACCT-STAGES", () => {
    // The seed dates everything back from the real moment it runs, so the browser keeps real time.
    test.use({ account: null, clockAt: null });
    test.describe.configure({ mode: "serial" });

    test.beforeAll(() => {
        const info = test.info();
        if (!standInsOn || info.project.name !== "web") return;
        const database = process.env["CELLWISE_E2E_DATABASE"];
        execFileSync("pnpm", ["--dir", ROOT, "demo:seed"], {
            stdio: "pipe",
            env: {
                ...process.env,
                CELLWISE_STAND_INS: "1",
                CELLWISE_API_URL: API_TARGET,
                NEON_AUTH_BASE_URL: "",
                DEMO_ACCOUNT_PASSWORD: PASSWORD,
                ...(database ? { DATABASE_URL: database } : {}),
            },
        });
    });

    test.beforeEach(() => {
        const info = test.info();
        requireStandIns();
        test.skip(info.project.name !== "web", "The seed resets shared accounts, so web only");
        // Each journey signs in and opens several screens, some for the first time in the run.
        test.slow();
    });

    test("ACCT-STAGES-01 New: Free with nothing done", async ({ page }) => {
        await signInAs(page, "new");
        await expect(plan(page)).toHaveAttribute("data-plan", "free");
        await expectContinue(page, "A good first one", 1);
        await expectTallies(page, 0, 0, 0);
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, PROFILE.name)).toContainText("Noah Bennett");
        await expect(tid(page, PROFILE.handle)).not.toContainText("@");
    });

    test("ACCT-STAGES-02 Getting started: part of the starter course on Free", async ({ page }) => {
        await signInAs(page, "starter");
        await expect(plan(page)).toHaveAttribute("data-plan", "free");
        await expectContinue(page, "Continue", 2);
        await expectTallies(page, 13, 0, 0);
        await page.goto(APP_ROUTES.unit("formulas"));
        await expect(
            item(page, BILLING.lock, ATTR.exercise, "formulas/joining-text"),
        ).toBeVisible();
    });

    test("ACCT-STAGES-03 On a trial: 9 days left and 25 done", async ({ page }) => {
        await signInAs(page, "trial");
        await expect(plan(page)).toHaveAttribute("data-plan", "trial");
        await expect(tid(page, SHELL.trialBanner)).toContainText("9 days left");
        await expectContinue(page, "Continue", 3);
        await expectTallies(page, 25, 0, 0);
    });

    test("ACCT-STAGES-04 Trial ended: back on Free with badges kept", async ({ page }) => {
        await signInAs(page, "trial-ended");
        await expect(plan(page)).toHaveAttribute("data-plan", "free");
        await expect(tid(page, SHELL.trialBanner)).toHaveCount(0);
        await expectContinue(page, "Continue", 1);
        await expectTallies(page, 34, 2, 0);
        await expectReadOnly(page, "tables/name-a-table");
    });

    test("ACCT-STAGES-05 Pro, midway: 90 done and a public profile", async ({ page, browser }) => {
        await signInAs(page, "pro");
        await expect(plan(page)).toHaveAttribute("data-plan", "pro");
        await expectTallies(page, 90, 6, 1);
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, PROFILE.handle)).toContainText("@amara-osei");
        const visitor = await browser.newContext();
        const pub = await visitor.newPage();
        await pub.goto(new URL(APP_ROUTES.publicProfile("amara-osei"), page.url()).toString());
        await expect(pub.getByText("Amara Osei").first()).toBeVisible();
        await visitor.close();
    });

    test("ACCT-STAGES-06 Pro, nearly everything: 170 done on the Windows keyboard", async ({
        page,
    }) => {
        await signInAs(page, "pro-nearly-all");
        await expect(plan(page)).toHaveAttribute("data-plan", "pro");
        await expectTallies(page, 170, 13, 4);
        await page.goto(APP_ROUTES.profile);
        await expect(tid(page, PROFILE.handle)).toContainText("@kenji-watanabe");
        await expect(item(page, SETTINGS.keyboardOption, ATTR.value, "win")).toHaveAttribute(
            ATTR.state,
            "on",
        );
    });

    test("ACCT-STAGES-07 Lapsed: Free again with 40 done", async ({ page }) => {
        await signInAs(page, "lapsed");
        await expect(plan(page)).toHaveAttribute("data-plan", "free");
        await expectContinue(page, "A good first one", 1);
        await expectTallies(page, 40, 2, 1);
        await expectReadOnly(page, "formulas/other-sheets");
    });
});
