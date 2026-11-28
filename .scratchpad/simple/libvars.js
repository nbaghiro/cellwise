/* Library layout variations, to compare with the current Library screen.
   B: units as a sheet-like list, courses as filter chips.
   C: courses as sheet tabs, one course at a time.
   D: the library as a sheet: units by exercise cells, each cell a badge.
   E: one clear next step on top, then units; courses tucked into a menu. */

function lvSide(el, opts = {}) {
    const recent = SP.recent().slice(0, 6);
    const opened = SP.opened.map((id) => SP.byId[id]).filter((e) => !SP.isDone(e.id));
    return `<aside class="sp-libside">
        ${opts.search === false ? "" : `<label class="sp-search sp-side-search">${ic("search")}<input class="lv-q" placeholder="Search exercises" aria-label="Search exercises" autocomplete="off"><span class="kbd">/</span></label>`}
        ${opts.cont === false ? "" : `<div class="card sp-side-card"><h3>Continue</h3>${opened.map((e) => `<button class="sp-cont" data-go="exercise" data-p='{"id":"${e.id}"}'>${exBadge(e, 30)}<span class="sp-cont-t"><b>${e.title}</b><span class="muted small">${unitOf(e).name}, ${e.mins} min</span></span>${ic("play")}</button>`).join("")}</div>`}
        <button class="card sp-side-card sp-badgecard" data-go="badges"><h3>Your badges</h3><div><b class="mono">${SP.earnedCount()}</b><span class="muted small"> of ${SP.totalBadges()}</span></div><div class="sp-recent">${recent.map((e) => exBadge(e, 30)).join("")}</div><span class="muted small">Latest: ${recent[0].title}, ${recent[0].when.toLowerCase()}</span></button>
      </aside>`;
}
/* search box in the side column swaps the main content for results */
function lvSearch(el, main, render) {
    const q = $(".lv-q", el);
    if (!q) return;
    q.oninput = () => {
        const v = q.value.trim().toLowerCase();
        if (!v) return render();
        const hits = SP.exercises.filter((e) => (e.title + " " + e.desc + " " + unitOf(e).name).toLowerCase().includes(v));
        main.innerHTML = `<div class="lv-res-h"><h2>${plural(hits.length, "exercise")} match "${q.value}"</h2><button class="btn ghost sm" id="lv-clear">${ic("x")}Clear</button></div>` + (hits.length ? exTable(hits, true) : `<p class="muted">Nothing matches. Try a function name like SUMIFS, or a topic like charts.</p>`);
        $("#lv-clear", main).onclick = () => { q.value = ""; render(); };
    };
    const onKey = (e) => {
        if (!document.body.contains(el) || !el.classList.contains("on")) return document.removeEventListener("keydown", onKey);
        if (e.key === "/" && document.activeElement !== q) { e.preventDefault(); q.focus(); }
        if (e.key === "Escape" && document.activeElement === q) { q.value = ""; render(); q.blur(); }
    };
    document.addEventListener("keydown", onKey);
}

/* =================== B: units list, course chips =================== */
function initLibB(el) {
    let course = "all";
    el.innerHTML = `<div class="sp-page sp-libpage"><div class="sp-libmain lv-main" id="lv-main"></div>${lvSide(el)}</div>`;
    const main = $("#lv-main", el);
    const render = () => {
        const c = SP.courses.find((x) => x.id === course);
        const us = c ? SP.courseUnits(c) : SP.units;
        main.innerHTML = `
          <div class="lv-titlerow"><h1>Library</h1><span class="muted">${SP.exercises.length} exercises, all open</span></div>
          <div class="l2-chips lv-chips">${[["all", "All units"], ...SP.courses.map((x) => [x.id, x.name])].map(([id, n]) => `<button data-c="${id}" class="${id === course ? "on" : ""}">${n}</button>`).join("")}</div>
          ${c ? `<div class="lv-coursebar card">${courseBadge(c, 44)}<div><b>${c.name}</b><div class="muted small">${c.desc}</div></div><span class="mono">${SP.courseCount(c)}/${SP.courseTotal(c)}</span><span class="muted small">${SP.courseDone(c) ? "Course badge earned" : "Finish every unit below for the course badge"}</span></div>` : ""}
          <div class="lv-ulist">${us.map((u) => {
              const k = SP.unitCount(u);
              return `<button class="lv-urow" data-go="unit" data-p='{"n":${u.n}}'>
                ${unitBadge(u, 40)}
                <span class="lv-urow-t"><b>${u.name}</b><span class="muted small">${u.blurb}</span></span>
                <span class="lv-urow-d">${badgeRow(u, 12)}</span>
                <span class="mono lv-urow-n">${k}/${u.exercises.length}</span>
                ${ic("chevron-right")}
              </button>`;
          }).join("")}</div>`;
        $(".lv-chips", main).onclick = (e) => { const b = e.target.closest("[data-c]"); if (b) { course = b.dataset.c; render(); } };
    };
    render();
    lvSearch(el, main, render);
    setLoc("Library!A1", `=COUNTA(units) ${SP.units.length}`);
}

