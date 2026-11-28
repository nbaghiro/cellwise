/* Learn and apply step types: concept, guided, predict, explore, fix, challenge, assemble, choice.
   Plus two full lessons: "lock-it" and "xlookup-intro". */

const LA = {
    runs: new WeakMap(), // per lesson run: { sheet } so guided steps can keep working in the same sheet
    run(api) { if (!LA.runs.has(api)) LA.runs.set(api, {}); return LA.runs.get(api); },
    esc: (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"),
    near: (a, b) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-9,
    f: (S, a) => String(S.get(a) || ""),
    // Grid with two Excel display rules the core grid leaves out: a leading apostrophe stores a number as text, and #REF! inside a formula shows as #REF!.
    grid(api, host, s, sheet) {
        const g = api.grid(host, { rows: s.rows || 8, cols: s.cols || 6, data: sheet ? undefined : { ...(s.data || {}) }, sheet, widths: s.widths || {}, locked: s.locked || [], start: s.start || [1, 1] });
        Object.entries(s.fmt || {}).forEach(([a, f]) => (g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}), ...f }));
        (s.hdr || []).forEach((a) => (g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}), cls: "hdr" }));
        const base = g.render.bind(g);
        g.render = () => {
            base();
            Object.entries(g.sheet.raw).forEach(([a, raw]) => {
                if (typeof raw !== "string") return;
                const p = Engine.parseAddr(a);
                const td = g.cells && g.cells[p.r + "," + p.c];
                if (!td) return;
                if (raw.startsWith("'")) { td.textContent = raw.slice(1); td.classList.add("la-txt"); }
                else if (raw.startsWith("=") && raw.includes("#REF!") && !g.o.showFormulas) { td.textContent = "#REF!"; td.classList.add("err"); }
            });
            // cells that read a #REF! cell show #REF! too, as in Excel
            const broken = Object.keys(g.sheet.raw).filter((a) => String(g.sheet.raw[a]).includes("#REF!"));
            if (broken.length && !g.o.showFormulas) Object.entries(g.sheet.raw).forEach(([a, raw]) => {
                if (typeof raw !== "string" || !raw.startsWith("=") || g.sheet.value(a) !== "#NAME?") return;
                let refs = [];
                try { refs = Engine.tokenize(raw.slice(1)).filter((t) => t.type === "ref" && !t.value.includes(":")).map((t) => t.value.replace(/\$/g, "")); } catch (e) { return; }
                if (refs.some((r) => broken.includes(r))) { const p = Engine.parseAddr(a); const td = g.cells[p.r + "," + p.c]; if (td) td.textContent = "#REF!"; }
            });
        };
        g.render();
        g.on((ev) => { if (ev.type === "locked") api.note(`${ic("lock")}<div><b>${ev.addr} is part of the setup.</b> <span>Work in the empty cells.</span></div>`); });
        return g;
    },
    hint(step, level, fallback) {
        const h = step.hints || [];
        const txt = h[Math.min(level, h.length) - 1];
        if (txt) return `<b>${["Nudge", "More specific", "The answer"][Math.min(level, 3) - 1]}.</b> <span>${txt}</span>`;
        return fallback ? fallback() : "<span>Look at the cell named in the task.</span>";
    },
    // a formula string with each reference coloured the way the grid colours it
    fhtml(f) {
        const body = f.startsWith("=") ? f.slice(1) : f;
        let out = "", last = 0, k = 0;
        const seen = {};
        try {
            Engine.tokenize(body).forEach((t) => {
                if (t.type !== "ref") return;
                const key = t.value.replace(/\$/g, "");
                if (!(key in seen)) seen[key] = k++ % 6;
                out += LA.esc(body.slice(last, t.start)) + `<span style="color:var(--ref${seen[key] + 1})">${t.value}</span>`;
                last = t.end;
            });
        } catch (e) { return LA.esc(f); }
        return "=" + out + LA.esc(body.slice(last));
    },
    chart(kind, data = [5, 8, 6, 9, 12, 10]) {
        const w = 150, h = 84, max = Math.max(...data);
        if (kind === "column") return `<svg viewBox="0 0 ${w} ${h}" class="la-svg">${data.map((v, i) => `<rect x="${8 + i * 23}" y="${h - 6 - (v / max) * 68}" width="15" height="${(v / max) * 68}" fill="var(--primary)"/>`).join("")}<line x1="4" x2="${w - 4}" y1="${h - 6}" y2="${h - 6}" stroke="var(--rule)"/></svg>`;
        if (kind === "line") return `<svg viewBox="0 0 ${w} ${h}" class="la-svg"><polyline fill="none" stroke="var(--primary)" stroke-width="2.5" points="${data.map((v, i) => `${10 + i * 26},${h - 8 - (v / max) * 66}`).join(" ")}"/>${data.map((v, i) => `<circle cx="${10 + i * 26}" cy="${h - 8 - (v / max) * 66}" r="3" fill="var(--primary)"/>`).join("")}<line x1="4" x2="${w - 4}" y1="${h - 6}" y2="${h - 6}" stroke="var(--rule)"/></svg>`;
        if (kind === "pie") {
            const tot = data.reduce((a, b) => a + b, 0); let a0 = -Math.PI / 2;
            const cols = ["var(--primary)", "var(--ref2)", "var(--ref4)", "var(--ref5)", "var(--ref3)", "var(--ref6)", "var(--ink3)", "var(--ref1)", "var(--hi)", "var(--good)", "var(--bad)", "var(--ink2)"];
            return `<svg viewBox="0 0 ${w} ${h}" class="la-svg">${data.map((v, i) => { const a1 = a0 + (v / tot) * Math.PI * 2; const p = `M75 42 L${75 + 36 * Math.cos(a0)} ${42 + 36 * Math.sin(a0)} A36 36 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${75 + 36 * Math.cos(a1)} ${42 + 36 * Math.sin(a1)} Z`; a0 = a1; return `<path d="${p}" fill="${cols[i % cols.length]}" stroke="var(--panel)" stroke-width="1"/>`; }).join("")}</svg>`;
        }
        if (kind === "scatter") return `<svg viewBox="0 0 ${w} ${h}" class="la-svg">${data.map((v, i) => `<circle cx="${14 + ((i * 37) % 124)}" cy="${h - 10 - (v / max) * 62}" r="3.5" fill="var(--primary)" opacity=".8"/>`).join("")}<line x1="6" x2="${w - 4}" y1="${h - 6}" y2="${h - 6}" stroke="var(--rule)"/><line x1="6" x2="6" y1="4" y2="${h - 6}" stroke="var(--rule)"/></svg>`;
        return "";
    },
    // a small static sheet with one highlighted range, for "which range" choices
    mini(rows, hl, col = "ref1") {
        return `<table class="la-mini">${rows.map((r, ri) => `<tr>${r.map((c, ci) => `<td class="${ri === 0 ? "h" : ""} ${hl(ri, ci) ? "on" : ""}" style="--c:var(--${col})">${c}</td>`).join("")}</tr>`).join("")}</table>`;
    },
};

