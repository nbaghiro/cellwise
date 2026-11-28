/* Skill and proof lesson types: format, clean, chart, pivot, drill, run, recall, exam-task,
   plus the checkpoint, project and exam formats and their screens. */

const LB = (() => {
    const A = (r, c) => Engine.addr(r, c);
    const P = (a) => Engine.parseAddr(a);
    const cells = (range) => {
        const [a, b] = range.split(":");
        const p = P(a), q = P(b || a), out = [];
        for (let r = p.r; r <= q.r; r++) for (let c = p.c; c <= q.c; c++) out.push(A(r, c));
        return out;
    };
    const rectStr = (g) => { const R = g.rect; return R.r1 === R.r2 && R.c1 === R.c2 ? A(R.r1, R.c1) : `${A(R.r1, R.c1)}:${A(R.r2, R.c2)}`; };
    const hasCls = (f, c) => (f && f.cls ? f.cls.split(" ").includes(c) : false);
    const toggleCls = (f, c, on) => {
        const set = new Set((f.cls || "").split(" ").filter(Boolean));
        const want = on === undefined ? !set.has(c) : on;
        want ? set.add(c) : set.delete(c);
        f.cls = [...set].join(" ");
    };
    const NUMNAME = { cur: "Currency", pct: "Percentage", int: "Number", date: "Date", undefined: "General" };
    const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

    /* Extra sheet state (table, freeze, chart, rules, ghosts) painted after every Grid render. */
    function enhance(g) {
        g.lb = g.lb || { table: null, freeze: false, chart: null, rules: [], ghost: {} };
        const orig = g.render.bind(g);
        g.render = () => {
            orig();
            const st = g.lb;
            const tbl = st.table ? P(st.table.split(":")[0]) : null, tb2 = st.table ? P(st.table.split(":")[1]) : null;
            const ruleHit = {};
            st.rules.forEach((ru) => cells(ru.range).forEach((a) => { const v = g.sheet.value(a); if (typeof v === "number" && (ru.op === ">" ? v > ru.v : v < ru.v)) ruleHit[a] = true; }));
            Object.entries(g.cells).forEach(([k, td]) => {
                const [r, c] = k.split(",").map(Number);
                const a = A(r, c);
                if (ruleHit[a]) td.classList.add("lb-cf");
                if (tbl && r >= tbl.r && r <= tb2.r && c >= tbl.c && c <= tb2.c) td.classList.add(r === tbl.r ? "lb-tblh" : (r - tbl.r) % 2 ? "lb-tbl" : "lb-tbl2");
                const gh = st.ghost[a];
                if (gh !== undefined && g.sheet.get(a) === undefined) { td.dataset.ghost = gh; td.classList.add("lb-ghost"); } else delete td.dataset.ghost;
            });
            g.host.classList.toggle("lb-frozen", !!st.freeze);
            if (st.onPaint) st.onPaint();
        };
        g.render();
        return g;
    }

    function makeGrid(host, s) {
        const g = new Grid(host, { rows: s.rows || 8, cols: s.cols || 6, data: { ...(s.data || {}) }, widths: s.widths || {}, locked: s.locked || [], start: s.start || [1, 1], formulaBar: s.formulaBar !== false, statusBar: s.statusBar !== false });
        Object.entries(s.fmt || {}).forEach(([a, f]) => (g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}), ...f }));
        (s.hdr || []).forEach((a) => { g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}) }; toggleCls(g.sheet.fmt[a], "hdr", true); });
        enhance(g);
        if (s.rules) g.lb.rules = s.rules.map((r) => ({ ...r }));
        if (s.table) g.lb.table = s.table;
        g.render();
        return g;
    }

    /* ---------- keys ---------- */
    const CODEMAP = { Equal: "=", Minus: "-", Semicolon: ";", Backquote: "`", Space: "Space", Enter: "Enter", Tab: "Tab", Escape: "Esc", Home: "Home", End: "End", PageDown: "PgDn", PageUp: "PgUp", ArrowDown: "↓", ArrowUp: "↑", ArrowLeft: "←", ArrowRight: "→", Backspace: "Backspace", Delete: "Delete" };
    const SYM = { $: "4", "%": "5", "!": "1", "#": "3", "@": "2", "+": "=", "~": "`" };
    function pressed(e) {
        if (["Control", "Meta", "Alt", "Shift"].includes(e.key)) return null;
        const mods = [];
        if (e.ctrlKey) mods.push("Ctrl");
        if (e.metaKey) mods.push("Cmd");
        if (e.altKey) mods.push("Alt");
        if (e.shiftKey) mods.push("Shift");
        let key = CODEMAP[e.code] || (e.code.startsWith("Key") ? e.code.slice(3) : e.code.startsWith("Digit") ? e.code.slice(5) : /^F\d+$/.test(e.code) ? e.code : e.key.length === 1 ? e.key.toUpperCase() : e.key);
        return { mods, key };
    }
    function matchCombo(exp, got) {
        if (!got) return false;
        const em = exp.slice(0, -1).map((m) => (m === "Option" ? "Alt" : m)), ek = exp[exp.length - 1];
        const key = SYM[ek] || ek;
        if (got.key !== key && got.key !== ek) return false;
        const a = new Set(em), b = new Set(got.mods);
        return a.size === b.size && [...a].every((m) => b.has(m));
    }
    const showCombo = (exp) => combo(exp.map((k) => (k === "Alt" && isMac() ? "Option" : k)));
    const label = (got) => (got ? [...got.mods.map((m) => (m === "Alt" && isMac() ? "Option" : m)), got.key].join("+") : "");

    /* listener that removes itself when the host leaves the page */
    function keyListener(host, fn) {
        const h = (e) => { if (!document.body.contains(host)) { document.removeEventListener("keydown", h, true); return; } if (!host.closest(".screen.on")) return; fn(e); };
        document.addEventListener("keydown", h, true);
        return () => document.removeEventListener("keydown", h, true);
    }

    /* ---------- charts ---------- */
    function chartSVG(spec, w = 520, h = 240) {
        const { type, labels, series } = spec;
        const pad = { l: 46, r: 14, t: 16, b: 30 };
        const W = w - pad.l - pad.r, H = h - pad.t - pad.b;
        const all = series.flatMap((s) => s.values).filter((v) => typeof v === "number");
        const cols = ["var(--primary)", "var(--ref2)", "var(--ref4)", "var(--ref3)", "var(--ref5)", "var(--ref6)"];
        if (!all.length) return `<svg viewBox="0 0 ${w} ${h}" class="lb-svg"><text x="${w / 2}" y="${h / 2}" text-anchor="middle" class="lb-svg-m">Select numbers to chart</text></svg>`;
        if (type === "pie") {
            const vals = series[0].values.map((v) => Math.max(0, +v || 0)), tot = vals.reduce((a, b) => a + b, 0) || 1;
            let a0 = -Math.PI / 2, out = "";
            const cx = w / 2 - 70, cy = h / 2, R = Math.min(H, W) / 2;
            vals.forEach((v, i) => {
                const a1 = a0 + (v / tot) * Math.PI * 2;
                const large = a1 - a0 > Math.PI ? 1 : 0;
                out += `<path d="M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 ${large} 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z" fill="${cols[i % 6]}" stroke="var(--panel)" stroke-width="1.5"/>`;
                out += `<rect x="${cx + R + 30}" y="${20 + i * 18}" width="10" height="10" fill="${cols[i % 6]}"/><text x="${cx + R + 46}" y="${29 + i * 18}" class="lb-svg-t">${esc(labels[i] ?? "")}</text>`;
                a0 = a1;
            });
            return `<svg viewBox="0 0 ${w} ${h}" class="lb-svg">${out}</svg>`;
        }
        const max = Math.max(0, ...all), min = Math.min(0, ...all);
        const y = (v) => pad.t + H - ((v - min) / (max - min || 1)) * H;
        const n = labels.length || 1;
        let out = "";
        for (let k = 0; k <= 4; k++) {
            const v = min + ((max - min) * k) / 4;
            out += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(v)}" y2="${y(v)}" class="lb-svg-g"/><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" class="lb-svg-m">${Math.round(v).toLocaleString("en-US")}</text>`;
        }
        const step = W / n;
        labels.forEach((l, i) => { if (n <= 12 || i % 2 === 0) out += `<text x="${pad.l + step * i + step / 2}" y="${h - 10}" text-anchor="middle" class="lb-svg-m">${esc(String(l).slice(0, 6))}</text>`; });
        series.forEach((s, si) => {
            if (type === "line") {
                const pts = s.values.map((v, i) => `${pad.l + step * i + step / 2},${y(+v || 0)}`).join(" ");
                out += `<polyline points="${pts}" fill="none" stroke="${cols[si]}" stroke-width="2.5"/>` + s.values.map((v, i) => `<circle cx="${pad.l + step * i + step / 2}" cy="${y(+v || 0)}" r="3" fill="${cols[si]}"/>`).join("");
            } else {
                const bw = (step * 0.7) / series.length;
                s.values.forEach((v, i) => { const x = pad.l + step * i + step * 0.15 + bw * si; out += `<rect x="${x}" y="${Math.min(y(+v || 0), y(0))}" width="${bw - 1}" height="${Math.abs(y(+v || 0) - y(0))}" fill="${cols[si]}"/>`; });
            }
        });
        if (series.length > 1) series.forEach((s, si) => (out += `<rect x="${pad.l + si * 110}" y="2" width="10" height="10" fill="${cols[si]}"/><text x="${pad.l + 14 + si * 110}" y="11" class="lb-svg-t">${esc(s.name)}</text>`));
        return `<svg viewBox="0 0 ${w} ${h}" class="lb-svg">${out}</svg>`;
    }
    /* builds series from a grid range: first column labels if text, first row names if text */
    function seriesFrom(sheet, range) {
        const [a, b] = range.split(":");
        const p = P(a), q = P(b || a);
        const v = (r, c) => sheet.value(A(r, c));
        let r0 = p.r, c0 = p.c;
        const headRow = typeof v(p.r, q.c) === "string";
        const labCol = typeof v(q.r, p.c) === "string" && q.c > p.c;
        if (headRow) r0++;
        if (labCol) c0++;
        const labels = [], series = [];
        for (let r = r0; r <= q.r; r++) labels.push(labCol ? v(r, p.c) : String(r - r0 + 1));
        for (let c = c0; c <= q.c; c++) series.push({ name: headRow ? v(p.r, c) : "Series " + (c - c0 + 1), values: labels.map((_, i) => v(r0 + i, c)) });
        return { labels, series, headRow, labCol };
    }

    /* ---------- mini ribbon ---------- */
    const RIBBON = {
        Home: [
            ["bold", "bold", "Bold", ["Ctrl", "B"], ["Cmd", "B"]],
            ["cur", "dollar-sign", "Currency", ["Ctrl", "Shift", "$"], ["Cmd", "Shift", "$"]],
            ["pct", "percent", "Percent", ["Ctrl", "Shift", "%"], ["Cmd", "Shift", "%"]],
            ["int", "hash", "Number", ["Ctrl", "Shift", "!"], ["Cmd", "Shift", "!"]],
            ["bb", "square-split-vertical", "Bottom border"],
            ["fill", "paint-bucket", "Fill colour"],
            ["sum", "sigma", "AutoSum", ["Alt", "="], ["Cmd", "Shift", "T"]],
        ],
        Insert: [["colchart", "chart-column", "Column chart"], ["linechart", "chart-line", "Line chart"], ["piechart", "chart-pie", "Pie chart"]],
        Format: [["table", "table", "Format as table", ["Ctrl", "T"], ["Cmd", "T"]], ["cf", "highlighter", "Highlight cells greater than"]],
        View: [["freeze", "panel-top", "Freeze top row"]],
    };
    function ribbon(host, g, opts = {}) {
        const tabs = opts.tabs || Object.keys(RIBBON);
        let tab = tabs[0];
        const draw = () => {
            host.className = "lb-ribbon";
            host.innerHTML = `<div class="lb-rtabs">${tabs.map((t) => `<button class="${t === tab ? "on" : ""}" data-rt="${t}">${t}</button>`).join("")}<span class="lb-rsel mono">${rectStr(g)}</span></div>
              <div class="lb-rbtns">${RIBBON[tab].map((b) => `<button data-ra="${b[0]}" title="${b[2]}${b[3] ? " (" + (isMac() ? b[4] : b[3]).join("+") + ")" : ""}">${ic(b[1])}<span>${b[2]}</span></button>`).join("")}
              ${tab === "Format" ? `<span class="lb-cfv">Greater than <input type="number" value="${opts.cfDefault ?? 1000}" aria-label="Highlight threshold"></span>` : ""}</div>`;
        };
        draw();
        host.addEventListener("mousedown", (e) => { if (!e.target.closest("input")) e.preventDefault(); });
        host.addEventListener("click", (e) => {
            const t = e.target.closest("[data-rt]");
            if (t) { tab = t.dataset.rt; draw(); return; }
            const b = e.target.closest("[data-ra]");
            if (!b) return;
            apply(b.dataset.ra);
            g.body.focus({ preventScroll: true });
        });
        g.on((ev) => { if (ev.type === "select" || ev.type === "cmd") { const s = host.querySelector(".lb-rsel"); if (s) s.textContent = rectStr(g); } });
        g.body.addEventListener("keyup", () => { const s = host.querySelector(".lb-rsel"); if (s) s.textContent = rectStr(g); });
        const apply = (a) => {
            const range = rectStr(g);
            const nums = { cur: "cur", pct: "pct", int: "int" };
            if (a === "bold") g.formatSel((f) => (f.bold = !f.bold));
            else if (nums[a]) g.formatSel((f) => (f.num = nums[a]));
            else if (a === "bb") g.formatSel((f) => toggleCls(f, "lb-bb"));
            else if (a === "fill") g.formatSel((f) => toggleCls(f, "lb-fill"));
            else if (a === "sum") g.autoSum();
            else if (a === "table") { g.lb.table = range.includes(":") ? range : null; g.render(); g.emit({ type: "change" }); }
            else if (a === "freeze") { g.lb.freeze = !g.lb.freeze; g.render(); g.emit({ type: "change" }); }
            else if (a === "cf") {
                const v = +(host.querySelector(".lb-cfv input") || {}).value || 0;
                g.lb.rules = g.lb.rules.filter((r) => r.range !== range);
                g.lb.rules.push({ range: range.includes(":") ? range : range + ":" + range, op: ">", v });
                g.render(); g.emit({ type: "change" });
            } else if (a.endsWith("chart")) {
                g.lb.chart = { type: a.replace("chart", "").replace("col", "column"), range: range.includes(":") ? range : range + ":" + range };
                g.render(); g.emit({ type: "change" });
            }
            if (opts.onAction) opts.onAction(a, range);
        };
        return { apply };
    }

    /* ---------- outcome checks shared by exam tasks, checkpoints and the exam screen ---------- */
    function check(g, spec) {
        const S = g.sheet;
        const fmtOf = (a) => S.fmt[a] || {};
        switch (spec.kind) {
            case "fmt": {
                for (const a of cells(spec.range)) if (fmtOf(a).num !== spec.num) return { ok: false, msg: `<b>${a} is formatted as ${NUMNAME[fmtOf(a).num]}.</b> <span>Select ${spec.range} and apply ${NUMNAME[spec.num]}.</span>`, cell: a };
                return { ok: true, msg: `<b>${spec.range} shows ${NUMNAME[spec.num]}.</b>` };
            }
            case "bold": {
                for (const a of cells(spec.range)) if (!fmtOf(a).bold) return { ok: false, msg: `<b>${a} isn't bold yet.</b> <span>Select ${spec.range} and press ${isMac() ? "Cmd+B" : "Ctrl+B"}.</span>`, cell: a };
                return { ok: true, msg: `<b>${spec.range} is bold.</b>` };
            }
            case "formula": {
                const a = spec.cell, want = typeof spec.expect === "function" ? spec.expect(S) : spec.expect;
                if (!S.get(a)) return { ok: false, msg: `<b>${a} is empty.</b> <span>${spec.empty || "Select it and write a formula."}</span>`, cell: a };
                if (!S.isFormula(a)) return { ok: false, msg: `<b>${a} holds a typed value.</b> <span>Write a formula so it updates when the data changes.</span>`, cell: a };
                if (spec.fn && !String(S.get(a)).toUpperCase().includes(spec.fn + "(")) return { ok: false, msg: `<b>${a} gives the right kind of answer without ${spec.fn}.</b> <span>This task asks for the ${spec.fn} function.</span>`, cell: a };
                const v = S.value(a);
                if (typeof want === "number" ? Math.abs(v - want) > 1e-6 : String(v) !== String(want)) return { ok: false, msg: `<b>${a} shows ${esc(fmtValue(v, fmtOf(a)))}.</b> <span>${spec.wrong || "Check which cells the formula reads."}</span>`, cell: a };
                return { ok: true, msg: `<b>${a} shows ${esc(fmtValue(v, fmtOf(a)))}.</b>` };
            }
            case "fill": {
                for (const a of cells(spec.range)) {
                    const r = P(a).r + 1;
                    if (!S.isFormula(a)) return { ok: false, msg: `<b>${a} has no formula.</b> <span>Write it once at the top, then fill down.</span>`, cell: a };
                    const want = spec.expect(S, r), v = S.value(a);
                    if (typeof want === "number" ? Math.abs(v - want) > 1e-6 : String(v) !== String(want)) return { ok: false, msg: `<b>${a} shows ${esc(fmtValue(v))}, expected ${esc(fmtValue(want))}.</b> <span>${spec.wrong || "Check the reference for row " + r + "."}</span>`, cell: a };
                }
                return { ok: true, msg: `<b>${spec.range} is filled.</b>` };
            }
            case "table": return g.lb.table === spec.range ? { ok: true, msg: `<b>${spec.range} is a table.</b>` } : { ok: false, msg: g.lb.table ? `<b>The table covers ${g.lb.table}.</b> <span>It should cover ${spec.range}, headers included.</span>` : `<b>There's no table yet.</b> <span>Select ${spec.range} and use Format as table.</span>` };
            case "freeze": return g.lb.freeze ? { ok: true, msg: "<b>Row 1 stays in view.</b>" } : { ok: false, msg: "<b>The top row isn't frozen.</b> <span>Use View, then Freeze top row.</span>" };
            case "chart": {
                const c = g.lb.chart;
                if (!c) return { ok: false, msg: `<b>No chart yet.</b> <span>Select ${spec.range}, then insert a ${spec.type} chart.</span>` };
                if (c.type !== spec.type) return { ok: false, msg: `<b>That's a ${c.type} chart.</b> <span>The task asks for a ${spec.type} chart.</span>` };
                const ok = (spec.accept || [spec.range]).includes(c.range);
                return ok ? { ok: true, msg: `<b>${spec.type[0].toUpperCase() + spec.type.slice(1)} chart of ${c.range}.</b>` } : { ok: false, msg: `<b>The chart reads ${c.range}.</b> <span>It should read ${spec.range}.</span>` };
            }
            case "cf": {
                const r = g.lb.rules.find((x) => x.range === spec.range);
                if (!r) return { ok: false, msg: `<b>${spec.range} has no highlight rule.</b> <span>Select it and use Format, Highlight cells greater than.</span>` };
                if (r.v !== spec.v) return { ok: false, msg: `<b>The rule highlights values over ${r.v.toLocaleString("en-US")}.</b> <span>The threshold should be ${spec.v.toLocaleString("en-US")}.</span>` };
                return { ok: true, msg: `<b>Values over ${spec.v.toLocaleString("en-US")} are highlighted.</b>` };
            }
        }
        return { ok: false, msg: "Unknown check." };
    }

    let cur = null; // the running player api, for composed lessons that score at the end
    return { A, P, cells, rectStr, hasCls, toggleCls, NUMNAME, esc, enhance, makeGrid, pressed, matchCombo, showCombo, label, keyListener, chartSVG, seriesFrom, ribbon, check, get cur() { return cur; }, set cur(v) { cur = v; } };
})();

