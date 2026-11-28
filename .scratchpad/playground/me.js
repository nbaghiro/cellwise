/* Reference, Profile, Settings and Plans. Owns me.js and me.css; reads DATA and the shell helpers. */

/* =================== shared bits =================== */
const meToggle = (key, on, label, help = "") => `
  <div class="me-row">
    <div class="me-row-t"><b>${label}</b>${help ? `<span class="muted small">${help}</span>` : ""}</div>
    <button class="me-switch ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${label}" data-me-toggle="${key}"><i></i></button>
  </div>`;

const meSince = (s) => (s === "All" ? "Every version" : s === "2024" ? "Excel 2024 and Microsoft 365" : `Excel ${s} and later`);

/* =================== REFERENCE =================== */
const ME_WORKED = {
    SUMIFS: { setup: "A: Region, B: Date, C: Amount", formula: '=SUMIFS(C:C,A:A,"North",B:B,">=2026-01-01")', result: "48,210", note: "Adds Amount where Region is North and the date is on or after 1 January 2026." },
    EOMONTH: { setup: "A1: 14 Feb 2026", formula: "=EOMONTH(A1,0)", result: "28 Feb 2026", note: "0 means the same month. Use 1 for the end of next month, -1 for the end of last month." },
    NETWORKDAYS: { setup: "A1: 2 Nov 2026, B1: 27 Nov 2026", formula: "=NETWORKDAYS(A1,B1)", result: "20", note: "Counts Monday to Friday, including both dates. Add a range of holidays as the third argument." },
    FILTER: { setup: "A2:C40 sales table, B is Region", formula: '=FILTER(A2:C40,B2:B40="North")', result: "Spills the 11 North rows", note: "If nothing matches you get #CALC!. Pass a third argument such as \"None\" to show text instead." },
    SORT: { setup: "A2:C40 sales table", formula: "=SORT(A2:C40,3,-1)", result: "Spills the table sorted by column 3, largest first", note: "The original range is not changed. The result updates when the source changes." },
    UNIQUE: { setup: "B2:B40 regions, with repeats", formula: "=UNIQUE(B2:B40)", result: "North, South, East, West", note: "Set the third argument to TRUE to list values that appear exactly once." },
    LET: { setup: "D2 subtotal, G1 tax rate", formula: "=LET(rate,$G$1,D2*rate)", result: "$4.32", note: "Names are local to the formula. They make long formulas readable and avoid calculating the same thing twice." },
    LAMBDA: { setup: "Saved in Name Manager as ADDTAX", formula: "=ADDTAX(D2)", result: "$58.32", note: "Define =LAMBDA(x,x*1.08) once as a name, then call it like a built-in function." },
    PMT: { setup: "5% a year, 60 months, $25,000 loan", formula: "=PMT(5%/12,60,-25000)", result: "$471.78", note: "Match the rate to the period: divide a yearly rate by 12 for monthly payments. The loan is negative because it is money you receive." },
    XNPV: { setup: "A2:A8 dates, B2:B8 cash flows", formula: "=XNPV(10%,B2:B8,A2:A8)", result: "$12,406.55", note: "Unlike NPV, XNPV uses the actual dates, so uneven gaps between cash flows are handled correctly." },
};
const ME_MISTAKES = {
    SUM: ["Summing a column that contains numbers stored as text. Those cells are skipped, so the total is quietly too low.", "Including the total row in its own range, which causes a circular reference."],
    AVERAGE: ["Empty cells are ignored but zeros are counted. A blank and a 0 give different averages."],
    COUNT: ["COUNT only counts numbers. Use COUNTA for any non-empty cell, or COUNTIF for a condition."],
    IF: ["Writing the condition as text, such as \"A1>50\", instead of A1>50.", "Nesting many IFs where IFS or a lookup table would be easier to read."],
    IFERROR: ["Wrapping every formula in IFERROR. It hides real mistakes such as a broken reference along with the expected ones."],
    VLOOKUP: ["Leaving out FALSE. VLOOKUP then does an approximate match and can return a wrong row without any error.", "Hard-coding the column number. Inserting a column into the table shifts the result."],
    XLOOKUP: ["Return and lookup ranges of different sizes give #VALUE!.", "Forgetting the fourth argument, so a missing value shows #N/A instead of a clear message."],
    INDEX: ["Counting the row number from the top of the sheet instead of from the top of the range."],
    MATCH: ["Leaving out 0 as the match type. The default expects sorted data and returns approximate matches."],
    SUMIF: ["Sum range and criteria range with different sizes. Excel resizes silently, which can add the wrong cells."],
    SUMIFS: ["Putting the sum range last, as in SUMIF. In SUMIFS it comes first."],
    ROUND: ["Using cell formatting instead of ROUND. Formatting only changes what you see; totals still use the full value."],
    LEFT: ["Numbers extracted with LEFT, RIGHT or MID are text. Wrap them in VALUE before doing maths."],
    TRIM: ["TRIM does not remove non-breaking spaces from web data. Use SUBSTITUTE(A1,CHAR(160),\" \") first."],
    TODAY: ["TODAY recalculates on every change. To stamp a fixed date, press Ctrl+; instead."],
    PMT: ["Using a yearly rate with a monthly number of periods. Divide the rate by 12 when payments are monthly.", "Expecting a positive result. PMT returns money you pay out as a negative number."],
    XNPV: ["Dates that aren't real dates, such as text copied from a report, give #VALUE!.", "The first cash flow is not discounted. Put the initial investment first."],
    FILTER: ["Typing in the cells below a FILTER formula. The result can't spill and shows #SPILL!."],
    SORT: ["Sorting by a column number that counts from the sheet instead of from the range."],
    UNIQUE: ["Trailing spaces make \"North\" and \"North \" count as two values. TRIM the data first."],
    LET: ["Reusing a name that looks like a cell reference, such as A1 or TAX2026. Names must not look like addresses."],
    LAMBDA: ["Entering a LAMBDA directly in a cell without calling it gives #CALC!. Save it as a name first, or call it with arguments."],
    EOMONTH: ["The result shows as a number. Apply a date format to see the date."],
    NETWORKDAYS: ["Forgetting the holiday range, so bank holidays count as working days."],
};
const ME_CAT_WORLD = { Math: 4, Statistics: 4, Logical: 4, Lookup: 5, Text: 4, Date: 4, "Dynamic array": 6, Financial: 11 };
const meRef = { q: "", cat: "All", fn: "XLOOKUP" };

