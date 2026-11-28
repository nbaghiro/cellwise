import { iconParts } from "@cellwise/brand";
import { createSignal, onCleanup, Show } from "solid-js";
import { SHELL } from "../testids";
import { Svg } from "./svg";
import "./toast.css";

const SHOW_MS = 2200;
const FADE_MS = 400;

const [message, setMessage] = createSignal<{ text: string; out: boolean } | null>(null);
let timers: ReturnType<typeof setTimeout>[] = [];

/** Shows a short confirmation at the bottom of the window, such as "Name saved.". */
export function toast(text: string): void {
    timers.forEach(clearTimeout);
    setMessage({ text, out: false });
    timers = [
        setTimeout(() => setMessage({ text, out: true }), SHOW_MS),
        setTimeout(() => setMessage(null), SHOW_MS + FADE_MS),
    ];
}

/** Where toasts appear. A polite live region, so screen readers announce them. */
export function Toast() {
    onCleanup(() => {
        timers.forEach(clearTimeout);
        setMessage(null);
    });
    return (
        <div class="toast-region" role="status" aria-live="polite">
            <Show when={message()}>
                {(m) => (
                    <div class="toast" classList={{ out: m().out }} data-testid={SHELL.toast}>
                        <Svg parts={iconParts("check")} />
                        <span>{m().text}</span>
                    </div>
                )}
            </Show>
        </div>
    );
}
