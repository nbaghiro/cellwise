/* Packaging: how lessons reach people. Home, courses, units, tracks, placement, practice,
   sandbox, certificates, curriculum matrix and the content model. */

const PK = (() => {
    /* Lesson type labels and icons. Real definitions come from LTYPES when the lesson-type files are loaded. */
    const T = {
        concept: ["Concept", "book-open"], guided: ["Guided build", "mouse-pointer-click"], predict: ["Predict", "eye"], explore: ["Explore", "sliders-horizontal"],
        fix: ["Fix the sheet", "wrench"], challenge: ["Formula challenge", "flag"], assemble: ["Assemble", "puzzle"], choice: ["Pick one", "list-checks"],
        format: ["Format to match", "paintbrush"], clean: ["Clean the data", "eraser"], chart: ["Chart it", "bar-chart-3"], pivot: ["Pivot it", "table-2"],
        drill: ["Shortcut drill", "keyboard"], run: ["Task run", "timer"], recall: ["Recall", "repeat"], "exam-task": ["Exam task", "clipboard-check"],
        checkpoint: ["Checkpoint", "swords"], project: ["Project", "folder-kanban"], exam: ["Mock exam", "badge-check"],
    };
    const tl = (id) => (LTYPES.find((x) => x.id === id) || {}).label || (T[id] || [id])[0];
    const ti = (id) => (LTYPES.find((x) => x.id === id) || {}).icon || (T[id] || [0, "square"])[1];
    const hasType = (id) => LTYPES.some((x) => x.id === id);

    /* What each unit is mostly built from. A lesson opens with a concept or a problem, does the work
       in two or three hands-on steps, and closes with an apply step done without guidance. */
    const CORE = {
        1: ["guided", "drill", "guided"], 2: ["format", "guided", "choice"], 3: ["guided", "predict", "guided"], 4: ["explore", "guided", "assemble"],
        5: ["predict", "guided", "guided"], 6: ["explore", "guided", "predict"], 7: ["clean", "guided", "choice"], 8: ["pivot", "pivot", "predict"],
        9: ["choice", "chart", "chart"], 10: ["clean", "guided", "predict"], 11: ["guided", "guided", "predict"],
    };
    const OPEN = { 1: "concept", 2: "concept", 3: "concept", 4: "explore", 5: "predict", 6: "explore", 7: "concept", 8: "concept", 9: "concept", 10: "concept", 11: "concept" };
    function mix(w, l, li) {
        if (l.boss) return ["checkpoint"];
        if (w.n === 3 && li === 4 && LESSONS["lock-it"]) return LESSONS["lock-it"].steps.map((s) => s.type);
        if (l.review) return ["fix", "fix", "challenge"];
        const core = CORE[w.n].slice(0, 2 + (li % 2));
        const open = li % 3 === 1 && w.n < 9 ? "predict" : OPEN[w.n];
        const close = w.n === 1 ? "run" : w.n === 9 ? "fix" : li % 2 ? "fix" : "challenge";
        return [open, ...core, close];
    }
    /* Mastery: new, learned (finished), practised (passed a spaced review), mastered (passed unassisted 7+ days later). */
    const MASTERY = [
        { id: "new", label: "New", desc: "Not started yet." },
        { id: "learned", label: "Learned", desc: "Finished once. The first review is due the next day." },
        { id: "practised", label: "Practised", desc: "Passed at least one spaced review." },
        { id: "mastered", label: "Mastered", desc: "Passed without hints at least 7 days after learning it." },
    ];
    function mastery(w, l, li) {
        if (l.state !== "done") return l.state === "now" ? "now" : "new";
        if (w.n === 1) return li % 4 === 3 ? "practised" : "mastered";
        if (w.n === 2) return li % 3 === 0 ? "mastered" : li % 3 === 1 ? "practised" : "learned";
        return li === 0 ? "practised" : "learned";
    }
    const FREE_UNITS = [1, 2];
    const isFree = (w, li) => FREE_UNITS.includes(w.n) || li === 0;

    const OUTCOMES = {
        starter: ["Move around and select data with the keyboard", "Enter, fill and paste data without retyping it", "Format numbers, dates and tables so they read clearly"],
        core: ["Write a formula once and fill it down without it breaking", "Use IF, SUMIFS and COUNTIFS on real business data", "Look up values across tables with XLOOKUP", "Clean and validate data someone else made"],
        data: ["Filter, sort and summarise with one formula", "Build PivotTables with slicers and timelines", "Pick a chart that says one thing, and build it", "Set up Power Query steps that refresh every month"],
        finance: ["Build models that follow input, calculation and output layout", "Run scenarios, data tables and Goal Seek", "Model without the mouse", "Build and check a three-statement model"],
        cert: ["Cover every MO-200 objective domain", "Work through timed exam-style task lists", "Know which objectives you need to practise before booking"],
        keys: ["Navigate and select without the mouse", "Edit, fill and format from the keyboard", "Finish a 20-task run in under a minute"],
    };
    const COURSES = [
        { id: "starter", name: "Excel starter", desc: "A free first course. Grid basics and formatting, with a certificate at the end.", worlds: [1, 2], hours: 3, learners: "240k", icon: "sprout", free: true },
        ...DATA.tracks.map((t) => ({ ...t })),
    ].map((c) => {
        const ws = c.worlds.map((n) => DATA.worlds[n - 1]);
        const total = ws.reduce((s, w) => s + w.lessons.length, 0);
        const done = ws.reduce((s, w) => s + w.lessons.filter((l) => l.state === "done").length, 0);
        // Keyboard only is measured by shortcut mastery across runs, not by unit lessons.
        if (c.id === "keys") return { ...c, total, done: Math.round((total * c.pct) / 100), outcomes: OUTCOMES[c.id] };
        return { ...c, total, done, pct: Math.round((done / total) * 100), outcomes: OUTCOMES[c.id] || [] };
    });

    function current() {
        for (const w of DATA.worlds) {
            const i = w.lessons.findIndex((x) => x.state === "now");
            if (i >= 0) return { w, l: w.lessons[i], i };
        }
        return { w: DATA.worlds[0], l: DATA.worlds[0].lessons[0], i: 0 };
    }
    /* Where a lesson's Start button goes. The one real lesson plays itself; others play a demo of their main type. */
    function startAttrs(w, l, li) {
        if (l.boss) return hasType("checkpoint") ? `data-go="play" data-p='{"type":"checkpoint","exit":"unit","exitP":{"n":${w.n}}}'` : `data-go="arena"`;
        if (w.n === 3 && li === 4 && LESSONS["lock-it"]) return `data-go="play" data-p='{"lesson":"lock-it","exit":"unit","exitP":{"n":3}}'`;
        const m = mix(w, l, li).find((t) => hasType(t) && t !== "concept") || mix(w, l, li).find(hasType);
        return m ? `data-go="play" data-p='{"type":"${m}","exit":"unit","exitP":{"n":${w.n}}}'` : `data-go="lesson"`;
    }
    const mins = (w) => w.lessons.reduce((s, l) => s + l.mins, 0);
    const toast = (el, msg) => {
        let t = $(".pk-toast", el);
        if (!t) { t = document.createElement("div"); t.className = "pk-toast"; t.setAttribute("role", "status"); el.firstElementChild.appendChild(t); }
        t.innerHTML = `${ic("check")}<span>${msg}</span>`;
        t.classList.remove("on"); void t.offsetWidth; t.classList.add("on");
    };
    return { T, tl, ti, hasType, mix, MASTERY, mastery, FREE_UNITS, isFree, COURSES, current, startAttrs, mins, toast };
})();

/* Small type-mix strip: one icon per step. */
function pkMixHTML(types) {
    return `<span class="pk-mix">${types.map((t) => `<i title="${PK.tl(t)}">${ic(PK.ti(t))}</i>`).join("")}</span>`;
}

