/* Reference, profile, teacher class and sets, and pricing for the simple playground. */

const MO = (() => {
    const rand = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
    const unit = (n) => SP.units[n - 1];

    // name, category, syntax, what it does, example data, result cell, formula, exercise ids
    const FNS = [
        ["SUM", "Maths", "SUM(number1, [number2], ...)", "Adds numbers, cells and ranges.", { A1: "Jan", B1: 420, A2: "Feb", B2: 385, A3: "Mar", B3: 510 }, "B4", "=SUM(B1:B3)", ["w4e1"]],
        ["AVERAGE", "Statistics", "AVERAGE(number1, [number2], ...)", "Returns the mean. Empty cells and text are ignored.", { A1: "Mon", B1: 12, A2: "Tue", B2: 18, A3: "Wed", B3: 9 }, "B4", "=AVERAGE(B1:B3)", ["w4e1"]],
        ["COUNT", "Statistics", "COUNT(value1, [value2], ...)", "Counts the cells that hold numbers.", { A1: "Ana", B1: 4, A2: "Ben", B2: "absent", A3: "Chen", B3: 7 }, "B4", "=COUNT(B1:B3)", ["w4e1"]],
        ["COUNTA", "Statistics", "COUNTA(value1, [value2], ...)", "Counts the cells that aren't empty.", { A1: "Ana", B1: 4, A2: "Ben", B2: "absent", A3: "Chen", B3: 7 }, "B4", "=COUNTA(B1:B3)", ["w4e1"]],
        ["MIN", "Statistics", "MIN(number1, [number2], ...)", "Returns the smallest number.", { A1: "North", B1: 120, A2: "South", B2: 80, A3: "East", B3: 145 }, "B4", "=MIN(B1:B3)", ["w4e2"]],
        ["MAX", "Statistics", "MAX(number1, [number2], ...)", "Returns the largest number.", { A1: "North", B1: 120, A2: "South", B2: 80, A3: "East", B3: 145 }, "B4", "=MAX(B1:B3)", ["w4e2"]],
        ["ROUND", "Maths", "ROUND(number, num_digits)", "Rounds to a number of digits. Negative digits round to tens, hundreds and so on.", { A1: "Price", B1: 3.14159 }, "B2", "=ROUND(B1,2)", ["w4e3"]],
        ["MOD", "Maths", "MOD(number, divisor)", "Returns the remainder after division. Handy for every-other-row patterns.", { A1: "Row", B1: 17 }, "B2", "=MOD(B1,5)", []],
        ["IF", "Logic", "IF(test, value_if_true, [value_if_false])", "Returns one value when a test is TRUE and another when it's FALSE.", { A1: "Score", B1: 72 }, "B2", '=IF(B1>=50,"Pass","Try again")', ["w4e4"]],
        ["AND", "Logic", "AND(test1, [test2], ...)", "TRUE only when every test is TRUE.", { A1: "Score", B1: 72, A2: "Late", B2: 0 }, "B3", "=AND(B1>50,B2=0)", ["w4e5"]],
        ["OR", "Logic", "OR(test1, [test2], ...)", "TRUE when any test is TRUE.", { A1: "Score", B1: 30, A2: "Retake", B2: 1 }, "B3", "=OR(B1>50,B2=1)", ["w4e5"]],
        ["IFERROR", "Logic", "IFERROR(value, value_if_error)", "Shows your own value instead of an error. Use it sparingly, because it hides real mistakes too.", { A1: "Sales", B1: 900, A2: "Visits", B2: 0 }, "B3", '=IFERROR(B1/B2,"No visits")', ["w5e5"]],
        ["SUMIF", "Conditional", "SUMIF(range, criteria, [sum_range])", "Adds the cells that meet one condition. SUMIFS does the same for several conditions.", { A1: "North", B1: 120, A2: "South", B2: 80, A3: "North", B3: 45 }, "B4", '=SUMIF(A1:A3,"North",B1:B3)', ["w4e7"]],
        ["COUNTIF", "Conditional", "COUNTIF(range, criteria)", "Counts the cells that meet one condition. COUNTIFS takes several.", { A1: "Paid", B1: 120, A2: "Due", B2: 80, A3: "Paid", B3: 45 }, "B4", '=COUNTIF(A1:A3,"Paid")', ["w4e8"]],
        ["AVERAGEIF", "Conditional", "AVERAGEIF(range, criteria, [average_range])", "Averages the cells that meet one condition.", { A1: "North", B1: 120, A2: "South", B2: 80, A3: "North", B3: 40 }, "B4", '=AVERAGEIF(A1:A3,"North",B1:B3)', ["w4e9"]],
        ["XLOOKUP", "Lookup", "XLOOKUP(lookup, lookup_array, return_array, [if_not_found])", "Finds a value in one range and returns the matching value from another.", { A1: "P-101", B1: 4.5, A2: "P-102", B2: 1.2, A3: "P-103", B3: 8 }, "B4", '=XLOOKUP("P-103",A1:A3,B1:B3,"Not found")', ["w5e4", "w5e5"]],
        ["VLOOKUP", "Lookup", "VLOOKUP(lookup, table, col_index, [range_lookup])", "Looks down the first column of a table. Add FALSE for an exact match, or it guesses.", { A1: "Pen", B1: 1.2, A2: "Tape", B2: 3.1, A3: "Clip", B3: 0.4 }, "B4", '=VLOOKUP("Tape",A1:B3,2,FALSE)', ["w5e1", "w5e2"]],
        ["INDEX", "Lookup", "INDEX(array, row_num, [column_num])", "Returns the value at a position in a range.", { A1: "Pen", A2: "Tape", A3: "Clip" }, "B1", "=INDEX(A1:A3,2)", ["w5e3"]],
        ["MATCH", "Lookup", "MATCH(lookup, lookup_array, [match_type])", "Returns the position of a value. Use 0 for an exact match.", { A1: "Pen", A2: "Tape", A3: "Clip" }, "B1", '=MATCH("Clip",A1:A3,0)', ["w5e3", "w5e7"]],
        ["LEFT", "Text", "LEFT(text, [num_chars])", "Returns the first characters of some text.", { A1: "INV-2026-0042" }, "B1", "=LEFT(A1,3)", ["w4e10"]],
        ["MID", "Text", "MID(text, start, num_chars)", "Returns characters from the middle of some text.", { A1: "INV-2026-0042" }, "B1", "=MID(A1,5,4)", ["w4e10"]],
        ["LEN", "Text", "LEN(text)", "Counts the characters, spaces included.", { A1: "  Ada Lovelace " }, "B1", "=LEN(A1)", ["w7e7"]],
        ["TRIM", "Text", "TRIM(text)", "Removes extra spaces, leaving single spaces between words.", { A1: "  Ada   Lovelace " }, "B1", "=TRIM(A1)", ["w7e7"]],
        ["PROPER", "Text", "PROPER(text)", "Capitalises the first letter of each word.", { A1: "grace hopper" }, "B1", "=PROPER(A1)", ["w7e7"]],
        ["TEXTBEFORE", "Text", "TEXTBEFORE(text, delimiter)", "Returns the text before a delimiter.", { A1: "ada@example.com" }, "B1", '=TEXTBEFORE(A1,"@")', ["w4e10"]],
        ["TEXTJOIN", "Text", "TEXTJOIN(delimiter, ignore_empty, text1, ...)", "Joins text with a delimiter between each piece.", { A1: "Ada", A2: "Grace", A3: "Alan" }, "B1", '=TEXTJOIN(", ",TRUE,A1:A3)', ["w3e2"]],
        ["SUBSTITUTE", "Text", "SUBSTITUTE(text, old, new)", "Replaces some text with other text.", { A1: "2026/11/26" }, "B1", '=SUBSTITUTE(A1,"/","-")', ["w7e7"]],
    ].map(([name, cat, syntax, desc, data, cell, f, ex]) => ({ name, cat, syntax, desc, data, cell, f, ex }));

    const LEARNERS = ["Amara Okafor", "Ben Carter", "Chen Wei", "Dana Ruiz", "Eli Novak", "Fatima Khan", "Gabe Morris", "Hana Sato", "Ivan Petrov", "Jade Thompson", "Kofi Mensah", "Lena Fischer", "Mateo Silva", "Nora Lindqvist", "Omar Haddad", "Priya Nair", "Quinn Walsh", "Rosa Bianchi", "Sam Park", "Tara Doyle"];
    const learners = LEARNERS.map((name, i) => {
        const r = rand(i * 31 + 5);
        const keen = 0.25 + r() * 0.75;
        const units = SP.units.map((u, ui) => {
            // classes focus on the first five units, with some learners wandering further
            const reach = ui < 5 ? keen * (1 - ui * 0.12) : r() < 0.25 ? r() * 0.5 : 0;
            const k = Math.min(u.exercises.length, Math.round(u.exercises.length * reach * (0.6 + r() * 0.5)));
            const ids = u.exercises.map((e) => e.id).sort(() => r() - 0.5).slice(0, k);
            return new Set(ids);
        });
        const all = units.flatMap((s) => [...s]);
        const active = ["Today", "Yesterday", "2 days ago", "4 days ago", "Last week"][Math.floor(r() * 5)];
        return { id: "l" + i, name, initials: name.split(" ").map((x) => x[0]).join(""), units, all, active };
    });
    const hasBadge = (l, exId) => l.all.includes(exId);

    const sets = [
        { id: "s1", name: "Lookups warm-up", code: "LK7-Q2M", due: "Fri 4 Dec", ex: ["w5e1", "w5e2", "w5e4", "w5e5"] },
        { id: "s2", name: "Formulas you'll use on day one", code: "FD3-8KR", due: "", ex: ["w3e4", "w3e5", "w3e7", "w4e7"] },
    ];

    const siteNav = () => `<nav class="mo-nav"><a class="brand" href="../site/index.html"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</a><span class="sp"></span><a class="btn ghost" href="../site/index.html">Home</a><button class="btn ghost" data-go="pricing">Pricing</button><button class="btn ghost" data-go="explore">Log in</button><button class="btn primary" data-go="explore">Try an exercise</button></nav>`;
    const siteFoot = () => `<footer class="mo-foot"><span class="muted small">Cellwise is practice for Microsoft Excel. It isn't made by or affiliated with Microsoft.</span><span class="sp"></span><button class="btn ghost small" data-go="pricing">Pricing</button><button class="btn ghost small" data-go="explore">Exercises</button></footer>`;

    return { FNS, learners, hasBadge, sets, unit, siteNav, siteFoot, rand };
})();