/* Sample orders sheet used by exam tasks, the checkpoint and the exam screen. */
const LB_ORDERS = (() => {
    const regions = ["North", "South", "East", "West"], reps = ["Ana", "Ben", "Chen", "Dee"];
    const d = { A1: "Order", B1: "Region", C1: "Rep", D1: "Amount", E1: "Size" };
    const amts = [420, 1280, 315, 760, 2140, 95, 640, 1875];
    amts.forEach((v, i) => { const r = i + 2; d["A" + r] = "SO-" + (1041 + i); d["B" + r] = regions[(i * 3) % 4]; d["C" + r] = reps[(i * 5) % 4]; d["D" + r] = v; });
    return d;
})();
const LB_ORDERS_LOCK = Object.keys(LB_ORDERS);

/* =================== format =================== */
stepType("format", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Format to match", ...step }, `<div class="lb-legend"><span><i class="lb-sw ok"></i>Matches</span><span><i class="lb-sw bad"></i>Different</span></div><div class="lb-diff" id="lb-diff"></div>`);
    stage.innerHTML = `<div class="lb-split"><div><div class="lb-cap">Target</div><div class="lb-target"></div></div><div><div class="lb-cap">Your sheet <label class="lb-tog"><input type="checkbox" id="lb-showdiff"> Show differences</label></div><div class="lb-rib"></div><div class="lb-yours"></div></div></div>`;
    const base = { rows: step.rows || 8, cols: step.cols || 5, data: step.data, widths: step.widths, hdr: step.hdr, start: [1, 1] };
    const tg = LB.makeGrid($(".lb-target", stage), { ...base, locked: Object.keys(step.data), fmt: step.target, rules: step.targetRules, formulaBar: false, statusBar: false });
    const g = LB.makeGrid($(".lb-yours", stage), { ...base, locked: Object.keys(step.data), fmt: step.start || {} });
    LB.ribbon($(".lb-rib", stage), g, { tabs: ["Home", "Format"], cfDefault: step.cfDefault });
    const props = (grid, a) => {
        const f = grid.sheet.fmt[a] || {};
        const cf = grid.lb.rules.some((ru) => LB.cells(ru.range).includes(a) && typeof grid.sheet.value(a) === "number" && grid.sheet.value(a) > ru.v);
        return { num: LB.NUMNAME[f.num], bold: !!f.bold, border: LB.hasCls(f, "lb-bb"), fill: LB.hasCls(f, "lb-fill"), highlight: cf };
    };
    const NAMES = { num: "format", bold: "bold", border: "bottom border", fill: "fill", highlight: "highlight" };
    const diffs = () => {
        const out = [];
        LB.cells(step.compare).forEach((a) => {
            const y = props(g, a), t = props(tg, a);
            Object.keys(t).forEach((k) => { if (y[k] !== t[k]) out.push({ a, k, y: y[k], t: t[k] }); });
        });
        return out;
    };
    const say = (d) => d.k === "num" ? `<b>${d.a}</b> is ${d.y}, target is ${d.t}` : `<b>${d.a}</b> ${d.t ? "needs" : "shouldn't have"} ${NAMES[d.k]}`;
    const paint = () => {
        const ds = diffs(), bad = new Set(ds.map((d) => d.a));
        const show = $("#lb-showdiff", stage).checked;
        g.marks = {};
        if (show) LB.cells(step.compare).forEach((a) => (g.marks[a] = bad.has(a) ? "wrong" : "ok"));
        g.render();
        const byCell = [...bad].length;
        $("#lb-diff", coach).innerHTML = ds.length ? `<div class="muted small">${byCell} cell${byCell === 1 ? "" : "s"} still differ${byCell === 1 ? "s" : ""}.</div>${show ? `<ul>${ds.slice(0, 5).map((d) => `<li>${say(d)}</li>`).join("")}${ds.length > 5 ? `<li class="muted">and ${ds.length - 5} more</li>` : ""}</ul>` : ""}` : `<div class="lb-same">${ic("circle-check")} Every cell matches.</div>`;
        return ds;
    };
    $("#lb-showdiff", stage).onchange = () => { paint(); g.body.focus(); };
    g.on((ev) => { if (ev.type === "change") { paint(); api.changed(); } });
    paint();
    return {
        check() {
            const ds = diffs();
            if (!ds.length) return { ok: true, msg: step.done || "<b>Your sheet matches the target.</b>" };
            $("#lb-showdiff", stage).checked = true; paint();
            return { ok: false, msg: `<b>${say(ds[0]).replace(/<\/?b>/g, "")}.</b> <span>${ds.length > 1 ? `${new Set(ds.map((d) => d.a)).size} cells differ. They're marked in red.` : "That's the last difference."}</span>` };
        },
        hint(n) {
            const ds = diffs();
            if (!ds.length) return "Every cell matches. Press Check.";
            const d = ds[0];
            if (n === 1) return `Compare the two sheets cell by cell. Start with <b>${d.a}</b>.`;
            const how = { num: `Select it and use ${d.t} on the Home tab${d.t === "Currency" ? ` or ${isMac() ? "Cmd" : "Ctrl"}+Shift+$` : ""}.`, bold: `Press ${isMac() ? "Cmd" : "Ctrl"}+B.`, border: "Use Bottom border on the Home tab.", fill: "Use Fill colour on the Home tab.", highlight: `Select ${step.compare.split(":")[0].replace(/\d+/, "")} values and add a Highlight cells greater than rule on the Format tab.` }[d.k];
            return `<b>${d.a}:</b> ${how}`;
        },
    };
});

/* =================== clean =================== */
stepType("clean", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Clean the data", ...step }, `<div class="card lb-ff"><h3>${ic("sparkles")} Flash Fill</h3><p class="small muted" style="margin:0">Type the first cleaned value yourself. When the pattern is clear, the rest of the column is suggested in grey. Press <b>${isMac() ? "Ctrl+E" : "Ctrl+E"}</b> to accept it, or write a formula and fill down.</p></div>`);
    stage.innerHTML = `<div class="lb-cleanwrap"></div><div class="lb-ffbar" hidden>${ic("sparkles")}<span></span><button class="btn primary">Accept suggestions</button></div>`;
    const dst = step.dst, n = step.expected.length;
    const target = (i) => dst + (i + 2);
    const g = LB.makeGrid($(".lb-cleanwrap", stage), { rows: n + 2, cols: step.cols || 4, data: step.data, widths: step.widths || { 0: 200, 1: 190, 2: 150 }, locked: Object.keys(step.data), hdr: step.hdr, start: [1, step.dstCol] });
    const bar = $(".lb-ffbar", stage);
    const same = (v, w) => (typeof w === "number" ? v === w : String(v ?? "") === String(w));
    const accept = () => {
        Object.entries(g.lb.ghost).forEach(([a, v]) => { if (g.sheet.get(a) === undefined) g.sheet.set(a, v); });
        g.lb.ghost = {}; bar.hidden = true;
        g.render(); g.emit({ type: "change" });
    };
    const suggest = () => {
        const firstOk = same(g.sheet.value(target(0)), step.expected[0]) && !g.sheet.isFormula(target(0));
        g.lb.ghost = {};
        if (firstOk) step.expected.forEach((w, i) => { if (i > 0 && g.sheet.get(target(i)) === undefined) g.lb.ghost[target(i)] = w; });
        const k = Object.keys(g.lb.ghost).length;
        bar.hidden = !k;
        if (k) $("span", bar).innerHTML = `Flash Fill can fill ${k} more cell${k === 1 ? "" : "s"} in column ${dst} following your example in ${target(0)}.`;
        g.render();
    };
    $("button", bar).onclick = accept;
    g.body.addEventListener("keydown", (e) => { if (e.ctrlKey && e.code === "KeyE") { e.preventDefault(); e.stopPropagation(); if (Object.keys(g.lb.ghost).length) accept(); } }, true);
    g.on((ev) => { if (ev.type === "change") { suggest(); api.changed(); } });
    const wrong = () => step.expected.findIndex((w, i) => !same(g.sheet.value(target(i)), w));
    return {
        check() {
            const i = wrong();
            if (i < 0) return { ok: true, msg: step.done || `<b>Column ${dst} is clean.</b>` };
            const v = g.sheet.value(target(i));
            if (v === null) return { ok: false, msg: `<b>${target(i)} is empty.</b> <span>${i === 0 ? "Type the cleaned version of the first row." : "Accept the Flash Fill suggestion or fill a formula down."}</span>` };
            const shown = typeof v === "string" ? `"${LB.esc(v)}"` : LB.esc(fmtValue(v));
            const why = typeof step.expected[i] === "number" && typeof v === "string" ? "It's still text, so SUM will skip it." : typeof v === "string" && v !== v.trim() ? "There are extra spaces." : `It should read "${LB.esc(step.expected[i])}".`;
            return { ok: false, msg: `<b>${target(i)} shows ${shown}.</b> <span>${why}</span>` };
        },
        hint(n) {
            if (n === 1) return `Look at what's wrong in column ${step.src}: ${step.problems}.`;
            if (n === 2) return `Type <code>${LB.esc(step.expected[0])}</code> into ${target(0)}, then press Ctrl+E.`;
            return step.formula ? `Or write <code>${LB.esc(step.formula)}</code> in ${target(0)} and fill down with ${isMac() ? "Cmd" : "Ctrl"}+D.` : "Type each value as it should appear.";
        },
    };
});

