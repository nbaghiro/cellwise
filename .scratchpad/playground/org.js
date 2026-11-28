/* Teaching, organisation, site and mobile surfaces. Classes prefixed og-. */

const OG = {
    cls: () => DATA.class,
    lr: (id) => DATA.class.learners.find((l) => l.id === id),
    av: (l, size = 24) => `<span class="tc-av" style="background:${l.color};width:${size}px;height:${size}px">${l.initials}</span>`,
    head: (loc, title, text, right = "") => `<div class="og-head"><div><div class="muted small mono">${loc}</div><h1>${title}</h1>${text ? `<p class="muted">${text}</p>` : ""}</div>${right}</div>`,
    // listen only while the given screen is visible
    onKey(el, fn) {
        const h = (e) => {
            if (!document.body.contains(el) || !el.classList.contains("on")) { document.removeEventListener("keydown", h, true); return; }
            fn(e);
        };
        document.addEventListener("keydown", h, true);
    },
    siteNav: (active) => `<nav class="og-nav">
        <div class="brand" data-go="landing" role="button" tabindex="0"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</div>
        <div class="og-navlinks"><button data-go="landing">How it works</button><button data-go="teams" class="${active === "teams" ? "on" : ""}">For teams</button><button data-go="classsetup">For teachers</button><button data-go="pricing" class="${active === "pricing" ? "on" : ""}">Pricing</button></div>
        <div class="og-navcta"><button class="btn ghost" data-go="home">Log in</button><button class="btn primary" data-go="onboarding">Start learning</button></div>
      </nav>`,
    foot: () => `<footer class="og-foot"><div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</div><span class="muted small">Practice for Microsoft Excel. Not affiliated with Microsoft. Excel is a trademark of Microsoft Corporation.</span><span class="sp"></span><button class="og-link" data-go="pricing">Pricing</button><button class="og-link" data-go="teams">Teams</button><button class="og-link" data-go="certverify">Verify a certificate</button></footer>`,
};

