import { iconParts } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";

// Postmark badges as one SVG each, drawn like badge() in .scratchpad/simple/data.js: an exercise
// is a round postmark in its unit's colour (waves from 40px, unit name and date from 96px), a
// unit is a perforated stamp with a frame. Moves to @cellwise/badges once that package has it.

export interface BadgeOptions {
    icon: IconName;
    color: string;
    size: number;
    /** Unit name along the top of a postmark of 96px or more. */
    unit?: string;
    /** Days ago it was earned, dated along the bottom of a postmark of 96px or more. */
    ago?: number;
}

let uid = 0;

const NS = 'vector-effect="non-scaling-stroke"';
const tint = (color: string, percent: number) =>
    `color-mix(in srgb, ${color} ${String(percent)}%, var(--panel))`;
const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function glyph(name: IconName, cx: number, cy: number, size: number, color: string): string {
    const { children } = iconParts(name);
    const k = size / 24;
    const body = children
        .map(([tag, props]) => {
            const attrs = Object.entries(props)
                .map(([key, value]) => `${key}="${String(value)}"`)
                .join(" ");
            return `<${tag} ${attrs}/>`;
        })
        .join("");
    const x = cx - size / 2;
    const y = cy - size / 2;
    return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}

function stampPath(x0: number, y0: number, x1: number, y1: number, n: number, r: number): string {
    const pts = (a: number, b: number) =>
        Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / (n + 1));
    let d = `M${String(x0)} ${String(y0)}`;
    for (const p of pts(x0, x1))
        d += ` L${String(p - r)} ${String(y0)} A${String(r)} ${String(r)} 0 0 0 ${String(p + r)} ${String(y0)}`;
    d += ` L${String(x1)} ${String(y0)}`;
    for (const p of pts(y0, y1))
        d += ` L${String(x1)} ${String(p - r)} A${String(r)} ${String(r)} 0 0 0 ${String(x1)} ${String(p + r)}`;
    d += ` L${String(x1)} ${String(y1)}`;
    for (const p of pts(x0, x1).reverse())
        d += ` L${String(p + r)} ${String(y1)} A${String(r)} ${String(r)} 0 0 0 ${String(p - r)} ${String(y1)}`;
    d += ` L${String(x0)} ${String(y1)}`;
    for (const p of pts(y0, y1).reverse())
        d += ` L${String(x0)} ${String(p + r)} A${String(r)} ${String(r)} 0 0 0 ${String(x0)} ${String(p - r)}`;
    return `${d} Z`;
}

const frame = (size: number, inner: string) =>
    `<svg class="bdg" width="${String(size)}" height="${String(size)}" viewBox="0 0 100 100" overflow="visible" aria-hidden="true">${inner}</svg>`;

/** An earned exercise postmark. */
export function postmark({ icon, color, size, unit, ago }: BadgeOptions): string {
    const waves = size >= 40;
    const words = size >= 96 && unit !== undefined;
    const cx = waves ? 41 : 50;
    const r = waves ? 36 : 40;
    const ri = waves ? 23 : 26;
    let svg = "";
    if (waves) {
        svg += [38, 50, 62]
            .map(
                (y) =>
                    `<path d="M66 ${String(y)} q5 -4.5 10 0 t10 0 t10 0" style="fill:none;stroke:${tint(color, 55)}" stroke-width="1.2" ${NS}/>`,
            )
            .join("");
    }
    svg += `<circle cx="${String(cx)}" cy="50" r="${String(r)}" style="fill:${tint(color, 7)};stroke:${color}" stroke-width="1.3" ${NS}/>`;
    svg += `<circle cx="${String(cx)}" cy="50" r="${String(ri)}" style="fill:none;stroke:${tint(color, 40)}" stroke-width="0.9" ${NS}/>`;
    if (words) {
        const id = `pm${String(uid++)}`;
        const rt = ri + 3.2;
        const rb = r - 3.6;
        const ts = `fill="${color}" font-family="Roboto Mono, monospace" font-weight="600" font-size="6.2" letter-spacing="0.7" text-anchor="middle"`;
        svg +=
            `<defs><path id="${id}t" d="M${String(cx - rt)} 50 A${String(rt)} ${String(rt)} 0 0 1 ${String(cx + rt)} 50"/>` +
            `<path id="${id}b" d="M${String(cx - rb)} 50 A${String(rb)} ${String(rb)} 0 0 0 ${String(cx + rb)} 50"/></defs>` +
            `<text ${ts}><textPath href="#${id}t" startOffset="50%">${esc(unit)}</textPath></text>` +
            `<text ${ts}><textPath href="#${id}b" startOffset="50%"${ago === undefined ? "" : ` data-ago="${String(ago)}"`}></textPath></text>`;
    }
    const frac = waves ? (words ? 0.24 : 0.3) : 0.36;
    svg += glyph(icon, cx, 50, frac * 100, color);
    return frame(size, svg);
}

/** An earned unit stamp. */
export function unitStamp({ icon, color, size }: BadgeOptions): string {
    const n = size < 40 ? 5 : 8;
    const rr = size < 40 ? 4 : 2.6;
    let svg = `<path d="${stampPath(6, 6, 94, 94, n, rr)}" style="fill:${tint(color, 8)};stroke:${tint(color, 35)}" stroke-width="0.8" ${NS}/>`;
    svg += `<rect x="17" y="17" width="66" height="66" fill="none" stroke="${color}" stroke-width="1" ${NS}/>`;
    svg += glyph(icon, 50, 50, 38, color);
    return frame(size, svg);
}