function meArgChips(syntax) {
    const inner = syntax.slice(syntax.indexOf("(") + 1, syntax.lastIndexOf(")"));
    const name = syntax.slice(0, syntax.indexOf("("));
    if (!inner.trim()) return `<span class="me-syn-fn">${name}</span>()`;
    let i = 0;
    const args = inner.split(/,\s*/).map((a) => {
        const opt = a.startsWith("[");
        const more = a.includes("...");
        const label = a.replace(/[[\]]/g, "");
        if (more) return `<span class="me-arg more">${label}</span>`;
        const col = opt ? "" : `style="--rc:var(--ref${(i++ % 6) + 1})"`;
        return `<span class="me-arg ${opt ? "opt" : "req"}" ${col}>${label}</span>`;
    });
    return `<span class="me-syn-fn">${name}</span>(${args.join('<span class="me-comma">,</span>')})`;
}

function meRelated(fn) {
    const out = [];
    DATA.worlds.forEach((w) => w.lessons.forEach((l) => {
        const t = l.t.toUpperCase();
        if (t.includes(fn.name) || (fn.name === "SUMIF" && t.includes("SUMIFS")) || (fn.name === "COUNTIF" && t.includes("COUNTIFS"))) out.push({ w, l });
    }));
    const wn = ME_CAT_WORLD[fn.cat];
    if (out.length < 3 && wn) {
        const w = DATA.worlds[wn - 1];
        const kw = { Text: "Text", Date: "Date", Logical: "IF", Statistics: "SUM", Math: "SUM", Financial: "", Lookup: "", "Dynamic array": "" }[fn.cat];
        w.lessons.filter((l) => !l.boss && (!kw || l.t.includes(kw))).slice(0, 3 - out.length).forEach((l) => { if (!out.some((o) => o.l === l)) out.push({ w, l }); });
    }
    return out.slice(0, 3);
}