/* =================== HOME =================== */
function initHome(el) {
    const U = DATA.user;
    const { w, l, i } = PK.current();
    const due = DATA.reviews.filter((r) => r.due === "Today").length;
    const total = DATA.worlds.reduce((s, x) => s + x.lessons.length, 0);
    let filter = "all", query = "";
    const status = (x) => (x.pct === 100 ? "done" : x.pct > 0 ? "progress" : "new");
    el.innerHTML = `
    <div class="pk-page">
      <div class="pk-strip enter">
        <div class="pk-strip-main">
          <div class="muted small mono">Up next. ${w.name}, lesson ${i + 1} of ${w.lessons.length}</div>
          <div class="pk-strip-title"><b>${l.t}</b>${pkMixHTML(PK.mix(w, l, i))}</div>
          <div class="muted small">${l.desc}</div>
        </div>
        <button class="btn primary big" ${PK.startAttrs(w, l, i)}>${ic("play")}Continue lesson</button>
        <div class="pk-strip-stat"><div class="ring" style="--p:${Math.round((U.xpToday / U.dailyGoal) * 100)}" data-l="${U.xpToday}/${U.dailyGoal}"></div><div><b>Daily goal</b><span class="muted small">${U.dailyGoal - U.xpToday} XP to go</span></div></div>
        <div class="pk-strip-stat">${ic("flame", "pk-flame")}<div><b>${U.streak} days</b><span class="muted small">Streak</span></div></div>
        <button class="pk-strip-stat pk-strip-btn" data-go="review">${ic("repeat", "pk-rev")}<div><b>${due} due</b><span class="muted small">Review, about 2 min</span></div></button>
      </div>

      <div class="ln-lib-head">
        <div><h1>Library</h1>
          <p class="muted" style="margin:6px 0 0;max-width:640px">${PK.COURSES.length} courses built from ${DATA.worlds.length} units and ${total} lessons. A course is a suggested order with a certificate at the end. You can open any unit you've unlocked.</p></div>
        <label class="ln-search">${ic("search")}<input id="pk-q" type="search" placeholder="Search lessons, for example XLOOKUP or dates" aria-label="Search lessons"><span class="kbd">/</span></label>
      </div>

      <div class="ln-sechead"><h2>Courses</h2><div class="ln-row"><button class="btn ghost" data-go="tracks">${ic("route")}Tracks by role</button><button class="btn ghost" data-go="placement">${ic("gauge")}Take the placement test</button></div></div>
      <div class="pk-courses">
        ${PK.COURSES.map((c) => `<button class="card ln-trackbig pk-course" data-go="course" data-p='{"id":"${c.id}"}'>
            <div class="ln-tr-top">${ic(c.icon)}<b>${c.name}</b>${c.free ? `<span class="chip good pk-push">Free</span>` : `<span class="chip pk-push">Pro</span>`}</div>
            <p class="small muted">${c.desc}</p>
            <div class="ln-worldpills">${c.worlds.map((n) => `<span class="ln-pill">${n}. ${DATA.worlds[n - 1].name}</span>`).join("")}</div>
            <div class="ln-tr-foot"><div class="databar" style="flex:1"><i style="width:${c.pct}%"></i></div><span class="mono small">${c.pct}%</span></div>
            <div class="small muted">${c.pct === 100 ? "Finished. Certificate earned." : `About ${c.hours} hours. ${c.learners} learners.`}</div>
          </button>`).join("")}
      </div>

      <div class="ln-sechead"><h2 id="pk-libtitle">All units</h2>
        <div class="ln-chips">${[["all", "All"], ["progress", "In progress"], ["new", "Not started"], ["done", "Done"]].map(([k, v]) => `<button class="ln-chipbtn ${k === "all" ? "on" : ""}" data-f="${k}">${v}</button>`).join("")}</div>
      </div>
      <div id="pk-results"></div>
    </div>`;
    const render = () => {
        const out = $("#pk-results", el);
        if (query) {
            const q = query.toLowerCase(), hits = [];
            DATA.worlds.forEach((x) => x.lessons.forEach((ls, k) => { if ((ls.t + " " + ls.desc + " " + x.name).toLowerCase().includes(q)) hits.push({ x, ls, k }); }));
            $("#pk-libtitle", el).textContent = `${hits.length} ${hits.length === 1 ? "lesson" : "lessons"} matching "${query}"`;
            out.innerHTML = hits.length ? `<table class="ln-hits"><thead><tr><th>Lesson</th><th>Unit</th><th>Steps</th><th>Length</th><th>Status</th></tr></thead><tbody>${hits.map(({ x, ls, k }) => `<tr class="rowlink" data-go="unit" data-p='{"n":${x.n}}'><td>${ic(ls.boss ? "swords" : ls.icon)}<b>${ls.t}</b></td><td class="muted">${x.n}. ${x.name}, lesson ${k + 1}</td><td>${pkMixHTML(PK.mix(x, ls, k))}</td><td class="mono small">${ls.mins} min</td><td>${ls.state === "done" ? `<span class="chip good">${ic("check")} ${ls.score}%</span>` : ls.state === "now" ? `<span class="chip hi">Up next</span>` : `<span class="chip">Not started</span>`}</td></tr>`).join("")}</tbody></table>`
                : `<div class="card ln-empty">No lessons match "${query}". Try a function name such as SUMIFS, or a topic such as dates.</div>`;
            return;
        }
        const ws = DATA.worlds.filter((x) => filter === "all" || status(x) === filter);
        $("#pk-libtitle", el).textContent = { all: "All units", progress: "In progress", new: "Not started", done: "Done" }[filter];
        out.innerHTML = `<div class="ln-worlds">${ws.map((x) => {
            const d = x.lessons.filter((ls) => ls.state === "done").length, st = status(x);
            return `<button class="card ln-world" data-go="unit" data-p='{"n":${x.n}}'>
                <div class="ln-w-top"><span class="ln-w-n mono">${x.n}</span>${ic(x.icon)}${st === "done" ? `<span class="chip good">${ic("check")} Done</span>` : st === "progress" ? `<span class="chip hi">In progress</span>` : PK.FREE_UNITS.includes(x.n) ? `<span class="chip good">Free</span>` : ""}</div>
                <h3>${x.name}</h3>
                <p class="small muted">${x.blurb}</p>
                <div class="ln-w-lessons">${x.lessons.map((ls, k) => `<i class="pk-m-${PK.mastery(x, ls, k)} ${ls.boss ? "boss" : ""}" title="${ls.t}"></i>`).join("")}</div>
                <div class="ln-w-foot"><span class="mono small">${d}/${x.lessons.length} lessons</span><span class="muted small">${PK.mins(x)} min</span></div>
              </button>`;
        }).join("")}</div>`;
    };
    $("#pk-q", el).addEventListener("input", (e) => { query = e.target.value.trim(); render(); });
    $$(".ln-chipbtn", el).forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f; $$(".ln-chipbtn", el).forEach((x) => x.classList.toggle("on", x === b)); render(); }));
    LN.onKey(el, (e) => { if (e.key === "/" && document.activeElement !== $("#pk-q", el) && !e.target.closest("input, textarea, .gbody")) { e.preventDefault(); $("#pk-q", el).focus(); } });
    render();
    setLoc("Home!A1", `=COUNTA(lessons)  ${total}`);
}

/* =================== COURSE =================== */
function initCourse(el, p) {
    const c = PK.COURSES.find((x) => x.id === p.id) || PK.COURSES[1];
    const ws = c.worlds.map((n) => DATA.worlds[n - 1]);
    const hrs = Math.round(ws.reduce((s, w) => s + PK.mins(w), 0) / 6) / 10;
    const next = ws.find((w) => w.pct < 100);
    el.innerHTML = `
    <div class="pk-page">
      <div class="pk-crumbs"><button class="btn ghost" data-go="home">${ic("arrow-left")}Library</button></div>
      <div class="pk-hero">
        <div class="pk-hero-ic">${ic(c.icon)}</div>
        <div class="pk-hero-txt"><div class="ln-row"><h1>${c.name}</h1>${c.free ? `<span class="chip good">Free</span>` : `<span class="chip">Pro</span>`}</div>
          <p class="muted">${c.desc}</p>
          <div class="pk-facts"><span><b class="mono">${ws.length}</b> units</span><span><b class="mono">${c.total}</b> lessons</span><span><b class="mono">${hrs}</b> hours of practice</span><span><b class="mono">${c.learners}</b> learners</span></div></div>
        <div class="pk-hero-prog card"><div class="ring" style="--p:${c.pct};width:76px;height:76px" data-l="${c.pct}%"></div><div><b>${c.done} of ${c.total} lessons</b><span class="muted small">${c.pct === 100 ? "Finished." : next ? `Next: ${next.name}` : ""}</span>${c.pct < 100 && next ? `<button class="btn primary" data-go="unit" data-p='{"n":${next.n}}'>${ic("play")}${c.pct ? "Continue" : "Start the course"}</button>` : `<button class="btn" data-go="certs">${ic("award")}See certificate</button>`}</div></div>
      </div>
      <div class="pk-cols">
        <div class="pk-col-main">
          <h2>Units</h2>
          <ol class="pk-units">${ws.map((w, k) => {
              const d = w.lessons.filter((l) => l.state === "done").length;
              const types = [...new Set(w.lessons.flatMap((l, li) => PK.mix(w, l, li)))];
              return `<li class="card pk-unit rowlink" data-go="unit" data-p='{"n":${w.n}}' tabindex="0">
                <span class="pk-unit-n mono">${k + 1}</span>
                <div class="pk-unit-body"><div class="ln-row"><b>${w.name}</b>${w.pct === 100 ? `<span class="chip good">${ic("check")} Done</span>` : w.pct ? `<span class="chip hi">In progress</span>` : ""}</div>
                  <div class="small muted">${w.blurb}</div>
                  <div class="ln-row small muted"><span>${w.lessons.length - 1} lessons and a checkpoint</span><span>${PK.mins(w)} min</span>${pkMixHTML(types)}</div></div>
                <div class="pk-unit-prog"><div class="databar"><i style="width:${w.pct}%"></i></div><span class="mono small">${d}/${w.lessons.length}</span></div>
              </li>`;
          }).join("")}
            <li class="card pk-unit pk-final"><span class="pk-unit-n mono">${ic("award")}</span><div class="pk-unit-body"><b>Final checkpoint</b><div class="small muted">A 25-minute mixed checkpoint across every unit. Pass with 80% or more to earn the certificate. You can retake it after 24 hours.</div></div></li>
          </ol>
        </div>
        <aside class="pk-col-side">
          <div class="card"><h3>What you'll be able to do</h3><ul class="pk-ticks">${c.outcomes.map((o) => `<li>${ic("check")}${o}</li>`).join("")}</ul></div>
          <div class="card pk-certmini"><h3>Certificate</h3>
            <div class="pk-certthumb"><span class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</span><b>${c.name}</b><span class="muted small">${DATA.user.name}</span></div>
            <p class="small muted">Finish every unit checkpoint and pass the final checkpoint. Each certificate has a public link that anyone can use to check it.</p></div>
          <div class="card"><h3>How this course is built</h3><p class="small muted">Each unit has short lessons of 4 to 8 steps, a practice set made from your mistakes, and a timed checkpoint. Units you already know can be skipped with the placement test.</p><button class="btn ghost" data-go="content">${ic("braces")}See the content model</button></div>
        </aside>
      </div>
    </div>`;
    setLoc(`Course!${c.id}`, `=PROGRESS("${c.name}")  ${c.pct}%`);
}

