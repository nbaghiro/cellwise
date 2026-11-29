// The spreadsheet on the DOM: headers, cells, selection, Excel's keys, editing, point mode, fill,
// copy and paste, undo, and the display rules lessons use. It reads and writes cells only through
// the workbook port.
import type {
    CellAddress,
    CellEdit,
    CellFormat,
    CellRange,
    CellState,
    CellValue,
    NumberFormat,
    WorkbookPort,
} from "./model";
import {
    addressesIn,
    continueSeries,
    applyEdits,
    canInsertRef,
    columnName,
    currentRegion,
    cycleRef,
    dateSerial,
    edge,
    formatGeneral,
    formulaRefs,
    History,
    inRange,
    isError,
    isSingleCell,
    lastUsed,
    looksNumeric,
    parseA1,
    parseRange,
    parseTsv,
    rangeLabel,
    rangeOf,
    readState,
    refColourSlots,
    refKey,
    sheetPrefix,
    shiftFormula,
    tidyFormula,
    toA1,
    tokenize,
    toTsv,
} from "./model";
import { detectOs, keyLabel } from "./keys";
import type { KeyboardOs } from "./keys";
import { GRID } from "./testids";

export type CellMark = "ok" | "wrong" | "target" | "suspect";

/** How a conditional formatting rule draws a cell, worked out by whoever owns the rules. */
export interface CellDecor {
    /** The rule's highlight fill. */
    readonly fill?: boolean;
    /** A colour scale position, 0 at the range's minimum to 1 at its maximum. */
    readonly scale?: number;
    /** A data bar's share of the cell width, 0 to 1. */
    readonly bar?: number;
    /** An icon set band: 0 low, 1 middle, 2 high. */
    readonly icon?: 0 | 1 | 2;
}

const MARK_WORDS: Record<CellMark, string> = {
    ok: "correct",
    wrong: "needs a fix",
    target: "to do",
    suspect: "check this",
};

export interface GridOptions {
    readonly workbook: WorkbookPort;
    /** The sheet shown first; the workbook's first sheet when left out. */
    readonly sheet?: string;
    /** Rows and columns to draw at least; the data's extent is always drawn. */
    readonly rows?: number;
    readonly cols?: number;
    /** Pads the sheet to 60 rows and 26 columns, like a real sheet. On unless false. */
    readonly pad?: boolean;
    /** Grows the sheet into the free height of its scroll container. On unless false. */
    readonly fill?: boolean;
    readonly minHeight?: number;
    /** Column widths in pixels by letter, such as { A: 150 }. */
    readonly widths?: Readonly<Record<string, number>>;
    /** Cells that can't be edited: "A1", "A1:E1" or "Prices!B2". Unprefixed ones are on the first sheet. */
    readonly locked?: readonly string[];
    /** Cells drawn as header cells, addressed like `locked`. */
    readonly headers?: readonly string[];
    /** The active cell at the start, such as "B2". */
    readonly start?: string;
    readonly formulaBar?: boolean;
    readonly statusBar?: boolean;
    readonly showFormulas?: boolean;
    /** How keys are written in events. Read from the browser when left out. */
    readonly os?: KeyboardOs;
    /** Conditional formatting by cell, read on every draw. */
    readonly decorate?: (sheet: string, addr: string) => CellDecor | null;
}

export type GridEvent =
    | { readonly type: "select"; readonly range: string; readonly sheet: string }
    | { readonly type: "cmd"; readonly cmd: string; readonly keys: string }
    | { readonly type: "change"; readonly cells: readonly string[]; readonly sheet: string }
    | { readonly type: "locked"; readonly addr: string }
    | { readonly type: "edit-start"; readonly addr: string }
    | { readonly type: "edit-cancel"; readonly addr: string }
    | { readonly type: "point"; readonly ref: string }
    | { readonly type: "sheet"; readonly sheet: string };

interface Selection {
    anchor: CellAddress;
    focus: CellAddress;
}

interface PointState {
    sheet: string;
    from: CellAddress;
    to: CellAddress;
    /** Where the pointed reference sits in the editor text. */
    start: number;
    length: number;
}

interface EditState {
    sheet: string;
    at: CellAddress;
    addr: string;
    /** "enter" when typing started it, so arrows commit; "edit" after F2, so arrows move the caret. */
    mode: "enter" | "edit";
    point: PointState | null;
    input: HTMLInputElement;
}

interface Clip {
    sheet: string;
    range: CellRange;
    cells: CellState[][];
    cut: boolean;
    text: string;
}

interface Write {
    sheet: string;
    addr: string;
    input?: string;
    format?: CellFormat;
}

type Drag = "select" | "point" | "fill" | null;

const DEFAULT_WIDTH = 92;
const ROW_HEADER_WIDTH = 40;
const PAD_ROWS = 60;
const PAD_COLS = 26;
const REF_SLOTS = 6;
const NAME_ERROR_MS = 4000;

let nextId = 0;

function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
    attrs: Record<string, string> = {},
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
}

