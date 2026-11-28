/* Gamification surfaces: XP, streak, quests, achievements, league week close, moments,
   notifications, share cards and friends. Classes are prefixed gm-. */

const GM = {
    head(loc, title, text, side = "") {
        return `<div class="gm-head"><div><div class="muted small mono">${loc}</div><h1>${title}</h1>${text ? `<p class="muted">${text}</p>` : ""}</div>${side}</div>`;
    },
    week: [["Fri", 210], ["Sat", 160], ["Sun", 240], ["Mon", 180], ["Tue", 190], ["Wed", 230], ["Thu", DATA.user.xpToday]],
    sources: [
        ["Lesson", "20 to 40", "Set by length. A 6-minute lesson is 30."],
        ["No wrong checks", "+10", "Every step passed on its first check."],
        ["No hints", "+5", "Hints are free to use. This rewards not needing them."],
        ["Review session", "10 + 1 per card", "Up to 20. Cards come from lessons you've finished."],
        ["Practice set", "15", "Five generated problems on a weak skill."],
        ["Shortcut run", "15", "+5 for a personal best."],
        ["Daily formula", "10", "+5 if your formula is shorter than the median."],
        ["Case level", "20 each", "Up to 100 for a five-level case, once per case."],
        ["Checkpoint", "50", "The mixed test at the end of a world."],
        ["Mock exam", "60", "MO-200 practice exam, once a day."],
        ["Replaying a finished lesson", "5", "Counts three times a day, then 0. Use review instead."],
    ],
    tiers: () => DATA.leagueTiers,
    friends: [
        { name: "Priya Hart", ini: "PH", c: 1, streak: 58, xp: 1880, tier: "Currency", last: "12 min ago" },
        { name: "Tom Pereira", ini: "TP", c: 2, streak: 12, xp: 1610, tier: "Currency", last: "1 h ago" },
        { name: "Mei Lin", ini: "ML", c: 3, streak: 31, xp: 940, tier: "Accounting", last: "Today" },
        { name: "Sam Ortiz", ini: "SO", c: 4, streak: 0, xp: 120, tier: "Number", last: "4 days ago" },
        { name: "Kemi Adeyemi", ini: "KA", c: 5, streak: 7, xp: 655, tier: "Number", last: "Yesterday" },
        { name: "Dev Patel", ini: "DP", c: 6, streak: 102, xp: 2210, tier: "Scientific", last: "Today" },
    ],
    av(f) { return `<span class="gm-av" style="--c:var(--ref${f.c})">${f.ini}</span>`; },
    onKey(el, fn) {
        const h = (e) => {
            if (!document.body.contains(el) || !el.classList.contains("on")) { document.removeEventListener("keydown", h, true); return; }
            fn(e);
        };
        document.addEventListener("keydown", h, true);
    },
};

/* =================== XP =================== */
function initXP(el) {
    const U = DATA.user;
    const lessons = DATA.worlds.flatMap((w) => w.lessons.slice(0, 6).map((l) => ({ w: w.name, t: l.t, xp: l.xp, mins: l.mins })));
    const max = Math.max(...GM.week.map((d) => d[1]), U.dailyGoal);
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("XP!A1", "How XP works", "XP measures practice, not talent. You earn it for finishing things and for getting them right first time. It fills your daily goal and decides your league place. Skill ratings are kept separately, so XP never stands in for what you know.")}
      <div class="gm-split">
        <div class="gm-col">
          <div class="card gm-flush"><table class="gm-table">
            <thead><tr><th>Activity</th><th class="r">XP</th><th>Notes</th></tr></thead>
            <tbody>${GM.sources.map((s) => `<tr><td><b>${s[0]}</b></td><td class="r mono">${s[1]}</td><td class="muted">${s[2]}</td></tr>`).join("")}</tbody>
          </table></div>
          <div class="card">
            <h3>Try the numbers</h3>
            <p class="muted small gm-tight">Pick a lesson and how it went. This uses the same rule the lesson player uses.</p>
            <div class="gm-calc">
              <label class="gm-field"><span>Lesson</span><select id="gm-lsn" class="gm-select">${lessons.map((l, i) => `<option value="${i}" ${l.t === "Lock it with $" ? "selected" : ""}>${l.w}: ${l.t} (${l.xp} XP)</option>`).join("")}</select></label>
              <label class="gm-check"><input type="checkbox" id="gm-miss"> At least one wrong check</label>
              <label class="gm-check"><input type="checkbox" id="gm-hint"> Used a hint</label>
              <label class="gm-check"><input type="checkbox" id="gm-assign"> It was a class assignment</label>
            </div>
            <div id="gm-calc-out"></div>
          </div>
        </div>
        <aside class="gm-col">
          <div class="card">
            <h3>Daily goal</h3>
            <p class="muted small gm-tight">The goal is a minimum, not a target to beat. Change it any time; it never affects your streak.</p>
            <div class="gm-goals" id="gm-goals">${XP_RULES.goals.map((g) => `<button class="gm-goal ${g.xp === U.dailyGoal ? "on" : ""}" data-xp="${g.xp}"><b class="mono">${g.xp} XP</b><span>${g.label}</span><span class="muted small">${g.note}</span></button>`).join("")}</div>
            <div class="gm-goalnote small" id="gm-goalnote"></div>
          </div>
          <div class="card">
            <div class="gm-cardhead"><h3>Last 7 days</h3><span class="mono small muted">${GM.week.reduce((s, d) => s + d[1], 0).toLocaleString()} XP</span></div>
            <div class="gm-bars" id="gm-bars">${GM.week.map((d) => `<div class="gm-bar ${d[0] === "Thu" ? "today" : ""}" title="${d[0]}: ${d[1]} XP"><span class="mono">${d[1]}</span><i style="height:${(d[1] / max) * 100}%"></i><b>${d[0]}</b></div>`).join("")}<div class="gm-goalline" id="gm-goalline" style="bottom:calc(${(U.dailyGoal / max) * 100}% * 0.78 + 22px)"><span id="gm-goalline-l">Goal ${U.dailyGoal}</span></div></div>
          </div>
          <div class="card"><h3>Where XP shows up</h3>
            <ul class="gm-list small"><li>The status bar sums today's XP, like Excel sums a selection.</li><li>Your league table ranks XP earned this week.</li><li>Your profile shows a total, which is never reset.</li></ul></div>
        </aside>
      </div>
    </div>`;
    const out = $("#gm-calc-out", el);
    const calc = () => {
        const l = lessons[+$("#gm-lsn", el).value];
        const steps = Array.from({ length: Math.max(3, Math.round(l.mins / 1.5)) }, () => ({}));
        const res = lessonXP({ xp: l.xp, steps }, { misses: $("#gm-miss", el).checked ? 1 : 0, hints: $("#gm-hint", el).checked ? 1 : 0, bonus: [] });
        const goalAfter = Math.min(U.xpToday + res.total, 9999);
        out.innerHTML = `<table class="gm-xp">${res.rows.map((r) => `<tr><td>${r[0]}</td><td class="mono">+${r[1]}</td></tr>`).join("")}<tr class="tot"><td>Total</td><td class="mono">${res.total} XP</td></tr></table>
          <p class="small muted gm-tight">${$("#gm-assign", el).checked ? "Assignments earn the same XP as the lesson. Your teacher sees accuracy and time, not XP. " : ""}Today you'd go from ${U.xpToday} to ${goalAfter} XP${goalAfter >= U.dailyGoal ? ", which reaches your daily goal" : `, ${U.dailyGoal - goalAfter} short of your goal`}.</p>`;
    };
    $$("select, input", el).forEach((x) => x.addEventListener("change", calc));
    calc();
    const goalNote = (xp) => {
        const days = GM.week.filter((d) => d[1] >= xp).length;
        $("#gm-goalnote", el).innerHTML = `You'd have met <b>${xp} XP</b> on ${days} of the last 7 days.`;
        $("#gm-goalline", el).style.bottom = `calc(${(Math.min(xp, max) / max) * 100}% * 0.78 + 22px)`;
        $("#gm-goalline-l", el).textContent = "Goal " + xp;
        setLoc("XP!B2", `=GOAL(${U.xpToday}, ${xp})`);
    };
    $("#gm-goals", el).addEventListener("click", (e) => {
        const b = e.target.closest(".gm-goal");
        if (!b) return;
        $$(".gm-goal", el).forEach((x) => x.classList.toggle("on", x === b));
        goalNote(+b.dataset.xp);
    });
    goalNote(U.dailyGoal);
}