/* =================== MISCONCEPTIONS =================== */
function ogClusters() {
    const L = DATA.class.learners;
    const pick = (f) => L.filter(f).map((l) => l.id);
    return [
        { id: "m1", lesson: "Lock it with $", where: "Formulas, step 3", cell: "E3:E6", wrong: "=D3*G2", right: "=D3*$G$1", share: 0, learners: pick((l) => l.missedDollar),
          title: "The tax rate slid down when filled", why: "They wrote <code>=D2*G1</code> in E2 and filled down, so each row reads the empty cell below G1 and the tax comes out as $0.00.", fix: "Practise F4 on a fixed rate, then fill the column again.", review: "Absolute references, 5 minutes", seen: "This week" },
        { id: "m2", lesson: "Lock it with $", where: "Formulas, step 3", cell: "E2", wrong: "=D2*0.08", right: "=D2*$G$1", learners: pick((l, i) => i % 5 === 2),
          title: "The rate was typed into the formula", why: "The answers are right today, but the formula ignores G1. When the rate changes, every row needs editing.", fix: "A one-step task where the rate changes after they answer.", review: "Inputs live in cells, 3 minutes", seen: "This week" },
        { id: "m3", lesson: "Reading errors", where: "Formulas, step 2", cell: "C9", wrong: "=SUM(C2:C7)", right: "=SUM(C2:C8)", learners: pick((l, i) => i % 6 === 0),
          title: "The SUM range stops one row short", why: "Row 8 was added after the total was written, and the range didn't grow. The total misses the last order.", fix: "Show the coloured range box, then use AutoSum on a table that grows.", review: "Ranges that grow, 4 minutes", seen: "Last week" },
        { id: "m4", lesson: "Case: Café books", where: "Case, level 2", cell: "F4", wrong: '=VLOOKUP(B4,Prices,2)', right: '=VLOOKUP(B4,Prices,2,FALSE)', learners: pick((l, i) => i % 7 === 3),
          title: "VLOOKUP without an exact match", why: "Leaving out the last argument means approximate match. With unsorted codes it returns a price from the wrong row without an error.", fix: "Compare both results on the same codes, then try XLOOKUP.", review: "Exact match lookups, 5 minutes", seen: "Last week" },
        { id: "m5", lesson: "Tables and structured references", where: "Formatting, step 4", cell: "D2", wrong: '="12"*C2', right: "=B2*C2", learners: pick((l, i) => i % 8 === 5),
          title: "Numbers stored as text", why: "The quantities were pasted with a leading apostrophe. SUM skips them, so the total is lower than the visible numbers.", fix: "Spot the left-aligned numbers and convert them with VALUE or Text to Columns.", review: "Text that looks like numbers, 4 minutes", seen: "2 weeks ago" },
    ];
}
const ogMis = { sel: "m1", assigned: {}, discussed: {} };
function initMisconceptions(el) {
    const C = ogClusters();
    const total = DATA.class.learners.length;
    const render = () => {
        const m = C.find((x) => x.id === ogMis.sel);
        const affected = m.learners.map(OG.lr);
        el.innerHTML = `<div class="og-page">
          ${OG.head("Mistakes!A1", "Common mistakes", `Wrong answers from the last four weeks, grouped by what went wrong. A group appears when three or more learners make the same mistake in the same cell.`, `<div class="og-filters"><select class="og-select" aria-label="Assignment"><option>All assignments</option>${DATA.class.assignments.map((a) => `<option>${a.title}</option>`).join("")}</select><select class="og-select" aria-label="Period"><option>Last 4 weeks</option><option>This term</option></select></div>`)}
          <div class="og-mis">
            <div class="og-mislist" role="listbox" aria-label="Mistake groups">
              ${C.map((x) => `<button class="og-misrow ${x.id === m.id ? "on" : ""}" data-mis="${x.id}" role="option" aria-selected="${x.id === m.id}">
                <div class="og-misn"><b class="mono">${x.learners.length}</b><span>of ${total}</span></div>
                <div class="og-mismain"><b>${x.title}</b><span class="muted small">${x.lesson}, ${x.where.split(", ")[1]}, cell <span class="mono">${x.cell}</span></span>
                  <div class="og-misbar"><i style="width:${(x.learners.length / total) * 100}%"></i></div></div>
                ${ogMis.assigned[x.id] ? `<span class="chip good">${ic("check")}Assigned</span>` : ogMis.discussed[x.id] ? `<span class="chip">Discussed</span>` : ""}
              </button>`).join("")}
            </div>
            <div class="og-misdetail">
              <div class="card">
                <div class="og-mishead"><div><div class="muted small">${m.lesson}, ${m.where.toLowerCase()}, seen ${m.seen.toLowerCase()}</div><h2>${m.title}</h2></div>
                  <div class="og-big"><b class="mono">${Math.round((m.learners.length / total) * 100)}%</b><span>of the class</span></div></div>
                <div class="og-compare">
                  <div><div class="og-lab bad">${ic("circle-x")}What ${m.learners.length} learners wrote in <span class="mono">${m.cell}</span></div><div class="og-fbar bad"><span class="fx">fx</span><code>${ogRefs(m.wrong)}</code></div></div>
                  <div><div class="og-lab good">${ic("circle-check")}A working answer</div><div class="og-fbar good"><span class="fx">fx</span><code>${ogRefs(m.right)}</code></div></div>
                </div>
                <p class="og-why">${m.why}</p>
                <div class="og-fix"><span class="muted small">Suggested review</span><b>${m.review}</b><span class="small">${m.fix}</span></div>
                <div class="og-actions">
                  ${ogMis.assigned[m.id] ? `<div class="tc-msg">${ic("circle-check")}Review assigned to ${m.learners.length} learners, due Friday. They'll see it on their home page.</div><button class="btn ghost" data-undo="${m.id}">Undo</button>`
                    : `<button class="btn primary" data-assign="${m.id}">${ic("send")}Assign the review to ${m.learners.length} learners</button><button class="btn" data-discuss="${m.id}">${ogMis.discussed[m.id] ? ic("check") + "Marked as discussed" : ic("presentation") + "Mark as discussed in class"}</button>`}
                  <span class="sp"></span><button class="btn ghost" data-go="builder">${ic("pencil-ruler")}Open the step in the builder</button>
                </div>
              </div>
              <div class="og-two">
                <div class="card"><h3>Learners affected</h3><div class="og-people">${affected.map((l) => `<button class="og-person rowlink" data-go="learner" data-p='{"id":"${l.id}"}'>${OG.av(l)}<span>${l.name}</span><span class="muted small">${l.lastActive}</span></button>`).join("")}</div></div>
                <div class="card"><h3>What happened next</h3>
                  <div class="og-next">${[["Fixed it on the next try", Math.ceil(m.learners.length * 0.5)], ["Fixed it after a hint", Math.floor(m.learners.length * 0.3)], ["Still wrong when the step closed", m.learners.length - Math.ceil(m.learners.length * 0.5) - Math.floor(m.learners.length * 0.3)]].map((r) => `<div class="og-nrow"><span>${r[0]}</span><div class="databar"><i style="width:${(r[1] / Math.max(1, m.learners.length)) * 100}%"></i></div><b class="mono">${r[1]}</b></div>`).join("")}</div>
                  <p class="muted small" style="margin:10px 0 0">The hint they saw: "The rate slid down to G2. Edit E2, put the cursor on G1, press F4, then fill down again."</p></div>
              </div>
            </div>
          </div></div>`;
        setLoc("Mistakes!" + m.cell.split(":")[0], `=COUNTIF(answers, "${m.wrong}")  ${m.learners.length}`);
    };
    el.onclick = (e) => {
        const b = e.target.closest("[data-mis],[data-assign],[data-discuss],[data-undo]");
        if (!b) return;
        if (b.dataset.mis) ogMis.sel = b.dataset.mis;
        if (b.dataset.assign) { ogMis.assigned[b.dataset.assign] = true; burst(b); }
        if (b.dataset.undo) delete ogMis.assigned[b.dataset.undo];
        if (b.dataset.discuss) ogMis.discussed[b.dataset.discuss] = !ogMis.discussed[b.dataset.discuss];
        render();
    };
    el.onkeydown = (e) => {
        if (!["ArrowDown", "ArrowUp"].includes(e.key) || !e.target.closest(".og-mislist")) return;
        e.preventDefault();
        const i = C.findIndex((x) => x.id === ogMis.sel);
        ogMis.sel = C[(i + (e.key === "ArrowDown" ? 1 : -1) + C.length) % C.length].id;
        render();
        $(".og-misrow.on", el).focus();
    };
    render();
}
// colour the references in a formula the same way the grid does
function ogRefs(f) {
    let k = 0;
    const seen = {};
    return f.replace(/\$?[A-Z]{1,2}\$?\d+(:\$?[A-Z]{1,2}\$?\d+)?|\bPrices\b/g, (m) => {
        if (!(m in seen)) seen[m] = (k++ % 6) + 1;
        return `<span style="color:var(--ref${seen[m]})">${m}</span>`;
    });
}

/* =================== GRADEBOOK =================== */
const ogGb = { scheme: "pct", sel: null };
function initGradebook(el) {
    const A = DATA.class.assignments.slice().reverse();
    const L = DATA.class.learners;
    const r = rnd(77);
    const grades = {};
    L.forEach((l, li) => A.forEach((a, ai) => {
        let g;
        if (a.status === "scheduled") g = { s: "future" };
        else if (a.status === "open" && li >= a.done) g = { s: "open" };
        else {
            const v = Math.max(38, Math.min(100, Math.round(l.accuracy - 8 + r() * 18 - (a.title === "Lock it with $" && l.missedDollar ? 22 : 0))));
            g = { s: "done", v, late: r() < 0.06, tries: 1 + Math.floor(r() * 3), mins: 4 + Math.floor(r() * 12) };
            if (li === 7 && ai === 1) g = { s: "excused" };
            if (li === 11 && ai === 2) g = { s: "missing" };
        }
        grades[l.id + ":" + a.id] = g;
    }));
    const show = (g, a) => {
        if (g.s === "future") return `<span class="muted">·</span>`;
        if (g.s === "open") return `<span class="muted small">Not yet</span>`;
        if (g.s === "excused") return `<span class="small muted">Excused</span>`;
        if (g.s === "missing") return `<span class="og-miss">Missing</span>`;
        const txt = ogGb.scheme === "pct" ? g.v + "%" : ogGb.scheme === "pts" ? Math.round(g.v / 10) + "/10" : g.v >= 60 ? "Done" : "Retry";
        return `<span class="mono">${txt}</span>${g.late ? `<i class="og-late" title="Late">L</i>` : ""}`;
    };
    const tone = (g) => (g.s !== "done" ? "" : g.v >= 90 ? "g3" : g.v >= 75 ? "g2" : g.v >= 60 ? "g1" : "g0");
    const render = () => {
        const sel = ogGb.sel && grades[ogGb.sel];
        const [sl, sa] = ogGb.sel ? ogGb.sel.split(":") : [];
        el.innerHTML = `<div class="og-page">
          ${OG.head("Gradebook!A1", "Gradebook", `${DATA.class.name}, ${DATA.class.section}. Scores are first-try accuracy on each assignment. Click a cell to see the attempt.`,
            `<div class="og-filters"><div class="og-seg" role="group" aria-label="Show scores as">${[["pct", "Percent"], ["pts", "Points"], ["done", "Complete"]].map((s) => `<button class="${ogGb.scheme === s[0] ? "on" : ""}" data-scheme="${s[0]}">${s[1]}</button>`).join("")}</div><button class="btn" id="og-csv">${ic("download")}Export CSV</button></div>`)}
          <div class="og-sync">${ic("refresh-cw")}<span><b>Synced to Canvas</b> 12 minutes ago. Closed assignments send their scores automatically; open ones send when they close.</span><span class="sp"></span><button class="btn ghost small" id="og-sync">Sync now</button></div>
          <div class="og-gbwrap"><table class="og-gb">
            <thead><tr><th class="og-gbn">Learner</th>${A.map((a) => `<th><div class="og-gbh"><span class="muted small">${a.kind}, due ${a.due.split(" ").slice(1, 3).join(" ")}</span><b>${a.title}</b>${a.status === "open" ? `<span class="chip hi">Open</span>` : a.status === "scheduled" ? `<span class="chip">Scheduled</span>` : ""}</div></th>`).join("")}<th>Average</th></tr></thead>
            <tbody>${L.map((l) => {
                const done = A.map((a) => grades[l.id + ":" + a.id]).filter((g) => g.s === "done");
                const avg = done.length ? Math.round(done.reduce((s, g) => s + g.v, 0) / done.length) : null;
                return `<tr><th class="og-gbn">${OG.av(l, 22)}<span>${l.name}</span></th>${A.map((a) => { const k = l.id + ":" + a.id, g = grades[k]; return `<td class="${tone(g)} ${ogGb.sel === k ? "sel" : ""}" data-cell="${k}" tabindex="-1">${show(g, a)}</td>`; }).join("")}<td class="og-avg mono">${avg === null ? "" : avg + "%"}</td></tr>`;
            }).join("")}</tbody>
            <tfoot><tr><th class="og-gbn">Class average</th>${A.map((a) => { const gs = L.map((l) => grades[l.id + ":" + a.id]).filter((g) => g.s === "done"); return `<td class="mono">${gs.length ? Math.round(gs.reduce((s, g) => s + g.v, 0) / gs.length) + "%" : ""}</td>`; }).join("")}<td></td></tr></tfoot>
          </table></div>
          ${sel ? `<div class="card og-attempt"><div class="og-mishead"><div><div class="muted small">${OG.lr(sl).name}, ${A.find((a) => a.id === sa).title}</div><h3 style="margin:2px 0 0">${sel.s === "done" ? `${sel.v}% first-try accuracy` : sel.s === "missing" ? "Not handed in" : sel.s === "excused" ? "Excused" : "Not started yet"}</h3></div><button class="btn ghost small" data-closeatt>${ic("x")}Close</button></div>
            ${sel.s === "done" ? `<div class="pl-kv" style="max-width:420px;margin-top:10px"><span>Attempts</span><b class="mono">${sel.tries}</b><span>Time</span><b class="mono">${sel.mins} min</b><span>Handed in</span><b>${sel.late ? "1 day late" : "On time"}</b></div>
              <div class="og-actions" style="margin-top:12px"><button class="btn" data-go="learner" data-p='{"id":"${sl}"}'>${ic("user-round")}Open learner</button><button class="btn ghost">${ic("rotate-ccw")}Allow a retry</button><button class="btn ghost">${ic("pencil")}Override score</button></div>`
              : `<div class="og-actions" style="margin-top:12px"><button class="btn">${ic("bell")}Send a reminder</button><button class="btn ghost">Mark as excused</button></div>`}</div>` : ""}
          <div class="og-legend small muted"><span><i class="g3"></i>90 and above</span><span><i class="g2"></i>75 to 89</span><span><i class="g1"></i>60 to 74</span><span><i class="g0"></i>Below 60</span><span><i class="og-late">L</i>Handed in late</span></div>
        </div>`;
        setLoc("Gradebook!B2", `=AVERAGE(scores)`);
    };
    el.onclick = (e) => {
        const c = e.target.closest("[data-cell]");
        if (c) { ogGb.sel = ogGb.sel === c.dataset.cell ? null : c.dataset.cell; render(); return; }
        if (e.target.closest("[data-closeatt]")) { ogGb.sel = null; render(); return; }
        const s = e.target.closest("[data-scheme]");
        if (s) { ogGb.scheme = s.dataset.scheme; render(); return; }
        if (e.target.closest("#og-sync")) { const b = e.target.closest("#og-sync"); b.textContent = "Synced just now"; b.disabled = true; return; }
        if (e.target.closest("#og-csv")) {
            const rows = [["Learner", ...A.map((a) => a.title)], ...L.map((l) => [l.name, ...A.map((a) => { const g = grades[l.id + ":" + a.id]; return g.s === "done" ? g.v : g.s; })])];
            const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
            a.download = "business-analytics-210-gradebook.csv";
            a.click();
        }
    };
    render();
}

/* =================== CLASS SETUP =================== */
const ogSetup = { step: 0, name: "Business Analytics 210", section: "Section C", course: "core", start: "2027-01-11", end: "2027-04-30", emails: [], lms: {}, young: false, leagues: "class", approve: false, code: "4FD-81Q" };
function initClassSetup(el) {
    const S = ogSetup;
    const steps = ["Class details", "Privacy and leagues", "Invite learners", "Connect your LMS"];
    const lms = [["gc", "Google Classroom", "Import your roster and post assignments to Classroom.", "school"], ["canvas", "Canvas", "LTI 1.3. Assignments appear as Canvas assignments and scores go to the gradebook.", "graduation-cap"], ["moodle", "Moodle", "LTI 1.3 with grade passback.", "book-open"], ["schoology", "Schoology", "LTI 1.3 with grade passback.", "library"]];
    const course = () => DATA.tracks.find((t) => t.id === S.course);
    const body = () => {
        if (S.step === 0) return `
          <label class="og-field"><b>Class name</b><input class="og-input" data-k="name" value="${S.name}"></label>
          <label class="og-field"><b>Section or group</b><span class="muted small">Optional. Shown to learners next to the class name.</span><input class="og-input" data-k="section" value="${S.section}"></label>
          <div class="og-field"><b>Course</b><span class="muted small">Learners see this track on their home page. You can assign any lesson from the library as well.</span>
            <div class="og-opts">${DATA.tracks.map((t) => `<button class="og-opt ${S.course === t.id ? "on" : ""}" data-course="${t.id}">${ic(t.icon)}<b>${t.name}</b><span class="muted small">${t.worlds.length} ${t.worlds.length === 1 ? "world" : "worlds"}, about ${t.hours} hours</span></button>`).join("")}</div></div>
          <div class="og-row2"><label class="og-field"><b>Starts</b><input class="og-input" type="date" data-k="start" value="${S.start}"></label><label class="og-field"><b>Ends</b><span class="muted small">The class is archived after this date. Learners keep their progress.</span><input class="og-input" type="date" data-k="end" value="${S.end}"></label></div>`;
        if (S.step === 1) return `
          <div class="og-tog"><div><b>Learners are under 13, or under 16 in the EU</b><span class="muted small">Turns off public profiles, global leagues, friends and share cards. Learners sign in with a class code and a picture password, and we collect no email address.</span></div><button class="me-switch ${S.young ? "on" : ""}" role="switch" aria-checked="${S.young}" aria-label="Young learners" data-tog="young"><i></i></button></div>
          <div class="og-field"><b>Leagues</b><span class="muted small">Weekly XP leagues are optional. A class league only includes this class.</span>
            <div class="og-seg og-seg-l" role="group">${[["class", "Class league only"], ["global", "Public leagues"], ["off", "No leagues"]].map((o) => `<button class="${S.leagues === o[0] ? "on" : ""} ${S.young && o[0] === "global" ? "dis" : ""}" ${S.young && o[0] === "global" ? "disabled" : ""} data-league="${o[0]}">${o[1]}</button>`).join("")}</div></div>
          <div class="og-tog"><div><b>Approve each learner before they join</b><span class="muted small">Useful when the join link is shared in a public place.</span></div><button class="me-switch ${S.approve ? "on" : ""}" role="switch" aria-checked="${S.approve}" aria-label="Approve learners" data-tog="approve"><i></i></button></div>
          <div class="og-note">${ic("shield-check")}<span>Teachers see progress, scores and wrong answers for work done in this class. They don't see a learner's activity outside it, such as personal lessons or other classes.</span></div>`;
        if (S.step === 2) return `
          <div class="og-codebox"><div><span class="muted small">Join code</span><b class="mono">${S.code}</b></div><div><span class="muted small">Join link</span><span class="mono small">cellwise.app/join/${S.code}</span></div>
            <div class="og-actions"><button class="btn" id="og-copy">${ic("copy")}Copy link</button><button class="btn ghost" id="og-newcode">${ic("refresh-cw")}New code</button></div></div>
          <label class="og-field"><b>Invite by email</b><span class="muted small">Paste addresses separated by commas, spaces or new lines.</span><textarea class="og-input og-ta" id="og-emails" placeholder="amara@school.edu, ben@school.edu"></textarea></label>
          <div class="og-chips">${S.emails.map((m, i) => `<span class="og-echip ${/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m) ? "" : "bad"}">${m}<button aria-label="Remove ${m}" data-rm="${i}">${ic("x")}</button></span>`).join("")}</div>
          ${S.emails.some((m) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) ? `<div class="small" style="color:var(--bad)">Addresses in red don't look complete. Fix or remove them before sending.</div>` : ""}
          <div class="muted small">${S.emails.length ? `${S.emails.length} ${S.emails.length === 1 ? "invite" : "invites"} will be sent when you create the class.` : "You can also skip this and share the code in your first session."}</div>`;
        return `<div class="og-lms">${lms.map((x) => `<div class="og-lmsrow"><span class="og-lmsic">${ic(x[3])}</span><div><b>${x[1]}</b><span class="muted small">${x[2]}</span></div>
            ${S.lms[x[0]] === "on" ? `<span class="chip good">${ic("check")}Connected</span><button class="btn ghost small" data-lms="${x[0]}" data-v="">Disconnect</button>` : S.lms[x[0]] === "wait" ? `<span class="muted small">Waiting for ${x[1]}...</span>` : `<button class="btn" data-lms="${x[0]}" data-v="wait">Connect</button>`}</div>`).join("")}</div>
          <p class="muted small">Your school admin may need to approve the app the first time. We send them the details when you click Connect.</p>`;
    };
    const render = () => {
        const done = S.created;
        el.innerHTML = `<div class="og-page">
          ${OG.head("Classes!New", done ? "Class created" : "New class", done ? "" : "Four short steps. Everything here can be changed later in class settings.")}
          ${done ? `<div class="card og-created"><div class="og-big"><b class="mono">${S.code}</b><span>Join code</span></div><div><h2>${S.name}</h2><p class="muted">${S.section}. ${course().name}. ${S.emails.length} invites sent. Share the code or link in your first session; learners join from the home page.</p><div class="og-actions"><button class="btn primary" data-go="teach">${ic("users")}Open the class</button><button class="btn" data-go="assignments">${ic("clipboard-list")}Create the first assignment</button><button class="btn ghost" id="og-again">Set up another class</button></div></div></div>` : `
          <div class="og-setup">
            <ol class="og-steps">${steps.map((s, i) => `<li class="${i === S.step ? "on" : i < S.step ? "done" : ""}"><button data-step="${i}"><span class="mono">${i < S.step ? "✓" : i + 1}</span>${s}</button></li>`).join("")}</ol>
            <div class="og-form card">${body()}
              <div class="og-formfoot">${S.step ? `<button class="btn" data-step="${S.step - 1}">Back</button>` : ""}<span class="sp"></span>${S.step < 3 ? `<button class="btn primary" data-step="${S.step + 1}">Continue</button>` : `<button class="btn primary" id="og-create">${ic("plus")}Create class</button>`}</div></div>
            <aside class="og-preview"><div class="muted small">What learners see when they join</div>
              <div class="card og-pcard"><div class="og-pchead"><span class="og-pclogo">${ic(course().icon)}</span><div><b>${S.name || "Untitled class"}</b><span class="muted small">${S.section}</span></div></div>
                <div class="pl-kv"><span>Teacher</span><b>${DATA.class.teacher}</b><span>Course</span><b>${course().name}</b><span>Runs</span><b>${new Date(S.start).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} to ${new Date(S.end).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</b><span>Leagues</span><b>${{ class: "Class league", global: "Public leagues", off: "Off" }[S.leagues]}</b></div>
                ${S.young ? `<div class="og-note small">${ic("shield-check")}<span>Young learner mode is on.</span></div>` : ""}
                <button class="btn primary" style="width:100%" tabindex="-1">Join class</button></div></aside>
          </div>`}</div>`;
        setLoc("Classes!New", `=STEP(${S.step + 1}, 4)`);
    };
    el.onclick = (e) => {
        const b = e.target.closest("[data-step],[data-course],[data-tog],[data-league],[data-rm],[data-lms],#og-copy,#og-newcode,#og-create,#og-again");
        if (!b) return;
        if (b.dataset.step !== undefined) S.step = +b.dataset.step;
        else if (b.dataset.course) S.course = b.dataset.course;
        else if (b.dataset.tog) { S[b.dataset.tog] = !S[b.dataset.tog]; if (S.young && S.leagues === "global") S.leagues = "class"; }
        else if (b.dataset.league) S.leagues = b.dataset.league;
        else if (b.dataset.rm !== undefined) S.emails.splice(+b.dataset.rm, 1);
        else if (b.dataset.lms) { const k = b.dataset.lms; S.lms[k] = b.dataset.v; if (b.dataset.v === "wait") setTimeout(() => { if (S.lms[k] === "wait") { S.lms[k] = "on"; if (el.classList.contains("on")) render(); } }, 900); }
        else if (b.id === "og-copy") { b.innerHTML = `${ic("check")}Copied`; return; }
        else if (b.id === "og-newcode") S.code = Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("").replace(/^(...)/, "$1-");
        else if (b.id === "og-create") { if (S.emails.some((m) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m))) S.step = 2; else { S.created = true; burst(b); } }
        else if (b.id === "og-again") { S.created = false; S.step = 0; }
        render();
    };
    el.oninput = (e) => {
        const k = e.target.dataset.k;
        if (k) { S[k] = e.target.value; const p = $(".og-pcard b", el); if (k === "name" && p) p.textContent = S.name || "Untitled class"; }
    };
    el.onchange = (e) => { if (e.target.dataset.k) render(); };
    el.addEventListener("keydown", (e) => {
        if (e.target.id !== "og-emails") return;
        if (e.key === "Enter" || e.key === "," || e.key === " ") {
            const v = e.target.value.split(/[\s,;]+/).filter(Boolean);
            if (v.length) { e.preventDefault(); S.emails.push(...v); render(); $("#og-emails", el).focus(); }
        }
    });
    el.addEventListener("paste", (e) => {
        if (e.target.id !== "og-emails") return;
        e.preventDefault();
        S.emails.push(...(e.clipboardData.getData("text").split(/[\s,;]+/).filter(Boolean)));
        render(); $("#og-emails", el).focus();
    });
    render();
}

/* =================== CLASS JOIN (learner) =================== */
function initClassJoin(el) {
    const st = { code: "", state: "idle" };
    const render = () => {
        const chars = st.code.replace("-", "").padEnd(6, " ").split("");
        el.innerHTML = `<div class="og-join">
          <div class="og-jointop"><div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>Cellwise</div><button class="btn ghost" data-go="home">${ic("x")}Close</button></div>
          <div class="og-joincard card">
            ${st.state === "joined" ? `<div class="og-joinok">${ic("circle-check")}</div><h1>You're in Business Analytics 210</h1><p class="muted">Dr. Alana Reyes can now see your progress on work you do for this class. Your first assignment, <b>Lock it with $</b>, is due Friday 27 November.</p>
              <div class="og-actions" style="justify-content:center"><button class="btn primary big" data-go="home">${ic("home")}Go to home</button></div>`
            : `<h1>Join a class</h1><p class="muted">Type the six-character code your teacher gave you. Letters and numbers only.</p>
              <label class="og-codein ${st.state === "bad" ? "bad" : ""}" for="og-code">${chars.map((c, i) => `${i === 3 ? '<span class="og-dash">-</span>' : ""}<span class="og-cbox ${i === st.code.replace("-", "").length ? "cur" : ""}">${c.trim()}</span>`).join("")}<input id="og-code" data-autofocus maxlength="7" autocomplete="off" spellcheck="false" aria-label="Class code" value="${st.code}"></label>
              ${st.state === "bad" ? `<div class="og-err">${ic("circle-x")}No class uses <span class="mono">${st.code}</span>. Check the code with your teacher; codes change when a teacher resets them.</div>` : ""}
              ${st.state === "found" ? `<div class="og-found"><div class="og-pchead"><span class="og-pclogo">${ic("graduation-cap")}</span><div><b>Business Analytics 210</b><span class="muted small">Section B, Dr. Alana Reyes, 24 learners</span></div></div>
                <ul class="og-share"><li>${ic("eye")}Your teacher will see your progress, scores and wrong answers on class work.</li><li>${ic("eye-off")}They won't see your personal lessons, streak history or other classes.</li></ul>
                <button class="btn primary big" style="width:100%" id="og-joinbtn">Join class</button></div>`
                : `<button class="btn primary big" style="width:100%" id="og-find" ${st.code.replace("-", "").length < 6 ? "disabled" : ""}>Find class</button>`}
              <p class="muted small">Try <span class="mono">7KQ-42M</span>. Joining from a link fills this in for you.</p>`}
          </div></div>`;
        const inp = $("#og-code", el);
        if (inp) { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };
    el.oninput = (e) => {
        if (e.target.id !== "og-code") return;
        const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
        st.code = raw.length > 3 ? raw.slice(0, 3) + "-" + raw.slice(3) : raw;
        st.state = "idle";
        if (raw.length === 6) st.state = st.code === "7KQ-42M" ? "found" : "bad";
        render();
    };
    el.onclick = (e) => {
        if (e.target.closest("#og-joinbtn")) { st.state = "joined"; burst(e.target.closest("#og-joinbtn")); render(); }
    };
    render();
    setLoc("Join!A1", `=CLASS("")`);
}

/* =================== ORG ADMIN =================== */
const ogAdm = { tab: "seats", q: "", invite: false };
function ogMembers() {
    const first = ["Ana", "Ben", "Carla", "Dmitri", "Elena", "Femi", "Grace", "Hugo", "Isla", "Jonas", "Kira", "Leo", "Maya", "Noah", "Omar", "Priya", "Rosa", "Sven", "Tomas", "Uri", "Vera", "Will"];
    const last = ["Marsh", "Ito", "Reyes", "Volkov", "Ruiz", "Ade", "Chen", "Blanc", "Grey", "Weber", "Sato", "Moreau", "Kapoor", "Lund", "Farah", "Nair", "Silva", "Holm", "Novak", "Levi", "Costa", "Park"];
    const teams = ["Finance", "Finance", "Operations", "Operations", "Sales ops", "People", "Finance", "Supply chain"];
    const r = rnd(11);
    return first.map((f, i) => ({ name: `${f} ${last[i]}`, email: `${f.toLowerCase()}.${last[i].toLowerCase()}@northwind.com`, team: teams[i % teams.length], role: i === 0 ? "Owner" : i < 3 ? "Admin" : i % 6 === 4 ? "Manager" : "Learner", status: i === 19 ? "Invited" : i === 21 ? "Deactivated" : "Active", last: i === 19 ? "Never" : ["Today", "Yesterday", "3 days ago", "Today", "1 week ago", "2 weeks ago"][i % 6], xp: Math.round(200 + r() * 3200), color: ["#2563c9", "#d2402b", "#7b47c9", "#13894f", "#d9831a", "#c33c86"][i % 6], initials: f[0] + last[i][0] }));
}
function initOrgAdmin(el) {
    const M = ogMembers();
    const tabs = [["seats", "Members and seats", "users"], ["groups", "Teams", "network"], ["roles", "Roles", "key-round"], ["sso", "Single sign-on", "shield-check"], ["billing", "Billing", "receipt"], ["data", "Data and privacy", "database"]];
    const pane = () => {
        if (ogAdm.tab === "seats") {
            const list = M.filter((m) => !ogAdm.q || (m.name + m.email + m.team).toLowerCase().includes(ogAdm.q.toLowerCase()));
            return `<div class="og-seatbar"><div><b class="mono">182</b> of <b class="mono">200</b> seats used</div><div class="databar"><i style="width:91%"></i></div><span class="muted small">Renews 1 March 2027. Seats added mid-term are charged pro rata.</span></div>
              <div class="og-tools"><div class="og-search">${ic("search")}<input id="og-q" placeholder="Search members" value="${ogAdm.q}" aria-label="Search members"></div><select class="og-select" aria-label="Team"><option>All teams</option><option>Finance</option><option>Operations</option></select><span class="sp"></span><button class="btn" >${ic("upload")}Import CSV</button><button class="btn primary" id="og-inv">${ic("user-plus")}Invite members</button></div>
              ${ogAdm.invite ? `<div class="card og-invite"><label class="og-field"><b>Email addresses</b><textarea class="og-input og-ta" placeholder="name@northwind.com"></textarea></label><div class="og-row2"><label class="og-field"><b>Team</b><select class="og-select"><option>Finance</option><option>Operations</option><option>Sales ops</option></select></label><label class="og-field"><b>Role</b><select class="og-select"><option>Learner</option><option>Manager</option><option>Admin</option></select></label></div><div class="og-actions"><button class="btn primary" id="og-sendinv">Send invites</button><button class="btn ghost" id="og-inv">Cancel</button><span class="muted small">With SSO on, people can also join by signing in with a northwind.com account.</span></div></div>` : ""}
              <table class="og-table"><thead><tr><th>Name</th><th>Team</th><th>Role</th><th>Status</th><th>Last active</th><th class="r">XP this term</th><th></th></tr></thead>
              <tbody>${list.map((m) => `<tr class="${m.status === "Deactivated" ? "dim" : ""}"><td><div class="og-who"><span class="tc-av" style="background:${m.color}">${m.initials}</span><div><b>${m.name}</b><span class="muted small">${m.email}</span></div></div></td><td>${m.team}</td>
                <td><select class="og-select og-sm" aria-label="Role for ${m.name}" ${m.role === "Owner" ? "disabled" : ""}>${["Owner", "Admin", "Manager", "Learner"].map((r) => `<option ${r === m.role ? "selected" : ""}>${r}</option>`).join("")}</select></td>
                <td><span class="chip ${m.status === "Active" ? "good" : m.status === "Invited" ? "hi" : ""}">${m.status}</span></td><td class="muted">${m.last}</td><td class="r mono">${m.status === "Active" ? m.xp.toLocaleString() : ""}</td><td><button class="iconbtn" aria-label="More for ${m.name}">${ic("ellipsis")}</button></td></tr>`).join("") || `<tr><td colspan="7" class="muted">No members match "${ogAdm.q}".</td></tr>`}</tbody></table>`;
        }
        if (ogAdm.tab === "groups") return `<div class="og-grid3">${[["Finance", 64, "Financial modelling", "Ana Marsh"], ["Operations", 48, "Excel foundations", "Elena Ruiz"], ["Sales ops", 26, "Data analysis", "Femi Ade"], ["People", 14, "Excel foundations", "Grace Chen"], ["Supply chain", 30, "Data analysis", "Hugo Blanc"]].map((g) => `<div class="card"><h3>${g[0]}</h3><div class="pl-kv"><span>Members</span><b class="mono">${g[1]}</b><span>Default track</span><b>${g[2]}</b><span>Manager</span><b>${g[3]}</b></div><div class="og-actions" style="margin-top:12px"><button class="btn small">Edit team</button><button class="btn ghost small" data-go="assignments">Assign work</button></div></div>`).join("")}<button class="card og-add">${ic("plus")}<b>New team</b><span class="muted small">Teams can also sync from your identity provider with SCIM.</span></button></div>`;
        if (ogAdm.tab === "roles") {
            const perms = [["Take lessons, runs and cases", 1, 1, 1, 1], ["See own progress", 1, 1, 1, 1], ["See their team's progress", 0, 1, 1, 1], ["Assign work to their team", 0, 1, 1, 1], ["See every team's progress", 0, 0, 1, 1], ["Invite and remove members", 0, 0, 1, 1], ["Configure SSO and SCIM", 0, 0, 1, 1], ["Manage billing and seats", 0, 0, 0, 1]];
            return `<table class="og-table og-perm"><thead><tr><th>Permission</th><th>Learner</th><th>Manager</th><th>Admin</th><th>Owner</th></tr></thead><tbody>${perms.map((p) => `<tr><td>${p[0]}</td>${p.slice(1).map((v) => `<td class="c">${v ? `<span class="me-yes">${ic("check")}</span>` : `<span class="me-no">${ic("minus")}</span>`}</td>`).join("")}</tr>`).join("")}</tbody></table>
              <p class="muted small">Managers see progress and scores for their own team's assigned work. Nobody in the company sees individual wrong answers outside assigned work.</p>`;
        }
        if (ogAdm.tab === "sso") return `<div class="og-two">
            <div class="card"><h3>SAML 2.0</h3><div class="og-ssostat">${ic("circle-check")}<span><b>Connected to Okta</b><br><span class="muted small">Last sign-in through SSO 4 minutes ago</span></span></div>
              <label class="og-field"><b>Identity provider SSO URL</b><input class="og-input mono" value="https://northwind.okta.com/app/cellwise/sso/saml"></label>
              <label class="og-field"><b>Entity ID</b><input class="og-input mono" value="http://www.okta.com/exk4cellwise"></label>
              <div class="og-tog"><div><b>Require SSO for northwind.com</b><span class="muted small">Password sign-in is turned off for these accounts. Owners keep a password as a fallback.</span></div><button class="me-switch on" role="switch" aria-checked="true" aria-label="Require SSO"><i></i></button></div></div>
            <div class="card"><h3>Domains</h3><table class="og-table"><tbody><tr><td class="mono">northwind.com</td><td><span class="chip good">Verified</span></td></tr><tr><td class="mono">northwind.co.uk</td><td><span class="chip hi">Add the TXT record to verify</span></td></tr></tbody></table>
              <h3 style="margin-top:16px">SCIM provisioning</h3><p class="muted small" style="margin:0 0 10px">Creates, updates and deactivates members from Okta. Groups map to teams.</p><div class="og-fbar"><span class="fx">URL</span><code>https://api.cellwise.app/scim/v2/northwind</code></div><div class="og-actions" style="margin-top:10px"><button class="btn small">${ic("key-round")}Generate a new token</button><span class="muted small">Last sync 09:12 today, 3 changes</span></div></div></div>`;
        if (ogAdm.tab === "billing") return `<div class="og-two"><div class="card"><h3>Teams plan</h3><div class="pl-kv"><span>Seats</span><b class="mono">200</b><span>Price</span><b class="mono">$12 per seat per month, billed yearly</b><span>Next invoice</span><b>1 March 2027, $28,800.00</b><span>Payment</span><b>Invoice, net 30</b></div><div class="og-actions" style="margin-top:12px"><button class="btn">${ic("plus")}Add seats</button><button class="btn ghost">Change billing contact</button></div></div>
            <div class="card"><h3>Invoices</h3><table class="og-table"><tbody>${[["INV-2026-0318", "1 Sep 2026", "$1,440.00", "Paid"], ["INV-2026-0112", "1 Mar 2026", "$27,360.00", "Paid"], ["INV-2025-0907", "12 Nov 2025", "$960.00", "Paid"]].map((r) => `<tr><td class="mono">${r[0]}</td><td>${r[1]}</td><td class="r mono">${r[2]}</td><td><span class="chip good">${r[3]}</span></td><td><button class="btn ghost small">${ic("download")}PDF</button></td></tr>`).join("")}</tbody></table></div></div>`;
        return `<div class="og-two"><div class="card"><h3>Export</h3><p class="muted small" style="margin:0 0 10px">A CSV of every member's progress, skills and assignment scores. Large exports are emailed to you when ready.</p><div class="og-actions"><button class="btn">${ic("download")}Export progress</button><button class="btn ghost">${ic("download")}Export audit log</button></div></div>
            <div class="card"><h3>Retention</h3><div class="og-field"><b>Keep data for deactivated members</b><select class="og-select"><option>90 days, then delete</option><option>1 year</option><option>Until deleted by an admin</option></select></div><p class="muted small">Members can download or delete their own data at any time from Settings.</p></div>
            <div class="card"><h3>Data location</h3><p class="small" style="margin:0">Stored in the EU (Frankfurt). Changing region is done by our support team and takes up to a week.</p></div>
            <div class="card"><h3>Documents</h3><div class="og-actions"><button class="btn ghost small">${ic("file-text")}Data processing agreement</button><button class="btn ghost small">${ic("file-text")}Subprocessors</button><button class="btn ghost small">${ic("file-text")}Security overview</button></div></div></div>`;
    };
    const render = () => {
        el.innerHTML = `<div class="og-page">
          ${OG.head("Admin!A1", "Northwind Logistics", "Company workspace on the Teams plan. Owners and admins can change these settings.", `<span class="chip">${ic("building-2")}Teams plan, 200 seats</span>`)}
          <div class="og-admin"><nav class="og-subnav" aria-label="Admin sections">${tabs.map((t) => `<button class="${ogAdm.tab === t[0] ? "on" : ""}" data-tab="${t[0]}">${ic(t[2])}${t[1]}</button>`).join("")}</nav><div class="og-pane">${pane()}</div></div></div>`;
        setLoc("Admin!" + ogAdm.tab, `=COUNTA(members)  182`);
    };
    el.onclick = (e) => {
        const t = e.target.closest("[data-tab]");
        if (t) { ogAdm.tab = t.dataset.tab; render(); return; }
        if (e.target.closest("#og-inv")) { ogAdm.invite = !ogAdm.invite; render(); return; }
        if (e.target.closest("#og-sendinv")) { ogAdm.invite = false; render(); $(".og-seatbar", el).insertAdjacentHTML("afterend", `<div class="tc-msg">${ic("circle-check")}Invites sent. They'll appear as Invited until accepted.</div>`); }
    };
    el.oninput = (e) => {
        if (e.target.id !== "og-q") return;
        ogAdm.q = e.target.value; render();
        const q = $("#og-q", el); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
    };
    render();
}

