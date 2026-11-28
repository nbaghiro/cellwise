import { createSignal } from "solid-js";

const [unsaved, setUnsaved] = createSignal(false);

/**
 * True once anything couldn't be saved in this browser this session: storage is blocked or full,
 * or a newer deploy wrote a version this one doesn't read. The shell shows one notice for it.
 */
export const storageUnsaved = unsaved;

export const STORAGE_NOTICE = "Progress won't be saved in this browser.";

export function markUnsaved(): void {
    setUnsaved(true);
}
