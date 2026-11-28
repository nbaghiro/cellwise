/* Teacher surfaces (assignments, learners) and the public landing page. */

/* ---------- local demo data ---------- */
const TC = (() => {
    const C = DATA.class;
    const results = {};
    const wrongFormulas = {
        a1: [["=D2*$G$1", 15, true], ["=D2*G1", 7, false], ["=D2*0.08", 2, false]],
        a2: [["=IFERROR(B4/C4,0)", 3, true], ["=B4/C4", 1, false]],
        a4: [],
        a5: [["=SUM(Sales[Amount])", 19, true], ["=SUM(C2:C40)", 5, false]],
        a6: [["=$D2>AVERAGE($D$2:$D$30)", 17, true], ["=D2>AVERAGE(D2:D30)", 6, false]],
    };
    const dates = ["18 Nov", "19 Nov", "20 Nov", "21 Nov", "22 Nov", "23 Nov", "24 Nov"];
    C.assignments.forEach((a, ai) => {
        const r = rnd(ai * 31 + 5);
        const order = C.learners.map((l, i) => ({ l, k: r() + (l.progress / 200) })).sort((x, y) => y.k - x.k);
        results[a.id] = order.map(({ l }, i) => {
            const done = i < a.done;
            const base = l.accuracy - (a.id === "a1" && l.missedDollar ? 22 : 0);
            return {
                id: l.id, name: l.short, initials: l.initials, color: l.color, done,
                score: done ? Math.max(48, Math.min(100, Math.round(base + (r() - 0.5) * 16))) : null,
                minutes: done ? Math.round(4 + r() * 10) : null,
                hints: done ? Math.floor(r() * (l.missedDollar ? 4 : 2)) : null,
                attempts: done ? 1 + Math.floor(r() * (l.missedDollar ? 3 : 1.6)) : null,
                submitted: done ? dates[Math.floor(r() * dates.length)] : null,
                started: !done && r() > 0.6,
            };
        });
    });
    const notes = {};
    return { results, wrongFormulas, notes };
})();

const tcInitials = (p) => `<i class="tc-av" style="background:${p.color}">${p.initials}</i>`;