/* ======================= Illustrations for concept steps ======================= */
const LA_ILLUS = {
    // F4 cycle: one reference, copied across a 4 by 4 block, showing where each copy reads
    refs(host) {
        let st = 0; // 0 G1, 1 $G$1, 2 G$1, 3 $G1
        const forms = ["G1", "$G$1", "G$1", "$G1"];
        const notes = ["Moves both ways when copied", "Locked: always G1", "Row locked, column moves", "Column locked, row moves"];
        const draw = () => {
            const lockC = st === 1 || st === 3, lockR = st === 1 || st === 2;
            let cells = "";
            for (let dr = 0; dr < 4; dr++) {
                cells += "<tr>";
                for (let dc = 0; dc < 4; dc++) {
                    const ref = (lockC ? "G" : Engine.colName(6 + dc)) + (lockR ? 1 : 1 + dr);
                    const same = ref === "G1";
                    cells += `<td class="${same ? "same" : ""} ${dr === 0 && dc === 0 ? "src" : ""}">${ref}</td>`;
                }
                cells += "</tr>";
            }
            host.innerHTML = `<div class="la-ill">
              <div class="la-ill-h">Click the reference, or press ${K(["F4"], ["Cmd", "T"])} while this panel has focus.</div>
              <div class="la-refbar" tabindex="0" data-autofocus>=D2*<button class="la-reftok">${forms[st]}</button><span class="muted small">${notes[st]}</span></div>
              <div class="muted small">Where each copy reads when the formula is copied from the top-left cell across and down:</div>
              <table class="la-refgrid">${cells}</table>
              <div class="la-cycle">${forms.map((f, i) => `<span class="${i === st ? "on" : ""}">${f}</span>`).join(`<span class="muted">→</span>`)}</div></div>`;
            $(".la-reftok", host).onclick = () => { st = (st + 1) % 4; draw(); $(".la-refbar", host).focus(); };
            $(".la-refbar", host).onkeydown = (e) => {
                if (e.key === "F4" || (e.metaKey && e.key.toLowerCase() === "t")) { e.preventDefault(); st = (st + 1) % 4; draw(); $(".la-refbar", host).focus(); }
            };
        };
        draw();
    },
    // Fill down: a live grid, a button that fills with a visible stagger, and a show-formulas switch
    fill(host, step, api) {
        host.innerHTML = `<div class="la-ill"><div class="la-ill-h">D2 multiplies price by quantity. Fill it down and watch the references move.</div><div class="la-fillgrid"></div>
          <div class="la-row"><button class="btn primary la-dofill">${ic("arrow-down-to-line")}Fill D2 down to D5</button><button class="btn la-showf">${ic("sigma")}Show formulas</button><button class="btn ghost la-reset">${ic("rotate-ccw")}Reset</button></div>
          <div class="muted small">In the grid you can also select D2:D5 and press ${K(["Ctrl", "D"], ["Cmd", "D"])}.</div></div>`;
        const data = { A1: "Item", B1: "Price", C1: "Qty", D1: "Subtotal", A2: "Notebook", B2: 4.5, C2: 12, D2: "=B2*C2", A3: "Pens", B3: 1.2, C3: 40, A4: "Stapler", B4: 8, C4: 3, A5: "Tape", B5: 3.1, C5: 15 };
        const mk = () => LA.grid(api, $(".la-fillgrid", host), { rows: 5, cols: 4, data, widths: { 0: 100 }, hdr: ["A1", "B1", "C1", "D1"], fmt: { B2: { num: "cur" }, B3: { num: "cur" }, B4: { num: "cur" }, B5: { num: "cur" }, D2: { num: "cur" }, D3: { num: "cur" }, D4: { num: "cur" }, D5: { num: "cur" } }, start: [1, 3] });
        let g = mk();
        $(".la-dofill", host).onclick = () => {
            [2, 3, 4].forEach((dr, k) => setTimeout(() => { g.sheet.set("D" + (2 + dr - 1), Engine.shiftFormula("=B2*C2", dr - 1, 0)); g.render(); g.flash({ r1: dr, c1: 3, r2: dr, c2: 3 }); }, 160 * (k + 1)));
        };
        $(".la-showf", host).onclick = (e) => { g.o.showFormulas = !g.o.showFormulas; e.currentTarget.classList.toggle("on", g.o.showFormulas); g.render(); };
        $(".la-reset", host).onclick = () => { g = mk(); };
    },
    // XLOOKUP: pick a value, see the lookup column, the match and the return column light up
    lookup(host) {
        const rows = [["SKU", "Item", "Price"], ["P-101", "Notebook", 4.5], ["P-102", "Pens", 1.2], ["P-103", "Stapler", 8], ["P-104", "Folders", 2.75], ["P-105", "Tape", 3.1]];
        const S = new Engine.Sheet({});
        rows.forEach((r, i) => r.forEach((v, c) => S.set(Engine.addr(i, c), v)));
        let key = "P-103";
        const draw = () => {
            S.set("E1", `=XLOOKUP("${key}", A2:A6, C2:C6)`);
            const v = S.value("E1");
            const hit = rows.findIndex((r) => r[0] === key);
            host.innerHTML = `<div class="la-ill"><div class="la-ill-h">Choose a SKU. XLOOKUP finds it in the first range and returns the value from the same row of the second.</div>
              <div class="la-row la-keys">${rows.slice(1).map((r) => `<button class="la-pill ${r[0] === key ? "on" : ""}" data-k="${r[0]}">${r[0]}</button>`).join("")}<button class="la-pill ${key === "P-999" ? "on" : ""}" data-k="P-999">P-999</button></div>
              <table class="la-look">${rows.map((r, i) => `<tr class="${i === hit ? "hit" : ""}">${r.map((c, ci) => `<td class="${i === 0 ? "h" : ""} ${i > 0 && ci === 0 ? "lk" : ""} ${i > 0 && ci === 2 ? "rt" : ""}">${ci === 2 && i > 0 ? fmtValue(c, { num: "cur" }) : c}</td>`).join("")}</tr>`).join("")}</table>
              <div class="la-lookf mono">${LA.fhtml(S.get("E1"))}</div>
              <div class="la-lookv">${Engine.isErr(v) ? `<span class="chip bad">${v}</span><span class="muted small">No row has ${key}. Add a fourth argument to say what to show instead.</span>` : `<span class="chip good">${fmtValue(v, { num: "cur" })}</span><span class="muted small">Row ${hit + 1} matched, so the price comes from C${hit + 1}.</span>`}</div></div>`;
            $$("[data-k]", host).forEach((b) => (b.onclick = () => { key = b.dataset.k; draw(); }));
        };
        draw();
    },
    // Order of operations: toggle brackets and watch the value change
    precedence(host) {
        const S = new Engine.Sheet({ A1: 4, B1: 3, C1: 2 });
        const opts = ["=A1+B1*C1", "=(A1+B1)*C1"];
        let k = 0;
        const draw = () => {
            S.set("D1", opts[k]);
            host.innerHTML = `<div class="la-ill"><div class="la-ill-h">A1 is 4, B1 is 3 and C1 is 2. Brackets change which part Excel works out first.</div>
              <div class="la-row">${opts.map((o, i) => `<button class="la-pill mono ${i === k ? "on" : ""}" data-i="${i}">${o}</button>`).join("")}</div>
              <div class="la-big mono">${LA.fhtml(opts[k])} <span class="muted">=</span> <b>${S.value("D1")}</b></div>
              <div class="muted small">${k ? "The brackets add first: 4 + 3 is 7, then 7 × 2 is 14." : "Multiplication goes first: 3 × 2 is 6, then 4 + 6 is 10."}</div></div>`;
            $$("[data-i]", host).forEach((b) => (b.onclick = () => { k = +b.dataset.i; draw(); }));
        };
        draw();
    },
};

/* ======================= 1. concept ======================= */
stepType("concept", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "New idea", ...step });
    const host = document.createElement("div");
    stage.appendChild(host);
    (LA_ILLUS[step.illus] || (() => (host.innerHTML = step.html || "")))(host, step, api);
    return { noCheck: true, idle: step.idle || "Try the example on the right, then continue." };
});

/* ======================= 2. guided ======================= */
// step: { title, task, concept, keys, sheet: {...} | "keep", start, check(S) -> {ok,msg}, cells: [addrs to mark], hints }
stepType("guided", ({ stage, coach, step, api }) => {
    const run = LA.run(api);
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Do it", ...step }, step.extra || "");
    const host = document.createElement("div");
    stage.appendChild(host);
    stage.insertAdjacentHTML("beforeend", `<div class="muted small">While typing a formula, click a cell to insert its reference. Drag to insert a range.</div>`);
    const spec = step.sheet === "keep" ? run.spec : step.sheet;
    const g = LA.grid(api, host, { ...spec, start: step.start || spec.start }, step.sheet === "keep" && run.sheet ? run.sheet : undefined);
    run.sheet = g.sheet; run.spec = spec;
    g.on((ev) => { if (ev.type === "change") api.changed(); api.loc(g.activeAddr); });
    return {
        check() {
            const r = step.check(g.sheet);
            if (r.ok) (step.cells || []).forEach((a) => g.mark(a, "ok"));
            return r;
        },
        hint: (lvl) => LA.hint(step, lvl, () => step.check(g.sheet).msg),
    };
});

/* ======================= 3. predict ======================= */
// step: { title, task, sheet, question, options: [..] | input: true, answer, fmt, reveal: [[addr, raw], ...], explain }
stepType("predict", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Predict", ...step });
    stage.innerHTML = `<div class="la-gridhost"></div>
      <div class="card la-q"><h3>${step.question}</h3>
        ${step.options ? `<div class="la-opts" role="radiogroup">${step.options.map((o, i) => `<button class="la-opt" role="radio" aria-checked="false" data-i="${i}"><span class="kbd">${i + 1}</span><span class="mono">${o}</span></button>`).join("")}</div>`
            : `<div class="la-row"><input class="la-input mono" placeholder="Type a number" data-autofocus inputmode="decimal"><span class="muted small">Press Enter to check.</span></div>`}
      </div>`;
    const g = LA.grid(api, $(".la-gridhost", stage), step.sheet);
    g.body.tabIndex = -1;
    let pick = null, answered = false;
    const opts = $$(".la-opt", stage);
    const choose = (i) => { if (answered) return; pick = i; opts.forEach((o, k) => { o.classList.toggle("on", k === i); o.setAttribute("aria-checked", k === i); }); };
    opts.forEach((o) => (o.onclick = () => choose(+o.dataset.i)));
    const keyh = (e) => { if (!stage.isConnected) return document.removeEventListener("keydown", keyh); const n = +e.key; if (step.options && n >= 1 && n <= step.options.length) choose(n - 1); };
    document.addEventListener("keydown", keyh);
    const input = $(".la-input", stage);
    if (input) input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $(".pl-go").click(); } };
    const reveal = () => {
        (step.reveal || []).forEach(([a, raw], k) => setTimeout(() => {
            g.sheet.set(a, raw); g.render();
            const p = Engine.parseAddr(a); g.flash({ r1: p.r, c1: p.c, r2: p.r, c2: p.c }); g.mark(a, "ok");
        }, 220 * k));
        if (step.showFormulas) setTimeout(() => { g.o.showFormulas = true; g.render(); }, 220 * (step.reveal || []).length + 300);
    };
    return {
        idle: "Make your prediction, then check it.",
        onCheck() {
            if (answered) return api.next();
            let ok;
            if (step.options) {
                if (pick === null) return api.note(`<span class="muted">Pick an answer first. Number keys work too.</span>`);
                ok = pick === step.answer;
            } else {
                const v = Number(String(input.value).replace(/[$,%\s]/g, ""));
                if (input.value.trim() === "" || Number.isNaN(v)) return api.note(`<span class="muted">Type a number first.</span>`);
                ok = Math.abs(v - step.answer) < 0.005;
            }
            answered = true;
            opts.forEach((o, k) => { o.disabled = true; if (k === step.answer) o.classList.add("right"); else if (k === pick) o.classList.add("wrong"); });
            reveal();
            if (ok) api.pass(`<b>Right.</b> <span>${step.explain}</span>`);
            else { api.fail(`<b>Not quite. ${step.options ? `It's ${step.options[step.answer]}.` : `The answer is ${fmtValue(step.answer, step.fmt || {})}.`}</b> <span>${step.explain}</span>`); api.setButton("Continue"); }
        },
        destroy() { document.removeEventListener("keydown", keyh); },
    };
});