/* =================== STREAK =================== */
function initStreak(el) {
    const U = DATA.user;
    // November 2026 starts on a Sunday. Streak: 4 to 26 November, with a freeze on the 15th.
    const days = Array.from({ length: 30 }, (_, i) => {
        const d = i + 1;
        let s = d > 26 ? "future" : d === 3 ? "miss" : d === 15 ? "freeze" : "done";
        if (d === 26) s = "today";
        return { d, s };
    });
    const lead = 6; // Monday-first grid: Sunday 1 Nov sits in column 7
    const milestones = [[7, "Week one", true], [30, "Month of practice", false], [50, "Fifty days", false], [100, "Hundred days", false], [365, "A year", false]];
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("Streak!A1", "Your streak", "A day counts when you finish one thing: a lesson, a review, a run, a daily formula or a case level. It doesn't need to reach your daily goal.")}
      <div class="gm-streakhero card">
        <div class="gm-flame">${ic("flame")}<b class="mono">${U.streak}</b><span>days</span></div>
        <div class="gm-hstats">
          <div><b class="mono">${U.longestStreak}</b><span>Longest streak</span></div>
          <div><b class="mono">2 of 3</b><span>Freezes held</span></div>
          <div><b class="mono">7 days</b><span>To the 30-day badge</span></div>
          <div><b class="mono">11:59 pm</b><span>Today ends, your time</span></div>
        </div>
        <div class="gm-safe">${ic("circle-check")}<div><b>Today is counted.</b><span class="muted small">You finished a review at 8:14 am.</span></div></div>
      </div>
      <div class="gm-split">
        <div class="gm-col">
          <div class="card">
            <div class="gm-cardhead"><h3>November 2026</h3><span class="gm-legend small"><span><i class="done"></i>Practised</span><span><i class="freeze"></i>Freeze used</span><span><i class="miss"></i>Missed</span></span></div>
            <div class="gm-cal">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="gm-dow">${d}</div>`).join("")}${Array.from({ length: lead }, () => "<div></div>").join("")}${days.map((x) => `<div class="gm-day ${x.s}" title="${x.d} November">${x.d}${x.s === "freeze" ? ic("snowflake") : ""}</div>`).join("")}</div>
            <p class="small muted gm-tight">On 15 November you didn't practise and a freeze covered the day, so the streak carried on. On 3 November there was no freeze to use.</p>
          </div>
          <div class="card">
            <h3>What happens if you miss a day</h3>
            <div class="gm-sim" id="gm-sim">
              <button class="gm-seg on" data-sim="freeze">You have a freeze</button><button class="gm-seg" data-sim="repair">No freeze left</button><button class="gm-seg" data-sim="late">Repair window passed</button>
            </div>
            <div id="gm-simout" class="gm-simout"></div>
          </div>
        </div>
        <aside class="gm-col">
          <div class="card"><h3>Freezes</h3>
            <div class="gm-freezes">${[1, 1, 0].map((h) => `<span class="${h ? "on" : ""}">${ic("snowflake")}</span>`).join("")}</div>
            <p class="small muted gm-tight">A freeze is used automatically on a day you miss. You can hold three.</p>
            <ul class="gm-list small"><li>Finish the weekly quest: 1 freeze.</li><li>Pro includes 2 freezes on the 1st of each month.</li><li>Freezes can't be bought on their own.</li></ul>
          </div>
          <div class="card"><h3>Milestones</h3>
            <div class="gm-miles">${milestones.map((m) => `<div class="${m[2] ? "got" : U.streak < m[0] ? "" : "got"}"><span class="mono">${m[0]}</span><b>${m[1]}</b><span class="muted small">${m[2] ? "Earned 9 September" : `${m[0] - U.streak} days to go`}</span></div>`).join("")}</div>
          </div>
          <div class="card"><h3>Reminder</h3>
            <p class="small muted gm-tight">Sent only if you haven't practised that day. One a day at most.</p>
            <div class="gm-inline"><select class="gm-select" id="gm-rem">${["Off", "07:30", "12:00", "17:30", "19:00", "21:00"].map((t) => `<option ${t === "19:00" ? "selected" : ""}>${t}</option>`).join("")}</select><span class="small muted" id="gm-remnote"></span></div>
          </div>
          <div class="card"><h3>Time zones</h3><p class="small muted gm-tight">Days end at midnight on your device. If you travel, the day you land in can be shorter or longer; we never count a day twice or skip one because of it.</p></div>
        </aside>
      </div>
    </div>`;
    const sims = {
        freeze: `${ic("snowflake")}<div><b>A freeze covers the day.</b><p>Your streak carries on and the day shows a snowflake. You'll have 1 freeze left, and we'll tell you the next morning.</p></div>`,
        repair: `${ic("wrench")}<div><b>The streak pauses for 48 hours.</b><p>Finish two lessons or one checkpoint within two days and the missed day is repaired. Repair is earned through practice; it can't be bought.</p><button class="btn small" data-moment="lost">Show the screen</button></div>`,
        late: `${ic("rotate-ccw")}<div><b>The streak resets to 1 when you next practise.</b><p>Your longest streak stays on your profile, and XP, skills and badges are unaffected.</p></div>`,
    };
    const sim = (k) => { $("#gm-simout", el).innerHTML = sims[k]; $$("#gm-sim .gm-seg", el).forEach((b) => b.classList.toggle("on", b.dataset.sim === k)); };
    $("#gm-sim", el).addEventListener("click", (e) => { const b = e.target.closest("[data-sim]"); if (b) sim(b.dataset.sim); });
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-moment]"); if (b) gmMoment(b.dataset.moment); });
    sim("freeze");
    const rem = () => { const v = $("#gm-rem", el).value; $("#gm-remnote", el).textContent = v === "Off" ? "No reminders." : `Next: tomorrow at ${v}, if needed.`; };
    $("#gm-rem", el).onchange = rem;
    rem();
    setLoc("Streak!A1", `=STREAK(${U.streak})`);
}

