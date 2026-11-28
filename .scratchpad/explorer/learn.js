/* learn screens: Today, Library, Review, Onboarding */

const LN = {
    current() {
        for (const w of DATA.worlds) {
            const l = w.lessons.find((x) => x.state === "now");
            if (l) return { w, l, i: w.lessons.indexOf(l) };
        }
        return { w: DATA.worlds[0], l: DATA.worlds[0].lessons[0], i: 0 };
    },
    sc(action) { return DATA.shortcuts.find((s) => s.action === action); },
    keysFor(s) { return keyStr(isMac() ? s.mac : s.win); },
    // only listen while our screen is visible
    onKey(el, fn) {
        const h = (e) => {
            if (!document.body.contains(el) || !el.classList.contains("on")) { document.removeEventListener("keydown", h, true); return; }
            fn(e);
        };
        document.addEventListener("keydown", h, true);
    },
};

/* =================== TODAY =================== */
function initToday(el) {
    const U = DATA.user;
    const { w, l, i } = LN.current();
    const due = DATA.reviews.filter((r) => r.due === "Today");
    const d = DATA.daily[0];
    const c = DATA.cases[0];
    const lg = DATA.league;
    const meIdx = lg.findIndex((p) => p.me);
    const around = lg.slice(Math.max(0, meIdx - 2), meIdx + 3);
    const recent = [
        { kind: "Shortcut", name: "Cycle $ references", detail: LN.keysFor(LN.sc("Cycle $ references")), when: "Today" },
        { kind: "Shortcut", name: "Fill down", detail: LN.keysFor(LN.sc("Fill down")), when: "Yesterday" },
        { kind: "Function", name: "PROPER", detail: `<code class="mono">=PROPER(A2)</code>`, when: "2 days ago" },
        { kind: "Shortcut", name: "AutoSum", detail: LN.keysFor(LN.sc("AutoSum")), when: "3 days ago" },
        { kind: "Function", name: "ROUND", detail: `<code class="mono">=ROUND(A1,2)</code>`, when: "4 days ago" },
    ];
    const week = ["M", "T", "W", "T", "F", "S", "S"];
    const nextLessons = w.lessons.slice(i + 1, i + 4);
    el.innerHTML = `
    <div class="ln-today">
      <div class="ln-main">
        <div class="ln-hello enter">
          <div class="muted small mono">Tuesday 24 November</div>
          <h1>Good afternoon, ${U.first}</h1>
          <p class="muted">You're ${U.dailyGoal - U.xpToday} XP from today's goal. The lesson below will get you there, and your ${U.streak}-day streak stays safe.</p>
        </div>

        <div class="card ln-continue">
          <div class="ln-cont-main">
            <div class="muted small mono">${w.name}!${Engine.addr(1 + Math.floor(i / 4) * 2, Math.floor(i / 4) % 2 ? [7, 5, 3, 1][i % 4] : [1, 3, 5, 7][i % 4])}, lesson ${i + 1} of ${w.lessons.length}</div>
            <h2>${l.t}</h2>
            <p class="muted">${l.desc}</p>
            <div class="ln-row"><span class="chip">${ic("clock")} ${l.mins} min</span><span class="chip">${ic("sigma")} ${l.xp} XP</span><span class="chip">${ic("keyboard")} ${isMac() ? "Cmd+T" : "F4"}, ${MOD()}+D</span></div>
            <div class="ln-row" style="margin-top:14px"><button class="btn primary big" data-go="lesson">${ic("play")}Continue lesson</button><button class="btn" data-go="map" data-p='{"world":${w.n}}'>${ic("map")}Open the ${w.name} path</button></div>
          </div>
          <div class="ln-cont-side">
            <div class="ln-minisheet" aria-hidden="true">
              <div class="ln-ms-f mono">=<span style="color:var(--ref1)">D2</span>*<span style="color:var(--ref2)">$G$1</span></div>
              <table>
                <tr><th></th><th>D</th><th>E</th><th>G</th></tr>
                <tr><th>1</th><td class="h">Subtotal</td><td class="h">Tax</td><td class="r2">8%</td></tr>
                <tr><th>2</th><td class="r1">$54.00</td><td class="cur">$4.32</td><td></td></tr>
                <tr><th>3</th><td>$48.00</td><td>$3.84</td><td></td></tr>
                <tr><th>4</th><td>$24.00</td><td>$1.92</td><td></td></tr>
              </table>
            </div>
            <div class="small muted" style="margin-top:10px">Up next in ${w.name}</div>
            ${nextLessons.map((n) => `<div class="ln-next">${ic(n.boss ? "swords" : "lock")}<span>${n.t}</span><span class="muted small">${n.mins} min</span></div>`).join("")}
          </div>
        </div>

        <div class="ln-two">
          <div class="card ln-review">
            <div class="ln-cardhead"><h3>Review</h3><span class="chip hi">${due.length} due today</span></div>
            <p class="small muted" style="margin:0 0 10px">Short recall questions on things you learned recently. About two minutes.</p>
            ${due.map((r) => `<div class="ln-rv">${ic(r.kind === "shortcut" ? "keyboard" : r.kind === "function" ? "function-square" : "lightbulb")}<span>${r.kind === "shortcut" ? r.q : r.q.length > 90 ? r.q.slice(0, r.q.lastIndexOf(" ", 86)) + "..." : r.q}</span></div>`).join("")}
            <button class="btn primary" data-go="review" style="margin-top:12px">${ic("repeat")}Start review</button>
          </div>
          <div class="card ln-dailyc">
            <div class="ln-cardhead"><h3>Daily formula #${d.n}</h3><span class="muted small">${d.players.toLocaleString()} players</span></div>
            <p class="small muted" style="margin:0 0 10px">${d.title}. Write one formula that works for six rows. Shorter formulas score better.</p>
            <div class="ln-dgrid">${["ada lovelace", "grace hopper", "alan turing"].map((n, k) => `<div class="mono">${n}</div><div class="mono ln-arrow">${ic("arrow-right")}</div><div class="mono">${["Lovelace, A.", "Hopper, G.", "Turing, A."][k]}</div>`).join("")}</div>
            <div class="ln-row" style="margin-top:12px"><button class="btn" data-go="daily">${ic("calendar-check")}Play today's puzzle</button><span class="muted small">Median ${d.median} characters</span></div>
          </div>
        </div>

        <div>
          <div class="ln-sechead"><h2>Your tracks</h2><button class="btn ghost small" data-go="library">See the library</button></div>
          <div class="ln-tracks">
            ${DATA.tracks.map((t) => `<button class="ln-track card" data-go="library" data-p='{"track":"${t.id}"}'>
                <div class="ln-tr-top">${ic(t.icon)}<b>${t.name}</b><span class="mono small muted">${t.pct}%</span></div>
                <div class="databar"><i style="width:${t.pct}%"></i></div>
                <div class="small muted">${t.worlds.length} worlds, about ${t.hours} hours</div>
              </button>`).join("")}
          </div>
        </div>
      </div>

      <aside class="ln-side">
        <div class="card">
          <div class="goal-ring"><div class="ring" style="--p:${Math.round((U.xpToday / U.dailyGoal) * 100)}" data-l="${U.xpToday}/${U.dailyGoal}"></div>
            <div><h3 style="margin:0">Daily goal</h3><div class="muted small">${U.dailyGoal - U.xpToday} XP to go</div></div></div>
          <div class="week">${week.map((x, k) => `<div>${x}<i class="${k < 1 ? "on" : k === 1 ? "today" : ""}"></i></div>`).join("")}</div>
          <div class="ln-streak">${ic("flame")}<div><b>${U.streak}-day streak</b><div class="muted small">Longest ${U.longestStreak} days. Practise anything for five minutes to keep it.</div></div></div>
        </div>

        <div class="card ln-case">
          <div class="ln-cardhead"><span class="chip bad">${ic("radio")} Live</span><span class="muted small">Closes ${c.closes}</span></div>
          <h3 style="margin:8px 0 4px">Case ${c.n}: ${c.title}</h3>
          <div class="small muted">${c.levels} levels on ${c.topic}. ${c.players.toLocaleString()} players so far.</div>
          <button class="btn" data-go="cases" style="margin-top:12px">${ic("trophy")}See the case</button>
        </div>

        <div class="card league">
          <div class="ln-cardhead"><h3>Currency league</h3><span class="muted small">3 days left</span></div>
          <table>${around.map((p) => `<tr class="${p.me ? "me" : ""}"><td>${lg.indexOf(p) + 1}</td><td>${p.name}</td><td>${p.xp.toLocaleString()}</td></tr>`).join("")}</table>
          <div class="small muted" style="margin-top:8px">You're ${(lg[meIdx - 1].xp - U.xpWeek).toLocaleString()} XP behind 2nd place. Top 5 move up to Accounting.</div>
          <button class="btn ghost small" data-go="leagues" style="padding:8px 0 0">See the whole league</button>
        </div>

        <div class="card">
          <h3>Recently learned</h3>
          ${recent.map((r) => `<div class="ln-recent"><div><b>${r.name}</b><div class="muted small">${r.kind}, ${r.when}</div></div>${r.detail}</div>`).join("")}
        </div>

        <div class="card">
          <h3>Updates</h3>
          ${DATA.notifications.map((n) => `<div class="ln-note">${ic(n.icon)}<span>${n.text}</span><span class="muted small">${n.time}</span></div>`).join("")}
        </div>
      </aside>
    </div>`;
    setLoc("Today!A1", `=GOAL(${U.xpToday}, ${U.dailyGoal})`);
}