/* ======================= 4. explore ======================= */
// step: { title, task, sheet, input: {cell, min, max, step, label, fmt}, watch: {cells, label, fmt}, question, options, answer, explain }
stepType("explore", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Explore", ...step });
    const I = step.input, W = step.watch;
    stage.innerHTML = `<div class="la-explore">
        <div class="card la-slider"><label><b>${I.label}</b> <span class="mono la-sv"></span></label><input type="range" min="${I.min}" max="${I.max}" step="${I.step || 1}" data-autofocus aria-label="${I.label}"><div class="muted small">Drag the slider or use the arrow keys. ${I.cell} updates and the sheet recalculates.</div></div>
        <div class="la-gridhost"></div>
        <div class="card la-bars"><h3>${W.label}</h3><div class="la-barrow"></div></div>
      </div>
      <div class="card la-q"><h3>${step.question}</h3><div class="la-opts">${step.options.map((o, i) => `<button class="la-opt" data-i="${i}"><span class="kbd">${i + 1}</span><span>${o}</span></button>`).join("")}</div></div>`;
    const g = LA.grid(api, $(".la-gridhost", stage), step.sheet);
    const sl = $("input[type=range]", stage);
    sl.value = g.sheet.value(I.cell);
    let moved = 0, pick = null, answered = false, hist = [];
    const bars = () => {
        const vals = W.cells.map((a) => g.sheet.value(a));
        const max = Math.max(...(W.max ? [W.max] : vals.map((v) => Math.abs(+v || 0))), 1);
        $(".la-barrow", stage).innerHTML = W.cells.map((a, k) => `<div class="la-bar"><i style="height:${(Math.abs(+vals[k] || 0) / max) * 100}%"></i><span class="mono">${fmtValue(vals[k], W.fmt || {})}</span><em>${W.names ? W.names[k] : a}</em></div>`).join("");
        if (W.trace) {
            hist.push([+sl.value, g.sheet.value(W.trace)]);
            hist = hist.slice(-200);
        }
        $(".la-sv", stage).textContent = fmtValue(+sl.value, I.fmt || {});
    };
    sl.oninput = () => { moved++; g.sheet.set(I.cell, +sl.value); g.mark(I.cell, "la-live"); bars(); };
    bars();
    const opts = $$(".la-opt", stage);
    opts.forEach((o) => (o.onclick = () => { if (answered) return; pick = +o.dataset.i; opts.forEach((x, k) => x.classList.toggle("on", k === pick)); }));
    return {
        idle: "Move the slider and watch the sheet. Then answer the question.",
        onCheck() {
            if (answered) return api.next();
            if (moved < 3) return api.note(`<span class="muted">Move the slider through its range first. ${I.hint || ""}</span>`);
            if (pick === null) return api.note(`<span class="muted">Pick an answer first.</span>`);
            if (pick === step.answer) { answered = true; opts.forEach((o) => (o.disabled = true)); opts[pick].classList.add("right"); return api.pass(`<b>Right.</b> <span>${step.explain}</span>`); }
            opts[pick].classList.add("wrong");
            api.fail(`<b>Look again.</b> <span>${step.miss || "Move the slider slowly near the point where the numbers change."}</span>`);
        },
        hint: step.hints ? (lvl) => LA.hint(step, lvl) : undefined,
    };
});

/* ======================= 5. fix ======================= */
// step: { title, task, sheet, issues: [{ cell, symptom, fixed(S), why }] }
stepType("fix", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Fix the sheet", ...step }, `<div class="la-issues"><div class="la-issues-h"><b>Reported problems</b><span class="mono la-count"></span></div><ol>${step.issues.map((x, i) => `<li data-i="${i}"><span class="la-tick">${ic("circle")}</span><span>${x.symptom}</span></li>`).join("")}</ol></div>`);
    const host = document.createElement("div");
    stage.appendChild(host);
    stage.insertAdjacentHTML("beforeend", `<div class="muted small">Select a cell to see its formula. ${K(["F2"], ["Ctrl", "U"])} edits it, ${K(["F4"], ["Cmd", "T"])} cycles $ while editing.</div>`);
    const g = LA.grid(api, host, step.sheet);
    let shown = false;
    const state = () => step.issues.map((x) => { try { return !!x.fixed(g.sheet); } catch (e) { return false; } });
    const paint = () => {
        const st = state();
        $$(".la-issues li", coach).forEach((li, i) => { li.classList.toggle("done", st[i]); $(".la-tick", li).innerHTML = ic(st[i] ? "circle-check" : "circle"); if (st[i] && !li.dataset.why) { li.dataset.why = 1; li.insertAdjacentHTML("beforeend", `<div class="la-why">${step.issues[i].why}</div>`); } });
        $(".la-count", coach).textContent = `${st.filter(Boolean).length} of ${st.length} fixed`;
        step.issues.forEach((x, i) => { if (st[i]) g.marks[x.cell] = "ok"; else if (shown) g.marks[x.cell] = "la-sus"; else delete g.marks[x.cell]; });
        g.render();
        return st;
    };
    paint();
    g.on((ev) => { if (ev.type === "change") { paint(); api.changed(); } api.loc(g.activeAddr); });
    return {
        idle: "Find each problem in the sheet and fix it. Fixed items tick off on the left.",
        check() {
            const st = paint();
            const left = step.issues.filter((_, i) => !st[i]);
            if (!left.length) return { ok: true, msg: `<b>All ${st.length} problems fixed.</b> <span>${step.done || "The totals are right and they follow the inputs."}</span>` };
            return { ok: false, msg: `<b>${left.length} still open.</b> <span>${left[0].symptom}</span>` };
        },
        hint(lvl) {
            const st = state();
            const i = st.findIndex((x) => !x);
            const x = step.issues[i];
            if (lvl === 1) { shown = true; paint(); return `<b>The cells with problems are outlined.</b> <span>Select one and read its formula in the formula bar.</span>`; }
            if (lvl === 2) return `<b>Start with ${x.cell}.</b> <span>${x.hint || x.symptom}</span>`;
            return `<b>${x.cell}:</b> <span>${x.answer || x.why}</span>`;
        },
    };
});

/* ======================= 6. challenge ======================= */
// step: { title, task, sheet, target: [addrs], expect(S, addr) -> value, perturb: [{ label, apply(S) }], solutions: [{ f, share }], lengths: [counts by length bucket], banned: [{ re, msg }] }
stepType("challenge", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Challenge", ...step }, `<div class="la-rules"><b>How it's checked</b><ul><li>Any formula that gets the right answer passes.</li><li>Your formula is re-run with changed inputs, so typed numbers and hand-picked cells don't pass.</li><li>Shorter formulas rank higher on the solutions board.</li></ul></div>`);
    const host = document.createElement("div");
    stage.appendChild(host);
    const out = document.createElement("div");
    stage.appendChild(out);
    const g = LA.grid(api, host, step.sheet);
    const run = (S, label) => {
        for (const a of step.target) {
            if (!S.isFormula(a)) return { bad: a, why: S.get(a) === undefined ? "empty" : "typed" };
            const v = S.value(a), want = step.expect(S, a);
            if (!(LA.near(v, want) || v === want)) return { bad: a, why: "wrong", v, want, label };
        }
        return null;
    };
    const check = () => {
        const S = g.sheet;
        const f0 = LA.f(S, step.target[0]);
        for (const b of step.banned || []) if (b.re.test(f0)) return { ok: false, msg: b.msg };
        const r = run(S);
        if (r) {
            if (r.why === "empty") return { ok: false, msg: `<b>${r.bad} is empty.</b> <span>${r.bad === step.target[0] ? "Start with = and build your formula." : `Fill your formula from ${step.target[0]} to ${r.bad}.`}</span>` };
            if (r.why === "typed") return { ok: false, msg: `<b>${r.bad} holds a typed value.</b> <span>Write a formula so it updates when the data changes.</span>` };
            return { ok: false, msg: `<b>${r.bad} shows ${fmtValue(r.v, step.fmt || {})}.</b> <span>It should be ${fmtValue(r.want, step.fmt || {})}. ${step.wrongTip || ""}</span>` };
        }
        for (const p of step.perturb || []) {
            const T = S.clone(); p.apply(T);
            const pr = run(T, p.label);
            if (pr) return { ok: false, msg: `<b>Right answer, but it doesn't follow the data.</b> <span>When ${p.label}, ${pr.bad} showed ${fmtValue(pr.v, step.fmt || {})} instead of ${fmtValue(pr.want, step.fmt || {})}. ${p.tip || "Use ranges and references rather than fixed cells or numbers."}</span>` };
        }
        return { ok: true, f: f0 };
    };
    const solutions = (mine) => {
        const len = mine.length - 1;
        const L = step.lengths;
        const max = Math.max(...L.map((x) => x[1]));
        const yourBucket = L.findIndex((x, i) => len <= x[0] || i === L.length - 1);
        const below = L.slice(0, yourBucket).reduce((s, x) => s + x[1], 0), tot = L.reduce((s, x) => s + x[1], 0);
        out.innerHTML = `<div class="card la-sol enter"><div class="la-sol-h"><h3>Other solutions</h3><span class="muted small">${tot.toLocaleString()} players solved this</span></div>
          <div class="la-sol-grid"><div><div class="la-hist">${L.map((x, i) => `<div class="${i === yourBucket ? "me" : ""}" title="${x[1]} players"><i style="height:${(x[1] / max) * 100}%"></i><span>${x[0]}</span></div>`).join("")}</div>
            <div class="muted small">Formula length in characters. Yours is ${len}, shorter than ${Math.round(((tot - below - L[yourBucket][1]) / tot) * 100)}% of solutions.</div></div>
          <table class="la-soltab"><tr><th>Formula</th><th>Length</th><th>Share</th></tr><tr class="me"><td class="mono">${LA.fhtml(mine)}</td><td class="mono">${len}</td><td class="muted">Yours</td></tr>${step.solutions.filter((s) => s.f.replace(/\s/g, "").toUpperCase() !== mine.replace(/\s/g, "").toUpperCase()).map((s) => `<tr><td class="mono">${LA.fhtml(s.f)}</td><td class="mono">${s.f.length - 1}</td><td class="mono">${s.share}%</td></tr>`).join("")}</table></div></div>`;
    };
    // challenges wait for Check, so a half-built answer is never judged
    g.on(() => api.loc(g.activeAddr));
    return {
        idle: "Any correct method passes. Press Check when you're ready.",
        check() {
            const r = check();
            if (r.ok) { step.target.forEach((a) => g.mark(a, "ok")); solutions(r.f); return { ok: true, msg: `<b>Solved, and it holds up with changed inputs.</b> <span>Compare your formula with how others solved it.</span>` }; }
            return r;
        },
        hint: (lvl) => LA.hint(step, lvl),
    };
});