/* =================== QUESTS =================== */
function initQuests(el) {
    const U = DATA.user;
    const daily = [
        { t: `Earn ${U.dailyGoal} XP`, p: U.xpToday, n: U.dailyGoal, icon: "sigma", go: "home" },
        { t: "Finish a lesson with no wrong checks", p: 0, n: 1, icon: "circle-check", go: "map" },
        { t: "Review 4 cards", p: 1, n: 4, icon: "repeat", go: "review" },
    ];
    const done = daily.filter((q) => q.p >= q.n).length;
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("Quests!A1", "Quests", "Small goals that point at useful practice. Daily quests reset at midnight, the weekly quest on Monday. Rewards are streak freezes and badges.", `<div class="gm-reset small muted">${ic("clock")} Daily quests reset in <b class="mono" id="gm-qcd">4h 21m</b></div>`)}
      <div class="gm-split">
        <div class="gm-col">
          <div class="card">
            <div class="gm-cardhead"><h3>Today</h3><span class="small muted">${done} of 3 done</span></div>
            <div class="gm-quests">${daily.map((q) => `<div class="gm-quest ${q.p >= q.n ? "done" : ""}"><span class="gm-qico">${ic(q.icon)}</span><div class="gm-qmain"><b>${q.t}</b><div class="databar"><i style="width:${Math.min(100, (q.p / q.n) * 100)}%"></i></div></div><span class="mono small">${Math.min(q.p, q.n)}/${q.n}</span><button class="btn small" data-go="${q.go}">${q.p >= q.n ? "Done" : "Start"}</button></div>`).join("")}</div>
            <p class="small muted gm-tight">Finish all three to count towards the weekly quest. Quests are picked from what you're learning, so they never ask for something locked.</p>
          </div>
          <div class="card gm-weekly">
            <div class="gm-cardhead"><h3>This week</h3><span class="chip">${ic("snowflake")} Reward: 1 streak freeze</span></div>
            <b class="gm-qbig">Finish your daily quests on 5 days</b>
            <div class="gm-weekdots">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => `<div class="${i < 3 ? "on" : i === 3 ? "today" : ""}"><i>${i < 3 ? ic("check") : ""}</i><span>${d}</span></div>`).join("")}</div>
            <p class="small muted gm-tight">3 of 5 so far. Any 5 days count, so a missed day doesn't end it.</p>
          </div>
          <div class="card gm-month">
            <div class="gm-monthart"><span class="mono">=XLOOKUP(</span><b>November</b></div>
            <div class="gm-monthmain">
              <div class="gm-cardhead"><h3>November challenge: Lookup month</h3><span class="chip">${ic("award")} Reward: Lookup month badge</span></div>
              <p class="muted small gm-tight">Finish 15 activities that use a lookup: lessons, practice sets, daily formulas or case levels.</p>
              <div class="gm-mprog"><div class="databar"><i style="width:${(9 / 15) * 100}%"></i></div><span class="mono small">9/15</span></div>
              <p class="small muted gm-tight">Four days left. 31% of learners who joined the challenge have finished it.</p>
            </div>
          </div>
        </div>
        <aside class="gm-col">
          <div class="card"><h3>Friend quest</h3>
            <div class="gm-fq">${GM.av(GM.friends[0])}<span class="gm-av" style="--c:var(--primary)">${U.initials}</span></div>
            <b>You and Priya: 600 XP together</b>
            <div class="gm-fqbar"><i style="width:${(260 / 600) * 100}%"></i><i class="b" style="width:${(170 / 600) * 100}%"></i></div>
            <div class="small muted gm-fqk"><span><i class="a"></i>Priya 260</span><span><i class="b"></i>You 170</span><span>170 to go</span></div>
            <p class="small muted gm-tight">Ends Sunday. Both of you get a freeze.</p>
            <button class="btn small" data-go="friends">${ic("users")}See friends</button>
          </div>
          <div class="card"><h3>Past challenges</h3>
            <div class="gm-past">${[["October", "Shortcut month", true], ["September", "Format month", true], ["August", "First steps", false]].map((p) => `<div class="${p[2] ? "got" : ""}"><span class="gm-pbadge">${ic(p[2] ? "award" : "circle-dashed")}</span><div><b>${p[1]}</b><span class="muted small">${p[0]}${p[2] ? ", earned" : ", before you joined"}</span></div></div>`).join("")}</div>
          </div>
          <div class="card"><h3>How quests are chosen</h3><ul class="gm-list small"><li>One quest follows your daily goal.</li><li>One asks for accuracy, never speed.</li><li>One sends you to review or a weak skill.</li></ul></div>
        </aside>
      </div>
    </div>`;
    setLoc("Quests!A1", `=COUNTIF(quests, "done")  ${done}`);
}

/* =================== ACHIEVEMENTS =================== */
const GM_BADGES = (() => {
    const g = (group, name, desc, icon, tiers, level, prog, rare) => ({ group, name, desc, icon, tiers, level, prog, rare });
    return [
        g("Streaks", "Streak", "Practise on consecutive days.", "flame", [7, 30, 100], 1, "23 of 30 days", [61, 18, 3]),
        g("Streaks", "Weekend regular", "Practise on 10 weekends.", "calendar-heart", [10], 0, "6 of 10 weekends", [22]),
        g("Formulas", "First formula", "Write a formula that recalculates when its inputs change.", "equal", [1], 1, "Earned 2 Sep", [94]),
        g("Formulas", "Lock smith", "Fix a sliding reference with F4 on the first try.", "lock", [1, 10, 50], 1, "1 of 10", [48, 14, 2]),
        g("Formulas", "Fill-down", "Fill a formula down 100 rows.", "arrow-down-to-line", [100, 1000], 1, "Earned 4 Sep", [57, 9]),
        g("Formulas", "No hints needed", "Finish lessons without a hint.", "lightbulb-off", [10, 50, 200], 2, "61 of 200", [40, 12, 1.4]),
        g("Speed", "Mouse-free", "Finish shortcut runs without clicking.", "mouse-pointer-2", [1, 10, 50], 2, "12 of 50", [35, 11, 2]),
        g("Speed", "Under a minute", "Shortcut run under 60, 45 and 40 seconds.", "timer", [60, 45, 40], 2, "Best 41.2 s", [29, 8, 1.1]),
        g("Competition", "Case runner", "Enter weekly cases.", "trophy", [1, 10, 25], 1, "6 of 10", [33, 7, 1]),
        g("Competition", "Top 1,000", "Finish a case in the top 1,000, 100 and 10.", "medal", [1000, 100, 10], 1, "Best rank 210", [12, 1.8, 0.1]),
        g("Competition", "Short and sweet", "Daily formula shorter than 90% of players.", "scissors", [1, 10], 1, "3 of 10", [19, 2.5]),
        g("Competition", "Promoted", "Move up a league.", "arrow-up", [1, 3, 5], 1, "Highest: Currency", [52, 15, 2]),
        g("Learning", "World finisher", "Finish every lesson in a world.", "map", [1, 5, 11], 1, "2 of 5 worlds", [41, 6, 0.4]),
        g("Learning", "Mastered", "Get lessons to mastered.", "badge-check", [10, 50], 1, "14 of 50", [26, 4]),
        g("Learning", "Certified practice", "Pass an MO-200 mock exam.", "graduation-cap", [1], 0, "Readiness 64%", [6]),
        g("Learning", "Lookup month", "November challenge.", "search", [1], 0, "9 of 15", [31]),
        g("Class", "On time", "Finish every assignment before its due date for a term.", "clock", [1], 0, "4 of 5 this term", [9]),
        g("Class", "Helped a classmate", "Your shared solution was marked helpful by a teacher.", "hand-helping", [1], 0, "Not started", [3]),
    ];
})();
function initAchievements(el) {
    let filter = "all", sel = 5;
    const groups = [...new Set(GM_BADGES.map((b) => b.group))];
    const earnedN = GM_BADGES.filter((b) => b.level > 0).length;
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("Badges!A1", "Badges", "Badges mark things you've done, and most have three tiers. Rarity shows the share of active learners who hold each tier.", `<div class="gm-seggrp" id="gm-bf"><button class="gm-seg on" data-f="all">All ${GM_BADGES.length}</button><button class="gm-seg" data-f="got">Earned ${earnedN}</button><button class="gm-seg" data-f="todo">Not yet</button></div>`)}
      <div class="gm-split">
        <div class="gm-col" id="gm-bgrid"></div>
        <aside class="gm-col"><div class="card gm-bdetail" id="gm-bdetail"></div></aside>
      </div>
    </div>`;
    const tierName = (b, i) => (b.tiers.length === 1 ? "" : ["Bronze", "Silver", "Gold"][i]);
    const renderGrid = () => {
        $("#gm-bgrid", el).innerHTML = groups.map((g) => {
            const items = GM_BADGES.map((b, i) => ({ b, i })).filter(({ b }) => b.group === g && (filter === "all" || (filter === "got" ? b.level > 0 : b.level < b.tiers.length)));
            if (!items.length) return "";
            return `<div><h3 class="gm-gh">${g}</h3><div class="gm-badges">${items.map(({ b, i }) => `<button class="gm-badge ${b.level ? "got" : ""} t${b.level} ${i === sel ? "sel" : ""}" data-i="${i}"><span class="gm-bico">${ic(b.icon)}</span><b>${b.name}</b><span class="gm-bdots">${b.tiers.map((_, k) => `<i class="${k < b.level ? "on" : ""}"></i>`).join("")}</span><span class="small muted">${b.prog}</span></button>`).join("")}</div></div>`;
        }).join("");
    };
    const renderDetail = () => {
        const b = GM_BADGES[sel];
        $("#gm-bdetail", el).innerHTML = `<div class="gm-bbig ${b.level ? "got" : ""} t${b.level}">${ic(b.icon)}</div>
          <h2>${b.name}</h2><p class="muted small">${b.desc}</p>
          <table class="gm-table gm-tiers"><thead><tr><th>Tier</th><th>Needs</th><th class="r">Learners</th></tr></thead><tbody>${b.tiers.map((t, k) => `<tr class="${k < b.level ? "got" : ""}"><td>${k < b.level ? ic("check") : ""} ${tierName(b, k) || "Badge"}</td><td class="mono">${t.toLocaleString()}</td><td class="r mono">${b.rare[k]}%</td></tr>`).join("")}</tbody></table>
          <div class="small muted">${b.level === b.tiers.length ? "You've earned every tier." : `Progress: ${b.prog}.`}</div>`;
        setLoc("Badges!" + Engine.addr(sel + 1, 1), `=BADGE("${b.name}", ${b.level})`);
    };
    el.addEventListener("click", (e) => {
        const b = e.target.closest(".gm-badge");
        if (b) { sel = +b.dataset.i; renderGrid(); renderDetail(); return; }
        const f = e.target.closest("[data-f]");
        if (f) { filter = f.dataset.f; $$("#gm-bf .gm-seg", el).forEach((x) => x.classList.toggle("on", x === f)); renderGrid(); }
    });
    renderGrid(); renderDetail();
}

