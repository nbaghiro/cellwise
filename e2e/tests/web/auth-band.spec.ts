import type { Page } from "@playwright/test";
import { AUTH } from "../../src/contract/testids";
import {
    APP_ROUTES,
    box,
    cellParts,
    expect,
    isPhone,
    STILL,
    surface,
    tabFromTo,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, AUTH-BAND. (desktop): hover and drag need a pointer and the
// computer layout, where the band is a live sheet.

const CW = 92;
const RH = 28;
const CELL = /^[A-Z]+\d+$/;
const MERGED = /^[A-Z]+\d+, merged$/;
const RANGE = /^([A-Z]+\d+):([A-Z]+\d+)\s+Count (\d+)$/;

const label = (page: Page) => tid(page, AUTH.bandSheetLabel);

async function labelAt(page: Page, x: number, y: number): Promise<string> {
    await page.mouse.move(x, y);
    await expect(label(page)).toHaveText(/\S/);
    return (await label(page).innerText()).trim();
}

async function openSignIn(page: Page): Promise<void> {
    await page.goto(APP_ROUTES.signIn);
    await expect(tid(page, AUTH.form)).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

/** A point in the band between the strip and the copy, clear of the merged cells. */
async function openSpot(page: Page): Promise<{ x: number; y: number }> {
    const band = await box(tid(page, AUTH.band));
    const line = await box(tid(page, AUTH.bandLine));
    const spot = { x: band.x + CW * 1.5, y: band.y + 64 + RH / 2 };
    expect(spot.y + RH * 4).toBeLessThan(line.y - RH / 2);
    return spot;
}

surface("AUTH-BAND", () => {
    test.use({ account: null });
    test.beforeEach(({ page }) => {
        test.skip(isPhone(page) || (page.viewportSize()?.width ?? 0) <= 1000, "Computer layout");
    });

    test("AUTH-BAND-01 the cell under the pointer is highlighted and named", async ({ page }) => {
        await openSignIn(page);
        const { x, y } = await openSpot(page);
        const here = await labelAt(page, x, y);
        expect(here).toMatch(CELL);
        const start = cellParts(here);
        expect(cellParts(await labelAt(page, x + CW, y))).toEqual({
            col: start.col + 1,
            row: start.row,
        });
        expect(cellParts(await labelAt(page, x, y + RH))).toEqual({
            col: start.col,
            row: start.row + 1,
        });
    });

    test("AUTH-BAND-02 the line and the sub-line sit in merged cells on the logo's column", async ({
        page,
    }) => {
        await openSignIn(page);
        for (const id of [AUTH.bandLine, AUTH.bandSub]) {
            const el = await box(tid(page, id));
            const centre = await labelAt(page, el.x + el.width / 2, el.y + el.height / 2);
            expect(centre).toMatch(MERGED);
            expect(centre.startsWith("B")).toBe(true);
            expect(await labelAt(page, el.x + 4, el.y + 4)).toBe(centre);
            expect(await labelAt(page, el.x + el.width - 4, el.y + el.height - 4)).toBe(centre);
        }
        const line = await box(tid(page, AUTH.bandLine));
        const brand = await box(tid(page, AUTH.brand));
        expect(Math.abs(line.x - brand.x)).toBeLessThanOrEqual(1);
        expect((line.x - 14) % CW).toBe(0);
    });

    test("AUTH-BAND-03 dragging selects a range with its count", async ({ page }) => {
        await openSignIn(page);
        const { x, y } = await openSpot(page);
        const from = cellParts(await labelAt(page, x, y));
        await page.mouse.down();
        await page.mouse.move(x + 3 * CW, y + 4 * RH, { steps: 6 });
        await expect(label(page)).toHaveText(RANGE);
        const [, a = "", b = "", count] = RANGE.exec((await label(page).innerText()).trim()) ?? [];
        await page.mouse.up();
        expect(count).toBe("20");
        expect(cellParts(a)).toEqual(from);
        expect(cellParts(b)).toEqual({ col: from.col + 3, row: from.row + 4 });
    });

    test("AUTH-BAND-04 a selection into the line grows to cover its merged cell", async ({
        page,
    }) => {
        await openSignIn(page);
        const line = await box(tid(page, AUTH.bandLine));
        const merged = (await labelAt(page, line.x + 10, line.y + 10)).replace(", merged", "");
        const start = cellParts(merged);
        const above = line.y - RH * 2;
        await labelAt(page, line.x + 10, above);
        await page.mouse.down();
        await page.mouse.move(line.x + 10, line.y + 10, { steps: 6 });
        await expect(label(page)).toHaveText(RANGE);
        const [, , b = ""] = RANGE.exec((await label(page).innerText()).trim()) ?? [];
        await page.mouse.up();
        const end = cellParts(b);
        expect(end.col).toBeGreaterThanOrEqual(start.col + 4);
        expect(end.row).toBeGreaterThan(start.row);
    });

    test("AUTH-BAND-05 after a resize the merged cells line up with the text again", async ({
        page,
    }) => {
        await openSignIn(page);
        await page.setViewportSize({ width: 1200, height: 800 });
        for (const id of [AUTH.bandLine, AUTH.bandSub]) {
            await expect
                .poll(async () => {
                    const el = await box(tid(page, id));
                    const first = await labelAt(page, el.x + 4, el.y + 4);
                    const last = await labelAt(page, el.x + el.width - 4, el.y + el.height - 4);
                    return MERGED.test(first) && first === last;
                })
                .toBe(true);
        }
    });

    test("AUTH-BAND-06 touch selects nothing", async ({ page }) => {
        await openSignIn(page);
        const { x, y } = await openSpot(page);
        await page.evaluate(
            ({ id, x, y, cw }) => {
                const band = document.querySelector(`[data-testid="${id}"]`);
                if (!band) throw new Error("No band");
                const at = (type: string, dx: number) =>
                    new PointerEvent(type, {
                        bubbles: true,
                        pointerType: "touch",
                        isPrimary: true,
                        button: 0,
                        clientX: x + dx,
                        clientY: y,
                    });
                band.dispatchEvent(at("pointerdown", 0));
                for (let i = 1; i <= 3; i++) window.dispatchEvent(at("pointermove", i * cw));
                window.dispatchEvent(at("pointerup", 3 * cw));
            },
            { id: AUTH.band, x, y, cw: CW },
        );
        await expect(label(page)).toHaveText("");
    });

    test.describe(() => {
        test.use(STILL);

        test("AUTH-BAND-07 with reduced motion nothing in the band moves", async ({ page }) => {
            await openSignIn(page);
            const { x, y } = await openSpot(page);
            expect(await labelAt(page, x, y)).toMatch(CELL);
            const moving = await page.evaluate((id) => {
                const band = document.querySelector(`[data-testid="${id}"]`);
                return document
                    .getAnimations()
                    .filter((a) => {
                        const target = (a.effect as KeyframeEffect | null)?.target;
                        return target instanceof Element && band?.contains(target);
                    })
                    .filter((a) => a.playState === "running").length;
            }, AUTH.band);
            expect(moving).toBe(0);
        });
    });

    test("AUTH-BAND-08 the sheet is hidden from screen readers and takes no focus", async ({
        page,
    }) => {
        await openSignIn(page);
        await expect(tid(page, AUTH.bandSheet)).toHaveAttribute("aria-hidden", "true");
        await expect(tid(page, AUTH.bandSheetLabel)).toHaveAttribute("aria-hidden", "true");
        await expect(tid(page, AUTH.bandSheet)).not.toHaveAttribute("tabindex", /.*/);
        // One press each: nothing in the band between them takes focus.
        await tabFromTo(page, tid(page, AUTH.brand), tid(page, AUTH.backToSite), 1);
        await expect(tid(page, AUTH.backToSite)).toBeFocused();
        await tabFromTo(page, tid(page, AUTH.backToSite), tid(page, AUTH.google), 1);
        await expect(tid(page, AUTH.google)).toBeFocused();
    });

    test("AUTH-BAND-09 at a narrow width the sheet is hidden and draws nothing", async ({
        page,
    }) => {
        await page.addInitScript((id) => {
            window.bandDraws = 0;
            const proto = CanvasRenderingContext2D.prototype;
            for (const name of ["clearRect", "fillRect", "strokeRect", "fillText"] as const) {
                const original = Object.getOwnPropertyDescriptor(proto, name)?.value as unknown;
                if (typeof original !== "function") continue;
                Object.defineProperty(proto, name, {
                    configurable: true,
                    value(this: CanvasRenderingContext2D, ...args: unknown[]) {
                        if (this.canvas.matches(`[data-testid="${id}"]`))
                            window.bandDraws = (window.bandDraws ?? 0) + 1;
                        Reflect.apply(original, this, args);
                    },
                });
            }
        }, AUTH.bandSheet);
        await openSignIn(page);
        await page.setViewportSize({ width: 800, height: 900 });
        await expect(tid(page, AUTH.bandSheet)).toBeHidden();
        await page.waitForTimeout(300);
        await page.evaluate(() => {
            window.bandDraws = 0;
        });
        for (let i = 0; i < 5; i++) await page.mouse.move(40 + i * 30, 30);
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => window.bandDraws ?? 0)).toBe(0);
    });
});
