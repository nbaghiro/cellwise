// A screen can name itself in the window title, such as an exercise by its own title. The shell
// falls back to the screen's label.
import { createEffect, createSignal, onCleanup } from "solid-js";

const [own, setOwn] = createSignal<string | null>(null);

export const ownTitle = own;

/** Uses this title while the calling component is mounted. */
export function useTitle(title: () => string | undefined): void {
    createEffect(() => {
        setOwn(title() ?? null);
    });
    onCleanup(() => setOwn(null));
}