/* =================== ASSIGNMENTS =================== */
function initAssignments(el, params) {
    const C = DATA.class;
    const N = C.learners.length;
    const groups = [["open", "Open"], ["scheduled", "Scheduled"], ["closed", "Closed"]];
    const sel = params.id ? C.assignments.find((a) => a.id === params.id) : null;
    let sortKey = "score", sortDir = -1;

    const listHTML = () => groups.map(([g, label]) => {
        const items = C.assignments.filter((a) => a.status === g);
        if (!items.length) return "";
        return `<div class="tc-agroup"><div class="tc-glabel">${label} <span class="muted">${items.length}</span></div>
          ${items.map((a) => `<button class="tc-arow ${sel && sel.id === a.id ? "on" : ""}" data-go="assignments" data-p='{"id":"${a.id}"}'>
            <span class="tc-akind">${ic(a.kind === "Case" ? "swords" : a.kind === "Run" ? "timer" : "book-open")}</span>
            <span class="tc-amain"><b>${a.title}</b><span class="muted small">${a.world}. Due ${a.due}</span></span>
            <span class="tc-astat"><span class="mono small">${a.done}/${N}</span><span class="databar"><i style="width:${(a.done / N) * 100}%"></i></span></span>
            <span class="tc-ascore mono">${a.avg === null ? "<span class='muted'>None yet</span>" : a.avg + "%"}</span>
          </button>`).join("")}</div>`;
    }).join("");

    el.innerHTML = `
    <div class="tc-page">
      <div class="tc-head">
        <div><div class="muted small mono">Assignments!A1</div><h1>Assignments</h1><p class="muted">${C.name}, ${C.section}. Lessons, shortcut runs and cases you have set for this class.</p></div>
        <button class="btn primary" id="tc-new">${ic("plus")}New assignment</button>
      </div>
      <div class="tc-newpanel" id="tc-panel" hidden></div>
      <div class="tc-split ${sel ? "has-detail" : ""}">
        <div class="tc-alist">
          <div class="tc-alist-h"><span>Assignment</span><span>Done</span><span>Average</span></div>
          ${listHTML()}
        </div>
        <div class="tc-detail" id="tc-detail">${sel ? "" : `<div class="tc-empty">${ic("mouse-pointer-click")}<p>Select an assignment to see each learner's result, the score spread and the mistakes that came up most.</p></div>`}</div>
      </div>
    </div>`;

    $("#tc-new", el).onclick = () => openNewPanel(el);

    if (!sel) { setLoc("Assignments!A1", `=COUNT(${C.assignments.length} assignments)`); return; }
    setLoc("Assignments!" + sel.id.toUpperCase(), `=ASSIGNMENT("${sel.title}")`);
    const rows = TC.results[sel.id] || [];
    const done = rows.filter((r) => r.done);
    const buckets = [[0, 59], [60, 69], [70, 79], [80, 89], [90, 100]].map(([a, b]) => ({ label: a === 0 ? "Under 60" : `${a} to ${b}`, n: done.filter((r) => r.score >= a && r.score <= b).length }));
    const maxB = Math.max(1, ...buckets.map((b) => b.n));
    const wf = TC.wrongFormulas[sel.id] || [];
    const det = $("#tc-detail", el);
    const cols = [["name", "Learner"], ["done", "Status"], ["score", "Score"], ["minutes", "Time"], ["hints", "Hints"], ["attempts", "Attempts"], ["submitted", "Submitted"]];
    det.innerHTML = `
      <div class="tc-dhead">
        <div><span class="chip">${sel.kind}</span><h2>${sel.title}</h2><div class="muted small">Assigned ${sel.assigned}. Due ${sel.due}.</div></div>
        <div class="tc-actions">
          <button class="btn" id="tc-remind">${ic("bell")}Remind ${N - sel.done} learners</button>
          <button class="btn" id="tc-extend">${ic("calendar-plus")}Extend due date</button>
          <button class="btn primary" id="tc-review">${ic("rotate-ccw")}Assign a review</button>
        </div>
      </div>
      <div class="tc-msg small" id="tc-msg" hidden></div>
      <div class="tc-kpis">
        <div><b class="mono">${sel.done}/${N}</b><span>Completed</span></div>
        <div><b class="mono">${sel.avg === null ? "None" : sel.avg + "%"}</b><span>Average score</span></div>
        <div><b class="mono">${done.length ? (done.reduce((s, r) => s + r.minutes, 0) / done.length).toFixed(1) + "m" : "None"}</b><span>Average time</span></div>
        <div><b class="mono">${done.length ? (done.reduce((s, r) => s + r.hints, 0) / done.length).toFixed(1) : "None"}</b><span>Hints per learner</span></div>
      </div>
      <div class="tc-dgrid">
        <div class="card"><h3>Score spread</h3>
          ${done.length ? `<div class="tc-dist">${buckets.map((b) => `<div class="tc-distcol"><span class="mono small">${b.n}</span><i style="height:${(b.n / maxB) * 100}%"></i><span class="muted small">${b.label}</span></div>`).join("")}</div>` : `<p class="muted small">Scores appear once learners submit.</p>`}
        </div>
        <div class="card"><h3>Formulas submitted</h3>
          ${wf.length ? `<div class="tc-wf">${wf.map(([f, n, ok]) => `<div class="tc-wfrow ${ok ? "" : "bad"}"><code class="mono">${f}</code><span class="databar"><i style="width:${(n / Math.max(...wf.map((w) => w[1]))) * 100}%"></i></span><span class="chip ${ok ? "good" : "bad"}">${n}</span></div>`).join("")}</div>
            <p class="muted small" style="margin:8px 0 0">Grouped by the formula learners wrote in the first answer cell.</p>` : `<p class="muted small">Nothing to group for this assignment.</p>`}
        </div>
      </div>
      <div class="tc-tablewrap"><table class="tc-table">
        <thead><tr>${cols.map(([k, l]) => `<th data-k="${k}" class="${["score", "minutes", "hints", "attempts"].includes(k) ? "n" : ""}">${l}<span class="tc-sort"></span></th>`).join("")}</tr></thead>
        <tbody id="tc-tbody"></tbody>
      </table></div>`;

    const renderBody = () => {
        const sorted = rows.slice().sort((a, b) => {
            const va = a[sortKey], vb = b[sortKey];
            if (va === vb) return a.name.localeCompare(b.name);
            if (va === null || va === undefined) return 1;
            if (vb === null || vb === undefined) return -1;
            return (va > vb ? 1 : -1) * sortDir;
        });
        $("#tc-tbody", det).innerHTML = sorted.map((r) => `<tr class="rowlink" data-go="learner" data-p='{"id":"${r.id}"}'>
          <td class="tc-who">${tcInitials(r)}${r.name}</td>
          <td>${r.done ? `<span class="chip good">${ic("check")} Done</span>` : r.started ? `<span class="chip hi">In progress</span>` : `<span class="chip">Not started</span>`}</td>
          <td class="n" style="background:${r.score === null ? "transparent" : scale(r.score)}">${r.score ?? ""}</td>
          <td class="n">${r.minutes === null ? "" : r.minutes + "m"}</td>
          <td class="n">${r.hints ?? ""}</td><td class="n">${r.attempts ?? ""}</td>
          <td class="muted">${r.submitted ?? ""}</td></tr>`).join("");
        $$("th", det).forEach((th) => { th.classList.toggle("sorted", th.dataset.k === sortKey); $(".tc-sort", th).textContent = th.dataset.k === sortKey ? (sortDir > 0 ? " ↑" : " ↓") : ""; });
    };
    $$("th", det).forEach((th) => (th.onclick = () => { if (sortKey === th.dataset.k) sortDir *= -1; else { sortKey = th.dataset.k; sortDir = ["name", "submitted"].includes(sortKey) ? 1 : -1; } renderBody(); }));
    renderBody();

    const msg = (t) => { const m = $("#tc-msg", det); m.hidden = false; m.innerHTML = `${ic("circle-check")} ${t}`; };
    $("#tc-remind", det).onclick = () => msg(`Reminder sent to ${N - sel.done} learners who haven't finished.`);
    $("#tc-extend", det).onclick = () => msg("Due date moved two days later. Learners will see the new date on their Today page.");
    $("#tc-review", det).onclick = () => {
        const weak = rows.filter((r) => r.done && r.score < 75).length || 4;
        msg(`A 5-minute review was assigned to ${weak} learners who scored under 75%.`);
    };
}

