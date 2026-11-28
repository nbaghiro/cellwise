import type { Grid } from "@cellwise/grid";

// Helpers for the small sheets on the home page: they load when they come near the viewport, fit
// their columns to the card, and let Tab move on past them.

let observer: IntersectionObserver | null = null;
const waiting = new Map<Element, () => void>();

const release = (el: Element) => {
    const run = waiting.get(el);
    waiting.delete(el);
    observer?.unobserve(el);
    run?.();
};

/** Runs `fn` once the page has loaded and the browser is idle. */
export function whenIdle(fn: () => void): void {
    const later = () => {
        if ("requestIdleCallback" in window) requestIdleCallback(fn, { timeout: 3000 });
        else setTimeout(fn, 1500);
    };
    if (document.readyState === "complete") later();
    else addEventListener("load", later, { once: true });
}

/**
 * Runs `start` once: when the element comes within 400px of the viewport, or when the browser is
 * idle after load, whichever is first. Either way it stays off the first paint.
 */
export function whenNear(el: Element, start: () => void): void {
    observer ??= new IntersectionObserver(
        (entries) => {
            for (const entry of entries) if (entry.isIntersecting) release(entry.target);
        },
        { rootMargin: "400px 0px" },
    );
    waiting.set(el, start);
    observer.observe(el);
    whenIdle(() => {
        release(el);
    });
}

/** Calls `tick` every `ms` while the element is on screen and the tab is showing. */
export function everyWhileShown(el: Element, ms: number, tick: () => void): void {
    let shown = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
        const run = shown && document.visibilityState === "visible";
        if (run && timer === undefined) timer = setInterval(tick, ms);
        if (!run && timer !== undefined) {
            clearInterval(timer);
            timer = undefined;
        }
    };
    new IntersectionObserver(([entry]) => {
        shown = entry?.isIntersecting ?? false;
        sync();
    }).observe(el);
    document.addEventListener("visibilitychange", sync);
}

const load = () => Promise.all([import("@cellwise/grid"), import("@cellwise/grid/model")]);
let modules: ReturnType<typeof load> | null = null;

/** Loads the grid, its model and the engine, once for the whole page. */
export function loadSheet(): ReturnType<typeof load> {
    modules ??= load();
    return modules;
}

/**
 * Shrinks the columns to the card, as an auto table layout does, and keeps the cursor on its cell
 * when the card changes width. Tab leaves the sheet unless a cell is being edited.
 */
export function embed(host: HTMLElement, grid: Grid): void {
    host.classList.add("cw-embed");
    const table = host.querySelector<HTMLElement>(".cw-table");
    if (table) {
        table.style.width = "";
        table.style.tableLayout = "auto";
        // Text drawn over its neighbours doesn't count towards a column's width in an auto layout,
        // so each column keeps room for its longest such text, up to its set width.
        for (const th of table.querySelectorAll<HTMLElement>("th.cw-ch")) {
            const texts = table.querySelectorAll<HTMLElement>(
                `td[data-c="${th.dataset["c"] ?? ""}"] .cw-ovf`,
            );
            const need = Math.max(0, ...[...texts].map((t) => t.offsetWidth + 16));
            if (need > 0)
                th.style.minWidth = `${String(Math.min(need, parseFloat(th.style.width) || need))}px`;
        }
    }
    let width = 0;
    new ResizeObserver(() => {
        if (host.clientWidth === width || grid.editing) return;
        width = host.clientWidth;
        grid.select(grid.selection);
    }).observe(host);
    host.addEventListener(
        "keydown",
        (e) => {
            if (e.key === "Tab" && !grid.editing) e.stopPropagation();
        },
        true,
    );
}
