import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AUTH } from "../../src/contract/testids";
import { APP_ROUTES, authForm, expect, surface, test, tid } from "../../src/support";
import { startsLocally } from "../../urls";

// Ids from .docs/e2e-surfaces.md, AUTH-PICKER. Runs in web-build, whose build leaves
// VITE_DEMO_ACCOUNTS unset.

const assets = fileURLToPath(new URL("../../../apps/web/dist/assets/", import.meta.url));

surface("AUTH-PICKER", () => {
    test.use({ account: null });

    test("AUTH-PICKER-06 without VITE_DEMO_ACCOUNTS the shortcut does nothing", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.signIn);
        await expect(authForm(page).form).toBeVisible();
        await page.keyboard.press("ControlOrMeta+Shift+KeyD");
        await page.waitForTimeout(300);
        await expect(tid(page, AUTH.accountPicker)).toHaveCount(0);

        test.skip(!startsLocally.webPreview, "The built files are only on disk for a local build");
        const scripts = readdirSync(assets).filter((f) => f.endsWith(".js"));
        expect(scripts.length).toBeGreaterThan(0);
        for (const file of scripts) {
            const code = readFileSync(`${assets}${file}`, "utf8");
            // The picker's own heading; its test ids ship anyway with the rest of AUTH.
            expect(code.includes("Accounts to sign in with"), file).toBe(false);
        }
    });
});