function openNewPanel(el) {
    const p = $("#tc-panel", el);
    if (!p.hidden) { p.hidden = true; return; }
    const C = DATA.class;
    p.hidden = false;
    p.innerHTML = `
      <div class="tc-np-head"><h2>New assignment</h2><button class="iconbtn" id="tc-npx" aria-label="Close">${ic("x")}</button></div>
      <div class="tc-np-grid">
        <label class="tc-field"><span>Content</span>
          <select id="tc-content">
            <optgroup label="Shortcut runs"><option value="run|Shortcut run: Move like a pro|Grid basics">Move like a pro (8 tasks)</option></optgroup>
            ${DATA.worlds.map((w) => `<optgroup label="${w.n}. ${w.name}">${w.lessons.map((l) => `<option value="${l.boss ? "case" : "lesson"}|${l.t}|${w.name}" ${l.t === "Mixed references" ? "selected" : ""}>${l.t}${l.boss ? "" : `, ${l.mins} min`}</option>`).join("")}</optgroup>`).join("")}
          </select></label>
        <label class="tc-field"><span>Due date</span><input type="date" id="tc-due" value="2026-12-04"></label>
        <div class="tc-field"><span>Learners</span>
          <div class="tc-seg"><label><input type="radio" name="tc-who" value="all" checked> Whole class (${C.learners.length})</label><label><input type="radio" name="tc-who" value="some"> Choose learners</label></div>
          <div class="tc-pick" id="tc-pick" hidden>${C.learners.map((l) => `<label><input type="checkbox" value="${l.id}" ${l.missedDollar ? "checked" : ""}> ${l.short}${l.missedDollar ? ' <span class="chip bad">needs $</span>' : ""}</label>`).join("")}</div>
        </div>
        <div class="tc-field"><span>Options</span>
          <label class="tc-check"><input type="checkbox" id="tc-hints" checked> Allow hints</label>
          <label class="tc-check"><input type="checkbox" id="tc-retry" checked> Allow retries until the due date</label>
          <label class="tc-check"><input type="checkbox" id="tc-late"> Accept late submissions</label>
        </div>
      </div>
      <div class="tc-np-foot"><span class="muted small" id="tc-np-sum"></span><button class="btn" id="tc-npc">Cancel</button><button class="btn primary" id="tc-create">${ic("send")}Assign</button></div>`;
    const sum = () => {
        const who = $("input[name=tc-who]:checked", p).value;
        const n = who === "all" ? C.learners.length : $$("#tc-pick input:checked", p).length;
        const [, title] = $("#tc-content", p).value.split("|");
        const d = new Date($("#tc-due", p).value + "T12:00:00");
        $("#tc-np-sum", p).textContent = `${title} for ${n} ${n === 1 ? "learner" : "learners"}, due ${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}.`;
    };
    p.addEventListener("change", (e) => {
        if (e.target.name === "tc-who") $("#tc-pick", p).hidden = e.target.value !== "some";
        sum();
    });
    sum();
    $("#tc-npx", p).onclick = $("#tc-npc", p).onclick = () => (p.hidden = true);
    $("#tc-create", p).onclick = () => {
        const [kind, title, world] = $("#tc-content", p).value.split("|");
        const d = new Date($("#tc-due", p).value + "T12:00:00");
        const id = "a" + (C.assignments.length + 1) + "n";
        C.assignments.unshift({ id, title, kind: kind === "run" ? "Run" : kind === "case" ? "Case" : "Lesson", world, due: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }), assigned: "24 Nov", done: 0, avg: null, status: "open" });
        TC.results[id] = C.learners.map((l) => ({ id: l.id, name: l.short, initials: l.initials, color: l.color, done: false, score: null, minutes: null, hints: null, attempts: null, submitted: null, started: false }));
        go("assignments", { id });
    };
}

