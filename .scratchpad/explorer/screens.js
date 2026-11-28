/* Screens from the first explorer pass, registered with the shell and reading DATA. */

/* =================== PATH / MAP =================== */
const MAP_COLS = [1, 3, 5, 7];
function worldNodes(w) {
    return w.lessons.map((l, i) => {
        const row = Math.floor(i / 4), k = i % 4;
        const c = row % 2 ? MAP_COLS[3 - k] : MAP_COLS[k];
        return { ...l, c, r: 1 + row * 2 };
    });
}
function pathCells(nodes) {
    const set = new Map();
    for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i], b = nodes[i + 1];
        const done = a.state === "done" && b.state !== "locked";
        let c = a.c, r = a.r;
        while (r !== b.r) { r += Math.sign(b.r - r); set.set(c + "," + r, done || set.get(c + "," + r)); }
        while (c !== b.c) { c += Math.sign(b.c - c); set.set(c + "," + r, done || set.get(c + "," + r)); }
    }
    return set;
}

function initMap(el, params) {
    const wi = params.world ? params.world - 1 : 2;
    const W = DATA.worlds[wi];
    const NODES = worldNodes(W);
    const COLS = 9, ROWS = NODES[NODES.length - 1].r + 2;
    const done = W.lessons.filter((l) => l.state === "done").length;
    const lg = DATA.league.slice(0, 6);
    el.innerHTML = `
    <div class="map">
      <div class="map-main">
        <div class="world-head enter">
          <div>
            <div class="wn">Sheet ${W.n} of ${DATA.worlds.length}</div>
            <h1>${W.name}</h1>
            <p>${W.blurb}</p>
          </div>
          <div class="prog">${done} of ${W.lessons.length} lessons<div class="databar"><i style="width:${W.pct}%"></i></div></div>
        </div>
        <div class="maptip"><span>Move with ${combo(["←", "↑", "→", "↓"])}</span><span>Open with ${combo(["Enter"])}</span><span>Next world with ${K(["Ctrl", "PgDn"], ["Option", "→"])}</span></div>
        <div class="mapgrid-wrap"><div class="mapgrid" id="mapgrid" tabindex="0" aria-label="Lesson path"></div></div>
        <div class="worldtabs">${DATA.worlds.map((w, i) => `<button class="${i === wi ? "on" : ""}" data-go="map" data-p='{"world":${w.n}}'>${w.pct === 100 ? ic("check") : ""}${w.n}. ${w.name}<span class="pct">${w.pct}%</span></button>`).join("")}</div>
      </div>
      <aside class="rail">
        <div class="card">
          <div class="goal-ring"><div class="ring" style="--p:${Math.round((DATA.user.xpToday / DATA.user.dailyGoal) * 100)}" data-l="${DATA.user.xpToday}/${DATA.user.dailyGoal}"></div><div><h3 style="margin:0">Daily goal</h3><div class="muted small">${DATA.user.dailyGoal - DATA.user.xpToday} XP to go. One lesson will do it.</div></div></div>
          <div class="week">${["M", "T", "W", "T", "F", "S", "S"].map((d, i) => `<div>${d}<i class="${i < 2 ? "on" : i === 2 ? "today" : ""}"></i></div>`).join("")}</div>
        </div>
        <div class="card league">
          <h3>Currency league <span class="muted small" style="font-weight:400">3 days left</span></h3>
          <table>${lg.map((p, i) => `<tr class="${p.me ? "me" : ""} ${i === 4 ? "cut" : ""}"><td>${i + 1}</td><td>${p.name}</td><td>${p.xp.toLocaleString()}</td></tr>`).join("")}</table>
          <button class="btn ghost small" data-go="leagues" style="padding:8px 0 0">See the whole league</button>
        </div>
        <div class="card teaser">
          <h3 style="margin:0">Daily formula #${DATA.daily[0].n}</h3>
          <div class="small" style="opacity:.75">${DATA.daily[0].title}. One formula, six rows.</div>
          <div class="minigrid">${Array.from({ length: 18 }, (_, i) => `<i class="${[3, 8, 13, 14].includes(i) ? "y" : ""}"></i>`).join("")}</div>
          <button class="btn" data-go="daily">Play today's puzzle</button>
        </div>
      </aside>
    </div>`;

    const g = $("#mapgrid", el);
    g.style.gridTemplateColumns = `34px repeat(${COLS}, var(--cw))`;
    const pc = pathCells(NODES);
    let html = `<div class="mh top"></div>`;
    for (let c = 0; c < COLS; c++) html += `<div class="mh top" data-hc="${c}">${Engine.colName(c)}</div>`;
    for (let r = 0; r < ROWS; r++) {
        html += `<div class="mh" data-hr="${r}">${r + 1}</div>`;
        for (let c = 0; c < COLS; c++) {
            const k = c + "," + r;
            const cls = ["mc", r % 2 ? "band" : "", pc.has(k) ? "pathcell" : "", pc.get(k) ? "done" : ""].join(" ");
            html += `<div class="${cls}" data-c="${c}" data-r="${r}"></div>`;
        }
    }
    g.innerHTML = html + `<div class="mapcursor"></div><div class="mappop"></div>`;
    NODES.forEach((n, i) => {
        const cell = $(`.mc[data-c="${n.c}"][data-r="${n.r}"]`, g);
        const cls = ["node", n.state, n.boss ? "boss" : ""].join(" ");
        cell.innerHTML = `<div class="${cls}" data-i="${i}">${ic(n.state === "done" ? "check" : n.icon)}<span class="nm">${n.t}</span></div>`;
    });

    let sel = Math.max(0, NODES.findIndex((n) => n.state === "now"));
    const place = () => {
        const n = NODES[sel];
        const cell = $(`.mc[data-c="${n.c}"][data-r="${n.r}"]`, g);
        const cur = $(".mapcursor", g), pop = $(".mappop", g);
        cur.style.cssText = `left:${cell.offsetLeft - 1}px;top:${cell.offsetTop - 1}px;width:${cell.offsetWidth + 1}px;height:${cell.offsetHeight + 1}px`;
        const right = n.c < 5;
        pop.style.left = (right ? cell.offsetLeft + cell.offsetWidth + 12 : cell.offsetLeft - 292) + "px";
        pop.style.top = Math.max(4, Math.min(cell.offsetTop - 10, g.offsetHeight - 250)) + "px";
        const a = Engine.addr(n.r, n.c);
        const target = n.boss ? "arena" : "lesson";
        const action = n.state === "now" ? `<button class="btn primary" data-go="${target}">${ic("play")}Start lesson</button>` : n.state === "done" ? `<button class="btn" data-go="${target}">${ic("rotate-ccw")}Practise again</button>` : `<span class="muted small">${ic("lock")} Finish the lessons before this one to open it.</span>`;
        pop.innerHTML = `<div class="addr">${W.name.replace(/\s/g, "")}!${a}${n.boss ? ", boss case" : n.review ? ", review" : ""}</div><h3>${n.t}</h3><p>${n.desc}</p>
          <div class="meta"><span class="chip">${ic("clock")} ${n.mins} min</span><span class="chip">${ic("sigma")} ${n.xp} XP</span>${n.score ? `<span class="chip good">${ic("check")} ${n.score}%</span>` : ""}</div>
          <div class="row">${action}</div>`;
        $$(".mh", g).forEach((h) => h.classList.toggle("hl", +h.dataset.hc === n.c || +h.dataset.hr === n.r));
        setLoc(W.name.replace(/\s/g, "") + "!" + a, `=LESSON("${n.t}")`);
    };
    const moveDir = (dc, dr) => {
        const n = NODES[sel];
        let best = -1, bestD = 1e9;
        NODES.forEach((m, i) => {
            if (i === sel) return;
            const vc = m.c - n.c, vr = m.r - n.r;
            if ((dc && Math.sign(vc) !== dc) || (dr && Math.sign(vr) !== dr)) return;
            const d = dc ? Math.abs(vc) + Math.abs(vr) * 3 : Math.abs(vr) + Math.abs(vc) * 3;
            if (d < bestD) { bestD = d; best = i; }
        });
        if (best >= 0) { sel = best; place(); }
    };
    g.addEventListener("keydown", (e) => {
        const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if ((e.ctrlKey && (e.key === "PageDown" || e.key === "PageUp")) || (e.altKey && m && !m[1])) {
            e.preventDefault();
            const dir = e.key === "PageDown" || e.key === "ArrowRight" ? 1 : -1;
            const nw = Math.min(DATA.worlds.length, Math.max(1, W.n + dir));
            if (nw !== W.n) go("map", { world: nw });
            return;
        }
        if (m) { e.preventDefault(); moveDir(...m); }
        if (e.key === "Enter" && NODES[sel].state !== "locked") go(NODES[sel].boss ? "arena" : "lesson");
    });
    g.addEventListener("click", (e) => {
        const n = e.target.closest(".node");
        if (n) { sel = +n.dataset.i; place(); g.focus(); }
    });
    requestAnimationFrame(place);
}

