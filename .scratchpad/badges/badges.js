/* Badge art playground. Each direction draws a badge from a context:
   { tier: "ex" | "unit" | "course", icon, c (unit colour), on (earned), s (px), e (exercise), u (unit), course } */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const NS = 'vector-effect="non-scaling-stroke"';
const tint = (c, p) => `color-mix(in srgb, ${c} ${p}%, var(--panel))`;
let uid = 0;

const icn = (name, s, frac, color, x = 50, y = 50, extra = "") =>
    `<iconify-icon icon="lucide:${name}" style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%) ${extra};font-size:${Math.max(9, s * frac)}px;color:${color};line-height:1"></iconify-icon>`;
const wrap = (s, svg, inner = "", cls = "") => `<span class="b ${cls}" style="width:${s}px;height:${s}px"><svg viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true">${svg}</svg>${inner}</span>`;
const off = { stroke: "var(--ink3)", ink: "var(--ink3)", dash: 'stroke-dasharray="3 3"' };
const unitLetter = (u) => "ABCDEFGHIJK"[u.n - 1];
const code = (e) => `${unitLetter(SP.units[e.unit - 1])}${e.n}`;

function monoText(e) {
    const special = { "Lock it with $": "$C$5", "Look it up": "=XLOOKUP", "Moving around": "⌘↓", "Selecting fast": "⌘A", "Conditional formatting": "[>50]", "Your first PivotTable": "Σ Rows", "Choosing a chart": "▮▮▯", "Fill down": "⌘D", "Number formats": "0.00", "Custom formats": '0.0,,"M"', "Joining text": "&", "Flash Fill": "⌃E" };
    if (special[e.title]) return special[e.title];
    const m = /\b([A-Z]{2,}[A-Z0-9]*)\b/.exec(e.title);
    return m ? "=" + m[1] : code(e);
}

