/* Simple playground: library home, course, unit, exercise, badges, plus the notes screens.
   Every exercise is open. Badges are the only reward. */

const fmtLabel = (id) => (LTYPES.find((t) => t.id === id) || {}).label || (id === "checkpoint" ? "Case" : id);
const fmtIcon = (id) => (LTYPES.find((t) => t.id === id) || {}).icon || "square";
const unitOf = (e) => SP.units[e.unit - 1];
const coursesOf = (u) => SP.courses.filter((c) => c.units.includes(u.n));
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

function badgeRow(u, size = 16) {
    return `<span class="sp-dots">${u.exercises.map((e) => `<i class="${SP.isDone(e.id) ? "on" : ""}" style="--bc:${u.color};width:${size}px;height:${size}px" title="${e.title}"></i>`).join("")}</span>`;
}

/* =================== EXPLORE (home) =================== */
function initExplore(el) {
    const earned = SP.earnedCount(), total = SP.totalBadges();
    const recent = SP.recent().slice(0, 6);
    const opened = SP.opened.map((id) => SP.byId[id]).filter((e) => !SP.isDone(e.id));
    let filter = "all";
    el.innerHTML = `
    <div class="sp-page sp-libpage">
      <div class="sp-libmain">
      <div class="sp-head">
        <div><h1>Library</h1>
          <p class="muted">${SP.courses.length} courses, ${SP.units.length} units and ${SP.exercises.length} exercises. Everything is open, so start wherever you like. Each exercise you finish earns its badge.</p></div>
      </div>
      <div id="sp-results" class="sp-results" hidden></div>

      <section id="sp-lib">
        <h2>Courses</h2>
        <p class="muted small sp-sub">Suggested groupings of units. Finish every exercise in a course's units, in any order, to earn the course badge.</p>
        <div class="sp-courses">${SP.courses.map((c) => {
            const n = SP.courseCount(c), t = SP.courseTotal(c);
            return `<button class="sp-course" data-go="course" data-p='{"id":"${c.id}"}'>
              <div class="sp-course-h">${courseBadge(c, 46)}${c.free ? `<span class="chip good">Free</span>` : ""}</div>
              <b>${c.name}</b><p>${c.desc}</p>
              <div class="sp-course-units">${SP.courseUnits(c).map((u) => unitBadge(u, 22)).join("")}</div>
              <div class="sp-course-f"><span class="mono">${n}/${t}</span><span class="muted small">${SP.courseDone(c) ? "Course badge earned" : `${plural(c.units.length, "unit")}`}</span></div>
            </button>`;
        }).join("")}</div>

        <div class="sp-unitshead"><h2>All units</h2>
          <div class="sp-seg" id="sp-filter">${[["all", "All"], ["started", "Started"], ["new", "Not started"], ["complete", "Complete"]].map((f) => `<button data-f="${f[0]}" class="${f[0] === "all" ? "on" : ""}">${f[1]}</button>`).join("")}</div></div>
        <div class="sp-units" id="sp-units"></div>
      </section>
      </div>
      <aside class="sp-libside">
        <label class="sp-search sp-side-search">${ic("search")}<input id="sp-q" placeholder="Search exercises" aria-label="Search exercises" autocomplete="off"><span class="kbd">/</span></label>
        <div class="card sp-side-card">
          <h3>${opened.length ? "Continue" : "A good first one"}</h3>
          ${(opened.length ? opened : [SP.units[0].exercises[0]]).map((e) => `<button class="sp-cont" data-go="exercise" data-p='{"id":"${e.id}"}'>${exBadge(e, 30)}<span class="sp-cont-t"><b>${e.title}</b><span class="muted small">${unitOf(e).name}, ${e.mins} min</span></span>${ic("play")}</button>`).join("")}
        </div>
        <button class="card sp-side-card sp-badgecard" data-go="badges">
          <h3>Your badges</h3>
          <div><b class="mono">${earned}</b><span class="muted small"> of ${total}</span></div>
          <div class="sp-recent">${recent.map((e) => exBadge(e, 30)).join("")}</div>
          <span class="muted small">${recent.length ? `Latest: ${recent[0].title}, ${recent[0].when.toLowerCase()}` : "None yet. Finish any exercise to earn its badge."}</span>
        </button>
      </aside>
    </div>`;
    const renderUnits = () => {
        const us = SP.units.filter((u) => {
            const n = SP.unitCount(u);
            return filter === "all" || (filter === "started" && n > 0 && n < u.exercises.length) || (filter === "new" && n === 0) || (filter === "complete" && n === u.exercises.length);
        });
        $("#sp-units", el).innerHTML = us.map((u) => {
            const n = SP.unitCount(u);
            return `<button class="sp-unit" data-go="unit" data-p='{"n":${u.n}}'>
              <div class="sp-unit-h">${unitBadge(u, 40)}<span class="mono muted small">Unit ${u.n}</span>${n === u.exercises.length ? `<span class="chip good">${ic("check")}Unit badge</span>` : ""}</div>
              <b>${u.name}</b><p>${u.blurb}</p>
              ${badgeRow(u)}
              <div class="sp-unit-f"><span class="mono">${n}/${u.exercises.length} badges</span><span class="muted small">${u.exercises.reduce((s, e) => s + e.mins, 0)} min</span></div>
            </button>`;
        }).join("") || `<div class="card muted">No units match this filter.</div>`;
    };
    renderUnits();
    $("#sp-filter", el).onclick = (e) => {
        const b = e.target.closest("[data-f]"); if (!b) return;
        filter = b.dataset.f;
        $$("#sp-filter button", el).forEach((x) => x.classList.toggle("on", x === b));
        renderUnits();
    };
    const q = $("#sp-q", el), res = $("#sp-results", el), lib = $("#sp-lib", el);
    q.oninput = () => {
        const v = q.value.trim().toLowerCase();
        lib.hidden = !!v; res.hidden = !v;
        if (!v) return;
        const hits = SP.exercises.filter((e) => (e.title + " " + e.desc + " " + unitOf(e).name).toLowerCase().includes(v));
        res.innerHTML = `<div class="muted small">${plural(hits.length, "exercise")} match "${q.value}"</div>` + (hits.length ? exTable(hits, true) : `<div class="card">Nothing matches. Try a function name like SUMIFS, or a topic like charts.</div>`);
    };
    const onSlash = (e) => {
        if (!document.body.contains(el) || !el.classList.contains("on")) return document.removeEventListener("keydown", onSlash);
        if (e.key === "/" && document.activeElement !== q) { e.preventDefault(); q.focus(); }
        if (e.key === "Escape" && document.activeElement === q) { q.value = ""; q.oninput(); q.blur(); }
    };
    document.addEventListener("keydown", onSlash);
    setLoc("Library!A1", `=COUNTA(exercises) ${SP.exercises.length}`);
}

