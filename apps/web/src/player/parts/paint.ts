// Formats draw state the grid doesn't know about (Flash Fill ghosts, borders, fills, highlights) as
// data attributes on its cells. The grid redraws classes and text but leaves these alone, so the
// format's stylesheet can show them.

/** Sets an attribute on the listed cells and removes it from every other cell. */
export function paintCells(
    root: HTMLElement,
    attr: string,
    values: ReadonlyMap<string, string>,
): void {
    for (const td of root.querySelectorAll<HTMLElement>(`[${attr}]`)) {
        const addr = td.dataset["addr"] ?? "";
        if (!values.has(addr)) td.removeAttribute(attr);
    }
    for (const [addr, value] of values) {
        const td = root.querySelector<HTMLElement>(`[data-addr="${addr}"]`);
        if (td && td.getAttribute(attr) !== value) td.setAttribute(attr, value);
    }
}

/** The same value on every cell in a list. */
export const onCells = (cells: Iterable<string>, value = ""): Map<string, string> =>
    new Map([...cells].map((c) => [c, value]));
