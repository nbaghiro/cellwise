import type { Page } from "@playwright/test";
import { ATTR, FMT, PLAYER } from "../../src/contract/testids";
import { APP_ROUTES, expect, item, selector, surface, test, tid } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-PIVOT (desktop). Step 0 of the sample is the reference's "Best
// region for laptops": 24 sales rows (Region, Product, Quarter, Units, Revenue), and East is the
// answer once Region, Product and Revenue are placed.

type Zone = "filter" | "cols" | "rows" | "vals";

const listField = (page: Page, field: string) =>
    item(tid(page, FMT.pivot.fields), FMT.pivot.field, ATTR.field, field);
const zone = (page: Page, name: Zone) => item(page, FMT.pivot.zone, ATTR.zone, name);
const inZone = (page: Page, name: Zone, field: string) =>
    item(zone(page, name), FMT.pivot.field, ATTR.field, field);
const table = (page: Page) => tid(page, FMT.pivot.table);
const answer = (page: Page, value: string) => item(page, FMT.pivot.answer, ATTR.value, value);

async function placeByKey(page: Page, field: string, key: string): Promise<void> {
    await listField(page, field).focus();
    await page.keyboard.press(key);
}

async function grandTotal(page: Page): Promise<number> {
    const text = await table(page).locator("tfoot td").last().innerText();
    return Number(text.replace(/[$,]/g, ""));
}

surface("FMT-PIVOT", () => {
    test.skip(({ isMobile }) => isMobile, "PivotTables need a desktop");

    test.beforeEach(async ({ page }) => {
        await page.goto(APP_ROUTES.harnessFormat("pivot"));
        await expect(tid(page, FMT.pivot.root)).toBeVisible();
    });

    test("FMT-PIVOT-01 the sample shows fields, four areas, an empty table and the answers", async ({
        page,
    }) => {
        await expect(tid(page, FMT.pivot.fields).locator(selector(FMT.pivot.field))).toHaveCount(5);
        for (const field of ["Region", "Product", "Quarter", "Units", "Revenue"])
            await expect(listField(page, field)).toBeVisible();
        const zones: [Zone, string][] = [
            ["filter", "Filters"],
            ["cols", "Columns"],
            ["rows", "Rows"],
            ["vals", "Values"],
        ];
        for (const [name, label] of zones) await expect(zone(page, name)).toContainText(label);
        await expect(table(page)).toContainText("Add a number field to Values to see totals.");
        await expect(tid(page, FMT.pivot.root)).toContainText(
            "Which region earned the most from laptops?",
        );
        for (const region of ["North", "South", "East", "West"])
            await expect(answer(page, region)).toBeVisible();
    });

    test("FMT-PIVOT-02 dragging Region to Rows and Revenue to Values builds the table", async ({
        page,
    }) => {
        await listField(page, "Region").dragTo(zone(page, "rows"));
        await listField(page, "Revenue").dragTo(zone(page, "vals"));
        await expect(inZone(page, "rows", "Region")).toBeVisible();
        await expect(inZone(page, "vals", "Revenue")).toContainText("Sum of Revenue");
        const pivot = table(page);
        await expect(pivot).toContainText("Sum of Revenue");
        // Revenue by region in the 24 sample rows.
        const regions: [string, string][] = [
            ["North", "$119,200"],
            ["South", "$128,660"],
            ["East", "$238,700"],
            ["West", "$177,540"],
        ];
        for (const [region, revenue] of regions)
            await expect(pivot.locator("tbody tr", { hasText: region }).locator("td")).toHaveText(
                revenue,
            );
        await expect(pivot.locator("tfoot")).toContainText("Total");
        expect(await grandTotal(page)).toBe(664_100);
    });

    test("FMT-PIVOT-03 R, C, V and F move a focused field to that area", async ({ page }) => {
        await placeByKey(page, "Region", "r");
        await placeByKey(page, "Product", "c");
        await placeByKey(page, "Revenue", "v");
        await placeByKey(page, "Quarter", "f");
        await expect(inZone(page, "rows", "Region")).toBeVisible();
        await expect(inZone(page, "cols", "Product")).toBeVisible();
        await expect(inZone(page, "vals", "Revenue")).toBeVisible();
        await expect(inZone(page, "filter", "Quarter")).toBeVisible();
    });

    test("FMT-PIVOT-04 ticking a field sends numbers to Values and text to Rows, then Columns", async ({
        page,
    }) => {
        const tick = (field: string) => item(page, FMT.pivot.fieldCheck, ATTR.field, field).check();
        await tick("Revenue");
        await expect(inZone(page, "vals", "Revenue")).toBeVisible();
        await tick("Region");
        await expect(inZone(page, "rows", "Region")).toBeVisible();
        await tick("Product");
        await expect(inZone(page, "cols", "Product")).toBeVisible();
    });

    test("FMT-PIVOT-05 removing a placed field takes it out and updates the table", async ({
        page,
    }) => {
        await placeByKey(page, "Region", "r");
        await placeByKey(page, "Revenue", "v");
        await expect(table(page).locator("tbody th", { hasText: "East" })).toBeVisible();
        await zone(page, "rows").getByRole("button", { name: "Remove Region" }).click();
        await expect(inZone(page, "rows", "Region")).toHaveCount(0);
        await expect(table(page).locator("tbody th", { hasText: "East" })).toHaveCount(0);
        await expect(table(page)).toContainText("Sum of Revenue");
    });

    test("FMT-PIVOT-06 Quarter in Filters set to Q2 filters the totals", async ({ page }) => {
        await placeByKey(page, "Region", "r");
        await placeByKey(page, "Revenue", "v");
        const both = await grandTotal(page);
        await placeByKey(page, "Quarter", "f");
        await tid(page, FMT.pivot.quarterFilter).selectOption("Q2");
        await expect.poll(() => grandTotal(page)).toBeLessThan(both);
        const q2 = await grandTotal(page);
        await tid(page, FMT.pivot.quarterFilter).selectOption("Q1");
        await expect.poll(() => grandTotal(page)).toBe(both - q2);
    });

    test("FMT-PIVOT-07 Check without Values says Revenue isn't totalled", async ({ page }) => {
        await placeByKey(page, "Region", "r");
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "The PivotTable doesn't total Revenue yet.",
        );
    });

    test("FMT-PIVOT-08 the right table with no answer asks for the answer", async ({ page }) => {
        await placeByKey(page, "Region", "r");
        await placeByKey(page, "Product", "c");
        await placeByKey(page, "Revenue", "v");
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toContainText("The table is right.");
        await expect(tid(page, PLAYER.feedback)).toContainText("Now pick the answer it shows.");
    });

    test("FMT-PIVOT-09 a wrong answer is named, then the right one passes", async ({ page }) => {
        await placeByKey(page, "Region", "r");
        await placeByKey(page, "Product", "c");
        await placeByKey(page, "Revenue", "v");
        await answer(page, "North").click();
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "bad");
        await expect(tid(page, PLAYER.feedback)).toContainText("North isn't the highest.");
        await answer(page, "East").click();
        await tid(page, PLAYER.primary).click();
        await expect(tid(page, PLAYER.feedback)).toHaveAttribute(ATTR.state, "ok");
        await expect(tid(page, PLAYER.feedback)).toContainText(
            "East, with the most laptop revenue.",
        );
    });
});