/* =================== LEARNERS =================== */
function initLearner(el, params) {
    const C = DATA.class;
    const L = params.id ? C.learners.find((l) => l.id === params.id) : null;
    if (!L) return learnerList(el);

    const i = C.learners.indexOf(L);
    const r = rnd(i * 13 + 3);
    const days = ["M", "T", "W", "T", "F", "S", "S"];
    const mins = days.map(() => Math.round(r() * (L.minutes / 4)));
    const maxM = Math.max(1, ...mins);
    const timeline = [
        ["Today, 10:42", "Lock it with $", L.missedDollar ? "Submitted with E3:E6 at $0.00 after 3 attempts" : "Completed on the first attempt", L.missedDollar ? 62 : 94, L.missedDollar ? "bad" : "good"],
        ["Yesterday, 16:05", "Shortcut run: Move like a pro", `Finished in 0:${48 + Math.floor(r() * 30)}.${Math.floor(r() * 9)}`, null, "good"],
        ["Yesterday, 15:51", "Fill down", "Completed", 88 + Math.floor(r() * 12), "good"],
        ["22 Nov", "Daily formula #316", "Solved in 2 tries, 52 characters", null, "good"],
        ["21 Nov", "Comparing values", "Completed with one hint", 81, "good"],
        ["19 Nov", "Joining text", "Completed", 90, "good"],
    ];
    el.innerHTML = `
    <div class="tc-page">
      <button class="btn ghost tc-back" data-go="learner">${ic("arrow-left")}All learners</button>
      <div class="tc-lhead">
        <span class="tc-bigav" style="background:${L.color}">${L.initials}</span>
        <div><h1>${L.name}</h1><div class="muted">${C.name}, ${C.section}. Last active ${L.lastActive.toLowerCase()}.</div>
          <div class="tc-flags">${L.missedDollar ? `<span class="chip bad">${ic("lock-open")} Struggling with absolute references</span>` : ""}${/week|5 days/.test(L.lastActive) ? `<span class="chip hi">${ic("moon")} Inactive 5+ days</span>` : ""}<span class="chip">${ic("flame")} ${L.streak}-day streak</span></div>
        </div>
        <div class="tc-lstats"><div><b class="mono">${L.progress}%</b><span>Course progress</span></div><div><b class="mono">${L.accuracy}%</b><span>First-try accuracy</span></div><div><b class="mono">${Math.floor(L.minutes / 60)}h ${L.minutes % 60}m</b><span>Time this term</span></div><div><b class="mono">${L.hints}</b><span>Hints per lesson</span></div></div>
      </div>
      <div class="tc-lgrid">
        <div class="tc-col">
          <div class="card"><h3>Skill ratings</h3>
            <div class="tc-bars">${C.skills.map((s, j) => { const v = L.skills[j]; return `<div class="tc-bar"><span>${s}</span><span class="tc-track">${v === null ? `<em class="muted small">Not started</em>` : `<i style="width:${v}%;background:${scale(v)}"></i>`}</span><b class="mono">${v ?? ""}</b></div>`; }).join("")}</div>
          </div>
          <div class="card"><h3>Their sheet: Lock it with $, step 3</h3>
            <p class="muted small" style="margin:0 0 10px">${L.missedDollar ? "Final submission. The rate reference slid down the column, so E3 to E6 read empty cells." : "Final submission. Every row reads the locked rate in G1."}</p>
            <div id="tc-sheet"></div>
            <div class="tc-sheetfoot small">${L.missedDollar ? `${ic("triangle-alert")} Wrote <code class="mono">=D2*G1</code> in E2, then filled down. Used 3 hints.` : `${ic("circle-check")} Wrote <code class="mono">=D2*$G$1</code> in E2 and filled down with ${MOD()}+D.`}</div>
          </div>
        </div>
        <div class="tc-col">
          <div class="card"><h3>Time this week</h3>
            <div class="tc-week">${mins.map((m, k) => `<div><span class="mono small">${m}</span><i style="height:${(m / maxM) * 100}%"></i><span class="muted small">${days[k]}</span></div>`).join("")}</div>
            <div class="muted small">${mins.reduce((a, b) => a + b, 0)} minutes across ${mins.filter((m) => m > 0).length} days.</div>
          </div>
          <div class="card"><h3>Recent attempts</h3>
            <div class="tc-tl">${timeline.map(([when, what, detail, score, tone]) => `<div class="tc-tli ${tone}"><i></i><div><div class="small muted">${when}</div><b>${what}</b><div class="small">${detail}</div></div>${score ? `<span class="chip ${score < 70 ? "bad" : "good"}">${score}%</span>` : ""}</div>`).join("")}</div>
          </div>
          <div class="card"><h3>Private notes</h3>
            <textarea class="tc-notes" id="tc-notes" placeholder="Only you can see these notes.">${TC.notes[L.id] || ""}</textarea>
            <div class="tc-noteact"><span class="muted small" id="tc-saved"></span><button class="btn" id="tc-save">Save note</button><button class="btn primary" id="tc-assign">${ic("rotate-ccw")}Assign review</button></div>
          </div>
        </div>
      </div>
    </div>`;
    setLoc("Learners!" + L.initials, `=LEARNER("${L.name}")`);

    const data = { ...LESSON_DATA };
    for (let k = 2; k <= 6; k++) {
        data["D" + k] = `=B${k}*C${k}`;
        data["E" + k] = L.missedDollar ? `=D${k}*G${k - 1}` : `=D${k}*$G$1`;
    }
    const g = new Grid($("#tc-sheet", el), { rows: 7, cols: 7, data, widths: { 0: 100, 5: 78, 6: 64 }, statusBar: false, start: [2, 4], locked: Object.keys(data).concat(["A7", "B7", "C7", "D7", "E7", "F7", "G7", "F2", "F3", "F4", "F5", "F6", "G2", "G3", "G4", "G5", "G6"]) });
    ["A1", "B1", "C1", "D1", "E1", "F1"].forEach((a) => (g.sheet.fmt[a] = { cls: "hdr" }));
    ["B", "D", "E"].forEach((c) => { for (let k = 2; k <= 6; k++) g.sheet.fmt[c + k] = { num: "cur" }; });
    g.sheet.fmt.G1 = { num: "pct" };
    for (let k = 2; k <= 6; k++) g.marks["E" + k] = L.missedDollar && k > 2 ? "wrong" : "ok";
    g.render();

    $("#tc-save", el).onclick = () => { TC.notes[L.id] = $("#tc-notes", el).value; $("#tc-saved", el).textContent = "Note saved."; };
    $("#tc-assign", el).onclick = () => { $("#tc-saved", el).textContent = `Assigned "Lock it with $" review to ${L.name.split(" ")[0]}, due Friday.`; };
}

