import { markParts, tokens } from "@cellwise/brand";
import { Resvg } from "@resvg/resvg-js";
import heavy from "@fontsource/manrope/files/manrope-latin-800-normal.woff?inline";
import medium from "@fontsource/manrope/files/manrope-latin-500-normal.woff?inline";
import bold from "@fontsource/manrope/files/manrope-latin-700-normal.woff?inline";
import { stampShapes } from "../components/shared/stamp";
import { EXERCISE_COUNT, UNITS } from "../content";
import type { Unit } from "../content";
import { loadFont, measure, textPath, wrap } from "./font";
import type { Font, Setting } from "./font";

// Open Graph images, 1200 by 630, on the green band of the home page. Text is drawn as paths from
// the self-hosted Manrope files, so the result doesn't depend on fonts installed where it builds.

export const WIDTH = 1200;
export const HEIGHT = 630;
const LEFT = 72;
const MUTED = "rgba(255, 255, 255, 0.72)";

interface Fonts {
    heavy: Font;
    bold: Font;
    medium: Font;
}

const decode = (dataUrl: string): Uint8Array =>
    Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(",") + 1)), (c) => c.charCodeAt(0));

let loaded: Promise<Fonts> | undefined;
const fonts = (): Promise<Fonts> => {
    loaded ??= Promise.all([heavy, bold, medium].map((url) => loadFont(decode(url)))).then(
        ([b, s, m]) => {
            if (!b || !s || !m) throw new Error("A font failed to load");
            return { heavy: b, bold: s, medium: m };
        },
    );
    return loaded;
};

/** Lines of text from `top`, the first baseline one line height down. */
function block(
    font: Font,
    text: string,
    set: Setting & { width: number; leading: number; fill: string },
    top: number,
): { svg: string; bottom: number } {
    const lines = wrap(font, text, set, set.width);
    const step = set.size * set.leading;
    const d = lines
        .map((line, i) => textPath(font, line, LEFT, top + step * (i + 0.8), set))
        .join("");
    return { svg: `<path d="${d}" fill="${set.fill}"/>`, bottom: top + step * lines.length };
}

function frame(f: Fonts, body: string): string {
    const { children } = markParts({
        ink: "#ffffff",
        cell: "rgba(255,255,255,0.25)",
        primary: "#ffffff",
    });
    const mark = children
        .map(([tag, props]) => {
            const attrs = Object.entries(props)
                .map(([key, value]) => `${key}="${String(value)}"`)
                .join(" ");
            return `<${tag} ${attrs}/>`;
        })
        .join("");
    const brand = textPath(f.heavy, "Cellwise", LEFT + 48, 98, { size: 30, tracking: -0.02 });
    return [
        `<svg xmlns="http://www.w3.org/2000/svg" width="${String(WIDTH)}" height="${String(HEIGHT)}"`,
        ` viewBox="0 0 ${String(WIDTH)} ${String(HEIGHT)}">`,
        `<defs><pattern id="grid" width="92" height="28" patternUnits="userSpaceOnUse" x="14">`,
        `<path d="M0 0.5H92M0.5 0V28" stroke="#ffffff" stroke-opacity="0.07" fill="none"/>`,
        `</pattern><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">`,
        `<stop offset="0" stop-color="#ffffff" stop-opacity="1"/>`,
        `<stop offset="1" stop-color="#ffffff" stop-opacity="0.2"/></linearGradient>`,
        `<mask id="fadeMask"><rect width="100%" height="100%" fill="url(#fade)"/></mask></defs>`,
        `<rect width="100%" height="100%" fill="${tokens.primary}"/>`,
        `<rect width="100%" height="100%" fill="url(#grid)" mask="url(#fadeMask)"/>`,
        `<svg x="${String(LEFT)}" y="68" width="36" height="36" viewBox="0 0 22 22">${mark}</svg>`,
        `<path d="${brand}" fill="#ffffff"/>`,
        body,
        `</svg>`,
    ].join("");
}

function placeStamp(unit: Unit, x: number, y: number, size: number, turn = 0): string {
    const half = size / 2;
    return (
        `<g transform="translate(${String(x)} ${String(y)}) rotate(${String(turn)} ${String(half)} ` +
        `${String(half)}) scale(${String(size / 100)})">${stampShapes(unit.icon, unit.color, size / 1.6)}</g>`
    );
}