/* =================== LIBRARY =================== */
function initLibrary(el, params) {
    let filter = "all";
    let query = "";
    const track = DATA.tracks.find((t) => t.id === params.track);
    const status = (w) => (w.pct === 100 ? "done" : w.pct > 0 ? "progress" : "new");
    const total = DATA.worlds.reduce((s, w) => s + w.lessons.length, 0);
    el.innerHTML = `
    <div class="ln-lib">
      <div class="ln-lib-head">
        <div><div class="muted small mono">Library!A1</div><h1>Library</h1>
          <p class="muted" style="margin:6px 0 0;max-width:620px">${DATA.worlds.length} worlds and ${total} lessons, grouped into tracks. A track is a suggested order; you can open any world you've unlocked.</p></div>
        <label class="ln-search">${ic("search")}<input id="ln-q" type="search" placeholder="Search lessons, for example XLOOKUP or dates" aria-label="Search lessons" data-autofocus><span class="kbd">/</span></label>
      </div>

      <div class="ln-tracks big">
        ${DATA.tracks.map((t) => `<div class="card ln-trackbig ${track && track.id === t.id ? "on" : ""}">
            <div class="ln-tr-top">${ic(t.icon)}<b>${t.name}</b></div>
            <p class="small muted">${t.desc}</p>
            <div class="ln-worldpills">${t.worlds.map((n) => `<button class="ln-pill" data-go="map" data-p='{"world":${n}}'>${n}. ${DATA.worlds[n - 1].name}</button>`).join("")}</div>
            <div class="ln-tr-foot"><div class="databar" style="flex:1"><i style="width:${t.pct}%"></i></div><span class="mono small">${t.pct}%</span></div>
            <div class="small muted">About ${t.hours} hours. ${t.learners} learners.</div>
          </div>`).join("")}
      </div>

      <div class="ln-sechead">
        <h2 id="ln-libtitle">All worlds</h2>
        <div class="ln-chips">${[["all", "All"], ["progress", "In progress"], ["new", "Not started"], ["done", "Done"]].map(([k, v]) => `<button class="ln-chipbtn ${k === "all" ? "on" : ""}" data-f="${k}">${v}</button>`).join("")}</div>
      </div>
      <div id="ln-results"></div>
    </div>`;

    const render = () => {
        const out = $("#ln-results", el);
        if (query) {
            const q = query.toLowerCase();
            const hits = [];
            DATA.worlds.forEach((w) => w.lessons.forEach((l, i) => { if ((l.t + " " + l.desc + " " + w.name).toLowerCase().includes(q)) hits.push({ w, l, i }); }));
            $("#ln-libtitle", el).textContent = `${hits.length} ${hits.length === 1 ? "lesson" : "lessons"} matching "${query}"`;
            out.innerHTML = hits.length ? `<table class="ln-hits"><thead><tr><th>Lesson</th><th>World</th><th>Length</th><th>Status</th></tr></thead><tbody>${hits.map(({ w, l, i }) => `<tr class="rowlink" data-go="map" data-p='{"world":${w.n}}'><td>${ic(l.boss ? "swords" : l.icon)}<b>${l.t}</b></td><td class="muted">${w.n}. ${w.name}, lesson ${i + 1}</td><td class="mono small">${l.mins} min</td><td>${l.state === "done" ? `<span class="chip good">${ic("check")} ${l.score}%</span>` : l.state === "now" ? `<span class="chip hi">Up next</span>` : `<span class="chip">${ic("lock")} Locked</span>`}</td></tr>`).join("")}</tbody></table>`
                : `<div class="card ln-empty">No lessons match "${query}". Try a function name such as SUMIFS, or a topic such as dates.</div>`;
            return;
        }
        const ws = DATA.worlds.filter((w) => filter === "all" || status(w) === filter);
        $("#ln-libtitle", el).textContent = { all: "All worlds", progress: "In progress", new: "Not started", done: "Done" }[filter];
        out.innerHTML = `<div class="ln-worlds">${ws.map((w) => {
            const done = w.lessons.filter((l) => l.state === "done").length;
            const st = status(w);
            return `<button class="card ln-world" data-go="map" data-p='{"world":${w.n}}'>
                <div class="ln-w-top"><span class="ln-w-n mono">${w.n}</span>${ic(w.icon)}${st === "done" ? `<span class="chip good">${ic("check")} Done</span>` : st === "progress" ? `<span class="chip hi">In progress</span>` : ""}</div>
                <h3>${w.name}</h3>
                <p class="small muted">${w.blurb}</p>
                <div class="ln-w-lessons">${w.lessons.map((l) => `<i class="${l.state} ${l.boss ? "boss" : ""}" title="${l.t}"></i>`).join("")}</div>
                <div class="ln-w-foot"><span class="mono small">${done}/${w.lessons.length} lessons</span><span class="muted small">${w.lessons.reduce((s, l) => s + l.mins, 0)} min</span></div>
              </button>`;
        }).join("")}</div>`;
    };
    $("#ln-q", el).addEventListener("input", (e) => { query = e.target.value.trim(); render(); });
    $$(".ln-chipbtn", el).forEach((b) => b.addEventListener("click", () => {
        filter = b.dataset.f;
        $$(".ln-chipbtn", el).forEach((x) => x.classList.toggle("on", x === b));
        render();
    }));
    LN.onKey(el, (e) => {
        if (e.key === "/" && document.activeElement !== $("#ln-q", el)) { e.preventDefault(); $("#ln-q", el).focus(); }
    });
    render();
    if (track) setTimeout(() => $(".ln-trackbig.on", el)?.scrollIntoView({ block: "nearest" }), 50);
    setLoc("Library!A1", `=COUNTA(lessons)  ${total}`);
}

