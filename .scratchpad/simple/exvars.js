/* Exercise page variations, to compare with the current exercise screen.
   All of them share three fixes: the footer says what the checker sees right now instead of a
   generic line, the cells to work in are marked, and live-checked steps drop the Check button.
   B: the task above the sheet, the sheet sized to its data, how-to beside it.
   C: every step of the exercise as a checklist on the left, the current one open.
   D: the task as a note pinned next to the cell you work in, the sheet full width.
   E: one centred card: task, sheet and keys in reading order. */

const EV = {
    live: (cur) => cur && cur.check && !cur.onCheck && !cur.noCheck,
    status(cur) {
        try { const r = cur.check(); return r && !r.ok ? r.msg : ""; } catch (e) { return ""; }
    },
    keys: (step) => (step.keys ? `<div class="ev-keys">${step.keys.map((k) => `<span>${k[1]}<em>${k[0]}</em></span>`).join("")}</div>` : ""),
    range(cells) {
        if (!cells || !cells.length) return "";
        return cells.length === 1 ? cells[0] : `${cells[0]}:${cells[cells.length - 1]}`;
    },
    /* outline the cells the step asks for, and keep them outlined through re-renders */
    target(api, step, isPassed) {
        const g = api.g;
        if (!g || !step.cells) return;
        const apply = () => step.cells.forEach((a) => {
            const p = Engine.parseAddr(a), td = g.cells[p.r + "," + p.c];
            if (td) td.classList.toggle("ev-target", !isPassed() && !g.marks[a]);
        });
        const base = g.render.bind(g);
        g.render = () => { base(); apply(); };
        apply();
    },
};

/* shared wiring: live footer, Check button only where a check is needed */
function evAfter(ctx, extra) {
    const { cur, api, fb, foot, goBtn, isPassed, step } = ctx;
    const live = EV.live(cur) && api.g;
    goBtn.hidden = !!live;
    EV.target(api, step, isPassed);
    const paint = () => {
        if (isPassed()) return;
        const msg = live ? EV.status(cur) : "";
        if (live && msg) { foot.className = "lfoot ev-live"; fb.innerHTML = `${ic("scan-eye")}<div>${msg}</div>`; }
        if (extra) extra(msg);
    };
    if (live) api.g.on((ev) => { if (ev.type === "change") setTimeout(paint, 0); });
    paint();
}
const evPass = ({ api }) => { const b = $(".pl-go", api.el); if (b) b.hidden = false; };

function evRun(el, p, variant, after, gridOpts) {
    initExercise(el, { id: p.id || "w3e5" }, {
        variant, screen: window.DEMO ? "exercise" : `ex-${variant}`, onPass: evPass, gridOpts,
        after: (ctx) => { ctx.body.dataset.ev = variant; after(ctx); },
    });
}
const evCompact = (o) => ({ ...o, pad: false, rows: (o.rows || 8) + 3, cols: (o.cols || 6) + 1, fill: false });
const evHead = (ctx, n) => `<div class="ev-step mono muted small">Step ${ctx.i + 1} of ${n}</div>`;

/* =================== B: task above the sheet =================== */
function initExB(el, p) {
    evRun(el, p, "b", (ctx) => {
        const { step, stage, body } = ctx, n = ctx.api.lesson.steps.length;
        body.dataset.layout = "ev";
        const head = document.createElement("div");
        head.className = "ev-b-head";
        head.innerHTML = `${evHead(ctx, n)}<h2>${step.title}</h2>${step.task ? `<p class="ev-task">${step.task}</p>` : ""}`;
        stage.prepend(head);
        const g = $(".grid-wrap", stage);
        if (g && (step.concept || step.keys)) {
            const row = document.createElement("div");
            row.className = "ev-b-row";
            g.before(row);
            row.appendChild(g);
            row.insertAdjacentHTML("beforeend", `<aside class="ev-b-how"><h3>${ic("book-open")}How to do it</h3>${step.concept ? `<p>${step.concept}</p>` : ""}${step.extra || ""}${EV.keys(step)}</aside>`);
        }
        evAfter(ctx);
    }, evCompact);
}

