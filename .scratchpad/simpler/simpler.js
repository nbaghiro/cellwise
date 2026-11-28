/* Simpler: units and badges only. Courses are filters on one Exercises screen, which shows the
   unit list and the selected unit side by side. Badges: one per exercise, one per finished unit. */

SP.earnedCount = () => Object.keys(SP.done).length + SP.units.filter(SP.unitDone).length;
SP.totalBadges = () => SP.exercises.length + SP.units.length;
// keep only the reference from the shared extra screens
for (const id of ["profile", "class", "assign", "landing", "pricing"]) { const i = REG.findIndex((s) => s.id === id); if (i >= 0) REG.splice(i, 1); }

function l2Rows(list, showUnit) {
    return list.map((e) => {
        const d = SP.done[e.id], u = LV.unitOf(e);
        return `<button class="l2-row ${d ? "done" : ""}" data-go="exercise" data-p='{"id":"${e.id}"}'>
          ${exBadge(e, 34)}
          <span class="l2-row-t"><b>${e.title}</b><span class="muted small">${showUnit ? `${u.name}. ` : ""}${e.desc}</span></span>
          <span class="l2-row-f small muted">${ic(LV.fmtIcon(e.format))}${LV.fmtLabel(e.format)}</span>
          <span class="mono small muted l2-row-m">${e.mins} min</span>
          <span class="l2-row-s small">${d ? `<span class="sp-earned">${ic("check")}${d.when}</span>` : `<span class="l2-go">${ic("play")}Start</span>`}</span>
        </button>`;
    }).join("");
}

function initL2Exercises(el, p) {
    let sel = p.n || SP.units.find((u) => !SP.unitDone(u) && SP.unitCount(u) > 0)?.n || 1;
    let course = "all", show = "all", q = "";
    el.innerHTML = `
    <div class="l2">
      <div class="l2-head">
        <div><h1>Exercises</h1><p class="muted">${SP.exercises.length} exercises in ${SP.units.length} units. Start anywhere. Each one you finish earns a badge, and finishing a whole unit earns the unit badge.</p></div>
        <label class="sp-search">${ic("search")}<input id="l2-q" placeholder="Search every exercise" autocomplete="off"><span class="kbd">/</span></label>
      </div>
      <div class="l2-filters">
        <div class="l2-chips" id="l2-course"><button data-c="all" class="on">All units</button>${SP.courses.map((c) => `<button data-c="${c.id}">${c.name}</button>`).join("")}</div>
        <div class="sp-seg" id="l2-show"><button data-v="all" class="on">All</button><button data-v="todo">Not done</button></div>
      </div>
      <div class="l2-body">
        <nav class="l2-units" id="l2-units" aria-label="Units"></nav>
        <section class="l2-detail" id="l2-detail"></section>
      </div>
    </div>`;
    const unitsEl = $("#l2-units", el), detail = $("#l2-detail", el);
    const visibleUnits = () => SP.units.filter((u) => course === "all" || SP.courses.find((c) => c.id === course).units.includes(u.n));
    const renderUnits = () => {
        const us = visibleUnits();
        if (!us.some((u) => u.n === sel)) sel = us[0].n;
        unitsEl.innerHTML = us.map((u) => {
            const k = SP.unitCount(u);
            return `<button class="l2-unit ${u.n === sel && !q ? "on" : ""}" data-n="${u.n}">${unitBadge(u, 30)}<span class="l2-unit-t"><b>${u.name}</b>${LV.dots(u, 8)}</span><span class="mono small muted">${k}/${u.exercises.length}</span></button>`;
        }).join("");
    };
    const renderDetail = () => {
        if (q) {
            const hits = SP.exercises.filter((e) => (e.title + " " + e.desc + " " + LV.unitOf(e).name).toLowerCase().includes(q) && (show === "all" || !SP.isDone(e.id)));
            detail.innerHTML = `<div class="l2-dh"><div><h2>${LV.plural(hits.length, "exercise")} match "${$("#l2-q", el).value}"</h2></div></div>
              <div class="l2-list">${hits.length ? l2Rows(hits, true) : `<p class="muted">Nothing matches. Try a function name like SUMIFS, or a topic like charts.</p>`}</div>`;
            return;
        }
        const u = SP.units[sel - 1], k = SP.unitCount(u), left = u.exercises.length - k;
        const list = u.exercises.filter((e) => show === "all" || !SP.isDone(e.id));
        detail.innerHTML = `
          <div class="l2-dh">${unitBadge(u, 60)}<div><div class="muted small mono">Unit ${u.n}</div><h2>${u.name}</h2><p class="muted">${u.blurb}</p></div>
            <div class="l2-dh-n"><b class="mono">${k}/${u.exercises.length}</b><span class="muted small">${left ? `${LV.plural(left, "exercise")} to the unit badge` : "Unit badge earned"}</span></div></div>
          <div class="l2-list">${list.length ? l2Rows(list, false) : `<p class="muted">Every exercise in this unit is done.</p>`}</div>`;
        setLoc(`${u.name.replace(/[^A-Za-z]/g, "")}!A1`, `=COUNTIF(badges, TRUE) ${k}`);
    };
    renderUnits(); renderDetail();
    unitsEl.onclick = (e) => { const b = e.target.closest("[data-n]"); if (!b) return; sel = +b.dataset.n; q = ""; $("#l2-q", el).value = ""; renderUnits(); renderDetail(); detail.scrollTop = 0; };
    $("#l2-course", el).onclick = (e) => { const b = e.target.closest("[data-c]"); if (!b) return; course = b.dataset.c; $$("#l2-course button", el).forEach((x) => x.classList.toggle("on", x === b)); renderUnits(); renderDetail(); };
    $("#l2-show", el).onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; show = b.dataset.v; $$("#l2-show button", el).forEach((x) => x.classList.toggle("on", x === b)); renderDetail(); };
    const qi = $("#l2-q", el);
    qi.oninput = () => { q = qi.value.trim().toLowerCase(); renderUnits(); renderDetail(); };
    const onKey = (e) => {
        if (!document.body.contains(el) || !el.classList.contains("on")) return document.removeEventListener("keydown", onKey);
        if (e.key === "/" && document.activeElement !== qi) { e.preventDefault(); qi.focus(); }
        if (e.key === "Escape" && document.activeElement === qi) { qi.value = ""; qi.oninput(); qi.blur(); }
        if (document.activeElement === qi || e.target.closest(".gbody")) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            const us = visibleUnits(), i = us.findIndex((u) => u.n === sel), j = Math.max(0, Math.min(us.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
            if (j !== i) { e.preventDefault(); sel = us[j].n; renderUnits(); renderDetail(); }
        }
    };
    document.addEventListener("keydown", onKey);
}

