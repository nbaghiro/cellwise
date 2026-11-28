import { iconParts, tokens } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";

// The unit badge from the design references: a perforated stamp in the unit's colour, with a frame
// and the unit's icon. Colours are mixed here rather than with color-mix(), so the same SVG renders
// in the browser and in the Open Graph images.

const channels = (hex: string): number[] =>
    [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** `color` mixed into the panel colour, `percent` of the way. */
export function tint(color: string, percent: number, base: string = tokens.panel): string {
    const a = channels(color);
    const b = channels(base);
    return `#${a
        .map((value, i) => Math.round((value * percent + (b[i] ?? 0) * (100 - percent)) / 100))
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("")}`;
}

function perforated(x0: number, y0: number, x1: number, y1: number, n: number, r: number): string {
    const points = (a: number, b: number) =>
        Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / (n + 1));
    let d = `M${x0} ${y0}`;
    for (const p of points(x0, x1)) d += ` L${p - r} ${y0} A${r} ${r} 0 0 0 ${p + r} ${y0}`;
    d += ` L${x1} ${y0}`;
    for (const p of points(y0, y1)) d += ` L${x1} ${p - r} A${r} ${r} 0 0 0 ${x1} ${p + r}`;
    d += ` L${x1} ${y1}`;
    for (const p of points(x0, x1).reverse())
        d += ` L${p + r} ${y1} A${r} ${r} 0 0 0 ${p - r} ${y1}`;
    d += ` L${x0} ${y1}`;
    for (const p of points(y0, y1).reverse())
        d += ` L${x0} ${p + r} A${r} ${r} 0 0 0 ${x0} ${p - r}`;
    return `${d} Z`;
}

const attrs = (props: Record<string, string | number | undefined>): string =>
    Object.entries(props)
        .flatMap(([key, value]) => (value === undefined ? [] : [`${key}="${String(value)}"`]))
        .join(" ");

/**
 * The stamp's shapes in a 100 by 100 box, to place inside another SVG. `size` is the width in
 * pixels the outlines are drawn for, so they stay hairlines at any size.
 */
export function stampShapes(icon: IconName, color: string, size: number): string {
    const px = 100 / size;
    const holes = perforated(6, 6, 94, 94, 8, 2.6);
    const { children } = iconParts(icon);
    const glyph = children.map(([tag, props]) => `<${tag} ${attrs(props)}/>`).join("");
    // Lucide draws on a 24 unit grid; the icon fills 38% of the stamp.
    const box = 38;
    const at = 50 - box / 2;
    return [
        `<path d="${holes}" fill="${tint(color, 8)}" stroke="${tint(color, 35)}" `,
        `stroke-width="${0.8 * px}"/>`,
        `<rect x="17" y="17" width="66" height="66" fill="none" stroke="${color}" `,
        `stroke-width="${px}"/>`,
        `<g transform="translate(${at} ${at}) scale(${box / 24})" fill="none" stroke="${color}"`,
        ` stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>`,
    ].join("");
}

/** The stamp as a standalone SVG, decorative unless given a label. */
export function stamp(icon: IconName, color: string, size: number, label?: string): string {
    const a11y = label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" ` +
        `height="${size}" ${a11y}>${stampShapes(icon, color, size)}</svg>`
    );
}