/* ======================= 7. assemble ======================= */
// step: { title, task, sheet, target, tokens: [...in order], extra: [distractors], expect(S) -> value, fmt, perturb }
stepType("assemble", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Build the formula", ...step });
    const bank = [...step.tokens.map((t, i) => ({ t, i })), ...(step.extra || []).map((t, i) => ({ t, i: 100 + i }))].sort((a, b) => ((a.i * 7919 + 13) % 31) - ((b.i * 7919 + 13) % 31));
    let picked = [];
    stage.innerHTML = `${step.sheet ? `<div class="la-gridhost"></div>` : ""}
      <div class="card la-asm"><div class="la-asm-h"><span class="mono muted">${step.target}</span><span class="muted small">Tap tokens to add them. Tap a placed token to take it back. ${combo(["Backspace"])} removes the last one.</span></div>
        <div class="la-slots" tabindex="0" data-autofocus aria-label="Formula being built"></div>
        <div class="la-preview"></div>
        <div class="la-bank">${bank.map((b, k) => `<button class="la-tok mono" data-k="${k}">${LA.esc(b.t)}</button>`).join("")}</div></div>`;
    const g = step.sheet ? LA.grid(api, $(".la-gridhost", stage), step.sheet) : null;
    if (g) g.body.tabIndex = -1;
    const text = () => "=" + picked.map((k) => bank[k].t).join("");
    const draw = () => {
        $(".la-slots", stage).innerHTML = `<span class="la-eq">=</span>` + picked.map((k, j) => `<button class="la-tok placed mono" data-j="${j}">${LA.esc(bank[k].t)}</button>`).join("") + `<span class="la-caret"></span>`;
        $$(".la-bank .la-tok", stage).forEach((b) => (b.disabled = picked.includes(+b.dataset.k)));
        let pv = "";
        if (picked.length && g) {
            const T = g.sheet.clone(); T.set(step.target, text());
            const v = T.value(step.target);
            pv = `<span class="mono">${LA.fhtml(text())}</span><span class="muted">→</span><b class="mono">${fmtValue(v, step.fmt || {})}</b>`;
        }
        $(".la-preview", stage).innerHTML = pv || `<span class="muted small">The result appears here as you build.</span>`;
        $$(".la-slots .placed", stage).forEach((b) => (b.onclick = () => { picked.splice(+b.dataset.j, 1); draw(); }));
    };
    $$(".la-bank .la-tok", stage).forEach((b) => (b.onclick = () => { picked.push(+b.dataset.k); draw(); }));
    $(".la-slots", stage).onkeydown = (e) => { if (e.key === "Backspace") { e.preventDefault(); picked.pop(); draw(); } if (e.key === "Enter") { e.preventDefault(); $(".pl-go").click(); } };
    draw();
    return {
        idle: "Build the formula from the tokens, then check it.",
        check() {
            if (!picked.length) return { ok: false, msg: "<b>The formula is empty.</b> <span>Tap the tokens in order, starting with the function name.</span>" };
            const T = (g ? g.sheet : new Engine.Sheet({})).clone();
            T.set(step.target, text());
            const v = T.value(step.target), want = step.expect(T);
            if (Engine.isErr(v)) return { ok: false, msg: `<b>That formula returns ${v}.</b> <span>${v === "#NAME?" || v === "#VALUE!" ? "Check the order: function name, open bracket, arguments separated by commas, close bracket." : "Check which range each argument points at."}</span>` };
            if (!(LA.near(v, want) || v === want)) return { ok: false, msg: `<b>It returns ${fmtValue(v, step.fmt || {})}, not ${fmtValue(want, step.fmt || {})}.</b> <span>${step.wrongTip || "Check the order of the arguments."}</span>` };
            for (const p of step.perturb || []) { const P = T.clone(); p.apply(P); if (!LA.near(P.value(step.target), step.expect(P)) && P.value(step.target) !== step.expect(P)) return { ok: false, msg: `<b>Right value, wrong reason.</b> <span>When ${p.label}, it stopped matching. ${p.tip || ""}</span>` }; }
            if (g) { g.write(step.target, text()); g.mark(step.target, "ok"); }
            return { ok: true, msg: `<b>${fmtValue(v, step.fmt || {})}.</b> <span>${step.explain || "That formula works."}</span>` };
        },
        hint(lvl) {
            if (lvl === 1) return `<b>Nudge.</b> <span>${step.hints?.[0] || "Start with the function name and its opening bracket."}</span>`;
            if (lvl === 2) { const ok = picked.findIndex((k, j) => bank[k].t !== step.tokens[j]); return ok < 0 ? `<b>So far so good.</b> <span>The next token is <code>${LA.esc(step.tokens[picked.length] || "")}</code>.</span>` : `<b>Token ${ok + 1} is out of place.</b> <span>Tap it to take it back.</span>`; }
            return `<b>The answer.</b> <span><code>${LA.esc("=" + step.tokens.join(""))}</code></span>`;
        },
    };
});

/* ======================= 8. choice ======================= */
// step: { title, task, question, options: [{ label, visual, why }], answer, explain, cols }
stepType("choice", ({ stage, coach, step, api }) => {
    coach.innerHTML = coachHTML({ kicker: step.kicker || "Choose", ...step });
    stage.innerHTML = `<div class="la-choice"><h3 class="la-choice-q">${step.question}</h3><div class="la-cgrid" style="--n:${step.cols || 2}" role="radiogroup">${step.options.map((o, i) => `<button class="la-card" role="radio" aria-checked="false" data-i="${i}">${o.visual ? `<div class="la-vis">${o.visual}</div>` : ""}<span class="la-clabel"><span class="kbd">${i + 1}</span><b>${o.label}</b></span><span class="la-cwhy"></span></button>`).join("")}</div></div>`;
    let pick = null, answered = false;
    const cards = $$(".la-card", stage);
    const choose = (i) => { if (answered) return; pick = i; cards.forEach((c, k) => { c.classList.toggle("on", k === i); c.setAttribute("aria-checked", k === i); }); };
    cards.forEach((c) => (c.onclick = () => choose(+c.dataset.i)));
    const keyh = (e) => { if (!stage.isConnected) return document.removeEventListener("keydown", keyh); const n = +e.key; if (n >= 1 && n <= step.options.length) choose(n - 1); };
    document.addEventListener("keydown", keyh);
    return {
        layout: "split",
        idle: "Choose an answer. Number keys work too.",
        onCheck() {
            if (answered) return api.next();
            if (pick === null) return api.note(`<span class="muted">Pick an answer first.</span>`);
            if (pick === step.answer) {
                answered = true;
                cards.forEach((c, k) => { c.disabled = true; if (step.options[k].why) $(".la-cwhy", c).textContent = step.options[k].why; });
                cards[pick].classList.add("right");
                return api.pass(`<b>Right.</b> <span>${step.explain}</span>`);
            }
            cards[pick].classList.add("wrong");
            $(".la-cwhy", cards[pick]).textContent = step.options[pick].why || "";
            api.fail(`<b>Not that one.</b> <span>${step.options[pick].why || "Try another."}</span>`);
        },
        hint: step.hints ? (lvl) => LA.hint(step, lvl) : undefined,
        destroy() { document.removeEventListener("keydown", keyh); },
    };
});

