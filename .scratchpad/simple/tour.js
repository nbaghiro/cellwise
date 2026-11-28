/* Self-running tour of the app, used as the landing page preview.
   Runs when the page is opened with ?tour=1 (normally inside an iframe with ?embed=1).
   It drives the real screens: library, a unit, an exercise solved in the sheet, then badges.
   Each stage posts { cwTour: index } to the parent so the landing page can follow along. */

const TOUR = (() => {
    const EX = "w4e7", UNIT = 4, ANSWER = `=SUMIF(A2:A8,"North",C2:C8)`;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let cur, run = 0;

    const css = `
    .tour-cur { position: fixed; z-index: 99; left: 0; top: 0; width: 22px; height: 22px; pointer-events: none;
      transition: transform .8s cubic-bezier(.45,.05,.25,1); filter: drop-shadow(0 2px 3px rgba(0,0,0,.3)); }
    .tour-cur.fast { transition-duration: .45s; }
    .tour-cur i { position: absolute; left: -14px; top: -14px; width: 28px; height: 28px; border-radius: 50%; background: var(--primary); opacity: 0; }
    .tour-cur.click i { animation: tourClick .45s ease-out; }
    @keyframes tourClick { from { transform: scale(.3); opacity: .45; } to { transform: scale(1.4); opacity: 0; } }
    .tour-stamp { animation: tourStamp .7s cubic-bezier(.2,1.6,.4,1) both; }
    @keyframes tourStamp { 0% { transform: scale(2.2) rotate(-14deg); opacity: 0; } 60% { opacity: 1; } 100% { transform: none; } }
    body.touring, body.touring * { cursor: none !important; }`;

    function post(i) { try { parent.postMessage({ cwTour: i }, "*"); } catch (e) { /* not framed */ } }

    function mount() {
        // focusing inside an iframe scrolls the page around it, so the tour never scrolls on focus
        const focus = HTMLElement.prototype.focus;
        HTMLElement.prototype.focus = function (o) { focus.call(this, { ...o, preventScroll: true }); };
        const s = document.createElement("style");
        s.textContent = css;
        document.head.appendChild(s);
        cur = document.createElement("div");
        cur.className = "tour-cur";
        cur.innerHTML = `<i></i><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2l15 9.5-6.6 1.3 3.9 7.6-2.8 1.4-3.9-7.6L4 18.6z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
        document.body.appendChild(cur);
        document.body.classList.add("touring");
        place(innerWidth * 0.6, innerHeight * 0.7, true);
    }

    function place(x, y, instant) {
        if (instant) cur.style.transition = "none";
        cur.style.transform = `translate(${x}px, ${y}px)`;
        if (instant) { void cur.offsetWidth; cur.style.transition = ""; }
    }

    async function moveTo(el, dx = 0.5, dy = 0.5, ms = 850) {
        if (!el) return;
        const r = el.getBoundingClientRect();
        place(r.left + r.width * dx, r.top + r.height * dy);
        await sleep(ms);
    }

    async function click(el, dx, dy) {
        await moveTo(el, dx, dy);
        cur.classList.remove("click"); void cur.offsetWidth; cur.classList.add("click");
        await sleep(160);
        return el;
    }

    async function into(el) {
        if (!el) return;
        // scroll only this window; scrollIntoView would also scroll the page around the iframe
        const r = el.getBoundingClientRect();
        scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "smooth" });
        await sleep(700);
    }

    const grid = () => [...Grid.live].find((g) => g.host.isConnected && g.host.closest(".screen.on"));

    async function type(g, text) {
        g.startEdit("");
        for (const ch of text) {
            g.input.value += ch;
            g.input.dispatchEvent(new Event("input"));
            await sleep(ch === "=" ? 220 : 55 + Math.random() * 45);
        }
        await sleep(350);
        g.input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }

    async function loop(id) {
        // reset what the last loop earned so it can be earned again
        delete SP.done[EX];
        const reset = () => id !== run;

        post(0);
        go("explore");
        await sleep(900);
        const units = $("#sp-units");
        await into(units);
        await moveTo($('.sp-unit[data-p*="\\"n\\":2"]'), 0.4, 0.4);
        await moveTo($('.sp-unit[data-p*="\\"n\\":3"]'), 0.5, 0.45, 600);
        if (reset()) return;
        (await click($(`.sp-unit[data-p*='"n":${UNIT}']`), 0.3, 0.3)).click();

        post(1);
        await sleep(900);
        const startBtn = $(`.screen.on [data-go="exercise"][data-p*='${EX}']`);
        await into(startBtn);
        await moveTo($(`.screen.on tr:has([data-p*='w4e6'])`) || startBtn, 0.3, 0.5, 600);
        if (reset()) return;
        (await click(startBtn)).click();

        post(2);
        await sleep(1100);
        const g = grid();
        if (!g) return;
        const td = g.cells["1,4"];
        await click(td);
        td.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        await sleep(300);
        await type(g, ANSWER);
        await sleep(500);
        const foot = $(".screen.on .lfoot");
        if (foot && !foot.classList.contains("good")) {
            const btn = $(".screen.on .pl-go");
            (await click(btn)).click();
        }
        await sleep(2400);
        if (reset()) return;

        post(3);
        SP.complete(EX, 0);
        go("badges");
        await sleep(200);
        const fresh = $(`.sp-rb[data-p*='${EX}']`);
        if (fresh) {
            const b = fresh.querySelector("svg") || fresh;
            b.classList.add("tour-stamp");
            await sleep(600);
            burst(b);
            await moveTo(fresh, 0.5, 0.35, 900);
        }
        await sleep(1400);
        await into($(".sp-bigrow"));
        await moveTo($(`.sp-bb[data-p*='"n":${UNIT}']`), 0.5, 0.4, 1200);
        await sleep(900);
    }

    async function start() {
        mount();
        const id = ++run;
        while (id === run) {
            await loop(id);
            await sleep(400);
        }
    }

    return { start };
})();

document.addEventListener("DOMContentLoaded", () => {
    if (new URLSearchParams(location.search).get("tour") === "1") setTimeout(TOUR.start, 300);
});
