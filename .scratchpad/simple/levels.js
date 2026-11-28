/* Shared by the Simpler and Simplest playgrounds: version switch, small helpers and the
   exercise screen. Each level decides which badges count and where an exercise exits to. */

const LV = {
    fmtLabel: (id) => (LTYPES.find((t) => t.id === id) || {}).label || (id === "checkpoint" ? "Case" : id),
    fmtIcon: (id) => (LTYPES.find((t) => t.id === id) || {}).icon || "square",
    unitOf: (e) => SP.units[e.unit - 1],
    plural: (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`,
    dots(u, size = 14) {
        return `<span class="sp-dots">${u.exercises.map((e) => `<i class="${SP.isDone(e.id) ? "on" : ""}" style="--bc:${u.color};width:${size}px;height:${size}px" title="${e.title}"></i>`).join("")}</span>`;
    },
    lesson(e) {
        const u = SP.units[e.unit - 1];
        if (e.lesson && LESSONS[e.lesson]) return { ...LESSONS[e.lesson], title: e.title, where: `${u.name}, exercise ${e.n}` };
        const t = LTYPES.find((x) => x.id === e.format) || LTYPES.find((x) => x.id === "guided") || LTYPES[0];
        return { ...t.demo(), title: e.title, where: `${u.name}, exercise ${e.n}` };
    },
};

/* Version switch in the explorer bar: the four playgrounds side by side */
function lvVersions(current) {
    const v = [["playground", "Full"], ["simple", "Simple"], ["simpler", "Simpler"], ["simplest", "Simplest"]];
    const host = document.getElementById("x-ver");
    if (host) host.innerHTML = `<span>Version</span>` + v.map(([d, l]) => `<a href="../${d}/index.html" class="${d === current ? "on" : ""}">${l}</a>`).join("");
}

/* opts: { exit(e) -> [screen, params], unitBadge: bool } */
function lvExercise(el, p, opts) {
    const e = SP.byId[p.id] || SP.byId.w3e5;
    const u = LV.unitOf(e);
    const [exit, exitP] = opts.exit(e);
    PLAYER.run(el, LV.lesson(e), {
        exit, exitP,
        chip: `<span class="sp-chip">${exBadge({ ...e, id: SP.isDone(e.id) ? e.id : "_preview" }, 26)}<span>${SP.isDone(e.id) ? "Badge earned" : "Finish to earn this badge"}</span></span>`,
        onDone: ({ stats, secs, stage, foot, fb, button }) => {
            const res = SP.complete(e.id, stats.hints);
            const chip = $(".sp-chip", el);
            if (chip) chip.innerHTML = `${exBadge(e, 26)}<span>Badge earned</span>`;
            const k = SP.unitCount(u);
            const next = u.exercises.find((x) => !SP.isDone(x.id));
            const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
            stage.innerHTML = `<div class="sp-done enter">
              <div class="sp-done-badge">${badge("ex", { icon: e.icon, color: u.color, earned: true, size: 140, e })}</div>
              <div class="muted small mono">${res.fresh ? "Badge earned" : "Done again"}</div>
              <h2>${e.title}</h2>
              <p class="muted">${res.fresh ? "It's in your collection now." : "You already had this badge. Doing it again is good practice."}</p>
              <div class="sp-done-stats"><span><b class="mono">${time}</b> time</span><span><b class="mono">${stats.hints}</b> ${stats.hints === 1 ? "hint" : "hints"}</span><span><b class="mono">${k}/${u.exercises.length}</b> in ${u.name}</span></div>
              <div class="sp-done-row">${LV.dots(u, 20)}</div>
              ${opts.unitBadge && res.unit ? `<div class="sp-done-extra card">${unitBadge(u, 60)}<div><b>Unit badge earned: ${u.name}</b><div class="muted small">You finished every exercise in this unit.</div></div></div>` : ""}
            </div>`;
            if (res.fresh) setTimeout(() => burst($(".sp-done-badge", stage)), 120);
            foot.className = "lfoot good";
            fb.innerHTML = next ? `${ic("arrow-right")}<div><b>Next in ${u.name}: ${next.title}</b> <span>Or pick any other exercise.</span></div>` : `${ic("award")}<div><b>Every exercise in ${u.name} is done.</b></div>`;
            button.textContent = next ? "Next exercise" : "Back to exercises";
            button.onclick = () => (next ? go("exercise", { id: next.id }) : go(exit, exitP));
            renderStats();
        },
    });
}