/* =================== LESSON =================== */
const LESSON_DATA = {
    A1: "Item", B1: "Price", C1: "Qty", D1: "Subtotal", E1: "Tax", F1: "Tax rate", G1: 0.08,
    A2: "Notebook", B2: 4.5, C2: 12,
    A3: "Pens", B3: 1.2, C3: 40,
    A4: "Stapler", B4: 8, C4: 3,
    A5: "Folders", B5: 2.75, C5: 20,
    A6: "Tape", B6: 3.1, C6: 15,
    A7: "Total",
};
function lessonSteps() {
    const mod = MOD();
    return [
        {
            title: "Subtotal for one row",
            task: "In <code>D2</code>, multiply the price by the quantity.",
            concept: "A formula starts with <b>=</b>. Type <code>=</code>, then click <code>B2</code>, type <code>*</code> and click <code>C2</code>. Each reference gets its own colour so you can see what the formula reads.",
            keys: [["Start a formula", combo(["="])], ["Confirm and move down", combo(["Enter"])], ["Edit the cell again", K(["F2"], ["Ctrl", "U"])]],
            start: [1, 3],
            check(S) {
                const raw = String(S.get("D2") || "");
                if (!raw) return { ok: false, msg: "<b>D2 is still empty.</b> <span>Select it and type <code>=</code> to start a formula.</span>" };
                if (!raw.startsWith("=")) return { ok: false, msg: `<b>D2 holds a typed number.</b> <span>If the price changes it won't update. Write a formula that reads <code>B2</code> and <code>C2</code>.</span>` };
                const t = S.clone(); t.set("B2", 7);
                if (S.value("D2") === 54 && t.value("D2") === 84) return { ok: true, msg: "<b>Right: $54.00.</b> <span>Change the price in B2 and D2 follows it.</span>" };
                return { ok: false, msg: `<b>D2 shows ${fmtValue(S.value("D2"))}.</b> <span>Multiply the price in <code>B2</code> by the quantity in <code>C2</code>.</span>` };
            },
        },
        {
            title: "Fill it down",
            task: "Copy the formula from <code>D2</code> down to <code>D6</code> without retyping it.",
            concept: `Select <code>D2:D6</code> with <b>Shift+↓</b>, then press <b>${mod}+D</b> to fill down. Excel moves each reference down one row as it copies, so <code>D3</code> reads <code>B3*C3</code>.`,
            keys: [["Extend the selection", K(["Shift", "↓"], ["Shift", "↓"])], ["Fill down", K(["Ctrl", "D"], ["Cmd", "D"])]],
            start: [1, 3],
            check(S) {
                for (let r = 3; r <= 6; r++) {
                    const want = S.value("B" + r) * S.value("C" + r);
                    if (!S.isFormula("D" + r)) return { ok: false, msg: `<b>D${r} has no formula yet.</b> <span>Select D2:D6 with Shift+↓ and press ${mod}+D.</span>` };
                    if (Math.abs(S.value("D" + r) - want) > 1e-9) return { ok: false, msg: `<b>D${r} shows ${fmtValue(S.value("D" + r))}.</b> <span>It should be price times quantity for row ${r}.</span>` };
                }
                return { ok: true, msg: "<b>Five subtotals from one formula.</b> <span>Look at D4 in the formula bar: the references moved to row 4.</span>" };
            },
        },
        {
            title: "Lock the tax rate",
            task: "In <code>E2</code>, multiply the subtotal by the tax rate in <code>G1</code>. Then fill it down to <code>E6</code>.",
            concept: `When you fill down, <code>G1</code> would slide to <code>G2</code>, <code>G3</code> and so on. A <b>$</b> stops that: <code>$G$1</code> always means G1. While editing, put the cursor on the reference and press <b>${isMac() ? "Cmd+T" : "F4"}</b> to add the dollar signs.`,
            refdemo: true,
            keys: [["Cycle $ on a reference", K(["F4"], ["Cmd", "T"])], ["Fill down", K(["Ctrl", "D"], ["Cmd", "D"])]],
            start: [1, 4],
            check(S) {
                const rate = S.value("G1");
                for (let r = 2; r <= 6; r++) {
                    const f = String(S.get("E" + r) || "");
                    if (!f) return { ok: false, msg: r === 2 ? "<b>E2 is empty.</b> <span>Start with <code>=D2*</code> and point at G1.</span>" : `<b>E${r} is empty.</b> <span>Select E2:E6 and fill down.</span>` };
                    if (/\b0?\.08\b/.test(f)) return { ok: false, msg: `<b>E${r} has 0.08 typed into the formula.</b> <span>If the rate changes, every row needs editing. Point at <code>$G$1</code> instead.</span>` };
                    const slid = /(?<!\$)G\$?([2-9])/.exec(f) || /G([2-9])/.exec(f);
                    if (slid) return { ok: false, msg: `<b>E${r} shows ${fmtValue(S.value("E" + r), { num: "cur" })} because its formula reads <code>${f.slice(1)}</code>.</b> <span>The rate slid down to G${slid[1]}. Edit E2, put the cursor on G1, press ${isMac() ? "Cmd+T" : "F4"}, then fill down again.</span>` };
                    if (Math.abs(S.value("E" + r) - S.value("D" + r) * rate) > 1e-9) return { ok: false, msg: `<b>E${r} shows ${fmtValue(S.value("E" + r))}.</b> <span>Multiply D${r} by the rate in G1.</span>` };
                }
                const t = S.clone(); t.set("G1", 0.1);
                if (Math.abs(t.value("E6") - t.value("D6") * 0.1) > 1e-9) return { ok: false, msg: "<b>Almost.</b> <span>The numbers are right, but the formula doesn't follow G1 when the rate changes.</span>" };
                return { ok: true, msg: "<b>Every row reads $G$1.</b> <span>Change the rate and all five tax cells follow.</span>" };
            },
        },
        {
            title: "Total the tax",
            task: "In <code>E7</code>, add up the tax column.",
            concept: `<b>${isMac() ? "Cmd+Shift+T" : "Alt+="}</b> is AutoSum. It guesses the range above the cell and writes <code>=SUM(E2:E6)</code> for you. Check the coloured range, then press Enter.`,
            keys: [["AutoSum", K(["Alt", "="], ["Cmd", "Shift", "T"])], ["Confirm", combo(["Enter"])]],
            start: [6, 4],
            check(S) {
                const want = [2, 3, 4, 5, 6].reduce((s, r) => s + (S.value("E" + r) || 0), 0);
                if (!S.isFormula("E7")) return { ok: false, msg: `<b>E7 needs a formula.</b> <span>Select it and press ${isMac() ? "Cmd+Shift+T" : "Alt+="}.</span>` };
                if (Math.abs(S.value("E7") - want) > 1e-9 || want === 0) return { ok: false, msg: `<b>E7 shows ${fmtValue(S.value("E7"))}.</b> <span>The range should cover E2 to E6.</span>` };
                return { ok: true, msg: `<b>Total tax: ${fmtValue(S.value("E7"), { num: "cur" })}.</b> <span>That's the lesson.</span>` };
            },
        },
    ];
}