/* =================== C: courses as sheet tabs =================== */
function initLibC(el) {
    let tab = "all";
    el.innerHTML = `<div class="sp-page sp-libpage"><div class="sp-libmain lv-main" id="lv-main"></div>${lvSide(el)}</div>`;
    const main = $("#lv-main", el);
    const render = () => {
        const c = SP.courses.find((x) => x.id === tab);
        const us = c ? SP.courseUnits(c) : SP.units;
        main.innerHTML = `
          <h1>Library</h1>
          <div class="lv-tabs" role="tablist">${[["all", "All units", "layout-grid"], ...SP.courses.map((x) => [x.id, x.name, x.icon])].map(([id, n, icn]) => `<button role="tab" aria-selected="${id === tab}" data-t="${id}" class="${id === tab ? "on" : ""}">${ic(icn)}${n}</button>`).join("")}</div>
          <div class="lv-tabbody">
            <div class="lv-tabhead">${c ? courseBadge(c, 56) : `<span class="lv-allicon">${ic("library")}</span>`}
              <div><h2>${c ? c.name : "Every unit"}</h2><p class="muted">${c ? c.desc : `${SP.units.length} units and ${SP.exercises.length} exercises. Start anywhere.`}</p></div>
              <div class="lv-tabn"><b class="mono">${c ? `${SP.courseCount(c)}/${SP.courseTotal(c)}` : `${Object.keys(SP.done).length}/${SP.exercises.length}`}</b><span class="muted small">${c ? (SP.courseDone(c) ? "Course badge earned" : "for the course badge") : "exercise badges"}</span></div></div>
            <div class="sp-units">${us.map((u) => {
                const k = SP.unitCount(u);
                return `<button class="sp-unit" data-go="unit" data-p='{"n":${u.n}}'><div class="sp-unit-h">${unitBadge(u, 36)}<span class="mono muted small">Unit ${u.n}</span>${k === u.exercises.length ? `<span class="chip good">${ic("check")}Done</span>` : ""}</div><b>${u.name}</b><p>${u.blurb}</p>${badgeRow(u)}<div class="sp-unit-f"><span class="mono">${k}/${u.exercises.length}</span><span class="muted small">${u.exercises.reduce((s, e) => s + e.mins, 0)} min</span></div></button>`;
            }).join("")}</div>
          </div>`;
        $(".lv-tabs", main).onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) { tab = b.dataset.t; render(); } };
    };
    render();
    lvSearch(el, main, render);
    setLoc("Library!A1", `=COUNTA(courses) ${SP.courses.length}`);
}