/* =================== UNIT =================== */
function initUnit(el, p) {
    const w = DATA.worlds[(p.n || 3) - 1] || DATA.worlds[2];
    const courses = PK.COURSES.filter((c) => c.worlds.includes(w.n));
    const lessons = w.lessons.filter((l) => !l.boss);
    const boss = w.lessons.find((l) => l.boss);
    const bi = w.lessons.indexOf(boss);
    const counts = PK.MASTERY.map((m) => w.lessons.filter((l, i) => PK.mastery(w, l, i) === m.id).length);
    let sel = Math.max(0, w.lessons.findIndex((l) => l.state === "now"));
    if (sel >= lessons.length) sel = 0;
    const done = lessons.filter((l) => l.state === "done").length;
    const ready = done === lessons.length;
    el.innerHTML = `
    <div class="pk-page">
      <div class="pk-crumbs"><button class="btn ghost" data-go="home">${ic("arrow-left")}Library</button><span class="muted small">Part of ${courses.map((c) => `<a href="#" data-go="course" data-p='{"id":"${c.id}"}'>${c.name}</a>`).join(", ")}</span></div>
      <div class="pk-unithead">
        <div><div class="muted small mono">Unit ${w.n} of ${DATA.worlds.length}</div><h1>${w.name}</h1><p class="muted">${w.blurb}</p></div>
        <div class="ln-row"><button class="btn" data-go="map" data-p='{"world":${w.n}}'>${ic("map")}Open on the path</button></div>
      </div>
      <div class="pk-mbar" aria-label="Mastery">${PK.MASTERY.map((m, k) => `<div class="pk-mseg pk-m-${m.id}" style="flex:${counts[k] || 0.0001}" title="${m.label}: ${counts[k]}"></div>`).join("")}</div>
      <div class="pk-mlegend">${PK.MASTERY.map((m, k) => `<span><i class="pk-m-${m.id}"></i>${m.label} <b class="mono">${counts[k]}</b></span>`).join("")}</div>
      <div class="pk-cols">
        <div class="pk-col-main">
          <table class="pk-ltable" id="pk-lt"><thead><tr><th></th><th>Lesson</th><th>Steps</th><th class="r">Time</th><th class="r">XP</th><th>Mastery</th></tr></thead>
            <tbody>${lessons.map((l, k) => {
                const m = PK.mastery(w, l, k);
                return `<tr class="rowlink ${k === sel ? "on" : ""}" data-k="${k}"><td class="mono muted">${k + 1}</td><td><b>${l.t}</b>${!PK.isFree(w, k) && DATA.user.plan === "Free" ? ` <span class="chip">Pro</span>` : ""}</td><td>${pkMixHTML(PK.mix(w, l, k))}</td><td class="r mono small">${l.mins} min</td><td class="r mono small">${l.xp}</td><td><span class="pk-mcell pk-m-${m}">${m === "now" ? "Up next" : PK.MASTERY.find((x) => x.id === m).label}</span></td></tr>`;
            }).join("")}</tbody></table>
          <div class="pk-endcards">
            <div class="card pk-end"><div class="ln-tr-top">${ic("dumbbell")}<b>Unit practice</b></div><p class="small muted">Eight items picked from the lessons you've finished in this unit, weighted toward steps you missed or needed a hint for. Different every time.</p><div class="ln-row"><span class="chip">${ic("clock")} 10 min</span><span class="chip">${ic("sigma")} 40 XP</span><button class="btn pk-push" data-go="practice">${ic("play")}Practise</button></div></div>
            <div class="card pk-end ${ready ? "" : "pk-dim"}"><div class="ln-tr-top">${ic("swords")}<b>Checkpoint: ${boss ? boss.t.replace("Case: ", "") : "Unit checkpoint"}</b></div><p class="small muted">A timed case on a realistic workbook that mixes everything in this unit. Passing it marks the unit as done and unlocks the next one. ${ready ? "" : `Finish the ${lessons.length - done} remaining lessons first, or take it now to test out.`}</p><div class="ln-row"><span class="chip">${ic("clock")} ${boss ? boss.mins : 15} min</span><span class="chip">${ic("sigma")} ${boss ? boss.xp : 120} XP</span><button class="btn ${ready ? "primary" : ""} pk-push" ${boss ? PK.startAttrs(w, boss, bi) : 'data-go="arena"'}>${ic(ready ? "play" : "fast-forward")}${ready ? "Start checkpoint" : "Test out"}</button></div></div>
          </div>
        </div>
        <aside class="pk-col-side" id="pk-detail"></aside>
      </div>
    </div>`;
    const detail = () => {
        const l = lessons[sel], types = PK.mix(w, l, sel), m = PK.mastery(w, l, sel);
        const next = m === "learned" ? "First review due tomorrow" : m === "practised" ? "Next review in 6 days" : m === "mastered" ? "Next review in 21 days" : "";
        $("#pk-detail", el).innerHTML = `<div class="card pk-ldetail">
            <div class="muted small mono">${w.name}!L${sel + 1}</div><h3 style="font-size:20px">${l.t}</h3><p class="small muted" style="margin:0">${l.desc}</p>
            <ol class="pk-steps">${types.map((t, k) => `<li>${ic(PK.ti(t))}<span><b>${PK.tl(t)}</b><span class="muted small">${k === 0 ? "Sets up the idea" : k === types.length - 1 ? "On your own, no guidance" : "In the sheet, checked as you go"}</span></span></li>`).join("")}</ol>
            <div class="pk-kv"><span>Mastery</span><span class="pk-mcell pk-m-${m}">${m === "now" ? "Up next" : PK.MASTERY.find((x) => x.id === m).label}</span>${l.score ? `<span>Best first-try score</span><b class="mono">${l.score}%</b>` : ""}${next ? `<span>Review</span><b>${next}</b>` : ""}</div>
            <button class="btn ${l.state === "locked" ? "" : "primary"}" ${PK.startAttrs(w, l, sel)}>${ic(l.state === "done" ? "rotate-ccw" : "play")}${l.state === "done" ? "Practise again" : l.state === "now" ? "Start lesson" : "Preview lesson"}</button>
            ${l.state === "locked" ? `<p class="small muted" style="margin:0">Lessons open in order. Preview plays it without counting toward progress.</p>` : ""}
          </div>
          <div class="card"><h3>Mastery levels</h3>${PK.MASTERY.map((x) => `<div class="pk-mrow"><span class="pk-mcell pk-m-${x.id}">${x.label}</span><span class="small muted">${x.desc}</span></div>`).join("")}</div>`;
    };
    const pick = (k) => { sel = Math.max(0, Math.min(lessons.length - 1, k)); $$("#pk-lt tbody tr", el).forEach((r) => r.classList.toggle("on", +r.dataset.k === sel)); detail(); setLoc(`${w.name}!L${sel + 1}`, `=LESSON("${lessons[sel].t}")`); };
    $$("#pk-lt tbody tr", el).forEach((r) => r.addEventListener("click", () => pick(+r.dataset.k)));
    LN.onKey(el, (e) => {
        if (e.target.closest("input, textarea, select")) return;
        if (e.key === "ArrowDown") { e.preventDefault(); pick(sel + 1); }
        if (e.key === "ArrowUp") { e.preventDefault(); pick(sel - 1); }
        if (e.key === "Enter" && !e.target.closest("button")) { e.preventDefault(); $("#pk-detail .btn", el).click(); }
    });
    pick(sel);
}

/* =================== TRACKS =================== */
const PK_TRACKS = [
    { id: "office", name: "Office and operations", icon: "briefcase", who: "You use Excel every day for reports, lists and budgets, and want to be faster and less afraid of formulas.", order: [1, 3, 4, 2, 5, 7, 8], skip: "Charts and Power Query come later, once the basics are quick.", weekly: "3 lessons a week", hours: 15 },
    { id: "finance", name: "Finance and consulting", icon: "landmark", who: "You're starting in banking, consulting or FP&A, where models are built with the keyboard from day one.", order: [1, 3, 4, 5, 11], skip: "Keyboard-only runs are part of every unit. Formatting is covered inside Modelling.", weekly: "5 lessons a week", hours: 17 },
    { id: "data", name: "Data and reporting", icon: "chart-line", who: "You pull exports, clean them and report on them every week or month.", order: [3, 4, 7, 6, 8, 9, 10], skip: "Starts at Formulas. Take the placement test if you're unsure about the grid basics.", weekly: "4 lessons a week", hours: 16 },
    { id: "student", name: "Students and job seekers", icon: "graduation-cap", who: "Excel shows up in job descriptions and assessments, and you want something to show for it.", order: [1, 2, 3, 4, 5, 7, 8, 9], skip: "Ends with MO-200 mock exams and a certificate you can link from a CV.", weekly: "4 lessons a week", hours: 18 },
    { id: "teacher", name: "Teachers and trainers", icon: "presentation", who: "You teach Excel to a class or team and want to see the curriculum the way learners do.", order: [1, 3, 4, 5, 7], skip: "Each unit links to its assignment pack and the common mistakes report.", weekly: "At your own pace", hours: 12 },
];
function initTracks(el, p) {
    let cur = PK_TRACKS.find((t) => t.id === p.id) || PK_TRACKS[0];
    el.innerHTML = `<div class="pk-page">
      <div class="pk-crumbs"><button class="btn ghost" data-go="home">${ic("arrow-left")}Library</button></div>
      <div><h1>Tracks by role</h1><p class="muted" style="max-width:640px;margin:6px 0 0">A track is the same units in an order that suits your work. It changes what the home page suggests next and nothing else: you can still open any unit.</p></div>
      <div class="pk-tracktabs" role="tablist">${PK_TRACKS.map((t) => `<button role="tab" data-t="${t.id}">${ic(t.icon)}${t.name}</button>`).join("")}</div>
      <div id="pk-track"></div>
    </div>`;
    const render = () => {
        $$(".pk-tracktabs button", el).forEach((b) => { b.classList.toggle("on", b.dataset.t === cur.id); b.setAttribute("aria-selected", b.dataset.t === cur.id); });
        const ws = cur.order.map((n) => DATA.worlds[n - 1]);
        const lessons = ws.reduce((s, w) => s + w.lessons.length, 0);
        $("#pk-track", el).innerHTML = `<div class="pk-cols">
          <div class="pk-col-main"><div class="pk-seq">${ws.map((w, k) => `<div class="pk-seq-i">
              <span class="pk-seq-n mono">${k + 1}</span>
              <button class="card pk-seq-card" data-go="unit" data-p='{"n":${w.n}}'><div class="ln-row">${ic(w.icon)}<b>${w.name}</b><span class="muted small pk-push">${w.lessons.length} lessons, ${PK.mins(w)} min</span></div>
                <div class="ln-w-lessons">${w.lessons.map((l, li) => `<i class="pk-m-${PK.mastery(w, l, li)} ${l.boss ? "boss" : ""}"></i>`).join("")}</div></button></div>`).join("")}</div></div>
          <aside class="pk-col-side"><div class="card"><h3>Who it's for</h3><p class="small">${cur.who}</p><p class="small muted">${cur.skip}</p>
            <div class="pk-kv"><span>Units</span><b class="mono">${ws.length}</b><span>Lessons</span><b class="mono">${lessons}</b><span>Hours</span><b class="mono">${cur.hours}</b><span>Suggested pace</span><b>${cur.weekly}</b></div>
            <button class="btn primary" id="pk-use">${ic("check")}Use this track</button></div></aside></div>`;
        $("#pk-use", el).onclick = () => PK.toast(el, `Your home page now follows ${cur.name}. Progress is kept.`);
        setLoc(`Tracks!${cur.id}`, `=CHOOSE(${PK_TRACKS.indexOf(cur) + 1}, ...)`);
    };
    $$(".pk-tracktabs button", el).forEach((b) => b.addEventListener("click", () => { cur = PK_TRACKS.find((t) => t.id === b.dataset.t); render(); }));
    render();
}