/* =================== LEAGUE WEEK CLOSE =================== */
function initWeekend(el) {
    const tiers = GM.tiers();
    const cur = tiers.findIndex((t) => t.id === DATA.user.league);
    const L = DATA.league;
    const outcomes = {
        up: { me: 2, title: `You finished 3rd and move up to ${tiers[cur + 1].name}`, text: "Top 5 move up. Your new league starts Monday with 30 people who earned about as much XP as you this week.", icon: "arrow-up", next: cur + 1 },
        stay: { me: 14, title: `You finished 15th and stay in ${tiers[cur].name}`, text: "Places 6 to 25 stay. You'll start Monday in a new group of 30 at the same tier.", icon: "equal", next: cur },
        down: { me: 27, title: `You finished 28th and move to ${tiers[cur - 1].name} next week`, text: "It was a quieter week. Your XP, skills and streak are unchanged, and one good week brings you back.", icon: "arrow-down", next: cur - 1 },
    };
    let mode = "up";
    el.innerHTML = `<div class="gm-page" id="gm-wk"></div>`;
    const render = () => {
        const o = outcomes[mode];
        const rows = L.filter((p) => !p.me).map((p) => ({ ...p }));
        const above = rows[o.me - 1], below = rows[o.me];
        rows.splice(o.me, 0, { name: "You", xp: mode === "up" ? DATA.user.xpWeek : Math.round(((above ? above.xp : 0) + (below ? below.xp : 0)) / 2), me: true });
        const meIdx = rows.findIndex((r) => r.me);
        $("#gm-wk", el).innerHTML = `
          ${GM.head("Leagues!Week47", "Week 47 results", "", `<div class="gm-seggrp" id="gm-out"><span class="small muted">Preview outcome</span>${["up", "stay", "down"].map((k) => `<button class="gm-seg ${k === mode ? "on" : ""}" data-o="${k}">${{ up: "Promoted", stay: "Stayed", down: "Moved down" }[k]}</button>`).join("")}</div>`)}
          <div class="card gm-close gm-close-${mode}">
            <div class="gm-tierjump">
              <div class="gm-tierbig past">${ic(tiers[cur].icon)}<b>${tiers[cur].name}</b></div>
              <div class="gm-arrow">${ic(mode === "down" ? "arrow-left" : "arrow-right")}</div>
              <div class="gm-tierbig next ${mode}">${ic(tiers[o.next].icon)}<b>${tiers[o.next].name}</b></div>
            </div>
            <div class="gm-closetext"><h2>${o.title}</h2><p class="muted">${o.text}</p>
              <div class="gm-inline"><button class="btn primary" data-go="leagues">${ic("medal")}See next week's league</button><button class="btn" data-share>${ic("share-2")}Share result</button>${mode === "up" ? `<button class="btn ghost" id="gm-replay">${ic("rotate-ccw")}Replay</button>` : ""}</div></div>
          </div>
          <div class="gm-split">
            <div class="gm-col"><div class="card gm-flush"><table class="gm-table gm-final">
              <thead><tr><th class="r">#</th><th>Learner</th><th class="r">XP</th><th>Next week</th></tr></thead>
              <tbody>${rows.map((r, i) => { const z = i < 5 ? "up" : i >= rows.length - 5 ? "down" : "stay"; return `<tr class="gm-z${z} ${r.me ? "me" : ""}"><td class="r mono">${i + 1}</td><td>${r.me ? "<b>You</b>" : r.name}</td><td class="r mono">${r.xp.toLocaleString()}</td><td class="small">${z === "up" ? `${ic("arrow-up")} ${tiers[cur + 1].name}` : z === "down" ? `${ic("arrow-down")} ${tiers[cur - 1].name}` : `<span class="muted">${tiers[cur].name}</span>`}</td></tr>`; }).join("")}</tbody></table></div></div>
            <aside class="gm-col">
              <div class="card"><h3>Your weeks</h3><div class="gm-hist">${[["W40", 1], ["W41", 1], ["W42", 2], ["W43", 2], ["W44", 1], ["W45", 2], ["W46", 2], ["W47", o.next]].map((w, i) => `<div><i style="height:${18 + w[1] * 16}px" class="${i === 7 ? "now" : ""}"></i><span>${w[0]}</span></div>`).join("")}</div><p class="small muted gm-tight">Bar height is the tier you played in.</p></div>
              <div class="card"><h3>Rules</h3><ul class="gm-list small"><li>30 people per league, matched by recent XP.</li><li>Top 5 move up, bottom 5 move down. General can't go down and Custom can't go up.</li><li>Anyone who earned 0 XP is removed from the table, not counted as last.</li><li>Leagues are optional. Turning them off keeps your XP and streak.</li></ul></div>
              <div class="card"><h3>Your place</h3><div class="gm-kv"><span>Rank</span><b class="mono">${meIdx + 1} of ${rows.length}</b><span>XP</span><b class="mono">${rows[meIdx].xp.toLocaleString()}</b><span>Ended</span><b class="mono">Sun 29 Nov, 11:59 pm</b></div></div>
            </aside>
          </div>`;
        setLoc("Leagues!Week47", `=RANK(you, week47)  ${meIdx + 1}`);
        if (mode === "up") setTimeout(() => { const t = $(".gm-tierbig.next", el); if (t) burst(t); }, 350);
    };
    el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-o]");
        if (b) { mode = b.dataset.o; render(); return; }
        if (e.target.closest("#gm-replay")) render();
        if (e.target.closest("[data-share]")) go("share");
    });
    render();
}