/* Exercise table used by unit and search */
function exTable(list, showUnit = false) {
    return `<table class="sp-ex"><thead><tr><th></th><th>Exercise</th>${showUnit ? "<th>Unit</th>" : ""}<th>Format</th><th>Level</th><th class="r">Time</th><th>Badge</th><th></th></tr></thead><tbody>
      ${list.map((e) => {
          const d = SP.done[e.id];
          return `<tr class="${d ? "done" : ""}">
            <td>${exBadge(e, 32)}</td>
            <td><b>${e.title}</b><span class="muted small">${e.desc}</span></td>
            ${showUnit ? `<td class="small">${unitOf(e).name}</td>` : ""}
            <td class="small"><span class="sp-fmt">${ic(fmtIcon(e.format))}${fmtLabel(e.format)}</span></td>
            <td class="small muted">${SP.LEVELS[e.level]}</td>
            <td class="r mono small">${e.mins} min</td>
            <td class="small">${d ? `<span class="sp-earned">${ic("check")}${d.when}</span>` : SP.opened.includes(e.id) ? `<span class="muted">Started</span>` : `<span class="muted">Not yet</span>`}</td>
            <td class="r"><button class="btn ${d ? "" : "primary"} sm" data-go="exercise" data-p='{"id":"${e.id}"}'>${ic(d ? "rotate-ccw" : "play")}${d ? "Do again" : SP.opened.includes(e.id) ? "Continue" : "Start"}</button></td>
          </tr>`;
      }).join("")}</tbody></table>`;
}

