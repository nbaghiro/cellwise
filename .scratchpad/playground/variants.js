/* Design variations for the explorer bar: theme, layout, accent, density, corners, type, frame.
   Each axis is a body data attribute styled in variants.css. Settings live in the URL. */

const VAX = [
    { key: "dir", q: "t", title: "Theme", opts: [
        ["analyst", "Analyst"], ["analystnight", "Analyst night"], ["ledger", "Ledger book"], ["daylight", "Daylight"], ["seaglass", "Sea glass"],
        ["greenbar", "Green-bar"], ["refs", "Refs"], ["night", "Night shift"], ["blueprint", "Blueprint"], ["highlighter", "Highlighter"],
        ["riso", "Riso"], ["candy", "Candy"], ["mainframe", "Mainframe"]] },
    { key: "layout", q: "l", title: "Layout", opts: [["tabs", "Sheet tabs"], ["top", "Top nav"], ["sidebar", "Sidebar"], ["rail", "Icon rail"]] },
    { key: "accent", q: "a", title: "Accent colour", opts: [["theme", "Theme accent"], ["navy", "Navy"], ["green", "Green"], ["teal", "Teal"], ["plum", "Plum"], ["orange", "Orange"], ["red", "Red"], ["ink", "Ink"]] },
    { key: "density", q: "d", title: "Density", opts: [["regular", "Regular density"], ["compact", "Compact"], ["large", "Large"]] },
    { key: "radius", q: "c", title: "Corners", opts: [["theme", "Theme corners"], ["square", "Square"], ["soft", "Soft"], ["round", "Round"]] },
    { key: "type", q: "f", title: "Typeface", opts: [["theme", "Theme type"], ["manrope", "Manrope"], ["plex", "IBM Plex Sans"], ["geist", "Geist"], ["inter", "Inter"], ["serif", "Serif headings"], ["grotesk", "Bricolage"], ["mono", "Mono"]] },
    { key: "frame", q: "fr", title: "Frame", opts: [["full", "Full bleed"], ["framed", "Framed window"], ["centered", "Centred content"]] },
];
const VDEF = { dir: "analyst", layout: "rail", accent: "theme", density: "regular", radius: "theme", type: "theme", frame: "full" };
const VPRESETS = [
    ["Analyst", {}],
    ["Analyst workspace", { layout: "sidebar" }],
    ["Analyst compact", { layout: "top", density: "compact", radius: "square" }],
    ["Analyst night", { dir: "analystnight", layout: "rail" }],
    ["Analyst, framed", { layout: "top", frame: "framed" }],
    ["Ledger book", { dir: "ledger", frame: "framed" }],
    ["Daylight", { dir: "daylight", layout: "top", radius: "round" }],
    ["Sea glass", { dir: "seaglass", layout: "sidebar", radius: "round" }],
    ["Green-bar", { dir: "greenbar" }],
    ["Refs", { dir: "refs", layout: "top" }],
    ["Night shift", { dir: "night", layout: "sidebar" }],
    ["Blueprint", { dir: "blueprint", layout: "rail" }],
    ["Highlighter", { dir: "highlighter", layout: "sidebar", frame: "centered" }],
    ["Riso", { dir: "riso", layout: "top" }],
    ["Candy", { dir: "candy", layout: "top", density: "large", radius: "round" }],
    ["Mainframe", { dir: "mainframe", layout: "top" }],
];

const V = { ...VDEF };

function vApply(next, rerender = true) {
    const themeChanged = next.dir && next.dir !== V.dir;
    Object.assign(V, next);
    const b = document.body;
    VAX.forEach((ax) => { b.dataset[ax.key] = V[ax.key]; const s = $(`#xv-${ax.key}`); if (s) s.value = V[ax.key]; });
    const u = new URL(location);
    VAX.forEach((ax) => (V[ax.key] === VDEF[ax.key] ? u.searchParams.delete(ax.q) : u.searchParams.set(ax.q, V[ax.key])));
    u.searchParams.delete("dir");
    history.replaceState(null, "", u);
    const pi = VPRESETS.findIndex((p) => VAX.every((ax) => ({ ...VDEF, ...p[1] })[ax.key] === V[ax.key]));
    const ps = $("#xv-preset");
    if (ps) ps.value = pi >= 0 ? String(pi) : "custom";
    if (rerender && themeChanged && typeof go === "function" && state.screen) go(state.screen, state.params);
}

function vInit() {
    const q = new URLSearchParams(location.search);
    const host = $("#x-design");
    host.innerHTML = `<select id="xv-preset" title="Preset" aria-label="Preset">${VPRESETS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("")}<option value="custom" disabled>Custom mix</option></select>`
        + VAX.map((ax) => `<select id="xv-${ax.key}" title="${ax.title}" aria-label="${ax.title}">${ax.opts.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join("")}</select>`).join("")
        + `<button id="xv-shuffle" title="Random mix">Shuffle</button><button id="xv-reset" title="Back to Analyst">Reset</button>`;
    $("#xv-preset").onchange = (e) => { const p = VPRESETS[+e.target.value]; if (p) vApply({ ...VDEF, ...p[1] }); };
    VAX.forEach((ax) => ($(`#xv-${ax.key}`).onchange = (e) => vApply({ [ax.key]: e.target.value })));
    $("#xv-shuffle").onclick = () => {
        const pick = (ax) => ax.opts[Math.floor(Math.random() * ax.opts.length)][0];
        const next = {};
        VAX.forEach((ax) => (next[ax.key] = pick(ax)));
        // keep shuffles readable: theme type and corners half the time
        if (Math.random() < 0.5) next.type = "theme";
        if (Math.random() < 0.5) next.radius = "theme";
        if (Math.random() < 0.6) next.accent = "theme";
        next.frame = Math.random() < 0.7 ? "full" : next.frame;
        vApply(next);
    };
    $("#xv-reset").onclick = () => vApply({ ...VDEF });
    const init = {};
    VAX.forEach((ax) => { const v = q.get(ax.q) || (ax.key === "dir" ? q.get("dir") : null); if (v && ax.opts.some((o) => o[0] === v)) init[ax.key] = v; });
    vApply({ ...VDEF, ...init }, false);
    V.dir !== "analyst" && go(state.screen, state.params);
}
document.addEventListener("DOMContentLoaded", vInit);