/* =================== REFERENCE =================== */
function initReference(el, p) {
    const cats = ["All", ...new Set(MO.FNS.map((f) => f.cat))];
    let cat = "All", q = "", cur = MO.FNS.find((f) => f.name === p.fn) || MO.FNS[0], grid = null;
    el.innerHTML = `
    <div class="mo-ref">
      <aside class="mo-ref-side">
        <h1>Reference</h1>
        <p class="muted small">Every function here runs in a small live sheet. Change the numbers to see what it does.</p>
        <label class="mo-search">${ic("search")}<input id="mo-q" placeholder="Search functions" aria-label="Search functions" data-autofocus></label>
        <div class="mo-cats" id="mo-cats">${cats.map((c) => `<button class="${c === cat ? "on" : ""}" data-c="${c}">${c}</button>`).join("")}</div>
        <div class="mo-list" id="mo-list" role="listbox" aria-label="Functions"></div>
      </aside>
      <section class="mo-ref-main" id="mo-detail"></section>
    </div>`;
    const list = $("#mo-list", el), detail = $("#mo-detail", el);
    const shown = () => MO.FNS.filter((f) => (cat === "All" || f.cat === cat) && (!q || (f.name + " " + f.desc).toLowerCase().includes(q)));
    const renderList = () => {
        const fs = shown();
        list.innerHTML = fs.length ? fs.map((f) => `<button role="option" aria-selected="${f === cur}" class="${f === cur ? "on" : ""}" data-fn="${f.name}"><b class="mono">${f.name}</b><span>${f.cat}</span></button>`).join("") : `<p class="muted small">No function matches "${q}". Try a shorter search.</p>`;
    };
    const renderDetail = () => {
        const f = cur;
        detail.innerHTML = `
          <div class="mo-fhead"><span class="chip">${f.cat}</span><h2 class="mono">${f.name}</h2><p>${f.desc}</p><code class="mo-syntax">=${f.syntax}</code></div>
          <div class="card mo-try"><div class="mo-try-h"><h3>Try it</h3><span class="muted small">The formula is in <code>${f.cell}</code>. Edit any cell, or select ${f.cell} and press ${isMac() ? "Ctrl+U" : "F2"} to change the formula.</span></div><div id="mo-grid"></div></div>
          <div class="mo-practise"><h3>Practise it</h3>${f.ex.length ? `<div class="mo-exlist">${f.ex.map((id) => { const e = SP.byId[id]; const u = MO.unit(e.unit); return `<div class="mo-ex">${exBadge(e, 36)}<div><b>${e.title}</b><span class="muted small">${u.name}, ${e.mins} min${SP.isDone(e.id) ? ". Badge earned" : ""}</span></div><button class="btn" data-go="exercise" data-p='{"id":"${e.id}"}'>${ic("play")}${SP.isDone(e.id) ? "Do it again" : "Start"}</button></div>`; }).join("")}</div>` : `<p class="muted small">No exercise focuses on ${f.name} yet. You can still use it in the sandbox of any exercise.</p>`}</div>`;
        const data = { ...f.data, [f.cell]: f.f };
        grid = new Grid($("#mo-grid", detail), { rows: 5, cols: 3, data, widths: { 0: 150, 1: 170, 2: 120 }, start: Engine.parseAddr ? [Engine.parseAddr(f.cell).r, Engine.parseAddr(f.cell).c] : [0, 1] });
        setLoc(`Reference!${f.cell}`, f.f);
    };
    const pick = (f) => { cur = f; renderList(); renderDetail(); };
    renderList(); renderDetail();
    list.addEventListener("click", (e) => { const b = e.target.closest("[data-fn]"); if (b) pick(MO.FNS.find((f) => f.name === b.dataset.fn)); });
    $("#mo-cats", el).addEventListener("click", (e) => {
        const b = e.target.closest("[data-c]"); if (!b) return;
        cat = b.dataset.c;
        $$("#mo-cats button", el).forEach((x) => x.classList.toggle("on", x === b));
        renderList();
    });
    const qi = $("#mo-q", el);
    qi.addEventListener("input", () => { q = qi.value.trim().toLowerCase(); renderList(); });
    qi.addEventListener("keydown", (e) => {
        const fs = shown(); if (!fs.length) return;
        const i = fs.indexOf(cur);
        if (e.key === "ArrowDown") { e.preventDefault(); pick(fs[Math.min(fs.length - 1, i + 1)]); qi.focus(); }
        if (e.key === "ArrowUp") { e.preventDefault(); pick(fs[Math.max(0, i - 1)]); qi.focus(); }
        if (e.key === "Enter" && i < 0) pick(fs[0]);
    });
}