/* =================== COURSE =================== */
function initCourse(el, p) {
    const c = SP.courses.find((x) => x.id === p.id) || SP.courses[1];
    const n = SP.courseCount(c), t = SP.courseTotal(c);
    el.innerHTML = `
    <div class="sp-page">
      <div class="sp-crumbs"><button class="btn ghost sm" data-go="explore">${ic("arrow-left")}Library</button></div>
      <div class="sp-hero">
        ${courseBadge(c, 88)}
        <div><div class="muted small mono">Course</div><h1>${c.name}</h1><p class="muted">${c.desc}</p>
          <p class="small">${SP.courseDone(c) ? `<b>Course badge earned.</b> You finished every exercise in these units.` : `Finish all ${t} exercises in these ${c.units.length} units to earn the course badge. Do them in any order; you have ${n} so far.`}</p></div>
        <div class="sp-hero-n"><b class="mono">${n}/${t}</b><span class="muted small">exercise badges</span><div class="databar"><i style="width:${Math.round((n / t) * 100)}%"></i></div></div>
      </div>
      <div class="sp-cunits">${SP.courseUnits(c).map((u) => {
          const k = SP.unitCount(u);
          return `<div class="sp-cunit card">
            ${unitBadge(u, 52)}
            <div class="sp-cunit-m"><div class="sp-cunit-t"><b>${u.name}</b><span class="mono small muted">${k}/${u.exercises.length}</span></div><p class="muted small">${u.blurb}</p>${badgeRow(u, 18)}</div>
            <button class="btn" data-go="unit" data-p='{"n":${u.n}}'>Open unit</button>
          </div>`;
      }).join("")}</div>
    </div>`;
    setLoc(`${c.name.replace(/[^A-Za-z0-9]/g, "")}!A1`, `=COUNTIF(badges, TRUE) ${n}`);
}

/* =================== UNIT =================== */
function initUnit(el, p) {
    const u = SP.units[(p.n || 3) - 1];
    const k = SP.unitCount(u);
    const left = u.exercises.filter((e) => !SP.isDone(e.id));
    el.innerHTML = `
    <div class="sp-page">
      <div class="sp-crumbs"><button class="btn ghost sm" data-go="explore">${ic("arrow-left")}Library</button><span class="muted small">In ${coursesOf(u).map((c) => `<a href="#" data-go="course" data-p='{"id":"${c.id}"}'>${c.name}</a>`).join(", ")}</span></div>
      <div class="sp-unitgrid">
        <div>
          <div class="sp-hero sp-hero-u">
            ${unitBadge(u, 72)}
            <div><div class="muted small mono">Unit ${u.n} of ${SP.units.length}</div><h1>${u.name}</h1><p class="muted">${u.blurb}</p></div>
          </div>
          ${exTable(u.exercises)}
        </div>
        <aside class="sp-side card">
          <h3>Unit badge</h3>
          <div class="sp-side-b">${unitBadge(u, 64)}<div><b class="mono">${k} of ${u.exercises.length}</b><div class="muted small">${left.length ? `${plural(left.length, "exercise")} to go, in any order.` : "Earned. Every exercise in this unit is done."}</div></div></div>
          ${badgeRow(u, 20)}
          ${left.length ? `<div class="sp-left"><div class="muted small">Still to do</div>${left.map((e) => `<button class="sp-left-i" data-go="exercise" data-p='{"id":"${e.id}"}'>${exBadge(e, 22)}<span class="sp-left-t">${e.title}</span><span class="muted small mono">${e.mins}m</span></button>`).join("")}</div>` : ""}
        </aside>
      </div>
    </div>`;
    setLoc(`${u.name.replace(/[^A-Za-z]/g, "")}!A1`, `=COUNTIF(badges, TRUE) ${k}`);
}

