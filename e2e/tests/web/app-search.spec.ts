import { ATTR, EXTABLE, LIBRARY, PLAYER, SEARCH } from "../../src/contract/testids";
import {
    APP_ROUTES,
    attrs,
    expect,
    pending,
    readOutline,
    SheetGrid,
    shellScreen,
    surface,
    test,
    tid,
    unitOf,
} from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-SEARCH. Reference: simple/simple.js #sp-q, onSlash, exTable.

test.use({ pro: true });

surface("APP-SEARCH", () => {
    test("APP-SEARCH-01 / on Library focuses the search box without typing", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await expect(tid(page, SEARCH.shortcutHint)).toHaveText("/");
        await page.keyboard.press("/");
        await expect(tid(page, SEARCH.input)).toBeFocused();
        await expect(tid(page, SEARCH.input)).toHaveValue("");
    });

    test("APP-SEARCH-02 typing a function name lists matching exercises", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        pending("CONTENT-CATALOG");
        await tid(page, SEARCH.input).fill("sumifs");
        await expect(tid(page, LIBRARY.courses)).toBeHidden();
        await expect(tid(page, LIBRARY.units)).toBeHidden();
        const rows = tid(tid(page, SEARCH.results), EXTABLE.row);
        await expect(rows.first()).toBeVisible();
        const n = await rows.count();
        await expect(tid(page, SEARCH.summary)).toHaveText(
            `${String(n)} ${n === 1 ? "exercise matches" : "exercises match"} "sumifs"`,
        );
        await expect(rows.filter({ hasText: "SUMIFS" }).first()).toBeVisible();
        for (const row of await rows.all()) {
            await expect(tid(row, EXTABLE.title)).not.toBeEmpty();
            await expect(tid(row, EXTABLE.unit)).not.toBeEmpty();
            await expect(tid(row, EXTABLE.format).locator("svg[data-icon]")).toBeVisible();
            await expect(tid(row, EXTABLE.level)).toHaveText(/^(Starter|Core|Stretch)$/);
            await expect(tid(row, EXTABLE.time)).toHaveText(/^\d+ min$/);
            await expect(tid(row, EXTABLE.status)).not.toBeEmpty();
            await expect(tid(row, EXTABLE.action)).toHaveText(/^(Start|Continue|Do again)$/);
        }
    });

    test("APP-SEARCH-03 a unit name matches every exercise in that unit", async ({ page }) => {
        pending("CONTENT-CATALOG");
        const lookups = unitOf(await readOutline(page), "lookups");
        await page.goto(APP_ROUTES.library);
        await tid(page, SEARCH.input).fill("lookups");
        const results = tid(page, SEARCH.results);
        await expect(tid(results, EXTABLE.row).first()).toBeVisible();
        const found = await attrs(results, EXTABLE.row, ATTR.exercise);
        expect(found).toEqual(expect.arrayContaining([...lookups]));
    });

    test("APP-SEARCH-04 no match suggests what to try", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SEARCH.input).fill("zzzz");
        await expect(tid(page, SEARCH.empty)).toHaveText(
            "Nothing matches. Try a function name like SUMIFS, or a topic like charts.",
        );
        await expect(tid(page, EXTABLE.row)).toHaveCount(0);
    });

    test("APP-SEARCH-05 Escape clears the box and brings the library back", async ({ page }) => {
        await page.goto(APP_ROUTES.library);
        const input = tid(page, SEARCH.input);
        await input.fill("sumifs");
        await expect(tid(page, LIBRARY.courses)).toBeHidden();
        await page.keyboard.press("Escape");
        await expect(input).toHaveValue("");
        await expect(input).not.toBeFocused();
        await expect(tid(page, LIBRARY.courses)).toBeVisible();
        await expect(tid(page, LIBRARY.units)).toBeVisible();
    });

    test("APP-SEARCH-06 a result opens its exercise, and Back returns to Library", async ({
        page,
    }) => {
        await page.goto(APP_ROUTES.library);
        await tid(page, SEARCH.input).fill("sumifs");
        const row = tid(page, EXTABLE.row).first();
        const id = (await row.getAttribute(ATTR.exercise)) ?? "";
        await tid(row, EXTABLE.action).click();
        await expect(page).toHaveURL(new RegExp(`${APP_ROUTES.exercise(id)}$`));
        await expect(tid(page, PLAYER.root)).toBeVisible();
        await page.goBack();
        await expect(shellScreen(page)).toHaveAttribute(ATTR.screen, "library");
    });

    test("APP-SEARCH-07 / in a grid cell elsewhere doesn't move to search", async ({ page }) => {
        // A function's path, so its sheet shows at phone width too.
        await page.goto(APP_ROUTES.referenceFn("SUM"));
        const grid = new SheetGrid(page);
        await grid.focus();
        await page.keyboard.press("/");
        await expect(tid(page, SEARCH.input)).toHaveCount(0);
        // The sheet keeps focus: on the body, or in the editor when "/" starts typing in the cell.
        await expect(grid.root.locator(":focus")).toHaveCount(1);
    });
});
