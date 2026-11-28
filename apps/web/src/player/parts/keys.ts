import { onCleanup } from "solid-js";

/**
 * Listens for keys on an element before the grid inside it sees them, for shortcuts a format adds
 * to the sheet (Flash Fill, Insert chart) or keys it keeps away from the grid.
 */
export function captureKeys(el: HTMLElement, listener: (e: KeyboardEvent) => void): void {
    el.addEventListener("keydown", listener, true);
    onCleanup(() => {
        el.removeEventListener("keydown", listener, true);
    });
}
