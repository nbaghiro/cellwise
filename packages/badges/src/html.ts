import { icon } from "@cellwise/brand";
import { escapeXml, iconPx, labelPx, layout } from "./art";
import type { BadgeArt } from "./art";

export interface BadgeHtmlOptions {
    /** The accessible name, such as "Lock it with $ badge, earned 12 Nov 2026". */
    readonly label?: string;
    /** Extra attributes on the outer element, such as test ids. */
    readonly attrs?: Readonly<Record<string, string>>;
    /** Extra classes on the outer element. */
    readonly className?: string;
}

/**
 * The badge as the app shows it, laid out like the reference: a span holding the drawing, the icon
 * as its own SVG over it, and the name of a large unit or course stamp as text. Styles are inline,
 * so it needs no stylesheet; the classes `bdg`, `bdg-<kind>` and `on` or `off` are there to hook
 * hover and motion onto.
 */
export function badgeHtml(art: BadgeArt, options: BadgeHtmlOptions = {}): string {
    const l = layout(art, "live");
    const s = art.size;
    const state = art.earned ? "on" : "off";
    const attrs: Record<string, string> = {
        class: `bdg bdg-${art.kind} ${state}${options.className ? ` ${options.className}` : ""}`,
        style: `width:${String(s)}px;height:${String(s)}px;flex:none;position:relative;display:inline-block;${art.earned ? "" : "opacity:.85;"}`,
        ...options.attrs,
    };
    if (options.label) {
        attrs["role"] = "img";
        attrs["aria-label"] = options.label;
        attrs["title"] = options.label;
    } else {
        attrs["aria-hidden"] = "true";
    }
    const open = Object.entries(attrs)
        .map(([k, v]) => `${k}="${escapeXml(v)}"`)
        .join(" ");
    const drawing = `<svg viewBox="0 0 100 100" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">${l.body}</svg>`;
    const px = iconPx(s, l.iconFrac);
    const glyph = icon(l.icon, { size: `${String(px)}px` }).replace(
        "<svg ",
        `<svg style="position:absolute;left:${String(l.iconX)}%;top:${String(l.iconY)}%;transform:translate(-50%,-50%);display:block;color:${l.ink}" `,
    );
    const name = l.label
        ? `<span style="position:absolute;left:22%;right:22%;bottom:${String(Math.round(s * 0.22))}px;text-align:center;font:600 ${String(labelPx(s))}px var(--fm);color:${l.ink};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeXml(l.label)}</span>`
        : "";
    return `<span ${open}>${drawing}${glyph}${name}</span>`;
}
