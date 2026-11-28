/* Practice and compete screens: shortcut library, cases lobby and results, leagues, daily archive. */

const CP = (() => {
    const r = rnd(1414);
    const REFC = ["var(--ref1)", "var(--ref2)", "var(--ref3)", "var(--ref4)", "var(--ref5)", "var(--ref6)"];

    function formulaHTML(f) {
        const esc = (s) => s.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));
        const body = f.slice(1);
        const toks = Engine.tokenize(body);
        const seen = {};
        let out = "=", last = 0;
        toks.forEach((t) => {
            out += esc(body.slice(last, t.start));
            const s = esc(body.slice(t.start, t.end));
            if (t.type === "ref") {
                const k = t.value.replace(/\$/g, "");
                if (seen[k] === undefined) seen[k] = Object.keys(seen).length;
                out += `<span class="tk-ref" style="--rc:${REFC[seen[k] % 6]}">${s}</span>`;
            } else if (t.type === "id") out += `<span class="tk-fn">${s}</span>`;
            else if (t.type === "str") out += `<span class="tk-str">${s}</span>`;
            else if (t.type === "num") out += `<span class="tk-num">${s}</span>`;
            else out += s;
            last = t.end;
        });
        return out + esc(body.slice(last));
    }

    const LEVEL_PTS = [50, 100, 150, 200, 300];
    const SOLUTIONS = {
        13: [
            ["What was the café's total revenue for October?", "=SUM(Sales[Amount])", "=SUMIFS(D2:D412,B2:B412,\">=2026-10-01\")", "Both work. The table reference keeps working when new rows are added."],
            ["How much did oat-milk drinks earn after the 8% service charge?", "=SUMIF(C2:C412,\"*oat*\",D2:D412)*(1+$H$1)", "=SUMPRODUCT(ISNUMBER(SEARCH(\"oat\",C2:C412))*D2:D412)*(1+$H$1)", "The wildcard version is shorter. Locking $H$1 matters once the formula is filled across months."],
            ["Which weekday had the highest average sale?", "=INDEX(J2:J8,MATCH(MAX(K2:K8),K2:K8,0))", "=XLOOKUP(MAX(K2:K8),K2:K8,J2:J8)", "Most top players built a seven-row helper table first, then looked up the maximum."],
            ["How many days did pastries outsell coffee?", "=SUMPRODUCT(--(M2:M32>N2:N32))", "=COUNT(FILTER(M2:M32,M2:M32>N2:N32))", "A daily helper table with one row per day made this level quick."],
            ["What price for the seasonal latte hits a 40% margin across the month?", "=ROUND(P1/(1-0.4),2)", "=LET(cost,P1,m,0.4,ROUND(cost/(1-m),2))", "LET names the margin so the answer reads like the question."],
        ],
        11: [
            ["How many seed varieties are stored in vault B?", "=COUNTIF(B2:B300,\"B\")", "=ROWS(FILTER(A2:A300,B2:B300=\"B\"))", "COUNTIF is enough here. FILTER helps in the next level."],
            ["Clean the species names and count unique ones.", "=COUNTA(UNIQUE(PROPER(TRIM(C2:C300))))", "=ROWS(UNIQUE(PROPER(TRIM(C2:C300))))", "Trimming before UNIQUE avoids counting \"maize \" and \"maize\" twice."],
            ["Find the germination rate for the oldest sample.", "=XLOOKUP(MIN(D2:D300),D2:D300,F2:F300)", "=INDEX(F2:F300,MATCH(MIN(D2:D300),D2:D300,0))", "XLOOKUP reads left to right with no column numbers to count."],
            ["Which vault has the highest average germination rate?", "=XLOOKUP(MAX(I2:I5),I2:I5,H2:H5)", "=INDEX(H2:H5,MATCH(MAX(I2:I5),I2:I5,0))", "A four-row summary with AVERAGEIF made the last step a lookup."],
        ],
    };
    const TOP = [["Diarmuid E.", 750, "24:10"], ["Andrew N.", 750, "26:42"], ["Kat M.", 700, "29:58"], ["Diana R.", 650, "21:03"], ["K. Osei", 650, "27:15"], ["mnemonic", 600, "19:47"], ["Ivo P.", 600, "25:31"], ["Lucía F.", 600, "28:09"], ["Sam L.", 450, "17:22"], ["Rhea M.", 450, "22:40"]];

    // shortcut matching
    const CODEKEY = { Equal: "=", Minus: "-", Semicolon: ";", Backquote: "`", Space: "Space", Enter: "Enter" };
    function parseCombo(s) {
        if (!s || s === "n/a" || /\s/.test(s.trim()) && !s.includes("+")) return null;
        if (/\bFn\b/.test(s)) return null;
        let key, mods;
        if (s.endsWith("++")) { mods = s.slice(0, -2).split("+"); key = "+"; } else { const p = s.split("+"); key = p.pop(); mods = p; }
        const set = new Set(mods.map((m) => (m === "Option" ? "Alt" : m)));
        return { mods: set, key: key === "Return" ? "Enter" : key };
    }
    function eventKeys(e) {
        const mods = new Set();
        if (e.ctrlKey) mods.add("Ctrl");
        if (e.metaKey) mods.add("Cmd");
        if (e.altKey) mods.add("Alt");
        if (e.shiftKey) mods.add("Shift");
        const cands = new Set();
        let k = e.key;
        if (k === " ") k = "Space";
        if (k.startsWith("Arrow")) cands.add("Arrow");
        if (k === "PageDown") k = "PgDn";
        if (k === "PageUp") k = "PgUp";
        cands.add(k.length === 1 ? k.toUpperCase() : k);
        if (e.code) {
            if (e.code.startsWith("Key")) cands.add(e.code.slice(3));
            if (e.code.startsWith("Digit")) cands.add(e.code.slice(5));
            if (CODEKEY[e.code]) cands.add(CODEKEY[e.code]);
        }
        return { mods, cands };
    }
    function matches(exp, e) {
        const got = eventKeys(e);
        if (got.mods.size !== exp.mods.size) {
            // shifted symbols such as $ % ! + may arrive with or without Shift listed
            const noShift = new Set([...got.mods].filter((m) => m !== "Shift"));
            const expNoShift = new Set([...exp.mods].filter((m) => m !== "Shift"));
            if (noShift.size !== expNoShift.size || ![...expNoShift].every((m) => noShift.has(m))) return false;
        } else if (![...exp.mods].every((m) => got.mods.has(m))) return false;
        return got.cands.has(exp.key) || got.cands.has(exp.key.toUpperCase());
    }

    return { r, formulaHTML, LEVEL_PTS, SOLUTIONS, TOP, parseCombo, matches };
})();

