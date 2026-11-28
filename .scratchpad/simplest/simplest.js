/* Simplest: one page of exercises, grouped by unit. Each tile is the exercise's badge, so the
   page is also the collection. Finishing an exercise earns its badge; nothing else is counted. */

SP.earnedCount = () => Object.keys(SP.done).length;
SP.totalBadges = () => SP.exercises.length;
for (const id of ["reference", "profile", "class", "assign", "landing", "pricing"]) { const i = REG.findIndex((s) => s.id === id); if (i >= 0) REG.splice(i, 1); }

function initL3(el) {
    let show = "all", q = "";
    el.innerHTML = `
    <div class="l3">
      <div class="l3-head">
        <div><h1>Excel exercises</h1><p class="muted">Pick any exercise and do it in a real sheet. Finish it to collect its badge.</p></div>
        <div class="l3-count"><b class="mono" id="l3-n"></b><span class="muted small">badges collected</span></div>
      </div>
      <div class="l3-bar">
        <label class="sp-search">${ic("search")}<input id="l3-q" placeholder="Search exercises" autocomplete="off"><span class="kbd">/</span></label>
        <div class="sp-seg" id="l3-show"><button data-v="all" class="on">All</button><button data-v="todo">Not done</button><button data-v="done">Done</button></div>
      </div>
      <div id="l3-list"></div>
    </div>`;
    const render = () => {
        $("#l3-n", el).innerHTML = `${SP.earnedCount()}<span>/${SP.totalBadges()}</span>`;
        const html = SP.units.map((u) => {
            const list = u.exercises.filter((e) => (show === "all" || (show === "done" ? SP.isDone(e.id) : !SP.isDone(e.id))) && (!q || (e.title + " " + e.desc + " " + u.name).toLowerCase().includes(q)));
            if (!list.length) return "";
            return `<section class="l3-unit"><div class="l3-uh"><h2>${u.name}</h2><span class="mono small muted">${SP.unitCount(u)} of ${u.exercises.length}</span></div>
              <div class="l3-grid">${list.map((e) => {
                  const d = SP.done[e.id];
                  return `<button class="l3-tile ${d ? "done" : ""}" data-go="exercise" data-p='{"id":"${e.id}"}' title="${e.desc}">${exBadge(e, 46)}<b>${e.title}</b><span class="small ${d ? "l3-when" : "muted"}">${d ? `${ic("check")}${d.when}` : `${e.mins} min`}</span></button>`;
              }).join("")}</div></section>`;
        }).join("");
        $("#l3-list", el).innerHTML = html || `<p class="muted">Nothing matches. Try a function name like SUMIFS, or a topic like charts.</p>`;
    };
    render();
    $("#l3-show", el).onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; show = b.dataset.v; $$("#l3-show button", el).forEach((x) => x.classList.toggle("on", x === b)); render(); };
    const qi = $("#l3-q", el);
    qi.oninput = () => { q = qi.value.trim().toLowerCase(); render(); };
    const onKey = (e) => {
        if (!document.body.contains(el) || !el.classList.contains("on")) return document.removeEventListener("keydown", onKey);
        if (e.key === "/" && document.activeElement !== qi) { e.preventDefault(); qi.focus(); }
        if (e.key === "Escape" && document.activeElement === qi) { qi.value = ""; qi.oninput(); qi.blur(); }
    };
    document.addEventListener("keydown", onKey);
    setLoc("Exercises!A1", `=COUNTIF(badges, TRUE) ${SP.earnedCount()}`);
}

screen({ id: "explore", label: "Exercises", group: "Learn", icon: "list-checks", tab: "learner", order: 1, init: initL3 });
screen({ id: "exercise", label: "Exercise", group: "Learn", icon: "play", focus: true, parent: "explore", init: (el, p) => lvExercise(el, p, { exit: () => ["explore", {}], unitBadge: false }) });
document.addEventListener("DOMContentLoaded", () => lvVersions("simplest"));