/* =================== EXERCISE =================== */
function exLesson(e) {
    const u = unitOf(e);
    if (e.lesson && LESSONS[e.lesson]) return { ...LESSONS[e.lesson], title: e.title, where: `${u.name}, exercise ${e.n}` };
    const t = LTYPES.find((x) => x.id === e.format) || LTYPES.find((x) => x.id === "guided") || LTYPES[0];
    return { ...t.demo(), title: e.title, where: `${u.name}, exercise ${e.n}` };
}
function initExercise(el, p, extra = {}) {
    let lesson, e = null, exit = "explore", exitP = {};
    if (p.type) {
        const t = LTYPES.find((x) => x.id === p.type) || LTYPES[0];
        lesson = { ...t.demo() };
        exit = "formats";
    } else {
        e = SP.byId[p.id] || SP.byId.w3e5;
        lesson = exLesson(e);
        exit = "unit"; exitP = { n: e.unit };
    }
    PLAYER.run(el, lesson, {
        exit, exitP, ...extra,
        chip: e ? `<span class="sp-chip">${exBadge({ ...e, id: "_preview" }, 26)}<span>${SP.isDone(e.id) ? "Badge earned" : "Finish to earn this badge"}</span></span>` : "",
        onDone: ({ stats, secs, stage, foot, fb, button }) => {
            if (!e) {
                stage.innerHTML = `<div class="sp-done enter"><h2>That's the format</h2><p class="muted">In the product, finishing an exercise in this format earns its badge.</p></div>`;
                foot.className = "lfoot good"; fb.innerHTML = `${ic("circle-check")}<div><b>Demo finished.</b></div>`;
                button.textContent = "Back to formats"; button.onclick = () => go("formats");
                return;
            }
            const res = SP.complete(e.id, stats.hints);
            const u = unitOf(e);
            const chip = $(".sp-chip", el);
            if (chip) chip.innerHTML = `${exBadge(e, 26)}<span>Badge earned</span>`;
            const k = SP.unitCount(u);
            const next = u.exercises.find((x) => !SP.isDone(x.id));
            const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
            stage.innerHTML = `<div class="sp-done enter">
              <div class="sp-done-badge">${badge("ex", { icon: e.icon, color: u.color, earned: true, size: 140, e })}</div>
              <div class="muted small mono">${res.fresh ? "Badge earned" : "Done again"}</div>
              <h2>${e.title}</h2>
              <p class="muted">${res.fresh ? `This badge is now on your profile. ${stats.hints ? "" : "You didn't need a hint."}` : "You already had this badge. Doing it again keeps it fresh."}</p>
              <div class="sp-done-stats"><span><b class="mono">${time}</b> time</span><span><b class="mono">${stats.hints}</b> ${stats.hints === 1 ? "hint" : "hints"}</span><span><b class="mono">${k}/${u.exercises.length}</b> in ${u.name}</span></div>
              <div class="sp-done-row">${badgeRow(u, 22)}</div>
              ${res.unit ? `<div class="sp-done-extra card">${unitBadge(u, 64)}<div><b>Unit badge earned: ${u.name}</b><div class="muted small">You finished every exercise in this unit.</div></div></div>` : ""}
              ${(res.courses || []).map((c) => `<div class="sp-done-extra card">${courseBadge(c, 64)}<div><b>Course badge earned: ${c.name}</b><div class="muted small">Every unit in this course is complete.</div></div></div>`).join("")}
            </div>`;
            if (res.fresh) setTimeout(() => burst($(".sp-done-badge", stage)), 120);
            foot.className = "lfoot good";
            fb.innerHTML = next ? `${ic("arrow-right")}<div><b>Next in ${u.name}: ${next.title}</b> <span>Or pick anything else from the library.</span></div>` : `${ic("award")}<div><b>${u.name} is complete.</b> <span>Every badge in this unit is yours.</span></div>`;
            button.textContent = next ? "Next exercise" : "Back to the unit";
            button.onclick = () => (next ? go(extra.screen || "exercise", { id: next.id }) : go("unit", { n: u.n }));
            renderStats();
        },
    });
}