/* =================== SHORTCUT LIBRARY =================== */
function initShortcutLib(el, params) {
    const mac = isMac();
    const list = DATA.shortcuts;
    const groups = [...new Set(list.map((s) => s.group))];
    const practised = new Set();
    let filter = params.group || "All";
    const learned = list.filter((s) => s.mastery >= 80).length;
    const weak = list.filter((s) => s.mastery !== null && s.mastery < 40);

    // keyboard heatmap: weight each key by how much the learner uses shortcuts containing it
    const heat = {};
    list.forEach((s) => {
        const c = mac ? s.mac : s.win;
        if (!c || c === "n/a" || s.mastery === null) return;
        const parts = c.endsWith("++") ? [...c.slice(0, -2).split("+"), "+"] : c.split(/[+ ]/);
        parts.forEach((p) => {
            const keys = p === "Arrow" ? ["←", "↑", "→", "↓"] : [p === "Return" ? "Enter" : p === "Option" ? "Alt" : p];
            keys.forEach((k) => (heat[k] = (heat[k] || 0) + s.mastery));
        });
    });
    const maxHeat = Math.max(...Object.values(heat));
    const kb = [
        ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
        ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "Del"],
        ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
        ["Caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "Enter"],
        ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "Shift"],
        ...(mac ? [] : [["Ins", "Home", "PgUp", "End", "PgDn"]]),
        mac ? ["Fn", "Ctrl", "Alt", "Cmd", "Space", "Cmd", "Alt", "←", "↑", "↓", "→"] : ["Ctrl", "Win", "Alt", "Space", "Alt", "Ctrl", "←", "↑", "↓", "→"],
    ];
    const label = (k) => (mac && k === "Alt" ? "Opt" : k);
    const sym = { "$": "4", "%": "5", "!": "1", "+": "=" };
    const keyHeat = (k) => (heat[k] || 0) + (Object.keys(sym).filter((s) => sym[s] === k).reduce((a, s) => a + (heat[s] || 0), 0));
    const kbHTML = kb.map((row) => `<div class="cp-kbrow">${row.map((k) => {
        const h = keyHeat(k) / maxHeat;
        const w = { Space: 5, Enter: 2, Shift: 2.3, Tab: 1.5, Caps: 1.8, Del: 1.5, "\\": 1.3, Cmd: 1.5, Ctrl: 1.5, Alt: 1.4, Win: 1.3 }[k] || 1;
        return `<span class="cp-key ${h > 0.5 ? "cp-hot" : ""}" style="flex:${w};--h:${Math.round(h * 85)}%" title="${label(k)}">${label(k)}</span>`;
    }).join("")}</div>`).join("");

    el.innerHTML = `
    <div class="cp-page">
      <div class="cp-hero">
        <div class="cp-hero-main">
          <div class="muted small mono">Shortcuts!A1</div>
          <h1>Shortcuts</h1>
          <p class="muted">${list.length} shortcuts, shown for ${mac ? "Mac" : "Windows"}. Focus a row and press the keys to practise it. Runs put them together against the clock.</p>
          <div class="cp-actions"><button class="btn primary" data-go="keys">${ic("timer")}Start a shortcut run</button><button class="btn" id="cp-weak">${ic("target")}Drill my ${weak.length} weakest</button></div>
        </div>
        <div class="cp-stats">
          <div class="cp-stat"><b>0:${DATA.user.shortcutPB.toFixed(1)}</b><span>Personal best run</span></div>
          <div class="cp-stat"><b>${DATA.user.mouseFreeRuns}</b><span>Mouse-free runs</span></div>
          <div class="cp-stat"><b>${learned}<small>/${list.length}</small></b><span>Learned (80+ rating)</span></div>
          <div class="cp-stat"><b id="cp-sess">0</b><span>Practised this session</span></div>
        </div>
      </div>
      <div class="cp-split">
        <div class="cp-col">
          <div class="cp-chips" id="cp-chips">${["All", ...groups].map((g) => `<button class="cp-chip ${g === filter ? "on" : ""}" data-g="${g}">${g}<span>${g === "All" ? list.length : list.filter((s) => s.group === g).length}</span></button>`).join("")}</div>
          <div class="cp-tryhint" id="cp-tryhint">${ic("keyboard")}<span>Select a row, then press its shortcut. Rows marked <b>Practise in Excel</b> can't be captured in a browser.</span></div>
          <div id="cp-list"></div>
        </div>
        <aside class="cp-col cp-side">
          <div class="card"><h3>Where your fingers go</h3><p class="muted small" style="margin:0 0 12px">Keys shaded by how often they appear in shortcuts you know well.</p><div class="cp-kb">${kbHTML}</div></div>
          <div class="card"><h3>Weakest five</h3>${weak.slice().sort((a, b) => a.mastery - b.mastery).slice(0, 5).map((s) => `<div class="cp-weakrow"><span>${s.action}</span>${keyStr(mac ? s.mac : s.win)}</div>`).join("")}<button class="btn" style="margin-top:12px;width:100%" id="cp-weak2">${ic("target")}Drill these five</button></div>
          <div class="card"><h3>About browser shortcuts</h3><p class="muted small" style="margin:0">${K(["Ctrl", "W"], ["Cmd", "W"])} and ${K(["Ctrl", "N"], ["Cmd", "N"])} close and open browser windows, so a web page can't capture them. The desktop app can, and so can practising in Excel with the add-in.</p></div>
        </aside>
      </div>
    </div>`;

    const renderList = () => {
        const shown = filter === "All" ? groups : [filter];
        $("#cp-list", el).innerHTML = shown.map((g) => {
            const rows = list.filter((s) => s.group === g && (!weakOnly || (s.mastery !== null && s.mastery < 40)));
            if (!rows.length) return "";
            return `<div class="cp-group"><div class="cp-ghead"><h3>${g}</h3><span class="muted small">${rows.length} shortcuts</span></div>
              <div class="cp-rows">${rows.map((s) => {
                  const c = mac ? s.mac : s.win;
                  const exp = s.group === "Browser" || s.group === "Ribbon" ? null : CP.parseCombo(c);
                  const m = s.mastery;
                  const done = practised.has(s.id);
                  return `<div class="cp-srow ${done ? "cp-done" : ""} ${exp ? "" : "cp-notry"}" tabindex="0" data-id="${s.id}">
                    <span class="cp-act">${s.action}${s.note ? `<span class="cp-note">${s.note}</span>` : ""}</span>
                    <span class="cp-keys">${keyStr(c)}</span>
                    <span class="cp-mast">${m === null ? `<span class="muted small">n/a</span>` : `<span class="cp-bar"><i style="width:${m}%"></i></span><span class="mono small">${m}</span>`}</span>
                    <span class="cp-state">${done ? `<span class="chip good">${ic("check")} Practised</span>` : exp ? `<span class="cp-press">Press the keys</span>` : `<span class="chip">${s.group === "Browser" ? "Practise in the app" : "Practise in Excel"}</span>`}</span>
                  </div>`;
              }).join("")}</div></div>`;
        }).join("");
    };
    let weakOnly = false;
    renderList();

    $("#cp-chips", el).addEventListener("click", (e) => {
        const b = e.target.closest(".cp-chip");
        if (!b) return;
        filter = b.dataset.g;
        weakOnly = false;
        $$(".cp-chip", el).forEach((c) => c.classList.toggle("on", c === b));
        renderList();
    });
    const drill = () => {
        weakOnly = true;
        filter = "All";
        $$(".cp-chip", el).forEach((c) => c.classList.toggle("on", c.dataset.g === "All"));
        renderList();
        $("#cp-tryhint", el).innerHTML = `${ic("target")}<span>Showing your weakest shortcuts. Press each one twice to move it up your review deck.</span>`;
        const first = $(".cp-srow:not(.cp-notry)", el);
        if (first) first.focus();
    };
    $("#cp-weak", el).onclick = drill;
    $("#cp-weak2", el).onclick = drill;

    $("#cp-list", el).addEventListener("keydown", (e) => {
        const row = e.target.closest(".cp-srow");
        if (!row) return;
        if (["Control", "Meta", "Alt", "Shift"].includes(e.key)) return;
        if (e.key === "Tab") return;
        const s = list.find((x) => x.id === row.dataset.id);
        const exp = s.group === "Browser" || s.group === "Ribbon" ? null : CP.parseCombo(mac ? s.mac : s.win);
        if (!exp) return;
        const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
        e.preventDefault();
        if (CP.matches(exp, e)) {
            practised.add(s.id);
            $("#cp-sess", el).textContent = practised.size;
            const state = $(".cp-state", row);
            state.innerHTML = `<span class="chip good">${ic("check")} Practised</span>`;
            row.classList.add("cp-done");
            burst(state);
            const next = row.nextElementSibling;
            if (next) setTimeout(() => next.focus(), 250);
        } else if (plain && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            const sib = e.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
            if (sib) sib.focus();
        } else {
            row.classList.remove("cp-miss");
            void row.offsetWidth;
            row.classList.add("cp-miss");
        }
    });
    setLoc("Shortcuts!A1", `=COUNTIF(rating,">=80")  ${learned}`);
}