/* =================== PLACEMENT =================== */
/* Starts at Formulas, then a binary search over units: a right answer moves the floor up, a wrong one moves the ceiling down.
   Units at or below the floor are marked as known. Six questions at most. */
const PK_PLACE = [
    { u: 1, q: "You're in A2 of a column with 4,000 filled rows. What's the fastest way to reach the last one?", sheet: null, opts: ["Scroll down with the mouse wheel", `${isMac() ? "Cmd" : "Ctrl"}+Down arrow`, "Press Page Down repeatedly", "Type 4000 in the Name Box"], a: 1 },
    { u: 2, q: "A cell shows ##### after you type a date into it. What does that mean?", opts: ["The date is invalid", "The column is too narrow to show it", "The cell is protected", "The formula has an error"], a: 1 },
    { u: 3, q: "D2 contains =B2*C1. You fill it down to D3. What does D3 contain?", opts: ["=B2*C1", "=B3*C1", "=B3*C2", "=B2*C2"], a: 2 },
    { u: 4, q: "Count the orders over 100 in B2:B7. Type the formula.", formula: true, data: { A1: "Order", B1: "Amount", A2: "1041", B2: 85, A3: "1042", B3: 140, A4: "1043", B4: 220, A5: "1044", B5: 60, A6: "1045", B6: 101, A7: "1046", B7: 100 }, want: 3 },
    { u: 5, q: "=VLOOKUP(\"P-17\", A2:C90, 3) returns a price from the wrong product. What's the most likely cause?", opts: ["The table isn't sorted by price", "The last argument is missing, so it does an approximate match", "Column 3 doesn't exist", "P-17 needs to be a number"], a: 1 },
    { u: 6, q: "=UNIQUE(A2:A40) shows #SPILL!. Why?", opts: ["A2:A40 has duplicates", "Something is typed in the cells below the formula", "UNIQUE needs Excel 2010", "The range is too long"], a: 1 },
    { u: 7, q: "5,000 rows hold names like \"Lovelace, Ada\" in one column. Which is the most reliable way to split them into two columns?", opts: ["Retype them", "Text to Columns with a comma delimiter", "Sort them alphabetically", "Make the column wider"], a: 1 },
    { u: 8, q: "Daily sales are in a PivotTable by date. How do you show them by month?", opts: ["Add a MONTH column to the PivotTable values", "Group the date field by months", "Filter to the first of each month", "Use a slicer"], a: 1 },
    { u: 9, q: "You want to show how a starting balance becomes an ending balance through gains and losses. Which chart fits?", opts: ["Pie", "Waterfall", "Scatter", "Line"], a: 1 },
    { u: 10, q: "Every month you get a new export with the same columns and have to clean it the same way. What should you build?", opts: ["A macro that deletes rows", "A Power Query with cleaning steps you refresh", "A new sheet each month", "A PivotTable"], a: 1 },
];
function initPlacement(el) {
    let lo = 0, hi = PK_PLACE.length + 1, asked = [], cur = null;
    const pickNext = () => {
        if (!asked.length) return PK_PLACE.find((q) => q.u === 3);
        if (hi - lo <= 1 || asked.length >= 6) return null;
        const mid = Math.floor((lo + hi) / 2);
        return PK_PLACE.find((q) => q.u === mid) || null;
    };
    el.innerHTML = `<div class="pk-place">
      <div class="pk-place-top"><button class="x" data-go="home" aria-label="Leave the placement test">${ic("x")}</button><b>Placement test</b><span class="muted small">About 3 minutes. Answer what you can. "I'm not sure" is a fine answer.</span><div class="steps pk-psteps">${"<i></i>".repeat(6)}</div></div>
      <div class="pk-place-body"><div class="pk-place-q" id="pk-q-area"></div>
        <aside class="pk-ladder"><h3>Where you are</h3><p class="small muted">Each answer narrows down where to start.</p><ol id="pk-ladder">${DATA.worlds.slice(0, PK_PLACE.length).map((w) => `<li data-u="${w.n}"><span class="mono">${w.n}</span>${w.name}<i></i></li>`).join("")}</ol></aside></div>
    </div>`;
    const ladder = () => {
        $$("#pk-ladder li", el).forEach((li) => {
            const u = +li.dataset.u, a = asked.find((x) => x.q.u === u);
            li.className = (u <= lo ? "known " : u >= hi ? "learn " : "open ") + (a ? (a.ok ? "ok" : "no") : "") + (cur && cur.u === u ? " cur" : "");
        });
        $$(".pk-psteps i", el).forEach((d, k) => (d.className = k < asked.length ? "done" : k === asked.length ? "now" : ""));
    };
    const answer = (ok) => {
        asked.push({ q: cur, ok });
        if (ok) lo = cur.u; else hi = cur.u;
        cur = pickNext();
        cur ? ask() : result();
    };
    const ask = () => {
        ladder();
        const area = $("#pk-q-area", el);
        setLoc("Placement!Q" + (asked.length + 1), `=MATCH(level, units)`);
        if (cur.formula) {
            const S = new Engine.Sheet(cur.data);
            area.innerHTML = `<div class="muted small mono">Question ${asked.length + 1}</div><h2>${cur.q}</h2>
              <table class="pk-mini"><tr><th></th><th>A</th><th>B</th></tr>${[1, 2, 3, 4, 5, 6, 7].map((r) => `<tr><th>${r}</th><td>${cur.data["A" + r]}</td><td class="${r > 1 ? "n" : ""}">${cur.data["B" + r]}</td></tr>`).join("")}<tr><th>8</th><td colspan="2" class="pk-mini-in"><input id="pk-f" class="mono" placeholder="=" aria-label="Formula for the count" autocomplete="off" spellcheck="false"></td></tr></table>
              <div class="pk-fb" id="pk-fb"></div>
              <div class="ln-row"><button class="btn primary big" id="pk-check">Check</button><button class="btn ghost" id="pk-skip">I'm not sure</button></div>`;
            const inp = $("#pk-f", area);
            setTimeout(() => inp.focus(), 30);
            const check = () => {
                const f = inp.value.trim();
                if (!f.startsWith("=")) { $("#pk-fb", area).textContent = "Start the formula with =."; return; }
                S.set("B8", f);
                const v = S.value("B8");
                const ok = v === cur.want && /B2:B7/i.test(f.replace(/\$/g, ""));
                $("#pk-fb", area).innerHTML = ok ? `<span class="chip good">${ic("check")} B8 shows 3</span>` : `<span class="chip bad">B8 shows ${v === null ? "nothing" : v}</span>`;
                setTimeout(() => answer(ok), 650);
            };
            $("#pk-check", area).onclick = check;
            inp.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
            $("#pk-skip", area).onclick = () => answer(false);
            return;
        }
        area.innerHTML = `<div class="muted small mono">Question ${asked.length + 1}</div><h2>${cur.q}</h2>
          <div class="pk-opts">${cur.opts.map((o, k) => `<button class="pk-opt" data-k="${k}"><span class="kbd">${k + 1}</span>${o}</button>`).join("")}</div>
          <div class="ln-row"><button class="btn ghost" id="pk-skip">I'm not sure</button><span class="muted small">Press 1 to 4 to answer.</span></div>`;
        const choose = (k) => {
            const b = $$(".pk-opt", area);
            b.forEach((x) => (x.disabled = true));
            b[k].classList.add(k === cur.a ? "ok" : "no");
            setTimeout(() => answer(k === cur.a), 450);
        };
        $$(".pk-opt", area).forEach((b) => (b.onclick = () => choose(+b.dataset.k)));
        $("#pk-skip", area).onclick = () => answer(false);
        area.dataset.keys = "1";
    };
    LN.onKey(el, (e) => {
        const area = $("#pk-q-area", el);
        if (!area || !area.dataset.keys || e.target.closest("input")) return;
        const k = +e.key - 1;
        const b = $$(".pk-opt", area)[k];
        if (b && !b.disabled) { e.preventDefault(); b.click(); }
    });
    const result = () => {
        cur = null; ladder();
        const known = DATA.worlds.filter((w) => w.n <= lo);
        const start = DATA.worlds[Math.min(lo, DATA.worlds.length - 1)];
        $("#pk-q-area", el).innerHTML = `<div class="muted small mono">Result</div>
          <h2>${known.length ? `Start at ${start.name}` : "Start at the beginning"}</h2>
          <p class="muted">${known.length ? `You answered the questions for ${known.map((w) => w.name).join(", ")} correctly, so ${known.length === 1 ? "that unit is" : "those units are"} marked as known. You can still open ${known.length === 1 ? "it" : "them"}, and each has a checkpoint if you want to confirm.` : "Grid basics is short, and the shortcuts in it save time in every later unit."}</p>
          <div class="pk-res">${DATA.worlds.slice(0, 8).map((w) => `<div class="pk-res-i ${w.n <= lo ? "known" : w.n === start.n ? "start" : ""}">${ic(w.n <= lo ? "check" : w.n === start.n ? "play" : "circle")}<span>${w.name}</span><span class="muted small">${w.n <= lo ? "Known" : w.n === start.n ? "Start here" : ""}</span></div>`).join("")}</div>
          <div class="ln-row"><button class="btn primary big" data-go="unit" data-p='{"n":${start.n}}'>${ic("play")}Start ${start.name}</button><button class="btn" id="pk-again">${ic("rotate-ccw")}Take it again</button></div>`;
        $("#pk-again", el).onclick = () => { lo = 0; hi = PK_PLACE.length + 1; asked = []; cur = pickNext(); ask(); };
        setLoc("Placement!Result", `=MATCH(level, units)  ${lo + 1}`);
    };
    cur = pickNext();
    ask();
}

