import type { IconParts } from "./icon";
import { tokens } from "./tokens";

export interface MarkOptions {
    /** Any CSS length. Defaults to 22px, the size in the site's top bar. */
    size?: string;
    /** Colours default to the CSS custom properties, so the mark follows the page's theme. */
    ink?: string;
    cell?: string;
    primary?: string;
    label?: string;
}

const escape = (value: string): string => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

// The Cellwise mark: a two by two block of cells in a frame, with the bottom-right cell selected.
// Drawn on a 22 unit square to match the site's CSS version (1.5 frame, 2 padding, 2 gap).
export function markParts(options: MarkOptions = {}): IconParts {
    const size = options.size ?? "22px";
    const cell = options.cell ?? "var(--grid)";
    const square = (x: number, y: number, fill: string): IconParts["children"][number] => [
        "rect",
        { x: String(x), y: String(y), width: "6.5", height: "6.5", fill },
    ];
    const attrs: Record<string, string> = {
        xmlns: "http://www.w3.org/2000/svg",
        width: size,
        height: size,
        viewBox: "0 0 22 22",
    };
    if (options.label) {
        attrs["role"] = "img";
        attrs["aria-label"] = options.label;
    } else {
        attrs["aria-hidden"] = "true";
    }
    return {
        attrs,
        children: [
            [
                "rect",
                {
                    x: "0.75",
                    y: "0.75",
                    width: "20.5",
                    height: "20.5",
                    rx: "2.25",
                    fill: "none",
                    stroke: options.ink ?? "var(--ink)",
                    "stroke-width": "1.5",
                },
            ],
            square(3.5, 3.5, cell),
            square(12, 3.5, cell),
            square(3.5, 12, cell),
            square(12, 12, options.primary ?? "var(--primary)"),
        ],
    };
}

export function mark(options: MarkOptions = {}): string {
    const { attrs, children } = markParts(options);
    const attributes = (values: Record<string, unknown>) =>
        Object.entries(values)
            .map(([key, value]) => `${key}="${escape(String(value))}"`)
            .join(" ");
    const body = children.map(([tag, props]) => `<${tag} ${attributes(props)}/>`).join("");
    return `<svg ${attributes(attrs)}>${body}</svg>`;
}

/** The mark with fixed colours, for favicons and anywhere CSS variables don't reach. */
export const markFixed = (size = "22px"): string =>
    mark({ size, ink: tokens.ink, cell: tokens.grid, primary: tokens.primary });