/* ======================= Lesson content ======================= */
const LA_ORDER = {
    A1: "Item", B1: "Price", C1: "Qty", D1: "Subtotal", E1: "Tax", F1: "Tax rate", G1: 0.08,
    A2: "Notebook", B2: 4.5, C2: 12, A3: "Pens", B3: 1.2, C3: 40, A4: "Stapler", B4: 8, C4: 3, A5: "Folders", B5: 2.75, C5: 20, A6: "Tape", B6: 3.1, C6: 15, A7: "Total",
};
const LA_ORDER_SHEET = {
    rows: 8, cols: 7, data: LA_ORDER, widths: { 0: 110, 5: 84, 6: 72 },
    locked: ["A1", "B1", "C1", "D1", "E1", "F1", "G1", "A2", "A3", "A4", "A5", "A6", "A7", "B2", "B3", "B4", "B5", "B6", "C2", "C3", "C4", "C5", "C6"],
    hdr: ["A1", "B1", "C1", "D1", "E1", "F1"],
    fmt: Object.fromEntries([...["B", "D", "E"].flatMap((c) => [2, 3, 4, 5, 6].map((r) => [c + r, { num: "cur" }])), ["E7", { num: "cur" }], ["A7", { bold: true }], ["G1", { num: "pct", cls: "input" }]]),
};
const LA_LOCK_STEPS = () => {
    const F4 = isMac() ? "Cmd+T" : "F4", AS = isMac() ? "Cmd+Shift+T" : "Alt+=", mod = MOD();
    return {
        subtotal: {
            type: "guided", title: "Subtotal for one row", sheet: LA_ORDER_SHEET, start: [1, 3], cells: ["D2"],
            task: "In <code>D2</code>, multiply the price by the quantity.",
            concept: "A formula starts with <b>=</b>. Type <code>=</code>, then click <code>B2</code>, type <code>*</code> and click <code>C2</code>. Each reference gets its own colour so you can see what the formula reads.",
            keys: [["Start a formula", combo(["="])], ["Confirm and move down", combo(["Enter"])], ["Edit the cell again", K(["F2"], ["Ctrl", "U"])]],
            hints: ["Select D2 and type an equals sign.", "Type <code>=B2*C2</code>, or click the cells instead of typing their addresses.", "<code>=B2*C2</code>, then Enter."],
            check(S) {
                const raw = LA.f(S, "D2");
                if (!raw) return { ok: false, msg: "<b>D2 is still empty.</b> <span>Select it and type <code>=</code> to start a formula.</span>" };
                if (!raw.startsWith("=")) return { ok: false, msg: `<b>D2 holds a typed number.</b> <span>If the price changes it won't update. Write a formula that reads <code>B2</code> and <code>C2</code>.</span>` };
                const t = S.clone(); t.set("B2", 7);
                if (S.value("D2") === 54 && t.value("D2") === 84) return { ok: true, msg: "<b>Right: $54.00.</b> <span>Change the price in B2 and D2 follows it.</span>" };
                return { ok: false, msg: `<b>D2 shows ${fmtValue(S.value("D2"))}.</b> <span>Multiply the price in <code>B2</code> by the quantity in <code>C2</code>.</span>` };
            },
        },
        fill: {
            type: "guided", title: "Fill it down", sheet: "keep", start: [1, 3], cells: ["D3", "D4", "D5", "D6"],
            task: "Copy the formula from <code>D2</code> down to <code>D6</code> without retyping it.",
            concept: `Select <code>D2:D6</code> with <b>Shift+↓</b>, then press <b>${mod}+D</b> to fill down. Excel moves each reference down one row as it copies, so <code>D3</code> reads <code>B3*C3</code>.`,
            keys: [["Extend the selection", K(["Shift", "↓"], ["Shift", "↓"])], ["Fill down", K(["Ctrl", "D"], ["Cmd", "D"])]],
            hints: ["You don't need to type anything. Select the range first.", `With D2 selected, hold Shift and press ↓ four times, then press ${mod}+D.`, `Select D2:D6 and press ${mod}+D.`],
            check(S) {
                for (let r = 3; r <= 6; r++) {
                    const want = S.value("B" + r) * S.value("C" + r);
                    if (!S.isFormula("D" + r)) return { ok: false, msg: `<b>D${r} has no formula yet.</b> <span>Select D2:D6 with Shift+↓ and press ${mod}+D.</span>` };
                    if (Math.abs(S.value("D" + r) - want) > 1e-9) return { ok: false, msg: `<b>D${r} shows ${fmtValue(S.value("D" + r))}.</b> <span>It should be price times quantity for row ${r}.</span>` };
                }
                return { ok: true, msg: "<b>Five subtotals from one formula.</b> <span>Select D4 and look at the formula bar: the references moved to row 4.</span>" };
            },
        },
        predictSlide: {
            type: "predict", title: "What happens to G1?", kicker: "Predict",
            task: "Before you write the tax formula, predict what goes wrong with the obvious version.",
            sheet: { rows: 6, cols: 7, data: { ...Object.fromEntries(Object.entries(LA_ORDER).filter(([a]) => /^[A-G][1-5]$/.test(a))), D2: "=B2*C2", D3: "=B3*C3", D4: "=B4*C4", D5: "=B5*C5", E2: "=D2*G1" }, widths: { 0: 100, 5: 80, 6: 64 }, hdr: ["A1", "B1", "C1", "D1", "E1", "F1"], fmt: { G1: { num: "pct", cls: "input" }, B2: { num: "cur" }, B3: { num: "cur" }, B4: { num: "cur" }, B5: { num: "cur" }, D2: { num: "cur" }, D3: { num: "cur" }, D4: { num: "cur" }, D5: { num: "cur" }, E2: { num: "cur" }, E3: { num: "cur" }, E4: { num: "cur" }, E5: { num: "cur" } }, start: [1, 4] },
            question: "E2 holds <code>=D2*G1</code>. You fill it down to E4. What formula ends up in E4?",
            options: ["=D4*G1", "=D4*G3", "=D2*G1", "=D4*G4"], answer: 1,
            reveal: [["E3", "=D3*G2"], ["E4", "=D4*G3"], ["E5", "=D5*G4"]], showFormulas: true,
            explain: "Both references move down two rows, so G1 becomes G3. G3 is empty, which is why the tax shows $0.00.",
        },
        lock: {
            type: "guided", title: "Lock the tax rate", sheet: "keep", start: [1, 4], cells: ["E2", "E3", "E4", "E5", "E6"],
            task: "In <code>E2</code>, multiply the subtotal by the tax rate in <code>G1</code>. Then fill it down to <code>E6</code>.",
            concept: `When you fill down, <code>G1</code> would slide to <code>G2</code>, <code>G3</code> and so on. A <b>$</b> stops that: <code>$G$1</code> always means G1. While editing, put the cursor on the reference and press <b>${F4}</b> to add the dollar signs.`,
            extra: `<div class="card"><h3>What ${F4} cycles through</h3><div class="refdemo"><span>G1</span><span class="muted">moves both ways</span><span>$G$1</span><span class="muted">locked</span><span>G$1</span><span class="muted">row locked</span><span>$G1</span><span class="muted">column locked</span></div></div>`,
            keys: [["Cycle $ on a reference", K(["F4"], ["Cmd", "T"])], ["Fill down", K(["Ctrl", "D"], ["Cmd", "D"])]],
            hints: ["The rate is in one cell. Every row should read that same cell.", `Type <code>=D2*G1</code>, then press ${F4} so it reads <code>$G$1</code>, then fill down.`, `<code>=D2*$G$1</code> in E2, then select E2:E6 and press ${mod}+D.`],
            check(S) {
                const rate = S.value("G1");
                for (let r = 2; r <= 6; r++) {
                    const f = LA.f(S, "E" + r);
                    if (!f) return { ok: false, msg: r === 2 ? "<b>E2 is empty.</b> <span>Start with <code>=D2*</code> and point at G1.</span>" : `<b>E${r} is empty.</b> <span>Select E2:E6 and fill down.</span>` };
                    if (/\b0?\.08\b/.test(f)) return { ok: false, msg: `<b>E${r} has 0.08 typed into the formula.</b> <span>If the rate changes, every row needs editing. Point at <code>$G$1</code> instead.</span>` };
                    const slid = /(?<!\$)G\$?([2-9])/.exec(f) || /G([2-9])/.exec(f);
                    if (slid) return { ok: false, msg: `<b>E${r} shows ${fmtValue(S.value("E" + r), { num: "cur" })} because its formula reads <code>${f.slice(1)}</code>.</b> <span>The rate slid down to G${slid[1]}. Edit E2, put the cursor on G1, press ${F4}, then fill down again.</span>` };
                    if (Math.abs(S.value("E" + r) - S.value("D" + r) * rate) > 1e-9) return { ok: false, msg: `<b>E${r} shows ${fmtValue(S.value("E" + r))}.</b> <span>Multiply D${r} by the rate in G1.</span>` };
                }
                const t = S.clone(); t.set("G1", 0.1);
                if (Math.abs(t.value("E6") - t.value("D6") * 0.1) > 1e-9) return { ok: false, msg: "<b>Almost.</b> <span>The numbers are right, but the formula doesn't follow G1 when the rate changes.</span>" };
                return { ok: true, msg: "<b>Every row reads $G$1.</b> <span>Change the rate and all five tax cells follow.</span>" };
            },
        },
        total: {
            type: "guided", title: "Total the tax", sheet: "keep", start: [6, 4], cells: ["E7"],
            task: "In <code>E7</code>, add up the tax column.",
            concept: `<b>${AS}</b> is AutoSum. It guesses the range above the cell and writes <code>=SUM(E2:E6)</code> for you. Check the coloured range, then press Enter.`,
            keys: [["AutoSum", K(["Alt", "="], ["Cmd", "Shift", "T"])], ["Confirm", combo(["Enter"])]],
            hints: ["There's a shortcut that writes the SUM for you.", `Select E7 and press ${AS}, then Enter.`, "<code>=SUM(E2:E6)</code> in E7."],
            check(S) {
                const want = [2, 3, 4, 5, 6].reduce((s, r) => s + (S.value("E" + r) || 0), 0);
                if (!S.isFormula("E7")) return { ok: false, msg: `<b>E7 needs a formula.</b> <span>Select it and press ${AS}.</span>` };
                if (Math.abs(S.value("E7") - want) > 1e-9 || want === 0) return { ok: false, msg: `<b>E7 shows ${fmtValue(S.value("E7"))}.</b> <span>The range should cover E2 to E6.</span>` };
                return { ok: true, msg: `<b>Total tax: ${fmtValue(S.value("E7"), { num: "cur" })}.</b> <span>That's the lesson.</span>` };
            },
        },
    };
};

lessonDef({
    id: "lock-it", title: "Lock it with $", where: "Formulas, lesson 5", xp: 30, exit: "map",
    get steps() { const s = LA_LOCK_STEPS(); return [s.subtotal, s.fill, s.predictSlide, s.lock, s.total]; },
    after: {
        title: "Lesson complete",
        text: "You used an absolute reference to keep the tax rate fixed while the rest of the formula moved. Mixed references are next.",
        skills: [["Absolute references", 0, 62], ["Fill and copy", 48, 61]],
        review: [`Fill down, ${isMac() ? "Cmd+D" : "Ctrl+D"}`, `Cycle $ on a reference, ${isMac() ? "Cmd+T" : "F4"}`, `AutoSum, ${isMac() ? "Cmd+Shift+T" : "Alt+="}`, "Predict where a filled reference lands"],
    },
});

