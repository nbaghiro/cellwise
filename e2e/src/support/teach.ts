import type { APIRequestContext, Browser, Page } from "@playwright/test";
import { TEACH } from "../contract/testids";
import { setServerTime } from "./account";
import { expect, test } from "./fixtures";
import { FIXED_NOW } from "./progress";
import { signInAs, testEmail } from "./stand-ins";
import type { Me } from "./stand-ins";
import { tid } from "./testid";

// The teacher side, built after launch. Its routes aren't in support/routes.ts yet.

export const TEACH_ROUTES = {
    class: "/class",
    sets: "/class/sets",
    join: "/join",
} as const;

export const TEACH_API = {
    /** POST { code }: the signed-in learner joins the class. */
    join: "/api/v1/classes/join",
} as const;

/** The join code shown on the teacher's class page. */
export async function joinCode(page: Page): Promise<string> {
    await page.goto(TEACH_ROUTES.class);
    const code = tid(page, TEACH.joinCode);
    await expect(code).toHaveText(/^[A-Z0-9]{3}-[A-Z0-9]{3}$/);
    return (await code.innerText()).trim();
}

/** Signs a learner in on a request context and joins the class through the API. */
export async function joinAs(
    request: APIRequestContext,
    email: string,
    name: string,
    code: string,
): Promise<Me> {
    const learner = await signInAs(request, email, { name, plan: "free" });
    expect((await request.post(TEACH_API.join, { data: { code } })).status()).toBe(200);
    return learner;
}

/** A second browser for a learner, signed in on the fixed clock. */
export async function learnerPage(browser: Browser, tag: string, name: string): Promise<Page> {
    const info = test.info();
    const baseURL = info.project.use.baseURL;
    const context = await browser.newContext(baseURL ? { baseURL } : {});
    const page = await context.newPage();
    await page.clock.install({ time: FIXED_NOW });
    await setServerTime(page, FIXED_NOW);
    await signInAs(page.request, testEmail(info, tag), { name, plan: "free" });
    return page;
}
