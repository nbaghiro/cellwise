/* Lesson player. One shell runs every lesson type.
   A lesson is { id, title, where, xp, exit, steps: [{ type, title, ...data }] }.
   A step type is registered with stepType(id, mount) where
     mount({ stage, coach, step, api }) -> { check?() -> {ok, msg}, hint?(level) -> html, layout?, noCheck?, destroy?() }
   - layout "split" (default): coach left, stage right. "wide": coach collapses above the stage. "center": stage only, centred.
   - noCheck: the step is read-only (concept card, reveal); the footer shows Continue straight away.
   - api.changed() re-runs check silently and passes the step when it succeeds (outcome checks are live).
   - api.pass(msg) / api.fail(msg) for types that decide on their own (drills, multiple choice).
   Lesson types (the catalogue shown in the Lesson types screen) are registered with lessonType({...}). */

const STEPS = {};
const LTYPES = [];
const LESSONS = {};
const LFAMILIES = [
    { id: "learn", label: "Learn a concept", desc: "Short guided steps in a live sheet. Most path lessons are built from these." },
    { id: "apply", label: "Apply it", desc: "Open problems with any correct method accepted, checked against changed inputs." },
    { id: "drill", label: "Drill it", desc: "Repetition for muscle memory and recall, adapted to what you miss." },
    { id: "prove", label: "Prove it", desc: "Timed and mixed: checkpoints, cases, exams and projects." },
];
function stepType(id, mount) { STEPS[id] = mount; }
/* def: { id, label, icon, family, desc, how, checks, xp, mobile, used: where it appears, demo: () => lesson } */
function lessonType(def) { LTYPES.push(def); }
function lessonDef(def) { LESSONS[def.id] = def; }

/* XP rules, shared with the Gamification lab so the numbers agree everywhere. */
const XP_RULES = {
    clean: 10,       // no wrong checks in the whole lesson
    unassisted: 5,   // no hints used
    perStepFallback: 5,
    goals: [{ id: "light", xp: 10, label: "Light", note: "About 5 min" }, { id: "steady", xp: 30, label: "Steady", note: "About 10 min" }, { id: "serious", xp: 50, label: "Serious", note: "About 20 min" }, { id: "intense", xp: 100, label: "Intense", note: "About 40 min" }],
};
function lessonXP(lesson, stats) {
    const base = lesson.xp ?? lesson.steps.length * XP_RULES.perStepFallback;
    const rows = [["Lesson", base]];
    if (stats.misses === 0) rows.push(["No wrong checks", XP_RULES.clean]);
    if (stats.hints === 0) rows.push(["No hints", XP_RULES.unassisted]);
    (stats.bonus || []).forEach((b) => rows.push(b));
    return { rows, total: rows.reduce((s, r) => s + r[1], 0) };
}