/* =================== PRACTICE =================== */
function initPractice(el) {
    const skills = DATA.skillGroups.flatMap(([g, rows]) => rows.filter((r) => r[1] !== null).map((r) => ({ g, name: r[0], rating: r[1], due: r[6] })));
    const weak = skills.filter((s) => s.rating < 80).sort((a, b) => a.rating - b.rating);
    const slow = DATA.shortcuts.filter((s) => s.mastery !== null && s.mastery < 45 && (isMac() ? s.mac : s.win) !== "n/a").sort((a, b) => a.mastery - b.mastery).slice(0, 5);
    const due = DATA.reviews.filter((r) => r.due === "Today").length;
    const chosen = new Set(weak.slice(0, 2).map((s) => s.name));
    let len = 10, focus = "mixed";
    const POOL = {
        "Absolute and mixed references": [["fix", "Tax column slides down", "Lock it with $"], ["predict", "What does E4 contain after a fill?", "Fill down"], ["challenge", "Multiplication table with one formula", "Mixed references"], ["recall", "Cycle $ on a reference", "Lock it with $"]],
        "IF and logical tests": [["challenge", "Pass or retry from a score", "IF"], ["fix", "Bonus formula always says No", "AND, OR, NOT"], ["predict", "What does =IF(A2>=50,\"Pass\") show for 40?", "IF"], ["assemble", "Build a nested IF for grade bands", "IFS and SWITCH"]],
        "Tables and structured references": [["guided", "Turn a range into a table", "Tables"], ["predict", "What does =SUM(Sales[Amount]) cover after a new row?", "Structured references"], ["format", "Match the banded table", "Tables"]],
        "Conditional formatting": [["format", "Highlight overdue invoices", "Conditional formatting"], ["format", "Colour scale on margins", "Colour scales and data bars"], ["fix", "Rule applies to the wrong rows", "Formula-based rules"]],
        "AutoFill and Flash Fill": [["drill", "Flash Fill initials", "Flash Fill"], ["guided", "Fill a month series", "AutoFill and series"], ["run", "Fill five columns without the mouse", "AutoFill and series"]],
        "SUM, AVERAGE, COUNT": [["challenge", "Average of non-blank scores", "SUM, AVERAGE, COUNT"], ["fix", "Total misses the last row", "SUM, AVERAGE, COUNT"]],
    };
    el.innerHTML = `<div class="pk-page">
      <div class="ln-lib-head"><div><h1>Practice</h1><p class="muted" style="margin:6px 0 0;max-width:640px">Practice is made from your own history: the skills with the lowest ratings, the steps you missed and the shortcuts you're slow at. None of it changes your path, and all of it earns XP.</p></div></div>
      <div class="pk-prac-top">
        <button class="card pk-big rowlink" data-go="review"><div class="ln-tr-top">${ic("repeat")}<b>Review</b><span class="chip hi pk-push">${due} due</span></div><p class="small muted">Spaced recall of shortcuts, functions and concepts you've learned. About two minutes.</p></button>
        <button class="card pk-big rowlink" id="pk-quick"><div class="ln-tr-top">${ic("zap")}<b>Quick fix</b><span class="chip pk-push">5 min</span></div><p class="small muted">Five items on your weakest skill right now: ${weak[0] ? weak[0].name : "none yet"}.</p></button>
        <button class="card pk-big rowlink" data-go="keys"><div class="ln-tr-top">${ic("timer")}<b>Shortcut run</b><span class="chip pk-push">PB ${DATA.user.shortcutPB}s</span></div><p class="small muted">Twenty real tasks against the clock, no mouse.</p></button>
        <button class="card pk-big rowlink" data-go="sandbox"><div class="ln-tr-top">${ic("square-pen")}<b>Sandbox</b></div><p class="small muted">A free sheet with the function reference beside it. Nothing is checked.</p></button>
      </div>
      <div class="pk-cols">
        <div class="pk-col-main">
          <div class="card"><div class="ln-cardhead"><h3>Build a practice set</h3><span class="muted small">Pick skills, a length and a focus</span></div>
            <div class="pk-build">
              <div><div class="pk-lbl">Skills</div><div class="ln-chips" id="pk-skills">${skills.map((s) => `<button class="ln-chipbtn ${chosen.has(s.name) ? "on" : ""}" data-s="${s.name}">${s.name} <span class="mono">${s.rating}</span></button>`).join("")}</div></div>
              <div class="pk-build-row"><div><div class="pk-lbl">Length</div><div class="pk-seg" id="pk-len">${[5, 10, 20].map((n) => `<button data-n="${n}" class="${n === len ? "on" : ""}">${n} min</button>`).join("")}</div></div>
                <div><div class="pk-lbl">Focus</div><div class="pk-seg" id="pk-focus">${[["mixed", "Mixed"], ["accuracy", "Accuracy"], ["speed", "Speed"]].map(([k, v]) => `<button data-f="${k}" class="${k === focus ? "on" : ""}">${v}</button>`).join("")}</div></div></div>
            </div>
            <div id="pk-set"></div>
          </div>
          <h2 style="margin-top:22px">Unit practice</h2>
          <div class="pk-unitprac">${DATA.worlds.filter((w) => w.pct > 0).map((w) => `<button class="card rowlink" data-go="unit" data-p='{"n":${w.n}}'><div class="ln-row">${ic(w.icon)}<b>${w.name}</b><span class="mono small pk-push">${w.lessons.filter((l) => l.state === "done").length} lessons</span></div><span class="small muted">8 items, 10 min</span></button>`).join("")}</div>
        </div>
        <aside class="pk-col-side">
          <div class="card"><h3>Weakest skills</h3><table class="pk-weak">${weak.slice(0, 6).map((s) => `<tr><td>${s.name}<div class="muted small">${s.g}</div></td><td class="mono">${s.rating}</td><td style="width:70px"><div class="databar"><i style="width:${s.rating}%;background:${s.rating < 60 ? "var(--bad)" : s.rating < 75 ? "var(--ref5)" : "var(--primary)"}"></i></div></td></tr>`).join("")}</table><button class="btn ghost" data-go="skills">${ic("table-2")}All skills</button></div>
          <div class="card"><h3>Slowest shortcuts</h3>${slow.map((s) => `<div class="pk-sc"><span>${s.action}</span>${keyStr(isMac() ? s.mac : s.win)}</div>`).join("")}<button class="btn ghost" data-go="shortcuts">${ic("keyboard")}Drill shortcuts</button></div>
          <div class="card"><h3>More</h3><div class="pk-links"><button class="btn ghost" data-go="dailyarchive">${ic("calendar-days")}Daily archive</button><button class="btn ghost" data-go="cases">${ic("trophy")}Past cases</button><button class="btn ghost" data-go="certs">${ic("badge-check")}MO-200 readiness</button></div></div>
        </aside>
      </div>
    </div>`;
    const renderSet = () => {
        const per = focus === "speed" ? 0.8 : focus === "accuracy" ? 1.6 : 1.2;
        const n = Math.max(3, Math.round(len / per));
        const pools = [...chosen].map((s) => (POOL[s] || [["challenge", `Mixed practice on ${s}`, s], ["recall", `Recall: ${s}`, s]]).map((x) => [...x, s]));
        const items = [];
        for (let k = 0; items.length < n && pools.length; k++) { const p = pools[k % pools.length]; const it = p[Math.floor(k / pools.length) % p.length]; items.push(focus === "speed" && it[0] !== "drill" && it[0] !== "run" && k % 3 === 2 ? ["run", `Timed: ${it[1]}`, it[2], it[3]] : it); }
        const xp = n * 5;
        $("#pk-set", el).innerHTML = chosen.size ? `<table class="pk-settable"><tbody>${items.map((it, k) => `<tr><td class="mono muted">${k + 1}</td><td>${ic(PK.ti(it[0]))}<span class="muted small">${PK.tl(it[0])}</span></td><td><b>${it[1]}</b><div class="muted small">From ${it[2]}</div></td></tr>`).join("")}</tbody></table>
          <div class="ln-row"><span class="chip">${ic("list")} ${n} items</span><span class="chip">${ic("clock")} ${len} min</span><span class="chip">${ic("sigma")} ${xp} XP</span><button class="btn primary pk-push" data-go="play" data-p='{"type":"${items[0][0]}","exit":"practice"}'>${ic("play")}Start practice</button></div>`
            : `<p class="muted small">Pick at least one skill.</p>`;
        setLoc("Practice!A1", `=GENERATE(${chosen.size} skills, ${len} min)`);
    };
    $$("#pk-skills button", el).forEach((b) => b.addEventListener("click", () => { chosen.has(b.dataset.s) ? chosen.delete(b.dataset.s) : chosen.add(b.dataset.s); b.classList.toggle("on"); renderSet(); }));
    $$("#pk-len button", el).forEach((b) => b.addEventListener("click", () => { len = +b.dataset.n; $$("#pk-len button", el).forEach((x) => x.classList.toggle("on", x === b)); renderSet(); }));
    $$("#pk-focus button", el).forEach((b) => b.addEventListener("click", () => { focus = b.dataset.f; $$("#pk-focus button", el).forEach((x) => x.classList.toggle("on", x === b)); renderSet(); }));
    $("#pk-quick", el).onclick = () => { chosen.clear(); if (weak[0]) chosen.add(weak[0].name); len = 5; $$("#pk-skills button", el).forEach((b) => b.classList.toggle("on", chosen.has(b.dataset.s))); $$("#pk-len button", el).forEach((x) => x.classList.toggle("on", +x.dataset.n === 5)); renderSet(); $("#pk-set", el).scrollIntoView({ block: "nearest", behavior: "smooth" }); };
    renderSet();
}