/* =================== BADGES =================== */
function initBadges(el) {
    const exN = Object.keys(SP.done).length, uN = SP.units.filter(SP.unitDone).length, cN = SP.courses.filter(SP.courseDone).length;
    const recent = SP.recent().slice(0, 8);
    let view = "all";
    el.innerHTML = `
    <div class="sp-page">
      <div class="sp-head"><div><h1>Badges</h1>
        <p class="muted">One badge for every exercise you finish. Finish a whole unit for its unit badge, and every unit in a course for the course badge. Nothing expires.</p></div>
        <div class="sp-tally">
          <div><b class="mono">${exN}<span>/${SP.exercises.length}</span></b><span>Exercise badges</span></div>
          <div><b class="mono">${uN}<span>/${SP.units.length}</span></b><span>Unit badges</span></div>
          <div><b class="mono">${cN}<span>/${SP.courses.length}</span></b><span>Course badges</span></div>
        </div></div>

      <section><h2>Recently earned</h2>
        <div class="sp-recentlist">${recent.map((e) => `<button class="sp-rb" data-go="exercise" data-p='{"id":"${e.id}"}'>${exBadge(e, 52)}<b>${e.title}</b><span class="muted small">${e.when}</span></button>`).join("")}</div></section>

      <section><h2>Course badges</h2>
        <div class="sp-bigrow">${SP.courses.map((c) => `<button class="sp-bb" data-go="course" data-p='{"id":"${c.id}"}'>${courseBadge(c, 72)}<b>${c.name}</b><span class="muted small mono">${SP.courseCount(c)}/${SP.courseTotal(c)}</span></button>`).join("")}</div></section>

      <section><h2>Unit badges</h2>
        <div class="sp-bigrow">${SP.units.map((u) => `<button class="sp-bb" data-go="unit" data-p='{"n":${u.n}}'>${unitBadge(u, 64)}<b>${u.name}</b><span class="muted small mono">${SP.unitCount(u)}/${u.exercises.length}</span></button>`).join("")}</div></section>

      <section>
        <div class="sp-unitshead"><h2>Every exercise badge</h2><div class="sp-seg" id="sp-bv">${[["all", "All"], ["earned", "Earned"], ["missing", "Not yet"]].map((f) => `<button data-v="${f[0]}" class="${f[0] === view ? "on" : ""}">${f[1]}</button>`).join("")}</div></div>
        <div id="sp-wall"></div>
      </section>
    </div>`;
    const wall = () => {
        $("#sp-wall", el).innerHTML = SP.units.map((u) => {
            const list = u.exercises.filter((e) => view === "all" || (view === "earned" ? SP.isDone(e.id) : !SP.isDone(e.id)));
            if (!list.length) return "";
            return `<div class="sp-wallunit"><div class="sp-wallh">${unitBadge(u, 26)}<b>${u.name}</b><span class="muted small mono">${SP.unitCount(u)}/${u.exercises.length}</span></div>
              <div class="sp-wallgrid">${list.map((e) => `<button class="sp-wb ${SP.isDone(e.id) ? "" : "off"}" data-go="exercise" data-p='{"id":"${e.id}"}'>${exBadge(e, 44)}<span>${e.title}</span></button>`).join("")}</div></div>`;
        }).join("");
    };
    wall();
    $("#sp-bv", el).onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; view = b.dataset.v; $$("#sp-bv button", el).forEach((x) => x.classList.toggle("on", x === b)); wall(); };
    setLoc("Badges!A1", `=SUM(${exN}, ${uN}, ${cN})`);
}