/* =================== MOMENTS =================== */
const GM_MOMENTS = [
    { id: "lesson", title: "Lesson complete", when: "End of every lesson.", rule: "Always. Short, and Continue is the default focus.", icon: "circle-check", party: true,
        body: () => `<div class="ring" style="--p:100;width:84px;height:84px" data-l="4/4"></div><h2>Lesson complete</h2><p>Lock it with $. All four steps on the first check.</p><div class="gm-mstats"><div><b class="mono">+45</b><span>XP</span></div><div><b class="mono">4:12</b><span>Time</span></div><div><b class="mono">0</b><span>Hints</span></div></div>`, cta: "Continue" },
    { id: "goal", title: "Daily goal reached", when: "The first time today's XP passes the goal.", rule: "Once a day, folded into the lesson-complete screen when they coincide.", icon: "target", party: true,
        body: () => `<div class="gm-mico good">${ic("target")}</div><h2>Daily goal reached</h2><p>50 XP today. Anything more is extra; there's no need to keep going.</p><div class="gm-mweek">${["M", "T", "W", "T", "F", "S", "S"].map((d, i) => `<span class="${i < 4 ? "on" : ""}">${d}</span>`).join("")}</div>`, cta: "Done for today" },
    { id: "milestone", title: "Streak milestone", when: "Days 7, 30, 50, 100 and 365.", rule: "Only on milestone days. Other days show the streak in the status bar.", icon: "flame", party: true,
        body: () => `<div class="gm-mflame">${ic("flame")}<b class="mono">30</b></div><h2>30 days in a row</h2><p>You've practised every day since 28 October. The Month of practice badge is yours.</p>`, cta: "Continue" },
    { id: "freeze", title: "Freeze used", when: "The morning after a missed day that a freeze covered.", rule: "Shown once, on the next visit. No guilt in the copy.", icon: "snowflake",
        body: () => `<div class="gm-mico ice">${ic("snowflake")}</div><h2>A freeze kept your streak</h2><p>You didn't practise yesterday, so one freeze was used. Your streak is 24 days and you have 1 freeze left.</p>`, cta: "Start today's lesson" },
    { id: "lost", title: "Streak paused, repair open", when: "A missed day with no freeze left.", rule: "48 hours to repair by practising. Never offered for money.", icon: "wrench",
        body: () => `<div class="gm-mico warm">${ic("wrench")}</div><h2>Your 23-day streak is paused</h2><p>You missed Tuesday and had no freeze. Finish two lessons by Thursday at midnight and the day is repaired.</p><div class="gm-repair"><span class="on">${ic("check")}</span><span></span><b class="small">1 of 2 lessons</b></div>`, cta: "Start a lesson", alt: "Let it reset" },
    { id: "skill", title: "Skill level raised", when: "A skill rating crosses a band: learning, solid, strong, expert.", rule: "One per session, the largest change only.", icon: "trending-up",
        body: () => `<div class="gm-mico good">${ic("trending-up")}</div><h2>Absolute references: solid</h2><p>Your rating went from 48 to 62 after first-try answers in two lessons.</p><div class="gm-mband"><span>Learning</span><span class="on">Solid</span><span>Strong</span><span>Expert</span></div>`, cta: "Continue" },
    { id: "badge", title: "Badge earned", when: "When a badge or a new tier is earned.", rule: "Queued after the lesson summary, never in the middle of a step.", icon: "award", party: true,
        body: () => `<div class="gm-bbig got t1">${ic("lock")}</div><h2>Lock smith</h2><p>You fixed a sliding reference with ${isMac() ? "Cmd+T" : "F4"} on the first try. 48% of learners have this badge.</p>`, cta: "Continue", alt: "See all badges" },
    { id: "pb", title: "Personal best", when: "A faster shortcut run or a shorter daily formula than before.", rule: "Compared with yourself only.", icon: "timer", party: true,
        body: () => `<div class="gm-mpb"><span class="muted mono">41.2 s</span>${ic("arrow-right")}<b class="mono">38.9 s</b></div><h2>New personal best</h2><p>Move like a pro, 12 tasks with no mouse. 2.3 seconds faster than your previous best.</p>`, cta: "Run it again", alt: "Done" },
    { id: "promo", title: "Promotion", when: "Sunday at midnight, when the week closes.", rule: "Shown on the first visit after the week closes.", icon: "arrow-up", party: true,
        body: () => `<div class="gm-mtier">${ic("dollar-sign")}${ic("arrow-right")}<span class="next">${ic("scale")}</span></div><h2>You move up to Accounting</h2><p>You finished 3rd of 30 in Currency. Your new league starts Monday.</p>`, cta: "See the league" },
    { id: "demote", title: "Moved down", when: "Sunday at midnight, bottom 5 only.", rule: "Plain and short. No red, no loss language.", icon: "arrow-down",
        body: () => `<div class="gm-mtier">${ic("dollar-sign")}${ic("arrow-right")}<span>${ic("hash")}</span></div><h2>Next week you're in Number</h2><p>It was a quieter week. Your XP, skills and streak haven't changed. The top 5 in Number move back up.</p>`, cta: "Continue", alt: "Turn off leagues" },
    { id: "cert", title: "Certificate earned", when: "A course or a mock exam is passed.", rule: "Full screen once, then it lives on your profile.", icon: "graduation-cap", party: true,
        body: () => `<div class="gm-mcert"><span class="small muted">Certificate of completion</span><b>Excel foundations</b><span>Jordan Lee</span><span class="mono small muted">ID CW-7F3K-21Q9, 26 November 2026</span></div><h2>Course complete</h2><p>Six worlds and a final checkpoint. Anyone with the link can check it's real.</p>`, cta: "View certificate", alt: "Share" },
];
function gmMoment(id) {
    const m = GM_MOMENTS.find((x) => x.id === id);
    if (!m) return;
    const prev = document.activeElement;
    const ov = document.createElement("div");
    ov.className = "gm-ov";
    ov.innerHTML = `<div class="gm-ovcard enter" role="dialog" aria-modal="true" aria-label="${m.title}">${m.body()}<div class="gm-ovbtns">${m.alt ? `<button class="btn" data-close>${m.alt}</button>` : ""}<button class="btn primary big" data-close>${m.cta}</button></div><div class="small muted gm-ovhint">Esc closes</div></div>`;
    document.body.appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener("keydown", k, true); if (prev) prev.focus({ preventScroll: true }); };
    const k = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener("keydown", k, true);
    ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest("[data-close]")) close(); });
    setTimeout(() => { $(".btn.primary", ov).focus(); if (m.party) burst($(".gm-ovcard", ov)); }, 60);
}
function initMoments(el) {
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("Moments!A1", "Moments", "Every celebration and state change, with when it appears and how often. Click one to see it. The rule we follow: one moment at a time, never in the middle of a step, and the main button always continues.")}
      <div class="gm-moments">${GM_MOMENTS.map((m) => `<button class="gm-mcard" data-m="${m.id}"><span class="gm-mcico ${m.party ? "party" : ""}">${ic(m.icon)}</span><b>${m.title}</b><span class="small"><span class="muted">When:</span> ${m.when}</span><span class="small"><span class="muted">Rule:</span> ${m.rule}</span><span class="gm-mshow small">${ic("play")}Show it</span></button>`).join("")}</div>
      <div class="card"><h3>Motion and sound</h3><p class="small muted gm-tight">Confetti in reference colours only on lesson complete, goal, milestone, badge, personal best, promotion and certificate. Reduced motion turns it into a single fade. Sound is off by default.</p></div>
    </div>`;
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-m]"); if (b) gmMoment(b.dataset.m); });
}

/* =================== NOTIFICATIONS =================== */
function initNotifs(el) {
    const items = [
        { g: "Today", icon: "flame", t: "Your streak is safe for today.", d: "You finished a review at 8:14 am.", time: "8:14 am", kind: "streak", unread: true },
        { g: "Today", icon: "trophy", t: "Case 14 closes Sunday.", d: "Harbour freight, 5 levels. You haven't entered yet.", time: "7:00 am", kind: "cases", unread: true, go: "cases" },
        { g: "Today", icon: "user-plus", t: "Priya Hart started following you.", d: "You both play in Currency league.", time: "6:41 am", kind: "social", go: "friends" },
        { g: "Yesterday", icon: "clipboard-list", t: "Dr. Reyes assigned Reading errors.", d: "Business Analytics 210, due Wednesday 2 December.", time: "4:30 pm", kind: "class", go: "assignments" },
        { g: "Yesterday", icon: "arrow-up", t: "You moved up to 3rd in Currency league.", d: "370 XP behind 2nd place.", time: "9:12 pm", kind: "league", go: "leagues" },
        { g: "Yesterday", icon: "award", t: "Badge earned: Lock smith.", d: "Fixed a sliding reference on the first try.", time: "9:05 pm", kind: "badge", go: "achievements" },
        { g: "Earlier", icon: "snowflake", t: "A freeze kept your streak.", d: "15 November. 2 freezes left.", time: "16 Nov", kind: "streak", go: "streak" },
        { g: "Earlier", icon: "repeat", t: "6 review cards are due.", d: "About two minutes.", time: "14 Nov", kind: "review", go: "review" },
    ];
    const kinds = [["all", "All"], ["class", "Class"], ["league", "Leagues"], ["cases", "Cases"], ["social", "Friends"], ["streak", "Streak"]];
    let f = "all";
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("Notifications!A1", "Notifications", "Everything we've told you, in one place. Below are the same messages as they arrive on your phone and by email.")}
      <div class="gm-split gm-split-wide">
        <div class="gm-col">
          <div class="gm-seggrp" id="gm-nf">${kinds.map((k) => `<button class="gm-seg ${k[0] === f ? "on" : ""}" data-k="${k[0]}">${k[1]}</button>`).join("")}<span class="sp"></span><button class="btn ghost small" id="gm-readall">${ic("check-check")}Mark all as read</button></div>
          <div class="card gm-flush" id="gm-nlist"></div>
          <div class="card"><h3>Our sending rules</h3><ul class="gm-list small">
            <li>At most one streak reminder a day, and only if you haven't practised.</li>
            <li>No reminder after you've reached your goal, and none between 10 pm and 7 am.</li>
            <li>If you ignore reminders for 7 days we stop sending them and tell you so.</li>
            <li>Class notices come from your teacher and follow your class settings.</li>
            <li>You can turn every type off in Settings.</li></ul>
            <button class="btn small" data-go="settings">${ic("settings")}Notification settings</button></div>
        </div>
        <aside class="gm-col">
          <h3 class="gm-gh">Push</h3>
          <div class="gm-phone"><div class="gm-lock"><span class="mono">19:00</span><span class="small">Thursday 26 November</span></div>
            ${[["flame", "Cellwise", "now", "Your 23-day streak", "One short lesson keeps it going. Lock it with $ takes about 6 minutes."], ["trophy", "Cellwise", "Sun 6:00 pm", "Case 14 closes tonight", "Harbour freight closes at midnight. 3,410 people have entered."], ["arrow-up", "Cellwise", "Sun 11:59 pm", "You move up to Accounting", "You finished 3rd of 30 in Currency."]].map((p) => `<div class="gm-push"><span class="gm-pico">${ic(p[0])}</span><div><div class="gm-pmeta"><b>${p[1]}</b><span>${p[2]}</span></div><b>${p[3]}</b><span>${p[4]}</span></div></div>`).join("")}
          </div>
          <h3 class="gm-gh">Email</h3>
          <div class="gm-mails" id="gm-mails">
            <div class="gm-seggrp">${[["weekly", "Weekly summary"], ["remind", "Streak reminder"], ["league", "League result"]].map((m, i) => `<button class="gm-seg ${i === 0 ? "on" : ""}" data-mail="${m[0]}">${m[1]}</button>`).join("")}</div>
            <div class="gm-mail" id="gm-mail"></div>
          </div>
        </aside>
      </div>
    </div>`;
    const mails = {
        weekly: { subj: "Your week: 1,240 XP and absolute references", body: `<p>Hi Jordan,</p><p>Here's your week in Cellwise.</p><table class="gm-mtable"><tr><td>XP</td><td class="mono">1,240</td></tr><tr><td>Lessons finished</td><td class="mono">9</td></tr><tr><td>First-try accuracy</td><td class="mono">91%</td></tr><tr><td>Streak</td><td class="mono">23 days</td></tr></table><p><b>Most improved:</b> absolute and mixed references, 48 to 62.</p><p><b>Due for review:</b> IF and logical tests, tables and structured references.</p><span class="gm-mbtn">Open review</span>` },
        remind: { subj: "Five minutes keeps your 23-day streak", body: `<p>Hi Jordan,</p><p>You haven't practised today yet. Your next lesson is <b>Mixed references</b>, about 5 minutes.</p><span class="gm-mbtn">Continue lesson</span><p class="gm-mfoot">This is the only reminder we'll send today. Change the time or turn it off in Settings.</p>` },
        league: { subj: "Week 47: you move up to Accounting", body: `<p>Hi Jordan,</p><p>You finished <b>3rd of 30</b> in Currency league with 1,240 XP. The top 5 move up, so next week you're in <b>Accounting</b>.</p><p>Your new league opens Monday at midnight.</p><span class="gm-mbtn">See your new league</span>` },
    };
    const renderMail = (k) => {
        const m = mails[k];
        $("#gm-mail", el).innerHTML = `<div class="gm-mhead"><div><span class="muted small">From</span> Cellwise &lt;hello@cellwise.app&gt;</div><div><span class="muted small">Subject</span> <b>${m.subj}</b></div></div><div class="gm-mbody"><div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</div>${m.body}<p class="gm-mfoot">You're getting this because email updates are on. Unsubscribe or change what we send.</p></div>`;
        $$("[data-mail]", el).forEach((b) => b.classList.toggle("on", b.dataset.mail === k));
    };
    const renderList = () => {
        const list = items.filter((n) => f === "all" || n.kind === f || (f === "streak" && n.kind === "review"));
        let g = "";
        $("#gm-nlist", el).innerHTML = list.length ? list.map((n) => { const head = n.g !== g ? `<div class="gm-ngroup">${(g = n.g)}</div>` : ""; return `${head}<div class="gm-nitem ${n.unread ? "unread" : ""} ${n.go ? "rowlink" : ""}" ${n.go ? `data-go="${n.go}"` : ""}><span class="gm-nico">${ic(n.icon)}</span><div><b>${n.t}</b><span class="muted small">${n.d}</span></div><span class="small muted mono">${n.time}</span></div>`; }).join("") : `<div class="gm-empty small muted">Nothing here yet.</div>`;
    };
    el.addEventListener("click", (e) => {
        const k = e.target.closest("[data-k]");
        if (k) { f = k.dataset.k; $$("#gm-nf .gm-seg", el).forEach((b) => b.classList.toggle("on", b === k)); renderList(); return; }
        const m = e.target.closest("[data-mail]");
        if (m) renderMail(m.dataset.mail);
        if (e.target.closest("#gm-readall")) { items.forEach((n) => (n.unread = false)); renderList(); }
    });
    renderList(); renderMail("weekly");
}