/* =================== chart =================== */
const LB_CHARTS = [["column", "chart-column", "Column", "Compare a few categories"], ["line", "chart-line", "Line", "Show change over time"], ["pie", "chart-pie", "Pie", "Parts of one whole"], ["scatter", "chart-scatter", "Scatter", "Relationship between two numbers"], ["bar", "chart-bar", "Bar", "Long category names, ranked"]];
stepType("chart", ({ stage, coach, step, api }) => {
    if (step.mode === "pick") {
        coach.innerHTML = coachHTML({ kicker: "Chart it", ...step });
        stage.innerHTML = `<div class="lb-q">${step.question}</div><div class="lb-sheetmini">${step.preview || ""}</div><div class="lb-picks" role="radiogroup">${LB_CHARTS.map((c, i) => `<button class="lb-pick" role="radio" data-c="${c[0]}"><span class="mono muted small">${i + 1}</span>${ic(c[1])}<b>${c[2]}</b><span class="muted small">${c[3]}</span></button>`).join("")}</div>`;
        let picked = null;
        const pick = (c) => { picked = c; $$(".lb-pick", stage).forEach((b) => b.classList.toggle("on", b.dataset.c === c)); api.note(`<span class="muted">${LB_CHARTS.find((x) => x[0] === c)[2]} selected. Press Check.</span>`); };
        stage.addEventListener("click", (e) => { const b = e.target.closest(".lb-pick"); if (b) pick(b.dataset.c); });
        const off = LB.keyListener(stage, (e) => { if (/^[1-5]$/.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); pick(LB_CHARTS[+e.key - 1][0]); } });
        return {
            layout: "split",
            idle: "Pick a chart with the mouse or keys 1 to 5.",
            check() {
                if (!picked) return { ok: false, msg: "<b>No chart picked yet.</b> <span>Choose one of the five.</span>" };
                if (picked === step.answer) return { ok: true, msg: step.why };
                return { ok: false, msg: (step.wrong && step.wrong[picked]) || `<b>A ${picked} chart makes this harder to read.</b> <span>Think about what the question compares.</span>` };
            },
            hint: () => step.hintText,
            destroy: off,
        };
    }
    coach.innerHTML = coachHTML({ kicker: "Chart it", ...step });
    stage.innerHTML = `<div class="lb-chartrow"><div class="lb-cg"></div><div class="lb-chartbox"><div class="lb-cap">Chart preview <span class="mono muted" id="lb-crange"></span></div><div id="lb-chart"></div><div class="lb-chartbtns">${["column", "line", "pie"].map((t) => `<button class="btn ${t === (step.chartType || "column") ? "primary" : ""}" data-ct="${t}">${ic("chart-" + t)}${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div></div></div>`;
    const g = LB.makeGrid($(".lb-cg", stage), { rows: step.rows || 14, cols: step.cols || 3, data: step.data, widths: { 0: 80, 1: 96, 2: 96 }, locked: Object.keys(step.data), hdr: step.hdr, fmt: step.fmt, start: [0, 0] });
    let type = step.chartType || "column", inserted = null;
    const draw = () => {
        const range = inserted || LB.rectStr(g);
        $("#lb-crange", stage).textContent = (inserted ? "" : "selection ") + range;
        const s = LB.seriesFrom(g.sheet, range.includes(":") ? range : range + ":" + range);
        $("#lb-chart", stage).innerHTML = LB.chartSVG({ type, ...s }, 460, 230);
    };
    g.on(() => { if (!inserted) draw(); });
    g.body.addEventListener("keyup", () => { if (!inserted) draw(); });
    g.table.addEventListener("mouseup", () => setTimeout(() => { if (!inserted) draw(); }, 0));
    const insert = () => { inserted = LB.rectStr(g); draw(); api.changed(); };
    stage.addEventListener("click", (e) => { const b = e.target.closest("[data-ct]"); if (!b) return; type = b.dataset.ct; $$("[data-ct]", stage).forEach((x) => x.classList.toggle("primary", x === b)); draw(); api.changed(); });
    g.body.addEventListener("keydown", (e) => { if ((e.altKey && e.key === "F1") || (e.altKey && e.code === "F1")) { e.preventDefault(); insert(); } if (e.key === "Escape" && inserted) { inserted = null; draw(); } }, true);
    draw();
    return {
        idle: `Select the data, then press Insert chart or ${isMac() ? "Fn+Option+F1" : "Alt+F1"}.`,
        hideCheck: "Insert chart",
        onCheck() {
            if (!inserted) insert();
            const r = this.check();
            if (r.ok) api.pass(r.msg); else { api.fail(r.msg); inserted = null; draw(); }
        },
        check() {
            if (!inserted) return { ok: false, msg: "<b>No chart inserted yet.</b>" };
            if (type !== step.answerType) return { ok: false, msg: `<b>A ${type} chart.</b> <span>${step.typeWhy}</span>` };
            if (!step.accept.includes(inserted)) {
                const s = LB.seriesFrom(g.sheet, inserted.includes(":") ? inserted : inserted + ":" + inserted);
                return { ok: false, msg: !s.labCol ? `<b>The chart reads ${inserted}, with no month labels.</b> <span>Include column A so the axis says Jan to Dec.</span>` : s.series.length > 1 ? `<b>The chart reads ${inserted}.</b> <span>That plots ${s.series.length} series. This question needs revenue only.</span>` : `<b>The chart reads ${inserted}.</b> <span>Include the header row and all twelve months.</span>` };
            }
            return { ok: true, msg: step.done };
        },
        hint: (n) => (n === 1 ? "The chart needs the labels and the values, plus the header so the series has a name." : `Select <code>${step.accept[0]}</code> with ${isMac() ? "Cmd" : "Ctrl"}+A or Shift+arrows, then insert.`),
    };
});

/* =================== pivot =================== */
const LB_SALES = (() => {
    const r = rnd(77), rows = [];
    const regions = ["North", "South", "East", "West"], products = ["Laptops", "Monitors", "Docks"], q = ["Q1", "Q2"];
    regions.forEach((rg, i) => products.forEach((p, j) => q.forEach((qq, k) => rows.push({ Region: rg, Product: p, Quarter: qq, Units: 20 + Math.round(r() * 60) + (rg === "East" && p === "Laptops" ? 40 : 0), Revenue: 0 }))));
    rows.forEach((x) => (x.Revenue = x.Units * ({ Laptops: 1100, Monitors: 240, Docks: 160 }[x.Product])));
    return rows;
})();
stepType("pivot", ({ stage, coach, step, api }) => {
    const F = ["Region", "Product", "Quarter", "Units", "Revenue"];
    const numeric = new Set(["Units", "Revenue"]);
    const zones = { rows: [], cols: [], vals: [], filter: [] };
    let answer = null;
    coach.innerHTML = coachHTML({ kicker: "Pivot it", ...step }, `<div class="card"><h3>Source</h3><p class="small muted" style="margin:0">${LB_SALES.length} rows of sales: Region, Product, Quarter, Units and Revenue.</p></div>`);
    stage.innerHTML = `<div class="lb-pv">
      <div class="lb-pv-fields"><div class="lb-cap">Fields</div><div id="lb-flist"></div><div class="muted small">Drag a field into an area, or focus it and press R, C, V or F.</div></div>
      <div class="lb-pv-zones">${[["filter", "Filters"], ["cols", "Columns"], ["rows", "Rows"], ["vals", "Values"]].map((z) => `<div class="lb-zone" data-z="${z[0]}"><div class="lb-cap">${z[1]}</div><div class="lb-zl"></div></div>`).join("")}</div>
      <div class="lb-pv-out"><div class="lb-cap">PivotTable <span class="muted small" id="lb-pvf"></span></div><div id="lb-pvt"></div></div>
      <div class="lb-pv-ans"><div class="lb-q small">${step.question}</div><div class="lb-ansrow">${step.options.map((o) => `<button class="btn" data-ans="${o}">${o}</button>`).join("")}</div></div></div>`;
    let qFilter = "All";
    const chip = (f, z) => `<span class="lb-field ${numeric.has(f) ? "num" : ""}" draggable="true" tabindex="0" data-f="${f}" ${z ? `data-in="${z}"` : ""}>${ic(numeric.has(f) ? "sigma" : "list")}${z === "vals" ? "Sum of " + f : f}${z ? `<button aria-label="Remove ${f}" data-rm="${f}">${ic("x")}</button>` : ""}</span>`;
    const where = (f) => Object.keys(zones).find((z) => zones[z].includes(f));
    const place = (f, z) => {
        Object.values(zones).forEach((l) => { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); });
        if (z) zones[z].push(f);
        draw(); api.changed();
    };
    const draw = () => {
        $("#lb-flist", stage).innerHTML = F.map((f) => `<label class="lb-fl ${where(f) ? "used" : ""}"><input type="checkbox" ${where(f) ? "checked" : ""} data-ck="${f}">${chip(f)}</label>`).join("");
        $$(".lb-zone", stage).forEach((z) => { $(".lb-zl", z).innerHTML = zones[z.dataset.z].map((f) => chip(f, z.dataset.z)).join("") || `<span class="muted small">Drop here</span>`; });
        const fq = zones.filter.includes("Quarter");
        $("#lb-pvf", stage).innerHTML = fq ? `Quarter: <select id="lb-qf">${["All", "Q1", "Q2"].map((q) => `<option ${q === qFilter ? "selected" : ""}>${q}</option>`).join("")}</select>` : "";
        const sel = $("#lb-qf", stage);
        if (sel) sel.onchange = () => { qFilter = sel.value; draw(); api.changed(); };
        $("#lb-pvt", stage).innerHTML = table();
    };
    const table = () => {
        const data = LB_SALES.filter((x) => !zones.filter.includes("Quarter") || qFilter === "All" || x.Quarter === qFilter);
        const rf = zones.rows[0], cf = zones.cols[0], vf = zones.vals[0];
        if (!vf) return `<div class="lb-empty">${ic("table-2")}<span>Add a number field to Values to see totals.</span></div>`;
        const rk = rf ? [...new Set(data.map((x) => x[rf]))] : ["Total"], ck = cf ? [...new Set(data.map((x) => x[cf]))] : [vf === "Revenue" ? "Sum of Revenue" : "Sum of " + vf];
        const sum = (rv, cv) => data.filter((x) => (!rf || x[rf] === rv) && (!cf || x[cf] === cv)).reduce((s, x) => s + x[vf], 0);
        const fmt = (v) => (vf === "Revenue" ? "$" : "") + v.toLocaleString("en-US");
        const max = Math.max(...rk.flatMap((r) => ck.map((c) => sum(r, cf ? c : undefined))));
        return `<table class="lb-pvtable"><thead><tr><th>${rf || ""}</th>${ck.map((c) => `<th>${c}</th>`).join("")}${cf ? "<th>Total</th>" : ""}</tr></thead><tbody>${rk.map((r) => `<tr><th>${r}</th>${ck.map((c) => { const v = sum(r, cf ? c : undefined); return `<td class="${v === max && rk.length > 1 ? "lb-max" : ""}">${fmt(v)}</td>`; }).join("")}${cf ? `<td class="b">${fmt(sum(r))}</td>` : ""}</tr>`).join("")}</tbody>
          <tfoot><tr><th>Total</th>${ck.map((c) => `<td>${fmt(rk.reduce((s, r) => s + sum(r, cf ? c : undefined), 0))}</td>`).join("")}${cf ? `<td>${fmt(data.reduce((s, x) => s + x[vf], 0))}</td>` : ""}</tr></tfoot></table>`;
    };
    stage.addEventListener("dragstart", (e) => { const f = e.target.closest("[data-f]"); if (f) e.dataTransfer.setData("text/plain", f.dataset.f); });
    stage.addEventListener("dragover", (e) => { const z = e.target.closest(".lb-zone"); if (z) { e.preventDefault(); z.classList.add("over"); } });
    stage.addEventListener("dragleave", (e) => { const z = e.target.closest(".lb-zone"); if (z) z.classList.remove("over"); });
    stage.addEventListener("drop", (e) => { const z = e.target.closest(".lb-zone"); if (!z) return; e.preventDefault(); z.classList.remove("over"); place(e.dataTransfer.getData("text/plain"), z.dataset.z); });
    stage.addEventListener("click", (e) => {
        const rm = e.target.closest("[data-rm]"); if (rm) { place(rm.dataset.rm, null); return; }
        const a = e.target.closest("[data-ans]"); if (a) { answer = a.dataset.ans; $$("[data-ans]", stage).forEach((b) => b.classList.toggle("primary", b === a)); api.note(`<span class="muted">Answer: ${answer}. Press Check.</span>`); }
    });
    stage.addEventListener("change", (e) => { const c = e.target.closest("[data-ck]"); if (c) place(c.dataset.ck, c.checked ? (numeric.has(c.dataset.ck) ? "vals" : zones.rows.length ? "cols" : "rows") : null); });
    stage.addEventListener("keydown", (e) => { const f = e.target.closest("[data-f]"); const z = { r: "rows", c: "cols", v: "vals", f: "filter" }[e.key.toLowerCase()]; if (f && z && !e.metaKey && !e.ctrlKey) { e.preventDefault(); place(f.dataset.f, z); const n = stage.querySelector(`.lb-zone [data-f="${f.dataset.f}"]`); if (n) n.focus(); } });
    draw();
    return {
        layout: "split",
        idle: "Build the PivotTable, then pick the answer it shows.",
        check() {
            const used = new Set([...zones.rows, ...zones.cols, ...zones.filter]);
            if (!zones.vals.includes(step.needs.value)) return { ok: false, msg: `<b>The PivotTable doesn't total ${step.needs.value} yet.</b> <span>Drag ${step.needs.value} into Values.</span>` };
            const miss = step.needs.dims.find((d) => !used.has(d));
            if (miss) return { ok: false, msg: `<b>${miss} isn't in the PivotTable.</b> <span>${step.needs.dimWhy[miss]}</span>` };
            if (step.needs.quarter && (!zones.filter.includes("Quarter") || qFilter !== step.needs.quarter) && !zones.rows.includes("Quarter") && !zones.cols.includes("Quarter")) return { ok: false, msg: `<b>The totals include both quarters.</b> <span>Put Quarter in Filters and choose ${step.needs.quarter}.</span>` };
            if (!answer) return { ok: false, msg: "<b>The table is right.</b> <span>Now pick the answer it shows.</span>" };
            return answer === step.answer ? { ok: true, msg: step.done } : { ok: false, msg: `<b>${answer} isn't the highest.</b> <span>Read the ${step.needs.value} column for each ${step.needs.dims[0].toLowerCase()}. The largest is shaded.</span>` };
        },
        hint: (n) => (n === 1 ? step.hint1 : step.hint2),
    };
});