function setAttr(node: Element, name: string, value: string | null): void {
    if (value === null) {
        if (node.hasAttribute(name)) node.removeAttribute(name);
    } else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

const isMod = (e: KeyboardEvent | MouseEvent) => e.ctrlKey || e.metaKey;
const sameAddr = (a: CellAddress, b: CellAddress) => a.row === b.row && a.col === b.col;

export class Grid {
    private static readonly live = new Set<Grid>();

    readonly root: HTMLElement;
    private readonly port: WorkbookPort;
    private readonly opts: GridOptions;
    private readonly os: KeyboardOs;
    private readonly uid = `cwg${String(++nextId)}`;
    private readonly rows: number;
    private readonly cols: number;
    private readonly widths: number[];
    private readonly locked: Set<string>;
    private readonly headers: Set<string>;
    private readonly marks = new Map<string, CellMark>();
    /** What each cell last drew, so a redraw only touches cells that changed. */
    private readonly drawn = new WeakMap<HTMLElement, string>();
    /** AutoFilter ranges by sheet, turned on and off with Ctrl+Shift+L. */
    private readonly filters = new Map<string, CellRange>();
    private readonly selections = new Map<string, Selection>();
    private readonly history = new History();
    private readonly listeners = new Set<(event: GridEvent) => void>();
    private readonly cleanups: (() => void)[] = [];

    private sheet: string;
    private showFormulas: boolean;
    private edit: EditState | null = null;
    private clip: Clip | null = null;
    private drag: Drag = null;
    private fillTarget: CellAddress | null = null;
    private rangeMode = false;
    private renderQueued = false;
    private nameError: string | null = null;
    private nameErrorTimer: ReturnType<typeof setTimeout> | undefined;
    private pasteTimer: ReturnType<typeof setTimeout> | undefined;
    private lastAnnounced = "";

    private readonly scroll: HTMLDivElement;
    private readonly body: HTMLDivElement;
    private readonly table: HTMLTableElement;
    private readonly overlay: HTMLDivElement;
    private readonly cursor: HTMLDivElement;
    private readonly cells: HTMLTableCellElement[][] = [];
    private readonly colHeads: HTMLTableCellElement[] = [];
    private readonly rowHeads: HTMLTableCellElement[] = [];
    private readonly alert: HTMLDivElement;
    private readonly announcer: HTMLDivElement;
    private readonly nameBox: HTMLDivElement | null = null;
    private readonly formulaText: HTMLDivElement | null = null;
    private readonly mode: HTMLSpanElement | null = null;
    private readonly aggregates: HTMLSpanElement | null = null;
    private readonly calcState: HTMLSpanElement | null = null;
    private readonly tabs: HTMLDivElement | null = null;
    private copyBox: HTMLDivElement | null = null;

    constructor(host: HTMLElement, options: GridOptions) {
        this.root = host;
        this.opts = options;
        this.port = options.workbook;
        this.os = options.os ?? detectOs();
        this.showFormulas = options.showFormulas ?? false;
        const sheets = this.port.sheets();
        const first = sheets[0] ?? "Sheet1";
        this.sheet = options.sheet && sheets.includes(options.sheet) ? options.sheet : first;

        let rows = options.rows ?? 1;
        let cols = options.cols ?? 1;
        for (const name of sheets) {
            const used = this.port.usedCells(name);
            if (used.length === 0) continue;
            const last = lastUsed(used);
            rows = Math.max(rows, last.row + 1);
            cols = Math.max(cols, last.col + 1);
        }
        if (options.pad !== false) {
            rows = Math.max(rows, PAD_ROWS);
            cols = Math.max(cols, PAD_COLS);
        }
        this.rows = rows;
        this.cols = cols;
        this.widths = Array.from(
            { length: cols },
            (_, c) => options.widths?.[columnName(c)] ?? DEFAULT_WIDTH,
        );
        this.locked = this.expand(options.locked ?? [], first);
        this.headers = this.expand(options.headers ?? [], first);
        const start = parseA1(options.start ?? "A1") ?? { row: 0, col: 0 };
        this.selections.set(this.sheet, { anchor: { ...start }, focus: { ...start } });

        host.classList.add("cw-grid");
        host.dataset["testid"] = GRID.root;
        host.dataset["state"] = "fitting";
        host.replaceChildren();

        if (options.formulaBar !== false) {
            const bar = el("div", "cw-fbar", { "data-testid": GRID.formulaBar });
            this.nameBox = el("div", "cw-namebox", {
                "data-testid": GRID.nameBox,
                contenteditable: "plaintext-only",
                spellcheck: "false",
                role: "textbox",
                "aria-label": "Name box",
            });
            const fx = el("div", "cw-fx", { "aria-hidden": "true" });
            fx.textContent = "fx";
            this.formulaText = el("div", "cw-fin", {
                "data-testid": GRID.formulaInput,
                "aria-label": "Formula bar",
                role: "textbox",
                "aria-readonly": "true",
            });
            bar.append(this.nameBox, fx, this.formulaText);
            host.append(bar);
        }

        this.alert = el("div", "cw-alert", { role: "alert" });
        this.alert.hidden = true;
        this.scroll = el("div", "cw-scroll", { "data-testid": GRID.viewport });
        this.body = el("div", "cw-body", {
            tabindex: "0",
            role: "grid",
            "data-testid": GRID.body,
            "aria-multiselectable": "true",
            "aria-rowcount": String(rows + 1),
            "aria-colcount": String(cols + 1),
        });
        this.table = el("table", "cw-table", { role: "presentation" });
        this.overlay = el("div", "cw-overlay");
        this.cursor = el("div", "cw-cursor", { "data-testid": GRID.cursor });
        this.cursor.append(el("i", "cw-fillh", { "aria-hidden": "true" }));
        this.overlay.append(this.cursor);
        this.buildTable();
        this.body.append(this.table, this.overlay);
        this.scroll.append(this.body);
        host.append(this.alert, this.scroll);

        if (sheets.length > 1) {
            this.tabs = el("div", "cw-tabs", { role: "tablist", "aria-label": "Sheets" });
            for (const name of sheets) {
                const tab = el("button", "cw-tab", {
                    type: "button",
                    role: "tab",
                    "data-testid": GRID.sheetTab,
                    "data-value": name,
                });
                tab.textContent = name;
                this.tabs.append(tab);
            }
            host.append(this.tabs);
        }

        if (options.statusBar !== false) {
            const status = el("div", "cw-status", { "data-testid": GRID.status });
            this.mode = el("span", "cw-mode", { "data-testid": GRID.mode });
            this.mode.textContent = "Ready";
            const left = el("div", "cw-status-left");
            left.append(this.mode);
            this.calcState = el("span", "cw-calc-state");
            left.append(this.calcState);
            const rangeButton = el("button", "cw-rangebtn", {
                type: "button",
                "aria-pressed": "false",
            });
            rangeButton.textContent = "Select a range";
            rangeButton.addEventListener("click", () => {
                this.rangeMode = !this.rangeMode;
                rangeButton.setAttribute("aria-pressed", String(this.rangeMode));
            });
            left.append(rangeButton);
            if (this.port.calculation) left.append(this.buildCalcMenu());
            this.aggregates = el("span", "cw-agg", { "data-testid": GRID.aggregates });
            status.append(left, this.aggregates);
            host.append(status);
        }

        this.announcer = el("div", "cw-sr", {
            "aria-live": "polite",
            "data-testid": GRID.announcer,
        });
        host.append(this.announcer);

        this.bindEvents();
        this.cleanups.push(
            this.port.onChange(() => {
                this.queueRender();
            }),
        );
        this.updateLabel();
        this.render();

        Grid.live.add(this);
        requestAnimationFrame(() => {
            this.fit();
            requestAnimationFrame(() => {
                this.fit();
                host.dataset["state"] = "ready";
                performance.mark("grid-ready");
            });
        });
    }

    // ---------- public API ----------

    on(listener: (event: GridEvent) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    get activeSheet(): string {
        return this.sheet;
    }

    get activeAddr(): string {
        const { anchor } = this.sel;
        return toA1(anchor.row, anchor.col);
    }

    get selection(): string {
        return rangeLabel(this.rect);
    }

    get editing(): boolean {
        return this.edit !== null;
    }

    focus(): void {
        this.body.focus({ preventScroll: true });
    }

    /** Selects a cell or range, such as "B2" or "B2:D5", on the given or current sheet. */
    select(range: string, sheet = this.sheet): void {
        const parsed = parseRange(range);
        if (!parsed) return;
        if (sheet !== this.sheet) this.showSheet(sheet);
        this.setSelection(
            { row: parsed.top, col: parsed.left },
            { row: parsed.bottom, col: parsed.right },
        );
    }

    mark(addr: string, mark: CellMark | null): void {
        const key = this.key(addr);
        if (mark) this.marks.set(key, mark);
        else this.marks.delete(key);
        this.render();
    }

    clearMarks(): void {
        this.marks.clear();
        this.render();
    }

    setShowFormulas(on: boolean): void {
        this.showFormulas = on;
        this.render();
    }

    /** Briefly highlights a range, as fill does. */
    flash(range: string): void {
        const parsed = parseRange(range);
        if (parsed) this.flashRange(parsed);
    }

    destroy(): void {
        for (const cleanup of this.cleanups) cleanup();
        this.cleanups.length = 0;
        clearTimeout(this.nameErrorTimer);
        clearTimeout(this.pasteTimer);
        Grid.live.delete(this);
        this.root.replaceChildren();
    }

    /**
     * Grows the sheet into the free height of its scroll container, so it takes the room a screen
     * gives it and scrolls inside itself. Sheets side by side end on the same line.
     */
    fit(): void {
        if (this.opts.fill === false || !this.root.isConnected) return;
        let cont = this.root.parentElement;
        while (cont && cont !== document.body) {
            const oy = getComputedStyle(cont).overflowY;
            if (oy === "auto" || oy === "scroll") break;
            cont = cont.parentElement;
        }
        if (!cont || cont === document.body) return;
        const base = this.opts.minHeight ?? 200;
        this.scroll.style.flex = "none";
        this.scroll.style.height = `${String(base)}px`;
        const box = cont.getBoundingClientRect();
        const style = getComputedStyle(cont);
        let bottom = 0;
        for (const child of cont.children) {
            if (getComputedStyle(child).position !== "absolute")
                bottom = Math.max(bottom, child.getBoundingClientRect().bottom);
        }
        const used =
            bottom -
            box.top -
            cont.clientTop +
            cont.scrollTop +
            (parseFloat(style.paddingBottom) || 0);
        const free = cont.clientHeight - used;
        const full = this.table.offsetHeight + 2;
        this.scroll.style.height = `${String(Math.min(full, base + Math.max(0, free)))}px`;

        const me = this.scroll.getBoundingClientRect();
        for (const other of Grid.live) {
            if (other === this || !other.root.isConnected || other.opts.fill === false) continue;
            if (!cont.contains(other.root)) continue;
            const o = other.scroll.getBoundingClientRect();
            const beside = o.left >= me.right - 2 || o.right <= me.left + 2;
            const overlap = o.top < me.bottom && o.bottom > me.top;
            if (beside && overlap && Math.abs(o.bottom - me.bottom) > 2) {
                const want = other.scroll.clientHeight + (me.bottom - o.bottom);
                if (want > 120) {
                    other.scroll.style.flex = "none";
                    const height = Math.min(other.table.offsetHeight + 2, want);
                    other.scroll.style.height = `${String(height)}px`;
                }
            }
        }
    }

    // ---------- building ----------

    private buildTable(): void {
        const head = el("thead", "", { role: "rowgroup" });
        const headRow = el("tr", "", { role: "row", "aria-rowindex": "1" });
        const corner = el("th", "cw-corner", {
            role: "columnheader",
            "aria-label": "Select all",
        });
        corner.style.width = `${String(ROW_HEADER_WIDTH)}px`;
        headRow.append(corner);
        for (let c = 0; c < this.cols; c++) {
            const letter = columnName(c);
            const th = el("th", "cw-ch", {
                role: "columnheader",
                "data-testid": GRID.colHeader,
                "data-value": letter,
                "data-c": String(c),
                "aria-colindex": String(c + 2),
            });
            th.style.width = `${String(this.widths[c] ?? DEFAULT_WIDTH)}px`;
            th.textContent = letter;
            this.colHeads.push(th);
            headRow.append(th);
        }
        head.append(headRow);
        const bodyGroup = el("tbody", "", { role: "rowgroup" });
        for (let r = 0; r < this.rows; r++) {
            const tr = el("tr", "", { role: "row", "aria-rowindex": String(r + 2) });
            const th = el("th", "cw-rh", {
                role: "rowheader",
                "data-testid": GRID.rowHeader,
                "data-value": String(r + 1),
                "data-r": String(r),
            });
            th.textContent = String(r + 1);
            this.rowHeads.push(th);
            tr.append(th);
            const line: HTMLTableCellElement[] = [];
            for (let c = 0; c < this.cols; c++) {
                const addr = toA1(r, c);
                const td = el("td", "", {
                    role: "gridcell",
                    id: `${this.uid}-${addr}`,
                    "data-testid": GRID.cell,
                    "data-addr": addr,
                    "data-r": String(r),
                    "data-c": String(c),
                    "aria-colindex": String(c + 2),
                });
                line.push(td);
                tr.append(td);
            }
            this.cells.push(line);
            bodyGroup.append(tr);
        }
        // A set width makes the layout fixed, so long text clips or overflows instead of widening.
        const width = this.widths.reduce((sum, w) => sum + w, ROW_HEADER_WIDTH);
        this.table.style.width = `${String(width)}px`;
        this.table.append(head, bodyGroup);
    }

    private buildCalcMenu(): HTMLElement {
        const wrap = el("div", "cw-calc");
        const button = el("button", "cw-calc-btn", {
            type: "button",
            "aria-haspopup": "menu",
            "aria-expanded": "false",
        });
        button.textContent = "Calculation options";
        const menu = el("div", "cw-menu", { role: "menu", "aria-label": "Calculation" });
        menu.hidden = true;
        const items = (["auto", "manual"] as const).map((value) => {
            const item = el("button", "cw-menu-item", {
                type: "button",
                role: "menuitemradio",
                "aria-checked": "false",
            });
            item.textContent = value === "auto" ? "Automatic" : "Manual";
            item.addEventListener("click", () => {
                this.port.calculation?.setMode(value);
                close();
                this.focus();
                this.render();
            });
            return { value, item };
        });
        const close = () => {
            menu.hidden = true;
            button.setAttribute("aria-expanded", "false");
        };
        button.addEventListener("click", () => {
            const opening = menu.hidden;
            menu.hidden = !opening;
            button.setAttribute("aria-expanded", String(opening));
            const mode = this.port.calculation?.mode() ?? "auto";
            for (const { value, item } of items)
                item.setAttribute("aria-checked", String(value === mode));
            if (opening) items[0]?.item.focus();
        });
        menu.append(...items.map((i) => i.item));
        wrap.append(button, menu);
        return wrap;
    }

    private bindEvents(): void {
        const listen = <K extends keyof WindowEventMap>(
            type: K,
            handler: (e: WindowEventMap[K]) => void,
        ) => {
            window.addEventListener(type, handler);
            this.cleanups.push(() => {
                window.removeEventListener(type, handler);
            });
        };
        this.body.addEventListener("keydown", (e) => {
            this.onKey(e);
        });
        this.body.addEventListener("copy", (e) => {
            this.onCopyEvent(e);
        });
        this.body.addEventListener("cut", (e) => {
            this.onCopyEvent(e);
        });
        this.body.addEventListener("paste", (e) => {
            this.onPasteEvent(e);
        });
        this.table.addEventListener("mousedown", (e) => {
            this.onMouseDown(e);
        });
        this.table.addEventListener("mouseover", (e) => {
            this.onMouseOver(e);
        });
        this.table.addEventListener("dblclick", (e) => {
            if (this.cellAt(e.target)) this.startEdit(null, "edit");
        });
        this.cursor.querySelector(".cw-fillh")?.addEventListener("mousedown", (e) => {
            if (!(e instanceof MouseEvent) || e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            if (this.edit) this.commit(0, 0);
            this.drag = "fill";
            this.fillTarget = null;
        });
        listen("mouseup", () => {
            this.onMouseUp();
        });
        listen("resize", () => {
            this.fit();
        });

        this.tabs?.addEventListener("mousedown", (e) => {
            // Keeps focus in the editor, so a reference can be pointed at on another sheet.
            if (this.edit) e.preventDefault();
        });
        this.tabs?.addEventListener("click", (e) => {
            const tab = e.target instanceof Element ? e.target.closest(".cw-tab") : null;
            const name = tab?.getAttribute("data-value");
            if (!name) return;
            if (this.edit && !this.edit.input.value.startsWith("=")) this.commit(0, 0);
            this.showSheet(name);
            if (this.edit) this.edit.input.focus({ preventScroll: true });
            else this.focus();
        });

        const box = this.nameBox;
        if (box) {
            const selectAll = () => {
                const range = document.createRange();
                range.selectNodeContents(box);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
            };
            // Safari collapses the selection on the mouseup that follows focus, so keep it there.
            let justFocused = false;
            box.addEventListener("focus", () => {
                if (this.edit) this.commit(0, 0, true);
                justFocused = true;
                selectAll();
            });
            box.addEventListener("mouseup", (e) => {
                if (!justFocused) return;
                justFocused = false;
                e.preventDefault();
                selectAll();
            });
            box.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    this.goTo(box.textContent);
                } else if (e.key === "Escape") {
                    e.preventDefault();
                    this.render();
                    this.focus();
                }
            });
            box.addEventListener("blur", () => {
                box.textContent = this.selection;
            });
        }
        this.formulaText?.addEventListener("mousedown", (e) => {
            if (this.edit) return;
            e.preventDefault();
            this.startEdit(null, "edit");
        });
    }

    // ---------- geometry and state ----------

    private get sel(): Selection {
        let found = this.selections.get(this.sheet);
        if (!found) {
            found = { anchor: { row: 0, col: 0 }, focus: { row: 0, col: 0 } };
            this.selections.set(this.sheet, found);
        }
        return found;
    }

    private get rect(): CellRange {
        return rangeOf(this.sel.anchor, this.sel.focus);
    }

    private key(addr: string, sheet?: string): string {
        const bang = addr.lastIndexOf("!");
        if (bang >= 0) return `${addr.slice(0, bang)}!${addr.slice(bang + 1).toUpperCase()}`;
        return `${sheet ?? this.port.sheets()[0] ?? this.sheet}!${addr.toUpperCase()}`;
    }

    private expand(entries: readonly string[], first: string): Set<string> {
        const out = new Set<string>();
        for (const entry of entries) {
            const bang = entry.lastIndexOf("!");
            const sheet = bang < 0 ? first : entry.slice(0, bang).replace(/^'|'$/g, "");
            const range = parseRange(bang < 0 ? entry : entry.slice(bang + 1));
            if (range) for (const addr of addressesIn(range)) out.add(`${sheet}!${addr}`);
        }
        return out;
    }

    private isLocked(addr: string, sheet = this.sheet): boolean {
        return this.locked.has(`${sheet}!${addr}`);
    }

    private get bounds(): { rows: number; cols: number } {
        return { rows: this.rows, cols: this.cols };
    }

    private inBounds(r: number, c: number): boolean {
        return r >= 0 && c >= 0 && r < this.rows && c < this.cols;
    }

    private readonly filled = (r: number, c: number): boolean =>
        this.port.getInput(this.sheet, toA1(r, c)) !== "";

    private cellAt(target: EventTarget | null): CellAddress | null {
        if (!(target instanceof Element)) return null;
        const td = target.closest("td");
        if (!td || !this.table.contains(td)) return null;
        return { row: Number(td.dataset["r"]), col: Number(td.dataset["c"]) };
    }

    private boxFor(range: CellRange): string {
        const a = this.cells[range.top]?.[range.left];
        const b = this.cells[range.bottom]?.[range.right];
        if (!a || !b) return "display:none";
        const left = a.offsetLeft;
        const top = a.offsetTop;
        const width = b.offsetLeft + b.offsetWidth - left;
        const height = b.offsetTop + b.offsetHeight - top;
        return `left:${String(left)}px;top:${String(top)}px;width:${String(width)}px;height:${String(height)}px`;
    }

    private emit(event: GridEvent): void {
        for (const listener of this.listeners) listener(event);
    }

    private command(cmd: string, e?: KeyboardEvent): void {
        this.emit({ type: "cmd", cmd, keys: e ? keyLabel(e, this.os) : "" });
    }

    private setSelection(anchor: CellAddress, focus: CellAddress = anchor): void {
        const clamp = (a: CellAddress) => ({
            row: Math.max(0, Math.min(this.rows - 1, a.row)),
            col: Math.max(0, Math.min(this.cols - 1, a.col)),
        });
        this.selections.set(this.sheet, { anchor: clamp(anchor), focus: clamp(focus) });
        this.render();
        this.emit({ type: "select", range: this.selection, sheet: this.sheet });
    }

    private extendTo(focus: CellAddress): void {
        this.setSelection(this.sel.anchor, focus);
    }

    private showSheet(name: string): void {
        if (name === this.sheet || !this.port.sheets().includes(name)) return;
        this.sheet = name;
        this.updateLabel();
        this.render();
        this.emit({ type: "sheet", sheet: name });
    }

    private updateLabel(): void {
        this.body.setAttribute("aria-label", `${this.sheet} sheet`);
    }

    private queueRender(): void {
        if (this.renderQueued) return;
        this.renderQueued = true;
        queueMicrotask(() => {
            this.renderQueued = false;
            if (this.root.isConnected) this.render();
        });
    }

    // ---------- writing ----------

    /** Writes cells as one undo step, skipping locked ones. Returns the addresses it skipped. */
    private writeCells(writes: readonly Write[]): string[] {
        const skipped: string[] = [];
        const edits: CellEdit[] = [];
        for (const w of writes) {
            if (this.isLocked(w.addr, w.sheet)) {
                skipped.push(w.addr);
                continue;
            }
            const before = readState(this.port, w.sheet, w.addr);
            const after: CellState = {
                input: w.input ?? before.input,
                format: w.format ?? before.format,
            };
            edits.push({ sheet: w.sheet, addr: w.addr, before, after });
        }
        if (edits.length) {
            applyEdits(this.port, edits, "after");
            this.history.record(edits);
            this.clearCopy();
            this.emit({
                type: "change",
                cells: edits.map((e) => e.addr),
                sheet: edits[0]?.sheet ?? this.sheet,
            });
        }
        if (skipped.length) this.reportLocked(skipped[0] ?? "");
        this.render();
        return skipped;
    }

    private reportLocked(addr: string): void {
        this.emit({ type: "locked", addr });
        this.announce(`${addr} is locked. It's part of the setup, so work in the empty cells.`);
        this.shake();
    }

    private shake(): void {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce || typeof this.root.animate !== "function") return;
        this.root.animate(
            [
                { transform: "translateX(0)" },
                { transform: "translateX(-4px)" },
                { transform: "translateX(4px)" },
                { transform: "translateX(0)" },
            ],
            { duration: 300 },
        );
    }

    private flashRange(range: CellRange): void {
        const d = el("div", "cw-flash");
        d.style.cssText = this.boxFor(range);
        this.overlay.append(d);
        setTimeout(() => {
            d.remove();
        }, 700);
    }

    private formatSelection(change: (f: CellFormat) => CellFormat): void {
        const writes = addressesIn(this.rect).map((addr) => ({
            sheet: this.sheet,
            addr,
            format: change(this.port.getFormat(this.sheet, addr)),
        }));
        this.writeCells(writes);
    }

    private setNumberFormat(number: NumberFormat): void {
        this.formatSelection(({ code: _code, ...f }) => ({ ...f, number }));
    }

    private toggleBold(): void {
        const active = this.port.getFormat(this.sheet, this.activeAddr);
        const bold = !active.bold;
        this.formatSelection((f) => {
            const { bold: _old, ...rest } = f;
            return bold ? { ...rest, bold: true } : rest;
        });
    }

    /** Copies the first row (or column) of the selection across it, shifting formulas. */
    private fill(dir: "down" | "right"): void {
        let range = this.rect;
        if (dir === "down" && range.top === range.bottom && range.top > 0)
            range = { ...range, top: range.top - 1 };
        if (dir === "right" && range.left === range.right && range.left > 0)
            range = { ...range, left: range.left - 1 };
        const source: CellRange =
            dir === "down" ? { ...range, bottom: range.top } : { ...range, right: range.left };
        this.fillFrom(source, range);
    }

    /**
     * The fill handle: each row or column of the source continues its series (months, weekdays,
     * numbered text, dates, evenly spaced numbers) or, failing that, is copied.
     */
    private fillSeries(source: CellRange, target: CellRange): void {
        const down = target.bottom > source.bottom;
        const lines = down ? source.right - source.left + 1 : source.bottom - source.top + 1;
        const count = down ? target.bottom - source.bottom : target.right - source.right;
        const writes: Write[] = [];
        for (let i = 0; i < lines; i++) {
            const cells: CellAddress[] = [];
            if (down)
                for (let r = source.top; r <= source.bottom; r++)
                    cells.push({ row: r, col: source.left + i });
            else
                for (let c = source.left; c <= source.right; c++)
                    cells.push({ row: source.top + i, col: c });
            const typed = cells.map(({ row, col }) => {
                const addr = toA1(row, col);
                const value = this.port.getValue(this.sheet, addr);
                const input = this.port.getInput(this.sheet, addr);
                return typeof value === "number" && !input.startsWith("=") ? String(value) : input;
            });
            const last = cells[cells.length - 1] ?? { row: source.top, col: source.left };
            const lastFormat = this.port.getFormat(this.sheet, toA1(last.row, last.col));
            const next = continueSeries(typed, count, lastFormat.number === "date");
            if (!next) {
                const line: CellRange = down
                    ? {
                          top: source.top,
                          bottom: source.bottom,
                          left: source.left + i,
                          right: source.left + i,
                      }
                    : {
                          top: source.top + i,
                          bottom: source.top + i,
                          left: source.left,
                          right: source.right,
                      };
                const reach: CellRange = down
                    ? { ...line, bottom: target.bottom }
                    : { ...line, right: target.right };
                this.fillFrom(line, reach, false);
                continue;
            }
            next.forEach((input, k) => {
                const at = down
                    ? { row: source.bottom + k + 1, col: source.left + i }
                    : { row: source.top + i, col: source.right + k + 1 };
                writes.push({
                    sheet: this.sheet,
                    addr: toA1(at.row, at.col),
                    input,
                    format: lastFormat,
                });
            });
        }
        if (writes.length) this.writeCells(writes);
        this.flashRange(target);
    }

    /** Repeats the source block over the target, shifting formulas, as the fill handle does. */
    private fillFrom(source: CellRange, target: CellRange, flash = true): void {
        const h = source.bottom - source.top + 1;
        const w = source.right - source.left + 1;
        const writes: Write[] = [];
        for (let r = target.top; r <= target.bottom; r++) {
            for (let c = target.left; c <= target.right; c++) {
                if (inRange(source, r, c)) continue;
                const sr = source.top + ((((r - source.top) % h) + h) % h);
                const sc = source.left + ((((c - source.left) % w) + w) % w);
                const from = readState(this.port, this.sheet, toA1(sr, sc));
                writes.push({
                    sheet: this.sheet,
                    addr: toA1(r, c),
                    input: shiftFormula(from.input, r - sr, c - sc),
                    format: from.format,
                });
            }
        }
        this.writeCells(writes);
        if (flash) this.flashRange(target);
    }

    private clearSelection(): void {
        const writes = addressesIn(this.rect)
            .filter((addr) => !this.isLocked(addr))
            .map((addr) => ({ sheet: this.sheet, addr, input: "" }));
        this.writeCells(writes);
    }

    private undoOrRedo(which: "undo" | "redo"): void {
        const step = which === "undo" ? this.history.undo() : this.history.redo();
        if (!step) return;
        applyEdits(this.port, step, which === "undo" ? "before" : "after");
        this.clearCopy();
        this.emit({ type: "change", cells: step.map((e) => e.addr), sheet: this.sheet });
        this.render();
    }

    private autoSum(): void {
        const { row, col } = this.sel.anchor;
        let top = row - 1;
        while (top >= 0 && typeof this.port.getValue(this.sheet, toA1(top, col)) === "number")
            top--;
        const text =
            top + 1 <= row - 1 ? `=SUM(${toA1(top + 1, col)}:${toA1(row - 1, col)})` : "=SUM()";
        this.startEdit(text, "edit");
    }

    // ---------- copy and paste ----------

    private copy(cut: boolean): void {
        const range = this.rect;
        const cells: CellState[][] = [];
        const shown: string[][] = [];
        for (let r = range.top; r <= range.bottom; r++) {
            const line: CellState[] = [];
            const text: string[] = [];
            for (let c = range.left; c <= range.right; c++) {
                const addr = toA1(r, c);
                line.push(readState(this.port, this.sheet, addr));
                text.push(this.port.display(this.sheet, addr));
            }
            cells.push(line);
            shown.push(text);
        }
        const text = toTsv(shown);
        this.clip = { sheet: this.sheet, range, cells, cut, text };
        this.drawCopy();
        navigator.clipboard.writeText(text).catch(() => undefined);
    }

    private onCopyEvent(e: ClipboardEvent): void {
        if (this.edit || !this.clip || !e.clipboardData) return;
        e.clipboardData.setData("text/plain", this.clip.text);
        e.preventDefault();
    }

    private onPasteEvent(e: ClipboardEvent): void {
        if (this.edit) return;
        e.preventDefault();
        clearTimeout(this.pasteTimer);
        this.pasteFrom(e.clipboardData?.getData("text/plain") ?? "");
    }

    /** Pastes text from the system clipboard, or the grid's own copy when the text came from it. */
    private pasteFrom(text: string): void {
        if (text && text !== this.clip?.text) this.pasteText(text);
        else this.pasteClip();
    }

    private pasteClip(): void {
        const clip = this.clip;
        if (!clip) return;
        const target = this.rect;
        const h = clip.range.bottom - clip.range.top + 1;
        const w = clip.range.right - clip.range.left + 1;
        const spread = !isSingleCell(target) && h === 1 && w === 1;
        const dest: CellRange = spread
            ? target
            : {
                  top: target.top,
                  left: target.left,
                  bottom: Math.min(this.rows - 1, target.top + h - 1),
                  right: Math.min(this.cols - 1, target.left + w - 1),
              };
        if (clip.cut && this.port.moveRange && !spread) {
            this.port.moveRange(
                clip.sheet,
                rangeLabel(clip.range),
                this.sheet,
                toA1(dest.top, dest.left),
            );
            this.clearCopy();
            this.setSelection(
                { row: dest.top, col: dest.left },
                { row: dest.bottom, col: dest.right },
            );
            return;
        }
        const writes: Write[] = [];
        const destKeys = new Set<string>();
        for (let r = dest.top; r <= dest.bottom; r++) {
            for (let c = dest.left; c <= dest.right; c++) {
                const sr = (r - dest.top) % h;
                const sc = (c - dest.left) % w;
                const from = clip.cells[sr]?.[sc];
                if (!from) continue;
                const dr = r - (clip.range.top + sr);
                const dc = c - (clip.range.left + sc);
                const addr = toA1(r, c);
                destKeys.add(addr);
                writes.push({
                    sheet: this.sheet,
                    addr,
                    input: clip.cut ? from.input : shiftFormula(from.input, dr, dc),
                    format: from.format,
                });
            }
        }
        if (clip.cut) {
            for (const addr of addressesIn(clip.range)) {
                if (clip.sheet === this.sheet && destKeys.has(addr)) continue;
                writes.unshift({ sheet: clip.sheet, addr, input: "", format: {} });
            }
        }
        this.writeCells(writes);
        // Copied cells can be pasted again until Escape or an edit; cut ones only once.
        if (!clip.cut) this.clip = clip;
        this.setSelection({ row: dest.top, col: dest.left }, { row: dest.bottom, col: dest.right });
    }

    private pasteText(text: string): void {
        const rows = parseTsv(text);
        const { top, left } = this.rect;
        const writes: Write[] = [];
        rows.forEach((line, r) => {
            line.forEach((value, c) => {
                if (!this.inBounds(top + r, left + c)) return;
                writes.push({ sheet: this.sheet, addr: toA1(top + r, left + c), input: value });
            });
        });
        this.writeCells(writes);
        const height = rows.length;
        const width = Math.max(...rows.map((l) => l.length));
        this.setSelection(
            { row: top, col: left },
            { row: top + height - 1, col: left + width - 1 },
        );
    }

    private drawCopy(): void {
        if (this.clip?.sheet !== this.sheet) {
            this.copyBox?.remove();
            this.copyBox = null;
            return;
        }
        if (!this.copyBox) {
            this.copyBox = el("div", "cw-copy");
            this.overlay.append(this.copyBox);
        }
        this.copyBox.style.cssText = this.boxFor(this.clip.range);
    }

    /** Ends copy mode: the marching border goes and there is nothing left to paste. */
    private clearCopy(): void {
        this.clip = null;
        this.copyBox?.remove();
        this.copyBox = null;
    }

    // ---------- mouse ----------

    private onMouseDown(e: MouseEvent): void {
        if (e.button !== 0) return;
        const target = e.target instanceof Element ? e.target : null;
        const at = this.cellAt(target);
        const edit = this.edit;
        if (edit && at) {
            const caret = edit.input.selectionStart ?? edit.input.value.length;
            if (edit.point || canInsertRef(edit.input.value, caret)) {
                e.preventDefault();
                this.pointAt(at, e.shiftKey);
                this.drag = "point";
                return;
            }
        }
        if (edit) this.commit(0, 0);
        // Ctrl+click (Cmd+click on a Mac) follows a link to a place in the workbook.
        const link =
            at && (e.ctrlKey || e.metaKey)
                ? this.port.linkAt?.(this.sheet, toA1(at.row, at.col))
                : null;
        if (link?.startsWith("#")) {
            e.preventDefault();
            this.goTo(link.slice(1));
            return;
        }
        const rowHead = target?.closest("th.cw-rh");
        const colHead = target?.closest("th.cw-ch");
        if (target?.closest("th.cw-corner")) {
            e.preventDefault();
            this.focus();
            this.setSelection({ row: 0, col: 0 }, { row: this.rows - 1, col: this.cols - 1 });
            return;
        }
        if (rowHead instanceof HTMLElement) {
            e.preventDefault();
            this.focus();
            const r = Number(rowHead.dataset["r"]);
            this.setSelection({ row: r, col: 0 }, { row: r, col: this.cols - 1 });
            this.command("selectRow");
            return;
        }
        if (colHead instanceof HTMLElement) {
            e.preventDefault();
            this.focus();
            const c = Number(colHead.dataset["c"]);
            this.setSelection({ row: 0, col: c }, { row: this.rows - 1, col: c });
            this.command("selectColumn");
            return;
        }
        if (!at) return;
        e.preventDefault();
        this.focus();
        if (e.shiftKey || this.rangeMode) {
            this.extendTo(at);
            if (this.rangeMode) {
                this.rangeMode = false;
                this.root.querySelector(".cw-rangebtn")?.setAttribute("aria-pressed", "false");
            }
        } else this.setSelection(at);
        this.drag = "select";
    }

    private onMouseOver(e: MouseEvent): void {
        if (!this.drag || (e.buttons & 1) === 0) return;
        const at = this.cellAt(e.target);
        if (!at) return;
        if (this.drag === "point") this.pointAt(at, true);
        else if (this.drag === "select") {
            if (!sameAddr(at, this.sel.focus)) this.extendTo(at);
        } else {
            this.fillTarget = at;
            this.drawFillPreview();
        }
    }

    private onMouseUp(): void {
        const drag = this.drag;
        this.drag = null;
        if (drag !== "fill") return;
        this.overlay.querySelector(".cw-fillpreview")?.remove();
        const target = this.fillTarget;
        this.fillTarget = null;
        if (!target) return;
        const extended = this.fillExtent(target);
        if (!extended) return;
        this.fillSeries(this.rect, extended);
        this.selections.set(this.sheet, {
            anchor: { row: extended.top, col: extended.left },
            focus: { row: extended.bottom, col: extended.right },
        });
        this.render();
        this.command("fillHandle");
    }

    /** The range the fill handle reaches: down or right, whichever the pointer went further. */
    private fillExtent(target: CellAddress): CellRange | null {
        const range = this.rect;
        const down = target.row - range.bottom;
        const right = target.col - range.right;
        if (down <= 0 && right <= 0) return null;
        return down >= right ? { ...range, bottom: target.row } : { ...range, right: target.col };
    }

    private drawFillPreview(): void {
        const extended = this.fillTarget ? this.fillExtent(this.fillTarget) : null;
        let preview = this.overlay.querySelector<HTMLDivElement>(".cw-fillpreview");
        if (!extended) {
            preview?.remove();
            return;
        }
        if (!preview) {
            preview = el("div", "cw-fillpreview");
            this.overlay.append(preview);
        }
        preview.style.cssText = this.boxFor(extended);
    }

    // ---------- keys ----------

    private onKey(e: KeyboardEvent): void {
        if (e.target !== this.body) return;
        const k = e.key;
        const mod = isMod(e);
        const lower = k.toLowerCase();
        const arrows: Record<string, [number, number]> = {
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
        };
        const step = arrows[k];
        const done = (cmd: string) => {
            e.preventDefault();
            this.command(cmd, e);
        };

        if (step) {
            e.preventDefault();
            const [dr, dc] = step;
            const from = e.shiftKey ? this.sel.focus : this.sel.anchor;
            const to = mod
                ? edge(this.filled, this.bounds, from, dr, dc)
                : { row: from.row + dr, col: from.col + dc };
            const next = this.inBounds(to.row, to.col) ? to : from;
            if (e.shiftKey) this.extendTo(next);
            else this.setSelection(next);
            const dir = k.replace("Arrow", "");
            this.command(`${mod ? "jump" : "move"}${e.shiftKey ? "Select" : ""}${dir}`, e);
            return;
        }
        if (k === "Home") {
            const from = e.shiftKey ? this.sel.focus : this.sel.anchor;
            const to = mod ? { row: 0, col: 0 } : { row: from.row, col: 0 };
            if (e.shiftKey) this.extendTo(to);
            else this.setSelection(to);
            done(mod ? "home" : "rowStart");
            return;
        }
        if (k === "End") {
            const used = this.port.usedCells(this.sheet);
            const from = e.shiftKey ? this.sel.focus : this.sel.anchor;
            let to: CellAddress;
            if (mod) to = lastUsed(used);
            else {
                let col = 0;
                for (const addr of used) {
                    const at = parseA1(addr);
                    if (at?.row === from.row) col = Math.max(col, at.col);
                }
                to = { row: from.row, col };
            }
            if (e.shiftKey) this.extendTo(to);
            else this.setSelection(to);
            done(mod ? "end" : "rowEnd");
            return;
        }
        if (k === "PageDown" || k === "PageUp") {
            const sign = k === "PageDown" ? 1 : -1;
            const from = e.shiftKey ? this.sel.focus : this.sel.anchor;
            let to: CellAddress;
            if (e.altKey) {
                const n = Math.max(
                    1,
                    Math.floor((this.scroll.clientWidth - ROW_HEADER_WIDTH) / DEFAULT_WIDTH),
                );
                to = { row: from.row, col: from.col + sign * n };
                this.scroll.scrollLeft += sign * n * DEFAULT_WIDTH;
            } else {
                const rowH = this.cells[0]?.[0]?.offsetHeight ?? 30;
                const n = Math.max(1, Math.floor((this.scroll.clientHeight - 24) / rowH));
                to = { row: from.row + sign * n, col: from.col };
                this.scroll.scrollTop += sign * n * rowH;
            }
            if (e.shiftKey) this.extendTo(to);
            else this.setSelection(to);
            done(
                e.altKey ? (sign > 0 ? "pageRight" : "pageLeft") : sign > 0 ? "pageDown" : "pageUp",
            );
            return;
        }
        if (k === "Backspace" && mod) {
            this.reveal(true);
            done("revealActive");
            return;
        }
        if (k === "Escape") {
            e.preventDefault();
            this.clip = null;
            this.clearCopy();
            this.render();
            return;
        }
        if (k === " " && e.shiftKey && !mod) {
            const r = this.sel.anchor.row;
            this.setSelection({ row: r, col: 0 }, { row: r, col: this.cols - 1 });
            done("selectRow");
            return;
        }
        if (k === " " && e.ctrlKey) {
            const c = this.sel.anchor.col;
            this.setSelection({ row: 0, col: c }, { row: this.rows - 1, col: c });
            done("selectColumn");
            return;
        }
        if (mod && lower === "a" && !e.shiftKey) {
            const region = currentRegion(this.filled, this.bounds, this.sel.anchor);
            const already = rangeLabel(region) === this.selection;
            const all = { top: 0, left: 0, bottom: this.rows - 1, right: this.cols - 1 };
            const next = already || isSingleCell(region) ? all : region;
            this.setSelection(
                { row: next.top, col: next.left },
                { row: next.bottom, col: next.right },
            );
            done("selectRegion");
            return;
        }
        const shortcut = this.shortcut(e);
        if (shortcut) {
            e.preventDefault();
            shortcut.action();
            this.command(shortcut.cmd, e);
            return;
        }
        if (k === "F9") {
            e.preventDefault();
            this.port.calculation?.recalculate();
            this.render();
            this.command("calculate", e);
            return;
        }
        if (mod && (e.code === "KeyC" || e.code === "KeyX")) {
            // The browser's copy event then puts the text on the system clipboard.
            this.copy(e.code === "KeyX");
            this.command(e.code === "KeyX" ? "cut" : "copy", e);
            return;
        }
        if (mod && e.code === "KeyV") {
            // The browser's paste event brings the clipboard text; without one, read it here.
            clearTimeout(this.pasteTimer);
            this.pasteTimer = setTimeout(() => {
                if (this.clip) {
                    this.pasteClip();
                    return;
                }
                navigator.clipboard
                    .readText()
                    .then((text) => {
                        this.pasteFrom(text);
                    })
                    .catch(() => {
                        this.pasteClip();
                    });
            }, 60);
            this.command("paste", e);
            return;
        }
        if (k === "Enter") {
            e.preventDefault();
            this.moveActive(e.shiftKey ? -1 : 1, 0);
            return;
        }
        if (k === "Tab") {
            e.preventDefault();
            this.moveActive(0, e.shiftKey ? -1 : 1);
            return;
        }
        if (k === "Delete" || k === "Backspace") {
            e.preventDefault();
            const lockedOnly = isSingleCell(this.rect) && this.isLocked(this.activeAddr);
            if (lockedOnly) this.reportLocked(this.activeAddr);
            else this.clearSelection();
            this.command("clear", e);
            return;
        }
        if (k.length === 1 && !mod && !e.altKey) {
            e.preventDefault();
            this.startEdit(k, "enter");
        }
    }

    /** Command keys that act on the selection: fill, formats, undo and redo, edit. */
    private shortcut(e: KeyboardEvent): { cmd: string; action: () => void } | null {
        const mod = isMod(e);
        const code = e.code;
        if (mod && code === "KeyD")
            return {
                cmd: "fillDown",
                action: () => {
                    this.fill("down");
                },
            };
        if (mod && code === "KeyR")
            return {
                cmd: "fillRight",
                action: () => {
                    this.fill("right");
                },
            };
        if (mod && code === "KeyB")
            return {
                cmd: "bold",
                action: () => {
                    this.toggleBold();
                },
            };
        if ((mod && code === "KeyZ" && e.shiftKey) || (mod && code === "KeyY"))
            return {
                cmd: "redo",
                action: () => {
                    this.undoOrRedo("redo");
                },
            };
        if (mod && code === "KeyZ")
            return {
                cmd: "undo",
                action: () => {
                    this.undoOrRedo("undo");
                },
            };
        const formats: Record<string, [string, NumberFormat]> = {
            Digit4: ["currency", "currency"],
            Digit5: ["percent", "percent"],
            Digit1: ["number", "number"],
            Digit3: ["dateFormat", "date"],
        };
        const format = mod && e.shiftKey ? formats[code] : undefined;
        if (format)
            return {
                cmd: format[0],
                action: () => {
                    this.setNumberFormat(format[1]);
                },
            };
        if (e.ctrlKey && code === "Semicolon")
            return {
                cmd: "today",
                action: () => {
                    this.today();
                },
            };
        if ((e.altKey && code === "Equal") || (e.metaKey && e.shiftKey && code === "KeyT"))
            return {
                cmd: "autoSum",
                action: () => {
                    this.autoSum();
                },
            };
        if (
            (e.ctrlKey && e.shiftKey && code === "KeyL") ||
            (e.metaKey && e.shiftKey && code === "KeyF")
        )
            return {
                cmd: "toggleFilter",
                action: () => {
                    this.toggleFilter();
                },
            };
        if (e.key === "F2" || (e.ctrlKey && code === "KeyU"))
            return {
                cmd: "edit",
                action: () => {
                    this.startEdit(null, "edit");
                },
            };
        return null;
    }

    /** Turns an AutoFilter on over the data around the active cell, or off if one is on. */
    private toggleFilter(): void {
        if (this.filters.has(this.sheet)) this.filters.delete(this.sheet);
        else {
            const region = currentRegion(this.filled, this.bounds, this.sel.anchor);
            if (!this.filled(region.top, region.left) && isSingleCell(region)) return;
            this.filters.set(this.sheet, region);
        }
        this.announce(this.filters.has(this.sheet) ? "Filters on." : "Filters off.");
        this.render();
    }

    private today(): void {
        const addr = this.activeAddr;
        const format: CellFormat = { ...this.port.getFormat(this.sheet, addr), number: "date" };
        const input = String(dateSerial(new Date()));
        this.writeCells([{ sheet: this.sheet, addr, input, format }]);
    }

    /** Enter and Tab move inside a selected range, as in Excel; otherwise they move the cursor. */
    private moveActive(dr: number, dc: number): void {
        const range = this.rect;
        const { anchor } = this.sel;
        if (isSingleCell(range)) {
            this.setSelection({ row: anchor.row + dr, col: anchor.col + dc });
            return;
        }
        let row = anchor.row + dr;
        let col = anchor.col + dc;
        if (dc !== 0 && (col > range.right || col < range.left)) {
            col = dc > 0 ? range.left : range.right;
            row += dc;
        }
        if (dr !== 0 && (row > range.bottom || row < range.top)) {
            row = dr > 0 ? range.top : range.bottom;
            col += dr;
        }
        if (row > range.bottom) row = range.top;
        if (row < range.top) row = range.bottom;
        if (col > range.right) col = range.left;
        if (col < range.left) col = range.right;
        // The range stays selected: the active cell moves inside it, the far corner opposite.
        const far = {
            row: row === range.top ? range.bottom : range.top,
            col: col === range.left ? range.right : range.left,
        };
        this.selections.set(this.sheet, { anchor: { row, col }, focus: far });
        this.render();
        this.emit({ type: "select", range: this.selection, sheet: this.sheet });
    }

    // ---------- editing ----------

    private startEdit(initial: string | null, mode: "enter" | "edit"): void {
        const at = { ...this.sel.anchor };
        const addr = toA1(at.row, at.col);
        if (this.isLocked(addr)) {
            this.reportLocked(addr);
            return;
        }
        this.edit?.input.remove();
        const input = el("input", "cw-editor", {
            "data-testid": GRID.editor,
            spellcheck: "false",
            autocomplete: "off",
            "aria-label": `Editing ${addr}`,
        });
        input.value = initial ?? this.port.getInput(this.sheet, addr);
        this.edit = { sheet: this.sheet, at, addr, mode, point: null, input };
        input.addEventListener("keydown", (e) => {
            e.stopPropagation();
            this.onEditKey(e);
        });
        input.addEventListener("input", () => {
            if (this.edit) this.edit.point = null;
            this.paintEditing();
        });
        input.addEventListener("blur", () => {
            setTimeout(() => {
                if (this.edit?.input === input && document.activeElement !== input)
                    this.commit(0, 0, true);
            }, 0);
        });
        this.body.append(input);
        this.positionEditor();
        input.focus({ preventScroll: true });
        input.setSelectionRange(input.value.length, input.value.length);
        this.clearCopy();
        this.paintEditing();
        this.emit({ type: "edit-start", addr });
    }

    private positionEditor(): void {
        const edit = this.edit;
        if (!edit) return;
        const td = this.cells[edit.at.row]?.[edit.at.col];
        if (!td) return;
        const s = edit.input.style;
        s.left = `${String(td.offsetLeft)}px`;
        s.top = `${String(td.offsetTop)}px`;
        s.minWidth = `${String(td.offsetWidth + 1)}px`;
        s.width = `${String(Math.max(td.offsetWidth + 1, edit.input.value.length * 8.4 + 20))}px`;
        s.height = `${String(td.offsetHeight + 1)}px`;
        // Away on another sheet while pointing, the editor stays focused but out of sight.
        edit.input.classList.toggle("cw-away", edit.sheet !== this.sheet);
    }

    private pointAt(at: CellAddress, extend: boolean): void {
        const edit = this.edit;
        if (!edit) return;
        const input = edit.input;
        const text = input.value;
        const prefix = this.sheet === edit.sheet ? "" : sheetPrefix(this.sheet);
        let point = edit.point;
        if (point && point.sheet !== this.sheet) point = null;
        const from = extend && point ? point.from : at;
        const ref = prefix + rangeLabel(rangeOf(from, at));
        if (point) {
            input.value = text.slice(0, point.start) + ref + text.slice(point.start + point.length);
            edit.point = { ...point, from, to: at, length: ref.length };
        } else {
            const caret = input.selectionStart ?? text.length;
            input.value = text.slice(0, caret) + ref + text.slice(caret);
            edit.point = { sheet: this.sheet, from, to: at, start: caret, length: ref.length };
        }
        const end = edit.point.start + edit.point.length;
        input.setSelectionRange(end, end);
        this.positionEditor();
        this.paintEditing();
        this.emit({ type: "point", ref });
    }

    private onEditKey(e: KeyboardEvent): void {
        const edit = this.edit;
        if (!edit) return;
        const input = edit.input;
        if (e.key === "F4" || (e.metaKey && e.code === "KeyT" && !e.shiftKey)) {
            e.preventDefault();
            const next = cycleRef(input.value, input.selectionStart ?? input.value.length);
            input.value = next.text;
            input.setSelectionRange(next.caret, next.caret);
            edit.point = null;
            this.paintEditing();
            this.command("cycleRef", e);
            return;
        }
        if (e.key === "Enter") {
            e.preventDefault();
            if (isMod(e)) {
                this.commitToSelection();
                this.command("fillSelection", e);
            } else this.commit(e.shiftKey ? -1 : 1, 0);
            return;
        }
        if (e.key === "Tab") {
            e.preventDefault();
            this.commit(0, e.shiftKey ? -1 : 1);
            return;
        }
        if (e.key === "Escape") {
            e.preventDefault();
            this.cancel();
            return;
        }
        if (e.key === "F2") {
            e.preventDefault();
            edit.mode = edit.mode === "edit" ? "enter" : "edit";
            edit.point = null;
            this.paintEditing();
            return;
        }
        const arrows: Record<string, [number, number]> = {
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
        };
        const step = arrows[e.key];
        if (step && edit.mode === "enter") {
            const caret = input.selectionStart ?? input.value.length;
            const [dr, dc] = step;
            if (edit.point || canInsertRef(input.value, caret)) {
                e.preventDefault();
                const base = edit.point ? edit.point.to : edit.at;
                const to = {
                    row: Math.max(0, Math.min(this.rows - 1, base.row + dr)),
                    col: Math.max(0, Math.min(this.cols - 1, base.col + dc)),
                };
                this.pointAt(to, e.shiftKey && edit.point !== null);
                return;
            }
            e.preventDefault();
            this.commit(dr, dc);
            return;
        }
        if (edit.point && !["Shift", "Control", "Meta", "Alt"].includes(e.key)) {
            edit.point = null;
            this.paintEditing();
        }
    }

    private commit(dr: number, dc: number, blur = false): void {
        const edit = this.edit;
        if (!edit) return;
        const text = tidyFormula(edit.input.value);
        this.closeEditor(blur);
        if (this.sheet !== edit.sheet) this.showSheet(edit.sheet);
        const skipped = this.writeCells([{ sheet: edit.sheet, addr: edit.addr, input: text }]);
        // Tables grow under an entry, and a formula fills the rest of its table column.
        const effects = skipped.length ? [] : (this.port.afterEntry?.(edit.sheet, edit.addr) ?? []);
        if (effects.length)
            this.writeCells(
                effects.map((e) => ({ sheet: edit.sheet, addr: e.addr, input: e.input })),
            );
        if (dr || dc) this.moveActive(dr, dc);
        else this.render();
    }

    /** Ctrl+Enter: writes the entry into every selected cell, shifting its references. */
    private commitToSelection(): void {
        const edit = this.edit;
        if (!edit) return;
        const text = tidyFormula(edit.input.value);
        this.closeEditor(false);
        if (this.sheet !== edit.sheet) this.showSheet(edit.sheet);
        const range = this.rect;
        const writes: Write[] = addressesIn(range).map((addr) => {
            const at = parseA1(addr) ?? edit.at;
            return {
                sheet: this.sheet,
                addr,
                input: shiftFormula(text, at.row - edit.at.row, at.col - edit.at.col),
            };
        });
        this.writeCells(writes);
        this.flashRange(range);
    }

    private cancel(): void {
        const edit = this.edit;
        if (!edit) return;
        this.closeEditor(false);
        if (this.sheet !== edit.sheet) this.showSheet(edit.sheet);
        this.render();
        this.emit({ type: "edit-cancel", addr: edit.addr });
    }

    private closeEditor(blur: boolean): void {
        const edit = this.edit;
        if (!edit) return;
        this.edit = null;
        edit.input.remove();
        if (!blur) this.focus();
        this.paintEditing();
    }

    // ---------- painting ----------

    private paintEditing(): void {
        for (const box of this.overlay.querySelectorAll(".cw-refbox")) box.remove();
        const edit = this.edit;
        if (this.mode) {
            this.mode.textContent = edit ? (edit.point ? "Point" : "Edit") : "Ready";
        }
        if (this.formulaText) this.paintFormulaBar();
        if (!edit) return;
        this.positionEditor();
        const text = edit.input.value;
        const slots = refColourSlots(text);
        for (const token of formulaRefs(text)) {
            const onSheet = token.sheet ?? edit.sheet;
            if (onSheet.toUpperCase() !== this.sheet.toUpperCase()) continue;
            const range = parseRange((token.ref ?? "").replace(/\$/g, ""));
            if (!range || !this.inBounds(range.top, range.left)) continue;
            const clipped = {
                ...range,
                bottom: Math.min(this.rows - 1, range.bottom),
                right: Math.min(this.cols - 1, range.right),
            };
            const slot = (slots.get(refKey(token)) ?? 0) % REF_SLOTS;
            const box = el("div", `cw-refbox cw-rc${String(slot + 1)}`, {
                "data-testid": GRID.refBox,
            });
            box.style.cssText = this.boxFor(clipped);
            this.overlay.append(box);
        }
    }

    private paintFormulaBar(): void {
        const bar = this.formulaText;
        if (!bar) return;
        const edit = this.edit;
        let text = edit ? edit.input.value : this.port.getInput(this.sheet, this.activeAddr);
        let ghost = false;
        if (!edit && text === "") {
            const source = this.port.spillSource?.(this.sheet, this.activeAddr);
            if (source && source !== this.activeAddr) {
                text = this.port.getFormula(this.sheet, source) ?? "";
                ghost = true;
            }
        }
        bar.classList.toggle("cw-ghost", ghost);
        bar.replaceChildren(...this.formulaNodes(text));
    }

    private formulaNodes(text: string): Node[] {
        if (!text.startsWith("=")) return [document.createTextNode(text)];
        const slots = refColourSlots(text);
        const nodes: Node[] = [document.createTextNode("=")];
        for (const token of tokenize(text.slice(1))) {
            if (token.kind === "ref") {
                const slot = (slots.get(refKey(token)) ?? 0) % REF_SLOTS;
                const span = el("span", `cw-tk-ref cw-rc${String(slot + 1)}`);
                span.textContent = token.text;
                nodes.push(span);
            } else if (token.kind === "fn" || token.kind === "str" || token.kind === "num") {
                const span = el("span", `cw-tk-${token.kind}`);
                span.textContent = token.text;
                nodes.push(span);
            } else nodes.push(document.createTextNode(token.text));
        }
        return nodes;
    }

    private render(): void {
        const range = this.rect;
        const sheet = this.sheet;
        const single = isSingleCell(range);
        const active = this.sel.anchor;
        const circular = new Set(
            (this.port.circularCells?.() ?? []).filter((c) => c.sheet === sheet).map((c) => c.addr),
        );
        for (let r = 0; r < this.rows; r++) {
            const line = this.cells[r];
            if (!line) continue;
            const hidden = this.port.isRowHidden?.(sheet, r + 1) ?? false;
            line[0]?.parentElement?.classList.toggle("cw-hidden", hidden);
            const shown: string[] = [];
            const values: CellValue[] = [];
            for (let c = 0; c < this.cols; c++) {
                const addr = toA1(r, c);
                const formula = this.port.getFormula(sheet, addr);
                values.push(this.port.getValue(sheet, addr));
                shown.push(this.showFormulas && formula ? formula : this.port.display(sheet, addr));
            }
            for (let c = 0; c < this.cols; c++) {
                const td = line[c];
                if (!td) continue;
                const addr = toA1(r, c);
                const value = values[c] ?? null;
                const text = shown[c] ?? "";
                const input = this.port.getInput(sheet, addr);
                const format = this.port.getFormat(sheet, addr);
                const key = `${sheet}!${addr}`;
                const mark = this.marks.get(key);
                const locked = this.locked.has(key);
                const selected = inRange(range, r, c);
                const isActive = active.row === r && active.col === c;
                const isNumber =
                    typeof value === "number" && !(this.showFormulas && input.startsWith("="));
                const textNumber =
                    typeof value === "string" && !input.startsWith("=") && looksNumeric(value);
                const overflow =
                    typeof value === "string" &&
                    text !== "" &&
                    c + 1 < this.cols &&
                    (shown[c + 1] ?? "") === "";
                const spill = this.port.spillSource?.(sheet, addr);
                const table = this.port.tableLook?.(sheet, addr) ?? null;
                const filter = this.filters.get(sheet);
                const filterHead =
                    !!filter && r === filter.top && c >= filter.left && c <= filter.right;
                const classes = [
                    filterHead ? "flt" : "",
                    table?.header ? "tbl-h" : "",
                    table?.band ? "tbl-band" : "",
                    table?.totals ? "tbl-t" : "",
                    isNumber ? "num" : "",
                    isError(value) ? "err" : "",
                    format.bold ? "b" : "",
                    this.headers.has(key) ? "hdr" : "",
                    locked ? "locked" : "",
                    input.startsWith("=") ? "fcell" : "",
                    input.startsWith("=") && this.port.linkAt?.(sheet, addr) ? "lnk" : "",
                    textNumber ? "txtnum" : "",
                    overflow ? "ovf" : "",
                    spill && spill !== addr ? "spilled" : "",
                    circular.has(addr) ? "circ" : "",
                    mark ? `m-${mark}` : "",
                    selected && !single && !isActive ? "insel" : "",
                ]
                    .filter(Boolean)
                    .join(" ");
                const decor = this.opts.decorate?.(sheet, addr) ?? null;
                const withDecor = decor?.fill ? `${classes} cf` : classes;
                if (td.className !== withDecor) td.className = withDecor;
                const scale =
                    decor?.scale === undefined
                        ? ""
                        : `color-mix(in srgb, var(--cf-high) ${String(Math.round(decor.scale * 100))}%, var(--cf-low))`;
                if (td.style.backgroundColor !== scale) td.style.backgroundColor = scale;
                // Text running into empty neighbours sits in a span the pointer passes through,
                // so a click lands on the cell under it. Data bars and icons sit under the text.
                const tableHead = !!table?.header && !this.showFormulas;
                const content = `${text}|${String(overflow)}|${String(decor?.bar ?? "")}|${String(decor?.icon ?? "")}|${String(tableHead)}`;
                if (this.drawn.get(td) !== content) {
                    this.drawn.set(td, content);
                    const parts: Node[] = [];
                    if (decor?.bar !== undefined) {
                        const bar = el("span", "cw-bar", { "aria-hidden": "true" });
                        bar.style.width = `${String(Math.round(decor.bar * 100))}%`;
                        parts.push(bar);
                    }
                    if (decor?.icon !== undefined)
                        parts.push(
                            el("span", "cw-icon", {
                                "data-icon": String(decor.icon),
                                "aria-hidden": "true",
                            }),
                        );
                    if (overflow) {
                        const span = el("span", "cw-ovf");
                        span.textContent = text;
                        parts.push(span);
                    } else parts.push(document.createTextNode(text));
                    if (tableHead) {
                        const button = el("button", "cw-fbtn", {
                            type: "button",
                            tabindex: "-1",
                            "aria-label": `Filter ${text}`,
                        });
                        parts.push(button);
                    }
                    td.replaceChildren(...parts);
                }
                const ovf = overflow ? td.querySelector<HTMLElement>(".cw-ovf") : null;
                if (ovf) {
                    // Like Excel, overflowing text stops at the next cell that holds anything.
                    let room = (this.widths[c] ?? DEFAULT_WIDTH) - 16;
                    for (let n = c + 1; n < this.cols && (shown[n] ?? "") === ""; n++)
                        room += this.widths[n] ?? DEFAULT_WIDTH;
                    const max = `${String(room)}px`;
                    if (ovf.style.maxWidth !== max) ovf.style.maxWidth = max;
                }
                setAttr(td, "data-state", mark ?? null);
                setAttr(td, "aria-selected", selected ? "true" : null);
                setAttr(td, "aria-readonly", locked ? "true" : null);
                setAttr(td, "aria-label", mark ? `${text || "empty"}, ${MARK_WORDS[mark]}` : null);
            }
        }
        this.colHeads.forEach((th, c) => {
            const on = c >= range.left && c <= range.right;
            th.classList.toggle("hl", on);
            setAttr(th, "aria-selected", on ? "true" : null);
        });
        this.rowHeads.forEach((th, r) => {
            const on = r >= range.top && r <= range.bottom;
            th.classList.toggle("hl", on);
            setAttr(th, "aria-selected", on ? "true" : null);
        });
        this.cursor.style.cssText = this.boxFor(range);
        const activeCell = this.cells[active.row]?.[active.col];
        if (activeCell) this.body.setAttribute("aria-activedescendant", activeCell.id);
        if (this.nameBox && document.activeElement !== this.nameBox)
            this.nameBox.textContent = this.selection;
        if (this.tabs) {
            for (const tab of this.tabs.children)
                setAttr(tab, "aria-selected", String(tab.getAttribute("data-value") === sheet));
        }
        this.paintAggregates(range);
        this.paintStatus(circular);
        this.drawCopy();
        this.paintEditing();
        this.announceActive();
        if (document.activeElement === this.body) this.reveal(false);
    }

    private paintAggregates(range: CellRange): void {
        const agg = this.aggregates;
        if (!agg) return;
        const numbers: number[] = [];
        let count = 0;
        const used = this.port.usedCells(this.sheet);
        for (const addr of used) {
            const at = parseA1(addr);
            if (!at || !inRange(range, at.row, at.col)) continue;
            count++;
            const value = this.port.getValue(this.sheet, addr);
            if (typeof value === "number") numbers.push(value);
        }
        if (count < 2 || numbers.length === 0) {
            if (agg.childElementCount) agg.replaceChildren();
            return;
        }
        const sum = numbers.reduce((a, b) => a + b, 0);
        const parts: [string, string][] = [
            ["Average", formatGeneral(sum / numbers.length)],
            ["Count", String(count)],
            ["Sum", formatGeneral(sum)],
        ];
        agg.replaceChildren(
            ...parts.map(([label, value]) => {
                const span = el("span", "");
                const b = el("b", "");
                b.textContent = value;
                span.append(`${label} `, b);
                return span;
            }),
        );
    }

    private paintStatus(circular: Set<string>): void {
        if (this.calcState) {
            const stale = this.port.calculation?.stale() ?? false;
            this.calcState.textContent = stale ? "Calculate" : "";
        }
        let message = this.nameError;
        if (!message && circular.size > 0) {
            const list = [...circular];
            const names =
                list.length === 1
                    ? (list[0] ?? "")
                    : `${list.slice(0, -1).join(", ")} and ${list.at(-1) ?? ""}`;
            message = `Circular reference in ${names}: the formula depends on its own result, so it shows 0.`;
        }
        if (this.alert.textContent !== (message ?? "")) this.alert.textContent = message ?? "";
        this.alert.hidden = !message;
    }

    private announceActive(): void {
        const addr = this.activeAddr;
        const formula = this.port.getFormula(this.sheet, addr);
        const shown = this.port.display(this.sheet, addr);
        const key = `${this.sheet}!${addr}`;
        const parts = [addr];
        if (formula) parts.push("formula", formula);
        parts.push(shown || "empty");
        const mark = this.marks.get(key);
        if (mark) parts.push(MARK_WORDS[mark]);
        if (this.locked.has(key)) parts.push("locked");
        const text = parts.join(", ");
        if (text === this.lastAnnounced) return;
        this.lastAnnounced = text;
        this.announce(text);
    }

    private announce(text: string): void {
        this.announcer.textContent = text;
    }

    /** Name box: jumps to an address or range, or selects a defined name. */
    private goTo(raw: string | null): void {
        const text = (raw ?? "").trim();
        if (!text) return;
        let sheet = this.sheet;
        let ref = text;
        const bang = text.lastIndexOf("!");
        if (bang > 0) {
            sheet = text.slice(0, bang).replace(/^'|'$/g, "");
            ref = text.slice(bang + 1);
        }
        let range = this.port.sheets().includes(sheet) ? parseRange(ref) : null;
        if (!range) {
            const named = this.port.resolveName?.(text);
            if (named) {
                sheet = named.sheet;
                range = parseRange(named.range);
            }
        }
        if (!range && bang < 0 && this.port.defineName?.(text, this.sheet, rangeLabel(this.rect))) {
            if (this.nameBox) this.nameBox.textContent = this.selection;
            this.focus();
            this.command("defineName");
            return;
        }
        if (!range || range.bottom >= this.rows || range.right >= this.cols) {
            this.showNameError(`There's no cell or name called ${text}.`);
            if (this.nameBox) this.nameBox.textContent = this.selection;
            this.focus();
            return;
        }
        this.showSheet(sheet);
        this.focus();
        this.setSelection(
            { row: range.top, col: range.left },
            { row: range.bottom, col: range.right },
        );
        this.reveal(false);
        this.command("goTo");
    }

    private showNameError(message: string): void {
        this.nameError = message;
        clearTimeout(this.nameErrorTimer);
        this.nameErrorTimer = setTimeout(() => {
            this.nameError = null;
            this.render();
        }, NAME_ERROR_MS);
        this.render();
    }

    private reveal(center: boolean): void {
        const { anchor, focus } = this.sel;
        const range = this.rect;
        const wholeCol = range.top === 0 && range.bottom === this.rows - 1;
        const wholeRow = range.left === 0 && range.right === this.cols - 1;
        const row = wholeCol ? anchor.row : focus.row;
        const col = wholeRow ? anchor.col : focus.col;
        const td = this.cells[row]?.[col];
        if (!td) return;
        const sc = this.scroll;
        const top = td.offsetTop;
        const left = td.offsetLeft;
        const headH = this.colHeads[0]?.offsetHeight ?? 25;
        if (center) {
            sc.scrollTop = top - sc.clientHeight / 2;
            sc.scrollLeft = left - sc.clientWidth / 2;
            return;
        }
        if (top - headH < sc.scrollTop) sc.scrollTop = top - headH;
        else if (top + td.offsetHeight > sc.scrollTop + sc.clientHeight)
            sc.scrollTop = top + td.offsetHeight - sc.clientHeight;
        if (left - ROW_HEADER_WIDTH < sc.scrollLeft) sc.scrollLeft = left - ROW_HEADER_WIDTH;
        else if (left + td.offsetWidth > sc.scrollLeft + sc.clientWidth)
            sc.scrollLeft = left + td.offsetWidth - sc.clientWidth;
    }
}
