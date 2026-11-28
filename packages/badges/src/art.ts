// The postmark badge drawings, ported from badge() in .scratchpad/simple/data.js. Exercise: a round
// postmark in the unit's colour with the exercise's icon; from 40px three cancellation waves; from
// 96px the unit name along the top of the ring and the date along the bottom. Unit: a perforated
// stamp with a frame. Course: the same stamp with a double frame. Not yet earned: dashed and grey.
import { iconParts, isIconName, tokens } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";

export type BadgeKind = "exercise" | "unit" | "course";

export interface BadgeArt {
    readonly kind: BadgeKind;
    /** A Lucide icon name; an unknown one draws the award icon. */
    readonly icon: string;
    /** The unit's colour as #rrggbb. Courses default to the primary green. */
    readonly color?: string;
    readonly earned: boolean;
    /** Pixels. Waves start at 40, words at 96. */
    readonly size: number;
    /** Exercise postmarks of 96px or more: the unit name along the top of the ring. */
    readonly unitName?: string;
    /** Exercise postmarks of 96px or more: the date along the bottom, such as "3 Nov 2026". */
    readonly date?: string;
    /** Unit and course stamps of 96px or more: the name printed inside the frame. */
    readonly name?: string;
}

/**
 * live draws with the app's CSS custom properties and color-mix, so it follows the theme. flat
 * writes every colour out as hex, for emails and Open Graph images where neither exists.
 */
export type Paint = "live" | "flat";

export const WAVES_FROM = 40;
export const WORDS_FROM = 96;

let uid = 0;