/* =================== REVIEW =================== */
function lnPressed(e) {
    const p = [];
    if (e.ctrlKey) p.push("Ctrl");
    if (e.metaKey) p.push("Cmd");
    if (e.altKey) p.push(isMac() ? "Option" : "Alt");
    if (e.shiftKey) p.push("Shift");
    let k = e.key;
    if (e.code && e.code.startsWith("Key")) k = e.code.slice(3);
    else if (e.code && e.code.startsWith("Digit")) k = e.code.slice(5);
    else if (e.code === "Equal") k = "=";
    else if (e.code === "Semicolon") k = ";";
    else if (k === " ") k = "Space";
    if (["Control", "Meta", "Alt", "Shift"].includes(e.key)) return null;
    p.push(k.length === 1 ? k.toUpperCase() : k);
    return p.join("+");
}

function initReview(el) {
    const cards = DATA.reviews.map((r) => ({ ...r }));
    let i = 0, revealed = false, attempt = null;
    const results = [];
    const RATES = [["Again", "In 10 minutes", "bad"], ["Hard", "Tomorrow", ""], ["Good", "In 4 days", ""], ["Easy", "In 9 days", "good"]];
    const t0 = Date.now();
    el.innerHTML = `
    <div class="ln-rev">
      <div class="lhead">
        <button class="x" data-go="today" aria-label="End review">${ic("x")}</button>
        <div class="lt">Review <span>${cards.length} cards</span></div>
        <div class="steps" id="ln-rsteps">${cards.map(() => "<i></i>").join("")}</div>
        <span class="chip" id="ln-rcount">1 of ${cards.length}</span>
      </div>
      <div class="ln-rev-body"><div class="ln-rcard card" id="ln-rcard"></div></div>
      <div class="ln-rev-help muted small" id="ln-rhelp"></div>
    </div>`;

    const answerText = (c) => (typeof c.a === "object" ? (isMac() ? c.a.mac : c.a.win) : c.a);
    const render = () => {
        $$("#ln-rsteps i", el).forEach((s, k) => (s.className = k < i ? "done" : k === i ? "now" : ""));
        if (i >= cards.length) return finish();
        $("#ln-rcount", el).textContent = `${i + 1} of ${cards.length}`;
        const c = cards[i];
        const kindLabel = { shortcut: "Shortcut", function: "Function", concept: "Concept" }[c.kind];
        let body = "";
        if (c.kind === "shortcut") {
            body = `<div class="ln-rq">Press the shortcut for</div><h2 class="ln-rbig">${c.q}</h2>
              <div class="ln-press ${attempt ? (attempt.ok ? "ok" : "no") : ""}" id="ln-press">${attempt ? keyStr(attempt.keys) : `<span class="muted">Press it now. Your keys show up here.</span>`}</div>`;
            if (attempt) body += `<div class="ln-rfb ${attempt.ok ? "ok" : "no"}">${attempt.ok ? `${ic("circle-check")} Right, that's ${keyStr(answerText(c))}.` : `${ic("circle-x")} That was ${attempt.keys}. The shortcut is ${keyStr(answerText(c))}.`}</div>`;
        } else {
            body = `<div class="ln-rq">${kindLabel}</div><h2 class="ln-rbig ${c.q.length > 60 ? "long" : ""}">${c.q}</h2>`;
            body += revealed ? `<div class="ln-ans">${ic("lightbulb")}<span class="mono">${answerText(c)}</span></div>` : `<button class="btn big" id="ln-reveal">Show answer <span class="kbd">Space</span></button>`;
        }
        const showRate = revealed || attempt;
        body += showRate ? `<div class="ln-rates">${RATES.map(([n, when, cls], k) => `<button class="ln-rate ${cls}" data-r="${k}"><span class="kbd">${k + 1}</span><b>${n}</b><span class="muted small">${when}</span></button>`).join("")}</div>` : "";
        $("#ln-rcard", el).innerHTML = `<div class="ln-rkind"><span class="chip">${ic(c.kind === "shortcut" ? "keyboard" : c.kind === "function" ? "function-square" : "lightbulb")} ${kindLabel}</span><span class="muted small">Due ${c.due.toLowerCase()}</span></div>${body}`;
        $("#ln-rhelp", el).innerHTML = showRate ? `Rate how well you knew it with ${combo(["1"])} to ${combo(["4"])}. Again brings it back in this session.` : c.kind === "shortcut" ? `Browser shortcuts such as ${K(["Ctrl", "W"], ["Cmd", "W"])} are never asked here.` : `Reveal with ${combo(["Space"])} once you have an answer in mind.`;
        const rb = $("#ln-reveal", el);
        if (rb) rb.onclick = () => { revealed = true; render(); };
        $$(".ln-rate", el).forEach((b) => (b.onclick = () => rate(+b.dataset.r)));
        setLoc(`Review!A${i + 1}`, `=RECALL("${c.kind}")`);
    };
    const rate = (k) => {
        const c = cards[i];
        results.push({ c, k, ok: c.kind === "shortcut" ? attempt && attempt.ok : k > 0 });
        if (k === 0 && !c.again) cards.push({ ...c, again: true, due: "Again" });
        i++; revealed = false; attempt = null;
        $("#ln-rsteps", el).innerHTML = cards.map(() => "<i></i>").join("");
        render();
    };
    const finish = () => {
        const secs = Math.round((Date.now() - t0) / 1000);
        const counts = [0, 0, 0, 0];
        results.forEach((r) => counts[r.k]++);
        $("#ln-rcount", el).textContent = "Done";
        $("#ln-rcard", el).innerHTML = `
          <div class="ln-rdone">
            <div class="ring" style="--p:100;width:88px;height:88px" data-l="${results.length}"></div>
            <h2>Review done</h2>
            <p class="muted">${results.length} cards in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}. Ratings set when each card comes back.</p>
            <div class="ln-rsum">${RATES.map(([n, when], k) => `<div><b class="mono">${counts[k]}</b><span>${n}</span><span class="muted small">${when}</span></div>`).join("")}</div>
            <div class="ln-row" style="justify-content:center"><button class="btn primary" data-go="today">${ic("sun")}Back to today</button><button class="btn" data-go="lesson">${ic("play")}Continue lesson</button></div>
            <div class="muted small">+15 XP. Next review: 2 cards tomorrow.</div>
          </div>`;
        $("#ln-rhelp", el).textContent = "";
        burst($("#ln-rcard", el));
    };
    LN.onKey(el, (e) => {
        if (i >= cards.length) return;
        const c = cards[i];
        if ((revealed || attempt) && /^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); rate(+e.key - 1); return; }
        if (c.kind === "shortcut" && !attempt) {
            const keys = lnPressed(e);
            if (!keys) return;
            e.preventDefault();
            const want = answerText(c);
            const alts = [want.toLowerCase()].concat(want === "Cmd+T" ? ["f4", "fn+f4"] : []);
            attempt = { keys, ok: alts.includes(keys.toLowerCase()) };
            render();
            if (attempt.ok) burst($("#ln-press", el));
            return;
        }
        if (c.kind !== "shortcut" && !revealed && (e.key === " " || e.key === "Enter")) { e.preventDefault(); revealed = true; render(); }
    });
    render();
}