function initLesson(el) {
    const steps = lessonSteps();
    let step = 0, passed = false, misses = 0;
    const t0 = Date.now();
    el.innerHTML = `
    <div class="lesson">
      <div class="lhead">
        <button class="x" data-go="map" aria-label="Close lesson">${ic("x")}</button>
        <div class="lt">Lock it with $ <span>Formulas, lesson 5</span></div>
        <div class="steps" id="lsteps">${steps.map(() => "<i></i>").join("")}</div>
        <span class="chip" id="lxp">${ic("sigma")} 40 XP</span>
      </div>
      <div class="lbody">
        <div class="coach" id="coach"></div>
        <div class="lstage" id="lstage"><div id="lgrid"></div><div class="muted small">Click a cell while typing a formula to insert its reference. Drag to insert a range.</div></div>
      </div>
      <div class="lfoot" id="lfoot"><div class="fb" id="fb"><span class="muted">Work in the sheet. The answer is checked as you go.</span></div><button class="btn" id="lhint">${ic("lightbulb")}Hint</button><button class="btn primary big" id="lcheck">Check</button></div>
    </div>`;
    const host = $("#lgrid", el);
    const grid = new Grid(host, {
        rows: 8, cols: 7, data: LESSON_DATA, widths: { 0: 110, 5: 84, 6: 72 },
        locked: ["A1", "B1", "C1", "D1", "E1", "F1", "G1", "A2", "A3", "A4", "A5", "A6", "A7", "B2", "B3", "B4", "B5", "B6", "C2", "C3", "C4", "C5", "C6"],
        start: steps[0].start,
    });
    ["A1", "B1", "C1", "D1", "E1", "F1"].forEach((a) => (grid.sheet.fmt[a] = { cls: "hdr" }));
    grid.sheet.fmt.A7 = { bold: true };
    ["B2", "B3", "B4", "B5", "B6", "D2", "D3", "D4", "D5", "D6", "E2", "E3", "E4", "E5", "E6", "E7"].forEach((a) => (grid.sheet.fmt[a] = { ...(grid.sheet.fmt[a] || {}), num: "cur" }));
    grid.sheet.fmt.G1 = { num: "pct", cls: "input" };
    grid.render();

    const foot = $("#lfoot", el), fb = $("#fb", el), btn = $("#lcheck", el);
    const renderCoach = () => {
        const s = steps[step];
        $$("#lsteps i", el).forEach((i, k) => (i.className = k < step ? "done" : k === step ? "now" : ""));
        $("#coach", el).innerHTML = `
          <div class="kicker">Step ${step + 1} of ${steps.length}</div>
          <h2>${s.title}</h2>
          <div class="task">${s.task}</div>
          <div class="concept">${s.concept}</div>
          ${s.refdemo ? `<div class="card"><h3>What F4 cycles through</h3><div class="refdemo"><span>G1</span><span class="muted">moves both ways</span><span>$G$1</span><span class="muted">locked</span><span>G$1</span><span class="muted">row locked</span><span>$G1</span><span class="muted">column locked</span></div></div>` : ""}
          <div class="keys">${s.keys.map((k) => `<div><span>${k[0]}</span>${k[1]}</div>`).join("")}</div>`;
        grid.anchor = { r: s.start[0], c: s.start[1] };
        grid.sel = { ...grid.anchor };
        grid.clearMarks();
        grid.body.focus();
        passed = false;
        foot.className = "lfoot";
        fb.innerHTML = `<span class="muted">Work in the sheet. The answer is checked as you go.</span>`;
        btn.textContent = "Check";
        setLoc("Lesson!" + grid.activeAddr, `=STEP(${step + 1}, ${steps.length})`);
    };
    const markCells = (ok) => {
        const cells = { 0: ["D2"], 1: ["D3", "D4", "D5", "D6"], 2: ["E2", "E3", "E4", "E5", "E6"], 3: ["E7"] }[step];
        cells.forEach((a) => grid.mark(a, ok ? "ok" : ""));
    };
    const evaluate = (explicit) => {
        if (passed) return;
        const res = steps[step].check(grid.sheet);
        if (res.ok) {
            passed = true;
            foot.className = "lfoot good";
            fb.innerHTML = `${ic("circle-check")}<div>${res.msg}</div>`;
            btn.textContent = step === steps.length - 1 ? "Finish" : "Continue";
            markCells(true);
            burst(btn);
        } else if (explicit) {
            misses++;
            foot.className = "lfoot bad";
            fb.innerHTML = `${ic("circle-x")}<div>${res.msg}</div>`;
            grid.shake();
        }
    };
    grid.on((ev) => {
        if (ev.type === "change") evaluate(false);
        setLoc("Lesson!" + grid.activeAddr, `=STEP(${step + 1}, ${steps.length})`);
    });
    btn.addEventListener("click", () => {
        if (!passed) return evaluate(true);
        if (step < steps.length - 1) { step++; renderCoach(); return; }
        const secs = Math.round((Date.now() - t0) / 1000);
        $$("#lsteps i", el).forEach((i) => (i.className = "done"));
        $("#lstage", el).innerHTML = `<div class="done-card enter"><div class="ring" style="--p:100;width:96px;height:96px" data-l="100%"></div><h2>Lesson complete</h2>
          <p class="muted" style="max-width:420px;margin:0">You used absolute references to keep the tax rate fixed while the rest of the formula moved. Mixed references are next.</p>
          <div class="bigstat"><div><b>+40</b><span>XP</span></div><div><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</b><span>Time</span></div><div><b>${Math.max(0, 100 - misses * 15)}%</b><span>First-try accuracy</span></div></div>
          <div class="keys" style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">${K(["Ctrl", "D"], ["Cmd", "D"])}${K(["F4"], ["Cmd", "T"])}${K(["Alt", "="], ["Cmd", "Shift", "T"])}</div>
          <div class="muted small">These three shortcuts join your review deck.</div></div>`;
        $("#coach", el).innerHTML = `<div class="kicker">Done</div><h2>Lock it with $</h2><div class="concept"><b>Absolute reference</b> skill rating went from 0 to 62. Two more practice rounds will mark it as learned.</div>`;
        foot.className = "lfoot good";
        fb.innerHTML = `${ic("party-popper")}<div><b>Daily goal reached.</b> <span>23-day streak kept.</span></div>`;
        btn.textContent = "Back to path";
        btn.onclick = () => show("map");
        $("#lhint", el).remove();
    });
    $("#lhint", el).addEventListener("click", () => {
        const res = steps[step].check(grid.sheet);
        foot.className = "lfoot";
        fb.innerHTML = `${ic("lightbulb")}<div>${res.ok ? res.msg : res.msg}</div>`;
    });
    renderCoach();
}