/* =================== drill =================== */
const LB_DRILL = [
    { id: "fill", name: "Fill down", win: ["Ctrl", "D"], mac: ["Cmd", "D"], m: 82 },
    { id: "sum", name: "AutoSum", win: ["Alt", "="], mac: ["Cmd", "Shift", "T"], m: 38 },
    { id: "cur", name: "Currency format", win: ["Ctrl", "Shift", "$"], mac: ["Cmd", "Shift", "$"], m: 26 },
    { id: "edit", name: "Edit the active cell", win: ["F2"], mac: ["Ctrl", "U"], m: 61 },
    { id: "filter", name: "Turn filters on or off", win: ["Ctrl", "Shift", "L"], mac: ["Cmd", "Shift", "F"], m: 18 },
    { id: "jump", name: "Jump to the last filled cell below", win: ["Ctrl", "↓"], mac: ["Cmd", "↓"], m: 90 },
    { id: "bold", name: "Bold", win: ["Ctrl", "B"], mac: ["Cmd", "B"], m: 95 },
    { id: "pct", name: "Percent format", win: ["Ctrl", "Shift", "%"], mac: ["Cmd", "Shift", "%"], m: 44 },
];
stepType("drill", ({ stage, coach, step, api }) => {
    const items = (step.items ? LB_DRILL.filter((x) => step.items.includes(x.id)) : LB_DRILL.slice(0, 5)).map((x) => ({ ...x, times: [], misses: 0, seen: 0 }));
    // weakest first; weaker items get more reps, interleaved
    const reps = (m) => (m < 40 ? 3 : m < 70 ? 2 : 1);
    const pool = [...items].sort((a, b) => a.m - b.m);
    const queue = [];
    const maxR = Math.max(...pool.map((x) => reps(x.m)));
    for (let k = 0; k < maxR; k++) pool.forEach((x) => { if (k < reps(x.m)) queue.push(x); });
    if (step.max) queue.splice(step.max);
    const total = queue.length;
    let done = 0, t0 = 0, wrongHere = 0, finished = false;
    coach.innerHTML = coachHTML({ kicker: "Shortcut drill", ...step }, `<div class="lb-dq"><div class="lb-cap">Queue, weakest first</div><div id="lb-dqlist"></div></div>`);
    stage.innerHTML = `<div class="lb-drill">
      <div class="lb-dbar"><div class="databar"><i id="lb-dprog" style="width:0"></i></div><span class="mono small" id="lb-dcount">0 / ${total}</span></div>
      <div class="lb-dcard" id="lb-dcard"></div>
      <div class="lb-dlast" id="lb-dlast"><span class="muted small">Keys you press appear here.</span></div>
      <div class="lb-dstats" id="lb-dstats"></div></div>`;
    const comboOf = (x) => (isMac() ? x.mac : x.win);
    const showKeys = (x) => x.seen === 0 || x.misses > 0 || x.m < 30;
    const renderQ = () => {
        const it = queue[0];
        $("#lb-dprog", stage).style.width = (done / (done + queue.length)) * 100 + "%";
        $("#lb-dcount", stage).textContent = `${done} / ${done + queue.length}`;
        $("#lb-dqlist", coach).innerHTML = items.slice().sort((a, b) => a.m - b.m).map((x) => { const left = queue.filter((q) => q === x).length; return `<div class="lb-dqi ${it === x ? "now" : ""} ${left ? "" : "done"}"><span>${x.name}</span><span class="lb-mbar" title="Mastery ${x.m}"><i style="width:${x.m}%"></i></span><span class="mono small muted">${left ? left + " left" : ic("check")}</span></div>`; }).join("");
        $("#lb-dstats", stage).innerHTML = `<table class="lb-dtab"><thead><tr><th>Shortcut</th><th>Reps</th><th>Misses</th><th>Best</th><th>Average</th></tr></thead><tbody>${items.filter((x) => x.times.length || x.misses).map((x) => { const avg = x.times.length ? x.times.reduce((a, b) => a + b, 0) / x.times.length : 0; return `<tr><td>${x.name}</td><td class="mono">${x.times.length}</td><td class="mono">${x.misses}</td><td class="mono">${x.times.length ? Math.min(...x.times).toFixed(2) + "s" : ""}</td><td><span class="lb-tbar ${avg > 2.5 ? "slow" : ""}"><i style="width:${Math.min(100, avg * 25)}%"></i></span><span class="mono small">${avg ? avg.toFixed(2) + "s" : ""}</span></td></tr>`; }).join("") || `<tr><td colspan="5" class="muted small">Timings appear after your first answer.</td></tr>`}</tbody></table>`;
        if (!it) return;
        $("#lb-dcard", stage).innerHTML = `<div class="lb-dn mono">${done + 1}</div><div class="lb-dq-t">${it.name}</div><div class="lb-dk">${showKeys(it) ? LB.showCombo(comboOf(it)) : `<span class="muted">Press the shortcut from memory</span>`}</div>${wrongHere ? `<div class="lb-dmiss">${ic("rotate-ccw")} This one comes back later in the queue.</div>` : ""}`;
        t0 = performance.now();
    };
    const off = LB.keyListener(stage, (e) => {
        if (finished || !queue.length) return;
        const got = LB.pressed(e);
        if (!got) return;
        if (got.mods.length || /^F\d/.test(got.key) || got.key.length === 1) e.preventDefault();
        if (!got.mods.length && got.key.length === 1) return; // plain letters are ignored
        e.stopPropagation();
        const it = queue[0];
        const secs = (performance.now() - t0) / 1000;
        $("#lb-dlast", stage).innerHTML = `<span class="muted small">You pressed</span> ${combo(LB.label(got).split("+"))}`;
        if (LB.matchCombo(comboOf(it), got)) {
            it.times.push(secs); it.seen++;
            it.m = Math.min(100, it.m + (secs < 1.5 ? 8 : secs < 3 ? 4 : 1));
            queue.shift(); done++; wrongHere = 0;
            if (secs > 3 && !it.requeued) { it.requeued = true; queue.push(it); }
            $("#lb-dlast", stage).classList.add("ok"); setTimeout(() => $("#lb-dlast", stage) && $("#lb-dlast", stage).classList.remove("ok"), 250);
            if (!queue.length) { finished = true; renderQ(); const avg = items.flatMap((x) => x.times).reduce((a, b, _, arr) => a + b / arr.length, 0); if (avg < 2) api.bonus("Average under 2 seconds", 5); api.pass(`<b>Drill done: ${done} reps, ${avg.toFixed(2)}s average.</b> <span>${items.filter((x) => x.misses).length ? "Missed shortcuts move up in tomorrow's queue." : "No misses. These move further apart in review."}</span>`); return; }
            renderQ();
        } else {
            it.misses++; it.seen++; wrongHere++;
            it.m = Math.max(0, it.m - 6);
            if (wrongHere === 1 && !it.requeued2) { it.requeued2 = true; queue.splice(Math.min(3, queue.length), 0, it); }
            api.note(`${ic("circle-x")}<div><b>You pressed ${LB.label(got)}.</b> <span>${it.name} is ${comboOf(it).join("+")}. Try it now.</span></div>`);
            renderQ();
        }
    });
    renderQ();
    return { layout: "split", idle: `Press each shortcut on your keyboard. ${isMac() ? "Mac" : "Windows"} keys are shown; switch in the top bar.`, hideCheck: "Skip", onCheck() { if (queue.length) { queue.push(queue.shift()); renderQ(); } }, destroy: off, quiet: false };
});

/* =================== run =================== */
stepType("run", ({ stage, coach, step, api }) => {
    const regions = ["North", "South", "East", "West"], reps = ["Ana", "Ben", "Chen", "Dee", "Eli"];
    const data = { A1: "Region", B1: "Rep", C1: "Units", D1: "Price", E1: "Revenue" };
    const N = step.rows || 24;
    for (let r = 2; r <= N + 1; r++) { data["A" + r] = regions[(r * 7) % 4]; data["B" + r] = reps[(r * 3) % 5]; data["C" + r] = 10 + ((r * 37) % 80); data["D" + r] = [12, 18, 24, 30][r % 4]; }
    data.E2 = "=C2*D2";
    const last = N + 1;
    const mod = isMac() ? "Cmd" : "Ctrl";
    const T = [
        { q: "Jump to the last row of the data.", k: [mod, "↓"], ok: (g) => g.activeAddr === "A" + last && g.rect.r1 === g.rect.r2 },
        { q: "Go back to A1.", k: isMac() ? [mod, "↑", "then", mod, "←"] : ["Ctrl", "Home"], ok: (g) => g.activeAddr === "A1" && g.rect.r1 === g.rect.r2 && g.rect.c1 === g.rect.c2 },
        { q: `Select E2 down to E${last}.`, k: ["Shift", mod, "↓"], ok: (g) => { const R = g.rect; return R.c1 === 4 && R.c2 === 4 && R.r1 === 1 && R.r2 === last - 1; } },
        { q: "Fill the Revenue formula down.", k: [mod, "D"], ok: (g) => { for (let r = 3; r <= last; r++) if (!g.sheet.isFormula("E" + r)) return false; return true; } },
        { q: "Format the selection as currency.", k: [mod, "Shift", "$"], ok: (g) => { for (let r = 2; r <= last; r++) if ((g.sheet.fmt["E" + r] || {}).num !== "cur") return false; return true; } },
        { q: "Select the whole table.", k: [mod, "A"], ok: (g) => { const R = g.rect; return R.r1 === 0 && R.c1 === 0 && R.r2 === last - 1 && R.c2 === 4; } },
        { q: "Bold the header row.", k: [mod, "↑", "then", "Shift", "Space", "then", mod, "B"], ok: (g) => ["A1", "B1", "C1", "D1", "E1"].every((a) => (g.sheet.fmt[a] || {}).bold) },
    ];
    const pb = step.pb || [2.1, 3.4, 3.0, 1.8, 2.6, 4.2, 3.9];
    const pbTotal = pb.reduce((a, b) => a + b, 0);
    let i = 0, t0 = 0, last0 = 0, splits = [], mouse = false, tick = null, done = false;
    coach.innerHTML = coachHTML({ kicker: "Task run", ...step }, `<div class="lb-runlist" id="lb-runlist"></div><div class="lb-runpb"><span class="muted small">Personal best</span><b class="mono">${pbTotal.toFixed(1)}s</b></div>`);
    stage.innerHTML = `<div class="lb-runhead"><div class="lb-runq" id="lb-runq"></div><div class="lb-runt mono" id="lb-runt">0.0</div><span class="chip good" id="lb-mouse">${ic("mouse-pointer-2")} Mouse-free</span></div><div class="lb-rungrid"></div>`;
    const g = LB.makeGrid($(".lb-rungrid", stage), { rows: last, cols: 5, data, widths: { 0: 90, 1: 80, 2: 70, 3: 70, 4: 110 }, hdr: ["A1", "B1", "C1", "D1", "E1"], fmt: Object.fromEntries(Array.from({ length: N }, (_, k) => ["D" + (k + 2), { num: "cur" }])), start: [0, 0] });
    const paint = () => {
        $("#lb-runlist", coach).innerHTML = T.map((t, k) => { const s = splits[k], d = s !== undefined ? s - pb[k] : null; return `<div class="lb-rt ${k === i && !done ? "now" : ""} ${s !== undefined ? "done" : ""}"><span class="mono muted">${k + 1}</span><span>${t.q}</span><span class="mono small ${d === null ? "" : d <= 0 ? "lb-fast" : "lb-slow"}">${s !== undefined ? s.toFixed(1) + "s" : ""}${d !== null ? ` <i>${d <= 0 ? "" : "+"}${d.toFixed(1)}</i>` : ""}</span></div>`; }).join("");
        if (!done) $("#lb-runq", stage).innerHTML = `<span class="mono muted">${i + 1}/${T.length}</span><b>${T[i].q}</b><span class="lb-runk">${t0 ? "" : "Timer starts on your first key."}</span>`;
    };
    const finish = () => {
        done = true; clearInterval(tick);
        const tot = splits.reduce((a, b) => a + b, 0);
        $("#lb-runt", stage).textContent = tot.toFixed(1);
        $("#lb-runq", stage).innerHTML = `<b>${tot < pbTotal ? "New personal best" : "Run complete"}: ${tot.toFixed(1)}s</b><span class="lb-runk">${tot < pbTotal ? `${(pbTotal - tot).toFixed(1)}s faster than before.` : `${(tot - pbTotal).toFixed(1)}s off your best.`}</span>`;
        if (!mouse) api.bonus("Mouse-free run", 5);
        if (tot < pbTotal) api.bonus("Personal best", 5);
        paint();
        api.pass(`<b>${T.length} tasks in ${tot.toFixed(1)}s${mouse ? "" : ", mouse-free"}.</b> <span>Your slowest split was task ${splits.indexOf(Math.max(...splits)) + 1}. It goes into tomorrow's drill.</span>`);
    };
    g.body.addEventListener("keydown", () => { if (!t0 && !done) { t0 = last0 = performance.now(); tick = setInterval(() => { if (!document.body.contains(stage)) return clearInterval(tick); $("#lb-runt", stage).textContent = ((performance.now() - t0) / 1000).toFixed(1); }, 100); paint(); } }, true);
    g.table.addEventListener("mousedown", () => { if (!mouse && !done) { mouse = true; const m = $("#lb-mouse", stage); m.className = "chip bad"; m.innerHTML = `${ic("mouse-pointer-2")} Mouse used`; } });
    const test = () => {
        if (done || !t0) return;
        while (i < T.length && T[i].ok(g)) { const now = performance.now(); splits[i] = (now - last0) / 1000; last0 = now; i++; }
        if (i >= T.length) finish(); else paint();
    };
    g.on(() => setTimeout(test, 0));
    paint();
    return { layout: "split", idle: "Use the keyboard. Each task ticks off as soon as the sheet matches.", hideCheck: "Restart run", onCheck() { api.next && go(state.screen, state.params); }, hint: () => `<b>${T[i].q}</b> ${T[i].k.join("+").split("+then+").map((x) => combo(x.split("+"))).join(" then ")}`, destroy: () => clearInterval(tick) };
});