/* =================== C: steps as a checklist =================== */
function initExC(el, p) {
    evRun(el, p, "c", (ctx) => {
        const { coach, i, api } = ctx, steps = api.lesson.steps;
        coach.innerHTML = `<div class="ev-c-list">${steps.map((s, k) => {
            if (k !== i) return `<div class="ev-c-item ${k < i ? "done" : "todo"}"><span class="ev-c-n">${k < i ? ic("check") : k + 1}</span><span>${s.title}</span></div>`;
            return `<div class="ev-c-item now"><span class="ev-c-n">${k + 1}</span><div class="ev-c-body"><b>${s.title}</b>${s.task ? `<p class="ev-task">${s.task}</p>` : ""}
              ${s.concept ? `<details class="ev-c-how" open><summary>How to do it</summary><p>${s.concept}</p>${s.extra || ""}</details>` : ""}${EV.keys(s)}
              <div class="ev-c-status" hidden></div></div></div>`;
        }).join("")}</div>`;
        evAfter(ctx, (msg) => {
            const st = $(".ev-c-status", coach);
            if (!st) return;
            st.hidden = !msg;
            st.innerHTML = msg ? `${ic("scan-eye")}<div>${msg}</div>` : "";
        });
    });
}

/* =================== D: a note pinned to the cell =================== */
function initExD(el, p) {
    evRun(el, p, "d", (ctx) => {
        const { step, stage, body, api } = ctx, n = api.lesson.steps.length;
        body.dataset.layout = "ev";
        const g = api.g;
        const note = document.createElement("div");
        note.className = "ev-note";
        note.innerHTML = `<div class="ev-note-h">${evHead(ctx, n)}<button class="ev-note-x" aria-label="Fold the note">${ic("minus")}</button></div>
          <b>${step.title}</b>${step.task ? `<p>${step.task}</p>` : ""}
          ${step.concept ? `<details><summary>How to do it</summary><p>${step.concept}</p>${EV.keys(step)}</details>` : ""}`;
        const cells = step.cells && g ? step.cells : null;
        if (!cells) { note.classList.add("ev-note-top"); stage.prepend(note); evAfter(ctx); return; }
        $(".gbody", g.host).appendChild(note);
        const place = () => {
            const a = Engine.parseAddr(cells[0]), td = g.cells[a.r + "," + a.c];
            if (!td || !note.isConnected) return;
            const gb = $(".gbody", g.host).getBoundingClientRect(), r = td.getBoundingClientRect();
            note.style.left = r.right - gb.left + 12 + "px";
            note.style.top = Math.max(4, r.top - gb.top - 6) + "px";
        };
        $(".ev-note-x", note).onclick = (e) => { e.stopPropagation(); note.classList.toggle("folded"); };
        note.addEventListener("mousedown", (e) => e.stopPropagation());
        requestAnimationFrame(place);
        setTimeout(() => { g.render(); place(); }, 120);
        evAfter(ctx);
    });
}

/* =================== E: one centred card =================== */
function initExE(el, p) {
    evRun(el, p, "e", (ctx) => {
        const { step, stage, body, api } = ctx, n = api.lesson.steps.length;
        body.dataset.layout = "ev";
        const card = document.createElement("div");
        card.className = "ev-e-card";
        card.innerHTML = `<div class="ev-e-head">${evHead(ctx, n)}<h2>${step.title}</h2>${step.task ? `<p class="ev-task">${step.task}</p>` : ""}</div>`;
        while (stage.firstChild) card.appendChild(stage.firstChild);
        if (step.concept || step.keys) card.insertAdjacentHTML("beforeend", `<div class="ev-e-foot">${EV.keys(step)}${step.concept ? `<details><summary>${ic("book-open")}How to do it</summary><p>${step.concept}</p>${step.extra || ""}</details>` : ""}</div>`);
        stage.appendChild(card);
        evAfter(ctx);
    }, evCompact);
}

screen({ id: "ex-a", label: "A: Current", group: "Exercise layouts", icon: "columns-2", focus: true, parent: "explore", init: (el, p) => initExercise(el, { id: p.id || "w3e5" }, { screen: "ex-a" }) });
screen({ id: "ex-b", label: "B: Task above the sheet", group: "Exercise layouts", icon: "panel-top", focus: true, parent: "explore", init: initExB });
screen({ id: "ex-c", label: "C: Steps checklist", group: "Exercise layouts", icon: "list-checks", focus: true, parent: "explore", init: initExC });
screen({ id: "ex-d", label: "D: Note on the cell", group: "Exercise layouts", icon: "sticky-note", focus: true, parent: "explore", init: initExD });
screen({ id: "ex-e", label: "E: Centred card", group: "Exercise layouts", icon: "square", focus: true, parent: "explore", init: initExE });