/* =================== SHORTCUT RUN =================== */
function initKeys(el) {
    const regions = ["North", "South", "East", "West"];
    const reps = ["Ana", "Ben", "Chen", "Dee", "Eli", "Fay"];
    const data = { A1: "Region", B1: "Rep", C1: "Units", D1: "Revenue" };
    for (let r = 2; r <= 25; r++) {
        data["A" + r] = regions[(r * 7) % 4];
        data["B" + r] = reps[(r * 5) % 6];
        data["C" + r] = 10 + ((r * 37) % 90);
        data["D" + r] = data["C" + r] * (18 + (r % 5) * 3);
    }
    const tasks = [
        { q: "Jump to the last row of the table.", win: ["Ctrl", "↓"], mac: ["Cmd", "↓"], ok: (g) => g.activeAddr === "A25" && g.rect.r1 === g.rect.r2 },
        { q: "Jump to the last column of this row.", win: ["Ctrl", "→"], mac: ["Cmd", "→"], ok: (g) => g.activeAddr === "D25" && g.rect.c1 === g.rect.c2 },
        { q: "Go back to A1.", win: ["Ctrl", "Home"], mac: ["Cmd", "↑", "then", "Cmd", "←"], ok: (g) => g.activeAddr === "A1" && g.rect.r1 === g.rect.r2 && g.rect.c1 === g.rect.c2 },
        { q: "Select every Units value, C2 to C25.", win: ["Ctrl", "Shift", "↓"], mac: ["Cmd", "Shift", "↓"], ok: (g) => { const R = g.rect; return R.c1 === 2 && R.c2 === 2 && R.r1 === 1 && R.r2 === 24; } },
        { q: "Select all of row 10.", win: ["Shift", "Space"], mac: ["Shift", "Space"], ok: (g) => { const R = g.rect; return R.r1 === 9 && R.r2 === 9 && R.c1 === 0 && R.c2 === g.o.cols - 1; } },
        { q: "Select the whole table.", win: ["Ctrl", "A"], mac: ["Cmd", "A"], ok: (g) => { const R = g.rect; return R.r1 === 0 && R.c1 === 0 && R.r2 === 24 && R.c2 === 3; } },
        { q: "Put today's date in F2.", win: ["Ctrl", ";"], mac: ["Ctrl", ";"], ok: (g) => g.sheet.value("F2") === 46350 },
        { q: "Total the Revenue column in D26.", win: ["Alt", "="], mac: ["Cmd", "Shift", "T"], ok: (g) => /^=SUM\(D2:D25\)$/i.test(String(g.sheet.get("D26") || "")) },
    ];
    el.innerHTML = `
    <div class="keys">
      <div class="keys-main">
        <div class="runhead"><div><div class="muted small mono">Shortcut run</div><h2>Move like a pro</h2></div><div class="timer" id="ktimer">0:00.0</div></div>
        <div class="runbar" id="krunbar">${tasks.map(() => "<i></i>").join("")}</div>
        <div class="prompt" id="kprompt"><span class="n">Ready</span><span class="q">Eight tasks, keyboard only. Your time starts on the first key.</span><button class="btn" id="kstart">Start run</button></div>
        <div id="kgrid"></div>
      </div>
      <aside class="keyviz">
        <div><div class="muted small" style="margin-bottom:8px">You pressed</div><div class="pressed" id="kpressed"><span class="idle">Keys show up here as you press them.</span></div></div>
        <div class="card"><div class="combo-meter"><b id="kcombo">0</b><span class="muted">in a row without a miss</span></div></div>
        <div class="mousefree card" id="kmouse">${ic("mouse-pointer-2")}<div><b>Mouse-free so far</b><div class="muted small">Finish without clicking the sheet for the badge.</div></div></div>
        <div class="card"><h3>Splits</h3><div class="splits" id="ksplits"><div><span class="muted">Personal best</span><span>0:41.2</span></div></div></div>
        <div class="muted small">Some shortcuts belong to the browser, such as ${K(["Ctrl", "W"], ["Cmd", "W"])}. Those are practised in the desktop app or in Excel itself.</div>
      </aside>
    </div>`;
    const grid = new Grid($("#kgrid", el), { rows: 28, cols: 7, data, widths: { 0: 100, 1: 90, 2: 80, 3: 100 } });
    ["A1", "B1", "C1", "D1"].forEach((a) => (grid.sheet.fmt[a] = { cls: "hdr" }));
    for (let r = 2; r <= 25; r++) grid.sheet.fmt["D" + r] = { num: "int" };
    grid.render();

    let i = -1, t0 = 0, tTask = 0, raf = 0, streak = 0, mouse = false;
    const splits = [];
    const fmtT = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms / 1000) % 60)).padStart(2, "0")}.${Math.floor((ms % 1000) / 100)}`;
    const tick = () => { $("#ktimer", el).textContent = fmtT(Date.now() - t0); raf = requestAnimationFrame(tick); };
    const prompt = () => {
        const t = tasks[i];
        $$("#krunbar i", el).forEach((b, k) => (b.className = k < i ? (splits[k] > 6000 ? "slow" : "done") : k === i ? "now" : ""));
        const hint = (isMac() ? t.mac : t.win).map((k) => (k === "then" ? '<span class="plus">then</span>' : `<span class="kbd">${k}</span>`)).join("");
        $("#kprompt", el).innerHTML = `<span class="n">${i + 1}/${tasks.length}</span><span class="q">${t.q}</span><span class="hint" id="khint" style="visibility:hidden"><span class="combo">${hint}</span></span>`;
        setTimeout(() => { const h = $("#khint", el); if (h && i < tasks.length) h.style.visibility = "visible"; }, 3500);
    };
    const finish = () => {
        cancelAnimationFrame(raf);
        const total = Date.now() - t0;
        $$("#krunbar i", el).forEach((b, k) => (b.className = splits[k] > 6000 ? "slow" : "done"));
        $("#kprompt", el).innerHTML = `<span class="n">Done</span><span class="q">${fmtT(total)}${total < 41200 ? ". New personal best." : ". Personal best is 0:41.2."}</span><button class="btn" id="kagain">Run again</button>`;
        $("#kagain", el).onclick = () => go("keys");
        burst($("#ktimer", el));
    };
    $("#kstart", el).onclick = () => { i = 0; prompt(); grid.body.focus(); };
    grid.body.addEventListener("keydown", (e) => {
        const keys = grid.keyLabel(e);
        if (["Control", "Meta", "Alt", "Shift"].includes(e.key)) return;
        $("#kpressed", el).innerHTML = keys.map((k) => `<span class="kbd big hit">${k}</span>`).join('<span class="plus">+</span>');
    });
    $("#kgrid", el).addEventListener("mousedown", () => {
        if (i < 0 || i >= tasks.length || mouse) return;
        mouse = true;
        $("#kmouse", el).classList.add("lost");
        $("#kmouse", el).innerHTML = `${ic("mouse-pointer-2")}<div><b>Mouse used</b><div class="muted small">Your time still counts. The badge needs a run without clicks.</div></div>`;
    });
    grid.on((ev) => {
        if (i < 0 || i >= tasks.length) return;
        if (ev.type === "cmd" || ev.type === "change" || ev.type === "select") {
            if (!t0) { t0 = Date.now(); tTask = t0; tick(); }
            if (tasks[i].ok(grid)) {
                const now = Date.now();
                splits[i] = now - tTask; tTask = now; streak++;
                $("#kcombo", el).textContent = streak;
                $("#ksplits", el).innerHTML = splits.map((s, k) => `<div><span>${k + 1}. ${tasks[k].q.replace(/\.$/, "")}</span><span>${(s / 1000).toFixed(1)}s</span></div>`).join("") + `<div><span class="muted">Personal best</span><span>0:41.2</span></div>`;
                i++;
                if (i >= tasks.length) finish(); else prompt();
            }
        }
    });
    setLoc("Shortcuts!Run", "=BEST(0:41.2)");
}

/* =================== DAILY =================== */
function initDaily(el) {
    const names = ["ada lovelace", "grace hopper", "alan turing", "katherine johnson", "edsger dijkstra", "margaret hamilton"];
    const want = names.map((n) => { const [f, l] = n.split(" "); return l[0].toUpperCase() + l.slice(1) + ", " + f[0].toUpperCase() + "."; });
    const data = { A1: "Name", B1: "Badge should read", C1: "Your formula" };
    names.forEach((n, i) => { data["A" + (i + 2)] = n; data["B" + (i + 2)] = want[i]; });
    let tries = 0, solved = false;
    el.innerHTML = `
    <div class="daily">
      <div class="daily-main">
        <div><div class="dno">Daily formula #318, Tuesday 24 November</div><h1>Name tags</h1></div>
        <p class="muted" style="margin:0;max-width:620px">The conference list has names in lower case. Badges need <b>surname, initial.</b> Write one formula in <code class="mono">C2</code>. It is copied down to every row and checked against column B.</p>
        <div id="dgrid"></div>
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div class="rowchecks" id="drows">${names.map((_, i) => `<i>${i + 2}</i>`).join("")}</div><span class="muted small" id="dmsg">Rows that match turn green.</span></div>
        <div class="comp-row"><span class="muted small">Functions that may help</span>${["PROPER", "UPPER", "LEFT", "TEXTAFTER", "FIND", "MID", "LEN", "&"].map((f) => `<span class="chip mono">${f}</span>`).join("")}</div>
      </div>
      <aside class="daily-side" id="dside">
        <div class="card"><h3>How scoring works</h3><div class="small muted">Match every row to solve it. Your score is the length of the formula, so shorter is better. Tries are counted but only shown to you.</div></div>
        <div class="card"><h3>Formula lengths today</h3><div class="hist" id="dhist"></div><div class="histx"><span>30</span><span>45</span><span>60</span><span>75</span><span>90+</span></div><div class="muted small" style="margin-top:8px">12,804 players. Median 58 characters.</div></div>
      </aside>
    </div>`;
    const buckets = [2, 4, 9, 16, 28, 41, 55, 62, 48, 37, 26, 18, 12, 8, 6, 4];
    const drawHist = (me) => {
        const max = Math.max(...buckets);
        $("#dhist", el).innerHTML = buckets.map((b, k) => `<div class="${me !== undefined && Math.min(15, Math.max(0, Math.floor((me - 30) / 4))) === k ? "me" : ""}" style="height:${(b / max) * 100}%"></div>`).join("");
    };
    drawHist();
    const locked = Object.keys(data).concat(["C3", "C4", "C5", "C6", "C7", "C1"]);
    const grid = new Grid($("#dgrid", el), { rows: 7, cols: 3, data, widths: { 0: 170, 1: 170, 2: 230 }, locked, start: [1, 2] });
    ["A1", "B1", "C1"].forEach((a) => (grid.sheet.fmt[a] = { cls: "hdr" }));
    grid.sheet.fmt.C2 = { cls: "target" };
    grid.render();
    grid.on((ev) => {
        if (ev.type !== "change" || ev.addr !== "C2" || solved) return;
        const f = String(grid.sheet.get("C2") || "");
        for (let r = 3; r <= 7; r++) grid.sheet.set("C" + r, Engine.shiftFormula(f, r - 2, 0));
        tries++;
        let all = true;
        $$("#drows i", el).forEach((d, k) => {
            const v = grid.sheet.value("C" + (k + 2));
            const ok = v === want[k];
            all = all && ok;
            d.className = ok ? "ok" : "no";
            grid.marks["C" + (k + 2)] = ok ? "ok" : "wrong";
        });
        grid.render();
        if (!all) { $("#dmsg", el).textContent = `Try ${tries}. ${$$("#drows i.ok", el).length} of 6 rows match.`; return; }
        solved = true;
        const len = f.length;
        $("#dmsg", el).innerHTML = `<b style="color:var(--good)">Solved in ${tries} ${tries === 1 ? "try" : "tries"}.</b>`;
        drawHist(len);
        const pct = Math.max(1, Math.min(99, Math.round(100 - ((len - 30) / 70) * 100)));
        $("#dside", el).insertAdjacentHTML("afterbegin", `<div class="card enter"><h3>Solved</h3><div class="bigstat" style="display:flex;gap:22px;margin:6px 0 12px"><div><b class="mono" style="font-size:26px">${len}</b><div class="muted small">characters</div></div><div><b class="mono" style="font-size:26px">${tries}</b><div class="muted small">tries</div></div><div><b class="mono" style="font-size:26px">${pct}%</b><div class="muted small">shorter than</div></div></div>
          <div class="share">Daily formula #318\n${"▩".repeat(6)} 6/6 rows\n${len} characters, ${tries} ${tries === 1 ? "try" : "tries"}</div>
          <div style="display:flex;gap:8px;margin-top:10px"><button class="btn primary">${ic("copy")}Copy result</button><button class="btn">${ic("eye")}See shorter answers</button></div></div>`);
        burst($("#dgrid", el));
    });
    setLoc("Daily!#318", "=LEN(your_formula)");
}

/* =================== CASES =================== */
function initArena(el) {
    const ports = ["Rotterdam", "Hamburg", "Antwerp", "Rotterdam", "Gdansk", "Hamburg", "Rotterdam", "Antwerp", "Hamburg", "Gdansk", "Rotterdam", "Antwerp", "Hamburg", "Rotterdam", "Gdansk", "Hamburg"];
    const data = { A1: "Shipment", B1: "Port", C1: "Tonnes", D1: "Days", E1: "Cost" };
    ports.forEach((p, i) => {
        const r = i + 2;
        data["A" + r] = "HF-" + (1040 + i * 3);
        data["B" + r] = p;
        data["C" + r] = 12 + ((i * 17) % 40);
        data["D" + r] = 3 + ((i * 5) % 9);
        data["E" + r] = data["C" + r] * (210 + ((i * 13) % 60));
    });
    const S = new Engine.Sheet(data);
    const ans = [
        null,
        new Engine.Sheet({ ...data, Z1: "=SUM(C2:C17)" }).value("Z1"),
        new Engine.Sheet({ ...data, Z1: '=COUNTIF(B2:B17,"Rotterdam")' }).value("Z1"),
        Math.round(new Engine.Sheet({ ...data, Z1: '=SUMIF(B2:B17,"Hamburg",E2:E17)/SUMIF(B2:B17,"Hamburg",C2:C17)' }).value("Z1") * 100) / 100,
    ];
    const levels = [
        { n: 1, pts: 50, q: "How many tonnes were shipped in total?" },
        { n: 2, pts: 100, q: "How many shipments left from Rotterdam?" },
        { n: 3, pts: 150, q: "What was the average cost per tonne for Hamburg, to two decimals?" },
        { n: 4, pts: 200, q: "Opens when level 3 is solved." },
        { n: 5, pts: 300, q: "Opens when level 4 is solved." },
    ];
    let current = 0, score = 0;
    el.innerHTML = `
    <div class="arena">
      <div class="case-brief">
        <div class="tag">Case 14, weekly open</div>
        <h2>Harbour freight</h2>
        <p class="muted small" style="margin:0">A freight forwarder logs sixteen shipments from four ports. Answer each level from the data. Use any empty cells to work things out.</p>
        <div id="levels"></div>
      </div>
      <div class="case-sheet">
        <div class="case-top"><span class="chip">${ic("timer")} Time left</span><span class="timer" id="atimer">27:41</span><span class="sp" style="flex:1"></span><span class="chip hi" id="ascore">0 points</span></div>
        <div id="agrid"></div>
      </div>
      <aside class="lb">
        <h3>Live standings</h3>
        <table id="lbt"></table>
        <div class="muted small">Solutions from the top ten open when the case closes on Sunday.</div>
      </aside>
    </div>`;
    const grid = new Grid($("#agrid", el), { rows: 20, cols: 9, data, widths: { 0: 86, 1: 96, 2: 70, 3: 56, 4: 80 }, locked: Object.keys(data), start: [1, 6] });
    ["A1", "B1", "C1", "D1", "E1"].forEach((a) => (grid.sheet.fmt[a] = { cls: "hdr" }));
    for (let r = 2; r <= 17; r++) grid.sheet.fmt["E" + r] = { num: "int" };
    grid.render();
    const players = [["Diana R.", 650, 5], ["K. Osei", 600, 4], ["mnemonic", 600, 4], ["Ivo P.", 450, 3], ["Sam L.", 300, 3], ["Rhea M.", 150, 2], ["Jun", 150, 2]];
    const renderLB = () => {
        const all = players.concat([["You", score, current, true]]).sort((a, b) => b[1] - a[1]);
        $("#lbt", el).innerHTML = all.map((p, k) => `<tr class="${p[3] ? "me" : ""}"><td class="n">${k + 1}</td><td>${p[0]}</td><td><span class="lvls">${[0, 1, 2, 3, 4].map((j) => `<i class="${j < p[2] ? "y" : ""}"></i>`).join("")}</span></td><td class="p">${p[1]}</td></tr>`).join("");
    };
    const renderLevels = () => {
        $("#levels", el).innerHTML = levels.map((l, k) => `
          <div class="lvl ${k < current ? "solved" : k === current ? "on" : ""}" style="margin-bottom:8px">
            <div class="lh">Level ${l.n} <span>${l.pts} pts</span></div>
            <p>${l.q}</p>
            ${k === current && k < 3 ? `<div class="ans"><input id="ain" placeholder="Answer" aria-label="Answer for level ${l.n}"><button class="btn primary" id="ago">Submit</button></div><div class="small" id="amsg"></div>` : k < current ? `<div class="small" style="color:var(--good)">${ic("check")} ${fmtValue(ans[k + 1])}</div>` : ""}
          </div>`).join("");
        const inp = $("#ain", el);
        if (!inp) return;
        const submit = () => {
            const v = parseFloat(inp.value.replace(/[,$\s]/g, ""));
            if (Math.abs(v - ans[current + 1]) < 0.006) {
                score += levels[current].pts; current++;
                $("#ascore", el).textContent = score + " points";
                renderLevels(); renderLB(); burst($("#ascore", el));
            } else {
                $("#amsg", el).innerHTML = `<span style="color:var(--bad)">Not quite. Wrong answers cost 10 seconds, not points.</span>`;
            }
        };
        $("#ago", el).onclick = submit;
        inp.onkeydown = (e) => { if (e.key === "Enter") submit(); };
    };
    renderLevels(); renderLB();
    let left = 27 * 60 + 41;
    clearInterval(state.arenaT);
    state.arenaT = setInterval(() => { left = Math.max(0, left - 1); const t = $("#atimer", el); if (t) t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; }, 1000);
    setLoc("Cases!C14", "=CASE(\"Harbour freight\")");
}

/* =================== SKILLS =================== */
function spark(vals) {
    const w = 90, h = 22, max = Math.max(...vals), min = Math.min(...vals);
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * w},${h - 2 - ((v - min) / (max - min || 1)) * (h - 4)}`).join(" ");
    const last = pts.split(" ").pop().split(",");
    return `<svg width="${w}" height="${h}"><polyline points="${pts}" fill="none" stroke="var(--ref1)" stroke-width="1.6"/><circle cx="${last[0]}" cy="${last[1]}" r="2.5" fill="var(--ref1)"/></svg>`;
}
function scale(v) {
    // three-colour scale like conditional formatting
    if (v === null) return "transparent";
    return v < 50 ? `color-mix(in srgb, var(--bad) ${60 - v}%, color-mix(in srgb, var(--hi) 45%, transparent))` : `color-mix(in srgb, var(--good) ${Math.round((v - 50) * 0.9)}%, color-mix(in srgb, var(--hi) ${Math.round(45 - (v - 50) * 0.8)}%, transparent))`;
}
function initSkills(el) {
    const G = DATA.skillGroups;
    let rn = 1;
    const cols = ["A", "B", "C", "D", "E", "F", "G", "H"];
    el.innerHTML = `
    <div class="skills">
      <div class="skills-head">
        <div><div class="muted small mono">Skills!A1</div><h1>Your skills</h1><p class="muted" style="margin:4px 0 0;max-width:520px">Each rating comes from first-try accuracy and speed in lessons, runs and cases. Ratings drop slowly when a skill isn't practised, and the review date shows when to come back.</p></div>
        <div class="kpis"><div class="kpi"><b>38<span class="muted" style="font-size:14px">/142</span></b><span>Skills learned</span></div><div class="kpi"><b>91%</b><span>First-try accuracy</span></div><div class="kpi"><b>4</b><span>Reviews due today</span></div><div class="kpi"><b>64%</b><span>MO-200 objectives</span></div></div>
      </div>
      <table class="sk">
        <thead><tr><th class="colh"></th>${cols.map((c) => `<th class="colh">${c}</th>`).join("")}</tr>
        <tr><th class="colh">1</th><th>Skill</th><th>Rating</th><th>Accuracy</th><th>Avg. time</th><th>Last 5 weeks</th><th>Last practised</th><th>Next review</th><th>Trend</th></tr></thead>
        <tbody>
        ${G.map(([g, rows]) => { rn++; return `<tr class="grp"><td class="rn">${rn}</td><td colspan="8">${g}</td></tr>` + rows.map((s) => { rn++; const t = s[4] ? s[4][4] - s[4][2] : 0; return `<tr><td class="rn">${rn}</td><td>${s[0]}</td><td class="m" style="background:${scale(s[1])}">${s[1] ?? ""}</td><td class="db">${s[2] !== null ? `<div style="display:flex;align-items:center;gap:8px"><div class="bar" style="width:${s[2]}%"></div><span class="mono small">${s[2]}%</span></div>` : ""}</td><td class="m">${s[3] !== null ? s[3].toFixed(1) + "s" : ""}</td><td class="spark">${s[4] ? spark(s[4]) : ""}</td><td class="muted">${s[5]}</td><td>${s[6] === "Today" ? `<span class="chip hi">Today</span>` : s[6]}</td><td class="ic">${s[4] ? (s[1] >= 85 ? `<span class="up" title="Learned">${ic("check")}</span>` : t > 10 ? `<span class="up" title="Improving">${ic("trending-up")}</span>` : `<span class="flat" title="Steady">${ic("move-right")}</span>`) : ""}</td></tr>`; }).join(""); }).join("")}
        </tbody>
      </table>
      <div class="muted small">Colour scale, data bars and sparklines are the same tools you learn in world 2. The page is built from them on purpose.</div>
    </div>`;
    setLoc("Skills!A1", "=RATING(all_skills)");
}