/* ---------------- directions ---------------- */
const DIRS = [
    {
        id: "stamp", name: "Cell stamp", sub: "The current badge, refined",
        says: "A filled cell with the fill handle: this one is done.",
        good: "Already in the product, reads at every size, the handle ties it to the grid.",
        risk: "Quiet to the point of plain. Unit and course tiers only change the outline shape.",
        scale: "105 badges differ by icon and unit tint only, which is enough in a grouped wall.",
        draw(x) {
            const { s, on, c, tier, icon } = x;
            const round = tier !== "ex";
            const shape = round ? `<circle cx="50" cy="50" r="40" style="fill:${on ? tint(c, 9) : "var(--panel)"};stroke:${on ? tint(c, 40) : off.stroke}" stroke-width="1.2" ${NS} ${on ? "" : off.dash}/>` : `<rect x="10" y="10" width="80" height="80" rx="18" style="fill:${on ? tint(c, 9) : "var(--panel)"};stroke:${on ? tint(c, 40) : off.stroke}" stroke-width="1.2" ${NS} ${on ? "" : off.dash}/>`;
            const ring = on && tier === "unit" ? `<circle cx="50" cy="50" r="47" fill="none" style="stroke:${tint(c, 55)}" stroke-width="1.5" ${NS}/>` : on && tier === "course" ? `<circle cx="50" cy="50" r="47" fill="none" style="stroke:${tint(c, 60)}" stroke-width="1.5" stroke-dasharray="4 3" ${NS}/>` : "";
            const handle = on && !round ? `<rect x="79" y="79" width="15" height="15" rx="2" style="fill:${c};stroke:var(--paper)" stroke-width="2.5" ${NS}/>` : "";
            return wrap(s, shape + ring + handle, icn(icon, s, 0.4, on ? c : off.ink));
        },
    },
    {
        id: "cursor", name: "Selected cell", sub: "The cursor on a fragment of sheet",
        says: "You were here and finished it. The selection rectangle is the product's own mark.",
        good: "Very ownable. Tiers are natural: one cell, a 2×2 range, a 3×3 range.",
        risk: "Gridlines get busy below 32px, so small sizes drop them.",
        scale: "Strong in a wall because the selection border is the only colour.",
        draw(x) {
            const { s, on, c, tier, icon } = x;
            const small = s < 34;
            const n = tier === "ex" ? 1 : tier === "unit" ? 2 : 3;
            const cell = 84 / 3, o = 8;
            let g = "";
            if (!small) for (let i = 0; i <= 3; i++) g += `<line x1="${o + i * cell}" y1="${o}" x2="${o + i * cell}" y2="${o + 84}" style="stroke:var(--grid)" stroke-width="1" ${NS}/><line x1="${o}" y1="${o + i * cell}" x2="${o + 84}" y2="${o + i * cell}" style="stroke:var(--grid)" stroke-width="1" ${NS}/>`;
            const start = tier === "ex" ? 1 : tier === "unit" ? 0.5 : 0;
            const sx = small ? 14 : o + start * cell, sw = small ? 72 : n * cell;
            const sel = `<rect x="${sx}" y="${sx}" width="${sw}" height="${sw}" style="fill:${on ? tint(c, 10) : "var(--panel)"};stroke:${on ? c : off.stroke}" stroke-width="${on ? 2 : 1.2}" ${NS} ${on ? "" : off.dash}/>`;
            const handle = on ? `<rect x="${sx + sw - 5}" y="${sx + sw - 5}" width="10" height="10" style="fill:${c};stroke:var(--panel)" stroke-width="1.5" ${NS}/>` : "";
            return wrap(s, g + sel + handle, icn(icon, s, tier === "ex" && !small ? 0.28 : 0.4, on ? c : off.ink));
        },
    },
    {
        id: "seal", name: "Ledger seal", sub: "An embossed seal with reeded edge",
        says: "Something official was earned, like a stamp in a ledger.",
        good: "Feels valuable. Unit seals carry the unit name around the edge; course seals get ribbons.",
        risk: "Formal, and the reeding turns to noise under 32px.",
        scale: "Works for 105 if the edge stays simple for exercises and the text is kept for units.",
        draw(x) {
            const { s, on, c, tier, icon, u } = x;
            const col = on ? c : "var(--ink3)";
            const cy = tier === "course" ? 42 : 50, R = tier === "course" ? 38 : 46;
            let ticks = "";
            if (s >= 40) for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; ticks += `<line x1="${50 + Math.cos(a) * (R - 6)}" y1="${cy + Math.sin(a) * (R - 6)}" x2="${50 + Math.cos(a) * (R - 2)}" y2="${cy + Math.sin(a) * (R - 2)}" style="stroke:${on ? tint(c, 55) : "var(--rule)"}" stroke-width="1" ${NS}/>`; }
            let edge = `<circle cx="50" cy="${cy}" r="${R}" style="fill:${on ? tint(c, 7) : "var(--panel)"};stroke:${col}" stroke-width="1.3" ${NS} ${on ? "" : off.dash}/>`;
            if (tier === "course" && on) {
                let d = ""; const k = 20;
                for (let i = 0; i <= k; i++) { const a = (i / k) * Math.PI * 2, rr = i % 2 ? R : R - 3; d += `${i ? "L" : "M"}${50 + Math.cos(a) * rr} ${cy + Math.sin(a) * rr}`; }
                edge = `<path d="M34 70 L28 98 L38 92 L44 98 L46 74 Z" style="fill:${tint(c, 45)}"/><path d="M66 70 L72 98 L62 92 L56 98 L54 74 Z" style="fill:${tint(c, 45)}"/><path d="${d}Z" style="fill:${tint(c, 9)};stroke:${c}" stroke-width="1.3" ${NS}/>`;
            }
            const inner = `<circle cx="50" cy="${cy}" r="${R - 10}" fill="none" style="stroke:${on ? tint(c, 45) : "var(--grid)"}" stroke-width="1" ${NS}/>`;
            let text = "";
            if (tier === "unit" && s >= 64 && u) { const id = "p" + uid++; text = `<defs><path id="${id}" d="M50 ${cy} m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0"/></defs><text style="fill:${col};font:600 8.5px var(--fm);letter-spacing:1.6px"><textPath href="#${id}" startOffset="2%">${(u.name + " · unit " + u.n + " · ").repeat(2)}</textPath></text>`; ticks = ""; }
            return wrap(s, edge + ticks + inner + text, icn(icon, s, tier === "course" ? 0.3 : 0.32, col, 50, cy));
        },
    },
    {
        id: "coin", name: "Monoline coin", sub: "Engraved, ink first, colour as a single accent",
        says: "A quiet keepsake. The ink drawing matters more than colour.",
        good: "Calm and premium, works on both light and dark, colour used once.",
        risk: "Earned and unearned are close; relies on the accent dot and line weight.",
        scale: "Very consistent across 105, perhaps too uniform without the unit accent.",
        draw(x) {
            const { s, on, c, tier, icon, u } = x;
            const ink = on ? "var(--ink)" : "var(--ink3)";
            let g = `<circle cx="50" cy="50" r="45" fill="var(--panel)" style="stroke:${ink}" stroke-width="${on ? 1.4 : 1}" ${NS} ${on ? "" : off.dash}/>`;
            if (on) g += `<circle cx="50" cy="50" r="39" fill="none" style="stroke:${ink}" stroke-width="0.8" ${NS}/>`;
            if (on && tier === "course") g += `<circle cx="50" cy="50" r="33" fill="none" style="stroke:${ink}" stroke-width="0.8" ${NS}/>`;
            if (on) g += `<circle cx="50" cy="8.5" r="${tier === "ex" ? 3.2 : 4}" style="fill:${c}"/>`;
            if (on && tier !== "ex") g += `<circle cx="8.5" cy="50" r="3" style="fill:${c}"/><circle cx="91.5" cy="50" r="3" style="fill:${c}"/>`;
            const num = tier === "unit" && s >= 64 && u ? `<span class="bt" style="bottom:${s * 0.13}px;font-size:${s * 0.09}px;color:${ink}">${String(u.n).padStart(2, "0")}</span>` : "";
            return wrap(s, g, icn(icon, s, tier === "course" ? 0.3 : 0.36, ink) + num);
        },
    },
    {
        id: "chip", name: "Name box chip", sub: "A cell with its address in a name box strip",
        says: "This exercise has a place in the workbook: Formulas, cell C5.",
        good: "Teaches the address idea, gives every badge a unique label, scales cleanly.",
        risk: "Reads as UI rather than reward. Text disappears at small sizes.",
        scale: "Built for 105: unit letter plus exercise number never collides.",
        draw(x) {
            const { s, on, c, tier, icon, e, u, course } = x;
            const lab = tier === "ex" ? code(e) : tier === "unit" ? `${unitLetter(u)}:${unitLetter(u)}` : `A:${unitLetter(SP.units[course.units[course.units.length - 1] - 1])}`;
            const band = s >= 40;
            const g = `<rect x="8" y="8" width="84" height="84" rx="6" style="fill:var(--panel);stroke:${on ? tint(c, 50) : off.stroke}" stroke-width="1.2" ${NS} ${on ? "" : off.dash}/>` +
                (band ? `<path d="M8 68 H92 V86 a6 6 0 0 1 -6 6 H14 a6 6 0 0 1 -6 -6 Z" style="fill:${on ? tint(c, 14) : "var(--head)"}"/><line x1="8" y1="68" x2="92" y2="68" style="stroke:${on ? tint(c, 50) : "var(--rule)"}" stroke-width="1" ${NS}/>` : "") +
                (tier !== "ex" && on ? `<rect x="3" y="3" width="94" height="94" rx="9" fill="none" style="stroke:${tint(c, 40)}" stroke-width="1" ${tier === "course" ? 'stroke-dasharray="4 3"' : ""} ${NS}/>` : "");
            const t = band ? `<span class="bt" style="bottom:${s * 0.095}px;font-size:${s * 0.12}px;color:${on ? c : "var(--ink3)"}">${lab}</span>` : "";
            return wrap(s, g, icn(icon, s, band ? 0.32 : 0.42, on ? c : off.ink, 50, band ? 38 : 50) + t);
        },
    },
    {
        id: "tab", name: "Sheet tab", sub: "Shaped like a sheet tab with its tab colour",
        says: "A tab in your workbook. Collecting badges is adding sheets.",
        good: "Distinct silhouette, the tab colour stripe carries the unit without filling the shape.",
        risk: "Wide shapes pack less densely, and the tab shape is unfamiliar to people who never colour tabs.",
        scale: "Fine in rows; course tier stacks three tabs.",
        draw(x) {
            const { s, on, c, tier, icon } = x;
            const tab = (dx, dy, fillOn) => `<path d="M${10 + dx} ${14 + dy} H${90 + dx} V${70 + dy} L${82 + dx} ${86 + dy} H${18 + dx} L${10 + dx} ${70 + dy} Z" style="fill:${fillOn};stroke:${on ? tint(c, 45) : off.stroke}" stroke-width="1.2" ${NS} ${on ? "" : off.dash}/>`;
            let g = "";
            if (tier === "course" && on) g += tab(8, -8, tint(c, 5)) + tab(4, -4, tint(c, 7));
            if (tier === "unit" && on) g += tab(5, -5, tint(c, 6));
            g += tab(0, 0, "var(--panel)");
            if (on) g += `<path d="M18 86 L10 70 V82 Z" fill="none"/><rect x="18" y="80" width="64" height="6" style="fill:${c}"/>`;
            return wrap(s, g, icn(icon, s, 0.36, on ? c : off.ink, 50, 46));
        },
    },
    {
        id: "iso", name: "Isometric cell", sub: "A cell lifted out of the sheet",
        says: "A block you built. Units stack higher, courses are a small tower.",
        good: "Playful and tactile without loud colour; nice in a completion moment.",
        risk: "The skewed icon is harder to read under 32px, and the 3D look is less sober than the rest of the app.",
        scale: "A wall of blocks reads as a city; consistent if heights stay fixed per tier.",
        draw(x) {
            const { s, on, c, tier, icon } = x;
            // 2:1 dimetric cell: top face is a rhombus 76 wide and 38 tall
            const f = (op) => `style="fill:${on ? tint(c, op) : "var(--panel)"};stroke:${on ? tint(c, 55) : off.stroke}" stroke-width="1" ${NS} ${on ? "" : off.dash} stroke-linejoin="round"`;
            const block = (t, h, w = 38) => {
                const L = 50 - w, R = 50 + w, hv = w / 2;
                return `<path d="M${L} ${t + hv} L50 ${t + 2 * hv} L50 ${t + 2 * hv + h} L${L} ${t + hv + h} Z" ${f(20)}/>` +
                    `<path d="M50 ${t + 2 * hv} L${R} ${t + hv} L${R} ${t + hv + h} L50 ${t + 2 * hv + h} Z" ${f(32)}/>` +
                    `<path d="M50 ${t} L${R} ${t + hv} L50 ${t + 2 * hv} L${L} ${t + hv} Z" ${f(7)}/>`;
            };
            let g, iy, fr = 0.3;
            if (tier === "course") {
                const t2 = 30;
                g = block(t2, 20) + block(t2 - 6, 14, 20);
                iy = t2 - 6 + 10; fr = 0.17;
            } else {
                const h = tier === "ex" ? 26 : 40, t = (100 - 38 - h) / 2;
                g = block(t, h);
                iy = t + 19;
            }
            return wrap(s, g, icn(icon, s, fr, on ? c : off.ink, 50, iy, "scaleY(0.5) rotate(45deg) scale(1.15)"));
        },
    },
    {
        id: "postmark", name: "Postmark", sub: "A franked stamp with the unit and date",
        says: "Delivered: this exercise was done on this day.",
        good: "Warm and personal, the date makes each badge a small record.",
        risk: "Text-heavy; at 20 to 32px it becomes a circle with lines. Cancellation waves can look messy in a dense wall.",
        scale: "Best when the wall is grouped by unit so the repeated unit text isn't noise.",
        draw(x) {
            const { s, on, c, tier, icon, u, e } = x;
            const col = on ? c : "var(--ink3)";
            if (tier !== "ex") {
                let holes = "";
                for (let i = 0; i <= 9; i++) { const p = 10 + i * 8.9; holes += `<circle cx="${p}" cy="6" r="2.6" fill="var(--paper)"/><circle cx="${p}" cy="94" r="2.6" fill="var(--paper)"/><circle cx="6" cy="${p}" r="2.6" fill="var(--paper)"/><circle cx="94" cy="${p}" r="2.6" fill="var(--paper)"/>`; }
                const g = `<rect x="6" y="6" width="88" height="88" style="fill:${on ? tint(c, 8) : "var(--panel)"};stroke:${on ? "none" : off.stroke}" ${on ? "" : off.dash} stroke-width="1" ${NS}/>${on ? holes : ""}<rect x="16" y="16" width="68" height="68" fill="none" style="stroke:${col}" stroke-width="1" ${NS}/>${tier === "course" && on ? `<rect x="20" y="20" width="60" height="60" fill="none" style="stroke:${col}" stroke-width="0.7" ${NS}/>` : ""}`;
                const t = s >= 64 && on ? `<span class="bt" style="bottom:${s * 0.2}px;font-size:${s * 0.075}px;color:${col}">${tier === "unit" ? u.name : "Course"}</span>` : "";
                return wrap(s, g, icn(icon, s, 0.3, col, 50, s >= 64 ? 44 : 50) + t);
            }
            const id = "q" + uid++;
            const d = SP.done[e.id];
            const words = s >= 64 ? `<defs><path id="${id}" d="M44 50 m-30 0 a30 30 0 1 1 60 0 a30 30 0 1 1 -60 0"/></defs><text style="fill:${col};font:600 7.5px var(--fm);letter-spacing:1px"><textPath href="#${id}">${u.name} · ${on && d ? d.when : "not yet"} · </textPath></text>` : "";
            const waves = on ? [40, 50, 60].map((y) => `<path d="M62 ${y} q6 -5 12 0 t12 0 t12 0" fill="none" style="stroke:${tint(c, 60)}" stroke-width="1.2" ${NS}/>`).join("") : "";
            const g = waves + `<circle cx="44" cy="50" r="38" style="fill:${on ? tint(c, 6) : "var(--panel)"};stroke:${col}" stroke-width="1.2" ${NS} ${on ? "" : off.dash}/><circle cx="44" cy="50" r="24" fill="none" style="stroke:${on ? tint(c, 45) : "var(--grid)"}" stroke-width="0.9" ${NS}/>` + words;
            return wrap(s, g, icn(icon, s, 0.26, col, 44, 50));
        },
    },
    {
        id: "outline", name: "Ink and handle", sub: "Ink outline, colour only on the fill handle",
        says: "The handle is the reward. Everything else stays in ink.",
        good: "The quietest option; looks at home next to tables and text.",
        risk: "Low celebration value; the earned state is a small colour mark.",
        scale: "Perfect density at 105, but the wall can feel like a list of icons.",
        draw(x) {
            const { s, on, c, tier, icon } = x;
            const ink = on ? "var(--ink2)" : "var(--ink3)";
            const shape = tier === "ex" ? `<rect x="12" y="12" width="76" height="76" rx="12" fill="var(--panel)" style="stroke:${ink}" stroke-width="${on ? 1.4 : 1}" ${NS} ${on ? "" : off.dash}/>` :
                `<circle cx="50" cy="50" r="38" fill="var(--panel)" style="stroke:${ink}" stroke-width="1.4" ${NS} ${on ? "" : off.dash}/>` + (tier === "course" && on ? `<circle cx="50" cy="50" r="45" fill="none" style="stroke:${ink}" stroke-width="0.8" ${NS}/>` : "");
            const hx = tier === "ex" ? 80 : 74;
            const handle = on ? `<rect x="${hx}" y="${hx}" width="16" height="16" rx="2.5" style="fill:${c};stroke:var(--paper)" stroke-width="2.5" ${NS}/>` : "";
            return wrap(s, shape + handle, icn(icon, s, 0.38, on ? "var(--ink)" : off.ink));
        },
    },
    {
        id: "type", name: "Typeset formula", sub: "The idea itself, set in mono",
        says: "You can write this now: =XLOOKUP, $C$5, ⌘D.",
        good: "Every badge says what was learned. Unmistakably about spreadsheets.",
        risk: "Needs a hand-written label per exercise; long labels shrink. Icons only appear at small sizes.",
        scale: "105 labels to write and keep current, but they double as search terms.",
        draw(x) {
            const { s, on, c, tier, icon, e, u, course } = x;
            const txt = tier === "ex" ? monoText(e) : tier === "unit" ? String(u.n).padStart(2, "0") : course.name.split(" ").map((w) => w[0]).join("");
            const g = `<rect x="8" y="8" width="84" height="84" rx="8" style="fill:${on ? tint(c, 8) : "var(--panel)"};stroke:${on ? tint(c, 45) : off.stroke}" stroke-width="1.2" ${NS} ${on ? "" : off.dash}/>` +
                (tier !== "ex" && on ? `<line x1="18" y1="30" x2="82" y2="30" style="stroke:${tint(c, 45)}" stroke-width="1" ${NS}/>` : "");
            if (s < 40) return wrap(s, g, icn(icon, s, 0.42, on ? c : off.ink));
            const fs = Math.min(0.3, 1.25 / Math.max(3, txt.length)) * s;
            const top = tier !== "ex" ? icn(icon, s, 0.13, on ? c : off.ink, 50, 20) : icn(icon, s, 0.13, on ? tint(c, 70) : off.ink, 24, 24);
            return wrap(s, g, top + `<span class="bm" style="font-size:${fs}px;color:${on ? c : "var(--ink3)"};top:${tier !== "ex" ? 58 : 54}%">${txt}</span>`);
        },
    },
    {
        id: "mosaic", name: "Cell mosaic", sub: "A ring of filled cells unique to each exercise",
        says: "Your own pattern of cells. No two badges are alike.",
        good: "Each of the 105 badges looks different even with the same icon; reads as spreadsheet cells.",
        risk: "Pattern is decoration, not meaning. More colour on screen than the others.",
        scale: "Designed for large sets; the wall becomes a quilt per unit.",
        draw(x) {
            const { s, on, c, tier, icon, e, u, course } = x;
            const seed = tier === "ex" ? e.id : tier === "unit" ? u.id : course.id;
            let h = 2166136261; for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
            const n = tier === "ex" ? 6 : tier === "unit" ? 7 : 8, cs = 88 / n, o = 6;
            let g = `<rect x="${o}" y="${o}" width="88" height="88" style="fill:var(--panel);stroke:${on ? "none" : off.stroke}" ${on ? "" : off.dash} stroke-width="1" ${NS}/>`;
            const ring = tier === "course" ? 2 : 1;
            for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
                const edge = Math.min(r, q, n - 1 - r, n - 1 - q);
                if (edge >= ring) continue;
                const k = (h >>> ((r * 7 + q * 3) % 29)) & 3;
                const op = on ? [10, 28, 55, 100][k] : 0;
                g += `<rect x="${o + q * cs + 0.8}" y="${o + r * cs + 0.8}" width="${cs - 1.6}" height="${cs - 1.6}" style="fill:${on ? tint(c, op) : "var(--panel)"};stroke:${on ? "none" : "var(--grid)"}" stroke-width="1" ${NS}/>`;
            }
            return wrap(s, g, icn(icon, s, tier === "course" ? 0.28 : 0.34, on ? c : off.ink));
        },
    },
];