/* =================== PROFILE =================== */
const moSet = { name: "Jordan Lee", weekly: true, publicProfile: true };
function initProfile(el) {
    const exN = Object.keys(SP.done).length, unitN = SP.units.filter(SP.unitDone).length, courseN = SP.courses.filter(SP.courseDone).length;
    const recent = SP.recent();
    const pinned = [
        ...SP.courses.filter(SP.courseDone).map((c) => ({ html: courseBadge(c, 64), t: c.name, s: "Course" })),
        ...SP.units.filter(SP.unitDone).map((u) => ({ html: unitBadge(u, 58), t: u.name, s: "Unit" })),
        ...recent.slice(0, 4).map((e) => ({ html: exBadge(e, 52), t: e.title, s: MO.unit(e.unit).name })),
    ].slice(0, 6);
    const sw = (k, label, help) => `<div class="mo-row"><div><b>${label}</b><span class="muted small">${help}</span></div><button class="mo-switch ${moSet[k] ? "on" : ""}" role="switch" aria-checked="${moSet[k]}" aria-label="${label}" data-sw="${k}"><i></i></button></div>`;
    el.innerHTML = `
    <div class="mo-page mo-prof">
      <header class="mo-prof-head card">
        <span class="avatar mo-av">${SP.me.initials}</span>
        <div class="mo-prof-id"><h1>${moSet.name}</h1><span class="muted">@${SP.me.handle}. Joined ${SP.me.joined}.</span></div>
        <div class="mo-counts"><div><b class="mono">${exN}</b><span>Exercise badges</span></div><div><b class="mono">${unitN}</b><span>Unit badges</span></div><div><b class="mono">${courseN}</b><span>Course badges</span></div></div>
      </header>

      <section><h2>Pinned</h2><div class="mo-pinned">${pinned.map((b) => `<div class="mo-pin">${b.html}<b>${b.t}</b><span class="muted small">${b.s}</span></div>`).join("")}</div></section>

      <section><h2>By unit</h2><div class="mo-units">${SP.units.map((u) => { const n = SP.unitCount(u); return `<button class="mo-unit" data-go="unit" data-p='{"n":${u.n}}' title="${u.name}">${unitBadge(u, 44)}<b>${u.name}</b><span class="mono small">${n}/${u.exercises.length}</span></button>`; }).join("")}</div></section>

      <section><h2>Recent badges</h2><div class="mo-recent card">${recent.slice(0, 8).map((e) => `<div class="mo-rrow">${exBadge(e, 32)}<b>${e.title}</b><span class="muted small">${MO.unit(e.unit).name}</span><span class="sp"></span><span class="muted small">${e.when}</span></div>`).join("")}</div></section>

      <section class="mo-settings"><h2>Settings</h2><div class="card">
        <div class="mo-row"><div><b>Name</b><span class="muted small">Shown on your profile and to your teacher.</span></div><input class="mo-input" id="mo-name" value="${moSet.name}" aria-label="Name"></div>
        <div class="mo-row"><div><b>Keyboard</b><span class="muted small">Shortcuts and hints use this layout.</span></div><div class="mo-seg"><button data-o="mac" class="${isMac() ? "on" : ""}">Mac</button><button data-o="win" class="${isMac() ? "" : "on"}">Windows</button></div></div>
        ${sw("weekly", "Weekly email", "One email on Sunday with the badges you earned that week. Nothing else.")}
        ${sw("publicProfile", "Public profile", "Anyone with the link can see your name and badges. Your answers stay private.")}
      </div></section>
    </div>`;
    el.addEventListener("click", (e) => {
        const s = e.target.closest("[data-sw]"); if (!s) return;
        const k = s.dataset.sw; moSet[k] = !moSet[k];
        s.classList.toggle("on", moSet[k]); s.setAttribute("aria-checked", moSet[k]);
        toast(`${ic("check")} Saved.`);
    });
    $("#mo-name", el).addEventListener("change", (e) => { moSet.name = e.target.value.trim() || moSet.name; $("h1", el).textContent = moSet.name; toast(`${ic("check")} Name saved.`); });
    setLoc("Profile!A1", `=COUNTA(badges) ${exN + unitN + courseN}`);
}