function initReference(el, params) {
    if (params.fn) meRef.fn = params.fn;
    const cats = ["All", ...new Set(DATA.functions.map((f) => f.cat))];
    el.innerHTML = `
    <div class="me-ref">
      <aside class="me-ref-side">
        <div class="me-search">${ic("search")}<input id="me-q" type="search" placeholder="Search 39 functions" aria-label="Search functions" value="${meRef.q}" autocomplete="off"><span class="kbd">/</span></div>
        <div class="me-cats" id="me-cats">${cats.map((c) => `<button class="me-cat ${c === meRef.cat ? "on" : ""}" data-cat="${c}">${c}</button>`).join("")}</div>
        <div class="me-list" id="me-list" tabindex="0" aria-label="Functions"></div>
        <div class="muted small me-hint">${combo(["↑", "↓"])} to move through the list</div>
      </aside>
      <div class="me-ref-main" id="me-detail"></div>
    </div>`;

    const filtered = () => DATA.functions.filter((f) => (meRef.cat === "All" || f.cat === meRef.cat) && (!meRef.q || (f.name + " " + f.desc + " " + f.cat).toLowerCase().includes(meRef.q.toLowerCase())));
    const renderList = () => {
        const fs = filtered();
        $("#me-list", el).innerHTML = fs.length ? fs.map((f) => `
          <button class="me-li ${f.name === meRef.fn ? "on" : ""}" data-fn="${f.name}">
            <span class="me-li-n mono">${f.name}</span><span class="me-li-c">${f.cat}</span>
            <span class="me-li-m" title="${f.mastery ? "Rating " + f.mastery : "Not practised yet"}"><i style="width:${f.mastery}%"></i></span>
          </button>`).join("") : `<div class="me-empty">No functions match "${meRef.q}". Try a shorter word, or clear the category filter.</div>`;
        const on = $(".me-li.on", el);
        if (on) on.scrollIntoView({ block: "nearest" });
    };
    const renderDetail = () => {
        const f = DATA.functions.find((x) => x.name === meRef.fn) || DATA.functions[0];
        const rel = meRelated(f);
        const mistakes = ME_MISTAKES[f.name] || [`Check that every range in a ${f.name} formula covers the same rows. Ranges of different sizes are the most common cause of wrong results.`];
        const worked = ME_WORKED[f.name];
        setLoc("Reference!" + f.name, "=HELP(" + f.name + ")");
        $("#me-detail", el).innerHTML = `
          <div class="me-fhead">
            <div>
              <div class="me-chips"><span class="chip">${f.cat}</span><span class="chip">${meSince(f.since)}</span></div>
              <h1 class="me-fname mono">${f.name}</h1>
              <p class="me-fdesc">${f.desc}</p>
            </div>
            <div class="me-mastery">
              <div class="ring" style="--p:${f.mastery}" data-l="${f.mastery || "–"}"></div>
              <div><b>${f.mastery ? "Your rating" : "Not practised yet"}</b><div class="muted small">${f.mastery >= 85 ? "Learned. Next review in 6 days." : f.mastery ? "Practise twice more to mark it learned." : "It appears in the lessons below."}</div></div>
            </div>
          </div>
          <div class="me-syntax"><div class="muted small">Syntax</div><div class="me-syn mono">${meArgChips(f.syntax)}</div><div class="muted small">Arguments in brackets are optional.</div></div>
          ${f.data ? `
          <section class="me-sec">
            <div class="me-sec-h"><h3>Try it</h3><span class="muted small">Change any input and the result recalculates. Edit the formula with ${K(["F2"], ["Ctrl", "U"])}.</span><span class="sp"></span><button class="btn ghost" id="me-reset">${ic("rotate-ccw")}Reset example</button></div>
            <div class="me-try"><div id="me-grid"></div><div class="me-result" id="me-result"></div></div>
          </section>` : `
          <section class="me-sec">
            <div class="me-sec-h"><h3>Worked example</h3><span class="muted small">This function isn't in the practice sheet yet, so the example below is static.</span></div>
            ${worked ? `<div class="me-worked">
              <div><span class="muted small">Data</span><div>${worked.setup}</div></div>
              <div><span class="muted small">Formula</span><div class="mono me-formula">${worked.formula}</div></div>
              <div><span class="muted small">Result</span><div class="mono"><b>${worked.result}</b></div></div>
            </div><p class="me-note">${worked.note}</p>` : `<div class="mono me-formula">${f.formula}</div>`}
          </section>`}
          <div class="me-two">
            <section class="me-sec"><h3>Common mistakes</h3><ul class="me-mist">${mistakes.map((m) => `<li>${ic("triangle-alert")}<span>${m}</span></li>`).join("")}</ul></section>
            <section class="me-sec"><h3>Where you'll practise it</h3>
              ${rel.length ? rel.map(({ w, l }) => `<button class="me-rel" data-go="map" data-p='{"world":${w.n}}'><span class="me-rel-ic">${ic(l.state === "done" ? "check" : l.icon)}</span><span><b>${l.t}</b><span class="muted small">${w.name}, ${l.mins} min</span></span><span class="chip ${l.state === "done" ? "good" : ""}">${l.state === "done" ? "Done" : l.state === "now" ? "Up next" : "Locked"}</span></button>`).join("") : `<p class="muted small">Not covered by a lesson yet.</p>`}
            </section>
          </div>`;
        if (f.data) buildTry(f);
    };
    const buildTry = (f) => {
        const host = $("#me-grid", el);
        host.className = "";
        let maxR = 0, maxC = -1;
        Object.keys(f.data).forEach((a) => { const p = Engine.parseAddr(a); maxR = Math.max(maxR, p.r); maxC = Math.max(maxC, p.c); });
        const rc = { r: 0, c: maxC + 1 };
        const ra = Engine.addr(rc.r, rc.c);
        const g = new Grid(host, { rows: Math.max(4, maxR + 2), cols: Math.max(3, maxC + 3), data: { ...f.data, [ra]: f.formula }, start: [rc.r, rc.c], widths: { 0: 150, 1: 120, 2: 140, 3: 110 } });
        const rf = f.name === "TODAY" ? { num: "date" } : {};
        g.sheet.fmt[ra] = { cls: "target", bold: true, ...rf };
        g.render();
        const readout = () => {
            const v = g.sheet.value(ra);
            const err = Engine.isErr(v);
            $("#me-result", el).innerHTML = `<div class="muted small">Result in ${ra}</div><div class="me-rv mono ${err ? "err" : ""}">${fmtValue(v, rf) || "(empty)"}</div><div class="muted small mono">${String(g.sheet.get(ra) || "")}</div>${err ? `<div class="small" style="color:var(--bad)">${v === "#N/A" ? "#N/A: the value wasn't found." : v === "#DIV/0!" ? "#DIV/0!: a number was divided by zero or an empty cell." : v === "#NAME?" ? "#NAME?: the formula has a typo or an unknown function." : v + " is an error value."}</div>` : ""}`;
        };
        g.on((ev) => { if (ev.type === "change") readout(); });
        readout();
        $("#me-reset", el).onclick = () => buildTry(f);
    };
    const select = (name) => { meRef.fn = name; renderList(); renderDetail(); };
    const move = (d) => {
        const fs = filtered();
        if (!fs.length) return;
        const i = fs.findIndex((f) => f.name === meRef.fn);
        select(fs[Math.max(0, Math.min(fs.length - 1, i < 0 ? 0 : i + d))].name);
    };

    renderList();
    renderDetail();
    const q = $("#me-q", el);
    q.addEventListener("input", () => {
        meRef.q = q.value;
        const fs = filtered();
        if (fs.length && !fs.some((f) => f.name === meRef.fn)) { meRef.fn = fs[0].name; renderDetail(); }
        renderList();
    });
    const navKeys = (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        if (e.key === "Escape" && e.target === q) { q.value = ""; meRef.q = ""; renderList(); }
    };
    q.addEventListener("keydown", navKeys);
    $("#me-list", el).addEventListener("keydown", navKeys);
    $("#me-list", el).addEventListener("click", (e) => { const b = e.target.closest(".me-li"); if (b) { select(b.dataset.fn); $("#me-list", el).focus(); } });
    $("#me-cats", el).addEventListener("click", (e) => {
        const b = e.target.closest(".me-cat");
        if (!b) return;
        meRef.cat = b.dataset.cat;
        $$(".me-cat", el).forEach((x) => x.classList.toggle("on", x === b));
        const fs = filtered();
        if (fs.length && !fs.some((f) => f.name === meRef.fn)) { meRef.fn = fs[0].name; renderDetail(); }
        renderList();
    });
    q.setAttribute("data-autofocus", "");
}
// "/" focuses search while Reference is on screen
document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || state.screen !== "reference") return;
    const t = e.target;
    if (t.matches && t.matches("input, textarea, .cell-input, [contenteditable='true']")) return;
    e.preventDefault();
    const q = $("#me-q");
    if (q) { q.focus(); q.select(); }
});