/* =================== recall =================== */
const LB_CARDS = [
    { kind: "flip", tag: "Function", front: "Which function returns the position of a value in a range?", back: "<code>MATCH</code>. <code>=MATCH(\"Dee\",B2:B9,0)</code> returns 4 when Dee is the fourth name. The 0 asks for an exact match.", ivl: 3 },
    { kind: "keys", tag: "Shortcut", front: "Fill down", win: ["Ctrl", "D"], mac: ["Cmd", "D"], ivl: 8 },
    { kind: "type", tag: "Formula", front: "What does <code>=LEFT(\"INV-2041\", 3)</code> return?", answer: "INV", back: "LEFT takes characters from the start: <code>INV</code>.", ivl: 0 },
    { kind: "flip", tag: "Concept", front: "You fill <code>=$B2*C$1</code> to the right. Which part stays the same?", back: "<code>$B</code>: the column is locked, so it keeps reading column B. <code>C$1</code> moves to D$1, E$1 and so on.", ivl: 1 },
    { kind: "keys", tag: "Shortcut", front: "AutoSum", win: ["Alt", "="], mac: ["Cmd", "Shift", "T"], ivl: 2 },
    { kind: "type", tag: "Error", front: "Which error do you get when a lookup can't find its value?", answer: "#N/A", back: "<code>#N/A</code>, not available. Wrap the lookup in IFNA to show a friendlier result.", ivl: 5 },
];
stepType("recall", ({ stage, coach, step, api }) => {
    const deck = (step.cards || LB_CARDS).map((c, i) => ({ ...c, i, out: null }));
    const queue = [...deck];
    let flipped = false, auto = null;
    const fmtI = (d) => (d < 1 ? (d * 24 * 60 < 60 ? Math.round(d * 1440) + " min" : Math.round(d * 24) + " h") : d < 30 ? Math.round(d) + (Math.round(d) === 1 ? " day" : " days") : Math.round(d / 30) + " mo");
    const next = (c) => { const v = c.ivl || 0; return [10 / 1440, Math.max(1, v * 1.2), v ? v * 2.5 : 1, v ? v * 3.5 : 4]; };
    coach.innerHTML = coachHTML({ kicker: "Review", ...step }, `<div class="lb-rq"><div class="lb-cap">Due today</div><div id="lb-rlist"></div></div>`);
    stage.innerHTML = `<div class="lb-recall"><div class="lb-rcount mono small" id="lb-rcount"></div><div class="lb-card" id="lb-card"></div><div class="lb-rate" id="lb-rate"></div></div>`;
    const side = () => {
        $("#lb-rlist", coach).innerHTML = deck.map((c) => `<div class="lb-rli ${queue[0] === c ? "now" : ""} ${c.out && !queue.includes(c) ? "done" : ""}"><span class="chip">${c.tag}</span><span class="small">${c.kind === "keys" ? c.front : c.front.replace(/<[^>]+>/g, "").slice(0, 46) + (c.front.length > 46 ? "…" : "")}</span><span class="mono small muted">${c.out && !queue.includes(c) ? fmtI(c.out) : ""}</span></div>`).join("");
        $("#lb-rcount", stage).textContent = `${deck.length - queue.length} of ${deck.length} done`;
    };
    const draw = () => {
        side();
        const c = queue[0];
        if (!c) return;
        flipped = false; auto = null;
        const body = c.kind === "keys" ? `<div class="lb-cq">Press the shortcut for</div><div class="lb-cf">${c.front}</div><div class="lb-cin muted">Waiting for keys</div>`
            : c.kind === "type" ? `<div class="lb-cq">${c.front}</div><input class="lb-ctype mono" placeholder="Type your answer and press Enter" data-autofocus>`
            : `<div class="lb-cq">${c.front}</div><div class="muted small lb-chint">Answer in your head, then press Space to flip.</div>`;
        $("#lb-card", stage).innerHTML = `<div class="lb-ctag"><span class="chip">${c.tag}</span><span class="muted small">${c.ivl ? `Last seen ${fmtI(c.ivl)} ago` : "New card"}</span></div>${body}<div class="lb-back" hidden></div>`;
        $("#lb-rate", stage).innerHTML = c.kind === "flip" ? `<button class="btn big" id="lb-flip">Show answer <span class="kbd">Space</span></button>` : "";
        const inp = $(".lb-ctype", stage);
        if (inp) { setTimeout(() => inp.focus(), 30); inp.onkeydown = (e) => { if (e.key === "Enter" && inp.value.trim()) { e.preventDefault(); e.stopPropagation(); auto = inp.value.trim().toUpperCase() === c.answer.toUpperCase(); flip(); } }; }
        const fb = $("#lb-flip", stage); if (fb) fb.onclick = flip;
    };
    const flip = () => {
        const c = queue[0];
        flipped = true;
        const b = $(".lb-back", stage);
        b.hidden = false;
        const verdict = auto === null ? "" : auto ? `<div class="lb-ok">${ic("circle-check")} Correct</div>` : `<div class="lb-no">${ic("circle-x")} Not quite</div>`;
        b.innerHTML = verdict + (c.kind === "keys" ? `<div>${LB.showCombo(isMac() ? c.mac : c.win)}</div>` : `<div>${c.back}</div>`);
        const iv = next(c);
        const allowed = auto === false ? [0] : auto === true ? [1, 2, 3] : [0, 1, 2, 3];
        $("#lb-rate", stage).innerHTML = ["Again", "Hard", "Good", "Easy"].map((l, k) => `<button class="btn lb-r${k} ${k === 2 && allowed.includes(2) ? "primary" : ""}" data-rate="${k}" ${allowed.includes(k) ? "" : "disabled"}><b>${l}</b><span class="mono small">${fmtI(iv[k])}</span><span class="kbd">${k + 1}</span></button>`).join("");
    };
    const rate = (k) => {
        const c = queue[0];
        if (!flipped || !c) return;
        const iv = next(c);
        if (auto === false && k !== 0) return;
        if (auto === true && k === 0) return;
        c.out = iv[k];
        queue.shift();
        if (k === 0) { c.ivl = 0; queue.splice(Math.min(2, queue.length), 0, c); }
        if (!queue.length) { side(); $("#lb-card", stage).innerHTML = `<div class="lb-cq">Deck done.</div><table class="lb-dtab">${deck.map((d) => `<tr><td><span class="chip">${d.tag}</span></td><td class="small">${d.kind === "keys" ? d.front : d.front.replace(/<[^>]+>/g, "")}</td><td class="mono small">Next in ${fmtI(d.out)}</td></tr>`).join("")}</table>`; $("#lb-rate", stage).innerHTML = ""; api.pass(`<b>${deck.length} cards reviewed.</b> <span>The next one is due in ${fmtI(Math.min(...deck.map((d) => d.out)))}.</span>`); return; }
        draw();
    };
    stage.addEventListener("click", (e) => { const r = e.target.closest("[data-rate]"); if (r && !r.disabled) rate(+r.dataset.rate); });
    const off = LB.keyListener(stage, (e) => {
        const c = queue[0];
        if (!c) return;
        if (e.target.closest && e.target.closest(".lb-ctype")) return;
        if (c.kind === "keys" && !flipped) {
            const got = LB.pressed(e);
            if (!got || (!got.mods.length && got.key.length === 1)) return;
            e.preventDefault(); e.stopPropagation();
            auto = LB.matchCombo(isMac() ? c.mac : c.win, got);
            $(".lb-cin", stage).innerHTML = combo(LB.label(got).split("+"));
            flip();
            return;
        }
        if (e.code === "Space" && !flipped && c.kind === "flip") { e.preventDefault(); flip(); return; }
        if (flipped && /^[1-4]$/.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); rate(+e.key - 1); }
    });
    draw();
    return { layout: "split", idle: "Space flips a card. Keys 1 to 4 rate it.", hideCheck: "Skip card", onCheck() { if (queue.length > 1) { queue.push(queue.shift()); draw(); } }, destroy: off };
});

/* =================== exam-task =================== */
stepType("exam-task", ({ stage, coach, step, api }) => {
    coach.innerHTML = `<div class="kicker">${step.kicker || "Exam task"}</div><h2>${step.title}</h2><div class="lb-objective">${ic("target")}<span>${step.objective}</span></div><div class="task lb-etask">${step.task}</div><div class="muted small">Any method counts: the ribbon, a shortcut or a formula. Only the result is checked.</div>`;
    stage.innerHTML = `<div class="lb-rib"></div><div class="lb-eg"></div><div class="lb-echart"></div>`;
    const g = LB.makeGrid($(".lb-eg", stage), { rows: step.rows || 11, cols: step.cols || 6, data: step.data || LB_ORDERS, widths: step.widths || { 0: 86, 1: 76, 2: 70, 3: 90, 4: 70, 5: 80 }, locked: step.locked || LB_ORDERS_LOCK, hdr: step.hdr || ["A1", "B1", "C1", "D1", "E1"], fmt: step.fmt, start: step.start || [1, 3] });
    const chartBox = $(".lb-echart", stage);
    g.lb.onPaint = () => { const c = g.lb.chart; chartBox.innerHTML = c ? `<div class="card"><div class="lb-cap">Chart of ${c.range}</div>${LB.chartSVG({ type: c.type, ...LB.seriesFrom(g.sheet, c.range) }, 440, 200)}</div>` : ""; };
    g.render();
    LB.ribbon($(".lb-rib", stage), g, { tabs: step.tabs });
    g.on((ev) => { if (ev.type === "change") api.changed(); });
    return {
        idle: "Do the task in the sheet. It's checked as soon as the result matches.",
        check: () => { const r = LB.check(g, step.check); if (!r.ok && r.cell) g.mark(r.cell, "wrong"); else g.clearMarks(); return r.ok ? { ok: true, msg: r.msg } : r; },
        hint: (n) => (n === 1 ? step.hint1 || "Read the task again: which cells, and what should they show?" : step.hint2 || step.hint1),
    };
});