/* =================== TEACH =================== */
function initTeach(el, params = {}) {
    const C = DATA.class;
    const skills = C.skills;
    const view = params.view || "class";
    el.innerHTML = `
    <div class="teach">
      <div class="teach-tabs"><h2 style="font-size:20px;align-self:center;padding-bottom:8px">${view === "class" ? "Class" : "Lesson builder"}</h2><span class="cls">${C.name}, ${C.section}. ${C.learners.length} learners. Join code <b class="mono">${C.code}</b></span></div>
      <div class="teach-body" id="tbody"></div>
    </div>`;
    const renderClass = () => {
        $("#tbody", el).innerHTML = `
        <div class="tgrid">
          <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
            <div style="display:flex;align-items:center;gap:12px"><h2 style="font-size:22px">Roster</h2><span class="muted small">Ratings per skill, 0 to 100. Select a learner to see their work.</span><span style="flex:1"></span><button class="btn">${ic("download")}Export</button></div>
            <div style="overflow:auto"><table class="roster">
              <thead><tr><th>Learner</th><th>Progress</th>${skills.map((s) => `<th class="rot">${s}</th>`).join("")}<th>Last active</th></tr></thead>
              <tbody>${C.learners.map((p) => `<tr class="rowlink" data-go="learner" data-p='{"id":"${p.id}"}'><td class="who"><i style="background:${p.color}">${p.initials[0]}</i>${p.short}</td><td style="width:140px"><div class="databar"><i style="width:${p.progress}%"></i></div></td>${p.skills.map((v) => `<td class="h" style="background:${scale(v)}">${v === null ? "" : v}</td>`).join("")}<td class="muted small">${p.lastActive}</td></tr>`).join("")}</tbody>
            </table></div>
            <div class="card"><h3>Assignments</h3>
              ${C.assignments.filter((a) => a.status !== "closed").map((a) => `<div class="rowlink" data-go="assignments" data-p='{"id":"${a.id}"}' style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid var(--grid)"><span style="flex:1"><b>${a.title}</b> <span class="muted small">Due ${a.due}</span></span><span class="mono small">${a.done}/${C.learners.length}</span><div class="databar" style="width:120px"><i style="width:${(a.done / C.learners.length) * 100}%"></i></div></div>`).join("")}
            </div>
          </div>
          <aside class="miscon">
            <div class="card">
              <span class="chip bad">${ic("triangle-alert")} Common mistake</span>
              <h3 style="margin-top:10px">The tax rate slides when filled down</h3>
              <p class="small muted" style="margin:0 0 10px">9 of 24 learners wrote the rate without <code class="mono">$</code> in <b>Lock it with $</b>, step 3. Most fixed it after the hint; 4 still haven't.</p>
              <div style="display:flex;flex-direction:column;gap:6px">
                <div class="formula"><span>=D2*$G$1</span><span class="chip good">15</span></div>
                <div class="formula badf"><span>=D2*G1</span><span class="chip bad">7</span></div>
                <div class="formula badf"><span>=D2*0.08</span><span class="chip bad">2</span></div>
              </div>
              <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn primary">Assign a 5-minute review to 4 learners</button><button class="btn ghost">See their sheets</button></div>
            </div>
            <div class="card"><h3>This week</h3><div class="small" style="display:grid;grid-template-columns:1fr auto;gap:6px 12px"><span class="muted">Lessons completed</span><b class="mono">142</b><span class="muted">Median time per lesson</span><b class="mono">7m 40s</b><span class="muted">Hints used per lesson</span><b class="mono">1.3</b><span class="muted">Learners inactive 5+ days</span><b class="mono">3</b></div></div>
          </aside>
        </div>`;
    };
    const renderAuthor = () => {
        $("#tbody", el).innerHTML = `
        <div class="author">
          <div style="display:flex;flex-direction:column;gap:12px;min-width:0">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="font-size:22px">Lock it with $, step 3</h2><span style="flex:1"></span><button class="btn">${ic("plus")}Add step</button><button class="btn primary" data-go="lesson">${ic("play")}Preview as learner</button></div>
            <div class="legend"><span><i style="background:color-mix(in srgb,var(--ref1) 20%,transparent)"></i>Given (locked)</span><span><i style="background:color-mix(in srgb,var(--hi) 60%,transparent)"></i>Learner answers here</span><span>Mark cells: select them, then press <span class="kbd">G</span> given, <span class="kbd">A</span> answer</span></div>
            <div id="authgrid"></div>
            <div class="card"><h3>Instruction</h3><div style="border:1px solid var(--grid);border-radius:var(--r-sm);padding:10px;font-size:14px;background:var(--paper)">In <code class="mono">E2</code>, multiply the subtotal by the tax rate in <code class="mono">G1</code>. Then fill it down to <code class="mono">E6</code>.</div></div>
          </div>
          <aside style="display:flex;flex-direction:column;gap:12px">
            <div class="card"><h3>Checks for E2:E6</h3>
              <div class="rule-row"><b>Value</b><span>Equals the reference solution <code class="mono">=D2*$G$1</code>, filled down</span></div>
              <div class="rule-row"><b>Inputs</b><span>Re-check with G1 changed to 10% and prices shuffled, so typed numbers fail</span></div>
              <div class="rule-row"><b>Method</b><span>Any formula that passes. <code class="mono">=$G$1*D2</code> and <code class="mono">=PRODUCT(D2,$G$1)</code> both count</span></div>
            </div>
            <div class="card"><h3>Hints for known mistakes</h3>
              <div class="rule-row"><b>G2..G6</b><span>"The rate slid down to G{row}. Edit E2, put the cursor on G1, press F4, then fill down again."</span></div>
              <div class="rule-row"><b>0.08</b><span>"0.08 is typed into the formula. Point at $G$1 instead."</span></div>
              <button class="btn ghost small" style="padding:6px 0">${ic("plus")}Add a mistake pattern</button>
            </div>
          </aside>
        </div>`;
        const data = { ...LESSON_DATA };
        ["D2", "D3", "D4", "D5", "D6"].forEach((a, i) => (data[a] = `=B${i + 2}*C${i + 2}`));
        ["E2", "E3", "E4", "E5", "E6"].forEach((a, i) => (data[a] = `=D${i + 2}*$G$1`));
        const g = new Grid($("#authgrid", el), { rows: 8, cols: 7, data, widths: { 0: 110 }, start: [1, 4] });
        Object.keys(data).forEach((a) => (g.sheet.fmt[a] = { cls: /^E[2-6]$/.test(a) ? "answer" : "given" }));
        ["A1", "B1", "C1", "D1", "E1", "F1"].forEach((a) => (g.sheet.fmt[a] = { cls: "hdr" }));
        g.render();
        g.body.addEventListener("keydown", (e) => {
            if (g.editing || e.metaKey || e.ctrlKey) return;
            const k = e.key.toLowerCase();
            if (k !== "g" && k !== "a") return;
            e.stopImmediatePropagation(); e.preventDefault();
        }, true);
        g.body.addEventListener("keyup", (e) => {
            const k = e.key.toLowerCase();
            if (g.editing || (k !== "g" && k !== "a")) return;
            g.formatSel((f) => (f.cls = k === "g" ? "given" : "answer"));
        });
    };
    view === "class" ? renderClass() : renderAuthor();
    setLoc("Teach!B210", "=CLASS(\"Section B\")");
}

/* =================== DESIGN SYSTEM =================== */
function initSystem(el) {
    const tokens = [["--paper", "Paper", "Page and sheet background"], ["--band", "Band", "Alternating rows"], ["--ink", "Ink", "Text and strong rules"], ["--rule", "Rule", "Borders"], ["--grid", "Gridline", "Cell lines"], ["--primary", "Primary", "Actions and progress"], ["--cursor", "Cursor", "The selection"], ["--hi", "Highlighter", "Now, today, targets"], ["--good", "Correct", ""], ["--bad", "Error", "#REF! and wrong answers"], ["--ref1", "Ref 1", "First reference"], ["--ref2", "Ref 2", ""], ["--ref3", "Ref 3", ""], ["--ref4", "Ref 4", ""], ["--ref5", "Ref 5", ""], ["--ref6", "Ref 6", ""]];
    const cs = getComputedStyle(document.body);
    el.innerHTML = `
    <div class="system">
      <section><h2>Principles</h2><p>The product looks and behaves like a workbook, so everything learned in the app transfers to Excel. These rules hold in all three directions.</p>
        <div class="principles">
          ${[["The app is a workbook", "Sheet tabs navigate. The name box says where you are. The status bar sums your progress the way Excel sums a selection."], ["The cursor marks the present", "One selection rectangle with a fill handle means you are here: on the path, in a lesson, in a case."], ["Reference colours carry meaning", "Each range in a formula gets a colour, and the same colour outlines it in the sheet. Never use these colours for decoration."], ["Feedback names the cell", "Say which cell, what it shows and what to press next. No vague praise, no blame."], ["Keyboard first", "Every screen works without a mouse, and shortcut labels follow the learner's platform."], ["Quiet sheet, clear moments", "The grid stays calm. Colour and motion are spent on the cursor, correct answers and streaks."]].map((p) => `<div class="card"><h3>${p[0]}</h3><p>${p[1]}</p></div>`).join("")}
        </div></section>
      <section><h2>Colour</h2><p>Values update when you switch direction.</p>
        <div class="swatches">${tokens.map((t) => `<div class="sw"><i style="background:var(${t[0]})"></i><div><b>${t[1]}</b><span>${cs.getPropertyValue(t[0]).trim()}</span><div class="muted" style="font-size:11px">${t[2]}</div></div></div>`).join("")}</div></section>
      <section><h2>Type</h2>
        <div class="typescale">
          <div><span class="l">Display 34</span><h1 style="font-size:34px">Formulas</h1></div>
          <div><span class="l">Title 22</span><h2 style="font-size:22px;margin:0">Lock the tax rate</h2></div>
          <div><span class="l">Body 15</span><span>When you fill down, G1 would slide to G2.</span></div>
          <div><span class="l">Small 13</span><span class="small muted">Top 5 move up to Accounting league.</span></div>
          <div><span class="l">Cell 13.5 mono</span><span class="mono">=SUMIF(B2:B17,"Hamburg",E2:E17)</span></div>
        </div></section>
      <section><h2>Cell states</h2><p>The same states appear in lessons, puzzles, cases and the lesson builder.</p>
        <div class="cellstates">
          ${[["sel", "54", "Selected, with fill handle"], ["edit", "=B2*C2", "Editing"], ["ref", "4.50", "Referenced by the formula"], ["target", "", "Answer goes here"], ["ok", "$54.00", "Correct"], ["wrong", "$0.00", "Wrong"], ["err", "#DIV/0!", "Error value"], ["locked", "Notebook", "Given, locked"], ["ants", "$4.32", "Just filled or copied"]].map((c) => `<figure><div class="cs ${c[0]}" style="justify-content:${/^[\d$#=]/.test(c[1]) && c[0] !== "edit" ? "flex-end" : "flex-start"}">${c[1]}</div><figcaption>${c[2]}</figcaption></figure>`).join("")}
        </div></section>
      <section><h2>Controls</h2>
        <div class="comp-row" style="margin-bottom:14px"><button class="btn primary big">Check</button><button class="btn primary">Start lesson</button><button class="btn">${ic("lightbulb")}Hint</button><button class="btn ghost">See their sheets</button></div>
        <div class="comp-row" style="margin-bottom:14px">${K(["Ctrl", "Shift", "↓"], ["Cmd", "Shift", "↓"])}${K(["F4"], ["Cmd", "T"])}${K(["Alt", "="], ["Cmd", "Shift", "T"])}<span class="kbd big">${isMac() ? "Cmd" : "Ctrl"}</span><span class="kbd big hit">D</span></div>
        <div class="comp-row"><span class="chip">${ic("clock")} 7 min</span><span class="chip good">${ic("check")} 100%</span><span class="chip bad">${ic("triangle-alert")} Common mistake</span><span class="chip hi">Today</span><div class="databar" style="width:160px"><i style="width:62%"></i></div><div class="ring" style="--p:62" data-l="62"></div></div>
      </section>
      <section><h2>Formula bar</h2><p>Functions in ink, strings in green, numbers in orange, references in the colour of their range.</p>
        <div id="sysgrid" style="max-width:620px"></div></section>
      <section><h2>Writing</h2><p>Plain, specific, and about the sheet.</p>
        <div class="principles">
          <div class="card"><h3>Instead of</h3><p>"Oops! Something went wrong with your formula."</p></div>
          <div class="card"><h3>Write</h3><p>"E3 shows $0.00 because its formula reads =D3*G2. The rate slid down to G2."</p></div>
          <div class="card"><h3>Buttons say what happens</h3><p>Check, Continue, Start lesson, Assign a 5-minute review. Never Submit or OK.</p></div>
        </div></section>
    </div>`;
    const g = new Grid($("#sysgrid", el), { rows: 4, cols: 5, data: { A1: "Port", B1: "Tonnes", C1: "Cost", A2: "Hamburg", B2: 24, C2: 5280, A3: "Gdansk", B3: 31, C3: 7130, E1: "Per tonne" }, statusBar: false, start: [1, 4] });
    g.startEdit('=SUMIF(A2:A3,"Hamburg",C2:C3)/B2');
    setLoc("System!A1", "=TOKENS()");
}

/* =================== THEMES gallery =================== */
function initThemes(el) {
    const dots = ["--primary", "--cursor", "--hi", "--ref1", "--ref2", "--ref3", "--good", "--bad"];
    const prev = (d) => `
      <div class="tprev" data-dir="${d.id}">
        <div class="tp-top"><span class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</span><span class="tp-loc">Lesson!E2</span><span style="flex:1"></span><span class="tp-dots">${dots.map((v) => `<i style="background:var(${v})"></i>`).join("")}</span></div>
        <div class="tp-body">
          <h2>Lock the tax rate</h2>
          <div class="tp-f">=<span class="tk-ref" style="--rc:var(--ref1)">D2</span>*<span class="tk-ref" style="--rc:var(--ref2)">$G$1</span></div>
          <table class="tp-sheet">
            <tr><th></th><th>C</th><th>D</th><th>E</th><th>G</th></tr>
            <tr><th>1</th><td class="h">Qty</td><td class="h">Subtotal</td><td class="h">Tax</td><td class="n r2">8%</td></tr>
            <tr><th>2</th><td class="n">12</td><td class="n r1">$54.00</td><td class="n cur">$4.32</td><td></td></tr>
            <tr><th>3</th><td class="n">40</td><td class="n">$48.00</td><td class="n ok">$3.84</td><td></td></tr>
          </table>
          <div class="tp-row"><span class="btn primary">Check</span><span class="btn">Hint</span><span class="kbd">${isMac() ? "Cmd" : "Ctrl"}</span><span class="kbd hit">D</span><span class="chip good">100%</span><span class="chip hi">Today</span></div>
        </div>
      </div>`;
    el.innerHTML = `
    <div class="themes">
      <div class="themes-head"><div class="muted small mono">Themes!A1</div><h1>Directions</h1><p>Each direction changes colour, type, borders, corner radius and shadows, and adds one signature detail. The grid behaviour and layout stay the same. Click a card to apply it to the whole explorer.</p></div>
      <div class="tgal">${DIRS.map((d) => `<button class="tcard ${document.body.dataset.dir === d.id ? "on" : ""}" data-d="${d.id}"><div class="tmeta"><b>${d.label}</b><span>${d.fonts}</span></div><div class="tdesc">${d.desc}</div>${prev(d)}</button>`).join("")}</div>
    </div>`;
    setLoc("Themes!A1", `=DIRECTION("${DIRS.find((d) => d.id === document.body.dataset.dir).label}")`);
}

/* =================== registrations =================== */
screen({ id: "map", label: "Path", group: "Learn", icon: "map", tab: "learner", order: 2, init: initMap });
screen({ id: "lesson", label: "Lesson", group: "Learn", icon: "book-open", focus: true, parent: "map", init: initLesson });
screen({ id: "keys", label: "Shortcut run", group: "Practice", icon: "timer", parent: "shortcuts", init: initKeys });
screen({ id: "daily", label: "Daily", group: "Practice", icon: "calendar-check", tab: "learner", order: 5, init: initDaily });
screen({ id: "arena", label: "Live case", group: "Compete", icon: "swords", parent: "cases", init: initArena });
screen({ id: "skills", label: "Skills", group: "Me", icon: "table-2", tab: "learner", order: 8, init: initSkills });
screen({ id: "teach", label: "Class", group: "Teach", icon: "users", tab: "teacher", order: 1, init: (el) => initTeach(el, { view: "class" }) });
screen({ id: "builder", label: "Lesson builder", group: "Teach", icon: "pencil-ruler", tab: "teacher", order: 4, init: (el) => initTeach(el, { view: "author" }) });
screen({ id: "system", label: "Design system", group: "Site", icon: "swatch-book", init: initSystem });
screen({ id: "themes", label: "Themes", group: "Site", icon: "palette", init: initThemes });