const PLAYER = {
    run(el, lesson, opts = {}) {
        const exit = opts.exit || lesson.exit || "home";
        const exitP = opts.exitP || {};
        const stats = { misses: 0, hints: 0, bonus: [], firstTry: [], t0: Date.now() };
        let i = 0, cur = null, passed = false, hintLevel = 0, stepMissed = false;
        el.innerHTML = `
        <div class="lesson pl" data-variant="${opts.variant || ""}">
          <div class="lhead">
            <button class="x" data-go="${exit}" data-p='${JSON.stringify(exitP)}' aria-label="Close lesson">${ic("x")}</button>
            <div class="lt">${lesson.title} <span>${lesson.where || ""}</span></div>
            <div class="steps">${lesson.steps.map(() => "<i></i>").join("")}</div>
            ${opts.chip || ""}
          </div>
          <div class="lbody pl-body"><div class="coach pl-coach"></div><div class="lstage pl-stage"></div></div>
          <div class="lfoot"><div class="fb"></div><button class="btn pl-hint">${ic("lightbulb")}Hint</button><button class="btn primary big pl-go">Check</button></div>
        </div>`;
        const body = $(".pl-body", el), coachEl = $(".pl-coach", el), stageEl = $(".pl-stage", el);
        const foot = $(".lfoot", el), fb = $(".fb", el), goBtn = $(".pl-go", el), hintBtn = $(".pl-hint", el);
        const idle = (txt) => { foot.className = "lfoot"; fb.innerHTML = `<span class="muted">${txt}</span>`; };
        const succeed = (msg) => {
            if (passed) return;
            passed = true;
            stats.firstTry[i] = !stepMissed;
            foot.className = "lfoot good";
            fb.innerHTML = `${ic("circle-check")}<div>${msg || "<b>Correct.</b>"}</div>`;
            goBtn.textContent = i === lesson.steps.length - 1 ? "Finish" : "Continue";
            goBtn.disabled = false;
            hintBtn.hidden = true;
            if (!cur.quiet) burst(goBtn);
            if (opts.onPass) opts.onPass({ i, step: lesson.steps[i], api });
        };
        const miss = (msg) => {
            stats.misses++;
            stepMissed = true;
            foot.className = "lfoot bad";
            fb.innerHTML = `${ic("circle-x")}<div>${msg}</div>`;
            const g = stageEl.querySelector(".grid-wrap");
            if (g) { g.classList.remove("shake"); void g.offsetWidth; g.classList.add("shake"); }
        };
        const api = {
            el, lesson, stats,
            changed() { if (!passed && cur && cur.check) { const r = cur.check(); if (r && r.ok) succeed(r.msg); } },
            pass: (msg) => succeed(msg),
            fail: (msg) => miss(msg),
            note(html) { if (!passed) { foot.className = "lfoot"; fb.innerHTML = html; } },
            bonus(label, xp) { stats.bonus.push([label, xp]); },
            loc(tx) { setLoc(`${lesson.title.replace(/[^A-Za-z0-9]+/g, "")}!S${i + 1}`, tx); },
            setButton(label, enabled = true) { goBtn.textContent = label; goBtn.disabled = !enabled; },
            next: () => advance(),
            grid(host, o) { const g = new Grid(host, opts.gridOpts ? opts.gridOpts(o) : o); api.g = g; return g; },
        };
        const render = () => {
            const s = lesson.steps[i];
            const mount = STEPS[s.type];
            if (cur && cur.destroy) cur.destroy();
            passed = false; hintLevel = 0; stepMissed = false;
            $$(".steps i", el).forEach((d, k) => (d.className = k < i ? "done" : k === i ? "now" : ""));
            coachEl.innerHTML = ""; stageEl.innerHTML = "";
            goBtn.disabled = false; goBtn.textContent = "Check"; hintBtn.hidden = false;
            api.g = null;
            if (!mount) { stageEl.innerHTML = `<div class="card">No step type called <code>${s.type}</code> is loaded.</div>`; cur = { noCheck: true }; }
            else cur = mount({ stage: stageEl, coach: coachEl, step: s, api }) || {};
            body.dataset.layout = cur.layout || s.layout || "split";
            if (!cur.hint) hintBtn.hidden = true;
            if (cur.noCheck) { goBtn.textContent = i === lesson.steps.length - 1 ? "Finish" : "Continue"; passed = true; stats.firstTry[i] = true; hintBtn.hidden = true; idle(cur.idle || "Read it, then continue."); }
            else idle(cur.idle || "Work in the sheet. Your answer is checked as you go.");
            if (cur.hideCheck) goBtn.textContent = cur.hideCheck;
            api.loc(`=STEP(${i + 1}, ${lesson.steps.length})`);
            if (opts.after) opts.after({ i, step: s, cur, api, coach: coachEl, stage: stageEl, body, foot, fb, goBtn, hintBtn, isPassed: () => passed });
            const f = stageEl.querySelector("[data-autofocus], .gbody");
            if (f) setTimeout(() => f.focus({ preventScroll: true }), 30);
        };
        const advance = () => {
            if (i < lesson.steps.length - 1) { i++; render(); return; }
            finish();
        };
        const finish = () => {
            if (cur && cur.destroy) cur.destroy();
            const secs = Math.round((Date.now() - stats.t0) / 1000);
            if (opts.onDone) {
                $$(".steps i", el).forEach((d) => (d.className = "done"));
                body.dataset.layout = "center";
                coachEl.innerHTML = "";
                hintBtn.hidden = true;
                goBtn.disabled = false;
                opts.onDone({ stats, secs, stage: stageEl, foot, fb, button: goBtn });
                return;
            }
            const xp = lessonXP(lesson, stats);
            const first = stats.firstTry.filter(Boolean).length;
            $$(".steps i", el).forEach((d) => (d.className = "done"));
            body.dataset.layout = "center";
            coachEl.innerHTML = "";
            const after = lesson.after || {};
            stageEl.innerHTML = `<div class="pl-done enter">
              <div class="pl-done-head"><div class="ring" style="--p:${Math.round((first / lesson.steps.length) * 100)};width:88px;height:88px" data-l="${first}/${lesson.steps.length}"></div>
                <div><h2>${after.title || "Lesson complete"}</h2><p class="muted">${after.text || "Nice work. This lesson is now in your review deck."}</p></div></div>
              <div class="pl-done-grid">
                <div class="card"><h3>XP earned</h3><table class="pl-xp">${xp.rows.map((r) => `<tr><td>${r[0]}</td><td class="mono">+${r[1]}</td></tr>`).join("")}<tr class="tot"><td>Total</td><td class="mono">${xp.total}</td></tr></table></div>
                <div class="card"><h3>How it went</h3><div class="pl-kv"><span>First try</span><b class="mono">${first} of ${lesson.steps.length} steps</b><span>Hints</span><b class="mono">${stats.hints}</b><span>Time</span><b class="mono">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</b></div></div>
                ${after.skills ? `<div class="card"><h3>Skills</h3>${after.skills.map((s) => `<div class="pl-skill"><span>${s[0]}</span><span class="mono muted">${s[1]} → <b>${s[2]}</b></span><div class="databar"><i style="width:${s[2]}%"></i></div></div>`).join("")}</div>` : ""}
                ${after.review ? `<div class="card"><h3>Added to review</h3><ul class="pl-list">${after.review.map((r) => `<li>${r}</li>`).join("")}</ul></div>` : ""}
              </div></div>`;
            foot.className = "lfoot good";
            const goal = DATA.user.dailyGoal, before = DATA.user.xpToday, now = before + xp.total;
            fb.innerHTML = `${ic(now >= goal ? "party-popper" : "flame")}<div><b>${now >= goal ? "Daily goal reached." : `${goal - now} XP to today's goal.`}</b> <span>${DATA.user.streak}-day streak${now >= goal ? " kept" : ""}.</span></div>`;
            hintBtn.hidden = true;
            goBtn.disabled = false;
            goBtn.textContent = opts.doneLabel || "Continue";
            goBtn.onclick = () => go(exit, exitP);
            setLoc(`${lesson.title.replace(/[^A-Za-z0-9]+/g, "")}!Done`, `=SUM(${xp.rows.map((r) => r[1]).join(",")})`);
        };
                goBtn.onclick = () => {
            if (passed) return advance();
            if (cur.onCheck) return cur.onCheck();
            if (!cur.check) return;
            const r = cur.check();
            if (r.ok) succeed(r.msg); else miss(r.msg);
        };
        hintBtn.onclick = () => {
            if (!cur.hint) return;
            hintLevel++;
            stats.hints++;
            const h = cur.hint(hintLevel);
            foot.className = "lfoot";
            fb.innerHTML = `${ic("lightbulb")}<div>${h}</div>`;
        };
        render();
        return api;
    },
};

