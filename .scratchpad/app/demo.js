/* Demo app: the simple playground without the explorer bar, with browser history,
   progress saved in this browser, and a small panel for switching sample progress,
   exercise layout, keyboard and theme. */

const DEMO_KEY = "cellwise-demo-v1";
const DEMO = (() => {
    const base = { done: JSON.parse(JSON.stringify(SP.done)), opened: SP.opened.slice() };
    const read = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || {}; } catch (e) { return {}; } };
    const st = { persona: "midway", layout: "b", panel: true, ...read() };
    const save = () => { try { localStorage.setItem(DEMO_KEY, JSON.stringify({ ...st, done: SP.done, opened: SP.opened })); } catch (e) { /* private window */ } };
    const setProgress = (done, opened) => {
        Object.keys(SP.done).forEach((k) => delete SP.done[k]);
        Object.assign(SP.done, done);
        SP.opened.splice(0, SP.opened.length, ...opened);
    };
    const personas = {
        fresh: { label: "Just signed up", note: "No badges yet", make: () => [{}, []] },
        midway: { label: "A few weeks in", note: "Jordan's sample progress", make: () => [JSON.parse(JSON.stringify(base.done)), base.opened.slice()] },
        most: {
            label: "Nearly finished", note: "All but a handful",
            make: () => {
                const d = {};
                SP.exercises.forEach((e, i) => { if (i % 13 !== 5) d[e.id] = base.done[e.id] || { when: "Earlier", date: "12 Nov", hints: 0, order: 100 + i }; });
                return [d, SP.exercises.filter((e) => !d[e.id]).slice(0, 2).map((e) => e.id)];
            },
        },
    };
    if (st.done) setProgress(st.done, st.opened || []);
    return { st, save, setProgress, personas };
})();

/* progress: wrap complete, and remember exercises you open */
(() => {
    const complete = SP.complete;
    SP.complete = (...a) => { const r = complete(...a); const i = SP.opened.indexOf(a[0]); if (i >= 0) SP.opened.splice(i, 1); DEMO.save(); return r; };
})();

/* the exercise screen follows the chosen layout */
function demoExercise(el, p) {
    const fn = { b: initExB, c: initExC, d: initExD, e: initExE }[DEMO.st.layout];
    if (!SP.isDone(p.id) && p.id && !SP.opened.includes(p.id)) { SP.opened.unshift(p.id); DEMO.save(); }
    return fn ? fn(el, p) : initExercise(el, p, { screen: "exercise" });
}

(() => { const ex = REG.find((r) => r.id === "exercise"); if (ex) ex.init = demoExercise; })();

/* history: every screen change is a browser history entry */
let demoPop = false;
const demoGo = go;
go = function (id, params = {}) {
    if (!demoPop) {
        const u = new URL(location);
        u.searchParams.set("screen", id);
        Object.keys(params).length ? u.searchParams.set("p", JSON.stringify(params)) : u.searchParams.delete("p");
        if (u.href !== location.href) history.pushState(null, "", u);
    }
    demoPop = false;
    demoGo(id, params);
    document.title = `${(REG.find((r) => r.id === id) || {}).label || "Cellwise"} · Cellwise demo`;
};
window.addEventListener("popstate", () => {
    const q = new URLSearchParams(location.search);
    let p = {};
    try { p = q.get("p") ? JSON.parse(q.get("p")) : {}; } catch (e) { p = {}; }
    demoPop = true;
    go(q.get("screen") || "explore", p);
});

function demoPanel() {
    const s = DEMO.st;
    const seg = (key, opts) => `<div class="dm-seg" data-k="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${s[key] === v || (key === "os" && document.body.dataset.os === v) || (key === "dir" && V.dir === v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
    const host = document.getElementById("dm") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "dm" }));
    host.className = s.panel ? "open" : "";
    host.innerHTML = `
      <button class="dm-pill" data-dm="toggle">${ic(s.panel ? "x" : "sliders-horizontal")}<span>Demo</span></button>
      <div class="dm-card" role="dialog" aria-label="Demo settings">
        <p class="dm-intro">A working demo with sample data. Everything you finish is saved in this browser.</p>
        <label>Sample progress</label>
        <div class="dm-personas">${Object.entries(DEMO.personas).map(([k, p]) => `<button data-persona="${k}" class="${s.persona === k ? "on" : ""}"><b>${p.label}</b><span>${p.note}</span></button>`).join("")}</div>
        <label>Exercise layout</label>
        ${seg("layout", [["a", "Current"], ["b", "Task above"], ["c", "Checklist"], ["d", "Note"], ["e", "Card"]])}
        <label>Keyboard</label>
        ${seg("os", [["mac", "Mac"], ["win", "Windows"]])}
        <label>Theme</label>
        ${seg("dir", [["analyst", "Analyst"], ["ledger", "Ledger"], ["treasury", "Treasury"], ["carbon", "Carbon"], ["annual", "Annual"]])}
        <div class="dm-row">
          <button class="dm-link" data-role="learner">${ic("graduation-cap")}Learner</button>
          <button class="dm-link" data-role="teacher">${ic("users")}Teacher</button>
          <a class="dm-link" href="../site/index.html">${ic("globe")}Website</a>
        </div>
        <button class="dm-reset" data-dm="reset">${ic("rotate-ccw")}Reset the demo</button>
      </div>`;
}

function demoBoot() {
    document.addEventListener("click", (e) => {
        const t = e.target.closest("#dm [data-dm], #dm [data-persona], #dm .dm-seg button");
        if (!t) return;
        const s = DEMO.st;
        if (t.dataset.dm === "toggle") s.panel = !s.panel;
        else if (t.dataset.dm === "reset") {
            try { localStorage.removeItem(DEMO_KEY); } catch (err) { /* ignore */ }
            Object.assign(s, { persona: "midway", layout: "b", panel: true });
            DEMO.setProgress(...DEMO.personas.midway.make());
            vApply({ ...VDEF }, false);
            document.body.dataset.os = /Mac/.test(navigator.platform) ? "mac" : "win";
            go("explore");
        } else if (t.dataset.persona) {
            s.persona = t.dataset.persona;
            DEMO.setProgress(...DEMO.personas[s.persona].make());
            go(state.screen === "exercise" ? "explore" : state.screen, state.screen === "exercise" ? {} : state.params);
        } else {
            const k = t.closest(".dm-seg").dataset.k, v = t.dataset.v;
            if (k === "layout") { s.layout = v; if (state.screen === "exercise") go("exercise", state.params); }
            else if (k === "os") { document.body.dataset.os = v; go(state.screen, state.params); }
            else if (k === "dir") vApply({ dir: v });
        }
        DEMO.save();
        demoPanel();
    });
    demoPanel();
    renderStats();
}
document.addEventListener("DOMContentLoaded", () => setTimeout(demoBoot, 0));