/* =================== D: the library as a sheet =================== */
function initLibD(el) {
    const maxN = Math.max(...SP.units.map((u) => u.exercises.length));
    let course = "all";
    el.innerHTML = `<div class="sp-page lv-sheetpage">
      <div class="lv-titlerow"><h1>Library</h1><span class="muted">Each cell is an exercise. Filled cells are badges you've earned. Click any cell to start.</span>
        <span class="lv-sp"></span><label class="sp-search lv-q-wrap">${ic("search")}<input class="lv-q" placeholder="Search exercises" autocomplete="off"><span class="kbd">/</span></label></div>
      <div class="l2-chips lv-chips">${[["all", "All units"], ...SP.courses.map((x) => [x.id, x.name])].map(([id, n]) => `<button data-c="${id}" class="${id === "all" ? "on" : ""}">${n}</button>`).join("")}</div>
      <div id="lv-main" class="lv-sheetwrap"></div>
      <div class="lv-foot muted small" id="lv-foot">Hover a cell to see the exercise.</div>
    </div>`;
    const main = $("#lv-main", el), foot = $("#lv-foot", el);
    const render = () => {
        const c = SP.courses.find((x) => x.id === course);
        main.innerHTML = `<table class="lv-sheet"><thead><tr><th class="lv-c0"></th><th class="lv-c1">Unit</th>${Array.from({ length: maxN }, (_, i) => `<th>${Engine.colName(i + 2)}</th>`).join("")}<th class="lv-cn">Done</th></tr></thead>
          <tbody>${SP.units.map((u, r) => {
              const inC = !c || c.units.includes(u.n);
              return `<tr class="${inC ? "" : "dim"}"><th class="lv-c0">${r + 1}</th><td class="lv-c1"><button data-go="unit" data-p='{"n":${u.n}}'>${unitBadge(u, 24)}<b>${u.name}</b></button></td>
                ${Array.from({ length: maxN }, (_, i) => { const e = u.exercises[i]; return e ? `<td class="lv-cell ${SP.isDone(e.id) ? "on" : ""}" data-go="exercise" data-p='{"id":"${e.id}"}' data-t="${e.title}, ${e.mins} min${SP.isDone(e.id) ? ", badge earned" : ""}">${exBadge(e, 30)}</td>` : `<td class="lv-cell empty"></td>`; }).join("")}
                <td class="lv-cn mono">${SP.unitCount(u)}/${u.exercises.length}</td></tr>`;
          }).join("")}</tbody></table>`;
        main.onmouseover = (e) => { const td = e.target.closest("[data-t]"); if (td) { foot.innerHTML = `<b>${td.dataset.t}</b>`; } };
        $(".lv-chips", el).onclick = (e) => { const b = e.target.closest("[data-c]"); if (!b) return; course = b.dataset.c; $$(".lv-chips button", el).forEach((x) => x.classList.toggle("on", x === b)); render(); };
    };
    render();
    lvSearch(el, main, render);
    setLoc("Library!A1", `=COUNTIF(B:M, "earned") ${Object.keys(SP.done).length}`);
}

/* =================== E: one next step, then units =================== */
function initLibE(el) {
    const next = SP.byId[SP.opened[0]];
    const u0 = unitOf(next);
    el.innerHTML = `<div class="sp-page sp-libpage"><div class="sp-libmain lv-main" id="lv-main"></div>${lvSide(el, { cont: false })}</div>`;
    const main = $("#lv-main", el);
    const render = () => {
        main.innerHTML = `
          <div class="lv-next card">
            ${exBadge(next, 72)}
            <div class="lv-next-t"><span class="muted small">Pick up where you left off</span><h2>${next.title}</h2><p class="muted">${next.desc} ${u0.name}, ${next.mins} min.</p></div>
            <button class="btn primary big" data-go="exercise" data-p='{"id":"${next.id}"}'>${ic("play")}Continue</button>
          </div>
          <div class="lv-titlerow"><h2>All units</h2><span class="lv-sp"></span>
            <label class="lv-select">Course <select id="lv-course"><option value="all">Any course</option>${SP.courses.map((c) => `<option value="${c.id}">${c.name}</option>`).join("")}</select></label></div>
          <div class="sp-units" id="lv-units"></div>`;
        const units = () => {
            const v = $("#lv-course", main).value, c = SP.courses.find((x) => x.id === v);
            $("#lv-units", main).innerHTML = (c ? SP.courseUnits(c) : SP.units).map((u) => {
                const k = SP.unitCount(u);
                return `<button class="sp-unit" data-go="unit" data-p='{"n":${u.n}}'><div class="sp-unit-h">${unitBadge(u, 36)}<span class="mono muted small">${k}/${u.exercises.length}</span></div><b>${u.name}</b><p>${u.blurb}</p>${badgeRow(u)}</button>`;
            }).join("");
        };
        $("#lv-course", main).onchange = units;
        units();
    };
    render();
    lvSearch(el, main, render);
    setLoc("Library!A1", `=NEXT("${next.title}")`);
}

screen({ id: "lib-b", label: "B: Units list", group: "Library layouts", icon: "list", parent: "explore", init: initLibB });
screen({ id: "lib-c", label: "C: Course tabs", group: "Library layouts", icon: "panel-top", parent: "explore", init: initLibC });
screen({ id: "lib-d", label: "D: Library as a sheet", group: "Library layouts", icon: "grid-3x3", parent: "explore", init: initLibD });
screen({ id: "lib-e", label: "E: Next step first", group: "Library layouts", icon: "play", parent: "explore", init: initLibE });