/* =================== CLASS =================== */
function initClass(el) {
    const L = MO.learners;
    const total = (l) => l.all.length;
    let sel = null;
    el.innerHTML = `
    <div class="mo-page mo-class">
      <header class="mo-head"><div><h1>Business Analytics 210</h1><p class="muted">Section B. ${L.length} learners. Join code <b class="mono">7KQ-42M</b>.</p></div>
        <div class="mo-head-cta"><button class="btn primary" data-go="assign">${ic("list-plus")}Suggest exercises</button></div></header>
      <div class="mo-note card">${ic("unlock")}<div><b>Nothing is locked for your learners.</b> <span class="muted">They can do any exercise at any time. Sets are suggestions with an optional due date, and each badge shows that an exercise was finished.</span></div></div>
      <div class="mo-class-body">
        <div class="mo-tablewrap card"><table class="mo-table" id="mo-ct">
          <thead><tr><th>Learner</th><th class="num">Badges</th>${SP.units.map((u) => `<th class="mo-uh" title="${u.name}">${ic(u.icon)}<span>${u.name}</span></th>`).join("")}</tr></thead>
          <tbody>${L.map((l) => `<tr tabindex="0" data-l="${l.id}"><td><span class="mo-li"><span class="avatar mo-sav">${l.initials}</span>${l.name}</span></td><td class="num mono">${total(l)}</td>${SP.units.map((u, ui) => { const n = l.units[ui].size, t = u.exercises.length; return `<td class="mo-cell" style="--f:${n / t}"><span class="mono">${n ? `${n}/${t}` : ""}</span><i style="width:${(n / t) * 100}%"></i></td>`; }).join("")}</tr>`).join("")}</tbody>
          <tfoot><tr><td>Class</td><td class="num mono">${L.reduce((s, l) => s + total(l), 0)}</td>${SP.units.map((u, ui) => `<td class="mono small">${L.filter((l) => l.units[ui].size).length} started</td>`).join("")}</tr></tfoot>
        </table></div>
        <aside class="mo-panel card" id="mo-panel"><p class="muted small">Select a learner to see their recent badges. Use the arrow keys to move through the list.</p></aside>
      </div>
    </div>`;
    const panel = $("#mo-panel", el);
    const open = (id) => {
        sel = L.find((l) => l.id === id);
        $$("#mo-ct tbody tr", el).forEach((tr) => tr.classList.toggle("on", tr.dataset.l === id));
        const recent = sel.all.slice(0, 8).map((x) => SP.byId[x]);
        const unitsDone = SP.units.filter((u, ui) => sel.units[ui].size === u.exercises.length);
        panel.innerHTML = `
          <div class="mo-ph"><span class="avatar">${sel.initials}</span><div><h3>${sel.name}</h3><span class="muted small">Active ${sel.active.toLowerCase()}</span></div><button class="btn ghost small" id="mo-pclose" aria-label="Close">${ic("x")}</button></div>
          <div class="mo-pstats"><div><b class="mono">${sel.all.length}</b><span>Exercise badges</span></div><div><b class="mono">${unitsDone.length}</b><span>Unit badges</span></div></div>
          <h4>Units</h4><div class="mo-punits">${SP.units.map((u, ui) => badge("unit", { icon: u.icon, color: u.color, earned: sel.units[ui].size === u.exercises.length, size: 34, title: `${u.name}: ${sel.units[ui].size} of ${u.exercises.length}` })).join("")}</div>
          <h4>Recent badges</h4>${recent.length ? recent.map((e) => `<div class="mo-rrow">${badge("ex", { icon: e.icon, color: MO.unit(e.unit).color, size: 28 })}<b>${e.title}</b><span class="sp"></span><span class="muted small">${MO.unit(e.unit).name}</span></div>`).join("") : `<p class="muted small">No badges yet. A suggested set is a good first step.</p>`}`;
        $("#mo-pclose", panel).onclick = () => { panel.innerHTML = `<p class="muted small">Select a learner to see their recent badges.</p>`; $$("#mo-ct tbody tr", el).forEach((tr) => tr.classList.remove("on")); };
        setLoc("Class!" + sel.initials, `=COUNTA(badges) ${sel.all.length}`);
    };
    const tb = $("#mo-ct tbody", el);
    tb.addEventListener("click", (e) => { const tr = e.target.closest("tr[data-l]"); if (tr) open(tr.dataset.l); });
    tb.addEventListener("keydown", (e) => {
        const tr = e.target.closest("tr[data-l]"); if (!tr) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(tr.dataset.l); }
        if (e.key === "ArrowDown" && tr.nextElementSibling) { e.preventDefault(); tr.nextElementSibling.focus(); open(tr.nextElementSibling.dataset.l); }
        if (e.key === "ArrowUp" && tr.previousElementSibling) { e.preventDefault(); tr.previousElementSibling.focus(); open(tr.previousElementSibling.dataset.l); }
    });
    setLoc("Class!A1", `=COUNTA(learners) ${L.length}`);
}