function homeImage(f: Fonts): string {
    const headline = block(
        f.bold,
        "Excel practice in a real sheet, one short exercise at a time",
        { size: 66, tracking: -0.04, width: 1000, leading: 1.06, fill: "#ffffff" },
        170,
    );
    const sub = block(
        f.medium,
        `${String(EXERCISE_COUNT)} short exercises, checked on the result. Every unit is open, and each exercise you finish earns a badge.`,
        { size: 26, width: 600, leading: 1.45, fill: MUTED },
        headline.bottom + 30,
    );
    const picks = ["formulas", "lookups", "pivottables", "charts"]
        .map((slug) => UNITS.find((unit) => unit.slug === slug))
        .filter((unit): unit is Unit => Boolean(unit));
    const stamps = picks
        .map((unit, i) =>
            placeStamp(unit, 744 + i * 104, 450 - (i % 2) * 18, 112, [-6, 4, -3, 7][i]),
        )
        .join("");
    return frame(f, headline.svg + sub.svg + stamps);
}

function pricingImage(f: Fonts): string {
    const kicker = block(
        f.bold,
        "Pricing",
        { size: 24, width: 600, leading: 1.2, fill: MUTED },
        160,
    );
    const headline = block(
        f.bold,
        "Start free, upgrade when you want more",
        { size: 62, tracking: -0.04, width: 1000, leading: 1.06, fill: "#ffffff" },
        kicker.bottom + 6,
    );
    const plans: [string, string, string][] = [
        ["Free", "$0", "Excel starter course"],
        ["Pro", "$9", "a month, billed yearly"],
        ["Teams", "$12", "a person a month, billed yearly"],
    ];
    const top = 410;
    const card = 336;
    const cards = plans
        .map(([name, price, per], i) => {
            const x = LEFT + i * (card + 24);
            const hi = name === "Pro";
            const label = textPath(f.heavy, name, x + 28, top + 44, { size: 22, tracking: -0.01 });
            const amount = textPath(f.heavy, price, x + 28, top + 104, {
                size: 48,
                tracking: -0.04,
            });
            const width = measure(f.heavy, price, { size: 48, tracking: -0.04 });
            // A note too long for the card breaks after its comma onto a second line.
            const room = card - 40 - width - 20;
            const lines =
                measure(f.medium, per, { size: 17 }) > room ? per.split(/(?<=,) /) : [per];
            const note = lines
                .map((line, k) =>
                    textPath(
                        f.medium,
                        line,
                        x + 40 + width,
                        top + 102 + (k + 1 - lines.length) * 22,
                        {
                            size: 17,
                        },
                    ),
                )
                .join(" ");
            return [
                `<rect x="${String(x)}" y="${String(top)}" width="${String(card)}" height="136" rx="4"`,
                ` fill="${tokens.panel}" stroke="${hi ? tokens.hi : tokens.grid}"`,
                ` stroke-width="${hi ? "4" : "1"}"/>`,
                `<path d="${label}" fill="${tokens.ink}"/><path d="${amount}" fill="${tokens.ink}"/>`,
                `<path d="${note}" fill="${tokens.ink2}"/>`,
            ].join("");
        })
        .join("");
    return frame(f, kicker.svg + headline.svg + cards);
}

function unitImage(f: Fonts, unit: Unit): string {
    const kicker = block(
        f.bold,
        `Unit · ${String(unit.exercises.length)} exercises · ${String(unit.minutes)} min`,
        { size: 24, width: 640, leading: 1.2, fill: MUTED },
        170,
    );
    const name = block(
        f.heavy,
        unit.name,
        { size: 76, tracking: -0.04, width: 660, leading: 1.04, fill: "#ffffff" },
        kicker.bottom + 10,
    );
    const summary = block(
        f.medium,
        unit.summary,
        { size: 27, width: 640, leading: 1.42, fill: MUTED },
        name.bottom + 24,
    );
    return frame(f, kicker.svg + name.svg + summary.svg + placeStamp(unit, 800, 150, 330, -4));
}

/** The PNG for "home", "pricing" or a unit, by its slug. */
export async function renderImage(id: string): Promise<Uint8Array<ArrayBuffer>> {
    const f = await fonts();
    const unit = UNITS.find((u) => u.slug === id);
    const svg =
        id === "home"
            ? homeImage(f)
            : id === "pricing"
              ? pricingImage(f)
              : unit
                ? unitImage(f, unit)
                : null;
    if (!svg) throw new Error(`No Open Graph image called ${id}`);
    const png = new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
    return new Uint8Array(png);
}