/* =================== ORG REPORT =================== */
function initOrgReport(el) {
    const teams = ["Finance", "Operations", "Sales ops", "People", "Supply chain"];
    const skills = ["Navigation", "Formulas", "Lookups", "SUMIFS", "PivotTables", "Charts", "Power Query", "Modelling"];
    const r = rnd(5);
    const heat = teams.map((t, ti) => skills.map((s, si) => Math.round(Math.max(8, Math.min(96, 70 - si * 6 + (ti === 0 ? 14 : 0) - (ti === 3 ? 18 : 0) + r() * 22)))));
    const weeks = Array.from({ length: 12 }, (_, i) => Math.round(40 + i * 7 + r() * 18));
    const st = { metric: "rating" };
    el.innerHTML = `<div class="og-page">
      ${OG.head("Report!A1", "Skills report", "Northwind Logistics, autumn term. Ratings come from first-try accuracy and speed on lessons, runs and cases, the same way each learner's own skill ratings work.", `<div class="og-filters"><select class="og-select"><option>Autumn term 2026</option><option>Last 30 days</option></select><button class="btn">${ic("download")}Export</button></div>`)}
      <div class="tc-kpis"><div><b class="mono">161</b><span>Active learners, 88% of seats</span></div><div><b class="mono">2,940</b><span>Lessons completed</span></div><div><b class="mono">38 min</b><span>Median practice per active learner per week</span></div><div><b class="mono">+21</b><span>Median skill rating change since September</span></div></div>
      <div class="og-two og-two-wide">
        <div class="card"><div class="og-mishead"><h3>Teams by skill</h3><span class="muted small">Median rating, 0 to 100</span></div>
          <table class="og-heat"><thead><tr><th></th>${skills.map((s) => `<th><span>${s}</span></th>`).join("")}</tr></thead><tbody>${teams.map((t, ti) => `<tr><th>${t}</th>${heat[ti].map((v) => `<td style="--v:${v}" title="${t}, ${v}"><span class="mono">${v}</span></td>`).join("")}</tr>`).join("")}</tbody></table>
          <p class="muted small" style="margin:10px 0 0">People has the most room to grow on formulas and lookups. Their default track is Excel foundations, which covers both.</p></div>
        <div class="card"><h3>Weekly active learners</h3><div class="og-bars">${weeks.map((w, i) => `<div><i style="height:${w / 1.6}%"></i><span class="mono">${i % 3 === 0 ? "W" + (i + 37) : ""}</span></div>`).join("")}</div>
          <div class="pl-kv" style="margin-top:12px"><span>Invited, never started</span><b class="mono">19</b><span>Inactive for 14+ days</span><b class="mono">12</b></div><button class="btn small" style="margin-top:10px">${ic("bell")}Remind inactive learners</button></div>
      </div>
      <div class="og-two">
        <div class="card"><h3>Measured speed on practice tasks</h3><p class="muted small" style="margin:0 0 10px">Median seconds per action in shortcut runs, first attempt in September compared with the last two weeks. Runs use the same tasks, so the numbers are comparable.</p>
          ${[["Jump and select a table", 6.8, 2.9], ["Fill a formula down a column", 9.4, 3.6], ["Filter and sort by two columns", 21.2, 11.8], ["Build a PivotTable from a range", 48, 27]].map((x) => `<div class="og-speed"><span>${x[0]}</span><div class="og-sp"><i class="a" style="width:${(x[1] / 50) * 100}%"></i><i class="b" style="width:${(x[2] / 50) * 100}%"></i></div><span class="mono small">${x[1]}s → <b>${x[2]}s</b></span></div>`).join("")}
          <div class="og-legend small muted"><span><i class="og-la"></i>September</span><span><i class="og-lb"></i>Last two weeks</span></div></div>
        <div class="card og-honest"><h3>What this report doesn't claim</h3><ul class="pl-list">
          <li>We don't estimate hours saved at work. Speed in a practice run is measured; speed in your own workbooks isn't.</li>
          <li>Ratings describe practice inside Cellwise. They're a good sign of skill, not a certification.</li>
          <li>Teams under five people are grouped with another team so individuals can't be identified.</li></ul>
          <p class="muted small" style="margin:10px 0 0">If you want to measure impact at work, we can help you set up a before-and-after task with your own files.</p></div>
      </div></div>`;
    setLoc("Report!A1", `=MEDIAN(ratings)  64`);
}

