// Reads glyph outlines from a TrueType WOFF file and sets a line of text as one SVG path, so the
// Open Graph images need no font support from the renderer.

export interface Font {
    unitsPerEm: number;
    glyph(code: number): number;
    advance(glyph: number): number;
    outline(glyph: number): Contour[];
}

interface Point {
    x: number;
    y: number;
    on: boolean;
}
type Contour = Point[];

async function inflate(data: Uint8Array): Promise<Uint8Array> {
    const stream = new Blob([data.slice()])
        .stream()
        .pipeThrough(new DecompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Unpacks a WOFF file into its tables. */
async function tables(woff: Uint8Array): Promise<Map<string, DataView>> {
    const view = new DataView(woff.buffer, woff.byteOffset, woff.byteLength);
    if (view.getUint32(0) !== 0x774f4646) throw new Error("Not a WOFF file");
    const count = view.getUint16(12);
    const found = new Map<string, DataView>();
    for (let i = 0; i < count; i++) {
        const at = 44 + i * 20;
        const tag = String.fromCharCode(...woff.subarray(at, at + 4));
        const offset = view.getUint32(at + 4);
        const packed = view.getUint32(at + 8);
        const length = view.getUint32(at + 12);
        const raw = woff.subarray(offset, offset + packed);
        const bytes = packed < length ? await inflate(raw) : raw;
        found.set(tag, new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    }
    return found;
}

function need(all: Map<string, DataView>, tag: string): DataView {
    const table = all.get(tag);
    if (!table) throw new Error(`The font has no ${tag} table`);
    return table;
}

/** Character to glyph from the Windows Unicode cmap, format 4 or 12. */
function readCmap(cmap: DataView): (code: number) => number {
    const count = cmap.getUint16(2);
    let best = -1;
    for (let i = 0; i < count; i++) {
        const platform = cmap.getUint16(4 + i * 8);
        const encoding = cmap.getUint16(6 + i * 8);
        const offset = cmap.getUint32(8 + i * 8);
        if (platform === 3 && encoding === 10) best = offset;
        else if (platform === 3 && encoding === 1 && best < 0) best = offset;
    }
    if (best < 0) throw new Error("The font has no Unicode cmap");
    const format = cmap.getUint16(best);
    if (format === 12) {
        const groups = cmap.getUint32(best + 12);
        return (code) => {
            for (let g = 0; g < groups; g++) {
                const at = best + 16 + g * 12;
                const start = cmap.getUint32(at);
                const end = cmap.getUint32(at + 4);
                if (code >= start && code <= end) return cmap.getUint32(at + 8) + code - start;
            }
            return 0;
        };
    }
    const segments = cmap.getUint16(best + 6) / 2;
    const ends = best + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const ranges = deltas + segments * 2;
    return (code) => {
        for (let s = 0; s < segments; s++) {
            if (code > cmap.getUint16(ends + s * 2)) continue;
            const start = cmap.getUint16(starts + s * 2);
            if (code < start) return 0;
            const delta = cmap.getInt16(deltas + s * 2);
            const range = cmap.getUint16(ranges + s * 2);
            if (range === 0) return (code + delta) & 0xffff;
            const at = ranges + s * 2 + range + (code - start) * 2;
            const glyph = cmap.getUint16(at);
            return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
        }
        return 0;
    };
}

function simpleGlyph(glyf: DataView, at: number, contours: number): Contour[] {
    const ends: number[] = [];
    for (let i = 0; i < contours; i++) ends.push(glyf.getUint16(at + 10 + i * 2));
    const total = (ends.at(-1) ?? -1) + 1;
    let p = at + 10 + contours * 2;
    p += 2 + glyf.getUint16(p);
    const flags: number[] = [];
    while (flags.length < total) {
        const flag = glyf.getUint8(p++);
        flags.push(flag);
        if (flag & 8) {
            const repeat = glyf.getUint8(p++);
            for (let r = 0; r < repeat; r++) flags.push(flag);
        }
    }
    const coords = (short: number, same: number): number[] => {
        const out: number[] = [];
        let value = 0;
        for (const flag of flags) {
            if (flag & short) {
                const d = glyf.getUint8(p++);
                value += flag & same ? d : -d;
            } else if (!(flag & same)) {
                value += glyf.getInt16(p);
                p += 2;
            }
            out.push(value);
        }
        return out;
    };
    const xs = coords(2, 16);
    const ys = coords(4, 32);
    const result: Contour[] = [];
    let start = 0;
    for (const end of ends) {
        const contour: Contour = [];
        for (let i = start; i <= end; i++)
            contour.push({ x: xs[i] ?? 0, y: ys[i] ?? 0, on: ((flags[i] ?? 0) & 1) === 1 });
        result.push(contour);
        start = end + 1;
    }
    return result;
}

export async function loadFont(woff: Uint8Array): Promise<Font> {
    const all = await tables(woff);
    const head = need(all, "head");
    const hhea = need(all, "hhea");
    const hmtx = need(all, "hmtx");
    const loca = need(all, "loca");
    const glyf = need(all, "glyf");
    const lookup = readCmap(need(all, "cmap"));
    const longLoca = head.getInt16(50) === 1;
    const metrics = hhea.getUint16(34);
    const offset = (glyph: number) =>
        longLoca ? loca.getUint32(glyph * 4) : loca.getUint16(glyph * 2) * 2;

    const outline = (glyph: number): Contour[] => {
        const at = offset(glyph);
        if (offset(glyph + 1) === at) return [];
        const contours = glyf.getInt16(at);
        if (contours >= 0) return simpleGlyph(glyf, at, contours);
        const result: Contour[] = [];
        let p = at + 10;
        for (;;) {
            const flags = glyf.getUint16(p);
            const part = glyf.getUint16(p + 2);
            p += 4;
            let dx = 0;
            let dy = 0;
            if (flags & 1) {
                dx = glyf.getInt16(p);
                dy = glyf.getInt16(p + 2);
                p += 4;
            } else {
                dx = glyf.getInt8(p);
                dy = glyf.getInt8(p + 1);
                p += 2;
            }
            let [a, b, c, d] = [1, 0, 0, 1];
            const f2dot14 = (q: number) => glyf.getInt16(q) / 16384;
            if (flags & 8) {
                a = d = f2dot14(p);
                p += 2;
            } else if (flags & 0x40) {
                a = f2dot14(p);
                d = f2dot14(p + 2);
                p += 4;
            } else if (flags & 0x80) {
                [a, b, c, d] = [f2dot14(p), f2dot14(p + 2), f2dot14(p + 4), f2dot14(p + 6)];
                p += 8;
            }
            for (const contour of outline(part)) {
                result.push(
                    contour.map((pt) => ({
                        x: a * pt.x + c * pt.y + dx,
                        y: b * pt.x + d * pt.y + dy,
                        on: pt.on,
                    })),
                );
            }
            if (!(flags & 0x20)) break;
        }
        return result;
    };

    return {
        unitsPerEm: head.getUint16(18),
        glyph: lookup,
        advance: (glyph) => hmtx.getUint16(Math.min(glyph, metrics - 1) * 4),
        outline,
    };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Path data for one contour, with quadratic curves between off-curve points. */
function contourPath(contour: Contour, map: (p: Point) => string): string {
    if (contour.length === 0) return "";
    const mid = (a: Point, b: Point): Point => ({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        on: true,
    });
    const origin: Point = { x: 0, y: 0, on: true };
    const of = (list: Contour, i: number): Point => list[i % list.length] ?? origin;
    const firstOn = contour.findIndex((p) => p.on);
    const ring =
        firstOn >= 0
            ? [...contour.slice(firstOn), ...contour.slice(0, firstOn)]
            : [mid(of(contour, contour.length - 1), of(contour, 0)), ...contour];
    let d = `M${map(of(ring, 0))}`;
    for (let i = 1; i <= ring.length; i++) {
        const point = of(ring, i);
        if (point.on) {
            d += `L${map(point)}`;
            continue;
        }
        const next = of(ring, i + 1);
        const end = next.on ? next : mid(point, next);
        d += `Q${map(point)} ${map(end)}`;
        if (next.on) i++;
    }
    return `${d}Z`;
}

/** Text set at `size` pixels, with `tracking` in ems added after each character. */
export interface Setting {
    size: number;
    tracking?: number;
}

/** Width of `text` as set. */
export function measure(font: Font, text: string, { size, tracking = 0 }: Setting): number {
    let width = 0;
    for (const char of text) {
        const advance = font.advance(font.glyph(char.codePointAt(0) ?? 0));
        width += (advance * size) / font.unitsPerEm + tracking * size;
    }
    return width;
}

/** One line of text as path data, with its baseline starting at (x, y). */
export function textPath(font: Font, text: string, x: number, y: number, set: Setting): string {
    const scale = set.size / font.unitsPerEm;
    const gap = (set.tracking ?? 0) * set.size;
    let pen = x;
    let d = "";
    for (const char of text) {
        const glyph = font.glyph(char.codePointAt(0) ?? 0);
        const ox = pen;
        const map = (p: Point) =>
            `${String(round(ox + p.x * scale))} ${String(round(y - p.y * scale))}`;
        for (const contour of font.outline(glyph)) d += contourPath(contour, map);
        pen += font.advance(glyph) * scale + gap;
    }
    return d;
}

/** Breaks `text` into lines no wider than `width`. */
export function wrap(font: Font, text: string, set: Setting, width: number): string[] {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (line && measure(font, next, set) > width) {
            lines.push(line);
            line = word;
        } else {
            line = next;
        }
    }
    if (line) lines.push(line);
    return lines;
}
