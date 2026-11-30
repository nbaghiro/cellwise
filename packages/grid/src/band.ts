// A green band drawn as a faint, live sheet: the cell under the pointer is highlighted and named,
// a drag selects a range with its count, and chosen elements sit in merged cells that hide the
// gridlines inside them. The site's hero and the app's auth pages both use it. It's decoration:
// touch scrolls as usual, nothing here takes focus, and the canvas should be aria-hidden.

export const BAND_COLUMN = 92;
export const BAND_ROW = 28;

/** Space between a merged cell's left gridline and its text, as in the grid's cells. */
const INSET = 14;
const EPS = 1e-6;

export interface BandArea {
    readonly c1: number;
    readonly c2: number;
    readonly r1: number;
    readonly r2: number;
}

export interface BandSheetOptions {
    /** The band. A press on it starts a selection unless it lands on `skip`. */
    readonly host: HTMLElement;
    readonly canvas: HTMLCanvasElement;
    /** Gets the text the canvas shows (a cell, a merged cell or a range), for tests. */
    readonly label?: HTMLElement | null;
    /** Elements that each sit in a merged cell. */
    readonly merged: readonly HTMLElement[];
    /** The column lines fall 14px left of this element, as they do of a cell's text. */
    readonly anchor: HTMLElement;
    /** The band's colour, which fills the merged cells. */
    readonly fill: string;
    /** The colour of the text in the selection's tag. */
    readonly ink: string;
    /** Draws the gridlines in this colour too; leave it out when CSS draws them. */
    readonly gridlines?: string;
    /** Presses on elements matching this start no selection. */
    readonly skip?: string;
    /** Called when the column lines move, so CSS gridlines can follow. */
    readonly onOffset?: (offset: number) => void;
}

export interface BandSheet {
    /** Measures again and redraws. */
    relayout(): void;
    /** Removes every listener and observer. */
    destroy(): void;
}

export function columnName(c: number): string {
    let s = "";
    let n = c + 1;
    while (n > 0) {
        const m = (n - 1) % 26;
        s = String.fromCharCode(65 + m) + s;
        n = Math.floor((n - 1) / 26);
    }
    return s;
}

/** The range's text in the tag: one cell's name, or both corners and how many cells. */
export function rangeTag(a: BandArea, name: (c: number, r: number) => string): string {
    const n = (a.c2 - a.c1 + 1) * (a.r2 - a.r1 + 1);
    return n > 1 ? `${name(a.c1, a.r1)}:${name(a.c2, a.r2)}  Count ${String(n)}` : name(a.c1, a.r1);
}

/** Widens an area until no merged cell is cut by its edge, as Excel's selection does. */
export function growToMerges(a: BandArea, merges: readonly BandArea[]): BandArea {
    let g = a;
    let changed = true;
    while (changed) {
        changed = false;
        for (const m of merges) {
            if (m.c2 < g.c1 || m.c1 > g.c2 || m.r2 < g.r1 || m.r1 > g.r2) continue;
            const n = {
                c1: Math.min(g.c1, m.c1),
                c2: Math.max(g.c2, m.c2),
                r1: Math.min(g.r1, m.r1),
                r2: Math.max(g.r2, m.r2),
            };
            if (n.c1 !== g.c1 || n.c2 !== g.c2 || n.r1 !== g.r1 || n.r2 !== g.r2) {
                g = n;
                changed = true;
            }
        }
    }
    return g;
}