/* Coach panel helper most types use. */
function coachHTML(step, extra = "") {
    return `<div class="kicker">${step.kicker || ""}</div>
      <h2>${step.title}</h2>
      ${step.task ? `<div class="task">${step.task}</div>` : ""}
      ${step.concept ? `<div class="concept">${step.concept}</div>` : ""}
      ${extra}
      ${step.keys ? `<div class="keys">${step.keys.map((k) => `<div><span>${k[0]}</span>${k[1]}</div>`).join("")}</div>` : ""}`;
}

/* Builds a Grid from a compact step spec: { rows, cols, data, widths, locked, fmt: {addr: fmt}, cur: [addrs], start }. */
function stepGrid(api, host, s) {
    const g = api.grid(host, { rows: s.rows || 8, cols: s.cols || 6, data: { ...s.data }, widths: s.widths || {}, locked: s.locked || [], start: s.start || [1, 1] });
    Object.entries(s.fmt || {}).forEach(([a, f]) => (g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}), ...f }));
    (s.hdr || []).forEach((a) => (g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}), cls: "hdr" }));
    g.render();
    return g;
}

/* Generic screen that plays any registered lesson or a lesson type's demo.
   params: { type } plays that type's demo, { lesson } plays LESSONS[id]. */
function initPlay(el, p) {
    let lesson = null;
    if (p.lesson && LESSONS[p.lesson]) lesson = LESSONS[p.lesson];
    else {
        const t = LTYPES.find((x) => x.id === p.type) || LTYPES[0];
        if (t) lesson = { exit: "lessontypes", ...t.demo() };
    }
    if (!lesson) { el.innerHTML = `<div class="card" style="margin:24px">No lessons are loaded.</div>`; return; }
    PLAYER.run(el, typeof lesson === "function" ? lesson() : lesson, { exit: p.exit || lesson.exit, exitP: p.exitP });
}
screen({ id: "play", label: "Lesson player", group: "Lessons-old", icon: "play", focus: true, parent: "map", init: initPlay });
