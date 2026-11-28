/* Simple playground shell: screen registry, navigation, role switch, deep links.
   Screen files call screen({...}); boot runs on DOMContentLoaded after every file has registered. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ic = (n, cls = "") => `<iconify-icon icon="lucide:${n}" class="${cls}"></iconify-icon>`;
const isMac = () => document.body.dataset.os === "mac";
const combo = (keys) => `<span class="combo">${keys.map((k) => `<span class="kbd">${k}</span>`).join('<span class="plus">+</span>')}</span>`;
const K = (win, mac) => combo(isMac() ? mac : win);
const keyStr = (s) => (s === "n/a" ? '<span class="muted small">Not on Mac</span>' : s.includes("+") ? combo(s.split("+").map((k) => (k === "" ? "+" : k))) : combo(s.split(" ")));
const MOD = () => (isMac() ? "Cmd" : "Ctrl");

const GROUPS = window.DEMO ? ["Learn", "Teach", "Site"] : ["Learn", "Library layouts", "Exercise layouts", "Teach", "Site", "Notes"];
const REG = [];
/* def: { id, label, group, icon, tab: "learner" | "teacher" | false, order, parent, focus, chrome, init(el, params) }
   Screens in groups outside GROUPS (for example the copied project and exam screens) are left out. */
function screen(def) { if (GROUPS.includes(def.group)) REG.push({ chrome: true, tab: false, ...def }); }

const state = { screen: "explore", params: {}, role: "learner" };

function setLoc(nb, tx) {
    $("#loc-nb").textContent = nb;
    $("#loc-tx").textContent = tx;
}

function burst(el) {
    const r = el.getBoundingClientRect();
    const cols = ["--ref1", "--ref2", "--ref3", "--ref4", "--ref5", "--hi"];
    for (let i = 0; i < 26; i++) {
        const d = document.createElement("i");
        d.className = "burst";
        const a = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 120;
        d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:var(${cols[i % cols.length]});--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist - 40}px`;
        document.body.appendChild(d);
        setTimeout(() => d.remove(), 950);
    }
}

function toast(html) {
    const t = document.createElement("div");
    t.className = "sp-toast";
    t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("out"), 2200);
    setTimeout(() => t.remove(), 2600);
}

function renderTabs() {
    const tabs = REG.filter((s) => s.tab === state.role).sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
    const cur = REG.find((r) => r.id === state.screen) || {};
    $("#tabs").innerHTML = `<div class="navbtns">${ic("chevron-left")}${ic("chevron-right")}</div>` + tabs.map((s) => `<button class="sheettab" data-s="${s.id}" title="${s.label}">${ic(s.icon)}<span>${s.label}</span></button>`).join("");
    $$("#tabs .sheettab").forEach((b) => b.classList.toggle("on", b.dataset.s === state.screen || b.dataset.s === cur.parent));
}

function renderStats() {
    $("#badge-n").textContent = `${SP.earnedCount()} badges`;
}

function go(id, params = {}) {
    const def = REG.find((s) => s.id === id);
    if (!def) return;
    state.screen = id;
    state.params = params;
    if (def.group === "Teach") state.role = "teacher";
    else if (def.group === "Learn") state.role = "learner";
    let el = $("#s-" + id);
    if (!el) {
        el = document.createElement("section");
        el.className = "screen";
        el.id = "s-" + id;
        $(".screens").appendChild(el);
    }
    $$(".screen").forEach((s) => s.classList.toggle("on", s === el));
    document.body.classList.toggle("focus", !!def.focus);
    document.body.classList.toggle("nochrome", def.chrome === false);
    document.body.classList.toggle("teacher", state.role === "teacher");
    setLoc(def.label.replace(/[^A-Za-z]/g, "") + "!A1", "");
    el.innerHTML = "";
    def.init(el, params);
    renderTabs();
    renderStats();
    $("#x-screen").value = id;
    $("#role-label").textContent = state.role === "teacher" ? "Teacher" : "Learner";
    $("#av").textContent = state.role === "teacher" ? "AR" : SP.me.initials;
    const u = new URL(location);
    u.searchParams.set("screen", id);
    Object.keys(params).length ? u.searchParams.set("p", JSON.stringify(params)) : u.searchParams.delete("p");
    history.replaceState(null, "", u);
    window.scrollTo({ top: 0 });
    const focusable = el.querySelector("[data-autofocus], .gbody");
    if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 30);
}

function setOS(o) {
    document.body.dataset.os = o;
    $$("#x-os button").forEach((b) => b.classList.toggle("on", b.dataset.o === o));
    const u = new URL(location); u.searchParams.set("os", o); history.replaceState(null, "", u);
    go(state.screen, state.params);
}

function boot() {
    const q = new URLSearchParams(location.search);
    document.body.classList.toggle("embed", q.has("embed"));
    const sel = $("#x-screen");
    sel.innerHTML = GROUPS.map((g) => {
        const items = REG.filter((s) => s.group === g);
        return items.length ? `<optgroup label="${g}">${items.map((s) => `<option value="${s.id}">${s.label}</option>`).join("")}</optgroup>` : "";
    }).join("");
    sel.onchange = () => go(sel.value);
    const step = (d) => { const i = REG.findIndex((s) => s.id === state.screen); go(REG[(i + d + REG.length) % REG.length].id); };
    $("#x-prev").onclick = () => step(-1);
    $("#x-next").onclick = () => step(1);
    $("#x-os").innerHTML = `<button data-o="mac">Mac</button><button data-o="win">Windows</button>`;
    document.addEventListener("click", (e) => {
        const menu = $("#avmenu");
        if (!e.target.closest("#avbtn, #avmenu")) menu.hidden = true;
        const b = e.target.closest("[data-s],[data-o],[data-go],[data-role]");
        if (!b) return;
        if (b.dataset.role) { menu.hidden = true; state.role = b.dataset.role; go(b.dataset.role === "teacher" ? "class" : "explore"); return; }
        if (b.dataset.go) { let p = {}; try { p = b.dataset.p ? JSON.parse(b.dataset.p) : {}; } catch (err) { p = {}; } go(b.dataset.go, p); }
        else if (b.dataset.s) go(b.dataset.s);
        else if (b.dataset.o) setOS(b.dataset.o);
    });
    $("#avbtn").onclick = () => ($("#avmenu").hidden = !$("#avmenu").hidden);
    document.body.dataset.os = q.get("os") || (/Mac/.test(navigator.platform) ? "mac" : "win");
    $$("#x-os button").forEach((b) => b.classList.toggle("on", b.dataset.o === document.body.dataset.os));
    let p = {};
    try { p = q.get("p") ? JSON.parse(q.get("p")) : {}; } catch (err) { p = {}; }
    const first = REG.find((s) => s.id === q.get("screen")) ? q.get("screen") : "explore";
    go(first, p);
}
document.addEventListener("DOMContentLoaded", boot);
