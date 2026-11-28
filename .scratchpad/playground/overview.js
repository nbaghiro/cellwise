/* Overview: product map of every surface, and the lesson types gallery. */

const OV_NOTES = {
    home: "Where a learner lands: continue strip, courses and every unit.",
    map: "The path for one unit, laid out as cells on a sheet.",
    unit: "One unit: its lessons, their type mix, practice and the checkpoint.",
    course: "A course page: units, outcomes, time and certificate.",
    tracks: "Role-based orders of units for office, finance, data, students and teachers.",
    placement: "An adaptive test that marks units you already know.",
    onboarding: "First run: goal, platform, daily goal, first lesson.",
    review: "Spaced review of what you learned recently.",
    play: "The lesson player. Every lesson type runs inside it.",
    project: "A multi-sheet capstone with milestones.",
    exam: "A timed mock exam in the MO-200 style.",
    examresult: "Exam score by objective with what to review.",
    lessontypes: "Every lesson type, playable, grouped by what it is for.",
    practice: "Weak skills, generated sets, drills and review in one place.",
    sandbox: "A free sheet with the function reference beside it.",
    shortcuts: "Shortcut trainer and personal bests.",
    keys: "A timed shortcut run on real tasks.",
    daily: "The daily formula puzzle, scored on length.",
    dailyarchive: "Every past daily puzzle.",
    reference: "Function reference with live examples.",
    cases: "Weekly multi-level cases in the esports style.",
    arena: "Playing a live case.",
    caseresult: "Case leaderboard and solution reveal.",
    leagues: "Weekly XP league.",
    weekend: "League week close: promotion, stay or demotion.",
    share: "Share cards for puzzles, cases, streaks and certificates.",
    friends: "Following, activity and friend challenges.",
    skills: "Skill ratings per topic, shown as a sheet.",
    xp: "How XP is earned, with a calculator.",
    streak: "Streak calendar, freezes and repair.",
    quests: "Daily, weekly and monthly quests.",
    achievements: "Badges with tiers and rarity.",
    moments: "Every celebration and state moment, triggerable.",
    certs: "Certificates earned and in progress.",
    profile: "Your public profile and activity.",
    settings: "Account, learning, notifications and privacy.",
    plans: "Plan and billing for an individual.",
    notifs: "Notification centre, push and email previews.",
    teach: "Class dashboard for a teacher.",
    assignments: "Assignments and their results.",
    learner: "One learner's progress, for a teacher.",
    builder: "Authoring a lesson as a sheet.",
    misconceptions: "Common wrong answers across a class, with a fix to assign.",
    gradebook: "Grades by assignment, export and LMS sync.",
    classsetup: "Creating a class and inviting learners.",
    classjoin: "A learner joining a class with a code.",
    orgadmin: "Seats, SSO, roles and billing for a company.",
    orgreport: "Skills across teams for a company.",
    landing: "The public home page.",
    pricing: "Public pricing.",
    teams: "The page for teams and companies.",
    certverify: "Public certificate verification.",
    system: "Components, cell states and rules.",
    mobile: "The mobile companion: daily, review and keypad.",
    overview: "This page.",
    curriculum: "Units by lesson type, hours and what's free.",
    content: "The content model behind every lesson.",
    palette: "Search and commands with Cmd+K.",
    states: "Empty, loading, error and offline states.",
};

const OV_JOURNEY = [
    { t: "Discover", d: "Someone finds the product and decides to try it.", ids: ["landing", "teams", "pricing", "certverify"] },
    { t: "Start", d: "Set a goal, skip what they know, finish a first lesson.", ids: ["onboarding", "placement", "classjoin"] },
    { t: "Learn", d: "The daily loop: continue the path, a few minutes a day.", ids: ["home", "course", "unit", "map", "play", "review"] },
    { t: "Practise", d: "Strengthen weak skills and build speed.", ids: ["practice", "shortcuts", "keys", "daily", "sandbox", "reference"] },
    { t: "Compete", d: "Weekly reasons to come back, all opt-in.", ids: ["cases", "arena", "leagues", "weekend", "friends", "share"] },
    { t: "Prove", d: "Checkpoints, projects, exams and certificates.", ids: ["project", "exam", "examresult", "certs"] },
    { t: "Teach", d: "Assign, watch where a class gets stuck, fix it.", ids: ["teach", "assignments", "misconceptions", "gradebook", "builder"] },
];

function ovCard(s) {
    return `<button class="ov-s" data-go="${s.id}"><span class="ov-ic">${ic(s.icon || "square")}</span><span class="ov-t"><b>${s.label}</b><span>${OV_NOTES[s.id] || ""}</span></span></button>`;
}

