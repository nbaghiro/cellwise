import type { IconNode } from "lucide";
import { ICONS } from "./icon-set";
import type { IconName } from "./icon-set";

export interface IconOptions {
    /** Any CSS length. Defaults to 1em, so the icon follows the surrounding font size. */
    size?: string;
    /** Read out by screen readers. Without one the icon is hidden from them. */
    label?: string;
    className?: string;
    strokeWidth?: number;
}

export interface IconParts {
    attrs: Record<string, string>;
    children: IconNode;
}

const escape = (value: string): string =>
    value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const attributes = (attrs: Record<string, string | number | undefined>): string =>
    Object.entries(attrs)
        .flatMap(([key, value]) =>
            value === undefined ? [] : [`${key}="${escape(String(value))}"`],
        )
        .join(" ");

// Renders like <iconify-icon icon="lucide:..."> in the design references: a square the size of the
// text, drawn in currentColor.
export function iconParts(name: IconName, options: IconOptions = {}): IconParts {
    const size = options.size ?? "1em";
    const attrs: Record<string, string> = {
        xmlns: "http://www.w3.org/2000/svg",
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": String(options.strokeWidth ?? 2),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "data-icon": name,
    };
    if (options.className) attrs["class"] = options.className;
    if (options.label) {
        attrs["role"] = "img";
        attrs["aria-label"] = options.label;
    } else {
        attrs["aria-hidden"] = "true";
    }
    return { attrs, children: ICONS[name] };
}

export function icon(name: IconName, options: IconOptions = {}): string {
    const { attrs, children } = iconParts(name, options);
    const body = children.map(([tag, props]) => `<${tag} ${attributes(props)}/>`).join("");
    const title = options.label ? `<title>${escape(options.label)}</title>` : "";
    return `<svg ${attributes(attrs)}>${title}${body}</svg>`;
}

export const isIconName = (name: string): name is IconName => Object.hasOwn(ICONS, name);
