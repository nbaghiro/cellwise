import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import type { LocalDrill, Os, ShortcutId } from "../../src/support";
import {
    APP_ROUTES,
    chord,
    expect,
    FIXED_NOW,
    label,
    selector,
    STORAGE,
    surface,
    test,
    tid,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-DRILL (desktop). The sample is the reference's "Today's
// drill" over five shortcuts the grid handles: fill down, AutoSum, currency, edit and jump down.

const NAMES: Record<string, ShortcutId> = {
    "Fill down": "fillDown",
    AutoSum: "autoSum",
    "Currency format": "currency",
    "Edit the active cell": "edit",
    "Jump to the last filled cell below": "jumpDown",
};

// Shortcuts the browser keeps for itself, which a page can't capture.
const RESERVED = [/^(Ctrl|Cmd)\+(W|T|N|Q|Tab)$/, /^(Ctrl|Cmd)\+Shift\+(W|T|N)$/, /^Alt\+F4$/];

const history = (keys: Record<string, { seen: number; missed: number }>): LocalDrill => ({
    version: 1,
    keys: Object.fromEntries(
        Object.entries(keys).map(([id, k]) => [id, { ...k, lastAt: FIXED_NOW.toISOString() }]),
    ),
});

const FILL_FIRST = history({
    fill: { seen: 6, missed: 5 },
    sum: { seen: 4, missed: 0 },
    cur: { seen: 4, missed: 0 },
    edit: { seen: 4, missed: 0 },
    jump: { seen: 4, missed: 0 },
});

async function seedDrill(page: Page, drill: LocalDrill): Promise<void> {
    await page.addInitScript(
        ([key, value]) => {
            try {
                if (sessionStorage.getItem(`${key}:seeded`)) return;
                localStorage.setItem(key, value);
                sessionStorage.setItem(`${key}:seeded`, "1");
            } catch {
                // Storage blocked: the drill runs on its default order.
            }
        },
        [STORAGE.drill, JSON.stringify(drill)] as const,
    );
}

async function open(page: Page): Promise<void> {
    await page.goto(APP_ROUTES.harnessFormat("drill"));
    await expect(tid(page, FMT.drill.card)).toBeVisible();
}

const osOf = async (page: Page): Promise<Os> =>
    (await page.evaluate(() => navigator.userAgent.includes("Mac"))) ? "mac" : "win";

async function currentName(page: Page): Promise<string> {
    const text = await tid(page, FMT.drill.card).innerText();
    const name = Object.keys(NAMES).find((n) => text.includes(n));
    if (!name) throw new Error(`No known shortcut on the card: ${text}`);
    return name;
}

/** Presses the right keys for the current card and returns its name. */
async function answer(page: Page, os: Os): Promise<string> {
    const name = await currentName(page);
    const id = NAMES[name];
    if (!id) throw new Error(`No chord for ${name}`);
    const before = await tid(page, FMT.drill.count).innerText();
    await page.keyboard.press(chord(id, os));
    await expect(tid(page, FMT.drill.count)).not.toHaveText(before);
    return name;
}

surface("FMT-DRILL", () => {
    test.skip(({ isMobile }) => isMobile, "Drills need a physical keyboard");

    test("FMT-DRILL-01 the queue starts with the weakest shortcut from the stored history", async ({
        page,
        seedRandom,
    }) => {
        await seedRandom(7);
        await seedDrill(
            page,
            history({
                jump: { seen: 6, missed: 3 },
                cur: { seen: 2, missed: 1 },
                edit: { seen: 5, missed: 1 },
                fill: { seen: 1, missed: 0 },
                sum: { seen: 8, missed: 0 },
            }),
        );
        await open(page);
        const order = await page
            .locator(selector(FMT.drill.queueItem))
            .evaluateAll((nodes, attr) => nodes.map((n) => n.getAttribute(attr)), ATTR.shortcut);
        expect(order).toEqual(["jump", "cur", "edit", "fill", "sum"]);
        await expect(tid(page, FMT.drill.count)).toHaveText(/^0 \/ \d+$/);
        await expect(tid(page, FMT.drill.card)).toContainText("Jump to the last filled cell below");
        await expect(tid(page, FMT.drill.keys)).toHaveText(
            new RegExp(
                label("jumpDown", await osOf(page))
                    .split("+")
                    .join(".*"),
            ),
        );
        await expect(tid(page, FMT.drill.last)).toHaveText("Keys you press appear here.");
    });

    test("FMT-DRILL-02 the right combo counts and moves to the next card", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("win");
        await seedDrill(page, FILL_FIRST);
        await open(page);
        await expect(tid(page, FMT.drill.card)).toContainText("Fill down");
        await page.keyboard.press("Control+D");
        await expect(tid(page, FMT.drill.last)).toContainText("You pressed");
        await expect(tid(page, FMT.drill.last)).toContainText("Ctrl+D");
        await expect(tid(page, FMT.drill.count)).toHaveText(/^1 \/ \d+$/);
        expect(await currentName(page)).not.toBe("Fill down");
    });

    test("FMT-DRILL-03 a wrong combo says what to press and the card comes back soon", async ({
        page,
    }) => {
        await seedDrill(page, FILL_FIRST);
        await open(page);
        const os = await osOf(page);
        await page.keyboard.press(chord("bold", os));
        const feedback = tid(page, PLAYER.feedback);
        await expect(feedback).toContainText(`You pressed ${label("bold", os)}.`);
        await expect(feedback).toContainText(`Fill down is ${label("fillDown", os)}. Try it now.`);
        await expect(tid(page, FMT.drill.count)).toHaveText(/^0 \/ \d+$/);
        expect(await currentName(page)).toBe("Fill down");

        expect(await answer(page, os)).toBe("Fill down");
        const next: string[] = [];
        for (let i = 0; i < 4; i++) next.push(await answer(page, os));
        expect(next).toContain("Fill down");
    });

    test("FMT-DRILL-04 a plain letter is ignored", async ({ page }) => {
        await seedDrill(page, FILL_FIRST);
        await open(page);
        await page.keyboard.press("a");
        await expect(tid(page, FMT.drill.last)).toHaveText("Keys you press appear here.");
        await expect(tid(page, FMT.drill.count)).toHaveText(/^0 \/ \d+$/);
        expect(await currentName(page)).toBe("Fill down");
    });

    test("FMT-DRILL-05 Skip moves the current card to the end", async ({ page }) => {
        await seedDrill(page, FILL_FIRST);
        await open(page);
        const skip = tid(page, PLAYER.primary);
        await expect(skip).toHaveText("Skip");
        await skip.click();
        expect(await currentName(page)).not.toBe("Fill down");
        await expect(tid(page, FMT.drill.count)).toHaveText(/^0 \/ \d+$/);
        const total = Number((await tid(page, FMT.drill.count).innerText()).split("/")[1]);
        const os = await osOf(page);
        const seen: string[] = [];
        for (let i = 0; i < total; i++) seen.push(await answer(page, os));
        expect(seen.at(-1)).toBe("Fill down");
    });

    test("FMT-DRILL-06 finishing the queue passes and shows the stats", async ({ page }) => {
        await seedDrill(page, FILL_FIRST);
        await open(page);
        const os = await osOf(page);
        const feedback = tid(page, PLAYER.feedback);
        for (let i = 0; i < 40; i++) {
            if ((await feedback.getAttribute(ATTR.state)) === "ok") break;
            await answer(page, os);
        }
        await expect(feedback).toHaveAttribute(ATTR.state, "ok");
        await expect(feedback).toContainText("Drill done:");
        const stats = tid(page, FMT.drill.stats);
        for (const head of ["Shortcut", "Reps", "Misses", "Best", "Average"])
            await expect(stats.getByRole("columnheader", { name: head })).toBeVisible();
        for (const name of Object.keys(NAMES))
            await expect(stats.getByRole("row", { name: new RegExp(name) })).toBeVisible();
    });

    test("FMT-DRILL-07 with the Mac setting the drill expects and shows Cmd", async ({
        page,
        setKeyboard,
    }) => {
        await setKeyboard("mac");
        await seedDrill(page, FILL_FIRST);
        await open(page);
        await expect(tid(page, FMT.drill.keys)).toContainText("Cmd");
        await page.keyboard.press("Control+D");
        await expect(tid(page, FMT.drill.count)).toHaveText(/^0 \/ \d+$/);
        await page.keyboard.press("Meta+D");
        await expect(tid(page, FMT.drill.last)).toContainText("Cmd+D");
        await expect(tid(page, FMT.drill.count)).toHaveText(/^1 \/ \d+$/);
    });

    test("FMT-DRILL-08 no card asks for a combo the browser keeps for itself", async ({ page }) => {
        await open(page);
        const os = await osOf(page);
        const total = Number((await tid(page, FMT.drill.count).innerText()).split("/")[1]);
        const combos = new Set<string>();
        for (let i = 0; i < total; i++) {
            const name = await currentName(page);
            const id = NAMES[name];
            if (id) combos.add(label(id, os));
            combos.add((await tid(page, FMT.drill.keys).innerText()).replace(/\s+/g, ""));
            await answer(page, os);
        }
        for (const combo of combos)
            expect(
                RESERVED.some((re) => re.test(combo)),
                `${combo} is reserved`,
            ).toBe(false);
    });
});