/* XLOOKUP intro: concept, predict, guided, choice, assemble, challenge, choice */
const LA_PRICES = { A1: "SKU", B1: "Item", C1: "Price", A2: "P-101", B2: "Notebook", C2: 4.5, A3: "P-102", B3: "Pens", C3: 1.2, A4: "P-103", B4: "Stapler", C4: 8, A5: "P-104", B5: "Folders", C5: 2.75, A6: "P-105", B6: "Tape", C6: 3.1 };
const LA_PRICE_FMT = { C2: { num: "cur" }, C3: { num: "cur" }, C4: { num: "cur" }, C5: { num: "cur" }, C6: { num: "cur" } };
const LA_PRICE_LOCK = Object.keys(LA_PRICES);
const LA_ORDERS = { E1: "Order SKU", F1: "Price", E2: "P-104", E3: "P-101", E4: "P-105", E5: "P-103" };
const laLookupExpect = (S, a) => {
    const key = String(S.value("E" + (Engine.parseAddr(a).r + 1))).toLowerCase();
    for (let r = 2; r <= 6; r++) if (String(S.value("A" + r)).toLowerCase() === key) return S.value("C" + r);
    return "#N/A";
};
const LA_XL = {
    concept: { type: "concept", illus: "lookup", title: "Find a value in a table", kicker: "New idea", concept: "<b>XLOOKUP</b> takes three things: what to look for, where to look, and what to bring back. It finds the first match in the look-in range and returns the value from the same row of the return range.", task: "Try a few SKUs on the right, including one that isn't in the table." },
    predict: {
        type: "predict", title: "Read it first", kicker: "Predict",
        task: "Read the formula in <code>E2</code> before it runs.",
        sheet: { rows: 7, cols: 6, data: { ...LA_PRICES, E1: "Result" }, widths: { 1: 96, 4: 200 }, hdr: ["A1", "B1", "C1", "E1"], fmt: { ...LA_PRICE_FMT, E2: { num: "cur" } }, start: [1, 4] },
        question: `What does <code>=XLOOKUP("P-102", A2:A6, C2:C6)</code> return?`,
        options: ["Pens", "$1.20", "P-102", "2"], answer: 1,
        reveal: [["E2", `=XLOOKUP("P-102", A2:A6, C2:C6)`]],
        explain: "P-102 is in row 3 of the look-in range, so XLOOKUP returns C3, the price.",
    },
    guided: {
        type: "guided", title: "Look up one price", kicker: "Do it",
        task: "In <code>F2</code>, look up the price of the SKU in <code>E2</code>.",
        concept: "Point at the cell rather than typing the SKU, so the formula still works when the order changes: <code>=XLOOKUP(E2, A2:A6, C2:C6)</code>.",
        keys: [["Extend a range while pointing", K(["Shift", "↓"], ["Shift", "↓"])], ["Edit the cell", K(["F2"], ["Ctrl", "U"])]],
        sheet: { rows: 7, cols: 6, data: { ...LA_PRICES, ...LA_ORDERS }, widths: { 1: 96, 4: 100 }, locked: [...LA_PRICE_LOCK, "E1", "F1", "E2", "E3", "E4", "E5"], hdr: ["A1", "B1", "C1", "E1", "F1"], fmt: { ...LA_PRICE_FMT, F2: { num: "cur" }, F3: { num: "cur" }, F4: { num: "cur" }, F5: { num: "cur" } }, start: [1, 5] },
        cells: ["F2"],
        hints: ["Start with <code>=XLOOKUP(</code> and click E2 for the first argument.", "The look-in range is the SKU column, A2:A6. The return range is the price column, C2:C6.", "<code>=XLOOKUP(E2, A2:A6, C2:C6)</code>"],
        check(S) {
            const f = LA.f(S, "F2");
            if (!f) return { ok: false, msg: "<b>F2 is empty.</b> <span>Type <code>=XLOOKUP(</code> to start.</span>" };
            if (/"P-10\d"/i.test(f)) return { ok: false, msg: `<b>F2 has the SKU typed in.</b> <span>Point at <code>E2</code> instead so the price follows the order.</span>` };
            if (Engine.isErr(S.value("F2"))) return { ok: false, msg: `<b>F2 shows ${S.value("F2")}.</b> <span>Check the look-in range covers A2:A6 and the return range covers C2:C6.</span>` };
            const T = S.clone(); T.set("C5", 3);
            if (S.value("F2") === 2.75 && T.value("F2") === 3) return { ok: true, msg: "<b>Folders cost $2.75.</b> <span>Change the price in C5 and F2 follows it.</span>" };
            if (S.value("F2") === "Folders") return { ok: false, msg: "<b>F2 shows the item name.</b> <span>The return range should be the price column, C2:C6, not B2:B6.</span>" };
            return { ok: false, msg: `<b>F2 shows ${fmtValue(S.value("F2"))}.</b> <span>The answer should be the price of P-104.</span>` };
        },
    },
    choice: {
        type: "choice", title: "Which range comes back?", kicker: "Check your understanding", cols: 3,
        question: "You want each order's item name. Which range is the return range?",
        options: [
            { label: "A2:A6", visual: LA.mini([["SKU", "Item", "Price"], ["P-101", "Notebook", "4.50"], ["P-102", "Pens", "1.20"], ["P-103", "Stapler", "8.00"]], (r, c) => r > 0 && c === 0), why: "That's the look-in range. It holds what you search for, not what you get back." },
            { label: "B2:B6", visual: LA.mini([["SKU", "Item", "Price"], ["P-101", "Notebook", "4.50"], ["P-102", "Pens", "1.20"], ["P-103", "Stapler", "8.00"]], (r, c) => r > 0 && c === 1, "ref2"), why: "The names are in column B, so B2:B6 is the return range." },
            { label: "A1:C6", visual: LA.mini([["SKU", "Item", "Price"], ["P-101", "Notebook", "4.50"], ["P-102", "Pens", "1.20"], ["P-103", "Stapler", "8.00"]], (r) => true, "ref3"), why: "That's the whole table. VLOOKUP takes a table; XLOOKUP takes one column to return." },
        ],
        answer: 1, explain: "The return range is the column with the answer in it. It needs the same number of rows as the look-in range.",
    },
    assemble: {
        type: "assemble", title: "Say what to show when it's missing", kicker: "Build the formula",
        task: "P-999 isn't in the price list. Build a formula for <code>F2</code> that shows <code>Not found</code> instead of <code>#N/A</code>.",
        concept: "XLOOKUP's fourth argument is what to return when nothing matches.",
        sheet: { rows: 7, cols: 6, data: { ...LA_PRICES, E1: "Order SKU", F1: "Price", E2: "P-999" }, widths: { 1: 96, 4: 100 }, hdr: ["A1", "B1", "C1", "E1", "F1"], fmt: { ...LA_PRICE_FMT, F2: { num: "cur" } }, start: [1, 5] },
        target: "F2",
        tokens: ["XLOOKUP(", "E2", ", ", "A2:A6", ", ", "C2:C6", ", ", `"Not found"`, ")"],
        extra: ["B2:B6", "VLOOKUP(", "FALSE"],
        expect: (S) => { const k = String(S.value("E2")); for (let r = 2; r <= 6; r++) if (S.value("A" + r) === k) return S.value("C" + r); return "Not found"; },
        perturb: [{ label: "E2 changed to P-103", apply: (S) => S.set("E2", "P-103"), tip: "The formula should still look up whatever is in E2." }],
        hints: ["Same three arguments as before, then one more.", `The last argument is the text <code>"Not found"</code>, before the closing bracket.`],
        explain: "When the SKU exists you get its price. When it doesn't, you get the message.",
    },
    challenge: {
        type: "challenge", title: "Price the whole order", kicker: "Challenge",
        task: "Fill <code>F2:F5</code> with the price of each SKU in column E. Use any lookup you like.",
        sheet: { rows: 7, cols: 6, data: { ...LA_PRICES, ...LA_ORDERS }, widths: { 1: 96, 4: 100 }, locked: [...LA_PRICE_LOCK, "E1", "F1", "E2", "E3", "E4", "E5"], hdr: ["A1", "B1", "C1", "E1", "F1"], fmt: { ...LA_PRICE_FMT, F2: { num: "cur" }, F3: { num: "cur" }, F4: { num: "cur" }, F5: { num: "cur" } }, start: [1, 5] },
        target: ["F2", "F3", "F4", "F5"], fmt: { num: "cur" },
        expect: laLookupExpect,
        perturb: [
            { label: "the price of P-101 changed to $5.00", apply: (S) => S.set("C2", 5) },
            { label: "P-102 and P-104 swapped rows in the price list", apply: (S) => { S.set("A3", "P-104"); S.set("B3", "Folders"); S.set("C3", 2.75); S.set("A5", "P-102"); S.set("B5", "Pens"); S.set("C5", 1.2); }, tip: "Lock the table ranges with $ so they don't slide when you fill down." },
        ],
        wrongTip: "If the rows above are right, the ranges probably slid when you filled down. Lock them with $.",
        hints: ["Write the formula once in F2 so it works when filled down.", `The ranges need dollar signs: <code>$A$2:$A$6</code> and <code>$C$2:$C$6</code>. Then fill down with ${MOD()}+D.`, "<code>=XLOOKUP(E2, $A$2:$A$6, $C$2:$C$6)</code>, filled down to F5."],
        solutions: [{ f: "=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)", share: 58 }, { f: "=VLOOKUP(E2,$A$2:$C$6,3,FALSE)", share: 24 }, { f: "=INDEX($C$2:$C$6,MATCH(E2,$A$2:$A$6,0))", share: 14 }],
        lengths: [[24, 40], [28, 210], [32, 1220], [36, 640], [40, 380], [44, 150], [60, 90]],
    },
    recall: {
        type: "choice", title: "Why XLOOKUP?", kicker: "Recall", cols: 1,
        question: "A colleague's VLOOKUP returns the wrong price but no error. What's the most likely cause?",
        options: [
            { label: "The fourth argument was left out, so it used approximate match", why: "Right. Without FALSE, VLOOKUP finds the closest smaller value in a list it assumes is sorted." },
            { label: "The SKU column isn't the first column of the table", why: "That would usually return #N/A rather than a wrong value." },
            { label: "The table has a header row", why: "Headers don't cause wrong matches." },
        ],
        answer: 0, explain: "XLOOKUP uses exact match by default, which is one reason to prefer it.",
    },
};
lessonDef({
    id: "xlookup-intro", title: "Look it up", where: "Lookups, lesson 1", xp: 40, exit: "map",
    steps: [LA_XL.concept, LA_XL.predict, LA_XL.guided, LA_XL.choice, LA_XL.assemble, LA_XL.challenge, LA_XL.recall],
    after: {
        title: "Lesson complete",
        text: "You can find a value by key, handle missing keys and fill a lookup down a column. Next you'll look up across sheets.",
        skills: [["Lookups", 12, 46], ["Absolute references", 62, 66]],
        review: ["XLOOKUP argument order", "The not-found argument", "VLOOKUP's approximate match default"],
    },
});