/* =================== CASES LOBBY =================== */
function initCases(el) {
    const live = DATA.cases[0];
    const past = DATA.cases.slice(1);
    const entered = past.filter((c) => c.myScore !== null);
    const best = Math.min(...entered.map((c) => c.myRank));
    const total = entered.reduce((a, c) => a + c.myScore, 0);
    el.innerHTML = `
    <div class="cp-page">
      <div class="cp-casehero">
        <div class="cp-casehero-main">
          <div class="cp-live"><i></i>Open now, closes ${live.closes}</div>
          <div class="muted small mono">Case ${live.n}</div>
          <h1>${live.title}</h1>
          <p>A freight forwarder logs sixteen shipments from four ports. Five levels, each harder than the last, on one workbook. You have 30 minutes from the moment you open it.</p>
          <div class="cp-meta"><span class="chip">${ic("users")} ${live.players.toLocaleString()} players so far</span><span class="chip">${ic("layers")} ${live.levels} levels</span><span class="chip">${ic("timer")} 30 minutes</span><span class="chip">${ic("function-square")} ${live.topic}</span></div>
          <div class="cp-actions"><button class="btn primary big" data-go="arena">${ic("play")}Enter case ${live.n}</button><span class="muted small">You can enter once. The timer starts when the workbook opens.</span></div>
        </div>
        <div class="cp-ladder">
          ${CP.LEVEL_PTS.map((p, i) => `<div class="cp-rung" style="--w:${30 + i * 17}%"><span>Level ${i + 1}</span><b>${p} pts</b></div>`).join("")}
          <div class="muted small" style="margin-top:6px">${CP.LEVEL_PTS.reduce((a, b) => a + b, 0)} points available. Levels open one at a time.</div>
        </div>
      </div>

      <div class="cp-split">
        <div class="cp-col">
          <div class="cp-ghead"><h2>Past cases</h2><span class="muted small">Solutions from the top ten open when a case closes.</span></div>
          <table class="cp-table">
            <thead><tr><th>Case</th><th>Topic</th><th class="r">Players</th><th class="r">Your score</th><th class="r">Your rank</th><th>Percentile</th><th class="r">Top score</th></tr></thead>
            <tbody>${past.map((c) => {
                const pct = c.myRank ? Math.round((1 - c.myRank / c.players) * 100) : null;
                return `<tr class="rowlink" data-go="caseresult" data-p='{"n":${c.n}}' tabindex="0">
                  <td><span class="mono muted small">#${c.n}</span> <b>${c.title}</b></td><td class="muted small">${c.topic}</td><td class="r mono">${c.players.toLocaleString()}</td>
                  <td class="r mono">${c.myScore ?? "<span class='muted'>Not entered</span>"}</td><td class="r mono">${c.myRank ? c.myRank.toLocaleString() : ""}</td>
                  <td>${pct !== null ? `<span class="cp-pbar"><i style="width:${pct}%"></i></span><span class="mono small">top ${100 - pct}%</span>` : ""}</td><td class="r mono">${c.top}</td></tr>`;
            }).join("")}</tbody>
          </table>
        </div>
        <aside class="cp-col cp-side">
          <div class="card"><h3>Your season</h3>
            <div class="cp-kv"><span>Cases entered</span><b>${entered.length} of ${past.length}</b><span>Best rank</span><b>${best.toLocaleString()}</b><span>Points this season</span><b>${total.toLocaleString()}</b><span>Best finish</span><b>Top ${Math.max(1, Math.round((best / 3510) * 100))}%</b></div>
          </div>
          <div class="card"><h3>How scoring works</h3>
            <ol class="cp-ol">
              <li><b>Levels add up.</b> Each solved level adds its points. Level 5 is worth as much as levels 1 to 3 together.</li>
              <li><b>Ties go to time.</b> Players on the same score are ranked by when they submitted their last correct answer.</li>
              <li><b>Wrong answers cost time.</b> A wrong submission adds 10 seconds, never points.</li>
            </ol>
          </div>
          <div class="card"><h3>Practise first</h3><p class="muted small" style="margin:0 0 10px">The boss case at the end of each world uses the same format with no clock pressure on the leaderboard.</p><button class="btn" data-go="map">${ic("map")}Go to the path</button></div>
        </aside>
      </div>
    </div>`;
    setLoc("Cases!C14", `=CASE("${live.title}")`);
}