/* =================== PRICING (public) =================== */
function initPricing(el) {
    const st = { yearly: true, open: 0 };
    const plans = [
        { id: "free", name: "Free", m: "$0", y: "$0", per: "forever", desc: "Start learning and keep the daily habit.", f: ["Grid basics and Formatting worlds", "Daily formula and weekly cases", "Leagues", "3 shortcut runs a day"], cta: "Start learning", go: "onboarding" },
        { id: "pro", name: "Pro", m: "$12", y: "$9", per: "per month", desc: "Every world and track, with unlimited practice.", f: ["All 11 worlds and 5 tracks", "Unlimited runs and review deck", "MO-200 mock exams", "Past case solutions", "Certificates of completion"], cta: "Start a 14-day trial", go: "onboarding", hl: true },
        { id: "teams", name: "Teams", m: "$15", y: "$12", per: "per seat per month", desc: "For companies training analysts and operations staff.", f: ["Everything in Pro", "Assign lessons and runs", "Team skills report", "SSO, SCIM and admin roles"], cta: "Talk to us", go: "teams" },
        { id: "class", name: "Schools", m: "Free", y: "Free", per: "for verified teachers", desc: "Classes, assignments and mistake reports.", f: ["Up to 200 learners", "Lesson builder", "Gradebook export", "Google Classroom and LTI 1.3", "Young learner mode"], cta: "Apply as a teacher", go: "classsetup" },
    ];
    const faq = [
        ["Do I need Excel installed?", "No. Lessons run in a practice spreadsheet in your browser. A few shortcuts belong to the browser, such as closing a tab, and those are marked to practise in Excel itself."],
        ["What happens when a Pro trial ends?", "You move to Free and keep your progress, streak and achievements. Lessons beyond the first two worlds lock until you subscribe."],
        ["Is the Schools plan really free?", "Yes, for teachers at accredited schools and universities, up to 200 learners per teacher. We check with a school email address or a document."],
        ["Is the MO-200 track the official exam?", "No. It's practice mapped to the published exam objectives. You book the official exam separately through Microsoft's testing partner."],
        ["Can we pay by invoice?", "Teams plans with 25 seats or more can pay yearly by invoice, net 30."],
    ];
    const render = () => {
        el.innerHTML = `<div class="og-site">${OG.siteNav("pricing")}
          <section class="og-phero"><h1>Pricing</h1><p>Every plan includes the daily formula, weekly cases and leagues. Prices are in US dollars and exclude tax.</p>
            <div class="me-bill" role="group" aria-label="Billing period"><button class="${st.yearly ? "" : "on"}" data-bill="m">Monthly</button><button class="${st.yearly ? "on" : ""}" data-bill="y">Yearly <span class="chip good">Save up to 25%</span></button></div></section>
          <section class="og-pplans">${plans.map((p) => `<div class="og-pplan ${p.hl ? "hl" : ""}">${p.hl ? `<span class="og-pop">Most learners choose this</span>` : ""}<h3>${p.name}</h3><div class="me-price"><b class="mono">${st.yearly ? p.y : p.m}</b><span class="muted small">${p.per}${st.yearly && /\d/.test(p.y) && p.y !== "$0" ? ", billed yearly" : ""}</span></div><p class="small muted">${p.desc}</p><ul>${p.f.map((f) => `<li>${ic("check")}<span>${f}</span></li>`).join("")}</ul><button class="btn ${p.hl ? "primary" : ""}" data-go="${p.go}">${p.cta}</button></div>`).join("")}</section>
          <section class="og-psec"><h2>Questions</h2><div class="og-faq">${faq.map((q, i) => `<div class="og-q ${st.open === i ? "open" : ""}"><button data-q="${i}" aria-expanded="${st.open === i}">${q[0]}${ic(st.open === i ? "minus" : "plus")}</button>${st.open === i ? `<p>${q[1]}</p>` : ""}</div>`).join("")}</div></section>
          <p class="muted small og-ph">Prices are placeholders while pricing is decided.</p>
          ${OG.foot()}</div>`;
    };
    el.onclick = (e) => {
        const b = e.target.closest("[data-bill],[data-q]");
        if (!b) return;
        if (b.dataset.bill) st.yearly = b.dataset.bill === "y";
        if (b.dataset.q) st.open = st.open === +b.dataset.q ? -1 : +b.dataset.q;
        render();
    };
    render();
}

