/* App shell: screen registry, navigation, themes, role switch, deep links.
   Screen files call screen({...}); boot runs on DOMContentLoaded after every file has registered. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ic = (n, cls = "") => `<iconify-icon icon="lucide:${n}" class="${cls}"></iconify-icon>`;
const isMac = () => document.body.dataset.os === "mac";
const combo = (keys) => `<span class="combo">${keys.map((k) => `<span class="kbd">${k}</span>`).join('<span class="plus">+</span>')}</span>`;
const K = (win, mac) => combo(isMac() ? mac : win);
const keyStr = (s) => (s === "n/a" ? '<span class="muted small">Not on Mac</span>' : s.includes("+") ? combo(s.split("+").map((k) => (k === "" ? "+" : k))) : combo(s.split(" ")));
const MOD = () => (isMac() ? "Cmd" : "Ctrl");

const GROUPS = ["Learn", "Practice", "Compete", "Me", "Teach", "Site"];
const REG = [];
/* def: { id, label, group, icon, tab: "learner" | "teacher" | false, order: tab position, parent: tab to highlight, focus: hide tabs, chrome: false hides the app frame, init(el, params) } */
function screen(def) { REG.push({ chrome: true, tab: false, ...def }); }

const DIRS = [
    { id: "ledger", label: "Ledger book", desc: "Bookkeeping paper with a red double margin, blue rules and typewriter figures.", fonts: "Source Serif 4, Public Sans, Courier Prime" },
    { id: "analyst", label: "Analyst", desc: "Dense and quiet for the finance track. Typed numbers in blue, formulas in black.", fonts: "Manrope, Roboto Mono" },
    { id: "mainframe", label: "Mainframe", desc: "Terminal blue with double rules and pixel headings.", fonts: "VT323, IBM Plex Mono" },
];

const state = { screen: "today", params: {}, role: "learner" };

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

function renderTabs() {
    const tabs = REG.filter((s) => s.tab === state.role).sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
    $("#tabs").innerHTML = `<div class="navbtns">${ic("chevron-left")}${ic("chevron-right")}</div>` + tabs.map((s) => `<button class="sheettab" data-s="${s.id}">${ic(s.icon)}${s.label}</button>`).join("");
    $$("#tabs .sheettab").forEach((b) => b.classList.toggle("on", b.dataset.s === state.screen || b.dataset.s === (REG.find((r) => r.id === state.screen) || {}).parent));
}

function go(id, params = {}) {
    const def = REG.find((s) => s.id === id);
    if (!def) return;
    state.screen = id;
    state.params = params;
    if (def.group === "Teach" && state.role !== "teacher") state.role = "teacher";
    else if (def.group !== "Teach" && def.group !== "Site" && state.role !== "learner") state.role = "learner";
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
    setLoc(def.label + "!A1", "");
    el.innerHTML = "";
    def.init(el, params);
    renderTabs();
    $("#x-screen").value = id;
    $("#role-label").textContent = state.role === "teacher" ? "Teacher" : "Learner";
    document.body.classList.toggle("teacher", state.role === "teacher");
    $("#av").textContent = state.role === "teacher" ? "AR" : DATA.user.initials;
    const u = new URL(location);
    u.searchParams.set("screen", id);
    Object.keys(params).length ? u.searchParams.set("p", JSON.stringify(params)) : u.searchParams.delete("p");
    history.replaceState(null, "", u);
    window.scrollTo({ top: 0 });
    const focusable = el.querySelector("[data-autofocus], #mapgrid, .gbody");
    if (focusable && id !== "system") setTimeout(() => focusable.focus({ preventScroll: true }), 30);
}
// kept for older call sites
const show = (id, params) => go(id, params);

function setDir(d) {
    document.body.dataset.dir = d;
    $$("#x-dir button").forEach((b) => b.classList.toggle("on", b.dataset.d === d));
    const u = new URL(location); u.searchParams.set("dir", d); history.replaceState(null, "", u);
    go(state.screen, state.params);
}
function setOS(o) {
    document.body.dataset.os = o;
    $$("#x-os button").forEach((b) => b.classList.toggle("on", b.dataset.o === o));
    const u = new URL(location); u.searchParams.set("os", o); history.replaceState(null, "", u);
    go(state.screen, state.params);
}

function boot() {
    const q = new URLSearchParams(location.search);
    const sel = $("#x-screen");
    sel.innerHTML = GROUPS.map((g) => {
        const items = REG.filter((s) => s.group === g);
        return items.length ? `<optgroup label="${g}">${items.map((s) => `<option value="${s.id}">${s.label}</option>`).join("")}</optgroup>` : "";
    }).join("");
    sel.onchange = () => go(sel.value);
    const step = (d) => { const i = REG.findIndex((s) => s.id === state.screen); go(REG[(i + d + REG.length) % REG.length].id); };
    $("#x-prev").onclick = () => step(-1);
    $("#x-next").onclick = () => step(1);
    $("#x-dir").insertAdjacentHTML("beforeend", DIRS.map((d) => `<button data-d="${d.id}">${d.label}</button>`).join(""));
    $("#x-os").insertAdjacentHTML("beforeend", `<button data-o="mac">Mac</button><button data-o="win">Windows</button>`);
    document.addEventListener("click", (e) => {
        const menu = $("#avmenu");
        if (!e.target.closest("#avbtn, #avmenu")) menu.hidden = true;
        if (!e.target.closest("#bellbtn, #bellmenu")) $("#bellmenu").hidden = true;
        const b = e.target.closest("[data-s],[data-d],[data-o],[data-go],[data-role]");
        if (!b) return;
        if (b.dataset.role) { menu.hidden = true; state.role = b.dataset.role; go(b.dataset.role === "teacher" ? "teach" : "today"); return; }
        if (b.dataset.go) { let p = {}; try { p = b.dataset.p ? JSON.parse(b.dataset.p) : {}; } catch (err) { p = {}; } go(b.dataset.go, p); }
        else if (b.dataset.s) go(b.dataset.s);
        else if (b.dataset.d) setDir(b.dataset.d);
        else if (b.dataset.o) setOS(b.dataset.o);
    });
    $("#avbtn").onclick = () => ($("#avmenu").hidden = !$("#avmenu").hidden);
    $("#bellbtn").onclick = () => ($("#bellmenu").hidden = !$("#bellmenu").hidden);
    $("#bellmenu").innerHTML = `<div class="menu-h">Notifications</div>` + DATA.notifications.map((n) => `<div class="menu-i">${ic(n.icon)}<span>${n.text}</span><span class="muted small">${n.time}</span></div>`).join("");
    $("#streak-n").textContent = DATA.user.streak;
    $("#xp-n").textContent = DATA.user.xpWeek.toLocaleString() + " XP";
    document.body.dataset.os = q.get("os") || (/Mac/.test(navigator.platform) ? "mac" : "win");
    $$("#x-os button").forEach((b) => b.classList.toggle("on", b.dataset.o === document.body.dataset.os));
    const dir = DIRS.some((d) => d.id === q.get("dir")) ? q.get("dir") : "ledger";
    document.body.dataset.dir = dir;
    $$("#x-dir button").forEach((b) => b.classList.toggle("on", b.dataset.d === dir));
    let p = {};
    try { p = q.get("p") ? JSON.parse(q.get("p")) : {}; } catch (err) { p = {}; }
    const first = REG.find((s) => s.id === q.get("screen")) ? q.get("screen") : "today";
    go(first, p);
}
document.addEventListener("DOMContentLoaded", boot);