/* =================== SHARE =================== */
function initShare(el) {
    const d = DATA.daily[1];
    const c = DATA.cases.find((x) => x.n === 11);
    const cards = [
        { id: "daily", label: "Daily formula", text: `Cellwise daily #${d.n}\n${d.len} characters, ${d.tries} ${d.tries === 1 ? "try" : "tries"}\nMedian ${d.median}\n🟩🟩🟩🟩⬜ shorter than 82%\ncellwise.app/daily`,
            html: () => `<div class="gm-sc gm-sc-daily"><div class="gm-scbrand">${ic("table-2")}Daily #${d.n}</div><div class="gm-scbig mono">${d.len}<small>characters</small></div><div class="gm-sclen"><span>You</span><div><i style="width:${(d.len / 80) * 100}%"></i></div><span>Median</span><div><i class="m" style="width:${(d.median / 80) * 100}%"></i></div></div><div class="gm-sctries">${[1, 2, 3].map((t) => `<i class="${t <= d.tries ? (t === d.tries ? "ok" : "miss") : ""}"></i>`).join("")}<span class="small">${d.tries} ${d.tries === 1 ? "try" : "tries"}</span></div><div class="small gm-scnote">No formula shown, so it's safe to post today.</div></div>` },
        { id: "case", label: "Case result", text: `Cellwise case ${c.n}: ${c.title}\nRank ${c.myRank} of ${c.players.toLocaleString()}\n${c.myScore} of ${c.top} points, all ${c.levels} levels\ncellwise.app/cases`,
            html: () => `<div class="gm-sc gm-sc-case"><div class="gm-scbrand">${ic("table-2")}Case ${c.n}</div><b class="gm-sctitle">${c.title}</b><div class="gm-scbig mono">#${c.myRank}<small>of ${c.players.toLocaleString()}</small></div><div class="gm-sclevels">${Array.from({ length: c.levels }, () => `<i class="ok"></i>`).join("")}<span class="small">${c.myScore} of ${c.top} points</span></div></div>` },
        { id: "streak", label: "Streak", text: `23 days of Excel practice on Cellwise.\ncellwise.app/@jordanlee`,
            html: () => `<div class="gm-sc gm-sc-streak"><div class="gm-scbrand">${ic("table-2")}Cellwise</div><div class="gm-scflame">${ic("flame")}<b class="mono">23</b></div><b>days in a row</b><div class="gm-scdots">${Array.from({ length: 28 }, (_, i) => `<i class="${i >= 5 ? (i === 16 ? "fz" : "on") : ""}"></i>`).join("")}</div></div>` },
        { id: "cert", label: "Certificate", text: `I finished Excel foundations on Cellwise.\nVerify: cellwise.app/verify/CW-7F3K-21Q9`,
            html: () => `<div class="gm-sc gm-sc-cert"><span class="small">Certificate of completion</span><b class="gm-sctitle">Excel foundations</b><span>Jordan Lee</span><div class="gm-scseal">${ic("badge-check")}</div><span class="mono small">CW-7F3K-21Q9</span></div>` },
    ];
    let sel = "daily";
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("Share!A1", "Share cards", "Cards are made for posting: square, readable at small sizes and free of spoilers. Daily cards never show the formula until the day is over.")}
      <div class="gm-split">
        <div class="gm-col"><div class="gm-scgrid">${cards.map((c) => `<button class="gm-scwrap ${c.id === sel ? "on" : ""}" data-sc="${c.id}">${c.html()}<span class="small">${c.label}</span></button>`).join("")}</div></div>
        <aside class="gm-col"><div class="card" id="gm-scside"></div></aside>
      </div>
    </div>`;
    const side = () => {
        const c = cards.find((x) => x.id === sel);
        $("#gm-scside", el).innerHTML = `<h3>${c.label}</h3><p class="small muted gm-tight">Copy as text for chats, or save the image for social posts.</p><pre class="gm-sctext mono">${c.text}</pre>
          <div class="gm-inline"><button class="btn primary" id="gm-copy">${ic("copy")}Copy text</button><button class="btn">${ic("image-down")}Save image</button><button class="btn ghost">${ic("link")}Copy link</button></div><div class="small gm-copied" id="gm-copied"></div>
          <div class="gm-scmeta small muted">Links open a public page with the same card. Your profile stays private unless you make it public.</div>`;
        $("#gm-copy", el).onclick = () => {
            const done = () => ($("#gm-copied", el).innerHTML = `${ic("check")} Copied to clipboard.`);
            try { navigator.clipboard.writeText(c.text).then(done, () => ($("#gm-copied", el).textContent = "Copy didn't work in this browser. Select the text above instead.")); } catch (err) { $("#gm-copied", el).textContent = "Copy didn't work in this browser. Select the text above instead."; }
        };
        setLoc("Share!A1", `=SHARE("${c.label}")`);
    };
    el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-sc]");
        if (!b) return;
        sel = b.dataset.sc;
        $$("[data-sc]", el).forEach((x) => x.classList.toggle("on", x === b));
        side();
    });
    side();
}

/* =================== FRIENDS =================== */
function initFriends(el) {
    const F = GM.friends;
    const feed = [
        [0, "finished <b>Two-way lookups</b> with no wrong checks.", "12 min ago", "check"],
        [5, "reached a <b>100-day streak</b>.", "1 h ago", "flame"],
        [1, "solved <b>Daily #318</b> in 41 characters.", "2 h ago", "calendar-check"],
        [2, "moved up to <b>Accounting</b> league.", "Yesterday", "arrow-up"],
        [4, "earned <b>Mouse-free</b>, silver.", "Yesterday", "mouse-pointer-2"],
        [0, "finished <b>Case 14</b>, rank 388.", "2 days ago", "trophy"],
    ];
    let target = 0, kind = "daily", sent = false;
    el.innerHTML = `
    <div class="gm-page">
      ${GM.head("Friends!A1", "Friends", "Follow people you know to see what they finish and to challenge them. Only things you choose to share appear in their feed.", `<div class="gm-inline"><div class="gm-search">${ic("search")}<input placeholder="Find by name or @handle" aria-label="Find friends"></div><button class="btn">${ic("link")}Invite link</button></div>`)}
      <div class="gm-split">
        <div class="gm-col">
          <div class="card gm-flush"><table class="gm-table gm-ftable"><thead><tr><th>Following</th><th class="r">Streak</th><th class="r">XP this week</th><th>League</th><th>Active</th><th></th></tr></thead>
            <tbody>${F.map((f, i) => `<tr><td><span class="gm-who">${GM.av(f)} ${f.name}</span></td><td class="r mono">${f.streak ? ic("flame") + " " + f.streak : `<span class="muted">0</span>`}</td><td class="r mono">${f.xp.toLocaleString()}</td><td class="small">${f.tier}</td><td class="small muted">${f.last}</td><td class="r"><button class="btn small" data-ch="${i}">${ic("swords")}Challenge</button></td></tr>`).join("")}</tbody></table></div>
          <div class="card"><h3>Activity</h3><div class="gm-feed">${feed.map((x) => `<div>${GM.av(F[x[0]])}<div><span><b>${F[x[0]].name.split(" ")[0]}</b> ${x[1]}</span><span class="small muted">${x[2]}</span></div><span class="gm-fico">${ic(x[3])}</span></div>`).join("")}</div></div>
        </div>
        <aside class="gm-col">
          <div class="card" id="gm-chal"></div>
          <div class="card"><h3>Friend quest</h3><p class="small gm-tight"><b>You and Priya: 600 XP together</b></p><div class="gm-fqbar"><i style="width:43%"></i><i class="b" style="width:28%"></i></div><p class="small muted gm-tight">170 to go, ends Sunday.</p><button class="btn small" data-go="quests">${ic("scroll-text")}All quests</button></div>
          <div class="card"><h3>Privacy</h3><ul class="gm-list small"><li>Your profile is visible to people you follow back.</li><li>Class members can't see your personal activity.</li><li>Children's accounts under 13 have friends turned off.</li></ul><button class="btn small" data-go="settings">${ic("shield")}Privacy settings</button></div>
        </aside>
      </div>
    </div>`;
    const chal = () => {
        const f = F[target];
        $("#gm-chal", el).innerHTML = sent ? `<div class="gm-sent">${ic("send")}<h3>Challenge sent to ${f.name.split(" ")[0]}</h3><p class="small muted">${kind === "daily" ? "Daily #318: shortest formula wins. Results show when you've both played." : "Move like a pro: fastest clean run wins, best of three."} It expires in 48 hours.</p><button class="btn small" id="gm-again">${ic("rotate-ccw")}Send another</button></div>`
            : `<h3>Challenge</h3>
            <label class="gm-field"><span>Friend</span><select class="gm-select" id="gm-cf">${F.map((x, i) => `<option value="${i}" ${i === target ? "selected" : ""}>${x.name}</option>`).join("")}</select></label>
            <div class="gm-chopts">${[["daily", "calendar-check", "Daily formula", "Shortest formula wins"], ["run", "timer", "Shortcut run", "Fastest clean run, best of three"]].map((o) => `<button class="gm-chopt ${kind === o[0] ? "on" : ""}" data-kind="${o[0]}">${ic(o[1])}<b>${o[2]}</b><span class="small muted">${o[3]}</span></button>`).join("")}</div>
            <p class="small muted gm-tight">Challenges don't affect XP or league places. The winner gets bragging rights and a line in both feeds.</p>
            <button class="btn primary" id="gm-send">${ic("send")}Send challenge</button>`;
    };
    el.addEventListener("click", (e) => {
        const c = e.target.closest("[data-ch]");
        if (c) { target = +c.dataset.ch; sent = false; chal(); $("#gm-chal", el).scrollIntoView({ block: "nearest" }); return; }
        const k = e.target.closest("[data-kind]");
        if (k) { kind = k.dataset.kind; chal(); return; }
        if (e.target.closest("#gm-send")) { sent = true; chal(); burst($("#gm-chal", el)); return; }
        if (e.target.closest("#gm-again")) { sent = false; chal(); }
    });
    el.addEventListener("change", (e) => { if (e.target.id === "gm-cf") { target = +e.target.value; } });
    chal();
}

screen({ id: "xp", label: "XP and goals", group: "Progress", icon: "sigma", init: initXP });
screen({ id: "streak", label: "Streak", group: "Progress", icon: "flame", init: initStreak });
screen({ id: "quests", label: "Quests", group: "Progress", icon: "scroll-text", init: initQuests });
screen({ id: "achievements", label: "Badges", group: "Progress", icon: "award", init: initAchievements });
screen({ id: "moments", label: "Moments", group: "Progress", icon: "party-popper", init: initMoments });
screen({ id: "weekend", label: "League week close", group: "Compete", icon: "flag", parent: "leagues", init: initWeekend });
screen({ id: "share", label: "Share cards", group: "Compete", icon: "share-2", init: initShare });
screen({ id: "friends", label: "Friends", group: "Compete", icon: "users", init: initFriends });
screen({ id: "notifs", label: "Notifications", group: "Me", icon: "bell", init: initNotifs });