/* =================== TEAMS (public) =================== */
function initTeams(el) {
    const st = { sent: false };
    const render = () => {
        el.innerHTML = `<div class="og-site">${OG.siteNav("teams")}
          <section class="og-thero"><div><h1>Excel training your team will actually practise</h1><p>Short lessons in a real spreadsheet, assigned by managers and checked on the result. You see which skills improve and where people get stuck, team by team.</p>
            <div class="og-actions"><a class="btn primary big" href="#og-demo">Book a demo</a><button class="btn big" data-go="pricing">See pricing</button></div><p class="muted small">From $12 per seat per month on yearly plans. SSO and SCIM included.</p></div>
            <div class="og-tmock card" aria-hidden="true"><div class="og-mockh"><b>Finance team</b><span class="muted small">64 members</span></div>
              <table class="og-heat og-heat-sm"><thead><tr><th></th>${["Formulas", "Lookups", "SUMIFS", "Pivots", "Models"].map((s) => `<th><span>${s}</span></th>`).join("")}</tr></thead><tbody>${[["Analysts", [88, 81, 76, 70, 62]], ["Controllers", [84, 72, 80, 66, 48]], ["New hires", [61, 44, 38, 30, 22]]].map((r) => `<tr><th>${r[0]}</th>${r[1].map((v) => `<td style="--v:${v}"><span class="mono">${v}</span></td>`).join("")}</tr>`).join("")}</tbody></table>
              <div class="og-mockrow">${ic("triangle-alert")}<span class="small"><b>9 new hires</b> leave out FALSE in VLOOKUP. <span class="og-link">Assign a 5-minute review</span></span></div></div></section>
          <section class="og-tsec"><h2>How a team gets started</h2><ol class="og-how">${[["Invite people or turn on SSO", "Members join with their work account. Teams can sync from Okta, Entra ID or Google."], ["Pick a track for each team", "Excel foundations for operations, Financial modelling for analysts. Managers can assign extra lessons, runs and cases."], ["Everyone takes a placement check", "Ten minutes. People skip what they already know and start where it's useful."], ["Review progress monthly", "Skill ratings by team, measured speed on practice tasks, and the mistakes worth a session."]].map((s, i) => `<li><span class="mono">${i + 1}</span><div><b>${s[0]}</b><p class="muted small">${s[1]}</p></div></li>`).join("")}</ol></section>
          <section class="og-tsec og-feat">${[["table-2", "A real spreadsheet in every lesson", "Formulas, fill, shortcuts and formatting work the way they do in Excel. Any correct method passes."], ["keyboard", "Keyboard-first practice", "Shortcut runs on Windows or Mac layouts, timed against each person's own best."], ["search-check", "Mistakes you can act on", "Wrong answers grouped by cause, with a review you can assign in one click."], ["lock", "Built for IT review", "SAML SSO, SCIM, admin roles, EU or US data location and a signed DPA."]].map((f) => `<div><span class="og-fic">${ic(f[0])}</span><b>${f[1]}</b><p class="muted small">${f[2]}</p></div>`).join("")}</section>
          <section class="og-tsec og-demo" id="og-demo"><div><h2>Book a demo</h2><p class="muted">A 30-minute call with a walkthrough using your team's use cases. We reply within one working day.</p></div>
            <div class="card">${st.sent ? `<div class="og-joinok">${ic("circle-check")}</div><h3>Thanks, we've got your request</h3><p class="muted small">We'll email you within one working day with times for a call.</p>` : `
              <div class="og-row2"><label class="og-field"><b>Name</b><input class="og-input" required id="og-dn"></label><label class="og-field"><b>Work email</b><input class="og-input" type="email" id="og-de"></label></div>
              <div class="og-row2"><label class="og-field"><b>Company</b><input class="og-input"></label><label class="og-field"><b>Team size</b><select class="og-select"><option>10 to 50</option><option>51 to 200</option><option>201 to 1,000</option><option>More than 1,000</option></select></label></div>
              <label class="og-field"><b>What would you like the team to get better at?</b><textarea class="og-input og-ta" placeholder="For example: lookups and PivotTables for the month-end close"></textarea></label>
              <div class="og-err" id="og-derr" hidden>${ic("circle-x")}Add your name and a work email so we can reply.</div>
              <button class="btn primary" id="og-dsend">Request a demo</button>`}</div></section>
          ${OG.foot()}</div>`;
    };
    el.onclick = (e) => {
        if (!e.target.closest("#og-dsend")) return;
        const ok = $("#og-dn", el).value.trim() && /@.+\./.test($("#og-de", el).value);
        if (!ok) { $("#og-derr", el).hidden = false; return; }
        st.sent = true; render();
    };
    render();
}