/* ======================= Demo steps per type ======================= */
const LA_SALES = { A1: "Region", B1: "Rep", C1: "Revenue", A2: "North", B2: "Ana", C2: 1200, A3: "South", B3: "Ben", C3: 950, A4: "North", B4: "Chen", C4: 780, A5: "East", B5: "Dee", C5: 1430, A6: "North", B6: "Eli", C6: 610, A7: "West", B7: "Fay", C7: 1105, A8: "South", B8: "Gus", C8: 870 };
const LA_SALES_LOCK = Object.keys(LA_SALES);
const laNorth = (S) => { let t = 0; for (let r = 2; r <= 8; r++) if (String(S.value("A" + r)).toLowerCase() === "north") t += S.value("C" + r) || 0; return t; };

const LA_DEMOS = {
    explore: [
        {
            type: "explore", title: "Watch the discount start", kicker: "Explore",
            task: "Orders of 100 units or more get 10% off. Drag the quantity and watch the total.",
            concept: "<code>D2</code> holds <code>=IF(B2>=100, B2*C2*0.9, B2*C2)</code>.",
            sheet: { rows: 3, cols: 4, data: { A1: "Order", B1: "Qty", C1: "Unit price", D1: "Total", A2: "Pens", B2: 80, C2: 1.2, D2: "=IF(B2>=100, B2*C2*0.9, B2*C2)" }, hdr: ["A1", "B1", "C1", "D1"], fmt: { C2: { num: "cur" }, D2: { num: "cur" }, B2: { cls: "input" } }, locked: ["A1", "B1", "C1", "D1", "A2", "C2", "D2"], start: [1, 1] },
            input: { cell: "B2", min: 80, max: 120, label: "Quantity" },
            watch: { cells: ["B2", "D2"], names: ["Qty", "Total"], label: "Quantity and total", fmt: {}, max: 140 },
            question: "What happens to the total when the quantity goes from 99 to 100?",
            options: ["It goes up by $1.20", "It drops, because the discount starts", "Nothing changes", "It doubles"],
            answer: 1, explain: "99 units cost $118.80. 100 units cost $108.00 because the IF switches to the discounted branch.",
            miss: "Move the slider one step at a time around 100 and watch D2.",
            hints: ["Watch D2 as the quantity crosses 100.", "At 99, D2 is $118.80. Move to 100 and read it again."],
        },
        {
            type: "explore", title: "Rounding to places", kicker: "Explore",
            task: "Change how many decimal places ROUND keeps, and watch the result.",
            concept: "<code>C2</code> holds <code>=ROUND(A2, B2)</code>.",
            sheet: { rows: 3, cols: 3, data: { A1: "Value", B1: "Places", C1: "Rounded", A2: 1234.5678, B2: 2, C2: "=ROUND(A2, B2)" }, hdr: ["A1", "B1", "C1"], fmt: { B2: { cls: "input" } }, locked: ["A1", "B1", "C1", "A2", "C2"], widths: { 0: 110, 2: 110 }, start: [1, 1] },
            input: { cell: "B2", min: -3, max: 3, label: "Places" },
            watch: { cells: ["A2", "C2"], names: ["Value", "Rounded"], label: "Before and after" },
            question: "What does a negative number of places do?",
            options: ["Gives an error", "Rounds to tens, hundreds and thousands", "Rounds down only", "Adds decimal places"],
            answer: 1, explain: "ROUND(A2, -2) rounds to the nearest hundred, so 1234.5678 becomes 1200.",
        },
    ],
    fix: [
        {
            type: "fix", title: "Fix the order sheet", kicker: "Fix the sheet",
            task: "Four problems were reported in this order sheet. Find each one and fix it. The price list is in <code>G3:H8</code>.",
            sheet: {
                rows: 9, cols: 8, widths: { 0: 64, 4: 76, 5: 84, 6: 64, 7: 70 },
                data: {
                    A1: "SKU", B1: "Qty", C1: "Price", D1: "Subtotal", E1: "Tax", F1: "Shipping", G1: "Tax rate", H1: 0.08,
                    G3: "SKU", H3: "Price", G4: 104, H4: 2.75, G5: 101, H5: 4.5, G6: 103, H6: 8, G7: 102, H7: 1.2, G8: 105, H8: 3.1,
                    A2: 101, A3: 102, A4: 103, A5: 104, A6: 105, B2: 12, B3: 40, B4: 3, B5: 20, B6: 15,
                    C2: "=VLOOKUP(A2,$G$4:$H$8,2,FALSE)", C3: "=VLOOKUP(A3,$G$4:$H$8,2,FALSE)", C4: "=VLOOKUP(A4,$G$4:$H$8,2)", C5: "=VLOOKUP(A5,$G$4:$H$8,2,FALSE)", C6: "=VLOOKUP(A6,$G$4:$H$8,2,FALSE)",
                    D2: "=B2*C2", D3: "=B3*C3", D4: "=B4*C4", D5: "=B5*C5", D6: "=B6*#REF!",
                    E2: "=D2*$H$1", E3: "=D3*$H$1", E4: "=D4*H2", E5: "=D5*$H$1", E6: "=D6*$H$1",
                    F2: 6, F3: 4, F4: 9, F5: "'12", F6: 5,
                    A8: "Total", D8: "=SUM(D2:D6)", E8: "=SUM(E2:E6)", F8: "=SUM(F2:F6)",
                },
                hdr: ["A1", "B1", "C1", "D1", "E1", "F1", "G3", "H3"],
                fmt: Object.fromEntries([...["C", "D", "E", "F"].flatMap((c) => [2, 3, 4, 5, 6, 8].map((r) => [c + r, { num: "cur" }])), ...[4, 5, 6, 7, 8].map((r) => ["H" + r, { num: "cur" }]), ["H1", { num: "pct", cls: "input" }], ["A8", { bold: true }], ["G1", { cls: "hdr" }]]),
                locked: ["A1", "B1", "C1", "D1", "E1", "F1", "G1", "H1", "G3", "H3", "G4", "G5", "G6", "G7", "G8", "H4", "H5", "H6", "H7", "H8"],
                start: [1, 2],
            },
            issues: [
                { cell: "C4", symptom: "The stapler (SKU 103) is priced at $1.20, but the price list says $8.00.", fixed: (S) => { if (S.value("C4") !== 8) return false; const T = S.clone(); T.set("H6", 9); const U = S.clone(); U.set("A4", 104); return T.value("C4") === 9 && U.value("C4") === 2.75; }, hint: "Compare C4's formula with C3's. One argument is missing.", answer: "Add FALSE as the fourth argument: <code>=VLOOKUP(A4,$G$4:$H$8,2,FALSE)</code>.", why: "Without FALSE, VLOOKUP uses approximate match on an unsorted list and picks the wrong row." },
                { cell: "E4", symptom: "One tax amount shows $0.00.", fixed: (S) => { const T = S.clone(); T.set("H1", 0.1); return LA.near(S.value("E4"), S.value("D4") * S.value("H1")) && LA.near(T.value("E4"), T.value("D4") * 0.1); }, hint: "E4 reads H2, which is empty. The rate is in H1.", answer: "<code>=D4*$H$1</code>", why: "The rate reference slid when the formula was copied. $H$1 keeps it on the rate." },
                { cell: "D6", symptom: "The tape subtotal shows #REF!, and so does its tax.", fixed: (S) => !LA.f(S, "D6").includes("#REF!") && LA.near(S.value("D6"), S.value("B6") * S.value("C6")), hint: "A column this formula used was deleted. Rebuild it from the row above.", answer: "<code>=B6*C6</code>", why: "#REF! means the formula points at a cell that no longer exists. Rewrite the reference." },
                { cell: "F5", symptom: "Shipping should total $36.00, but F8 shows $24.00.", fixed: (S) => typeof S.value("F5") === "number", hint: "F5 is aligned to the left. Numbers align right; text aligns left.", answer: "Select F5 and type <code>12</code> to replace the text.", why: "F5 held 12 stored as text, which SUM skips. Retyping it stores a number." },
            ],
            done: "Every subtotal follows its price, the rate is locked, and SUM sees every number.",
        },
    ],
    challenge: [
        {
            type: "challenge", title: "North region revenue", kicker: "Challenge",
            task: "In <code>E2</code>, write a formula for the total revenue of the North region.",
            sheet: { rows: 9, cols: 5, data: { ...LA_SALES, E1: "North total" }, widths: { 4: 110 }, hdr: ["A1", "B1", "C1", "E1"], locked: [...LA_SALES_LOCK, "E1"], fmt: { ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => ["C" + r, { num: "cur" }])), E2: { num: "cur" } }, start: [1, 4] },
            target: ["E2"], fmt: { num: "cur" },
            expect: (S) => laNorth(S),
            perturb: [
                { label: "A3 changed from South to North", apply: (S) => S.set("A3", "North"), tip: "Adding the North cells one by one only works for today's data. A conditional sum follows the labels." },
                { label: "Ana's revenue changed to $1,500", apply: (S) => S.set("C2", 1500) },
            ],
            banned: [{ re: /^=\s*2590\s*$/, msg: "<b>E2 has the answer typed in.</b> <span>Write a formula so it changes when the data does.</span>" }],
            hints: ["You want to add revenue only where the region is North.", `SUMIF takes a range to test, the condition and the range to add: <code>=SUMIF(A2:A8, "North", ...)</code>.`, `<code>=SUMIF(A2:A8,"North",C2:C8)</code>`],
            solutions: [{ f: `=SUMIF(A2:A8,"North",C2:C8)`, share: 71 }, { f: `=SUMIFS(C2:C8,A2:A8,"North")`, share: 19 }, { f: `=SUM(IF(A2:A8="North",C2:C8))`, share: 6 }],
            lengths: [[22, 60], [26, 1840], [30, 520], [34, 210], [40, 90], [60, 140]],
        },
    ],
    assemble: [
        {
            type: "assemble", title: "Count the big orders", kicker: "Build the formula",
            task: "Build a formula for <code>E2</code> that counts orders over $1,000.",
            sheet: { rows: 9, cols: 5, data: { ...LA_SALES, E1: "Over $1,000" }, widths: { 4: 110 }, hdr: ["A1", "B1", "C1", "E1"], fmt: Object.fromEntries([2, 3, 4, 5, 6, 7, 8].map((r) => ["C" + r, { num: "cur" }])), start: [1, 4] },
            target: "E2",
            tokens: ["COUNTIF(", "C2:C8", ", ", `">1000"`, ")"],
            extra: ["SUMIF(", "A2:A8", `"North"`],
            expect: (S) => { let n = 0; for (let r = 2; r <= 8; r++) if (S.value("C" + r) > 1000) n++; return n; },
            perturb: [{ label: "Chen's revenue rose to $1,780", apply: (S) => S.set("C4", 1780) }],
            hints: ["You're counting, not adding.", `COUNTIF takes the range and then the condition in quotes.`],
            explain: "Ana, Dee and Fay each sold more than $1,000.",
        },
    ],
    choice: [
        {
            type: "choice", title: "Pick the chart", kicker: "Choose", cols: 4,
            task: "The data is six monthly totals. The point of the chart is whether revenue is rising.",
            hints: ["Think about what the horizontal axis would be.", "Months are in order, and the trend across them is what matters."],
            question: "You want to show monthly revenue from January to June. Which chart reads best?",
            options: [
                { label: "Line", visual: LA.chart("line", [5, 7, 6, 9, 11, 10]), why: "A line shows change over time, and the eye follows it left to right." },
                { label: "Pie", visual: LA.chart("pie", [5, 7, 6, 9, 11, 10]), why: "Six slices of similar size are hard to compare, and a pie hides the order of months." },
                { label: "Scatter", visual: LA.chart("scatter", [5, 7, 6, 9, 11, 10, 8, 4]), why: "Scatter compares two numeric measures. Months are a sequence, not a measure." },
                { label: "Column", visual: LA.chart("column", [5, 7, 6, 9, 11, 10]), why: "Columns work too, but a line shows the trend more directly, and it scales better to a full year." },
            ],
            answer: 0, explain: "Use a line when the horizontal axis is time and the trend is the point.",
        },
    ],
    concept: [
        { type: "concept", illus: "refs", title: "Relative and absolute references", kicker: "New idea", concept: "A reference without dollar signs moves when you copy the formula. A <b>$</b> before the column letter or the row number stops that part from moving.", task: "Cycle through the four forms on the right and see where each copy points." },
        { type: "concept", illus: "precedence", title: "Order of operations", kicker: "New idea", concept: "Excel multiplies and divides before it adds and subtracts. Brackets go first of all.", task: "Switch between the two formulas and compare the results." },
    ],
};

