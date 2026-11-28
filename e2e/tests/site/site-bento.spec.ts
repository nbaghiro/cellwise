import type { Locator, Page } from "@playwright/test";
import { ATTR, GRID, SITE } from "../../src/contract/testids";
import {
    expect,
    item,
    onMac,
    openHome,
    selector,
    STILL,
    surface,
    test,
    texts,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-BENTO.

const CARDS = [
    ["checked", "Checked on the result"],
    ["open", "Every unit is open"],
    ["keys", "The same keys as Excel"],
    ["badges", "A badge for each exercise"],
    ["os", "Mac or Windows"],
    ["hints", "Hints in three steps"],
    ["cases", "Cases at the end of a unit"],
] as const;

type Card = (typeof CARDS)[number][0];

const card = (page: Page, value: Card) => item(page, SITE.featureCard, ATTR.value, value);

/** The cycling cards run only on screen, so a clock journey scrolls to its card first. */
async function onScreen(target: Locator): Promise<void> {
    await target.scrollIntoViewIfNeeded();
    // The IntersectionObserver reports on the next real frame, which the fake clock doesn't hold.
    await target.page().waitForTimeout(200);
}

const KEY_ROWS = ["Fill down", "Lock a reference", "AutoSum"];
const BAD_CELLS = ["B2", "C2", "D3", "B4", "C4", "D4", "A5"];

surface("SITE-BENTO", () => {
    test.describe("still", () => {
        test.use(STILL);

        test("SITE-BENTO-01 How it works shows seven cards", async ({ page }) => {
            await openHome(page);
            const features = tid(page, SITE.features);
            await expect(features).toContainText("How it works");
            await expect(features.getByRole("heading", { level: 2 })).toHaveText(
                "Built like the tool you're learning",
            );
            const cards = tid(features, SITE.featureCard);
            await expect(cards).toHaveCount(CARDS.length);
            const values = await cards.evaluateAll(
                (els, attr) => els.map((el) => el.getAttribute(attr)),
                ATTR.value,
            );
            expect(values).toEqual(CARDS.map(([value]) => value));
            for (const [value, title] of CARDS) {
                await expect(card(page, value).getByRole("heading", { level: 3 })).toHaveText(
                    title,
                );
            }
        });

        test("SITE-BENTO-03 Every unit is open shows a chip per unit, then Start anywhere", async ({
            page,
        }) => {
            await openHome(page);
            const rows = tid(page, SITE.unitRow);
            const names = (await texts(rows)).map((text) => text.split("\n")[0]?.trim() ?? "");
            expect(names.length).toBeGreaterThan(0);
            const open = card(page, "open");
            for (const name of names) await expect(open).toContainText(name);
            expect(await open.locator("svg").count()).toBeGreaterThanOrEqual(names.length);
            const chips = await open.innerText();
            const last = names.at(-1) ?? "";
            expect(chips.lastIndexOf("Start anywhere")).toBeGreaterThan(chips.lastIndexOf(last));
        });

        test("SITE-BENTO-04 Mac and Windows switch the combos", async ({ page }) => {
            await openHome(page);
            const os = card(page, "os");
            await os.getByRole("button", { name: "Mac", exact: true }).click();
            await expect(os).toContainText("Cmd");
            await expect(os).toContainText("Fill down");
            await expect(os).not.toContainText("F2");
            await os.getByRole("button", { name: "Windows", exact: true }).click();
            await expect(os).toContainText("Ctrl");
            await expect(os).toContainText("F2");
            await expect(os).not.toContainText("Cmd");
        });

        test("SITE-BENTO-05 hints come in three steps with the visitor's keys", async ({
            page,
        }) => {
            await openHome(page);
            const hints = card(page, "hints");
            const text = await hints.innerText();
            const order = ["Nudge", "More specific", "The answer"].map((step) =>
                text.indexOf(step),
            );
            expect(order.every((at) => at >= 0)).toBe(true);
            expect([...order].sort((a, b) => a - b)).toEqual(order);
            const mac = await onMac(page);
            await expect(hints).toContainText(mac ? "Cmd+T" : "F4");
            await expect(hints).not.toContainText(mac ? "F4" : "Cmd+T");
        });

        test("SITE-BENTO-06 the cases card shows a messy sheet with seven bad cells", async ({
            page,
        }) => {
            await openHome(page);
            const cases = card(page, "cases");
            const marked = cases.locator(selector(GRID.cell, ATTR.state, "wrong"));
            await expect(marked).toHaveCount(BAD_CELLS.length);
            const addrs = await marked.evaluateAll(
                (els, attr) => els.map((el) => el.getAttribute(attr)),
                ATTR.addr,
            );
            expect([...addrs].sort()).toEqual([...BAD_CELLS].sort());
            await expect(item(cases, GRID.cell, ATTR.addr, "B2")).toHaveText("north");
            await expect(item(cases, GRID.cell, ATTR.addr, "C4")).toHaveText("n/a");
        });

        test("SITE-BENTO-07 with reduced motion the cycling cards rest on their final state", async ({
            page,
        }) => {
            await openHome(page);
            const checked = card(page, "checked");
            const keys = card(page, "keys");
            await expect(checked.locator('[data-state="ok"]')).toContainText("=B2*C2");
            await expect(checked.locator('[data-state="bad"]')).toContainText("$54.00");
            const before = [await checked.innerHTML(), await keys.innerHTML()];
            await page.clock.runFor(10_000);
            expect([await checked.innerHTML(), await keys.innerHTML()]).toEqual(before);
        });

        test("SITE-BENTO-09 the badge card stacks earned postmarks with their names", async ({
            page,
        }) => {
            await openHome(page);
            const badges = card(page, "badges");
            const art = badges.locator("svg");
            expect(await art.count()).toBeGreaterThanOrEqual(3);
            expect(await badges.locator("svg text").count()).toBeGreaterThan(0);
            const hidden = await art.evaluateAll((els) =>
                els.every((el) => el.closest('[aria-hidden="true"]') !== null),
            );
            expect(hidden).toBe(true);
        });
    });

    test("SITE-BENTO-02 the result card changes inputs; the formula passes, 54 fails", async ({
        page,
        seedRandom,
    }) => {
        await seedRandom(7);
        await openHome(page);
        const checked = card(page, "checked");
        await onScreen(checked);
        await expect(checked).toContainText("$4.50");
        await expect(checked).toContainText("Both show $54.00 with the original inputs");
        await expect(checked.locator('[data-state="ok"], [data-state="bad"]')).toHaveCount(0);

        await page.clock.runFor(2200);
        await expect(checked.locator('[data-state="ok"]')).toContainText("=B2*C2");
        await expect(checked.locator('[data-state="ok"]').locator("svg")).toBeVisible();
        await expect(checked.locator('[data-state="bad"]')).toContainText("54");
        await expect(checked.locator('[data-state="bad"]')).toContainText("$54.00");
        await expect(checked.locator('[data-state="bad"]').locator("svg")).toBeVisible();
        await expect(checked).not.toContainText("$4.50");
        const first = await checked.innerText();

        await page.clock.runFor(2200);
        await expect.poll(() => checked.innerText()).not.toBe(first);
        await expect(checked.locator('[data-state="ok"]')).toContainText("=B2*C2");
    });

    test("SITE-BENTO-08 the keys card steps through its sequence on the clock", async ({
        page,
    }) => {
        await openHome(page);
        await onScreen(card(page, "keys"));
        const on = card(page, "keys").locator('[data-state="on"]');
        await expect(on).toHaveCount(1);
        await expect(on).toContainText(KEY_ROWS[0] ?? "");
        for (const row of [...KEY_ROWS.slice(1), KEY_ROWS[0] ?? ""]) {
            await page.clock.runFor(1400);
            await expect(on).toHaveCount(1);
            await expect(on).toContainText(row);
        }
    });
});