/* =================== NOTES: what changed =================== */
function initNotes(el) {
    const rows = [
        ["Kept", "Library home, courses, units", "The structure stays. Courses are suggested groupings of units; nothing inside them is locked or ordered."],
        ["Kept", "Exercise player and its formats", "All the step formats from the last pass run in the same player. An exercise is what used to be called a lesson."],
        ["Kept", "Function reference", "Now links each function to the exercises that use it."],
        ["Kept", "Class and assignments", "A teacher suggests a set of exercises and sees which badges each learner has. Nothing is gated."],
        ["Kept", "Landing and pricing", "Rewritten for an open library with badges."],
        ["Merged", "Profile, settings, notifications", "One profile page with a short settings section and one optional weekly email."],
        ["Merged", "Badges, achievements, certificates, skills", "One Badges page. Exercise, unit and course badges replace achievements, certificates and skill ratings."],
        ["Merged", "Shortcut trainer, runs, sandbox", "Shortcut drills and runs are exercises in the units they belong to. The reference has a live sheet for trying things."],
        ["Cut", "Path map, placement test, tracks", "There is no required order, so there's nothing to place you into and no path to follow."],
        ["Cut", "XP, daily goal, streaks, freezes", "Badges are the only reward. No daily targets or streak pressure."],
        ["Cut", "Leagues, week close, friends, share cards, quests", "No competition or social layer for now."],
        ["Cut", "Mastery levels and the review schedule", "An exercise is either done (badge earned) or not. Doing it again is always allowed."],
        ["Cut", "Checkpoints, mock exams, projects as gates", "Cases stay as exercises in their unit. They earn a badge like any other exercise."],
        ["Cut", "Daily puzzle and cases as live events", "Can come back later as extra exercises if they earn their place."],
        ["Cut", "Company admin and reports, gradebook, mobile companion", "Out of scope for the simple version."],
    ];
    const count = (k) => rows.filter((r) => r[0] === k).length;
    el.innerHTML = `
    <div class="sp-page">
      <div class="sp-head"><div><h1>What changed</h1>
        <p class="muted">A cleanup pass on the 62-screen playground. The goal was the smallest product that still teaches well: an open library of exercises in a real sheet, grouped into units and courses, with badges for what you finish.</p></div></div>
      <div class="sp-rules">
        <div class="card"><h3>Everything is open</h3><p>Any course, unit or exercise can be started and finished at any time. Suggestions are allowed; requirements are not.</p></div>
        <div class="card"><h3>Badges are the reward</h3><p>One per exercise. A unit badge when every exercise in the unit is done, and a course badge when every unit in the course is done.</p></div>
        <div class="card"><h3>Done, or not yet</h3><p>No scores, levels or decay. A badge stays once earned, and any exercise can be done again for practice.</p></div>
        <div class="card"><h3>Fewer screens</h3><p>From 62 screens to ${REG.length}: ${count("Kept")} kept, ${count("Merged")} merged and ${count("Cut")} cut.</p></div>
      </div>
      <table class="sp-ex sp-notes"><thead><tr><th>Change</th><th>Surface</th><th>Why</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td><span class="chip ${r[0] === "Kept" ? "good" : r[0] === "Cut" ? "bad" : "hi"}">${r[0]}</span></td><td><b>${r[1]}</b></td><td class="muted">${r[2]}</td></tr>`).join("")}
      </tbody></table>
    </div>`;
    setLoc("Notes!A1", `=COUNTA(changes) ${rows.length}`);
}

/* =================== NOTES: exercise formats =================== */
function initFormats(el) {
    const used = {};
    SP.exercises.forEach((e) => (used[e.format] = (used[e.format] || 0) + 1));
    const types = LTYPES.filter((t) => !["project", "exam", "exam-task", "recall"].includes(t.id));
    el.innerHTML = `
    <div class="sp-page">
      <div class="sp-head"><div><h1>Exercise formats</h1>
        <p class="muted">Every exercise uses one of these formats. Most happen in a live sheet and are checked on the result, so any correct method passes. Click a format to try a short demo.</p></div></div>
      <div class="sp-formats">${types.map((t) => `
        <article class="sp-format card">
          <div class="sp-format-h"><span class="sp-ficon">${ic(t.icon)}</span><b>${t.id === "checkpoint" ? "Case" : t.label}</b><span class="muted small mono">${plural(used[t.id] || 0, "exercise")}</span></div>
          <p class="muted small">${t.id === "checkpoint" ? "A timed, multi-part problem on a realistic workbook. The last exercise in most units. It earns a badge like any other exercise." : t.desc}</p>
          <button class="btn sm" data-go="exercise" data-p='{"type":"${t.id}"}'>${ic("play")}Try it</button>
        </article>`).join("")}</div>
    </div>`;
    setLoc("Formats!A1", `=COUNTA(formats) ${types.length}`);
}

screen({ id: "explore", label: "Library", group: "Learn", icon: "library", tab: "learner", order: 1, init: initExplore });
screen({ id: "course", label: "Course", group: "Learn", icon: "graduation-cap", parent: "explore", init: initCourse });
screen({ id: "unit", label: "Unit", group: "Learn", icon: "layers", parent: "explore", init: initUnit });
screen({ id: "exercise", label: "Exercise", group: "Learn", icon: "play", focus: true, parent: "explore", init: initExercise });
screen({ id: "badges", label: "Badges", group: "Learn", icon: "award", tab: "learner", order: 2, init: initBadges });
screen({ id: "notes", label: "What changed", group: "Notes", icon: "list-checks", init: initNotes });
screen({ id: "formats", label: "Exercise formats", group: "Notes", icon: "shapes", init: initFormats });
