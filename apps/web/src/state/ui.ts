// Interface choices that only matter in this browser, under cellwise.ui.v1. Never synced.
import { createSignal } from "solid-js";
import { markUnsaved } from "./notice";
import { persisted, STORAGE } from "./storage";

interface Ui {
    readonly stepStrip: "open" | "closed";
}

const store = persisted<Ui>(
    STORAGE.ui,
    () => ({ stepStrip: "closed" }),
    (raw) => {
        const strip = raw["stepStrip"];
        return strip === "open" || strip === "closed" ? { stepStrip: strip } : null;
    },
);

const [ui, setUi] = createSignal<Ui>(store.load().value);

/** Whether the exercise page's step strip is expanded. Collapsed until the learner opens it. */
export const stepStripOpen = (): boolean => ui().stepStrip === "open";

export function setStepStripOpen(open: boolean): void {
    const r = store.update(() => ({ stepStrip: open ? "open" : "closed" }), ui());
    if (!r.saved) markUnsaved();
    setUi(r.value);
}
