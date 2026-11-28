import type { Page } from "@playwright/test";
import {
    ATTR,
    BILLING,
    DONE,
    EXTABLE,
    FMT,
    GRID,
    LIBRARY,
    PLAYER,
    REFERENCE,
    SHELL,
} from "../../src/contract/testids";
import { APP_ROUTES, expect, isPhone, item, surface, test, tid } from "../../src/support";
import { IDS } from "../api/api-stand-ins";
import { signIn } from "./acct-helpers";
import { expectFocusVisible, tabStops, tabTo } from "./a11y-helpers";

// Ids from .docs/e2e-surfaces.md, A11Y-KEYBOARD. A11Y-KEYBOARD-07 (the site) is in tests/site.

/** Leaves the grid with Escape, then tabs to the footer's primary button and presses Enter. */
async function pressPrimary(page: Page, label: RegExp) {
    const primary = tid(page, PLAYER.primary);
    await expect(primary).toHaveText(label);
    await page.keyboard.press("Escape");
    await tabTo(page, primary);
    await page.keyboard.press("Enter");
}

const typeAndEnter = async (page: Page, text: string) => {
    await page.keyboard.type(text);
    await page.keyboard.press("Enter");
};

const nextColumn = (addr: string) => {
    const [, col = "A", row = "1"] = /^([A-Z]+)(\d+)$/.exec(addr) ?? [];
    return `${String.fromCharCode(col.charCodeAt(0) + 1)}${row}`;
};