export function mountBandSheet(opts: BandSheetOptions): BandSheet {
    const { host, canvas, label = null, merged, anchor, fill, ink } = opts;
    const ctx = canvas.getContext("2d");
    const CW = BAND_COLUMN;
    const RH = BAND_ROW;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let gx = 0;
    let offsetKnown = false;
    let merges: BandArea[] = [];
    let pointer: { x: number; y: number } | null = null;
    let sel: { c1: number; r1: number; c2: number; r2: number } | null = null;
    let dragging = false;
    let visible = true;
    let queued = false;

    // The partial column left of the first full line is A.
    const name = (c: number, r: number) => `${columnName(c + (gx > 0 ? 1 : 0))}${String(r + 1)}`;

    // Reads every rect before writing anything, so a relayout costs one style pass.
    const layout = () => {
        const box = canvas.getBoundingClientRect();
        const at = anchor.getBoundingClientRect();
        const rects = merged.map((el) => el.getBoundingClientRect());
        const next = (((at.left - box.left - INSET) % CW) + CW) % CW;
        if (next !== gx || !offsetKnown) {
            gx = next;
            offsetKnown = true;
            opts.onOffset?.(gx);
        }
        merges = rects
            .filter((r) => r.width > 0 && r.height > 0)
            .map((r) => {
                const left = r.left - box.left;
                const right = r.right - box.left;
                const top = r.top - box.top;
                const bottom = r.bottom - box.top;
                return {
                    c1: Math.floor((left - INSET - gx) / CW + EPS),
                    c2: Math.floor((right + 6 - gx) / CW),
                    r1: Math.floor(top / RH),
                    r2: Math.floor((bottom - 2) / RH),
                };
            });
    };

    const size = () => {
        dpr = Math.min(2, devicePixelRatio || 1);
        const box = canvas.getBoundingClientRect();
        width = box.width;
        height = box.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        layout();
    };

    const mergeAt = (c: number, r: number) =>
        merges.find((m) => c >= m.c1 && c <= m.c2 && r >= m.r1 && r <= m.r2);

    const selected = (): BandArea | null =>
        sel
            ? growToMerges(
                  {
                      c1: Math.min(sel.c1, sel.c2),
                      c2: Math.max(sel.c1, sel.c2),
                      r1: Math.min(sel.r1, sel.r2),
                      r2: Math.max(sel.r1, sel.r2),
                  },
                  merges,
              )
            : null;

    const hovered = () => {
        if (!pointer || dragging) return null;
        const pc = Math.floor((pointer.x - gx) / CW);
        const pr = Math.floor(pointer.y / RH);
        const m = mergeAt(pc, pr);
        const area = m ?? { c1: pc, c2: pc, r1: pr, r2: pr };
        if (area.r1 < 0 || area.c1 < -1) return null;
        return { area, merged: m !== undefined };
    };

    const updateLabel = () => {
        if (!label) return;
        const range = selected();
        const hover = hovered();
        let text = "";
        if (dragging && range) text = rangeTag(range, name);
        else if (hover)
            text = hover.merged
                ? `${name(hover.area.c1, hover.area.r1)}, merged`
                : name(hover.area.c1, hover.area.r1);
        else if (range) text = rangeTag(range, name);
        if (label.textContent !== text) label.textContent = text;
    };

    const rect = (a: BandArea) => ({
        x: gx + a.c1 * CW,
        y: a.r1 * RH,
        w: (a.c2 - a.c1 + 1) * CW,
        h: (a.r2 - a.r1 + 1) * RH,
    });

    const draw = () => {
        queued = false;
        if (!ctx || !visible || width === 0) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.font = "500 11px 'Roboto Mono', monospace";
        ctx.globalAlpha = 1;
        if (opts.gridlines) {
            ctx.strokeStyle = opts.gridlines;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = gx; x < width; x += CW) {
                ctx.moveTo(Math.round(x) + 0.5, 0);
                ctx.lineTo(Math.round(x) + 0.5, height);
            }
            for (let y = 0; y < height; y += RH) {
                ctx.moveTo(0, y + 0.5);
                ctx.lineTo(width, y + 0.5);
            }
            ctx.stroke();
        }
        // Merged cells hide the gridlines inside them; the outline stays an ordinary gridline.
        for (const m of merges) {
            const { x, y, w, h } = rect(m);
            ctx.fillStyle = fill;
            ctx.fillRect(x + 1, y + 1, w - 1, h - 1);
            ctx.strokeStyle = opts.gridlines ?? "rgba(255,255,255,.06)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, w, h);
        }
        const range = selected();
        if (range) {
            const { x, y, w, h } = rect(range);
            ctx.fillStyle = "rgba(255,255,255,.1)";
            ctx.fillRect(x, y, w, h);
            ctx.globalAlpha = 0.85;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(x + w - 4, y + h - 4, 7, 7);
            const tag = rangeTag(range, name);
            const tw = ctx.measureText(tag).width + 14;
            ctx.globalAlpha = 1;
            ctx.fillRect(x, y - 20, tw, 18);
            ctx.fillStyle = ink;
            ctx.fillText(tag, x + 7, y - 7);
        }
        const hover = hovered();
        if (hover) {
            const { x, y, w, h } = rect(hover.area);
            ctx.fillStyle = "#fde68a";
            ctx.globalAlpha = 0.1;
            ctx.fillRect(x, y, w, h);
            ctx.globalAlpha = 0.55;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(x + w - 4, y + h - 4, 7, 7);
            ctx.fillStyle = "rgba(255,255,255,.6)";
            const at = name(hover.area.c1, hover.area.r1);
            if (hover.merged) ctx.fillText(`${at}, merged`, x + 4, y - 7);
            else ctx.fillText(at, x + 6, y + h - 9);
        }
        ctx.globalAlpha = 1;
    };

    const redraw = () => {
        updateLabel();
        if (!visible || queued) return;
        queued = true;
        requestAnimationFrame(draw);
    };

    const relayout = () => {
        size();
        redraw();
    };

    const cellAt = (e: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        const x = e.clientX - box.left;
        const y = e.clientY - box.top;
        if (x < 0 || y < 0 || x > width || y > height) return null;
        return { c: Math.floor((x - gx) / CW), r: Math.floor(y / RH) };
    };

    // Touch scrolls the page as usual; only a mouse or pen points at cells.
    const down = (e: PointerEvent) => {
        if (e.pointerType === "touch" || e.button !== 0) return;
        if (opts.skip && e.target instanceof Element && e.target.closest(opts.skip)) return;
        const cell = cellAt(e);
        if (!cell) {
            sel = null;
            redraw();
            return;
        }
        e.preventDefault();
        dragging = true;
        sel = { c1: cell.c, r1: cell.r, c2: cell.c, r2: cell.r };
        redraw();
    };
    const move = (e: PointerEvent) => {
        if (e.pointerType === "touch" || (!visible && !dragging)) return;
        const box = canvas.getBoundingClientRect();
        const x = e.clientX - box.left;
        const y = e.clientY - box.top;
        pointer = x >= 0 && y >= 0 && x <= width && y <= height ? { x, y } : null;
        if (dragging && sel) {
            const cell = cellAt(e);
            if (cell) {
                sel.c2 = cell.c;
                sel.r2 = cell.r;
            }
        }
        redraw();
    };
    const up = () => {
        if (!dragging) return;
        dragging = false;
        redraw();
    };
    const leave = () => {
        if (!pointer) return;
        pointer = null;
        redraw();
    };

    host.addEventListener("pointerdown", down);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", leave);

    const seen = new IntersectionObserver(([entry]) => {
        visible = entry?.isIntersecting ?? true;
        if (visible) redraw();
    });
    seen.observe(canvas);
    const watch = new ResizeObserver(relayout);
    watch.observe(canvas);
    watch.observe(anchor);
    // An entrance animation moves the text while it runs; measure again once it settles.
    for (const el of merged) {
        watch.observe(el);
        el.addEventListener("animationend", relayout);
    }
    let live = true;
    document.fonts.ready
        .then(() => {
            if (live) relayout();
        })
        .catch(() => {
            // Fonts that fail to load leave the fallback layout, which is already measured.
        });
    relayout();

    return {
        relayout,
        destroy() {
            live = false;
            host.removeEventListener("pointerdown", down);
            removeEventListener("pointermove", move);
            removeEventListener("pointerup", up);
            document.documentElement.removeEventListener("pointerleave", leave);
            for (const el of merged) el.removeEventListener("animationend", relayout);
            seen.disconnect();
            watch.disconnect();
        },
    };
}