/* =================== SANDBOX =================== */
function initSandbox(el) {
    const SETS = {
        sales: { label: "Regional sales", data: (() => { const d = { A1: "Date", B1: "Region", C1: "Rep", D1: "Units", E1: "Price", F1: "Revenue" }; const R = ["North", "South", "East", "West"], P = ["Ana", "Ben", "Chen", "Dee"]; for (let r = 2; r <= 16; r++) { d["A" + r] = `2026-11-${String(r).padStart(2, "0")}`; d["B" + r] = R[(r * 3) % 4]; d["C" + r] = P[(r * 5) % 4]; d["D" + r] = 5 + ((r * 37) % 40); d["E" + r] = [12, 18, 24][r % 3]; } return d; })() },
        budget: { label: "Household budget", data: { A1: "Item", B1: "Planned", C1: "Actual", A2: "Rent", B2: 1650, C2: 1650, A3: "Groceries", B3: 520, C3: 588, A4: "Transport", B4: 180, C4: 142, A5: "Utilities", B5: 210, C5: 236, A6: "Eating out", B6: 150, C6: 204, A7: "Savings", B7: 600, C7: 600 } },
        blank: { label: "Blank sheet", data: {} },
    };
    let set = "sales", grid = null, fnSel = DATA.functions[0];
    el.innerHTML = `<div class="pk-sandbox">
      <div class="pk-sb-main">
        <div class="pk-sb-head"><div><h1>Sandbox</h1><p class="muted small" style="margin:4px 0 0">Nothing here is checked or saved. Try a formula, break it, try again.</p></div>
          <div class="ln-row"><label class="small muted" for="pk-set">Data</label><select id="pk-set" class="me-select">${Object.entries(SETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}</select><button class="btn" id="pk-reset">${ic("rotate-ccw")}Reset</button></div></div>
        <div id="pk-sbgrid"></div>
      </div>
      <aside class="pk-sb-side">
        <label class="ln-search pk-fsearch">${ic("search")}<input id="pk-fq" type="search" placeholder="Find a function" aria-label="Find a function"></label>
        <div class="pk-flist" id="pk-flist"></div>
        <div class="pk-fdetail card" id="pk-fdetail"></div>
      </aside>
    </div>`;
    const mount = () => {
        grid = new Grid($("#pk-sbgrid", el), { rows: 20, cols: 8, data: { ...SETS[set].data }, widths: { 0: 96, 1: 84 }, start: [1, set === "sales" ? 5 : set === "budget" ? 3 : 0] });
        ["A1", "B1", "C1", "D1", "E1", "F1", "G1", "H1"].forEach((a) => (grid.sheet.fmt[a] = { cls: "hdr" }));
        if (set === "budget") ["B", "C"].forEach((c) => { for (let r = 2; r <= 7; r++) grid.sheet.fmt[c + r] = { num: "cur" }; });
        grid.render();
        grid.on(() => setLoc("Sandbox!" + grid.activeAddr, String(grid.sheet.get(grid.activeAddr) ?? "")));
    };
    const list = (q = "") => {
        const fs = DATA.functions.filter((f) => !q || (f.name + " " + f.desc + " " + f.cat).toLowerCase().includes(q.toLowerCase()));
        $("#pk-flist", el).innerHTML = fs.length ? fs.map((f) => `<button class="pk-fi ${f === fnSel ? "on" : ""}" data-f="${f.name}"><b class="mono">${f.name}</b><span class="muted small">${f.cat}</span></button>`).join("") : `<p class="muted small">No function matches "${q}".</p>`;
        $$(".pk-fi", el).forEach((b) => (b.onclick = () => { fnSel = DATA.functions.find((f) => f.name === b.dataset.f); list($("#pk-fq", el).value); detail(); }));
    };
    const detail = () => {
        const f = fnSel;
        $("#pk-fdetail", el).innerHTML = `<div class="ln-row"><b class="mono" style="font-size:16px">${f.name}</b><span class="chip">${f.cat}</span>${f.since !== "All" ? `<span class="chip">Excel ${f.since}+</span>` : ""}</div>
          <code class="pk-syn">${f.syntax}</code><p class="small" style="margin:0">${f.desc}</p><div class="small muted">Example: <code class="mono">${f.formula.replace(/</g, "&lt;")}</code></div>
          <div class="ln-row"><button class="btn primary" id="pk-ins">${ic("corner-down-left")}Start ${f.name} in ${grid.activeAddr}</button><button class="btn ghost" data-go="reference" data-p='{"fn":"${f.name}"}'>Full reference</button></div>`;
        $("#pk-ins", el).onclick = () => { grid.body.focus(); grid.startEdit("=" + f.name + "("); };
    };
    mount(); list(); detail();
    $("#pk-fq", el).addEventListener("input", (e) => list(e.target.value));
    $("#pk-set", el).onchange = (e) => { set = e.target.value; mount(); detail(); };
    $("#pk-reset", el).onclick = () => { mount(); detail(); };
    grid.on(() => { const b = $("#pk-ins", el); if (b) b.innerHTML = `${ic("corner-down-left")}Start ${fnSel.name} in ${grid.activeAddr}`; });
    setLoc("Sandbox!" + grid.activeAddr, "");
}

/* =================== CERTIFICATES =================== */
const PK_MO200 = [
    ["Manage worksheets and workbooks", 82, ["Import data", "Navigate within workbooks", "Format worksheets", "Customise options and views", "Configure content for collaboration"]],
    ["Manage data cells and ranges", 78, ["Manipulate data in worksheets", "Format cells and ranges", "Define and reference named ranges", "Summarise data visually"]],
    ["Manage tables and table data", 64, ["Create and format tables", "Modify tables", "Filter and sort table data"]],
    ["Perform operations by using formulas and functions", 55, ["Insert references", "Calculate and transform data", "Format and modify text"]],
    ["Manage charts", 31, ["Create charts", "Modify charts", "Format charts"]],
];
function pkCertHTML(c, id, date) {
    return `<div class="pk-cert">
      <div class="pk-cert-in">
        <div class="pk-cert-top"><span class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</span><span class="mono small">${id}</span></div>
        <div class="pk-cert-mid"><div class="muted small">Certificate of completion</div><h2>${c.name}</h2><div class="pk-cert-for">awarded to</div><div class="pk-cert-name">${DATA.user.name}</div>
          <p class="small muted">Completed ${c.worlds.length} units, ${c.worlds.reduce((s, n) => s + DATA.worlds[n - 1].lessons.filter((l) => !l.boss).length, 0)} lessons and every checkpoint, with a final checkpoint score of 91%.</p></div>
        <div class="pk-cert-foot"><div><span class="muted small">Issued</span><b>${date}</b></div><div class="pk-cert-grid" aria-hidden="true">${Array.from({ length: 24 }, (_, k) => `<i class="${[0, 3, 5, 8, 10, 13, 14, 17, 19, 22].includes(k) ? "f" : ""}"></i>`).join("")}</div><div><span class="muted small">Check it at</span><b class="mono">cellwise.app/verify</b></div></div>
      </div></div>`;
}
function initCerts(el) {
    const earned = PK.COURSES.find((c) => c.id === "starter");
    const prog = PK.COURSES.filter((c) => c.pct < 100);
    const ready = Math.round(PK_MO200.reduce((s, d) => s + d[1], 0) / PK_MO200.length);
    el.innerHTML = `<div class="pk-page">
      <div><h1>Certificates</h1><p class="muted" style="max-width:640px;margin:6px 0 0">Each course ends with a certificate that has a public link. MO-200 readiness shows how close your practice is to the Microsoft exam objectives. It is practice only: the exam itself is booked through Microsoft.</p></div>
      <div class="pk-cols">
        <div class="pk-col-main">
          <h2>Earned</h2>
          ${pkCertHTML(earned, "CW-7Q4K-2611", "14 October 2026")}
          <div class="ln-row" style="margin-top:12px"><button class="btn" data-go="certverify" data-p='{"id":"CW-7Q4K-2611"}'>${ic("shield-check")}Open public page</button><button class="btn" id="pk-copy">${ic("link")}Copy link</button><button class="btn ghost">${ic("linkedin")}Add to LinkedIn</button><button class="btn ghost">${ic("download")}Download PDF</button></div>
          <h2 style="margin-top:26px">In progress</h2>
          <div class="pk-certprog">${prog.map((c) => {
              const ws = c.worlds.map((n) => DATA.worlds[n - 1]);
              const cps = ws.filter((w) => w.pct === 100).length;
              return `<div class="card"><div class="ln-tr-top">${ic(c.icon)}<b>${c.name}</b><span class="mono small pk-push">${c.pct}%</span></div><div class="databar"><i style="width:${c.pct}%"></i></div>
                <ul class="pk-req"><li class="${c.done === c.total ? "ok" : ""}">${ic(c.done === c.total ? "check" : "circle")}${c.done} of ${c.total} lessons</li><li class="${cps === ws.length ? "ok" : ""}">${ic(cps === ws.length ? "check" : "circle")}${cps} of ${ws.length} unit checkpoints</li><li>${ic("circle")}Final checkpoint, 80% to pass</li></ul>
                <button class="btn ghost" data-go="course" data-p='{"id":"${c.id}"}'>Open course</button></div>`;
          }).join("")}</div>
        </div>
        <aside class="pk-col-side">
          <div class="card"><div class="ln-cardhead"><h3>MO-200 readiness</h3><span class="mono">${ready}%</span></div><p class="small muted" style="margin-top:0">Based on lessons, practice and mock exams mapped to each objective domain.</p>
            ${PK_MO200.map(([d, v, subs]) => `<details class="pk-dom"><summary><span>${d}</span><b class="mono">${v}%</b><div class="databar"><i style="width:${v}%;background:${v < 50 ? "var(--bad)" : v < 70 ? "var(--ref5)" : "var(--good)"}"></i></div></summary><ul>${subs.map((s) => `<li>${s}</li>`).join("")}</ul></details>`).join("")}
            <div class="ln-row" style="margin-top:12px"><button class="btn primary" data-go="${LTYPES.some((t) => t.id === "exam") ? "play" : "practice"}" ${LTYPES.some((t) => t.id === "exam") ? `data-p='{"type":"exam","exit":"certs"}'` : ""}>${ic("badge-check")}Take a mock exam</button></div>
            <p class="small muted">Charts is the domain furthest behind. The Charts unit covers it in about 70 minutes.</p></div>
        </aside>
      </div>
    </div>`;
    $("#pk-copy", el).onclick = () => PK.toast(el, "Link copied: cellwise.app/verify/CW-7Q4K-2611");
    setLoc("Certificates!A1", `=COUNTIF(certs, "earned")  1`);
}