const NS = 'vector-effect="non-scaling-stroke"';
const num = (n: number) => String(Math.round(n * 100) / 100);
export const escapeXml = (text: string): string =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const hex = (value: string): [number, number, number] | null => {
    const m = /^#([0-9a-f]{6})$/i.exec(value);
    if (!m?.[1]) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Mixes `color` into the panel colour, as color-mix(in srgb, color p%, panel) does. */
export function tintHex(color: string, percent: number, base: string = tokens.panel): string {
    const a = hex(color);
    const b = hex(base);
    if (!a || !b) return color;
    const p = percent / 100;
    return `#${a
        .map((c, i) => Math.round(c * p + (b[i] ?? 0) * (1 - p)))
        .map((c) => c.toString(16).padStart(2, "0"))
        .join("")}`;
}

interface Palette {
    tint(color: string, percent: number): string;
    panel: string;
    ink3: string;
    grid: string;
    primary: string;
    mono: string;
}

const LIVE: Palette = {
    tint: (c, p) => `color-mix(in srgb, ${c} ${String(p)}%, var(--panel))`,
    panel: "var(--panel)",
    ink3: "var(--ink3)",
    grid: "var(--grid)",
    primary: "var(--primary)",
    mono: "var(--fm)",
};

const FLAT: Palette = {
    tint: tintHex,
    panel: tokens.panel,
    ink3: tokens.ink3,
    grid: tokens.grid,
    primary: tokens.primary,
    mono: tokens.fm.replace(/"/g, "'"),
};

const paletteFor = (paint: Paint) => (paint === "flat" ? FLAT : LIVE);

/** The perforated edge of a stamp: a rectangle with `n` half-round bites along each side. */
export function stampPath(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    n: number,
    r: number,
): string {
    const pts = (a: number, b: number) =>
        Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / (n + 1));
    const arc = (x: number, y: number) => `A${num(r)} ${num(r)} 0 0 0 ${num(x)} ${num(y)}`;
    let d = `M${num(x0)} ${num(y0)}`;
    for (const p of pts(x0, x1)) d += ` L${num(p - r)} ${num(y0)} ${arc(p + r, y0)}`;
    d += ` L${num(x1)} ${num(y0)}`;
    for (const p of pts(y0, y1)) d += ` L${num(x1)} ${num(p - r)} ${arc(x1, p + r)}`;
    d += ` L${num(x1)} ${num(y1)}`;
    for (const p of pts(x0, x1).reverse()) d += ` L${num(p + r)} ${num(y1)} ${arc(p - r, y1)}`;
    d += ` L${num(x0)} ${num(y1)}`;
    for (const p of pts(y0, y1).reverse()) d += ` L${num(x0)} ${num(p + r)} ${arc(x0, p - r)}`;
    return `${d} Z`;
}

/** Where the icon and the name label sit, in the 100-unit box, and the colour they take. */
export interface Layout {
    /** The badge's own drawing: everything inside the <svg viewBox="0 0 100 100">. */
    readonly body: string;
    readonly ink: string;
    readonly icon: IconName;
    readonly iconX: number;
    readonly iconY: number;
    /** Icon size as a fraction of the badge size. */
    readonly iconFrac: number;
    /** The name printed inside a unit or course stamp, when it's big enough. */
    readonly label: string | null;
}

export const iconName = (name: string): IconName => (isIconName(name) ? name : "award");

export function layout(art: BadgeArt, paint: Paint = "live"): Layout {
    const pal = paletteFor(paint);
    const s = art.size;
    const on = art.earned;
    const color = art.color ?? pal.primary;
    const col = on ? color : pal.ink3;
    const dash = on ? "" : ' stroke-dasharray="3 3"';
    let svg = "";
    let ix = 50;
    let iy = 50;
    let frac: number;
    let label: string | null = null;

    if (art.kind === "exercise") {
        const waves = on && s >= WAVES_FROM;
        const words = s >= WORDS_FROM;
        const cx = waves ? 41 : 50;
        const r = waves ? 36 : 40;
        const ri = waves ? 23 : 26;
        if (waves)
            svg += [38, 50, 62]
                .map(
                    (y) =>
                        `<path d="M66 ${String(y)} q5 -4.5 10 0 t10 0 t10 0" style="fill:none;stroke:${pal.tint(color, 55)}" stroke-width="1.2" ${NS}/>`,
                )
                .join("");
        svg += `<circle cx="${String(cx)}" cy="50" r="${String(r)}" style="fill:${on ? pal.tint(color, 7) : pal.panel};stroke:${col}" stroke-width="${on ? "1.3" : "1"}" ${NS}${dash}/>`;
        if (on || s >= WAVES_FROM)
            svg += `<circle cx="${String(cx)}" cy="50" r="${String(ri)}" style="fill:none;stroke:${on ? pal.tint(color, 40) : pal.grid}" stroke-width="0.9" ${NS}/>`;
        if (words && art.unitName !== undefined) {
            const id = `pm${String(uid++)}`;
            const rt = ri + 3.2;
            const rb = r - 3.6;
            const ts = `style="fill:${col};font:600 6.2px ${pal.mono};letter-spacing:0.7px" text-anchor="middle"`;
            const bottom = on && art.date ? art.date : "Not yet";
            svg +=
                `<defs><path id="${id}t" d="M${num(cx - rt)} 50 A${num(rt)} ${num(rt)} 0 0 1 ${num(cx + rt)} 50"/>` +
                `<path id="${id}b" d="M${num(cx - rb)} 50 A${num(rb)} ${num(rb)} 0 0 0 ${num(cx + rb)} 50"/></defs>` +
                `<text ${ts}><textPath href="#${id}t" startOffset="50%">${escapeXml(art.unitName)}</textPath></text>` +
                `<text ${ts}><textPath href="#${id}b" startOffset="50%">${escapeXml(bottom)}</textPath></text>`;
        }
        ix = cx;
        frac = waves ? (words ? 0.24 : 0.3) : 0.36;
    } else {
        const n = s < 40 ? 5 : 8;
        const rr = s < 40 ? 4 : 2.6;
        svg += on
            ? `<path d="${stampPath(6, 6, 94, 94, n, rr)}" style="fill:${pal.tint(color, 8)};stroke:${pal.tint(color, 35)}" stroke-width="0.8" ${NS}/>`
            : `<rect x="8" y="8" width="84" height="84" style="fill:${pal.panel};stroke:${pal.ink3}" stroke-width="1" ${NS}${dash}/>`;
        if (on)
            svg += `<rect x="17" y="17" width="66" height="66" style="fill:none;stroke:${col}" stroke-width="1" ${NS}/>`;
        if (on && art.kind === "course")
            svg += `<rect x="21" y="21" width="58" height="58" style="fill:none;stroke:${col}" stroke-width="0.7" ${NS}/>`;
        if (s >= WORDS_FROM) {
            label = art.name ?? null;
            iy = 43;
        }
        frac = s >= WORDS_FROM ? 0.28 : 0.38;
    }
    return {
        body: svg,
        ink: col,
        icon: iconName(art.icon),
        iconX: ix,
        iconY: iy,
        iconFrac: frac,
        label,
    };
}

/** The icon's pixel size at a badge size, never under 9px, as in the reference. */
export const iconPx = (size: number, frac: number): number => Math.max(9, Math.round(size * frac));

/** The label's pixel size inside a stamp of `size`. */
export const labelPx = (size: number): number => Math.max(8, Math.round(size * 0.075));

const iconGroup = (name: IconName, cx: number, cy: number, box: number, color: string) => {
    const { children } = iconParts(name);
    const body = children
        .map(
            ([tag, props]) =>
                `<${tag} ${Object.entries(props)
                    .map(([k, v]) => `${k}="${escapeXml(String(v))}"`)
                    .join(" ")}/>`,
        )
        .join("");
    const k = box / 24;
    return `<g transform="translate(${num(cx - box / 2)} ${num(cy - box / 2)}) scale(${String(Math.round(k * 10000) / 10000)})" style="fill:none;stroke:${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
};

/**
 * One self-contained SVG with the icon and any name drawn inside it: for the site, emails and Open
 * Graph images. Pass paint "flat" where CSS custom properties and color-mix aren't available.
 */
export function badgeSvg(art: BadgeArt, paint: Paint = "live", label?: string): string {
    const l = layout(art, paint);
    const iconBox = (iconPx(art.size, l.iconFrac) / art.size) * 100;
    let inner = l.body + iconGroup(l.icon, l.iconX, l.iconY, iconBox, l.ink);
    if (l.label) {
        const font = (labelPx(art.size) / art.size) * 100;
        // Shrinks a long name to fit between the frame's sides, as the reference's ellipsis does.
        const fit = Math.min(font, 56 / Math.max(1, l.label.length * 0.62));
        const family = paint === "flat" ? FLAT.mono : LIVE.mono;
        inner += `<text x="50" y="78" style="fill:${l.ink};font:600 ${num(fit)}px ${family}" text-anchor="middle">${escapeXml(l.label)}</text>`;
    }
    const a11y = label
        ? `role="img" aria-label="${escapeXml(label)}"><title>${escapeXml(label)}</title>`
        : `aria-hidden="true">`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(art.size)}" height="${String(art.size)}" viewBox="0 0 100 100" overflow="visible" ${a11y}${inner}</svg>`;
}