surface("A11Y-KEYBOARD", () => {
    test.beforeEach(({ page }) => {
        test.skip(isPhone(page), "Keyboard journeys need a keyboard");
    });

    test("A11Y-KEYBOARD-01 library to a finished exercise with the keyboard alone", async ({
        page,
    }) => {
        await signIn(page, test.info(), { plan: "pro" });
        await page.goto(APP_ROUTES.library);

        const unit = item(page, LIBRARY.unitCard, ATTR.unit, IDS.unit).getByRole("link").first();
        await tabTo(page, unit, 120);
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.unit(IDS.unit)}$`));

        const row = item(page, EXTABLE.row, ATTR.exercise, IDS.pro);
        await tabTo(page, tid(row, EXTABLE.action), 120);
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(IDS.pro)}$`));

        // Lock it with $ from .scratchpad/simple/lt-learn.js: each step starts on its first cell.
        const grid = tid(page, GRID.root);
        await expect(grid).toHaveAttribute(ATTR.state, "ready");
        await expect(tid(page, GRID.body)).toBeFocused();
        await expect(tid(grid, GRID.nameBox)).toHaveText("D2");
        await typeAndEnter(page, "=B2*C2");
        await pressPrimary(page, /Continue/);

        await expect(tid(grid, GRID.nameBox)).toHaveText("D2");
        await page.keyboard.press("ArrowDown");
        for (const r of [3, 4, 5, 6]) await typeAndEnter(page, `=B${String(r)}*C${String(r)}`);
        await pressPrimary(page, /Continue/);

        // The predict step: number keys pick, and the answer is option 2, =D4*G3.
        await page.keyboard.press("2");
        await expect(item(page, FMT.predict.option, ATTR.option, "1")).toHaveAttribute(
            "aria-checked",
            "true",
        );
        await tabTo(page, tid(page, PLAYER.primary));
        await page.keyboard.press("Enter");
        await pressPrimary(page, /Continue/);

        await expect(tid(grid, GRID.nameBox)).toHaveText("E2");
        for (const r of [2, 3, 4, 5, 6]) await typeAndEnter(page, `=D${String(r)}*$G$1`);
        await pressPrimary(page, /Continue/);

        await expect(tid(grid, GRID.nameBox)).toHaveText("E7");
        await typeAndEnter(page, "=SUM(E2:E6)");
        await pressPrimary(page, /Finish/);
        await expect(tid(page, DONE.root)).toBeVisible();
        await expectFocusVisible(page);
    });

    test("A11Y-KEYBOARD-02 tab order follows the screen and reaches nothing hidden", async ({
        page,
    }) => {
        for (const path of [
            APP_ROUTES.library,
            APP_ROUTES.unit(IDS.unit),
            APP_ROUTES.badges,
            APP_ROUTES.reference,
            APP_ROUTES.profile,
            APP_ROUTES.signIn,
        ]) {
            await page.goto(path);
            await expect(tid(page, SHELL.screen)).toBeVisible();
            // Regions come in reading order: skip link, top bar, rail, then the screen.
            const order: string[] = [SHELL.skipLink, SHELL.topbar, SHELL.rail, SHELL.screen];
            const stops = await tabStops(page, 40, order);
            expect(stops.length, path).toBeGreaterThan(3);
            for (const stop of stops) expect(stop.visible, `${path}: ${stop.label}`).toBe(true);
            const regions = stops.map((stop) => order.indexOf(stop.region));
            expect(regions, path).toEqual([...regions].sort((a, b) => a - b));

            // Inside the screen, stops in one column run top to bottom.
            const inScreen = stops.filter((stop) => stop.region === SHELL.screen);
            for (let i = 1; i < inScreen.length; i++) {
                const [a, b] = [inScreen[i - 1], inScreen[i]];
                if (!a || !b) continue;
                const sameColumn = b.x < a.x + a.width && a.x < b.x + b.width;
                if (sameColumn) {
                    expect(b.y + 2, `${path}: ${a.label} then ${b.label}`).toBeGreaterThanOrEqual(
                        a.y,
                    );
                }
            }
        }
    });

    test("A11Y-KEYBOARD-03 Tab moves between cells; Escape then Tab leaves the grid", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.referenceFn(IDS.fn));
        const sheet = tid(page, REFERENCE.sheet);
        const grid = tid(sheet, GRID.root);
        await expect(grid).toHaveAttribute(ATTR.state, "ready");
        await tabTo(page, tid(sheet, GRID.body));
        const nameBox = tid(sheet, GRID.nameBox);
        const start = (await nameBox.innerText()).trim();

        await page.keyboard.press("Tab");
        await expect(nameBox).toHaveText(nextColumn(start));
        await expect(tid(sheet, GRID.body)).toBeFocused();

        await page.keyboard.press("Escape");
        await page.keyboard.press("Tab");
        await expect(tid(sheet, GRID.body)).not.toBeFocused();
        expect(await grid.evaluate((el) => el.contains(document.activeElement))).toBe(false);
    });

    test("A11Y-KEYBOARD-04 arrows move within option groups and number keys pick", async ({
        page,
    }) => {
        const groups: [format: string, option: string][] = [
            ["predict", FMT.predict.option],
            ["choice", FMT.choice.card],
            ["chart", FMT.chart.pick],
        ];
        for (const [format, option] of groups) {
            await page.goto(APP_ROUTES.harnessFormat(format));
            const group = page.getByRole("radiogroup");
            await expect(group, format).toBeVisible();
            const first = item(page, option, ATTR.option, "0");
            await tabTo(page, first);
            await page.keyboard.press("ArrowDown");
            const second = item(page, option, ATTR.option, "1");
            await expect(second, format).toBeFocused();
            await expect(second, format).toHaveAttribute("aria-checked", "true");
            await page.keyboard.press("ArrowUp");
            await expect(first, format).toBeFocused();

            await page.keyboard.press("3");
            await expect(item(page, option, ATTR.option, "2"), format).toHaveAttribute(
                "aria-checked",
                "true",
            );
            await expect(second, format).toHaveAttribute("aria-checked", "false");
        }
    });

    test("A11Y-KEYBOARD-05 the pivot builds by keyboard with R, C, V and F", async ({ page }) => {
        await page.goto(APP_ROUTES.harnessFormat("pivot"));
        const field = (name: string) => item(page, FMT.pivot.field, ATTR.field, name);
        const zone = (name: string) => item(page, FMT.pivot.zone, ATTR.zone, name);

        await tabTo(page, field("Region"));
        await page.keyboard.press("r");
        await expect(zone("rows")).toContainText("Region");

        await tabTo(page, field("Revenue"));
        await page.keyboard.press("v");
        await expect(zone("vals")).toContainText("Revenue");

        await tabTo(page, field("Quarter"));
        await page.keyboard.press("f");
        await expect(zone("filter")).toContainText("Quarter");

        const table = tid(page, FMT.pivot.table);
        await expect(table).toContainText(/Sum of Revenue/);
        await expect(table).toContainText(/Total/);
        await tabTo(page, tid(page, FMT.pivot.answer).first());
        await page.keyboard.press("Enter");
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, /ok|bad/);
    });

    test("A11Y-KEYBOARD-06 focus moves into a dialog, stays there and returns on close", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.unit(IDS.unit));
        const lock = item(page, BILLING.lock, ATTR.exercise, IDS.pro);
        await tabTo(page, lock, 120);
        await page.keyboard.press("Enter");

        const dialog = tid(page, BILLING.upgradeDialog);
        await expect(dialog).toBeVisible();
        const inside = () => dialog.evaluate((el) => el.contains(document.activeElement));
        expect(await inside()).toBe(true);
        for (let i = 0; i < 12; i++) {
            await page.keyboard.press(i % 3 === 2 ? "Shift+Tab" : "Tab");
            expect(await inside(), `focus stays in the dialog after ${String(i + 1)} presses`).toBe(
                true,
            );
            await expectFocusVisible(page);
        }
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(lock).toBeFocused();
    });
});