/* =================== CASE RESULTS =================== */
function initCaseResult(el, params) {
    const n = params.n || 13;
    const c = DATA.cases.find((x) => x.n === n) || DATA.cases[1];
    const sols = CP.SOLUTIONS[c.n] || CP.SOLUTIONS[13];
    const levels = Math.min(c.levels, sols.length);
    const pts = CP.LEVEL_PTS.slice(0, levels);
    let left = c.myScore || 0;
    const solved = pts.map((p) => (left >= p ? ((left -= p), true) : false));
    const hr = rnd(c.n * 31);
    const max = pts.reduce((a, b) => a + b, 0);
    const buckets = Array.from({ length: 16 }, (_, i) => {
        const x = i / 15;
        return Math.round(120 * Math.exp(-Math.pow((x - 0.35) / 0.22, 2)) + 20 * hr() + (i === 15 ? 6 : 0));
    });
    const myB = c.myScore !== null ? Math.min(15, Math.floor((c.myScore / max) * 15.99)) : -1;
    const bmax = Math.max(...buckets);
    const pct = c.myRank ? Math.round((1 - c.myRank / c.players) * 100) : null;
    el.innerHTML = `
    <div class="cp-page">
      <div class="cp-crumb"><button class="btn ghost" data-go="cases">${ic("arrow-left")}All cases</button></div>
      <div class="cp-reshead">
        <div><div class="muted small mono">Case ${c.n}, closed</div><h1>${c.title}</h1><p class="muted" style="margin:6px 0 0">${c.players.toLocaleString()} players. ${c.topic}.</p></div>
        <div class="cp-stats">
          <div class="cp-stat"><b>${c.myScore ?? "-"}<small>/${max}</small></b><span>Your score</span></div>
          <div class="cp-stat"><b>${c.myRank ? c.myRank.toLocaleString() : "-"}</b><span>Your rank</span></div>
          <div class="cp-stat"><b>${pct !== null ? "Top " + (100 - pct) + "%" : "-"}</b><span>Percentile</span></div>
          <div class="cp-stat"><b>${c.top}</b><span>Top score</span></div>
        </div>
      </div>
      <div class="cp-split">
        <div class="cp-col">
          <div class="card"><h3>Score distribution</h3>
            <div class="cp-hist">${buckets.map((b, i) => `<div class="${i === myB ? "me" : ""}" style="height:${(b / bmax) * 100}%" title="${Math.round((i / 16) * max)} to ${Math.round(((i + 1) / 16) * max)} points"></div>`).join("")}</div>
            <div class="cp-histx"><span>0</span><span>${Math.round(max / 4)}</span><span>${Math.round(max / 2)}</span><span>${Math.round((max * 3) / 4)}</span><span>${max}</span></div>
          </div>
          <div class="cp-ghead"><h2>Solutions</h2><span class="muted small">Two of the top ten answers for each level, with a note on what made them work.</span></div>
          ${sols.slice(0, levels).map((s, i) => `
            <div class="cp-sol ${solved[i] ? "cp-solved" : ""}">
              <div class="cp-solhead"><b>Level ${i + 1}</b><span class="mono small">${pts[i]} pts</span><span style="flex:1"></span>${solved[i] ? `<span class="chip good">${ic("check")} You solved it</span>` : `<span class="chip">Not solved</span>`}</div>
              <p>${s[0]}</p>
              <div class="cp-fbar"><span class="cp-who">${CP.TOP[0][0]}</span><span class="cp-fx">fx</span><code>${CP.formulaHTML(s[1])}</code><span class="mono small muted">${s[1].length} chars</span></div>
              <div class="cp-fbar"><span class="cp-who">${CP.TOP[5][0]}</span><span class="cp-fx">fx</span><code>${CP.formulaHTML(s[2])}</code><span class="mono small muted">${s[2].length} chars</span></div>
              <div class="cp-solnote">${ic("lightbulb")}<span>${s[3]}</span></div>
            </div>`).join("")}
        </div>
        <aside class="cp-col cp-side">
          <div class="card"><h3>Your levels</h3>${pts.map((p, i) => `<div class="cp-lvrow"><span>Level ${i + 1}</span><span class="mono small">${p} pts</span>${solved[i] ? `<span class="chip good">${ic("check")} Solved</span>` : `<span class="chip">Not solved</span>`}</div>`).join("")}
            <button class="btn primary" style="width:100%;margin-top:12px" data-go="arena">${ic("rotate-ccw")}Replay case ${c.n}</button>
            <div class="muted small" style="margin-top:8px">Replays don't change the leaderboard. They count toward your skill ratings.</div>
          </div>
          <div class="card"><h3>Top ten</h3>
            <table class="cp-mini">${CP.TOP.map((t, i) => `<tr><td class="mono muted">${i + 1}</td><td>${t[0]}</td><td class="r mono">${t[1]}</td><td class="r mono muted">${t[2]}</td></tr>`).join("")}</table>
          </div>
        </aside>
      </div>
    </div>`;
    setLoc(`Cases!C${c.n}`, `=RANK(${c.myRank ?? "\"none\""})`);
}