/* =================== ASSIGN (exercise sets) =================== */
function initAssign(el) {
    let q = "", u = "all", picked = [], openSet = MO.sets[0].id;
    el.innerHTML = `
    <div class="mo-page mo-assign">
      <header class="mo-head"><div><h1>Exercise sets</h1><p class="muted">Pick exercises to suggest to the class. A set doesn't lock anything; learners can still open any exercise.</p></div></header>
      <div class="mo-assign-body">
        <section class="card mo-cat">
          <div class="mo-cat-h"><label class="mo-search">${ic("search")}<input id="mo-aq" placeholder="Search exercises" aria-label="Search exercises"></label>
            <select id="mo-au" class="mo-input" aria-label="Unit"><option value="all">All units</option>${SP.units.map((x) => `<option value="${x.n}">${x.n}. ${x.name}</option>`).join("")}</select></div>
          <div class="mo-catlist" id="mo-catlist"></div>
        </section>
        <section class="card mo-new">
          <h3>New set</h3>
          <label class="mo-lbl">Name<input class="mo-input" id="mo-sname" placeholder="For example, Lookups warm-up"></label>
          <div class="mo-picked" id="mo-picked"></div>
          <label class="mo-lbl">Due date, optional<input class="mo-input" type="date" id="mo-sdue"></label>
          <button class="btn primary" id="mo-create">${ic("send")}Create set and get a link</button>
          <div id="mo-share"></div>
        </section>
      </div>
      <section><h2>Sets you've shared</h2><div id="mo-sets"></div></section>
    </div>`;
    const catlist = $("#mo-catlist", el), pk = $("#mo-picked", el);
    const renderCat = () => {
        const list = SP.exercises.filter((e) => (u === "all" || String(e.unit) === u) && (!q || (e.title + " " + e.desc).toLowerCase().includes(q))).slice(0, 60);
        catlist.innerHTML = list.length ? list.map((e) => { const on = picked.includes(e.id); return `<div class="mo-catrow">${badge("ex", { icon: e.icon, color: MO.unit(e.unit).color, size: 30 })}<div><b>${e.title}</b><span class="muted small">${MO.unit(e.unit).name}, ${e.mins} min</span></div><button class="btn ${on ? "" : "ghost"} small" data-pick="${e.id}" aria-pressed="${on}">${ic(on ? "check" : "plus")}${on ? "Added" : "Add"}</button></div>`; }).join("") : `<p class="muted small">No exercises match. Try another search or unit.</p>`;
    };
    const renderPicked = () => {
        pk.innerHTML = picked.length ? picked.map((id, i) => { const e = SP.byId[id]; return `<div class="mo-prow"><span class="mono muted small">${i + 1}</span><b>${e.title}</b><span class="sp"></span><button class="btn ghost small" data-unpick="${id}" aria-label="Remove ${e.title}">${ic("x")}</button></div>`; }).join("") + `<div class="muted small">About ${picked.reduce((s, id) => s + SP.byId[id].mins, 0)} minutes in total.</div>` : `<p class="muted small">Add exercises from the list. Four or five is a good size.</p>`;
    };
    const renderSets = () => {
        $("#mo-sets", el).innerHTML = MO.sets.map((s) => {
            const open = s.id === openSet;
            const done = (e) => MO.learners.filter((l) => MO.hasBadge(l, e)).length;
            return `<div class="card mo-set ${open ? "open" : ""}">
              <button class="mo-set-h" data-set="${s.id}" aria-expanded="${open}"><b>${s.name}</b><span class="muted small">${s.ex.length} exercises. ${s.due ? `Due ${s.due}.` : "No due date."} Code <span class="mono">${s.code}</span></span><span class="sp"></span><span class="mo-set-bar">${s.ex.map((e) => `<i style="--f:${done(e) / MO.learners.length}" title="${SP.byId[e].title}: ${done(e)} of ${MO.learners.length}"></i>`).join("")}</span>${ic(open ? "chevron-up" : "chevron-down")}</button>
              ${open ? `<div class="mo-tablewrap"><table class="mo-table mo-settable"><thead><tr><th>Learner</th>${s.ex.map((e) => `<th title="${SP.byId[e].title}">${SP.byId[e].title}</th>`).join("")}</tr></thead>
                <tbody>${MO.learners.map((l) => `<tr><td>${l.name}</td>${s.ex.map((e) => `<td>${MO.hasBadge(l, e) ? badge("ex", { icon: SP.byId[e].icon, color: MO.unit(SP.byId[e].unit).color, size: 22, title: "Badge earned" }) : `<span class="muted small">Not yet</span>`}</td>`).join("")}</tr>`).join("")}</tbody>
                <tfoot><tr><td>Earned</td>${s.ex.map((e) => `<td class="mono">${done(e)} of ${MO.learners.length}</td>`).join("")}</tr></tfoot></table></div>` : ""}
            </div>`;
        }).join("");
    };
    renderCat(); renderPicked(); renderSets();
    const qi = $("#mo-aq", el);
    qi.addEventListener("input", () => { q = qi.value.trim().toLowerCase(); renderCat(); });
    $("#mo-au", el).addEventListener("change", (e) => { u = e.target.value; renderCat(); });
    el.addEventListener("click", (e) => {
        const a = e.target.closest("[data-pick]");
        if (a) { const id = a.dataset.pick; picked = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]; renderCat(); renderPicked(); return; }
        const r = e.target.closest("[data-unpick]");
        if (r) { picked = picked.filter((x) => x !== r.dataset.unpick); renderCat(); renderPicked(); return; }
        const h = e.target.closest("[data-set]");
        if (h) { openSet = openSet === h.dataset.set ? null : h.dataset.set; renderSets(); }
    });
    $("#mo-create", el).onclick = () => {
        const name = $("#mo-sname", el).value.trim();
        const share = $("#mo-share", el);
        if (!picked.length) { share.innerHTML = `<p class="mo-err small">${ic("circle-alert")}Add at least one exercise first.</p>`; return; }
        const code = "N" + (picked.length + 2) + "R-" + picked.map((x) => x.slice(-1)).join("").padEnd(3, "K").slice(0, 3).toUpperCase();
        const due = $("#mo-sdue", el).value;
        MO.sets.unshift({ id: "s" + Date.now(), name: name || "New set", code, due: due ? new Date(due + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "", ex: picked.slice() });
        openSet = MO.sets[0].id;
        share.innerHTML = `<div class="mo-shared">${ic("link")}<div><b>Set created.</b> <span class="muted small">Share the code <b class="mono">${code}</b> or the link. Learners see it on their home page.</span></div><button class="btn small" id="mo-copy">${ic("copy")}Copy link</button></div>`;
        $("#mo-copy", share).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(`https://cellwise.example/s/${code}`).catch(() => {}); toast(`${ic("check")} Link copied.`); };
        picked = []; $("#mo-sname", el).value = ""; renderCat(); renderPicked(); renderSets();
    };
    setLoc("Sets!A1", `=COUNTA(sets) ${MO.sets.length}`);
}