/* =================== checkpoint intro =================== */
stepType("checkpoint-intro", ({ stage, step, api }) => {
    LB.cur = api;
    const head = api.el.querySelector(".lhead");
    if (head && !head.querySelector(".lb-clock")) {
        const chip = document.createElement("span");
        chip.className = "chip lb-clock mono";
        head.insertBefore(chip, head.lastElementChild);
        let left = step.minutes * 60;
        const t = setInterval(() => {
            if (!document.body.contains(chip)) return clearInterval(t);
            left = Math.max(0, left - 1);
            chip.innerHTML = `${ic("timer")} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
            chip.classList.toggle("bad", left < 60);
        }, 1000);
        chip.innerHTML = `${ic("timer")} ${step.minutes}:00`;
    }
    stage.innerHTML = `<div class="lb-cpi card">
      <div class="lb-cpi-h">${ic("castle")}<div><div class="muted small mono">${step.where}</div><h2>${step.title}</h2></div></div>
      <p>${step.text}</p>
      <div class="lb-cpi-grid">${step.rules.map((r) => `<div><b>${r[0]}</b><span class="muted small">${r[1]}</span></div>`).join("")}</div>
      <div class="lb-cpi-mix">${step.mix.map((m) => `<span class="chip">${ic(m[1])}${m[0]}</span>`).join("")}</div></div>`;
    return { noCheck: true, layout: "center", idle: "The clock is running. Continue to the first task." };
});

/* =================== lesson types =================== */
const LB_FORMAT_DATA = { A1: "Product", B1: "Units", C1: "Price", D1: "Revenue", E1: "Share", A2: "Laptops", B2: 42, C2: 1100, D2: 46200, E2: 0.62, A3: "Monitors", B3: 75, C3: 240, D3: 18000, E3: 0.24, A4: "Docks", B4: 64, C4: 160, D4: 10240, E4: 0.14, A5: "Total", B5: 181, D5: 74440, E5: 1 };
const LB_FMT_TARGET = Object.assign({}, ...["A1", "B1", "C1", "D1", "E1"].map((a) => ({ [a]: { bold: true, cls: "lb-bb" } })), ...[2, 3, 4, 5].map((r) => ({ ["C" + r]: { num: "cur" }, ["D" + r]: { num: "cur" }, ["E" + r]: { num: "pct" } })), { A5: { bold: true }, B5: { bold: true }, D5: { bold: true, num: "cur" }, E5: { bold: true, num: "pct" } });

lessonType({
    id: "format", label: "Format to match", icon: "paintbrush", family: "apply", xp: 20, mobile: "Viewing only. Formatting needs a selection and a toolbar, which works poorly on a phone.",
    desc: "A finished target sits next to your sheet. Make yours match using formats, borders and highlight rules.",
    how: "Two sheets side by side. Every cell is compared on number format, bold, border, fill and highlight. Show differences paints mismatches red.",
    checks: "Cell properties, not the method. Ribbon, shortcut or Format Cells all count.",
    used: ["Formatting world", "Tables world", "MO-200 practice"],
    demo: () => ({ title: "Make it presentable", where: "Formatting, lesson 3", xp: 20, after: { title: "Formatted", text: "Currency, percent, bold headers and a total row. Conditional formatting is next.", skills: [["Number formats", 48, 66], ["Borders and styles", 30, 52]], review: ["Currency format shortcut", "Percent format shortcut"] }, steps: [
        { type: "format", title: "Match the report", task: "Format <code>A1:E5</code> so it matches the target: bold headers with a bottom border, prices and revenue as currency, share as a percentage, and a bold total row.", data: LB_FORMAT_DATA, compare: "A1:E5", target: LB_FMT_TARGET, hdr: [], cols: 5, rows: 6, widths: { 0: 96 }, keys: [["Currency", K(["Ctrl", "Shift", "$"], ["Cmd", "Shift", "$"])], ["Percent", K(["Ctrl", "Shift", "%"], ["Cmd", "Shift", "%"])], ["Bold", K(["Ctrl", "B"], ["Cmd", "B"])]], done: "<b>Matches the target.</b> <span>Same numbers as before, now readable at a glance.</span>" },
        { type: "format", title: "Highlight large orders", task: "Highlight every revenue value over <b>$15,000</b> in <code>D2:D4</code> with a rule, so it updates when the numbers change.", data: LB_FORMAT_DATA, compare: "D2:D4", start: LB_FMT_TARGET, target: LB_FMT_TARGET, targetRules: [{ range: "D2:D4", op: ">", v: 15000 }], cols: 5, rows: 6, widths: { 0: 96 }, cfDefault: 15000, concept: "A conditional format is a rule, not a colour. Change D3 to $12,000 and the highlight would move on its own.", done: "<b>D2 and D3 are highlighted by a rule.</b> <span>D4 stays plain because $10,240 is under the threshold.</span>" },
    ] }),
});

lessonType({
    id: "clean", label: "Clean the data", icon: "eraser", family: "apply", xp: 25, mobile: "Flash Fill steps work on a phone with the formula keypad; formula cleaning is desktop only.",
    desc: "Messy imported data with stray spaces, odd capitals, text that looks like numbers and joined fields. Turn it into something you can analyse.",
    how: "A source column and an empty clean column. Type one example and Flash Fill suggests the rest, or write a formula and fill it down.",
    checks: "The clean column's values, including type: a number stored as text fails even when it looks right.",
    used: ["Data tools world", "Power Query world, as a lead-in", "Cases"],
    demo: () => ({ title: "Tidy the export", where: "Data tools, lesson 2", xp: 25, after: { title: "Clean", text: "Names, cities and amounts are ready for a PivotTable.", skills: [["Flash Fill", 20, 58], ["Text functions", 44, 51]], review: ["Flash Fill shortcut", "TRIM and PROPER"] }, steps: [
        { type: "clean", title: "Fix the names", task: "Column A came from a web form. Put each name in <code>B</code> with normal capitals and no extra spaces.", src: "A", dst: "B", dstCol: 1, problems: "leading and trailing spaces, and random capitals", formula: "=PROPER(TRIM(A2))", data: { A1: "Name (raw)", B1: "Name", A2: "  ada LOVELACE", A3: "grace hopper ", A4: "ALAN   turing", A5: " katherine johnson", A6: "Edsger DIJKSTRA  " }, hdr: ["A1", "B1"], expected: ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson", "Edsger Dijkstra"], cols: 2, done: "<b>Five clean names.</b> <span>Flash Fill learned the pattern from your first one.</span>" },
        { type: "clean", title: "Split out the city", task: "Column A holds <code>City, Country</code>. Put just the city in <code>B</code>.", src: "A", dst: "B", dstCol: 1, problems: "two fields joined by a comma", formula: "=TEXTBEFORE(A2,\",\")", data: { A1: "Location", B1: "City", A2: "Lisbon, Portugal", A3: "Osaka, Japan", A4: "Toronto, Canada", A5: "Nairobi, Kenya", A6: "Lima, Peru" }, hdr: ["A1", "B1"], expected: ["Lisbon", "Osaka", "Toronto", "Nairobi", "Lima"], cols: 2, done: "<b>Cities split out.</b> <span>TEXTBEFORE does the same thing as a formula, and updates when new rows arrive.</span>" },
        { type: "clean", title: "Make the amounts numbers", task: "The amounts in <code>A</code> are text with currency symbols and labels. Put the plain number in <code>B</code> so it can be summed.", src: "A", dst: "B", dstCol: 1, problems: "dollar signs, commas and the word USD stop Excel reading them as numbers", data: { A1: "Amount (raw)", B1: "Amount", A2: "$1,200", A3: "85 USD", A4: "$  430", A5: "2,050.50", A6: "USD 99" }, hdr: ["A1", "B1"], expected: [1200, 85, 430, 2050.5, 99], cols: 2, done: "<b>Real numbers now.</b> <span>Select B2:B6 and the status bar shows a sum of 3,864.50.</span>" },
    ] }),
});

lessonType({
    id: "chart", label: "Chart it", icon: "chart-column", family: "apply", xp: 20, mobile: "Picking a chart works well on a phone. Building one needs a desktop.",
    desc: "Choose the chart that answers the question, then select the right range so the axis and series come out correctly.",
    how: "Two kinds of step: pick a chart from five with a reason for each wrong choice, then select data and insert a live chart.",
    checks: "Chart type and source range. Labels and header must be included so the series is named.",
    used: ["Charts world", "Dashboards", "MO-200 practice"],
    demo: () => {
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const data = { A1: "Month", B1: "Revenue", C1: "Orders" };
        months.forEach((m, i) => { data["A" + (i + 2)] = m; data["B" + (i + 2)] = 18000 + i * 1400 + (i % 3) * 2200 - (i === 7 ? 6000 : 0); data["C" + (i + 2)] = 210 + i * 9; });
        const fmt = Object.fromEntries(months.map((_, i) => ["B" + (i + 2), { num: "cur" }]));
        return { title: "Show the trend", where: "Charts, lesson 1", xp: 20, after: { title: "Charted", text: "A line for change over time, built from a range that includes its labels.", skills: [["Choosing charts", 35, 60]] }, steps: [
            { type: "chart", mode: "pick", title: "Pick the chart", task: "Your manager asks how revenue moved through the year. Which chart answers that best?", question: "How did monthly revenue change from January to December?", preview: `<table class="lb-mini"><tr><th>Month</th><th>Revenue</th></tr><tr><td>Jan</td><td>$18,000</td></tr><tr><td>Feb</td><td>$21,600</td></tr><tr><td>…</td><td>…</td></tr><tr><td>Dec</td><td>$37,800</td></tr></table>`, answer: "line", why: "<b>Line.</b> <span>Twelve points in order over time read best as one continuous line. The August dip stands out.</span>", wrong: { column: "<b>Columns work, but twelve bars make the trend harder to follow.</b> <span>The question is about change over time.</span>", pie: "<b>A pie shows parts of one total.</b> <span>Months aren't shares of anything here.</span>", scatter: "<b>Scatter compares two numbers.</b> <span>Months are a sequence, not a measurement.</span>", bar: "<b>Horizontal bars suit ranked categories with long names.</b> <span>Time reads left to right.</span>" }, hintText: "The question says \"change\" and \"from January to December\". That's time." },
            { type: "chart", mode: "build", title: "Build it", task: "Select the months and revenue, including the header, and insert a line chart.", data, fmt, hdr: ["A1", "B1", "C1"], rows: 14, cols: 3, chartType: "column", answerType: "line", typeWhy: "You picked a line chart in the last step. Switch the chart type to Line.", accept: ["A1:B13", "A2:B13"], done: "<b>Line chart of A1:B13.</b> <span>The header names the series and column A labels the axis.</span>", keys: [["Select the region", K(["Ctrl", "A"], ["Cmd", "A"])], ["Extend the selection", combo(["Shift", "→"])], ["Insert default chart", K(["Alt", "F1"], ["Fn", "Option", "F1"])]] },
        ] };
    },
});

lessonType({
    id: "pivot", label: "Pivot it", icon: "table-2", family: "apply", xp: 30, mobile: "No. PivotTable building needs drag and drop across a wide layout.",
    desc: "Drag fields into rows, columns, values and filters until the table answers a business question, then read the answer off it.",
    how: "A field list, four areas and a live PivotTable. Fields can be dragged or placed with R, C, V and F. The answer is picked from options.",
    checks: "The pivot must contain the needed value and dimensions, and the picked answer must be right. A lucky guess with the wrong table fails.",
    used: ["PivotTables world", "Cases", "Data analysis course"],
    demo: () => ({ title: "Summarise with a PivotTable", where: "PivotTables, lesson 2", xp: 30, after: { title: "Summarised", text: "One PivotTable answered both questions. Grouping and Show Values As are next.", skills: [["PivotTable layout", 22, 55]] }, steps: [
        { type: "pivot", title: "Best region for laptops", task: "Build a PivotTable that answers the question on the right, then pick the answer it shows.", concept: "Rows and Columns split the data into groups. Values adds up a number for each group. Filters remove rows before anything is added.", question: "Which region earned the most from laptops?", options: ["North", "South", "East", "West"], answer: "East", needs: { value: "Revenue", dims: ["Region", "Product"], dimWhy: { Region: "The question compares regions. Put Region in Rows.", Product: "You need laptops on their own. Put Product in Columns." } }, hint1: "You need revenue, split by region and by product.", hint2: "Rows: Region. Columns: Product. Values: Revenue.", done: "<b>East, with the most laptop revenue.</b> <span>Read down the Laptops column; the shaded cell is the largest.</span>" },
        { type: "pivot", title: "Second quarter units", task: "Change the PivotTable so it only counts the second quarter, then read off the answer.", question: "Which product sold the most units in Q2?", options: ["Laptops", "Monitors", "Docks"], answer: (() => { const t = {}; LB_SALES.filter((x) => x.Quarter === "Q2").forEach((x) => (t[x.Product] = (t[x.Product] || 0) + x.Units)); return Object.entries(t).sort((a, b) => b[1] - a[1])[0][0]; })(), needs: { value: "Units", dims: ["Product"], quarter: "Q2", dimWhy: { Product: "The question compares products. Put Product in Rows." } }, hint1: "Filter to Q2 first, then total units by product.", hint2: "Filters: Quarter set to Q2. Rows: Product. Values: Units.", done: "<b>Right.</b> <span>The filter removed Q1 rows before summing.</span>" },
    ] }),
});

lessonType({
    id: "drill", label: "Shortcut drill", icon: "keyboard", family: "drill", xp: 15, mobile: "No. Drills capture a physical keyboard. Phones get recall cards instead.",
    desc: "Real key presses, weakest shortcuts first. Misses come back sooner, slow answers come back at the end.",
    how: "One prompt at a time. Keys are shown the first time and after a miss, then hidden so you recall them. Each answer is timed.",
    checks: "The exact combination for your platform, captured from the keyboard.",
    used: ["Shortcuts track", "Daily review", "Before task runs"],
    demo: () => ({ title: "Formatting and formulas", where: "Shortcuts, drill 4", xp: 15, after: { title: "Drill complete", text: "Timings feed your shortcut mastery. Slow ones come back first tomorrow.", skills: [["Formatting shortcuts", 31, 47]] }, steps: [{ type: "drill", title: "Today's drill", task: "Press each shortcut as it appears. Your weakest ones come first and repeat more.", items: ["fill", "sum", "cur", "edit", "filter"] }] }),
});

lessonType({
    id: "run", label: "Task run", icon: "timer", family: "drill", xp: 20, mobile: "No.",
    desc: "A timed sequence of real tasks in one sheet: jump, select, fill and format. Splits against your personal best.",
    how: "The timer starts on the first key. Each task ticks off when the sheet matches. Touching the mouse removes the mouse-free badge.",
    checks: "Sheet state after each task: selection, formulas, formats and totals.",
    used: ["Shortcuts track", "Practice hub", "Finance course warm-ups"],
    demo: () => ({ title: "Revenue table run", where: "Shortcuts, run 2", xp: 20, after: { title: "Run complete", text: "Splits are saved. Your slowest task becomes tomorrow's first drill item." }, steps: [{ type: "run", title: "Seven tasks", task: "Build the revenue column and format it without the mouse." }] }),
});

lessonType({
    id: "recall", label: "Recall cards", icon: "layers", family: "drill", xp: 10, mobile: "Yes. This is the main phone activity, with shortcut cards swapped for typed answers.",
    desc: "Spaced repetition of functions, shortcuts, concepts and errors you've already learned. Rate how well you knew each one.",
    how: "Flip cards are self-rated. Typed and shortcut cards are marked automatically, which limits the ratings you can pick.",
    checks: "Typed answers and key presses are matched; flip cards rely on your rating.",
    used: ["Review on the home page", "Mobile companion", "After every lesson"],
    demo: () => ({ title: "Review", where: "6 cards due", xp: 10, after: { title: "Review done", text: "Each card has a new due date based on your rating." }, steps: [{ type: "recall", title: "Due today", task: "Six cards from the last two weeks." }] }),
});

lessonType({
    id: "exam-task", label: "Exam task", icon: "clipboard-check", family: "prove", xp: 10, mobile: "No.",
    desc: "One instruction in the style of the Microsoft Office Specialist exam, checked on the result.",
    how: "An objective, an instruction and a sheet with a small ribbon. Any method counts.",
    checks: "Outcome checks: number formats, bold, formulas, fills, tables, frozen panes and charts.",
    used: ["MO-200 practice", "Checkpoints", "Mock exams"],
    demo: () => ({ title: "Exam practice", where: "MO-200, domain 2", xp: 20, after: { title: "Tasks done", text: "Both objectives are marked as practised in your MO-200 readiness." }, steps: [
        { type: "exam-task", title: "Task 1 of 2", objective: "2.2 Format cells and ranges", task: "Apply the <b>Currency</b> number format to cells <code>D2:D9</code>.", check: { kind: "fmt", range: "D2:D9", num: "cur" }, hint1: "Select D2 to D9, then use Currency on the Home tab.", hint2: `Select D2, press Shift+${isMac() ? "Cmd" : "Ctrl"}+↓, then ${isMac() ? "Cmd" : "Ctrl"}+Shift+$.`, start: [1, 3] },
        { type: "exam-task", title: "Task 2 of 2", objective: "4.1 Insert references", task: "In cell <code>D10</code>, use a function to total the amounts in <code>D2:D9</code>.", check: { kind: "formula", cell: "D10", fn: "SUM", expect: (S) => [2, 3, 4, 5, 6, 7, 8, 9].reduce((s, r) => s + S.value("D" + r), 0), wrong: "The total should cover D2 to D9." }, hint1: `Select D10 and press ${isMac() ? "Cmd+Shift+T" : "Alt+="}.`, start: [9, 3] },
    ] }),
});

/* composed */
const LB_CP = () => ({
    title: "Formulas checkpoint", where: "Formulas, end of world", xp: 60, exit: "lessontypes",
    after: {
        get title() { const s = LB.cur ? LB.cur.stats.firstTry.slice(1) : []; const pct = s.length ? Math.round((s.filter(Boolean).length / s.length) * 100) : 0; return pct >= 80 ? `Checkpoint passed: ${pct}%` : `Not passed yet: ${pct}%`; },
        get text() { const s = LB.cur ? LB.cur.stats.firstTry.slice(1) : []; const pct = s.length ? Math.round((s.filter(Boolean).length / s.length) * 100) : 0; return pct >= 80 ? "The Functions world is open. Every Formulas lesson is marked as practised." : "You need 80% of tasks right first time. Retry now with new numbers, or practise the tasks you missed first."; },
        skills: [["Relative and absolute references", 62, 74], ["Formula errors", 40, 55]],
        review: ["Any task you missed is added to review"],
    },
    steps: [
        { type: "checkpoint-intro", title: "Formulas checkpoint", where: "Formulas!Z1", minutes: 12, text: "Five tasks drawn from the whole Formulas world, with fresh numbers each attempt. Hints are off. Get 80% right on the first check to open Functions.", rules: [["12 minutes", "Unfinished tasks count as missed"], ["80% to pass", "Four of five, first check"], ["No hints", "Feedback still names the cell"], ["Retry any time", "New numbers each attempt, no XP lost"]], mix: [["Exam task", "clipboard-check"], ["Clean", "eraser"], ["Drill", "keyboard"], ["Recall", "layers"], ["Format", "paintbrush"]] },
        { type: "exam-task", title: "Total the orders", objective: "Formulas world, lesson 2", task: "In <code>D10</code>, total the amounts with a function.", check: { kind: "formula", cell: "D10", fn: "SUM", expect: (S) => [2, 3, 4, 5, 6, 7, 8, 9].reduce((s, r) => s + S.value("D" + r), 0) }, start: [9, 3] },
        { type: "exam-task", title: "Label each order", objective: "Formulas world, lesson 6", task: "In <code>E2:E9</code>, show <b>High</b> when the amount is over 500 and <b>Low</b> otherwise. Write it once and fill down.", check: { kind: "fill", range: "E2:E9", expect: (S, r) => (S.value("D" + r) > 500 ? "High" : "Low"), wrong: "Compare that row's amount with 500." }, start: [1, 4] },
        { type: "clean", title: "Fix the rep names", task: "Clean the names into <code>B</code>.", src: "A", dst: "B", dstCol: 1, problems: "spaces and capitals", formula: "=PROPER(TRIM(A2))", data: { A1: "Rep (raw)", B1: "Rep", A2: " ana SILVA", A3: "BEN okafor ", A4: "  chen wei" }, hdr: ["A1", "B1"], expected: ["Ana Silva", "Ben Okafor", "Chen Wei"], cols: 2 },
        { type: "drill", title: "Three shortcuts", task: "Press each once.", items: ["fill", "sum", "cur"], max: 3 },
        { type: "recall", title: "Two questions", task: "Recall, then rate.", cards: [LB_CARDS[3], LB_CARDS[5]] },
    ],
});
lessonType({
    id: "checkpoint", label: "Checkpoint", icon: "castle", family: "prove", xp: 60, mobile: "No.",
    desc: "The end of every world. Mixed tasks from all its lessons, timed, no hints, 80% to pass and open the next world.",
    how: "Starts with the rules and a clock in the header. Tasks reuse the world's lesson types with new numbers.",
    checks: "First-check accuracy across all tasks. The pass mark is 80%.",
    used: ["Last cell of each world on the path", "Placement test, in a shorter form"],
    demo: LB_CP,
});
lessonType({
    id: "project", label: "Project", icon: "folder-kanban", family: "prove", xp: 120, mobile: "No.", open: "project",
    desc: "A multi-sheet model built over several sittings: inputs, calculations, totals and a summary, checked milestone by milestone.",
    how: "A workbook with sheet tabs, a brief and a milestone list. Inputs on one sheet feed the others, so a wrong link shows up downstream.",
    checks: "Each milestone checks values and then changes an input to make sure the model follows it.",
    used: ["End of each course", "Financial modelling capstone", "Team assignments"],
    demo: () => ({ title: "Coffee cart plan, milestone 1", where: "Project, 1 of 5", xp: 20, exit: "project", after: { title: "Milestone done", text: "Open the full project to continue with the model sheet." }, steps: [
        { type: "exam-task", title: "Add the growth input", objective: "Milestone 1: Inputs", task: "In <code>B7</code>, enter a monthly growth rate of <b>3%</b> and format it as a percentage.", data: { A1: "Input", B1: "Value", A2: "Price per cup", B2: 4.5, A3: "Cups per day", B3: 120, A4: "Days open", B4: 26, A5: "Cost per cup", B5: 1.35, A6: "Rent per month", B6: 900, A7: "Monthly growth" }, locked: ["A1", "B1", "A2", "B2", "A3", "B3", "A4", "B4", "A5", "B5", "A6", "B6", "A7"], hdr: ["A1", "B1"], fmt: { B2: { num: "cur" }, B5: { num: "cur" }, B6: { num: "cur" } }, widths: { 0: 140, 1: 90 }, cols: 3, rows: 8, start: [6, 1], check: { kind: "fmt", range: "B7", num: "pct" }, hint1: "Type 3% or 0.03, then apply Percent." },
    ] }),
});
lessonType({
    id: "exam", label: "Mock exam", icon: "graduation-cap", family: "prove", xp: 150, mobile: "No.", open: "exam",
    desc: "A timed run of exam tasks across every MO-200 domain, scored out of 1000 with a pass line of 700.",
    how: "A task list, one shared workbook, a countdown, mark for review and a scored report by domain.",
    checks: "Each task is checked on outcome when you submit. Partial work on a task scores nothing.",
    used: ["MO-200 practice course", "Certificate readiness on the profile"],
    demo: () => ({ title: "Mock exam sampler", where: "MO-200, 2 tasks", xp: 20, exit: "exam", after: { title: "Sampler done", text: "The full mock exam has seven tasks and a 25-minute timer." }, steps: [
        { type: "exam-task", title: "Task 1 of 2", objective: "3.1 Create and format tables", task: "Format <code>A1:E9</code> as a table.", check: { kind: "table", range: "A1:E9" }, tabs: ["Format", "Home"], start: [0, 0], hint1: `Select A1, press ${isMac() ? "Cmd" : "Ctrl"}+A to select the region, then Format as table.` },
        { type: "exam-task", title: "Task 2 of 2", objective: "5.1 Create charts", task: "Insert a <b>column</b> chart of the amounts in <code>D1:D9</code>.", check: { kind: "chart", type: "column", range: "D1:D9", accept: ["D1:D9", "D2:D9"] }, tabs: ["Insert", "Home"], start: [0, 3], hint1: "Select D1 to D9, then Insert, Column chart." },
    ] }),
});

/* =================== project screen =================== */
function initProject(el) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const inputs = { A1: "Input", B1: "Value", A2: "Price per cup", B2: 4.5, A3: "Cups per day in January", B3: 120, A4: "Days open per month", B4: 26, A5: "Cost per cup", B5: 1.35, A6: "Rent per month", B6: 900, A7: "Monthly growth" };
    const model = { A1: "Month", B1: "Cups", C1: "Revenue", D1: "Costs", E1: "Profit", G1: "Linked input", H1: "Value", G2: "Price", G3: "Cups per day", G4: "Days open", G5: "Cost per cup", G6: "Rent", G7: "Growth", A8: "Total" };
    months.forEach((m, i) => (model["A" + (i + 2)] = m));
    const sheets = [
        { id: "Brief", kind: "brief" },
        { id: "Inputs", spec: { rows: 9, cols: 3, data: inputs, widths: { 0: 190, 1: 96 }, locked: Object.keys(inputs), hdr: ["A1", "B1"], fmt: { B2: { num: "cur" }, B5: { num: "cur" }, B6: { num: "cur" } }, start: [6, 1] } },
        { id: "Model", spec: { rows: 9, cols: 8, data: model, widths: { 0: 64, 1: 80, 2: 96, 3: 96, 4: 96, 5: 24, 6: 110, 7: 80 }, locked: [...Object.keys(model), "H2", "H3", "H4", "H5", "H6", "H7"], hdr: ["A1", "B1", "C1", "D1", "E1", "G1", "H1"], fmt: Object.assign({ A8: { bold: true } }, ...[2, 3, 4, 5, 6, 7, 8].map((r) => ({ ["C" + r]: { num: "cur" }, ["D" + r]: { num: "cur" }, ["E" + r]: { num: "cur" } })), { H2: { num: "cur", cls: "lb-link" }, H3: { cls: "lb-link" }, H4: { cls: "lb-link" }, H5: { num: "cur", cls: "lb-link" }, H6: { num: "cur", cls: "lb-link" }, H7: { num: "pct", cls: "lb-link" } }), start: [1, 1] } },
        { id: "Summary", kind: "summary" },
    ];
    el.innerHTML = `<div class="lb-proj">
      <aside class="lb-pside">
        <div class="lb-pback"><button class="btn ghost" data-go="lessontypes">${ic("arrow-left")}Lesson types</button></div>
        <div class="muted small mono">Project!A1</div><h2>Coffee cart plan</h2>
        <p class="muted small">A six-month plan for a coffee cart. The Inputs sheet feeds the Model; the Summary reads the Model. About 40 minutes, done in as many sittings as you like.</p>
        <div class="lb-pprog"><div class="databar"><i id="lb-pbar"></i></div><span class="mono small" id="lb-pcount"></span></div>
        <ol class="lb-mile" id="lb-mile"></ol>
      </aside>
      <section class="lb-pmain">
        <div class="lb-pbody" id="lb-pbody"></div>
        <div class="lb-ptabs" id="lb-ptabs"></div>
        <div class="lfoot" id="lb-pfoot"><div class="fb"><span class="muted">Milestones are checked as you work.</span></div><button class="btn" id="lb-phint">${ic("lightbulb")}Hint</button><button class="btn primary big" id="lb-pcheck">Check milestone</button></div>
      </section></div>`;
    const body = $("#lb-pbody", el);
    const grids = {};
    sheets.forEach((s) => {
        const d = document.createElement("div");
        d.className = "lb-psheet"; d.dataset.sheet = s.id;
        body.appendChild(d);
        if (s.spec) { d.innerHTML = `<div class="lb-pg"></div>`; grids[s.id] = LB.makeGrid($(".lb-pg", d), s.spec); }
    });
    const I = grids.Inputs, M = grids.Model;
    const link = () => { [["H2", "B2"], ["H3", "B3"], ["H4", "B4"], ["H5", "B5"], ["H6", "B6"], ["H7", "B7"]].forEach(([m, i]) => M.sheet.set(m, I.sheet.value(i) ?? "")); M.render(); };
    const near = (a, b) => typeof a === "number" && Math.abs(a - b) < 0.01;
    const exp = (S, g) => { const cups = [S.value("H3") * S.value("H4")]; for (let k = 1; k < 6; k++) cups.push(cups[k - 1] * (1 + (g ?? S.value("H7") ?? 0))); return cups; };
    const colOk = (S, col, f) => { for (let r = 2; r <= 7; r++) { if (!S.isFormula(col + r)) return col + r; if (!near(S.value(col + r), f(S, r))) return col + r; } return null; };
    const perturb = (fn) => { const c = new Engine.Sheet({}); c.raw = { ...M.sheet.raw }; c.fmt = M.sheet.fmt; c.set("H2", 6); c.set("H7", 0.1); c.set("H6", 1200); return fn(c); };
    const MS = [
        { t: "Add the growth input", sheet: "Inputs", brief: "On Inputs, enter a monthly growth rate of 3% in <code>B7</code> and format it as a percentage.", hint: "Type 3% in B7. If it shows 0.03, apply Percent.", test: () => (!near(I.sheet.value("B7"), 0.03) ? { ok: false, msg: `<b>Inputs!B7 shows ${fmtValue(I.sheet.value("B7")) || "nothing"}.</b> <span>Enter 3%.</span>` } : (I.sheet.fmt.B7 || {}).num !== "pct" ? { ok: false, msg: "<b>Inputs!B7 holds 0.03 but shows it as a decimal.</b> <span>Apply the Percent format.</span>" } : { ok: true, msg: "<b>Growth is set to 3%.</b> <span>It now appears in Model!H7.</span>" }) },
        { t: "Project cups per month", sheet: "Model", brief: "In <code>B2</code>, work out January cups from cups per day and days open. In <code>B3:B7</code>, grow each month by the growth rate. Use the linked inputs in column H.", hint: "B2: =H3*H4. B3: =B2*(1+$H$7), then fill down to B7.", test: () => { const S = M.sheet, e = exp(S); for (let r = 2; r <= 7; r++) { if (!S.isFormula("B" + r)) return { ok: false, msg: `<b>Model!B${r} has no formula.</b> <span>${r === 2 ? "Multiply cups per day by days open." : "Grow the month above by H7."}</span>` }; if (!near(S.value("B" + r), e[r - 2])) return { ok: false, msg: `<b>Model!B${r} shows ${fmtValue(S.value("B" + r))}, expected ${fmtValue(+e[r - 2].toFixed(2))}.</b> <span>${r > 3 && near(S.value("B3"), e[1]) ? "The growth reference slid when you filled down. Lock it with $H$7." : "Check the references."}</span>` }; } const p = perturb((c) => { const e2 = exp(c); return near(c.value("B7"), e2[5]); }); return p ? { ok: true, msg: `<b>June: ${fmtValue(+S.value("B7").toFixed(0))} cups.</b> <span>Change the growth rate and every month follows.</span>` } : { ok: false, msg: "<b>The numbers match, but they don't follow the inputs.</b> <span>Point at H3, H4 and H7 instead of typing values.</span>" }; } },
        { t: "Revenue, costs and profit", sheet: "Model", brief: "Fill <code>C2:E7</code>: revenue is cups times price, costs are cups times cost per cup plus rent, profit is revenue minus costs.", hint: "C2: =B2*$H$2. D2: =B2*$H$5+$H$6. E2: =C2-D2. Fill each down.", test: () => { const S = M.sheet; const bad = colOk(S, "C", (s, r) => s.value("B" + r) * s.value("H2")) || colOk(S, "D", (s, r) => s.value("B" + r) * s.value("H5") + s.value("H6")) || colOk(S, "E", (s, r) => s.value("C" + r) - s.value("D" + r)); if (bad) return { ok: false, msg: `<b>Model!${bad} is ${S.isFormula(bad) ? `${fmtValue(S.value(bad), { num: "cur" })}` : "missing a formula"}.</b> <span>${{ C: "Revenue is cups times the price in H2.", D: "Costs are cups times H5, plus the rent in H6.", E: "Profit is revenue minus costs." }[bad[0]]}</span>` }; const p = perturb((c) => !colOk(c, "C", (s, r) => s.value("B" + r) * s.value("H2")) && !colOk(c, "D", (s, r) => s.value("B" + r) * s.value("H5") + s.value("H6"))); return p ? { ok: true, msg: `<b>January profit: ${fmtValue(S.value("E2"), { num: "cur" })}.</b> <span>Each column reads the linked inputs.</span>` } : { ok: false, msg: "<b>Right numbers, but a price or rent is typed in.</b> <span>Use $H$2, $H$5 and $H$6 so changes on Inputs flow through.</span>" }; } },
        { t: "Add the totals", sheet: "Model", brief: "In row 8, total cups, revenue, costs and profit for the six months.", hint: `Select B8 and use AutoSum (${isMac() ? "Cmd+Shift+T" : "Alt+="}), then fill right to E8.`, test: () => { const S = M.sheet; for (const c of ["B", "C", "D", "E"]) { const want = [2, 3, 4, 5, 6, 7].reduce((s, r) => s + (S.value(c + r) || 0), 0); if (!S.isFormula(c + "8") || !near(S.value(c + "8"), want)) return { ok: false, msg: `<b>Model!${c}8 ${S.isFormula(c + "8") ? `shows ${fmtValue(S.value(c + "8"))}` : "needs a SUM"}.</b> <span>Total ${c}2:${c}7.</span>` }; } return { ok: true, msg: `<b>Six-month profit: ${fmtValue(S.value("E8"), { num: "cur" })}.</b> <span>The Summary sheet is filled in now.</span>` }; } },
        { t: "Test the model", sheet: "Inputs", brief: "Change the growth rate on Inputs to 5% and confirm the Summary updates. A model is only useful if its outputs follow its inputs.", hint: "Edit Inputs!B7 to 5%, then open the Summary tab.", test: () => (near(I.sheet.value("B7"), 0.05) && M.sheet.isFormula("E8") ? { ok: true, msg: `<b>At 5% growth, six-month profit is ${fmtValue(M.sheet.value("E8"), { num: "cur" })}.</b> <span>The model is finished.</span>` } : { ok: false, msg: near(I.sheet.value("B7"), 0.05) ? "<b>Growth is 5%, but the totals aren't built yet.</b>" : `<b>Inputs!B7 is ${fmtValue(I.sheet.value("B7"), { num: "pct" }) || "empty"}.</b> <span>Set it to 5%.</span>` }) },
    ];
    const done = MS.map(() => false);
    let sel = 0, curSheet = "Brief";
    const foot = $("#lb-pfoot", el), fb = $(".fb", foot);
    const paintMiles = () => {
        $("#lb-mile", el).innerHTML = MS.map((m, k) => `<li class="${done[k] ? "done" : ""} ${k === sel ? "on" : ""}" data-m="${k}"><span class="lb-mdot">${done[k] ? ic("check") : k + 1}</span><div><b>${m.t}</b><span class="muted small">${m.sheet} sheet</span>${k === sel ? `<p class="small">${m.brief}</p>` : ""}</div></li>`).join("");
        const n = done.filter(Boolean).length;
        $("#lb-pbar", el).style.width = (n / MS.length) * 100 + "%";
        $("#lb-pcount", el).textContent = `${n} of ${MS.length} milestones`;
    };
    const summary = () => {
        const S = M.sheet, ready = S.isFormula("E8");
        const prof = [2, 3, 4, 5, 6, 7].map((r) => S.value("E" + r));
        return `<div class="lb-sum"><div class="muted small mono">Summary!A1</div><h2>Six-month outlook</h2>
          ${ready ? `<div class="lb-kpis">${[["Revenue", S.value("C8"), "cur"], ["Costs", S.value("D8"), "cur"], ["Profit", S.value("E8"), "cur"], ["Margin", S.value("E8") / S.value("C8"), "pct"]].map((k) => `<div class="card"><span class="muted small">${k[0]}</span><b class="mono">${fmtValue(k[1], { num: k[2] })}</b></div>`).join("")}</div>
          <div class="card"><div class="lb-cap">Profit by month, growth ${fmtValue(I.sheet.value("B7"), { num: "pct" })}</div>${LB.chartSVG({ type: "column", labels: months, series: [{ name: "Profit", values: prof }] }, 640, 220)}</div>` : `<div class="lb-empty card">${ic("sheet")}<span>The summary reads Model!B8:E8. Finish milestone 4 to fill it in.</span></div>`}</div>`;
    };
    const brief = () => `<div class="lb-brief"><div class="muted small mono">Brief!A1</div><h2>Coffee cart plan</h2>
      <p>Mina is opening a coffee cart and wants to know whether it pays for itself in six months. You'll build a small model she can change herself.</p>
      <div class="lb-brief-grid">${[["Inputs", "Every assumption in one place, in blue. Nothing else is typed by hand.", "sliders-horizontal"], ["Model", "Monthly cups, revenue, costs and profit, all formulas that read the inputs.", "calculator"], ["Summary", "Totals, margin and a chart Mina can read without opening the model.", "presentation"]].map((x) => `<div class="card"><h3>${ic(x[2])} ${x[0]}</h3><p class="small muted">${x[1]}</p></div>`).join("")}</div>
      <div class="card"><h3>How it's checked</h3><p class="small muted" style="margin:0">Each milestone checks the numbers, then quietly changes the inputs to make sure your formulas follow them. A typed-in value passes the first check and fails the second.</p></div>
      <button class="btn primary" data-psheet="Inputs">${ic("arrow-right")}Open the Inputs sheet</button></div>`;
    const showSheet = (id) => {
        curSheet = id;
        $$(".lb-psheet", el).forEach((d) => (d.hidden = d.dataset.sheet !== id));
        const d = $(`.lb-psheet[data-sheet="${id}"]`, el);
        if (id === "Brief") d.innerHTML = brief();
        if (id === "Summary") d.innerHTML = summary();
        $("#lb-ptabs", el).innerHTML = `<div class="navbtns">${ic("chevron-left")}${ic("chevron-right")}</div>` + sheets.map((s) => `<button class="sheettab ${s.id === id ? "on" : ""}" data-psheet="${s.id}">${s.id}${MS.some((m, k) => m.sheet === s.id && k === sel) ? '<i class="lb-tdot"></i>' : ""}</button>`).join("") + `<span class="muted small lb-tkeys">${isMac() ? "Option+→" : "Ctrl+PgDn"} next sheet</span>`;
        if (grids[id]) setTimeout(() => grids[id].body.focus({ preventScroll: true }), 20);
        setLoc(`${id}!${grids[id] ? grids[id].activeAddr : "A1"}`, `=MILESTONE(${sel + 1}, ${MS.length})`);
    };
    const evalAll = (explicit) => {
        link();
        MS.forEach((m, k) => { if (!done[k] && (k === 0 || done[k - 1])) { const r = m.test(); if (r.ok) { done[k] = true; if (k === sel) { foot.className = "lfoot good"; fb.innerHTML = `${ic("circle-check")}<div>${r.msg}</div>`; burst($("#lb-pcheck", el)); sel = Math.min(MS.length - 1, k + 1); } } } });
        if (explicit) { const r = MS[sel].test(); if (!done[sel] && !r.ok) { foot.className = "lfoot bad"; fb.innerHTML = `${ic("circle-x")}<div>${r.msg}</div>`; } }
        if (done.every(Boolean)) { foot.className = "lfoot good"; fb.innerHTML = `${ic("party-popper")}<div><b>Project complete. +120 XP.</b> <span>It's on your profile and counts toward the course certificate.</span></div>`; }
        paintMiles();
    };
    [I, M].forEach((g) => g.on((ev) => { if (ev.type === "change") evalAll(false); setLoc(`${curSheet}!${g.activeAddr}`, `=MILESTONE(${sel + 1}, ${MS.length})`); }));
    el.addEventListener("click", (e) => {
        const s = e.target.closest("[data-psheet]"); if (s) { showSheet(s.dataset.psheet); return; }
        const m = e.target.closest("[data-m]"); if (m) { sel = +m.dataset.m; paintMiles(); showSheet(MS[sel].sheet); foot.className = "lfoot"; fb.innerHTML = `<span class="muted">${MS[sel].t}.</span>`; }
    });
    $("#lb-pcheck", el).onclick = () => evalAll(true);
    $("#lb-phint", el).onclick = () => { foot.className = "lfoot"; fb.innerHTML = `${ic("lightbulb")}<div>${MS[sel].hint}</div>`; };
    if (el._lbOff) el._lbOff();
    el._lbOff = LB.keyListener(el, (e) => {
        const nextKey = (isMac() && e.altKey && e.key === "ArrowRight") || (e.ctrlKey && e.key === "PageDown");
        const prevKey = (isMac() && e.altKey && e.key === "ArrowLeft") || (e.ctrlKey && e.key === "PageUp");
        if (!nextKey && !prevKey) return;
        e.preventDefault(); e.stopPropagation();
        const i = sheets.findIndex((s) => s.id === curSheet);
        showSheet(sheets[(i + (nextKey ? 1 : -1) + sheets.length) % sheets.length].id);
    });
    link(); paintMiles(); showSheet("Brief");
}

/* =================== exam screen =================== */
const LB_DOMAINS = ["Manage worksheets and workbooks", "Manage data cells and ranges", "Manage tables and table data", "Perform operations by using formulas and functions", "Manage charts"];
const LB_EXAM = [
    { d: 0, obj: "1.4 Configure content for collaboration", t: "Freeze the top row so the headers stay visible when you scroll.", check: { kind: "freeze" } },
    { d: 1, obj: "2.2 Format cells and ranges", t: "Apply the Currency number format to <code>D2:D9</code>.", check: { kind: "fmt", range: "D2:D9", num: "cur" } },
    { d: 1, obj: "2.2 Format cells and ranges", t: "Make the headers in <code>A1:E1</code> bold.", check: { kind: "bold", range: "A1:E1" } },
    { d: 2, obj: "3.1 Create and format tables", t: "Format <code>A1:E9</code> as a table.", check: { kind: "table", range: "A1:E9" } },
    { d: 3, obj: "4.2 Calculate and transform data", t: "In <code>D10</code>, use a function to total the amounts.", check: { kind: "formula", cell: "D10", fn: "SUM", expect: (S) => [2, 3, 4, 5, 6, 7, 8, 9].reduce((s, r) => s + S.value("D" + r), 0) } },
    { d: 3, obj: "4.3 Format and modify text", t: "In <code>E2:E9</code>, show <b>High</b> when the amount is over 500, otherwise <b>Low</b>.", check: { kind: "fill", range: "E2:E9", expect: (S, r) => (S.value("D" + r) > 500 ? "High" : "Low") } },
    { d: 4, obj: "5.1 Create charts", t: "Insert a column chart of the amounts in <code>D1:D9</code>.", check: { kind: "chart", type: "column", range: "D1:D9", accept: ["D1:D9", "D2:D9"] } },
];
function initExam(el) {
    const N = LB_EXAM.length, flags = new Array(N).fill(false), visited = new Array(N).fill(false);
    let i = 0, left = 25 * 60;
    el.innerHTML = `<div class="lb-exam">
      <div class="lhead"><button class="x" data-go="lessontypes" aria-label="Leave exam">${ic("x")}</button><div class="lt">MO-200 mock exam <span>Excel Associate, project 1 of 1</span></div><span style="flex:1"></span><span class="chip mono lb-eclock" id="lb-eclock">${ic("timer")} 25:00</span><button class="btn" id="lb-esubmit">${ic("send")}Submit exam</button></div>
      <div class="lb-ebody"><aside class="lb-elist" id="lb-elist"></aside>
        <section class="lb-emain"><div class="lb-einstr" id="lb-einstr"></div><div class="lb-rib" id="lb-erib"></div><div class="lb-eg" id="lb-eg"></div><div id="lb-echart"></div></section></div>
      <div class="lfoot"><div class="fb"><span class="muted">Tasks aren't checked until you submit, as in the real exam.</span></div><button class="btn" id="lb-eflag">${ic("flag")}Mark for review</button><button class="btn" id="lb-eprev">${ic("chevron-left")}Previous</button><button class="btn primary big" id="lb-enext">Next task</button></div></div>`;
    const g = LB.makeGrid($("#lb-eg", el), { rows: 11, cols: 6, data: LB_ORDERS, widths: { 0: 86, 1: 76, 2: 70, 3: 90, 4: 70, 5: 80 }, locked: LB_ORDERS_LOCK, hdr: [], start: [0, 0] });
    g.lb.onPaint = () => { const c = g.lb.chart; $("#lb-echart", el).innerHTML = c ? `<div class="card lb-echartc"><div class="lb-cap">Chart of ${c.range}</div>${LB.chartSVG({ type: c.type, ...LB.seriesFrom(g.sheet, c.range) }, 420, 190)}</div>` : ""; };
    g.render();
    LB.ribbon($("#lb-erib", el), g);
    const paint = () => {
        visited[i] = true;
        $("#lb-elist", el).innerHTML = `<div class="lb-cap">Tasks</div>` + LB_EXAM.map((t, k) => `<button class="lb-eti ${k === i ? "on" : ""} ${visited[k] ? "seen" : ""}" data-et="${k}"><span class="mono">${k + 1}</span><span>${t.t.replace(/<[^>]+>/g, "")}</span>${flags[k] ? ic("flag", "lb-flag") : ""}</button>`).join("") + `<div class="muted small lb-enote">${flags.filter(Boolean).length} marked for review</div>`;
        $("#lb-einstr", el).innerHTML = `<div class="muted small">Task ${i + 1} of ${N}. ${LB_DOMAINS[LB_EXAM[i].d]}, objective ${LB_EXAM[i].obj}</div><div class="lb-etask">${LB_EXAM[i].t}</div>`;
        $("#lb-eflag", el).classList.toggle("primary", flags[i]);
        $("#lb-enext", el).textContent = i === N - 1 ? "Review and submit" : "Next task";
        setLoc(`Exam!T${i + 1}`, `=TASK(${i + 1}, ${N})`);
    };
    const submit = () => {
        const results = LB_EXAM.map((t) => LB.check(g, t.check).ok);
        go("examresult", { r: results.map(Number).join(""), s: 25 * 60 - left });
    };
    el.addEventListener("click", (e) => { const t = e.target.closest("[data-et]"); if (t) { i = +t.dataset.et; paint(); g.body.focus(); } });
    $("#lb-eflag", el).onclick = () => { flags[i] = !flags[i]; paint(); };
    $("#lb-eprev", el).onclick = () => { i = Math.max(0, i - 1); paint(); };
    $("#lb-enext", el).onclick = () => { if (i === N - 1) submit(); else { i++; paint(); } };
    $("#lb-esubmit", el).onclick = submit;
    clearInterval(el._lbT);
    const t = el._lbT = setInterval(() => {
        const c = $("#lb-eclock", el);
        if (!c || !document.body.contains(c) || !el.classList.contains("on")) return clearInterval(t);
        left--;
        c.innerHTML = `${ic("timer")} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
        c.classList.toggle("bad", left < 300);
        if (left <= 0) { clearInterval(t); submit(); }
    }, 1000);
    paint();
}

function initExamResult(el, p) {
    const res = (p.r || "1101101").split("").map((x) => x === "1");
    const secs = p.s ?? 1108;
    const score = Math.round((res.filter(Boolean).length / res.length) * 1000);
    const pass = score >= 700;
    const dom = LB_DOMAINS.map((d, k) => { const ts = LB_EXAM.map((t, j) => ({ t, ok: res[j] })).filter((x) => x.t.d === k); return { d, n: ts.length, ok: ts.filter((x) => x.ok).length }; });
    const review = { 0: ["Freeze panes", "format"], 1: ["Number formats", "format"], 2: ["Tables", "format"], 3: ["SUM and IF", "exam-task"], 4: ["Charts", "chart"] };
    el.innerHTML = `<div class="lb-res">
      <div class="lb-res-head"><div><div class="muted small mono">Exam!Result</div><h1>${pass ? "Passed" : "Not passed yet"}: ${score} of 1000</h1><p class="muted">The pass line is 700, as in the real MO-200. You used ${Math.floor(secs / 60)} min ${secs % 60} s of the 25 minutes.</p></div>
        <div class="lb-scorebar"><div class="lb-sb"><i style="width:${score / 10}%" class="${pass ? "ok" : "no"}"></i><b style="left:70%"></b></div><div class="lb-sbl mono small"><span>0</span><span style="left:70%">700 pass</span><span>1000</span></div></div></div>
      <div class="lb-res-grid">
        <div class="card"><h3>By domain</h3>${dom.map((x) => `<div class="lb-dom"><span>${x.d}</span><span class="mono small">${x.ok}/${x.n}</span><div class="databar"><i style="width:${x.n ? (x.ok / x.n) * 100 : 0}%;${x.ok < x.n ? "background:var(--ref5)" : ""}"></i></div></div>`).join("")}</div>
        <div class="card"><h3>Task by task</h3><table class="lb-dtab">${LB_EXAM.map((t, k) => `<tr><td>${res[k] ? ic("circle-check", "lb-okc") : ic("circle-x", "lb-noc")}</td><td class="small">${t.t.replace(/<[^>]+>/g, "")}</td><td class="mono small muted">${t.obj.split(" ")[0]}</td></tr>`).join("")}</table></div>
        <div class="card"><h3>What to review</h3>${dom.filter((x) => x.ok < x.n).length ? `<p class="small muted">Short lessons for the objectives you missed. Each is about five minutes.</p>${dom.map((x, k) => (x.ok < x.n ? `<button class="lb-revrow" data-go="play" data-p='{"type":"${review[k][1]}","exit":"examresult"}'>${ic("play")}<span><b>${review[k][0]}</b><span class="muted small">${x.d}</span></span></button>` : "")).join("")}` : `<p class="small muted">Nothing missed. Try the next mock with a shorter timer, or book the real exam.</p>`}
          <div class="lb-resbtns"><button class="btn primary" data-go="exam">${ic("rotate-ccw")}Take another mock</button><button class="btn" data-go="lessontypes">Back to lesson types</button></div></div>
      </div>
      <div class="card lb-ready"><h3>Certificate readiness</h3><p class="small muted">Your readiness combines your best two mock scores with how many MO-200 objectives you've practised. Readiness above 80% means you're likely to pass the real exam.</p><div class="lb-dom"><span>MO-200 readiness</span><span class="mono small">${Math.round(48 + score / 40)}%</span><div class="databar"><i style="width:${Math.round(48 + score / 40)}%"></i></div></div></div></div>`;
    setLoc("Exam!Result", `=SCORE(${score}, 1000)`);
}

screen({ id: "project", label: "Project workspace", group: "Lessons", icon: "folder-kanban", focus: true, parent: "map", init: initProject });
screen({ id: "exam", label: "Mock exam", group: "Lessons", icon: "graduation-cap", focus: true, parent: "map", init: initExam });
screen({ id: "examresult", label: "Exam result", group: "Lessons", icon: "award", parent: "exam", init: initExamResult });