/* ======================= Lesson type catalogue ======================= */
const laDemo = (title, steps, xp) => () => ({ title, where: "Lesson type demo", xp: xp ?? steps.length * 5, exit: "lessontypes", steps, after: { title: "Demo complete", text: "In the path, this type sits alongside others in a five to eight step lesson." } });

lessonType({
    id: "concept", label: "Concept", icon: "lightbulb", family: "learn", xp: "No XP on its own",
    desc: "A short explanation with a small live example to play with.",
    how: "One idea per card, two or three sentences, and an interactive illustration: cycle a reference, toggle brackets, pick a lookup key.",
    checks: "Not checked. Continue is available straight away.",
    mobile: true, used: "The first step of most path lessons, and before any new function.",
    demo: laDemo("Concept cards", [LA_DEMOS.concept[0], LA_DEMOS.concept[1], LA_XL.concept]),
});
lessonType({
    id: "guided", label: "Guided build", icon: "footprints", family: "learn", xp: "Part of the lesson's XP",
    desc: "One task at a time in a live sheet, checked on the result rather than the keystrokes.",
    how: "The coach panel gives the task, the idea and the keys. The sheet carries over between steps, so a lesson builds one small model.",
    checks: "Values compared with the expected result, then re-run with a changed input to catch typed answers. Known mistakes (missing $, typed rates, ranges one row short) get their own message.",
    mobile: false, used: "The core of every path lesson.",
    demo: () => { const s = LA_LOCK_STEPS(); return laDemo("Guided build", [s.subtotal, s.fill, s.lock])(); },
});
lessonType({
    id: "predict", label: "Predict", icon: "eye", family: "learn", xp: "Part of the lesson's XP",
    desc: "Read a formula and predict what it returns or where a filled reference lands, then watch it happen.",
    how: "Pick an option or type a value. The sheet then runs the formula or fills it down so the answer appears in place.",
    checks: "Compared with the answer. A wrong guess still reveals and explains, and counts as a miss for the review schedule.",
    mobile: true, used: "Before a guided step that has a common trap, and in review.",
    demo: () => { const s = LA_LOCK_STEPS(); return laDemo("Predict", [s.predictSlide, LA_XL.predict])(); },
});
lessonType({
    id: "explore", label: "Explore", icon: "sliders-horizontal", family: "learn", xp: "Part of the lesson's XP",
    desc: "Move an input and watch the sheet recalculate, then answer a question about what changed.",
    how: "A slider drives one input cell. Bars show the watched cells. The question unlocks after the input has been moved.",
    checks: "Multiple choice on the observation. The slider must be moved before checking.",
    mobile: true, used: "IF thresholds, rounding, what-if questions and anywhere the behaviour is easier seen than told.",
    demo: laDemo("Explore", LA_DEMOS.explore),
});
lessonType({
    id: "fix", label: "Fix the sheet", icon: "wrench", family: "apply", xp: "10 XP per problem",
    desc: "A sheet with planted problems and a list of symptoms. Find each cause and fix it.",
    how: "Symptoms are written the way a colleague would report them. Each one ticks off when its cell is fixed, with a line on why it broke.",
    checks: "Each problem has its own detector, and fixes are re-run with changed inputs, so retyping the right number doesn't count.",
    mobile: false, used: "End of a world, review sessions and the Errors world. Teachers can build them from real class mistakes.",
    demo: laDemo("Fix the sheet", LA_DEMOS.fix, 40),
});
lessonType({
    id: "challenge", label: "Formula challenge", icon: "flask-conical", family: "apply", xp: "Lesson XP plus 5 for a short solution",
    desc: "An open problem with any correct method accepted. After solving, compare your formula with everyone else's.",
    how: "No step-by-step help unless asked. After a pass, a histogram of formula lengths and the most common solutions appear.",
    checks: "Values compared on the current data, then on perturbed copies (changed labels, prices, sort order). Typed answers and hand-picked cells fail with a specific message.",
    mobile: false, used: "The apply step near the end of a lesson, the daily puzzle and case levels.",
    demo: laDemo("Formula challenge", [LA_DEMOS.challenge[0], LA_XL.challenge], 30),
});
lessonType({
    id: "assemble", label: "Assemble", icon: "puzzle", family: "learn", xp: "Part of the lesson's XP",
    desc: "Build a formula by tapping tokens in order. The result previews as you go.",
    how: "Tokens include a few distractors. Tapping a placed token takes it back. Works with touch and keyboard.",
    checks: "The built formula runs in the sheet and is checked on its value and on a changed input, so any working order passes.",
    mobile: true, used: "Function syntax, the mobile companion and review, where typing a formula is slow.",
    demo: laDemo("Assemble", [LA_DEMOS.assemble[0], LA_XL.assemble]),
});
lessonType({
    id: "choice", label: "Choice", icon: "list-checks", family: "learn", xp: "Part of the lesson's XP",
    desc: "Multiple choice with visual options, such as charts or highlighted ranges. Used only where a grid adds nothing.",
    how: "Two to four options, each with a reason that appears after answering.",
    checks: "One right answer. A wrong pick shows why it's wrong and lets you try again.",
    mobile: true, used: "Chart choice, reading ranges and the recall step at the end of a lesson.",
    demo: laDemo("Choice", [LA_DEMOS.choice[0], LA_XL.choice, LA_XL.recall]),
});