function learnerList(el) {
    const C = DATA.class;
    let filter = "all";
    el.innerHTML = `
    <div class="tc-page">
      <div class="tc-head">
        <div><div class="muted small mono">Learners!A1</div><h1>Learners</h1><p class="muted">${C.learners.length} learners in ${C.name}, ${C.section}. Flags appear when someone has been away for 5 days or keeps making the same mistake.</p></div>
        <div class="tc-filter" id="tc-filter">
          <button class="on" data-f="all">All ${C.learners.length}</button>
          <button data-f="flag">Flagged ${C.learners.filter((l) => l.missedDollar || /week|5 days/.test(l.lastActive)).length}</button>
          <button data-f="dollar">Absolute refs ${C.learners.filter((l) => l.missedDollar).length}</button>
          <button data-f="away">Inactive ${C.learners.filter((l) => /week|5 days/.test(l.lastActive)).length}</button>
        </div>
      </div>
      <div class="tc-cards" id="tc-cards"></div>
    </div>`;
    const draw = () => {
        const ls = C.learners.filter((l) => filter === "all" || (filter === "dollar" && l.missedDollar) || (filter === "away" && /week|5 days/.test(l.lastActive)) || (filter === "flag" && (l.missedDollar || /week|5 days/.test(l.lastActive))));
        $("#tc-cards", el).innerHTML = ls.map((l) => {
            const away = /week|5 days/.test(l.lastActive);
            return `<button class="tc-card ${l.missedDollar || away ? "flagged" : ""}" data-go="learner" data-p='{"id":"${l.id}"}'>
              <div class="tc-ch">${tcInitials(l)}<div><b>${l.name}</b><div class="muted small">Active ${l.lastActive.toLowerCase()}</div></div></div>
              <div class="tc-cprog"><span class="small">Progress</span><span class="databar"><i style="width:${l.progress}%"></i></span><span class="mono small">${l.progress}%</span></div>
              <div class="tc-cstats"><span><b class="mono">${l.accuracy}%</b> accuracy</span><span><b class="mono">${l.streak}</b> day streak</span><span><b class="mono">${l.minutes}</b> min</span></div>
              <div class="tc-cflags">${l.missedDollar ? `<span class="chip bad">${ic("lock-open")} Absolute refs</span>` : ""}${away ? `<span class="chip hi">${ic("moon")} Inactive</span>` : ""}${!l.missedDollar && !away ? `<span class="chip good">${ic("check")} On track</span>` : ""}</div>
            </button>`;
        }).join("");
    };
    $$("#tc-filter button", el).forEach((b) => (b.onclick = () => { filter = b.dataset.f; $$("#tc-filter button", el).forEach((x) => x.classList.toggle("on", x === b)); draw(); }));
    draw();
    setLoc("Learners!A1", `=COUNTA(${C.learners.length} learners)`);
}