function initOverview(el) {
    const byGroup = GROUPS.filter((g) => g !== "Earlier").map((g) => ({ g, items: REG.filter((s) => s.group === g) })).filter((x) => x.items.length);
    const n = REG.filter((s) => s.group !== "Earlier").length;
    el.innerHTML = `
    <div class="ov">
      <header class="ov-head">
        <div class="muted small mono">Overview!A1</div>
        <h1>Cellwise playground</h1>
        <p>Every surface the product needs, in the Analyst theme, with demo data. ${n} screens and ${LTYPES.length} lesson types. Use the bar above to jump anywhere, or start from a stage of the journey below.</p>
        <div class="ov-cta"><button class="btn primary" data-go="home">${ic("house")}Open the learner home</button><button class="btn" data-go="lessontypes">${ic("layers")}See every lesson type</button><button class="btn" data-go="play" data-p='{"lesson":"xlookup-intro"}'>${ic("play")}Play a full lesson</button><button class="btn" data-go="teach">${ic("users")}Open the teacher view</button></div>
      </header>

      <section>
        <h2>The journey</h2>
        <div class="ov-journey">${OV_JOURNEY.map((j, k) => `<div class="ov-stage"><div class="ov-step"><span class="mono">${k + 1}</span><b>${j.t}</b></div><p>${j.d}</p>${j.ids.map((id) => REG.find((s) => s.id === id)).filter(Boolean).map((s) => `<button class="ov-chip" data-go="${s.id}">${ic(s.icon)}${s.label}</button>`).join("")}</div>`).join("")}</div>
      </section>

      <section>
        <h2>Loops that bring people back</h2>
        <div class="ov-loops">
          <div class="card"><h3>Every day</h3><p>Continue one lesson or a review, play the daily puzzle, keep the streak. About 5 to 15 minutes.</p><div class="ov-flow mono">Home → lesson → goal reached → daily puzzle</div></div>
          <div class="card"><h3>Every week</h3><p>The league closes on Sunday and a new case opens on Monday. Quests reset on Monday too.</p><div class="ov-flow mono">Case → league week close → quests</div></div>
          <div class="card"><h3>Every month or so</h3><p>Finish a unit checkpoint, raise a skill rating, earn a certificate when a course is done.</p><div class="ov-flow mono">Checkpoint → certificate → share</div></div>
          <div class="card"><h3>For a class</h3><p>A teacher assigns, the class works, the misconception report says what to fix next.</p><div class="ov-flow mono">Assign → results → review assigned</div></div>
        </div>
      </section>

      <section>
        <h2>Every surface</h2>
        <div class="ov-groups">${byGroup.map((x) => `<div class="ov-group"><h3>${x.g} <span class="muted">${x.items.length}</span></h3>${x.items.map(ovCard).join("")}</div>`).join("")}</div>
      </section>
    </div>`;
    setLoc("Overview!A1", `=COUNTA(screens) ${n}`);
}

function initLessonTypes(el) {
    const mix = LESSONS["xlookup-intro"];
    const typeOf = (id) => LTYPES.find((t) => t.id === id);
    el.innerHTML = `
    <div class="ov">
      <header class="ov-head">
        <div class="muted small mono">LessonTypes!A1</div>
        <h1>Lesson types</h1>
        <p>A lesson is a short run of steps, and each step has a type. Most steps happen in a live sheet and are checked on the result, so any correct method passes. Click any type to play a short demo of it.</p>
      </header>

      ${mix ? `<section class="card ov-anatomy">
        <div class="ov-an-head"><div><h2>One lesson, several types</h2><p class="muted">${mix.title}, ${mix.where || ""}. A typical lesson opens with a concept, guides the first attempt, asks the learner to apply it alone, then ends with quick recall.</p></div><button class="btn primary" data-go="play" data-p='{"lesson":"xlookup-intro","exit":"lessontypes"}'>${ic("play")}Play this lesson</button></div>
        <ol class="ov-an-steps">${mix.steps.map((s) => { const t = typeOf(s.type); return `<li><span class="ov-an-type">${ic(t ? t.icon : "square")}${t ? t.label : s.type}</span><b>${s.title}</b></li>`; }).join("")}</ol>
      </section>` : ""}

      ${LFAMILIES.map((f) => {
        const items = LTYPES.filter((t) => t.family === f.id);
        if (!items.length) return "";
        return `<section><div class="ov-fam"><h2>${f.label}</h2><p class="muted">${f.desc}</p></div>
          <div class="ov-types">${items.map((t) => `
            <article class="ov-type">
              <div class="ov-type-h"><span class="ov-ic">${ic(t.icon || "square")}</span><b>${t.label}</b>${t.mobile ? `<span class="chip" title="Works on the mobile companion">${ic("smartphone")}Mobile</span>` : ""}</div>
              <p>${t.desc || ""}</p>
              ${t.how ? `<div class="ov-kv"><span>How it works</span><div>${t.how}</div></div>` : ""}
              ${t.checks ? `<div class="ov-kv"><span>How it's checked</span><div>${t.checks}</div></div>` : ""}
              ${t.used ? `<div class="ov-kv"><span>Where it appears</span><div>${t.used}</div></div>` : ""}
              ${t.xp ? `<div class="ov-kv"><span>XP</span><div>${t.xp}</div></div>` : ""}
              <div class="ov-type-f"><span class="ov-btns">${t.open ? `<button class="btn ghost" data-go="${t.open}">${ic("maximize-2")}Full screen</button>` : ""}<button class="btn" data-go="play" data-p='{"type":"${t.id}"}'>${ic("play")}Try it</button></span></div>
            </article>`).join("")}</div></section>`;
      }).join("")}
      ${LTYPES.length ? "" : `<div class="card">No lesson types are loaded yet.</div>`}
    </div>`;
    setLoc("LessonTypes!A1", `=COUNTA(types) ${LTYPES.length}`);
}

screen({ id: "overview", label: "Product map", group: "Overview", icon: "layout-grid", init: initOverview });
screen({ id: "lessontypes", label: "Lesson types", group: "Lessons", icon: "layers", init: initLessonTypes });