/* ---------------- data helpers ---------------- */
const PICK = ["w1e2", "w2e5", "w3e5", "w4e4", "w5e4", "w6e2", "w8e1", "w9e1"].map((id) => SP.byId[id]);
const unitOf = (e) => SP.units[e.unit - 1];
const ctxEx = (e, s, on) => ({ tier: "ex", e, u: unitOf(e), c: unitOf(e).color, icon: e.icon, on, s });
const ctxUnit = (u, s, on) => ({ tier: "unit", u, c: u.color, icon: u.icon, on, s });
const ctxCourse = (co, s, on) => ({ tier: "course", course: co, c: "#0b3d6e", icon: co.icon, on, s });
const draw = (d, x) => { try { return d.draw(x); } catch (err) { console.error(d.id, err); return `<span class="b err" style="width:${x.s}px;height:${x.s}px">!</span>`; } };

/* ---------------- favourites ---------------- */
const FKEY = "cw-badge-favs";
let favs = [];
try { favs = JSON.parse(localStorage.getItem(FKEY) || "[]"); } catch (err) { favs = []; }
const saveFavs = () => { try { localStorage.setItem(FKEY, JSON.stringify(favs)); } catch (err) { /* private mode */ } };
const favBtn = (id) => `<button class="fav ${favs.includes(id) ? "on" : ""}" data-fav="${id}" aria-pressed="${favs.includes(id)}" title="Mark as a favourite"><iconify-icon icon="lucide:star"></iconify-icon><span>${favs.includes(id) ? "Favourite" : "Favourite"}</span></button>`;
function renderPicks() {
    const el = $("#picks");
    el.innerHTML = favs.length ? `<span class="muted">Your picks</span>${favs.map((id) => { const d = DIRS.find((x) => x.id === id); return d ? `<a href="#d-${id}" class="pick">${draw(d, ctxEx(SP.byId.w5e4, 22, true))}${d.name}</a>` : ""; }).join("")}<button class="link" id="clear">Clear</button>` : `<span class="muted">Star the directions you like. Your picks show up here and stay in this browser.</span>`;
    const c = $("#clear"); if (c) c.onclick = () => { favs = []; saveFavs(); refreshFavs(); };
}
function refreshFavs() {
    $$("[data-fav]").forEach((b) => { const on = favs.includes(b.dataset.fav); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    renderPicks();
}

/* ---------------- directions view ---------------- */
function renderDirections() {
    const u = SP.units[2], co = SP.courses[1], e = SP.byId.w3e5;
    $("#directions").innerHTML = DIRS.map((d, i) => `
      <article class="dir card" id="d-${d.id}">
        <header><span class="mono muted">${String(i + 1).padStart(2, "0")}</span><div><h3>${d.name}</h3><p class="muted">${d.sub}</p></div>${favBtn(d.id)}</header>
        <div class="tiers">
          ${[["Exercise", ctxEx(e, 96, true), ctxEx(e, 96, false)], ["Unit", ctxUnit(u, 96, true), ctxUnit(u, 96, false)], ["Course", ctxCourse(co, 96, true), ctxCourse(co, 96, false)]].map(([l, a, b]) => `
            <figure><div class="pair">${draw(d, a)}${draw(d, { ...b, s: 56 })}</div><figcaption>${l}<span class="muted">earned, then not yet</span></figcaption></figure>`).join("")}
        </div>
        <div class="ladder">${[20, 32, 48, 96, 160].map((s) => `<div>${draw(d, ctxEx(SP.byId.w5e4, s, true))}<span class="mono muted">${s}</span></div>`).join("")}</div>
        <dl><dt>What it says</dt><dd>${d.says}</dd><dt>Strengths</dt><dd>${d.good}</dd><dt>Risks</dt><dd>${d.risk}</dd><dt>At 105 and more</dt><dd>${d.scale}</dd></dl>
      </article>`).join("");
}

/* ---------------- compare view ---------------- */
const cmp = { state: "mixed", size: 48, night: false };
function renderCompare() {
    const on = (e) => (cmp.state === "earned" ? true : cmp.state === "unearned" ? false : SP.isDone(e.id));
    $("#cmp-table").innerHTML = `<div class="crow chead"><span></span>${PICK.map((e) => `<span class="small muted">${e.title}</span>`).join("")}<span></span></div>` +
        DIRS.map((d) => `<div class="crow"><a href="#d-${d.id}" class="cname"><b>${d.name}</b></a>${PICK.map((e) => `<span class="ccell">${draw(d, ctxEx(e, cmp.size, on(e)))}</span>`).join("")}${favBtn(d.id)}</div>`).join("");
    $("#compare").classList.toggle("night", cmp.night);
    $("#density").innerHTML = DIRS.map((d) => `<div class="drow"><span class="small"><b>${d.name}</b></span><div class="dgrid">${SP.units[2].exercises.concat(SP.units[4].exercises).map((e) => draw(d, ctxEx(e, 20, SP.isDone(e.id)))).join("")}</div></div>`).join("");
}

/* ---------------- in context ---------------- */
let ctxDir = DIRS[0].id;
function renderContext() {
    const d = DIRS.find((x) => x.id === ctxDir);
    const u = SP.units[2];
    $("#ctx-select").innerHTML = DIRS.map((x) => `<option value="${x.id}" ${x.id === ctxDir ? "selected" : ""}>${x.name}</option>`).join("");
    $("#ctx").innerHTML = `
      <div class="ctx-grid">
        <section class="card"><h3>Library rows</h3>
          <div class="rows">${u.exercises.slice(3, 8).map((e) => `<div class="row">${draw(d, ctxEx(e, 32, SP.isDone(e.id)))}<span class="rt"><b>${e.title}</b><span class="muted small">${e.desc}</span></span><span class="mono small muted">${e.mins} min</span><span class="small ${SP.isDone(e.id) ? "ok" : "muted"}">${SP.isDone(e.id) ? "Done" : "Start"}</span></div>`).join("")}</div>
        </section>
        <section class="card"><h3>Unit card</h3>
          <div class="ucard"><div class="uh">${draw(d, ctxUnit(u, 56, SP.unitDone(u)))}<div><span class="mono muted small">Unit ${u.n}</span><b>${u.name}</b></div></div><p class="muted small">${u.blurb}</p><div class="uw">${u.exercises.map((e) => draw(d, ctxEx(e, 22, SP.isDone(e.id)))).join("")}</div><span class="mono small">${SP.unitCount(u)}/${u.exercises.length} badges</span></div>
        </section>
        <section class="card wide"><h3>Badge wall</h3>
          <div class="wall">${u.exercises.map((e) => `<div class="wb ${SP.isDone(e.id) ? "" : "dim"}">${draw(d, ctxEx(e, 52, SP.isDone(e.id)))}<span>${e.title}</span></div>`).join("")}</div>
        </section>
        <section class="card moment"><h3>Completion moment</h3>
          <div class="stagebox"><div class="mbadge" id="mbadge">${draw(d, ctxEx(SP.byId.w3e6, 160, true))}</div><span class="mono muted small">Badge earned</span><b class="mt">Mixed references</b><span class="muted small">It's in your collection now.</span></div>
          <button class="btn" id="replay"><iconify-icon icon="lucide:rotate-ccw"></iconify-icon>Play it again</button>
        </section>
      </div>`;
    const play = () => { const m = $("#mbadge"); m.classList.remove("go"); void m.offsetWidth; m.classList.add("go"); };
    $("#replay").onclick = play;
    play();
}

/* ---------------- boot ---------------- */
document.addEventListener("DOMContentLoaded", () => {
    renderPicks();
    renderDirections();
    renderCompare();
    renderContext();
    document.addEventListener("click", (e) => {
        const f = e.target.closest("[data-fav]");
        if (f) { const id = f.dataset.fav; favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]; saveFavs(); refreshFavs(); return; }
        const seg = e.target.closest("[data-seg] button");
        if (seg) {
            const key = seg.parentElement.dataset.seg, v = seg.dataset.v;
            $$("button", seg.parentElement).forEach((b) => b.classList.toggle("on", b === seg));
            if (key === "night") cmp.night = v === "night"; else cmp[key] = key === "size" ? +v : v;
            renderCompare();
        }
    });
    $("#ctx-select").onchange = (e) => { ctxDir = e.target.value; renderContext(); };
    $$(".jump a").forEach((a) => a.addEventListener("click", () => { $$(".jump a").forEach((x) => x.classList.toggle("on", x === a)); }));
});
