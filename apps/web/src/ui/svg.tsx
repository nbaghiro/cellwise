import type { IconParts } from "@cellwise/brand";
import { For } from "solid-js";
import { Dynamic } from "solid-js/web";

/** Renders an icon or the mark from @cellwise/brand as real SVG nodes. */
export function Svg(props: { parts: IconParts }) {
    return (
        <svg {...props.parts.attrs}>
            <For each={props.parts.children}>
                {([tag, attrs]) => <Dynamic component={tag} {...attrs} />}
            </For>
        </svg>
    );
}