/* =================== PROFILE =================== */
function meDate(w, d) {
    // week 25 is the week of Monday 23 November 2026
    const t = Date.UTC(2026, 10, 23) + ((w - 25) * 7 + d) * 864e5;
    return new Date(t);
}
function initProfile(el) {
    const u = DATA.user;
    const act = DATA.activity;
    const cells = [];
    let activeDays = 0, xpSum = 0, bestWeek = 0, bestWeekIdx = 0;
    for (let w = 0; w < 26; w++) {
        let wk = 0;
        for (let d = 0; d < 7; d++) {
            const i = w * 7 + d;
            const future = w === 25 && d > 1;
            const v = future ? null : act[i];
            if (v) { activeDays++; xpSum += v; wk += v; }
            cells.push({ w, d, v, date: meDate(w, d) });
        }
        if (wk > bestWeek) { bestWeek = wk; bestWeekIdx = w; }
    }
    const lvl = (v) => (v === null ? "future" : !v ? "l0" : v < 30 ? "l1" : v < 60 ? "l2" : v < 90 ? "l3" : "l4");
    const fmtD = (dt) => dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    const months = Array.from({ length: 26 }, (_, w) => { const a = meDate(w, 0), prev = w ? meDate(w - 1, 0) : null; return !prev || a.getUTCMonth() !== prev.getUTCMonth() ? a.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) : ""; });
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const inverse = { "Sub 40": (a) => `Best ${a.prog}s, target ${a.target}s`, "Case podium": (a) => `Best rank ${a.prog}, target top ${a.target}` };
    const achPct = (a) => (inverse[a.name] ? Math.round(Math.min(1, a.target / a.prog) * 100) : Math.round((a.prog / a.target) * 100));
    const earned = DATA.achievements.filter((a) => a.earned);
    const pending = DATA.achievements.filter((a) => !a.earned);
    const domains = [["Manage worksheets and workbooks", 88], ["Manage data cells and ranges", 79], ["Manage tables and table data", 62], ["Perform operations with formulas and functions", 55], ["Manage charts", 31]];
    const recent = [
        ["check", "Finished Fill down", "Formulas, 95% first try", "Today, 08:12"], ["calendar-check", "Solved daily formula #317", "Invoice numbers in 41 characters, 2 tries", "Yesterday"],
        ["timer", "Shortcut run in 0:41.2", "New personal best, mouse-free", "Yesterday"], ["repeat", "Reviewed 6 cards", "SUMIFS and F4 still need work", "Sunday"],
        ["trophy", "Case 13: Café books", "450 points, rank 812 of 4,120", "8 November"], ["check", "Finished Comparing values", "Formulas, 100% first try", "7 November"],
        ["award", "Earned Top 1,000", "Finished a case in the top 1,000", "8 November"], ["check", "Finished the Formatting world", "10 lessons, 89% average", "1 November"],
    ];
    el.innerHTML = `
    <div class="me-page">
      <div class="me-prof-head">
        <div class="me-av">${u.initials}</div>
        <div class="me-who">
          <h1>${u.name}</h1>
          <div class="muted">${u.role}. Learning to ${u.goal.toLowerCase()}. Joined ${u.joined}.</div>
          <div class="me-chips"><span class="chip">${ic("graduation-cap")} Business Analytics 210</span><span class="chip">${ic("keyboard")} ${isMac() ? "Mac" : "Windows"} shortcuts</span><span class="chip hi">${ic("sparkles")} ${u.plan}, ${u.trialDaysLeft} days left</span></div>
        </div>
        <div class="me-head-act"><button class="btn" data-go="settings">${ic("settings")}Edit profile</button></div>
      </div>
      <div class="me-stats">
        ${[["flame", u.streak, "Day streak", `Longest ${u.longestStreak}`], ["sigma", u.xpTotal.toLocaleString(), "Total XP", `${u.xpWeek.toLocaleString()} this week`], ["book-open", u.lessonsDone, "Lessons", "Across 3 worlds"], ["target", u.accuracy + "%", "First-try accuracy", "Last 30 days"], ["mouse-pointer-2", u.mouseFreeRuns, "Mouse-free runs", `Best ${u.shortcutPB}s`], ["calendar-check", u.dailySolved, "Daily formulas", "Solved"]].map((s) => `<div class="me-stat">${ic(s[0])}<b class="mono">${s[1]}</b><span>${s[2]}</span><span class="muted small">${s[3]}</span></div>`).join("")}
      </div>

      <section class="me-sec">
        <div class="me-sec-h"><h3>Activity</h3><span class="muted small">Each column is a week, each row a day. Last 26 weeks.</span><span class="sp"></span><span class="me-legend">Less <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> More</span></div>
        <div class="me-heat-wrap">
          <table class="me-heat">
            <thead>
              <tr><th></th>${months.map((m) => `<th class="me-mon">${m}</th>`).join("")}</tr>
              <tr><th class="me-corner"></th>${months.map((_, w) => `<th class="me-colh">${Engine.colName(w)}</th>`).join("")}</tr>
            </thead>
            <tbody>${days.map((dn, d) => `<tr><th class="me-rowh">${dn}</th>${Array.from({ length: 26 }, (_, w) => { const c = cells[w * 7 + d]; return `<td class="${lvl(c.v)} ${w === 25 && d === 1 ? "today" : ""}" title="${fmtD(c.date)}: ${c.v === null ? "upcoming" : c.v + " XP"}"></td>`; }).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="me-heat-sum"><span>Active <b class="mono">${activeDays}</b> days</span><span><b class="mono">${xpSum.toLocaleString()}</b> XP in this period</span><span>Best week <b class="mono">${bestWeek}</b> XP, column ${Engine.colName(bestWeekIdx)} (${fmtD(meDate(bestWeekIdx, 0))})</span></div>
      </section>

      <div class="me-two me-two-wide">
        <section class="me-sec">
          <div class="me-sec-h"><h3>Achievements</h3><span class="muted small">${earned.length} of ${DATA.achievements.length} earned</span></div>
          <div class="me-ach">
            ${earned.map((a) => `<div class="me-ach-i got">${ic(a.icon)}<div><b>${a.name}</b><span class="muted small">${a.desc}</span><span class="small me-ach-d">${ic("check")} ${a.earned}</span></div></div>`).join("")}
            ${pending.map((a) => `<div class="me-ach-i">${ic(a.icon)}<div><b>${a.name}</b><span class="muted small">${a.desc}</span><div class="me-ach-p"><div class="databar"><i style="width:${achPct(a)}%"></i></div><span class="mono small">${inverse[a.name] ? inverse[a.name](a) : `${a.prog}/${a.target}`}</span></div></div></div>`).join("")}
          </div>
        </section>
        <div class="me-col">
          <section class="me-sec">
            <h3>Certificates</h3>
            <div class="me-cert">
              <div class="ring" style="--p:${u.certReady}" data-l="${u.certReady}%"></div>
              <div><b>MO-200 practice</b><div class="muted small">Microsoft Office Specialist, Excel Associate. Practice coverage of the five objective areas. This is our practice track, not the official exam.</div></div>
            </div>
            <div class="me-dom">${domains.map((d) => `<div><span class="small">${d[0]}</span><div class="databar"><i style="width:${d[1]}%"></i></div><span class="mono small">${d[1]}%</span></div>`).join("")}</div>
            <div class="me-certs">
              ${DATA.worlds.filter((w) => w.pct === 100).map((w) => `<div class="me-certi">${ic("award")}<div><b>${w.name}</b><span class="muted small">World completed. Certificate ID CW-${1000 + w.n * 37}</span></div><button class="btn ghost">${ic("download")}PDF</button></div>`).join("")}
              ${DATA.tracks.filter((t) => t.pct > 0 && t.pct < 100).slice(0, 2).map((t) => `<div class="me-certi pend">${ic(t.icon)}<div><b>${t.name}</b><span class="muted small">${t.pct}% complete. The certificate unlocks at 100%.</span></div></div>`).join("")}
            </div>
          </section>
          <section class="me-sec">
            <h3>Recent activity</h3>
            <div class="me-recent">${recent.map((r) => `<div>${ic(r[0])}<span><b>${r[1]}</b><span class="muted small">${r[2]}</span></span><span class="muted small me-when">${r[3]}</span></div>`).join("")}</div>
          </section>
        </div>
      </div>
    </div>`;
    setLoc("Profile!" + u.handle, `=XP(${u.xpTotal})`);
}

/* =================== SETTINGS =================== */
const meSet = {
    section: "learning",
    toggles: { remind: true, assign: true, league: true, cases: true, weekly: true, news: false, sound: true, celebrate: true, motion: false, classroom: true, sso: false, publicProfile: true, leagues: true },
    remindAt: "19:00", confirmDelete: "", exported: false, saved: "",
};
const ME_SECTIONS = [["account", "user", "Account"], ["learning", "graduation-cap", "Learning"], ["appearance", "palette", "Appearance"], ["notifications", "bell", "Notifications"], ["sound", "volume-2", "Sound and motion"], ["privacy", "shield", "Privacy and data"], ["connected", "plug", "Connected accounts"]];

function initSettings(el, params) {
    if (params.section) meSet.section = params.section;
    const u = DATA.user;
    const T = meSet.toggles;
    const body = () => {
        switch (meSet.section) {
            case "account": return `
              <h2>Account</h2><p class="muted me-lead">Your name appears on certificates and, if you allow it, in leagues.</p>
              <div class="me-form">
                <label>Full name<input value="${u.name}"></label>
                <label>Username<input value="${u.handle}"><span class="muted small">Shown in leagues and case standings.</span></label>
                <label>Email<input value="jordan.lee@example.com" type="email"></label>
                <label>Role<input value="${u.role}"></label>
              </div>
              <div class="me-row"><div class="me-row-t"><b>Password</b><span class="muted small">Last changed 2 September 2026</span></div><button class="btn">Change password</button></div>
              <div class="me-row"><div class="me-row-t"><b>Sign-in methods</b><span class="muted small">Email and password, Google</span></div><button class="btn">Manage</button></div>
              <div class="me-actions"><button class="btn primary" data-me-save>Save changes</button><span class="muted small" id="me-saved">${meSet.saved}</span></div>`;
            case "learning": return `
              <h2>Learning</h2><p class="muted me-lead">These settings shape your path, your reminders and the shortcuts you see.</p>
              <div class="me-field"><b>Daily goal</b><span class="muted small">XP per day. A lesson is 20 to 40 XP; a shortcut run is about 15.</span>
                <div class="me-seg" id="me-goal">${[[10, "Light", "About 5 min"], [30, "Steady", "About 10 min"], [50, "Serious", "About 20 min"], [100, "Intense", "About 40 min"]].map((g) => `<button class="${u.dailyGoal === g[0] ? "on" : ""}" data-goal="${g[0]}"><b class="mono">${g[0]} XP</b><span>${g[1]}</span><span class="muted small">${g[2]}</span></button>`).join("")}</div></div>
              <div class="me-field"><b>Keyboard</b><span class="muted small">Shortcuts, hints and runs use this layout. Excel for Mac and Windows use different keys for many shortcuts.</span>
                <div class="me-seg me-seg-2" id="me-os">${[["mac", "Mac", "Cmd, Option"], ["win", "Windows", "Ctrl, Alt, KeyTips"]].map((o) => `<button class="${document.body.dataset.os === o[0] ? "on" : ""}" data-os="${o[0]}"><b>${o[1]}</b><span class="muted small">${o[2]}</span></button>`).join("")}</div>
                <div class="me-preview small">Fill down shows as ${K(["Ctrl", "D"], ["Cmd", "D"])} and AutoSum as ${K(["Alt", "="], ["Cmd", "Shift", "T"])}.</div></div>
              <div class="me-field"><b>Your goal</b><span class="muted small">Used to order worlds and suggest tracks.</span>
                <select class="me-select">${["Get faster at work", "Prepare for a job or exam", "Learn financial modelling", "Analyse and report on data", "Teach Excel to others"].map((g) => `<option ${g === u.goal ? "selected" : ""}>${g}</option>`).join("")}</select></div>
              ${meToggle("leagues", T.leagues, "Join weekly leagues", "Turn this off to practise without rankings. Your XP still counts.")}`;
            case "appearance": return `
              <h2>Appearance</h2><p class="muted me-lead">Lessons and shortcuts work the same with every setting here.</p>
              <div class="me-field"><b>Colour</b><span class="muted small">Dark follows the same reference colours, so formulas read the same way.</span>
                <div class="me-seg me-seg-3">${[["Light", "Paper and navy"], ["Dark", "For evening practice"], ["Match system", "Follows your device"]].map((o, i) => `<button class="${i === 0 ? "on" : ""}"><b>${o[0]}</b><span class="muted small">${o[1]}</span></button>`).join("")}</div></div>
              <div class="me-field"><b>Sheet density</b><span class="muted small">Row height in lessons, cases and the sandbox.</span>
                <div class="me-seg me-seg-3">${[["Comfortable", "28 px rows"], ["Compact", "24 px rows, like Excel"], ["Large", "34 px rows, easier to read"]].map((o, i) => `<button class="${i === 1 ? "on" : ""}"><b>${o[0]}</b><span class="muted small">${o[1]}</span></button>`).join("")}</div></div>`;
            case "notifications": return `
              <h2>Notifications</h2><p class="muted me-lead">We send at most one reminder a day. Class notices come from your teacher.</p>
              <div class="me-row"><div class="me-row-t"><b>Streak reminder</b><span class="muted small">Sent only on days you haven't practised yet.</span></div><div class="me-inline"><select class="me-select" id="me-remind" ${T.remind ? "" : "disabled"}>${["07:30", "12:00", "17:30", "19:00", "21:00"].map((t) => `<option ${t === meSet.remindAt ? "selected" : ""}>${t}</option>`).join("")}</select><button class="me-switch ${T.remind ? "on" : ""}" role="switch" aria-checked="${T.remind}" aria-label="Streak reminder" data-me-toggle="remind"><i></i></button></div></div>
              ${meToggle("assign", T.assign, "Assignments", "New assignments and reminders 24 hours before they're due.")}
              ${meToggle("league", T.league, "League results", "Sunday evening, when the week closes.")}
              ${meToggle("cases", T.cases, "New cases", "When the weekly case opens on Monday.")}
              ${meToggle("weekly", T.weekly, "Weekly summary email", "XP, skills that improved and what's due for review.")}
              ${meToggle("news", T.news, "Product news", "New worlds and features, about once a month.")}`;
            case "sound": return `
              <h2>Sound and motion</h2><p class="muted me-lead">Feedback sounds and celebrations are short and can be turned off.</p>
              ${meToggle("sound", T.sound, "Sound effects", "A tone for correct answers and finished runs.")}
              ${meToggle("celebrate", T.celebrate, "Celebrations", "Confetti when you finish a lesson, a run or a case level.")}
              ${meToggle("motion", T.motion, "Reduce motion", "Removes animations, including the cursor glide. We also follow your system setting.")}`;
            case "privacy": return `
              <h2>Privacy and data</h2><p class="muted me-lead">Your workbooks and answers are used to show your progress and, if you're in a class, your teacher's reports.</p>
              ${meToggle("publicProfile", T.publicProfile, "Public profile", "Shows your username, streak and achievements to other learners in leagues and cases.")}
              <div class="me-row"><div class="me-row-t"><b>Export your data</b><span class="muted small">A .zip with your progress, answers and lesson workbooks as .xlsx files.</span></div><button class="btn" id="me-export">${ic("download")}Request export</button></div>
              ${meSet.exported ? `<div class="me-notice">${ic("mail")}<span>Export requested. We'll email a download link to jordan.lee@example.com within 24 hours. The link works for 7 days.</span></div>` : ""}
              <div class="me-danger">
                <h3>Delete account</h3>
                <p class="small">This permanently deletes your progress, streak, achievements, certificates and workbooks. Your Pro trial ends immediately. If you're in a class, your teacher keeps the grades already recorded but can no longer see your work. This can't be undone.</p>
                <label class="small">Type DELETE to confirm<input id="me-del" value="${meSet.confirmDelete}" autocomplete="off"></label>
                <button class="btn me-btn-danger" id="me-delbtn" ${meSet.confirmDelete === "DELETE" ? "" : "disabled"}>Delete my account</button>
              </div>`;
            case "connected": return `
              <h2>Connected accounts</h2><p class="muted me-lead">Connections let classes and companies manage access. You can disconnect at any time.</p>
              <div class="me-conn">${ic("school")}<div><b>Google Classroom</b><span class="muted small">${T.classroom ? "Connected. Business Analytics 210 assignments appear on your path." : "Not connected."}</span></div><button class="btn" data-me-toggle="classroom">${T.classroom ? "Disconnect" : "Connect"}</button></div>
              <div class="me-conn">${ic("building-2")}<div><b>Company sign-in (SSO)</b><span class="muted small">${T.sso ? "Connected through your company's identity provider." : "Available when your company is on the Teams plan."}</span></div><button class="btn" data-me-toggle="sso">${T.sso ? "Disconnect" : "Connect"}</button></div>
              <div class="me-conn off">${ic("sheet")}<div><b>Excel add-in</b><span class="muted small">Coaching inside Excel itself. Not available yet.</span></div><span class="chip">Planned</span></div>`;
        }
        return "";
    };
    el.innerHTML = `
    <div class="me-settings">
      <nav class="me-snav" aria-label="Settings sections">
        <div class="muted small me-snav-h">Settings</div>
        ${ME_SECTIONS.map((s) => `<button class="${meSet.section === s[0] ? "on" : ""}" data-me-sec="${s[0]}">${ic(s[1])}${s[2]}</button>`).join("")}
      </nav>
      <div class="me-sbody" id="me-sbody">${body()}</div>
    </div>`;
    setLoc("Settings!" + meSet.section, "=PREFERENCES()");
    const rerender = () => initSettings(el, {});
    el.onclick = (e) => {
        const sec = e.target.closest("[data-me-sec]");
        if (sec) { meSet.section = sec.dataset.meSec; meSet.saved = ""; rerender(); return; }
        const tg = e.target.closest("[data-me-toggle]");
        if (tg) { const k = tg.dataset.meToggle; T[k] = !T[k]; rerender(); return; }
        const goal = e.target.closest("[data-goal]");
        if (goal) { u.dailyGoal = +goal.dataset.goal; rerender(); return; }
        const os = e.target.closest("[data-os]");
        if (os) { const b = document.querySelector(`#x-os [data-o="${os.dataset.os}"]`); if (b) b.click(); else { document.body.dataset.os = os.dataset.os; go("settings"); } return; }
        const dir = e.target.closest("[data-me-dir]");
        if (dir) return;
        if (e.target.closest("[data-me-save]")) { meSet.saved = "Saved."; $("#me-saved", el).textContent = "Saved."; return; }
        if (e.target.closest("#me-export")) { meSet.exported = true; rerender(); return; }
        if (e.target.closest("#me-delbtn") && meSet.confirmDelete === "DELETE") {
            $("#me-delbtn", el).insertAdjacentHTML("afterend", `<p class="small" style="margin:8px 0 0">This is a demo, so nothing was deleted.</p>`);
        }
    };
    const del = $("#me-del", el);
    if (del) del.oninput = () => { meSet.confirmDelete = del.value; $("#me-delbtn", el).disabled = del.value !== "DELETE"; };
    const rem = $("#me-remind", el);
    if (rem) rem.onchange = () => (meSet.remindAt = rem.value);
}