/* =================== PRICING =================== */
function initPricing(el) {
    let yearly = true;
    const render = () => {
        const plans = [
            { n: "Free", p: "$0", per: "", d: "Start here and see if it suits you.", f: ["The Excel starter course: Grid basics and Formatting", "The first exercise of every unit", "Badges for everything you finish", "The function reference"], cta: "Start for free", go: "explore" },
            { n: "Pro", p: yearly ? "$9" : "$12", per: yearly ? "per month, billed yearly" : "per month", d: "Every exercise in every unit and course.", f: ["All units and courses", "Every exercise format, including cases", "Your full badge collection on your profile", "Mac and Windows shortcuts"], cta: "Try Pro free for 14 days", go: "explore", hi: true },
            { n: "Teams", p: yearly ? "$12" : "$15", per: yearly ? "per person per month, billed yearly" : "per person per month", d: "For classes and teams.", f: ["Everything in Pro for each person", "A class view of badges by unit", "Exercise sets with links and optional due dates", "Free for verified schools"], cta: "Set up a class", go: "class" },
        ];
        el.innerHTML = `
        <div class="mo-site">
          ${MO.siteNav()}
          <header class="mo-phead"><h1>Pricing</h1><p class="muted">Every plan opens every exercise it includes from the start. There are no paths to unlock.</p>
            <div class="mo-seg mo-bill" role="group" aria-label="Billing"><button class="${yearly ? "" : "on"}" data-bill="m">Monthly</button><button class="${yearly ? "on" : ""}" data-bill="y">Yearly</button></div></header>
          <section class="mo-plans">${plans.map((p) => `<div class="card mo-plan ${p.hi ? "hi" : ""}"><h3>${p.n}</h3><div class="mo-price"><b>${p.p}</b><span class="muted small">${p.per}</span></div><p class="muted">${p.d}</p><ul>${p.f.map((x) => `<li>${ic("check")}${x}</li>`).join("")}</ul><button class="btn ${p.hi ? "primary" : ""}" data-go="${p.go}">${p.cta}</button></div>`).join("")}</section>
          <section class="mo-faq"><h2>Questions</h2>
            <details><summary>What happens to my badges if I stop paying?</summary><p>You keep every badge you've earned. Pro exercises you haven't finished go back to read-only.</p></details>
            <details><summary>Do I have to follow a course?</summary><p>No. Courses are suggested groups of units. You can open any exercise your plan includes, in any order.</p></details>
            <details><summary>Does it work on Windows and Mac?</summary><p>Yes. Shortcuts and hints follow the keyboard you choose in settings.</p></details>
          </section>
          ${MO.siteFoot()}
        </div>`;
        $$("[data-bill]", el).forEach((b) => (b.onclick = () => { yearly = b.dataset.bill === "y"; render(); }));
    };
    render();
}

screen({ id: "reference", label: "Reference", group: "Learn", icon: "book-marked", tab: "learner", order: 3, init: initReference });
screen({ id: "profile", label: "Profile", group: "Learn", icon: "user", parent: "badges", init: initProfile });
screen({ id: "class", label: "Class", group: "Teach", icon: "users", tab: "teacher", order: 1, init: initClass });
screen({ id: "assign", label: "Exercise sets", group: "Teach", icon: "list-checks", tab: "teacher", order: 2, init: initAssign });
screen({ id: "pricing", label: "Pricing", group: "Site", icon: "credit-card", chrome: false, init: initPricing });
