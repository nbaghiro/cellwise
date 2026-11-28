import { For } from "solid-js";

export interface SegmentOption<T extends string> {
    readonly value: T;
    readonly label: string;
}

/** A row of buttons where one is on, as the reference's segmented controls. */
export function Segments<T extends string>(props: {
    label: string;
    testid: string;
    optionTestid: string;
    options: readonly SegmentOption<T>[];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <div class="me-seg" role="group" aria-label={props.label} data-testid={props.testid}>
            <For each={props.options}>
                {(o) => {
                    const on = () => props.value === o.value;
                    return (
                        <button
                            type="button"
                            class={on() ? "on" : ""}
                            aria-pressed={on()}
                            data-testid={props.optionTestid}
                            data-value={o.value}
                            data-state={on() ? "on" : "off"}
                            onClick={() => {
                                props.onChange(o.value);
                            }}
                        >
                            {o.label}
                        </button>
                    );
                }}
            </For>
        </div>
    );
}