/* =================== LEAGUES =================== */
function initLeagues(el) {
    const tiers = DATA.leagueTiers;
    const cur = tiers.findIndex((t) => t.id === DATA.user.league);
    const L = DATA.league;
    const end = Date.now() + ((3 * 24 + 6) * 3600 + 41 * 60 + 12) * 1000;
    const mr = rnd(77);
    const moves = L.map(() => { const v = mr(); return v < 0.3 ? 1 : v < 0.55 ? -1 : 0; });
    const history = [["Number", 2, "up"], ["Number", 9, "stay"], ["Number", 4, "up"], ["Currency", 14, "stay"], ["Currency", 22, "down"], ["Number", 3, "up"], ["Currency", 11, "stay"], ["Currency", 3, "now"]];
    el.innerHTML = `
    <div class="cp-page">
      <div class="cp-reshead">
        <div><div class="muted small mono">Leagues!C3</div><h1>${tiers[cur].name} league</h1><p class="muted" style="margin:6px 0 0;max-width:520px">You're grouped with ${L.length} people who practise about as much as you. XP earned this week decides who moves up. Tiers are named after Excel number formats.</p></div>
        <div class="cp-count"><span class="muted small">Week ends in</span><b id="cp-cd">3d 6h 41m</b><span class="muted small">Sunday at midnight, your time</span><button class="btn small" data-go="weekend" style="margin-top:6px">${ic("flag")}Preview the week close</button></div>
      </div>
      <div class="cp-tiers">${tiers.map((t, i) => `<div class="cp-tier ${i < cur ? "past" : i === cur ? "cur" : ""}"><span class="cp-tierico">${ic(i < cur ? "check" : t.icon)}</span><b>${t.name}</b><span class="small muted">${i < cur ? "Passed" : i === cur ? "You are here" : i === cur + 1 ? "Next" : "Locked"}</span></div>`).join('<span class="cp-tierline"></span>')}</div>
      <div class="cp-split">
        <div class="cp-col">
          <table class="cp-table cp-league">
            <thead><tr><th class="r">#</th><th>Learner</th><th class="r">Streak</th><th class="r">XP this week</th><th></th></tr></thead>
            <tbody>${L.map((p, i) => {
                const zone = i < 5 ? "up" : i >= L.length - 5 ? "down" : "";
                const sep = i === 5 ? `<tr class="cp-zone"><td colspan="5">${ic("arrow-up")} Top 5 move up to ${tiers[cur + 1].name}</td></tr>` : i === L.length - 5 ? `<tr class="cp-zone cp-zdown"><td colspan="5">${ic("arrow-down")} Bottom 5 move down to ${tiers[cur - 1].name}</td></tr>` : "";
                const ini = p.me ? DATA.user.initials : p.name.split(" ").map((s) => s[0]).join("");
                const mv = moves[i];
                return sep + `<tr class="cp-z${zone} ${p.me ? "cp-me" : ""}"><td class="r mono">${i + 1}</td><td><span class="cp-av" style="--c:${["var(--ref1)", "var(--ref2)", "var(--ref3)", "var(--ref4)", "var(--ref5)", "var(--ref6)"][i % 6]}">${ini}</span>${p.me ? `<b>You</b>` : p.name}</td><td class="r mono">${p.streak ? ic("flame") + " " + p.streak : ""}</td><td class="r mono"><b>${p.xp.toLocaleString()}</b></td><td class="cp-mv">${p.me ? "" : mv > 0 ? `<span class="up">${ic("chevron-up")}</span>` : mv < 0 ? `<span class="down">${ic("chevron-down")}</span>` : ""}</td></tr>`;
            }).join("")}</tbody>
          </table>
        </div>
        <aside class="cp-col cp-side">
          <div class="card"><h3>This week</h3>
            <div class="cp-kv"><span>Your rank</span><b>${L.findIndex((p) => p.me) + 1} of ${L.length}</b><span>XP this week</span><b>${DATA.user.xpWeek.toLocaleString()}</b><span>Lead over 6th place</span><b>${(DATA.user.xpWeek - L[5].xp).toLocaleString()} XP</b><span>Behind 1st place</span><b>${(L[0].xp - DATA.user.xpWeek).toLocaleString()} XP</b></div>
            <p class="muted small" style="margin:10px 0 0">One lesson a day is enough to stay in the top five this week.</p>
          </div>
          <div class="card"><h3>Last eight weeks</h3>
            <div class="cp-hist8">${history.map((h) => `<div class="cp-hw cp-h${h[2]}"><span class="mono small">${h[1]}</span><i>${ic(h[2] === "up" ? "arrow-up" : h[2] === "down" ? "arrow-down" : h[2] === "now" ? "dot" : "minus")}</i><span class="small muted">${h[0].slice(0, 3)}</span></div>`).join("")}</div>
            <div class="muted small" style="margin-top:8px">Final rank each week, oldest first.</div>
          </div>
          <div class="card"><h3>Prefer not to compete?</h3><p class="muted small" style="margin:0 0 10px">Leagues are optional. If you leave, your XP still counts toward your daily goal and skill ratings, and nobody sees your name in a table.</p><button class="btn" data-go="settings">${ic("settings")}Change in settings</button></div>
        </aside>
      </div>
    </div>`;
    const tick = () => {
        const t = $("#cp-cd", el);
        if (!t || !document.body.contains(t)) return clearInterval(state.cpLeagueT);
        const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
        t.textContent = `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m ${String(s % 60).padStart(2, "0")}s`;
    };
    clearInterval(state.cpLeagueT);
    state.cpLeagueT = setInterval(tick, 1000);
    tick();
    setLoc("Leagues!C3", `=RANK(You)  ${L.findIndex((p) => p.me) + 1}`);
}

