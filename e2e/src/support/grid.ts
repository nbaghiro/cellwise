import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { ATTR, GRID } from "../contract/testids";
import { chord } from "./keys";
import type { Os, ShortcutId } from "./keys";
import { item } from "./testid";

export type CommitKey = "Enter" | "Shift+Enter" | "Tab" | "Shift+Tab" | "ControlOrMeta+Enter";

/**
 * Page object for one spreadsheet: the app's exercises, the reference and the site's try-it.
 * Checks go through expect*, which retry while the sheet recalculates, re-checks or flashes; the
 * plain reads (value, mark, raw) return what is there now, for steps that need a string.
 */
export class SheetGrid {
    readonly page: Page;
    readonly root: Locator;

    constructor(scope: Page | Locator, index = 0) {
        this.root = scope.getByTestId(GRID.root).nth(index);
        this.page = this.root.page();
    }

    cell(addr: string): Locator {
        return item(this.root, GRID.cell, ATTR.addr, addr.toUpperCase());
    }

    get body(): Locator {
        return this.root.getByTestId(GRID.body);
    }

    /** The scroll container round the body: the part of the sheet on screen. */
    get viewport(): Locator {
        return this.root.getByTestId(GRID.viewport);
    }

    get nameBox(): Locator {
        return this.root.getByTestId(GRID.nameBox);
    }

    get formulaBar(): Locator {
        return this.root.getByTestId(GRID.formulaInput);
    }

    get editor(): Locator {
        return this.root.getByTestId(GRID.editor);
    }

    get mode(): Locator {
        return this.root.getByTestId(GRID.mode);
    }

    get aggregates(): Locator {
        return this.root.getByTestId(GRID.aggregates);
    }

    get refBoxes(): Locator {
        return this.root.getByTestId(GRID.refBox);
    }

    /** Waits until the sheet has sized itself to the free space and takes input. */
    async ready(): Promise<void> {
        await expect(this.root).toHaveAttribute(ATTR.state, "ready");
    }

    async focus(): Promise<void> {
        await this.ready();
        await this.body.focus();
    }

    /** Selects a cell with the mouse, as GRID-SELECT-01 does. Keyboard journeys use press(). */
    async select(addr: string): Promise<void> {
        await this.ready();
        await this.cell(addr).click();
        await expect(this.nameBox).toHaveText(addr.toUpperCase());
    }

    /** Selects a range with a click and a shift-click. */
    async selectRange(from: string, to: string): Promise<void> {
        await this.ready();
        await this.cell(from).click();
        await this.cell(to).click({ modifiers: ["Shift"] });
    }

    /** Selects a range by dragging, as a mouse user would. */
    async dragRange(from: string, to: string): Promise<void> {
        await this.ready();
        const start = await this.cell(from).boundingBox();
        const end = await this.cell(to).boundingBox();
        if (!start || !end) throw new Error(`Cells ${from} or ${to} aren't visible`);
        await this.page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
        await this.page.mouse.down();
        await this.page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 6 });
        await this.page.mouse.up();
    }

    /** Types into the active cell. A printable first key starts editing, as in Excel. */
    async type(text: string): Promise<void> {
        await this.page.keyboard.type(text);
    }

    async commit(key: CommitKey = "Enter"): Promise<void> {
        await this.page.keyboard.press(key);
    }

    async cancel(): Promise<void> {
        await this.page.keyboard.press("Escape");
    }

    /** Selects a cell, types the text and commits it. */
    async enter(addr: string, text: string, key: CommitKey = "Enter"): Promise<void> {
        await this.select(addr);
        await this.type(text);
        await this.commit(key);
    }

    async press(id: ShortcutId, os: Os): Promise<void> {
        await this.page.keyboard.press(chord(id, os));
    }

    /** The cell's displayed value now, as formatted on screen. Use expectValue to check one. */
    async value(addr: string): Promise<string> {
        return (await this.cell(addr).innerText()).trim();
    }

    /** What the formula bar shows for the cell now. Use expectRaw to check one. */
    async raw(addr: string): Promise<string> {
        await this.select(addr);
        return (await this.formulaBar.innerText()).trim();
    }

    /** The cell's mark from a check now, such as "ok" or "wrong", or null. Use expectMark to check. */
    async mark(addr: string): Promise<string | null> {
        return this.cell(addr).getAttribute(ATTR.state);
    }

    async expectValue(addr: string, expected: string | RegExp): Promise<void> {
        await expect(this.cell(addr)).toHaveText(expected);
    }

    /** Selects the cell and waits for the formula bar to show the formula or typed value. */
    async expectRaw(addr: string, expected: string | RegExp): Promise<void> {
        await this.select(addr);
        await expect(this.formulaBar).toHaveText(expected);
    }

    /** Waits for the cell's mark from a check, or for no mark when expected is null. */
    async expectMark(addr: string, expected: string | null): Promise<void> {
        if (expected === null) await expect(this.cell(addr)).not.toHaveAttribute(ATTR.state);
        else await expect(this.cell(addr)).toHaveAttribute(ATTR.state, expected);
    }

    async expectSelection(range: string): Promise<void> {
        await expect(this.nameBox).toHaveText(range.toUpperCase());
    }
}