/* =================== PLANS =================== */
const mePlan = { yearly: true };
function initPlans(el) {
    const u = DATA.user;
    const monthly = { free: "$0", pro: "$12", teams: "$15", class: "Free" };
    const perMonthly = { free: "", pro: "per month", teams: "per seat per month", class: "for verified teachers" };
    const rows = [
        ["Grid basics and Formatting worlds", 1, 1, 1, 1], ["All 11 worlds and 5 tracks", 0, 1, 1, 1], ["Daily formula and weekly cases", 1, 1, 1, 1], ["Leagues", 1, 1, 1, 1],
        ["Shortcut runs", "3 a day", 1, 1, 1], ["Review deck", 0, 1, 1, 1], ["Solution reveals for past cases", 0, 1, 1, 0], ["MO-200 mock exams", 0, 1, 1, 0], ["Certificates of completion", 0, 1, 1, 1],
        ["Assign lessons and runs", 0, 0, 1, 1], ["Progress reports", 0, 0, "Team", "Class"], ["Lesson builder", 0, 0, 0, 1], ["SSO and admin controls", 0, 0, 1, 0], ["Google Classroom and LTI", 0, 0, 0, 1],
    ];
    const faq = [
        ["What happens when my trial ends?", `You move to the Free plan on 3 December. Your progress, streak and achievements stay, and the worlds you've started stay visible. Lessons beyond Formatting lock until you subscribe.`],
        ["Can I switch between monthly and yearly?", "Yes. A switch takes effect at the end of the current billing period, and we show the new price before you confirm."],
        ["Do I need Excel installed?", "No. Lessons run in a practice spreadsheet in your browser. Some shortcuts belong to the browser, such as closing a tab, and those are practised in the desktop app or in Excel itself."],
        ["Is the Classroom plan really free?", "For teachers at accredited schools and universities, yes, up to 200 learners. We check eligibility with a school email address or a document."],
        ["Is the MO-200 track the official exam?", "No. It's practice mapped to the published exam objectives. The official exam is booked separately through Microsoft's testing partner."],
        ["Can I get a refund?", "Yearly plans can be refunded in full within 14 days of payment. Monthly plans can be cancelled at any time and run until the end of the month."],
    ];
    const cell = (v) => (v === 1 ? `<span class="me-yes">${ic("check")}</span>` : v === 0 ? `<span class="me-no">${ic("minus")}</span>` : `<span class="small">${v}</span>`);
    el.innerHTML = `
    <div class="me-page">
      <div class="me-trial">${ic("sparkles")}<div><b>Your Pro trial ends in ${u.trialDaysLeft} days.</b> <span>After that you move to Free and keep all your progress.</span></div><button class="btn primary">Keep Pro</button></div>
      <div class="me-plans-head">
        <div><h1>Plans</h1><p class="muted">Every plan includes the daily formula, weekly cases and leagues.</p></div>
        <div class="me-bill" role="group" aria-label="Billing period"><button class="${mePlan.yearly ? "" : "on"}" data-bill="m">Monthly</button><button class="${mePlan.yearly ? "on" : ""}" data-bill="y">Yearly <span class="chip good">Save up to 25%</span></button></div>
      </div>
      <div class="me-plans">
        ${DATA.plans.map((p) => {
            const price = mePlan.yearly ? p.price : monthly[p.id];
            const per = mePlan.yearly ? p.per : perMonthly[p.id];
            const current = p.id === "pro";
            return `<div class="me-plan ${p.highlight ? "hl" : ""}">
              ${current ? `<span class="chip hi me-cur">Your plan: trial</span>` : ""}
              <h3>${p.name}</h3>
              <div class="me-price"><b class="mono">${price}</b><span class="muted small">${per}</span></div>
              <p class="small muted">${p.desc}</p>
              <ul>${p.features.map((f) => `<li>${ic("check")}<span>${f}</span></li>`).join("")}</ul>
              <button class="btn ${p.highlight ? "primary" : ""}">${p.id === "free" ? "Switch to Free" : p.id === "pro" ? "Keep Pro" : p.id === "teams" ? "Talk to us about Teams" : "Apply as a teacher"}</button>
            </div>`;
        }).join("")}
      </div>
      <p class="muted small me-ph">Prices are placeholders while pricing is decided. Prices are in US dollars and exclude tax.</p>
      <section class="me-sec">
        <h3>Compare plans</h3>
        <div class="me-cmp-wrap"><table class="me-cmp">
          <thead><tr><th></th>${DATA.plans.map((p) => `<th>${p.name}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((r) => `<tr><td>${r[0]}</td>${r.slice(1).map((v) => `<td>${cell(v)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table></div>
      </section>
      <section class="me-sec">
        <h3>Questions</h3>
        <div class="me-faq">${faq.map((f, i) => `<details ${i === 0 ? "open" : ""}><summary>${f[0]}${ic("chevron-down")}</summary><p>${f[1]}</p></details>`).join("")}</div>
      </section>
    </div>`;
    $$("[data-bill]", el).forEach((b) => (b.onclick = () => { mePlan.yearly = b.dataset.bill === "y"; initPlans(el); }));
    setLoc("Plans!B2", mePlan.yearly ? "=PRICE(yearly)" : "=PRICE(monthly)");
}

/* =================== registrations =================== */
screen({ id: "reference", label: "Reference", group: "Practice", icon: "book-marked", tab: "learner", order: 8, init: initReference });
screen({ id: "profile", label: "Profile", group: "Me", icon: "user", init: initProfile });
screen({ id: "settings", label: "Settings", group: "Me", icon: "settings", init: initSettings });
screen({ id: "plans", label: "Plans", group: "Me", icon: "credit-card", init: initPlans });