/* =================== LANDING =================== */
function initLanding(el) {
    const C = DATA.class;
    el.innerHTML = `
    <div class="tc-land">
      <nav class="tc-nav">
        <div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</div>
        <div class="tc-navlinks"><a href="#tc-how">How it works</a><a href="#tc-teach">For teachers</a><a href="#tc-cases">Cases</a><a href="#tc-price">Pricing</a></div>
        <div class="tc-navcta"><button class="btn ghost" data-go="today">Log in</button><button class="btn primary" data-go="onboarding">Start learning</button></div>
      </nav>

      <header class="tc-hero">
        <div class="tc-hero-copy">
          <div class="mono small muted">Practice for Excel</div>
          <h1>Learn Excel in a working spreadsheet.</h1>
          <p>Short lessons where you type real formulas, press real shortcuts and get feedback that names the cell and the key to press. Free to start, on Mac or Windows.</p>
          <div class="tc-hero-cta"><button class="btn primary big" data-go="onboarding">Start the first lesson</button><button class="btn big" data-go="daily">Try today's puzzle</button></div>
          <div class="muted small">No download. Works in your browser.</div>
        </div>
        <div class="tc-hero-demo">
          <div class="tc-demo-task" id="tc-demo-task"><b>Try it.</b> Select <code class="mono">D2</code>, type <code class="mono">=B2*C2</code> and press Enter.</div>
          <div id="tc-demo"></div>
          <div class="tc-demo-fb small" id="tc-demo-fb">Each reference gets its own colour while you type, in the formula and in the sheet.</div>
        </div>
      </header>

      <section class="tc-sec" id="tc-how">
        <h2>How it works</h2>
        <div class="tc-pillars">
          <div class="card"><span class="tc-pic">${ic("grid-3x3")}</span><h3>Every lesson happens in a grid</h3><p>You write the formula yourself. The check accepts any method that gives the right result, then changes the inputs to make sure nothing was typed in by hand.</p></div>
          <div class="card"><span class="tc-pic">${ic("keyboard")}</span><h3>Shortcuts from your own keyboard</h3><p>Runs capture the keys you actually press and label them for your platform. ${K(["Ctrl", "D"], ["Cmd", "D"])} on ${isMac() ? "Mac" : "Windows"}, the other layout if you switch.</p></div>
          <div class="card"><span class="tc-pic">${ic("message-square-warning")}</span><h3>Feedback that names the cell</h3><p>"E3 shows $0.00 because its formula reads =D3*G2." Hints point at the mistake and the key that fixes it, without giving the answer away.</p></div>
        </div>
        <div class="tc-path">
          ${DATA.worlds.slice(0, 11).map((w) => `<div class="tc-world">${ic(w.icon)}<span>${w.n}. ${w.name}</span><span class="muted small">${w.lessons.length} lessons</span></div>`).join("")}
        </div>
      </section>

      <section class="tc-sec tc-teachsec" id="tc-teach">
        <div class="tc-two">
          <div>
            <h2>For teachers and trainers</h2>
            <p>Create a class, share a join code and assign lessons, shortcut runs or cases. The roster shows each learner's rating per skill, and the mistake report groups the formulas a class actually wrote.</p>
            <ul class="tc-list">
              <li>${ic("check")} Free for verified teachers, up to 200 learners</li>
              <li>${ic("check")} Gradebook export, Google Classroom and LTI</li>
              <li>${ic("check")} A lesson builder for your own workbooks</li>
            </ul>
            <button class="btn" data-go="teach">See the teacher view</button>
          </div>
          <div class="card tc-rosterprev">
            <div class="tc-rp-h"><b>${C.name}</b><span class="muted small">Demo data</span></div>
            <table><thead><tr><th>Learner</th>${C.skills.slice(0, 5).map((s) => `<th>${s}</th>`).join("")}</tr></thead>
            <tbody>${C.learners.slice(0, 6).map((l) => `<tr><td class="tc-who">${tcInitials(l)}${l.short}</td>${l.skills.slice(0, 5).map((v) => `<td class="n" style="background:${scale(v)}">${v ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table>
            <div class="tc-rp-mis"><span class="chip bad">${ic("triangle-alert")} Common mistake</span><span class="small">7 learners wrote <code class="mono">=D2*G1</code> where the rate needed <code class="mono">$G$1</code>.</span></div>
          </div>
        </div>
      </section>

      <section class="tc-sec" id="tc-cases">
        <div class="tc-two">
          <div class="card tc-casecard">
            <div class="muted small mono">Case ${DATA.cases[0].n}, open until ${DATA.cases[0].closes}</div>
            <h3>${DATA.cases[0].title}</h3>
            <p class="muted small">${DATA.cases[0].topic}. Five levels, 30 minutes.</p>
            <table class="tc-past">${DATA.cases.slice(1, 5).map((c) => `<tr><td class="mono muted">#${c.n}</td><td>${c.title}</td><td class="muted small">${c.topic}</td></tr>`).join("")}</table>
          </div>
          <div>
            <h2>Weekly cases</h2>
            <p>Each week brings a new case: a realistic workbook with timed questions that get harder level by level, in the style of Excel esports. Everyone plays the same case, and the top solutions open when it closes, so you can see how someone else solved it in fewer cells.</p>
            <button class="btn" data-go="cases">Browse cases</button>
          </div>
        </div>
      </section>

      <section class="tc-sec" id="tc-price">
        <h2>Pricing</h2>
        <p class="muted">Prices are placeholders while the product is in design.</p>
        <div class="tc-prices">${DATA.plans.map((p) => `<div class="card ${p.highlight ? "tc-hl" : ""}"><b>${p.name}</b><div class="tc-price"><span class="mono">${p.price}</span><span class="muted small">${p.per}</span></div><p class="small muted">${p.desc}</p></div>`).join("")}</div>
        <button class="btn primary" data-go="plans">Compare plans</button>
      </section>

      <footer class="tc-foot">
        <div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</div>
        <div class="tc-fcols">
          <div><b>Learn</b><a data-go="map">Path</a><a data-go="daily">Daily formula</a><a data-go="cases">Cases</a></div>
          <div><b>Teach</b><a data-go="teach">Classes</a><a data-go="builder">Lesson builder</a></div>
          <div><b>Company</b><a>About</a><a>Privacy</a><a>Terms</a></div>
        </div>
        <div class="muted small">Microsoft and Excel are trademarks of the Microsoft group of companies. Cellwise is not affiliated with Microsoft.</div>
      </footer>
    </div>`;

    const g = new Grid($("#tc-demo", el), {
        rows: 6, cols: 4, data: { A1: "Item", B1: "Price", C1: "Qty", D1: "Total", A2: "Notebook", B2: 4.5, C2: 12, A3: "Pens", B3: 1.2, C3: 40, A4: "Tape", B4: 3.1, C4: 15 },
        widths: { 0: 110, 1: 84, 2: 64, 3: 110 }, start: [1, 3],
        locked: ["A1", "B1", "C1", "D1", "A2", "A3", "A4", "B2", "B3", "B4", "C2", "C3", "C4"],
    });
    ["A1", "B1", "C1", "D1"].forEach((a) => (g.sheet.fmt[a] = { cls: "hdr" }));
    ["B2", "B3", "B4", "D2", "D3", "D4"].forEach((a) => (g.sheet.fmt[a] = { num: "cur" }));
    g.sheet.fmt.D2 = { num: "cur", cls: "target" };
    g.render();
    let step = 0;
    g.on((ev) => {
        if (ev.type !== "change") return;
        const S = g.sheet;
        if (step === 0) {
            const t = S.clone(); t.set("B2", 7);
            if (S.isFormula("D2") && S.value("D2") === 54 && t.value("D2") === 84) {
                step = 1;
                g.sheet.fmt.D2 = { num: "cur" };
                g.mark("D2", "ok");
                $("#tc-demo-task", el).innerHTML = `<b>Right, $54.00.</b> Now select <code class="mono">D2:D4</code> with Shift+↓ and press ${MOD()}+D to fill it down.`;
                $("#tc-demo-fb", el).textContent = "Change a price in column B and the total follows it.";
            } else if (S.get("D2") !== undefined) {
                $("#tc-demo-fb", el).innerHTML = S.isFormula("D2") ? `D2 shows ${fmtValue(S.value("D2"), { num: "cur" })}. Multiply the price in B2 by the quantity in C2.` : "D2 holds a typed number. Start with = so it updates when the price changes.";
            }
        } else if (step === 1 && S.isFormula("D4") && Math.abs(S.value("D4") - 46.5) < 1e-9 && S.isFormula("D3")) {
            step = 2;
            ["D3", "D4"].forEach((a) => g.mark(a, "ok"));
            $("#tc-demo-task", el).innerHTML = `<b>That's the first lesson.</b> Three totals from one formula.`;
            $("#tc-demo-fb", el).innerHTML = `<button class="btn primary" data-go="onboarding">Keep going</button>`;
            burst($("#tc-demo", el));
        }
    });
    $$(".tc-navlinks a", el).forEach((a) => (a.onclick = (e) => { e.preventDefault(); const t = $(a.getAttribute("href"), el); if (t) t.scrollIntoView({ behavior: "smooth" }); }));
}

screen({ id: "assignments", label: "Assignments", group: "Teach", icon: "clipboard-list", tab: "teacher", order: 2, init: initAssignments });
screen({ id: "learner", label: "Learners", group: "Teach", icon: "user-round", tab: "teacher", order: 3, init: initLearner });
screen({ id: "landing", label: "Landing page", group: "Site", icon: "globe", chrome: false, init: initLanding });