/* =================== VERIFY (public) =================== */
function initCertVerify(el, p) {
    const earned = PK.COURSES.find((c) => c.id === "starter");
    el.innerHTML = `<div class="pk-verify">
      <header class="pk-vtop"><span class="brand" data-go="landing" role="button" tabindex="0"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</span><span class="muted small">Certificate check</span></header>
      <main class="pk-vmain">
        <h1>Check a certificate</h1><p class="muted">Enter the ID printed on the certificate. It looks like CW-7Q4K-2611.</p>
        <form class="pk-vform" id="pk-vf"><input id="pk-vid" class="mono" value="${p.id || ""}" placeholder="CW-XXXX-XXXX" aria-label="Certificate ID" autocomplete="off"><button class="btn primary" type="submit">${ic("shield-check")}Check</button></form>
        <div id="pk-vres"></div>
      </main>
    </div>`;
    const check = () => {
        const id = $("#pk-vid", el).value.trim().toUpperCase();
        const out = $("#pk-vres", el);
        if (!id) { out.innerHTML = ""; return; }
        if (id !== "CW-7Q4K-2611") { out.innerHTML = `<div class="card pk-vbad">${ic("circle-x")}<div><b>No certificate has the ID ${id.replace(/</g, "")}.</b><span class="small">Check the letters and numbers against the certificate. IDs use the letters A to Z and digits only.</span></div></div>`; return; }
        out.innerHTML = `<div class="card pk-vok">${ic("badge-check")}<div><b>This certificate is valid.</b><span class="small">Issued by Cellwise to ${DATA.user.name} on 14 October 2026.</span></div></div>
          ${pkCertHTML(earned, id, "14 October 2026")}
          <div class="card pk-vdetail"><h3>What it covers</h3><table class="pk-vt"><tr><th>Unit</th><th>Lessons</th><th>Checkpoint</th></tr>${earned.worlds.map((n, k) => { const w = DATA.worlds[n - 1]; return `<tr><td>${w.name}</td><td class="mono">${w.lessons.length - 1}</td><td class="mono">${[88, 94][k]}%</td></tr>`; }).join("")}<tr><td><b>Final checkpoint</b></td><td></td><td class="mono"><b>91%</b></td></tr></table>
          <p class="small muted">Checkpoints are timed and taken in the browser. Each answer is checked against changed inputs, so typed results don't pass.</p></div>`;
    };
    $("#pk-vf", el).addEventListener("submit", (e) => { e.preventDefault(); check(); });
    check();
    setLoc("Verify!A1", "");
}

/* =================== CURRICULUM =================== */
function initCurriculum(el) {
    const cols = ["concept", "guided", "predict", "explore", "fix", "challenge", "assemble", "choice", "format", "clean", "chart", "pivot", "drill", "run", "checkpoint"];
    let mode = "steps";
    el.innerHTML = `<div class="pk-page">
      <div class="ln-lib-head"><div><h1>Curriculum</h1><p class="muted" style="max-width:700px;margin:6px 0 0">Every unit against every lesson type. Each cell counts how often a type appears, shaded like a colour scale. Concept and guided steps carry the early units; apply and checkpoint steps grow as units get harder.</p></div>
        <div class="pk-seg" id="pk-mode"><button data-m="steps" class="on">Count steps</button><button data-m="lessons">Count lessons</button></div></div>
      <div class="pk-matwrap" id="pk-mat"></div>
      <div class="pk-cols" style="margin-top:6px">
        <div class="card"><h3>Free and Pro</h3><p class="small">Free covers Grid basics and Formatting in full (the Excel starter course and its certificate), the first lesson of every other unit, the placement test, the daily formula, weekly cases and leagues.</p><p class="small muted" style="margin:0">Pro opens every unit, course and certificate, unlimited practice sets, shortcut runs, review, mock exams and solution reveals for past cases.</p></div>
        <div class="card"><h3>Courses</h3><table class="pk-vt">${PK.COURSES.map((c) => `<tr><td>${c.name}</td><td class="mono">${c.worlds.join(", ")}</td><td class="mono r">${c.total} lessons</td></tr>`).join("")}</table></div>
      </div>
    </div>`;
    const render = () => {
        const rows = DATA.worlds.map((w) => { const c = {}; w.lessons.forEach((l, li) => { const t = PK.mix(w, l, li); (mode === "lessons" ? [...new Set(t)] : t).forEach((x) => (c[x] = (c[x] || 0) + 1)); }); return { w, c }; });
        const max = Math.max(...rows.flatMap((r) => cols.map((t) => r.c[t] || 0)));
        const tot = cols.map((t) => rows.reduce((s, r) => s + (r.c[t] || 0), 0));
        const hrs = (DATA.worlds.reduce((s, w) => s + PK.mins(w), 0) / 60).toFixed(1);
        $("#pk-mat", el).innerHTML = `<table class="pk-mat"><thead><tr><th class="pk-mat-u">Unit</th>${cols.map((t) => `<th title="${PK.tl(t)}"><div>${ic(PK.ti(t))}<span>${PK.tl(t)}</span></div></th>`).join("")}<th class="r">Lessons</th><th class="r">Min</th><th>Plan</th></tr></thead>
          <tbody>${rows.map(({ w, c }) => `<tr class="rowlink" data-go="unit" data-p='{"n":${w.n}}'><td class="pk-mat-u"><span class="mono muted">${w.n}</span> ${w.name}</td>${cols.map((t) => { const v = c[t] || 0; return `<td class="pk-mc" style="--a:${v ? 12 + (v / max) * 70 : 0}%">${v || ""}</td>`; }).join("")}<td class="r mono">${w.lessons.length}</td><td class="r mono">${PK.mins(w)}</td><td>${PK.FREE_UNITS.includes(w.n) ? `<span class="chip good">Free</span>` : `<span class="chip">Pro</span>`}</td></tr>`).join("")}</tbody>
          <tfoot><tr><td class="pk-mat-u"><b>Total</b></td>${tot.map((v) => `<td class="mono">${v}</td>`).join("")}<td class="r mono">${DATA.worlds.reduce((s, w) => s + w.lessons.length, 0)}</td><td class="r mono">${hrs}h</td><td></td></tr></tfoot></table>`;
        setLoc("Curriculum!A1", `=SUM(steps)  ${tot.reduce((a, b) => a + b, 0)}`);
    };
    $$("#pk-mode button", el).forEach((b) => b.addEventListener("click", () => { mode = b.dataset.m; $$("#pk-mode button", el).forEach((x) => x.classList.toggle("on", x === b)); render(); }));
    render();
}

