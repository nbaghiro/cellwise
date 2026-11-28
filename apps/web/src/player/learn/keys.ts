// Number keys pick an option in predict and choice steps, unless the learner is typing somewhere.
// The sheets on these steps are read-only, so a key the focused grid refuses still picks.

function typingIn(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    return (
        target.isContentEditable ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
    );
}

/** Calls pick(index) when 1 to count is pressed anywhere on the page. Returns an undo. */
export function listenNumberKeys(count: number, pick: (index: number) => void): () => void {
    const listener = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey || e.altKey || typingIn(e.target)) return;
        if (!/^[1-9]$/.test(e.key)) return;
        const n = Number(e.key);
        if (n <= count) pick(n - 1);
    };
    document.addEventListener("keydown", listener);
    return () => {
        document.removeEventListener("keydown", listener);
    };
}
