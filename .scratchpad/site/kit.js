/* Shared by the site pages: small helpers, a live sheet task, and the switcher between directions.
   Needs ../simple/engine.js (Grid, Engine, fmtValue) and ../simple/data.js (SP, badge). */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ic = (n, cls = "") => `<iconify-icon icon="lucide:${n}" class="${cls}"></iconify-icon>`;
const isMac = () => /Mac/.test(navigator.platform);
const combo = (keys) => `<span class="combo">${keys.map((k) => `<span class="kbd">${k}</span>`).join('<span class="plus">+</span>')}</span>`;
document.body.dataset.os = isMac() ? "mac" : "win";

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

const KIT = {
    order: { A1: "Item", B1: "Price", C1: "Qty", D1: "Subtotal", A2: "Notebook", B2: 4.5, C2: 12, A3: "Pens", B3: 1.2, C3: 40, A4: "Stapler", B4: 8, C4: 3, A5: "Folders", B5: 2.75, C5: 20 },
    total: () => SP.exercises.length,
    mins: (u) => u.exercises.reduce((s, e) => s + e.mins, 0),
    plans: [
        { n: "Free", p: "$0", per: "", d: "The Excel starter course and the first exercise of every unit.", f: ["Grid basics and Formatting in full", "One exercise from every other unit", "Badges for everything you finish"] },
        { n: "Pro", p: "$9", per: "a month, billed yearly", d: "Every exercise in every unit. Try it free for 14 days.", f: ["All 11 units and 6 courses", "Every exercise format, including cases", "Mac and Windows shortcuts"], hi: true },
        { n: "Teams", p: "$12", per: "a person a month", d: "Pro for each person, plus tools for a class or team.", f: ["A class view of badges by unit", "Exercise sets with optional due dates", "Free for verified schools"] },
    ],
    faq: [
        ["Do I have to follow a course?", "No. Courses are suggested groups of units. You can open any exercise your plan includes, in any order."],
        ["How is my answer checked?", "Your formula is run again with different inputs. If the result follows the inputs, it passes, whichever correct method you used."],
        ["Does it work on Windows and Mac?", "Yes. Shortcuts and hints follow the keyboard you choose."],
        ["What happens to my badges if I stop paying?", "You keep every badge you've earned."],
    ],
    /* a compact live sheet; o: { rows, cols, data, widths, start, hdr, cur, bar, status } */
    grid(host, o) {
        const g = new Grid(host, { pad: false, fill: false, formulaBar: o.bar !== false, statusBar: !!o.status, ...o });
        (o.hdr || []).forEach((a) => (g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}), cls: "hdr" }));
        (o.cur || []).forEach((a) => (g.sheet.fmt[a] = { ...(g.sheet.fmt[a] || {}), num: "cur" }));
        g.render();
        return g;
    },
    /* the subtotal task: calls onStatus(msg, ok) on every edit */
    subtotal(g, onStatus) {
        const check = () => {
            const S = g.sheet, raw = String(S.get("D2") || "");
            if (!raw) return ["D2 is empty. Select it and type <code>=</code> to start a formula.", false];
            if (!raw.startsWith("=")) return ["That's a typed number. If the price changes it won't follow. Write a formula that reads B2 and C2.", false];
            const t = S.clone(); t.set("B2", 7);
            if (S.value("D2") === 54 && t.value("D2") === 84) return ["Right: $54.00. Change the price in B2 and D2 follows it.", true];
            return [`D2 shows ${fmtValue(S.value("D2"))}. Multiply the price in B2 by the quantity in C2.`, false];
        };
        let done = false;
        onStatus(...check());
        g.on((ev) => { if (ev.type !== "change" || done) return; const [m, ok] = check(); if (ok) { done = true; g.mark("D2", "ok"); } onStatus(m, ok); });
    },
};