/* =================== CONTENT MODEL =================== */
const PK_LESSON_JSON = {
    id: "formulas.lock-it",
    version: 7,
    unit: "formulas",
    title: "Lock it with $",
    summary: "Keep one reference fixed while the rest move. Learn F4 and absolute references.",
    minutes: 6, xp: 30,
    skills: ["refs.absolute", "fill.down", "sum.autosum"],
    requires: { excel: "any", features: [] },
    workbook: { sheet: "Order", cells: { A1: "Item", B1: "Price", C1: "Qty", G1: 0.08, A2: "Pens", B2: 1.8, C2: 30 }, locked: ["A1:C6", "G1"], formats: { "B2:E7": "currency", G1: "percent" } },
    steps: [
        { type: "concept", title: "Why references move", body: "md:concepts/relative-refs.md" },
        { type: "guided", title: "Subtotal for one row", task: "In D2, multiply the price by the quantity.", target: "D2",
          check: { kind: "value", cell: "D2", equals: 54, perturb: [{ set: { B2: 7 }, expect: { D2: 84 } }], mustBeFormula: true },
          misconceptions: [{ id: "typed-number", when: "!isFormula(D2)", say: "D2 holds a typed number. If the price changes it won't update." }],
          hints: ["Start with = and click B2.", "Type =B2*C2 and press Enter."] },
        { type: "guided", title: "Lock the tax rate", task: "In E2, multiply the subtotal by the rate in G1, then fill down to E6.", target: "E2:E6",
          check: { kind: "column", range: "E2:E6", formula: "D{r}*G1", perturb: [{ set: { G1: 0.1 } }] },
          misconceptions: [{ id: "slid-ref", when: "refers(E3, 'G2')", say: "The rate slid down to G2. Put the cursor on G1 and press {F4}." }, { id: "hardcoded-rate", when: "contains(E2, 0.08)", say: "0.08 is typed into the formula. Point at $G$1 instead." }],
          shortcuts: ["refs.cycle", "fill.down"] },
        { type: "predict", title: "What happens next", prompt: "You fill =D2*$G$1 to E9. What does E9 read?", options: ["=D9*$G$1", "=D9*$G$9", "=D2*$G$1"], answer: 0 },
        { type: "challenge", title: "On your own", task: "Add a 3% card fee in F2:F6 using the rate in G2.", check: { kind: "column", range: "F2:F6", perturb: [{ set: { G2: 0.05 } }] }, scoring: { length: true } },
    ],
    review: [{ kind: "shortcut", id: "refs.cycle" }, { kind: "concept", id: "refs.absolute.fill" }],
    locales: { "de-DE": { separator: ";", decimal: ",", functions: { SUM: "SUMME" } } },
};
function pkJSON(o, ind = 0) {
    const pad = "  ".repeat(ind), pad2 = "  ".repeat(ind + 1);
    if (Array.isArray(o)) return o.length && o.every((x) => typeof x !== "object") ? `[${o.map((x) => pkJSON(x)).join(", ")}]` : `[\n${o.map((x) => pad2 + pkJSON(x, ind + 1)).join(",\n")}\n${pad}]`;
    if (o && typeof o === "object") { const e = Object.entries(o); return e.length ? `{\n${e.map(([k, v]) => `${pad2}<span class="pk-jk">"${k}"</span>: ${pkJSON(v, ind + 1)}`).join(",\n")}\n${pad}}` : "{}"; }
    if (typeof o === "string") return `<span class="pk-js">"${o.replace(/</g, "&lt;")}"</span>`;
    return `<span class="pk-jn">${o}</span>`;
}
function initContent(el) {
    const tabs = [["tree", "Hierarchy"], ["json", "A lesson as data"], ["checks", "Checks and hints"], ["versions", "Versions and locales"]];
    let tab = "tree";
    el.innerHTML = `<div class="pk-page">
      <div><h1>Content model</h1><p class="muted" style="max-width:700px;margin:6px 0 0">Lessons are data, not code. Authors write them in the lesson builder; the player reads the same format for every lesson type, so a new type needs a player component and nothing else.</p></div>
      <div class="pk-tracktabs" role="tablist">${tabs.map(([k, v]) => `<button role="tab" data-t="${k}">${v}</button>`).join("")}</div>
      <div id="pk-ct"></div></div>`;
    const V = {
        tree: () => `<div class="pk-tree">
            ${[["Course", "library", "A suggested order of units with a final checkpoint and a certificate.", "6 courses. Excel starter is free.", "Excel foundations"],
               ["Unit", "layout-grid", "One topic, shown as a sheet tab on the path. Lessons, then unit practice, then a timed checkpoint.", "11 units, 7 to 12 lessons each", "Formulas"],
               ["Lesson", "book-open", "About 5 minutes and 4 to 8 steps. Opens with a concept or a problem, closes with a step done without guidance.", "105 lessons", "Lock it with $"],
               ["Step", "square-mouse-pointer", "One task of one lesson type, with its own check, hints and misconceptions.", "19 lesson types", "Lock the tax rate"]].map(([n, i, d, c, ex], k) => `<div class="pk-tree-l" style="--d:${k}"><div class="card"><div class="ln-tr-top">${ic(i)}<b>${n}</b><span class="muted small pk-push">${c}</span></div><p class="small muted">${d}</p><div class="small">Example: <b>${ex}</b></div></div></div>`).join("")}
            <div class="pk-cols"><div class="card"><h3>Outside the tree</h3><ul class="pk-ticks small"><li>${ic("calendar-check")}Daily formula: one puzzle a day, same for everyone</li><li>${ic("trophy")}Cases: weekly, timed, multi-level, with a leaderboard</li><li>${ic("dumbbell")}Practice sets: generated from your history, never authored by hand</li><li>${ic("repeat")}Review cards: created when a lesson finishes</li></ul></div>
              <div class="card"><h3>Shared by every layer</h3><ul class="pk-ticks small"><li>${ic("tag")}Skill tags such as <code>refs.absolute</code> drive ratings, practice and teacher reports</li><li>${ic("keyboard")}Shortcut ids map to Windows and Mac keys in one table</li><li>${ic("triangle-alert")}Misconception ids are counted across learners for the class report</li></ul></div></div></div>`,
        json: () => `<div class="pk-cols"><div class="pk-col-main"><pre class="pk-json">${pkJSON(PK_LESSON_JSON)}</pre></div>
            <aside class="pk-col-side"><div class="card"><h3>Fields that matter</h3><dl class="pk-dl"><dt>workbook</dt><dd>Starting cells, locked ranges and formats. Every step reads from and writes to it.</dd><dt>steps[].type</dt><dd>Picks the player component. Unknown types fail validation in the builder.</dd><dt>check</dt><dd>Declarative: value, column pattern, format, chart or pivot shape. Always re-run against perturbed inputs.</dd><dt>misconceptions</dt><dd>Known wrong answers with a message. Matched before the generic "not yet" message.</dd><dt>skills, review</dt><dd>What the lesson trains and which cards it adds to review.</dd></dl>
              <button class="btn" data-go="play" data-p='{"lesson":"lock-it"}'>${ic("play")}Play this lesson</button></div></aside></div>`,
        checks: () => `<div class="pk-cols"><div class="pk-col-main"><table class="pk-vt pk-checks"><thead><tr><th>Check kind</th><th>Passes when</th><th>Used by</th></tr></thead><tbody>
            ${[["value", "A cell has the expected value and is a formula. Re-checked after changing inputs.", "guided, challenge, fix"], ["column", "Every row in a range matches a pattern such as D{r}*$G$1, by value.", "guided, fix"], ["format", "Number format, fill, font or a conditional formatting rule matches the target.", "format"], ["shape", "A table, spill range or cleaned column has the expected rows and values.", "clean, explore"], ["chart", "Chart type, series and axes match the question.", "chart"], ["pivot", "Rows, columns, values and grouping produce the target summary.", "pivot"], ["choice", "The chosen option is correct.", "predict, choice, recall"], ["keys", "The captured key sequence produced the expected selection or edit.", "drill, run"], ["tokens", "The assembled formula evaluates correctly.", "assemble"]].map((r) => `<tr><td class="mono">${r[0]}</td><td>${r[1]}</td><td class="muted small">${r[2]}</td></tr>`).join("")}</tbody></table></div>
            <aside class="pk-col-side"><div class="card"><h3>Hint ladder</h3><ol class="pk-steps small"><li>${ic("lightbulb")}<span><b>Nudge</b><span class="muted small">Points at the cell or idea.</span></span></li><li>${ic("lightbulb")}<span><b>Specific</b><span class="muted small">Names the function or key.</span></span></li><li>${ic("lightbulb")}<span><b>Worked</b><span class="muted small">Shows the formula. The step counts as assisted.</span></span></li></ol><p class="small muted">Hints never cost XP. They stop a step counting toward mastery, which is what matters for review.</p></div>
              <div class="card"><h3>Why perturb</h3><p class="small muted">Typing 54 into D2 gives the right value. Changing B2 to 7 and checking that D2 becomes 84 tells a formula from a typed answer, and accepts =B2*C2, =C2*B2 and =PRODUCT(B2:C2) alike.</p></div></aside></div>`,
        versions: () => `<div class="pk-cols"><div class="pk-col-main"><div class="card"><h3>Excel versions</h3><p class="small muted" style="margin-top:0">Each lesson lists the features it needs. Learners set their Excel version once; lessons that need a newer version show an alternative or a note.</p>
              <table class="pk-vt"><thead><tr><th>Feature</th><th>Needs</th><th>Lessons</th><th>For older versions</th></tr></thead><tbody>
              ${[["XLOOKUP, XMATCH", "Excel 2021 or 365", 4, "INDEX and MATCH variant of the same steps"], ["FILTER, SORT, UNIQUE, SEQUENCE", "Excel 2021 or 365", 6, "Read-only walkthrough, no checked steps"], ["LET, LAMBDA", "Excel 2021 or 365", 2, "Skipped, marked as optional"], ["TEXTBEFORE, TEXTAFTER, TEXTSPLIT", "Excel 365", 2, "LEFT, MID and FIND variant"], ["GROUPBY, PIVOTBY", "Excel 365 (2024 builds)", 1, "PivotTable variant"], ["REGEXTEST, REGEXEXTRACT", "Excel 365 (2025 builds)", 1, "Dated module, outside the path"], ["Python in Excel, Copilot", "Excel 365, some plans", 0, "Short dated modules, reviewed each quarter"]].map((r) => `<tr><td class="mono small">${r[0]}</td><td>${r[1]}</td><td class="mono">${r[2]}</td><td class="muted small">${r[3]}</td></tr>`).join("")}</tbody></table></div></div>
            <aside class="pk-col-side"><div class="card"><h3>Locales</h3><p class="small muted" style="margin-top:0">Many countries use ; between arguments and , as the decimal mark, and localized Excel translates function names. Lessons store formulas in English with commas and render them per locale.</p>
              <div class="pk-loc"><span class="muted small">en-US</span><code class="mono">=SUM(B2:B6, 1.5)</code><span class="muted small">de-DE</span><code class="mono">=SUMME(B2:B6; 1,5)</code><span class="muted small">fr-FR</span><code class="mono">=SOMME(B2:B6; 1,5)</code><span class="muted small">es-ES</span><code class="mono">=SUMA(B2:B6; 1,5)</code></div>
              <p class="small muted">Checks compare values, so a learner can type either form. Shortcut labels follow the platform setting, not the locale.</p></div></aside></div>`,
    };
    const render = () => { $$(".pk-tracktabs button", el).forEach((b) => { b.classList.toggle("on", b.dataset.t === tab); b.setAttribute("aria-selected", b.dataset.t === tab); }); $("#pk-ct", el).innerHTML = V[tab](); setLoc("Content!" + tab, ""); };
    $$(".pk-tracktabs button", el).forEach((b) => b.addEventListener("click", () => { tab = b.dataset.t; render(); }));
    render();
}

screen({ id: "home", label: "Home", group: "Learn", icon: "house", tab: "learner", order: 1, init: initHome });
screen({ id: "course", label: "Course", group: "Learn", icon: "library", parent: "home", init: initCourse });
screen({ id: "unit", label: "Unit", group: "Learn", icon: "layout-grid", parent: "map", init: initUnit });
screen({ id: "tracks", label: "Tracks by role", group: "Learn", icon: "route", parent: "home", init: initTracks });
screen({ id: "placement", label: "Placement test", group: "Learn", icon: "gauge", focus: true, parent: "home", init: initPlacement });
screen({ id: "practice", label: "Practice", group: "Practice", icon: "dumbbell", tab: "learner", order: 3, init: initPractice });
screen({ id: "sandbox", label: "Sandbox", group: "Practice", icon: "square-pen", parent: "practice", init: initSandbox });
screen({ id: "certs", label: "Certificates", group: "Progress", icon: "award", parent: "skills", init: initCerts });
screen({ id: "certverify", label: "Certificate check", group: "Site", icon: "shield-check", chrome: false, init: initCertVerify });
screen({ id: "curriculum", label: "Curriculum matrix", group: "Overview", icon: "grid-3x3", init: initCurriculum });
screen({ id: "content", label: "Content model", group: "Overview", icon: "braces", init: initContent });