function initL2Badges(el) {
    const exN = Object.keys(SP.done).length, uN = SP.units.filter(SP.unitDone).length;
    let view = "all";
    el.innerHTML = `
    <div class="sp-page">
      <div class="sp-head"><div><h1>Badges</h1><p class="muted">One badge for every exercise you finish, and a unit badge when every exercise in a unit is done. Nothing expires.</p></div>
        <div class="sp-tally"><div><b class="mono">${exN}<span>/${SP.exercises.length}</span></b><span>Exercise badges</span></div><div><b class="mono">${uN}<span>/${SP.units.length}</span></b><span>Unit badges</span></div></div></div>
      <section><h2>Unit badges</h2>
        <div class="sp-bigrow">${SP.units.map((u) => `<button class="sp-bb" data-go="explore" data-p='{"n":${u.n}}'>${unitBadge(u, 60)}<b>${u.name}</b><span class="muted small mono">${SP.unitCount(u)}/${u.exercises.length}</span></button>`).join("")}</div></section>
      <section>
        <div class="sp-unitshead"><h2>Exercise badges</h2><div class="sp-seg" id="l2-bv"><button data-v="all" class="on">All</button><button data-v="earned">Earned</button><button data-v="missing">Not yet</button></div></div>
        <div id="l2-wall"></div>
      </section>
    </div>`;
    const wall = () => {
        $("#l2-wall", el).innerHTML = SP.units.map((u) => {
            const list = u.exercises.filter((e) => view === "all" || (view === "earned" ? SP.isDone(e.id) : !SP.isDone(e.id)));
            if (!list.length) return "";
            return `<div class="sp-wallunit"><div class="sp-wallh">${unitBadge(u, 24)}<b>${u.name}</b><span class="muted small mono">${SP.unitCount(u)}/${u.exercises.length}</span></div>
              <div class="sp-wallgrid">${list.map((e) => `<button class="sp-wb ${SP.isDone(e.id) ? "" : "off"}" data-go="exercise" data-p='{"id":"${e.id}"}'>${exBadge(e, 44)}<span>${e.title}</span></button>`).join("")}</div></div>`;
        }).join("");
    };
    wall();
    $("#l2-bv", el).onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; view = b.dataset.v; $$("#l2-bv button", el).forEach((x) => x.classList.toggle("on", x === b)); wall(); };
    setLoc("Badges!A1", `=SUM(${exN}, ${uN})`);
}

screen({ id: "explore", label: "Exercises", group: "Learn", icon: "list-checks", tab: "learner", order: 1, init: initL2Exercises });
screen({ id: "exercise", label: "Exercise", group: "Learn", icon: "play", focus: true, parent: "explore", init: (el, p) => lvExercise(el, p, { exit: (e) => ["explore", { n: e.unit }], unitBadge: true }) });
screen({ id: "badges", label: "Badges", group: "Learn", icon: "award", tab: "learner", order: 2, init: initL2Badges });
REG.sort((a, b) => ["explore", "exercise", "badges", "reference"].indexOf(a.id) - ["explore", "exercise", "badges", "reference"].indexOf(b.id));
document.addEventListener("DOMContentLoaded", () => lvVersions("simpler"));