/* =================== MOBILE COMPANION =================== */
const ogMob = { f: "=", res: null, card: 0, flip: false, rated: [] };
function initMobile(el) {
    const names = ["ada lovelace", "grace hopper", "alan turing"];
    const want = ["Lovelace, A.", "Hopper, G.", "Turing, A."];
    const keys = [["PROPER(", "fn"], ["UPPER(", "fn"], ["LEFT(", "fn"], ["TEXTAFTER(", "fn"], ["TEXTBEFORE(", "fn"], ["TRIM(", "fn"], ["A2", "ref"], ['" "', "str"], ['", "', "str"], ['"."', "str"], ["&", "op"], [",", "op"], ["(", "op"], [")", "op"], ["1", "num"], ["⌫", "del"]];
    const R = DATA.reviews;
    const phone = (title, inner, cls = "") => `<figure class="og-phonefig"><div class="og-phone ${cls}"><div class="og-notch"></div><div class="og-status"><span>9:41</span><span>${ic("signal")}${ic("wifi")}${ic("battery-full")}</span></div>${inner}</div><figcaption>${title}</figcaption></figure>`;
    const evalRows = () => {
        try {
            return names.map((n, i) => { const s = new Engine.Sheet({ A2: n }); s.set("B2", ogMob.f); return s.value("B2"); });
        } catch (err) { return ["#NAME?", "", ""]; }
    };
    const render = () => {
        const U = DATA.user;
        const out = ogMob.f.length > 1 ? evalRows() : ["", "", ""];
        const card = R[ogMob.card % R.length];
        const ans = typeof card.a === "string" ? card.a : (isMac() ? card.a.mac : card.a.win);
        el.innerHTML = `<div class="og-page og-mobpage">
          ${OG.head("Mobile!A1", "Mobile companion", "The phone app keeps the habit going between desk sessions: the daily formula, review cards and the streak. Full lessons stay on desktop, where there's a keyboard and room for a grid.")}
          <div class="og-phones">
            ${phone("Today", `<div class="og-m">
              <div class="og-mtop"><div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span></div><span class="og-mstat">${ic("flame")}${U.streak}</span><span class="og-mstat">${ic("sigma")}${U.xpWeek.toLocaleString()}</span></div>
              <h2>Good afternoon, ${U.first}</h2>
              <div class="og-mgoal"><div class="ring" style="--p:${Math.round((U.xpToday / U.dailyGoal) * 100)};width:54px;height:54px" data-l="${U.xpToday}/${U.dailyGoal}"></div><div><b>${U.dailyGoal - U.xpToday} XP to today's goal</b><span class="muted small">A review round is about 10 XP.</span></div></div>
              <button class="og-mcard"><span class="chip hi">4 due</span><b>Review cards</b><span class="muted small">About two minutes</span></button>
              <button class="og-mcard"><span class="chip">#${DATA.daily[0].n}</span><b>Daily formula: ${DATA.daily[0].title}</b><span class="muted small">${DATA.daily[0].players.toLocaleString()} players today</span></button>
              <div class="og-mcard og-mdesk">${ic("monitor")}<span class="small">Continue <b>Lock it with $</b> on your computer.</span></div>
              <nav class="og-mtabs">${[["home", "Today", 1], ["calendar-check", "Daily"], ["repeat", "Review"], ["medal", "League"], ["user", "Me"]].map((t) => `<span class="${t[2] ? "on" : ""}">${ic(t[0])}${t[1]}</span>`).join("")}</nav></div>`)}
            ${phone("Daily formula with the formula keypad", `<div class="og-m og-mdaily">
              <div class="og-mhead"><span>${ic("chevron-left")}</span><b>Daily #${DATA.daily[0].n}</b><span class="muted small mono">${Math.max(0, ogMob.f.length - 1)} chars</span></div>
              <p class="small">Turn each name into a tag like <b>Lovelace, A.</b> One formula for all three rows.</p>
              <table class="og-msheet"><thead><tr><th></th><th>A</th><th>B</th></tr></thead><tbody>${names.map((n, i) => `<tr><th>${i + 2}</th><td>${n}</td><td class="${ogMob.res ? (out[i] === want[i] ? "ok" : "bad") : ""}">${out[i] === null ? "" : out[i]}</td></tr>`).join("")}</tbody></table>
              <div class="og-mfx"><span class="fx">fx</span><code>${ogMob.f.length > 1 ? ogRefs(ogMob.f) : `<span class="muted">=</span>`}</code></div>
              ${ogMob.res ? `<div class="og-mres ${ogMob.res}">${ogMob.res === "ok" ? `${ic("circle-check")}Solved in ${ogMob.f.length - 1} characters. Median today is ${DATA.daily[0].median}.` : `${ic("circle-x")}Row ${out.findIndex((v, i) => v !== want[i]) + 2} shows "${out[out.findIndex((v, i) => v !== want[i])]}". Expected "${want[out.findIndex((v, i) => v !== want[i])]}".`}</div>` : ""}
              <div class="og-keypad" role="group" aria-label="Formula keypad">${keys.map((k) => `<button class="k-${k[1]}" data-key="${k[0].replace(/"/g, "&quot;")}">${k[1] === "fn" ? k[0].slice(0, -1) : k[0]}</button>`).join("")}<button class="k-check" data-key="check">Check</button></div>
              <button class="og-link small" data-key="fill">Fill in an answer</button></div>`)}
            ${phone("Review cards", `<div class="og-m">
              <div class="og-mhead"><span>${ic("x")}</span><div class="og-mprog"><i style="width:${(ogMob.rated.length / R.length) * 100}%"></i></div><span class="muted small mono">${ogMob.rated.length}/${R.length}</span></div>
              <button class="og-flip ${ogMob.flip ? "on" : ""}" data-flip aria-label="Flip card"><span class="chip">${card.kind}</span><b>${card.q}</b>${ogMob.flip ? `<div class="og-ans">${typeof card.a === "string" ? `<code>${ans}</code>` : keyStr(ans)}</div>` : `<span class="muted small">Tap to show the answer</span>`}</button>
              ${ogMob.flip ? `<div class="og-rate">${[["again", "Again", "Tomorrow"], ["good", "Good", "In 4 days"], ["easy", "Easy", "In 9 days"]].map((b) => `<button data-rate="${b[0]}"><b>${b[1]}</b><span>${b[2]}</span></button>`).join("")}</div>` : `<p class="muted small" style="text-align:center">Say the answer to yourself first, then check.</p>`}</div>`)}
            ${phone("Home screen widgets", `<div class="og-m og-mhome">
              <div class="og-widgets"><div class="og-w og-w2">${ic("flame")}<b class="mono">${U.streak}</b><span>day streak</span><div class="og-wweek">${["M", "T", "W", "T", "F", "S", "S"].map((d, i) => `<i class="${i < 3 ? "on" : i === 3 ? "now" : ""}">${d}</i>`).join("")}</div></div>
                <div class="og-w"><div class="ring" style="--p:60;width:46px;height:46px" data-l="30"></div><span>of 50 XP</span></div><div class="og-w"><span class="muted small">Daily</span><b>#${DATA.daily[0].n}</b><span>Not solved</span></div></div>
              <div class="og-apps">${Array.from({ length: 12 }, (_, i) => `<i style="background:${["#e2e7ed", "#cfd6df", "#dbe4ef"][i % 3]}"></i>`).join("")}</div></div>`, "og-wall")}
            ${phone("Lock screen reminder", `<div class="og-m og-mlock"><div class="og-time"><span>Thursday 26 November</span><b>19:00</b></div>
              <div class="og-notif"><div class="og-nh"><span class="mark"><i></i><i></i><i></i><i></i></span><b>Cellwise</b><span class="muted small">now</span></div><b>Your 23-day streak ends at midnight</b><span class="small">One review round keeps it. It takes about two minutes.</span></div>
              <div class="og-notif dim"><div class="og-nh"><span class="mark"><i></i><i></i><i></i><i></i></span><b>Cellwise</b><span class="muted small">2h ago</span></div><span class="small">Dr. Reyes assigned Reading errors, due 2 December.</span></div></div>`, "og-dark")}
          </div>
          <div class="og-two"><div class="card"><h3>What the phone app does</h3><ul class="pl-list"><li>Daily formula, with a keypad of functions, references and operators instead of a full keyboard.</li><li>Review cards for shortcuts, functions and concepts, on the same schedule as desktop.</li><li>Streak, daily goal, league standings and reminders.</li><li>Notifications for assignments and case results.</li></ul></div>
            <div class="card"><h3>What stays on desktop</h3><ul class="pl-list"><li>Path lessons, shortcut runs, cases and exams. They need a physical keyboard and a grid bigger than a phone.</li><li>Teacher and admin tools. A read-only class summary may come later.</li></ul><p class="muted small" style="margin:10px 0 0">Shortcut cards on the phone are recall only. Practice with real keys happens on desktop.</p></div></div>
        </div>`;
        setLoc("Mobile!A1", ogMob.f.length > 1 ? ogMob.f : "=PHONE()");
    };
    el.onclick = (e) => {
        const k = e.target.closest("[data-key]");
        if (k) {
            const v = k.dataset.key;
            if (v === "⌫") {
                const m = ogMob.f.match(/(PROPER\(|UPPER\(|LEFT\(|TEXTAFTER\(|TEXTBEFORE\(|TRIM\(|A2|" "|", "|"\."|.)$/);
                ogMob.f = ogMob.f.length > 1 ? ogMob.f.slice(0, -(m ? m[0].length : 1)) || "=" : "=";
                ogMob.res = null;
            } else if (v === "check") {
                const out = evalRows();
                ogMob.res = out.every((o, i) => o === want[i]) ? "ok" : "bad";
            } else if (v === "fill") { ogMob.f = '=PROPER(TEXTAFTER(A2," "))&", "&UPPER(LEFT(A2))&"."'; ogMob.res = null; }
            else { ogMob.f += v; ogMob.res = null; }
            render();
            if (ogMob.res === "ok") burst($(".k-check", el));
            return;
        }
        if (e.target.closest("[data-flip]")) { ogMob.flip = !ogMob.flip; render(); return; }
        const r = e.target.closest("[data-rate]");
        if (r) { ogMob.rated.push(r.dataset.rate); if (ogMob.rated.length >= R.length) ogMob.rated = []; ogMob.card++; ogMob.flip = false; render(); }
    };
    render();
}

/* =================== COMMAND PALETTE =================== */
function initPalette(el) {
    const items = [];
    DATA.worlds.forEach((w) => w.lessons.forEach((l) => items.push({ g: "Lessons", t: l.t, d: `${w.name}, lesson ${w.lessons.indexOf(l) + 1}`, ic: l.boss ? "swords" : "book-open", go: l.state === "now" ? "play" : "map", p: l.state === "now" ? { lesson: "lock-it" } : { world: w.n }, lock: l.state === "locked" })));
    DATA.functions.forEach((f) => items.push({ g: "Functions", t: f.name, d: f.syntax, ic: "function-square", go: "reference", p: { fn: f.name } }));
    DATA.shortcuts.forEach((s) => items.push({ g: "Shortcuts", t: s.action, d: s.group, ic: "keyboard", keys: isMac() ? s.mac : s.win, go: "shortcuts", p: {} }));
    REG.filter((s) => !["palette"].includes(s.id) && s.group !== "Earlier").forEach((s) => items.push({ g: "Go to", t: s.label, d: s.group, ic: s.icon || "arrow-right", go: s.id, p: {} }));
    const st = { q: "", i: 0, open: true };
    const score = (it, q) => {
        const t = it.t.toLowerCase(), d = (it.d || "").toLowerCase();
        if (t.startsWith(q)) return 3; if (t.includes(q)) return 2; if (d.includes(q)) return 1; return 0;
    };
    const results = () => {
        const q = st.q.trim().toLowerCase();
        if (q.startsWith("=")) return [];
        if (!q) return [{ g: "Recent", t: "Lock it with $", d: "Formulas, lesson 5", ic: "history", go: "play", p: { lesson: "lock-it" } }, { g: "Recent", t: "XLOOKUP", d: "XLOOKUP(lookup_value, lookup_array, return_array, ...)", ic: "history", go: "reference", p: { fn: "XLOOKUP" } }, { g: "Recent", t: "Leagues", d: "Compete", ic: "history", go: "leagues", p: {} }, ...items.filter((x) => x.g === "Go to").slice(0, 6)];
        return items.map((x) => ({ x, s: score(x, q) })).filter((r) => r.s).sort((a, b) => b.s - a.s).slice(0, 40).map((r) => r.x).sort((a, b) => ["Lessons", "Functions", "Shortcuts", "Go to"].indexOf(a.g) - ["Lessons", "Functions", "Shortcuts", "Go to"].indexOf(b.g));
    };
    const calc = () => {
        try { const s = new Engine.Sheet({ A1: 4, A2: 8, A3: 15 }); s.set("Z1", st.q.trim()); const v = s.value("Z1"); return v === null ? "" : fmtValue(v); } catch (e) { return "#VALUE!"; }
    };
    const render = () => {
        const R = results();
        st.i = Math.min(st.i, Math.max(0, R.length - 1));
        let lastG = "";
        el.innerHTML = `<div class="og-page og-palpage">
          ${OG.head("Search!A1", "Search and commands", `Press ${K(["Ctrl", "K"], ["Cmd", "K"])} anywhere to search lessons, functions, shortcuts and screens. Start with = to calculate. Arrow keys move, Enter opens, Esc closes.`)}
          <div class="og-palbg">${st.open ? `<div class="og-pal" role="dialog" aria-label="Search">
            <div class="og-palin">${ic(st.q.trim().startsWith("=") ? "sigma" : "search")}<input id="og-pq" data-autofocus value="${st.q.replace(/"/g, "&quot;")}" placeholder="Search lessons, functions, shortcuts or type =" aria-label="Search" autocomplete="off"><span class="kbd">Esc</span></div>
            <div class="og-palres" role="listbox">${st.q.trim().startsWith("=") ? `<div class="og-calc"><div class="muted small">Calculated with A1:A3 = 4, 8, 15</div><div class="og-fbar"><span class="fx">fx</span><code>${ogRefs(st.q.trim())}</code></div><b class="mono">${st.q.trim().length > 1 ? calc() : ""}</b><span class="muted small">Press Enter to open this formula in the sandbox.</span></div>`
              : R.length ? R.map((r, k) => { const h = r.g !== lastG ? `<div class="og-palg">${r.g}</div>` : ""; lastG = r.g; return `${h}<button class="og-pali ${k === st.i ? "on" : ""}" data-k="${k}" role="option" aria-selected="${k === st.i}">${ic(r.ic)}<span class="og-palt"><b>${r.t}</b><span class="muted small">${r.d || ""}</span></span>${r.lock ? `<span class="muted small">${ic("lock")}Locked</span>` : ""}${r.keys ? keyStr(r.keys) : ""}${k === st.i ? `<span class="kbd">↵</span>` : ""}</button>`; }).join("")
              : `<div class="og-palempty">${ic("search-x")}<b>Nothing matches "${st.q}"</b><span class="muted small">Try a function name like SUMIFS, or a task like "fill down".</span></div>`}</div>
            <div class="og-palfoot small muted"><span>${combo(["↑"])}${combo(["↓"])} move</span><span>${combo(["Enter"])} open</span><span>${combo(["="])} calculate</span></div></div>`
            : `<button class="btn" id="og-palopen">${ic("search")}Open search ${K(["Ctrl", "K"], ["Cmd", "K"])}</button>`}</div></div>`;
        const inp = $("#og-pq", el);
        if (inp) { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); }
        const on = $(".og-pali.on", el);
        if (on) on.scrollIntoView({ block: "nearest" });
        st.R = R;
    };
    const open = (r) => { if (!r) return; if (r.lock) { go("map", r.p); return; } go(r.go, r.p); };
    el.oninput = (e) => { if (e.target.id === "og-pq") { st.q = e.target.value; st.i = 0; render(); } };
    el.onclick = (e) => {
        const b = e.target.closest("[data-k]");
        if (b) open(st.R[+b.dataset.k]);
        if (e.target.closest("#og-palopen")) { st.open = true; render(); }
    };
    OG.onKey(el, (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); st.open = true; render(); return; }
        if (!st.open) return;
        if (e.key === "Escape") { st.open = false; render(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); st.i = Math.min(st.i + 1, st.R.length - 1); render(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); st.i = Math.max(st.i - 1, 0); render(); }
        else if (e.key === "Enter" && e.target.id === "og-pq") { e.preventDefault(); if (st.q.trim().startsWith("=")) go("sandbox", { f: st.q.trim() }); else open(st.R[st.i]); }
    });
    render();
    setLoc("Search!A1", `=SEARCH("")`);
}

/* =================== STATES GALLERY =================== */
function initStates(el) {
    const S = [
        { g: "Empty", where: "Class roster", ic: "users", t: "No learners yet", b: "Share the join code <span class=\"mono\">7KQ-42M</span> or send invites. Learners appear here as they join.", a: [["Invite learners", "classsetup", 1], ["Copy join code"]] },
        { g: "Empty", where: "Review", ic: "calendar-check", t: "Nothing to review today", b: "Your next five cards are due tomorrow. A shortcut run is a good way to use the time.", a: [["Start a shortcut run", "keys", 1]] },
        { g: "Empty", where: "Assignments, learner", ic: "clipboard-check", t: "No assignments due", b: "Dr. Reyes hasn't set anything new. Work from your path counts towards the class league.", a: [["Continue your path", "map", 1]] },
        { g: "Empty", where: "Search", ic: "search-x", t: "Nothing matches \"vlokup\"", b: "Did you mean <b>VLOOKUP</b>? You can also search for a task, such as \"find a price\".", a: [["Search for VLOOKUP", "reference", 1]] },
        { g: "Loading", where: "Lesson", skel: true, t: "Loading the lesson", b: "The sheet loads first so you can start reading the task." },
        { g: "Loading", where: "Case leaderboard", skel2: true, t: "Loading results", b: "" },
        { g: "Error", where: "Lesson", ic: "triangle-alert", tone: "bad", t: "This lesson didn't load", b: "Your progress up to step 2 is saved. Check your connection and try again; if it keeps happening, we've logged the error and you can skip to the next lesson.", a: [["Try again", null, 1], ["Back to path", "map"]] },
        { g: "Error", where: "Check", ic: "circle-alert", tone: "bad", t: "We couldn't check your answer", b: "The checker timed out on a very long formula. Your work is still in the sheet. Press Check again, or shorten the formula.", a: [["Check again", null, 1]] },
        { g: "Offline", where: "Any screen", ic: "wifi-off", tone: "warn", t: "You're offline", b: "Lessons you've opened keep working and your answers are saved on this device. Leagues, cases and the daily formula need a connection. We'll sync when you're back online.", a: [["Keep going offline", null, 1]] },
        { g: "Offline", where: "Case", ic: "cloud-off", tone: "warn", t: "Your case answers are waiting to send", b: "Level 3 was answered at 14:02 and will be timed from then, not from when it reaches us.", a: [["Retry now", null, 1]] },
        { g: "Permission", where: "Assignment", ic: "lock", t: "This assignment has closed", b: "Dr. Reyes closed it on 20 November. You can still practise the lesson; your score won't change.", a: [["Practise the lesson", "map", 1]] },
        { g: "Permission", where: "World on Free", ic: "lock-keyhole", t: "Lookups is part of Pro", b: "Free includes Grid basics and Formatting. Your progress stays if you upgrade later.", a: [["See plans", "plans", 1], ["Try one Lookups lesson"]] },
        { g: "Permission", where: "Teacher view", ic: "shield", t: "You don't have access to this class", b: "Only teachers of Business Analytics 210 can see its gradebook. Ask the class owner to add you as a co-teacher.", a: [["Request access", null, 1]] },
        { g: "Permission", where: "Keyboard", ic: "keyboard-off", tone: "warn", t: "Your browser keeps Ctrl+W", b: "Browsers reserve a few shortcuts, so this step is marked to practise in Excel or the desktop app. It won't count against you.", a: [["Skip this shortcut", null, 1], ["Get the desktop app"]] },
        { g: "Account", where: "Session", ic: "log-out", t: "You've been signed out", b: "For security, sessions end after 30 days. Your unsent answers are kept on this device until you sign in.", a: [["Sign in again", null, 1]] },
        { g: "Account", where: "Class", ic: "archive", t: "This class is archived", b: "Business Analytics 205 ended on 30 April. Scores are read-only. Learners keep their own progress.", a: [["Export gradebook"], ["Duplicate for a new term", "classsetup", 1]] },
    ];
    const groups = [...new Set(S.map((s) => s.g))];
    el.innerHTML = `<div class="og-page">
      ${OG.head("States!A1", "Empty, loading, error and permission states", "Each state says what happened and what the person can do next. Errors don't apologise and never leave someone without a way forward.")}
      ${groups.map((g) => `<section><h2 class="og-h2">${g}</h2><div class="og-states">${S.filter((s) => s.g === g).map((s) => `<div class="og-state ${s.tone || ""}"><div class="og-swhere muted small">${s.where}</div>
        ${s.skel ? `<div class="og-skel"><i style="width:40%"></i><i style="width:80%"></i><div class="og-skgrid">${Array.from({ length: 18 }, () => "<i></i>").join("")}</div></div>` : s.skel2 ? `<div class="og-skel">${Array.from({ length: 5 }, (_, i) => `<div class="og-skrow"><i style="width:18px"></i><i style="width:${60 - i * 6}%"></i><i style="width:40px"></i></div>`).join("")}</div>` : `<span class="og-sic">${ic(s.ic)}</span>`}
        <b>${s.t}</b>${s.b ? `<p class="small">${s.b}</p>` : ""}
        ${s.a ? `<div class="og-actions">${s.a.map((a) => `<button class="btn small ${a[2] ? "primary" : "ghost"}" ${a[1] ? `data-go="${a[1]}"` : ""}>${a[0]}</button>`).join("")}</div>` : ""}</div>`).join("")}</div></section>`).join("")}
    </div>`;
    setLoc("States!A1", `=COUNTA(states)  ${S.length}`);
}

screen({ id: "misconceptions", label: "Common mistakes", group: "Teach", icon: "search-check", tab: "teacher", order: 5, init: initMisconceptions });
screen({ id: "gradebook", label: "Gradebook", group: "Teach", icon: "sheet", tab: "teacher", order: 6, init: initGradebook });
screen({ id: "classsetup", label: "New class", group: "Teach", icon: "circle-plus", parent: "teach", init: initClassSetup });
screen({ id: "classjoin", label: "Join a class", group: "Learn", icon: "log-in", chrome: false, init: initClassJoin });
screen({ id: "orgadmin", label: "Company admin", group: "Org", icon: "building-2", init: initOrgAdmin });
screen({ id: "orgreport", label: "Company skills report", group: "Org", icon: "chart-column", init: initOrgReport });
screen({ id: "pricing", label: "Pricing page", group: "Site", icon: "tag", chrome: false, init: initPricing });
screen({ id: "teams", label: "For teams page", group: "Site", icon: "briefcase", chrome: false, init: initTeams });
screen({ id: "mobile", label: "Mobile companion", group: "Mobile", icon: "smartphone", init: initMobile });
screen({ id: "palette", label: "Search and commands", group: "Overview", icon: "command", init: initPalette });
screen({ id: "states", label: "Empty and error states", group: "Overview", icon: "layout-template", init: initStates });