/* =================== DAILY ARCHIVE =================== */
function initDailyArchive(el) {
    const D = DATA.daily;
    const ar = rnd(1124);
    // November 2026: 1st is a Sunday, today is the 24th
    const days = Array.from({ length: 30 }, (_, i) => {
        const d = i + 1;
        if (d > 24) return { d, future: true };
        const back = 24 - d;
        const p = D[back];
        if (p) return { d, ...p };
        const solved = ar() > 0.18;
        return { d, n: 318 - back, title: "", solved, len: solved ? 32 + Math.floor(ar() * 38) : null, tries: solved ? 1 + Math.floor(ar() * 3) : null, median: 45 + Math.floor(ar() * 25) };
    });
    const solvedDays = days.filter((x) => x.solved);
    const bestLen = Math.min(...solvedDays.map((x) => x.len));
    let streak = 0;
    for (let d = 23; d >= 1; d--) { if (days[d - 1].solved) streak++; else break; }
    const under = solvedDays.filter((x) => x.len < x.median).length;
    const lead = 6; // Monday-first offset: Nov 1 is a Sunday
    el.innerHTML = `
    <div class="cp-page">
      <div class="cp-crumb"><button class="btn ghost" data-go="daily">${ic("arrow-left")}Today's puzzle</button></div>
      <div class="cp-reshead">
        <div><div class="muted small mono">Daily!#${D[0].n}</div><h1>Daily archive</h1><p class="muted" style="margin:6px 0 0;max-width:520px">Every puzzle since you joined. Open any day to try it again; replays don't change your stats.</p></div>
        <div class="cp-stats">
          <div class="cp-stat"><b>${DATA.user.dailySolved}</b><span>Solved</span></div>
          <div class="cp-stat"><b>${streak}</b><span>Current streak</span></div>
          <div class="cp-stat"><b>${bestLen}</b><span>Shortest formula</span></div>
          <div class="cp-stat"><b>${Math.round((under / solvedDays.length) * 100)}%</b><span>Shorter than median</span></div>
        </div>
      </div>
      <div class="cp-split">
        <div class="cp-col">
          <div class="card">
            <div class="cp-ghead" style="margin:0 0 10px"><h3 style="margin:0">November 2026</h3><span class="muted small">Number in each day is your formula length.</span></div>
            <div class="cp-cal">
              ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="cp-dow">${d}</div>`).join("")}
              ${Array.from({ length: lead }, () => `<div class="cp-day cp-empty"></div>`).join("")}
              ${days.map((x) => x.future ? `<div class="cp-day cp-future"><span class="cp-dn">${x.d}</span></div>`
                  : `<button class="cp-day ${x.d === 24 ? "cp-today" : x.solved ? (x.len < x.median ? "cp-short" : "cp-solved") : "cp-missed"}" data-go="daily" title="#${x.n}${x.title ? " " + x.title : ""}">
                      <span class="cp-dn">${x.d}</span><span class="mono cp-dl">${x.d === 24 ? "Today" : x.solved ? x.len : ic("minus")}</span><span class="cp-dno mono">#${x.n}</span></button>`).join("")}
            </div>
            <div class="cp-legend"><span><i class="cp-short"></i>Shorter than median</span><span><i class="cp-solved"></i>Solved</span><span><i class="cp-missed"></i>Missed</span><span><i class="cp-today"></i>Today</span></div>
          </div>
        </div>
        <aside class="cp-col cp-side">
          <div class="card"><h3>Last two weeks</h3>
            <table class="cp-mini cp-dl2">${D.slice(1).map((p) => {
                const w = 100;
                return `<tr class="rowlink" data-go="daily"><td class="mono muted">#${p.n}</td><td>${p.title}</td><td class="cp-vs">${p.solved ? `<span class="cp-lenbar"><i style="width:${(p.len / w) * 100}%"></i><em style="left:${(p.median / w) * 100}%"></em></span>` : `<span class="muted small">Not solved</span>`}</td><td class="r mono">${p.solved ? p.len : ""}</td></tr>`;
            }).join("")}</table>
            <div class="muted small" style="margin-top:8px">Bar is your length, the tick is the median.</div>
          </div>
        </aside>
      </div>
    </div>`;
    setLoc(`Daily!#${D[0].n}`, `=COUNT(solved)  ${DATA.user.dailySolved}`);
}

screen({ id: "shortcuts", label: "Shortcuts", group: "Practice", icon: "keyboard", parent: "practice", init: initShortcutLib });
screen({ id: "dailyarchive", label: "Daily archive", group: "Practice", icon: "calendar-days", parent: "daily", init: initDailyArchive });
screen({ id: "cases", label: "Cases", group: "Compete", icon: "trophy", tab: "learner", order: 5, init: initCases });
screen({ id: "caseresult", label: "Case results", group: "Compete", icon: "medal", parent: "cases", init: initCaseResult });
screen({ id: "leagues", label: "Leagues", group: "Compete", icon: "medal", tab: "learner", order: 6, init: initLeagues });
