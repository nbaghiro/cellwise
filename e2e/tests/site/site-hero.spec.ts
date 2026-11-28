import { SITE } from "../../src/contract/testids";
import {
    box,
    expect,
    homeCounts,
    isPhone,
    openHome,
    STILL,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-HERO.

const HEADLINE = "Excel practice in a real sheet, one short exercise at a time";
const SUB =
    /^(\d+) exercises from cell basics to [^,]+, all open from the start\. Finish one and you keep its badge\.$/;
const GREEN = "rgb(31, 77, 58)";
const WHITE = "rgb(255, 255, 255)";

surface("SITE-HERO", () => {
    test.use(STILL);

    test("SITE-HERO-01 a green band with gridlines carries the headline", async ({ page }) => {
        await openHome(page);
        const hero = tid(page, SITE.hero);
        const headline = tid(hero, SITE.headline);
        await expect(headline).toHaveText(HEADLINE);
        await expect(headline).toHaveJSProperty("tagName", "H1");
        await expect(headline.locator(".hl, mark")).toHaveText("real sheet");
        expect(await headline.evaluate((el) => getComputedStyle(el).color)).toBe(WHITE);
        const band = await hero.evaluate((root, green) => {
            const els = [root, ...root.querySelectorAll("*")];
            const styles = els.flatMap((el) => [
                getComputedStyle(el),
                getComputedStyle(el, "::before"),
                getComputedStyle(el, "::after"),
            ]);
            return {
                green: styles.some((s) => s.backgroundColor === green),
                gridlines: styles.some((s) => s.backgroundImage.includes("linear-gradient")),
            };
        }, GREEN);
        expect(band).toEqual({ green: true, gridlines: true });
    });

    test("SITE-HERO-02 the line under the headline counts the exercises from content", async ({
        page,
    }) => {
        await openHome(page);
        const sub = tid(page, SITE.sub);
        await expect(sub).toHaveText(SUB);
        const shown = Number(SUB.exec((await sub.innerText()).trim())?.[1]);
        const { exercises } = await homeCounts(page);
        expect(shown).toBe(exercises);
        expect(shown).toBeGreaterThan(0);
    });

    test("SITE-HERO-03 the headline and line sit in merged cells on a column line", async ({
        page,
    }) => {
        test.skip(isPhone(page), "Hover needs a pointer");
        await openHome(page);
        const label = tid(page, SITE.heroSheetLabel);
        const merged = /^[A-Z]+\d+, merged$/;
        const labels: string[] = [];
        for (const id of [SITE.headline, SITE.sub]) {
            const el = await box(tid(page, id));
            await page.mouse.move(el.x + 4, el.y + 4);
            await expect(label).toHaveText(merged);
            const name = (await label.innerText()).trim();
            await page.mouse.move(el.x + el.width - 4, el.y + el.height - 4);
            await expect(label).toHaveText(name);
            labels.push(name);
            // The merged cell starts on a column line just left of the text, not further out.
            await page.mouse.move(el.x - 24, el.y + el.height / 2);
            await expect(label).not.toHaveText(merged);
        }
        expect(labels[0]).not.toBe(labels[1]);
    });

    test("SITE-HERO-04 the background switcher doesn't ship", async ({ page }) => {
        await page.goto("/?bg=navy");
        await expect(tid(page, SITE.hero)).toBeVisible();
        await expect(page.locator(".bgsw")).toHaveCount(0);
        await expect(page).toHaveURL(/\?bg=navy$/);
        expect(await tid(page, SITE.headline).evaluate((el) => getComputedStyle(el).color)).toBe(
            WHITE,
        );
        expect(await page.evaluate(() => localStorage.getItem("cw-bg"))).toBeNull();
        expect(await page.evaluate(() => document.body.dataset["bg"] ?? null)).not.toBe("navy");
    });
});