/* =================== ONBOARDING =================== */
function initOnboarding(el) {
    const S = { step: 0, goal: null, os: isMac() ? "mac" : "win", level: null, passed: [false, false, false], skipped: false, dailyGoal: 50, timeLeft: 60 };
    const GOALS = [
        ["briefcase", "Get faster at work", "Shortcuts, formulas and tables for everyday spreadsheets."],
        ["graduation-cap", "Prepare for a course or exam", "Structured practice, including MO-200 objectives."],
        ["landmark", "Get ready for a finance role", "Keyboard-only modelling and lookups."],
        ["chart-line", "Analyse and report on data", "PivotTables, dynamic arrays and charts."],
        ["users", "Teach a class or team", "Assign lessons and see where people get stuck."],
    ];
    const LEVELS = [["New to Excel", "I can type into cells and not much more."], ["Some basics", "I use SUM and copy formulas, sometimes they break."], ["Comfortable", "I use IF and lookups, and want to be faster."], ["Advanced", "I build models and want the newer functions."]];
    let timer = null;

    const dots = () => `<div class="ln-dots">${["Goal", "Setup", "Quick check", "Your plan"].map((n, k) => `<span class="${k < S.step ? "done" : k === S.step ? "on" : ""}"><i></i>${n}</span>`).join("")}</div>`;
    const frame = (inner, foot) => {
        el.innerHTML = `<div class="ln-ob">
            <div class="ln-ob-top"><div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</div>${dots()}<button class="btn ghost small" data-go="today">Skip setup</button></div>
            <div class="ln-ob-body enter">${inner}</div>
            <div class="ln-ob-foot">${foot}</div>
          </div>`;
    };
    const nav = (canNext, nextLabel = "Continue") => `${S.step > 0 ? `<button class="btn" id="ln-back">${ic("arrow-left")}Back</button>` : "<span></span>"}<button class="btn primary big" id="ln-next" ${canNext ? "" : "disabled"}>${nextLabel}</button>`;
    const wire = () => {
        const b = $("#ln-back", el), n = $("#ln-next", el);
        if (b) b.onclick = () => { S.step--; draw(); };
        if (n) n.onclick = () => { if (n.disabled) return; S.step++; draw(); };
    };

    const draw = () => {
        clearInterval(timer);
        setLoc("Setup!A" + (S.step + 1), "");
        if (S.step === 0) {
            frame(`<h1>What do you want Excel for?</h1><p class="muted">This sets where you start and what we suggest each day. You can change it later in Settings.</p>
              <div class="ln-opts">${GOALS.map(([icn, t, d], k) => `<button class="ln-opt ${S.goal === k ? "on" : ""}" data-k="${k}">${ic(icn)}<div><b>${t}</b><div class="muted small">${d}</div></div><span class="kbd">${k + 1}</span></button>`).join("")}</div>`, nav(S.goal !== null));
            $$(".ln-opt", el).forEach((b) => (b.onclick = () => { S.goal = +b.dataset.k; draw(); }));
        } else if (S.step === 1) {
            frame(`<h1>Your keyboard and level</h1><p class="muted">Shortcuts are shown and checked for the keyboard you choose.</p>
              <div class="ln-osrow">${[["mac", "Mac", "Cmd, Option, Control"], ["win", "Windows", "Ctrl, Alt, KeyTips"]].map(([k, n, d]) => `<button class="ln-os ${S.os === k ? "on" : ""}" data-os="${k}">${ic(k === "mac" ? "laptop" : "monitor")}<b>${n}</b><span class="muted small">${d}</span><span class="ln-oskeys">${k === "mac" ? combo(["Cmd", "D"]) : combo(["Ctrl", "D"])}</span></button>`).join("")}</div>
              <h3 style="margin-top:22px">How would you describe your Excel today?</h3>
              <div class="ln-levels">${LEVELS.map(([n, d], k) => `<button class="ln-lv ${S.level === k ? "on" : ""}" data-k="${k}"><span class="ln-lvbar">${[0, 1, 2, 3].map((j) => `<i class="${j <= k ? "on" : ""}"></i>`).join("")}</span><b>${n}</b><span class="muted small">${d}</span></button>`).join("")}</div>`, nav(S.level !== null));
            $$(".ln-os", el).forEach((b) => (b.onclick = () => { S.os = b.dataset.os; document.body.dataset.os = S.os; draw(); }));
            $$(".ln-lv", el).forEach((b) => (b.onclick = () => { S.level = +b.dataset.k; draw(); }));
        } else if (S.step === 2) {
            drawCheck();
            return;
        } else {
            drawPlan();
            return;
        }
        wire();
    };

    const drawCheck = () => {
        const mac = S.os === "mac";
        const tasks = [
            { t: `Jump to the bottom of the table with ${mac ? "Cmd+↓" : "Ctrl+↓"}.`, keys: mac ? combo(["Cmd", "↓"]) : combo(["Ctrl", "↓"]) },
            { t: "Total the sales in B8.", keys: mac ? combo(["Cmd", "Shift", "T"]) : combo(["Alt", "="]) },
            { t: "C2 shows #DIV/0!. Fix it so it divides by the total in B8.", keys: combo(["F2"]) },
        ];
        frame(`<div class="ln-check">
            <div class="ln-check-l">
              <h1>A one-minute check</h1>
              <p class="muted">Three small tasks in a real sheet. It only decides where you start, and you can skip any task.</p>
              <div class="ln-timer"><span class="mono" id="ln-tl">1:00</span><div class="databar"><i id="ln-tbar" style="width:100%"></i></div></div>
              <ol class="ln-tasks">${tasks.map((x, k) => `<li class="${S.passed[k] ? "ok" : ""}" id="ln-t${k}"><span class="ln-tick">${S.passed[k] ? ic("check") : k + 1}</span><div><div>${x.t}</div><div class="ln-tk">${x.keys}</div></div></li>`).join("")}</ol>
            </div>
            <div id="ln-ogrid"></div>
          </div>`, `<button class="btn" id="ln-back">${ic("arrow-left")}Back</button><span class="muted small" id="ln-score">${S.passed.filter(Boolean).length} of 3 done</span><button class="btn primary big" id="ln-next">${S.passed.every(Boolean) ? "See my plan" : "Skip the rest"}</button>`);
        const data = { A1: "Month", B1: "Sales", C1: "Share", A2: "Jan", A3: "Feb", A4: "Mar", A5: "Apr", A6: "May", A7: "Jun", B2: 4200, B3: 3900, B4: 5100, B5: 4800, B6: 5600, B7: 6100, A8: "Total", C2: "=B2/B9" };
        const g = new Grid($("#ln-ogrid", el), { rows: 10, cols: 4, data, widths: { 0: 90, 1: 100, 2: 90, 3: 70 }, locked: ["A1", "B1", "C1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "B2", "B3", "B4", "B5", "B6", "B7"], start: [0, 0] });
        ["A1", "B1", "C1"].forEach((a) => (g.sheet.fmt[a] = { cls: "hdr" }));
        g.sheet.fmt.C2 = { num: "pct" };
        g.sheet.fmt.A8 = { bold: true };
        g.render();
        const mark = () => {
            S.passed.forEach((p, k) => {
                const li = $("#ln-t" + k, el);
                if (!li) return;
                li.classList.toggle("ok", p);
                $(".ln-tick", li).innerHTML = p ? ic("check") : String(k + 1);
            });
            const n = S.passed.filter(Boolean).length;
            $("#ln-score", el).textContent = `${n} of 3 done`;
            $("#ln-next", el).textContent = n === 3 ? "See my plan" : "Skip the rest";
        };
        g.on((ev) => {
            const sh = g.sheet;
            if (!S.passed[0] && g.activeAddr === "A8" && g.rect.r1 === g.rect.r2) { S.passed[0] = true; burst($("#ln-t0", el)); }
            if (!S.passed[1] && sh.isFormula("B8") && sh.value("B8") === 29700) { S.passed[1] = true; burst($("#ln-t1", el)); }
            const c2 = sh.value("C2");
            if (!S.passed[2] && sh.isFormula("C2") && typeof c2 === "number" && Math.abs(c2 - 4200 / 29700) < 1e-9 && /B\$?8/.test(String(sh.get("C2")))) { S.passed[2] = true; burst($("#ln-t2", el)); }
            if (ev.type === "change" || ev.type === "cmd" || ev.type === "select") mark();
        });
        $("#ln-back", el).onclick = () => { S.step = 1; draw(); };
        $("#ln-next", el).onclick = () => { S.skipped = !S.passed.every(Boolean); S.step = 3; draw(); };
        S.timeLeft = 60;
        timer = setInterval(() => {
            if (!document.body.contains(el)) return clearInterval(timer);
            S.timeLeft = Math.max(0, S.timeLeft - 1);
            const tl = $("#ln-tl", el), tb = $("#ln-tbar", el);
            if (!tl) return clearInterval(timer);
            tl.textContent = `0:${String(S.timeLeft).padStart(2, "0")}`;
            tb.style.width = (S.timeLeft / 60) * 100 + "%";
            if (S.timeLeft === 0) clearInterval(timer);
        }, 1000);
        setTimeout(() => g.body.focus({ preventScroll: true }), 40);
        setLoc("Setup!C2", "=CHECK(3)");
    };

    const drawPlan = () => {
        const n = S.passed.filter(Boolean).length;
        const lvl = S.level ?? 1;
        const startWorld = Math.min(DATA.worlds.length, Math.max(1, (n >= 3 ? 3 : n >= 1 ? 2 : 1) + (lvl >= 2 ? 1 : 0)));
        const W = DATA.worlds[startWorld - 1];
        const trackId = ["core", "cert", "finance", "data", "core"][S.goal ?? 0];
        const T = DATA.tracks.find((t) => t.id === trackId);
        const skipped = DATA.worlds.slice(0, startWorld - 1).reduce((s, w) => s + w.lessons.length, 0);
        const GOALS_XP = [[20, "5 min", "Light"], [50, "10 min", "Steady"], [80, "15 min", "Serious"], [120, "25 min", "Intense"]];
        frame(`<h1>Your plan</h1><p class="muted">${n === 3 ? "You finished all three tasks" : `You finished ${n} of 3 tasks`}${S.skipped && n < 3 ? ", so we start a little earlier to cover the rest" : ""}. Here's where we suggest you begin.</p>
          <div class="ln-plan">
            <div class="card ln-planc">
              <div class="muted small mono">Start here</div>
              <div class="ln-tr-top">${ic(W.icon)}<h2>World ${W.n}: ${W.name}</h2></div>
              <p class="muted small">${W.blurb}</p>
              ${skipped ? `<div class="small">${ic("fast-forward")} ${skipped} earlier lessons are marked as known. You can still open them.</div>` : `<div class="small">${ic("flag")} Starting from the first lesson.</div>`}
              <div class="ln-planlist">${W.lessons.slice(0, 4).map((l, k) => `<div>${ic(k === 0 ? "play" : "circle")}<span>${l.t}</span><span class="muted small">${l.mins} min</span></div>`).join("")}</div>
            </div>
            <div class="card ln-planc">
              <div class="muted small mono">Suggested track</div>
              <div class="ln-tr-top">${ic(T.icon)}<h2>${T.name}</h2></div>
              <p class="muted small">${T.desc}</p>
              <div class="ln-worldpills">${T.worlds.map((w) => `<span class="ln-pill ${w === startWorld ? "on" : ""}">${w}. ${DATA.worlds[w - 1].name}</span>`).join("")}</div>
            </div>
          </div>
          <h3 style="margin-top:22px">Daily goal</h3>
          <div class="ln-goals">${GOALS_XP.map(([xp, min, name]) => `<button class="ln-goal ${S.dailyGoal === xp ? "on" : ""}" data-xp="${xp}"><b>${name}</b><span class="mono">${xp} XP</span><span class="muted small">About ${min} a day</span></button>`).join("")}</div>
          <p class="muted small">Shortcuts will show for ${S.os === "mac" ? "Mac" : "Windows"}. Reminders are off until you turn them on.</p>`,
        `<button class="btn" id="ln-back">${ic("arrow-left")}Back</button><button class="btn primary big" id="ln-start">${ic("play")}Start learning</button>`);
        $$(".ln-goal", el).forEach((b) => (b.onclick = () => { S.dailyGoal = +b.dataset.xp; drawPlan(); }));
        $("#ln-back", el).onclick = () => { S.step = 2; draw(); };
        $("#ln-start", el).onclick = () => go("today");
        setLoc("Setup!D1", `=PLAN(${startWorld})`);
    };

    LN.onKey(el, (e) => {
        if (S.step === 0 && /^[1-5]$/.test(e.key)) { S.goal = +e.key - 1; draw(); }
        if (S.step < 2 && e.key === "Enter" && !$("#ln-next", el)?.disabled) { e.preventDefault(); S.step++; draw(); }
    });
    draw();
}

screen({ id: "today", label: "Today", group: "Learn", icon: "sun", tab: "learner", order: 1, init: initToday });
screen({ id: "library", label: "Library", group: "Learn", icon: "library", tab: "learner", order: 3, init: initLibrary });
screen({ id: "review", label: "Review", group: "Learn", icon: "repeat", focus: true, parent: "today", init: initReview });
screen({ id: "onboarding", label: "Onboarding", group: "Learn", icon: "sparkles", chrome: false, init: initOnboarding });
