/* Demo data for the simple playground. Courses group units, units hold exercises, and every
   exercise is open from the start. Finishing an exercise earns its badge; finishing every
   exercise in a unit earns the unit badge; finishing every unit in a course earns the course badge. */
const SP = (() => {
    const me = { name: "Jordan Lee", first: "Jordan", initials: "JL", handle: "jordanlee", joined: "2 September 2026" };

    // name, blurb, icon, badge colour, exercises [title, short description]
    const U = [
        ["Grid basics", "Moving, selecting and entering data without fighting the grid.", "layout-grid", "#2f5f8f", [
            ["Cells and ranges", "Name any cell or block of cells by its address."], ["Moving around", "Jump to the edges of your data with the keyboard."], ["Selecting fast", "Select a whole table, row or column without dragging."],
            ["Entering data", "Enter, Tab and Ctrl+Enter, and when to use each."], ["Dates are numbers", "Why a date can be added to and subtracted from."], ["AutoFill and series", "Fill months, weekdays and number patterns."],
            ["Flash Fill", "Split and join text by showing one example."], ["Paste Special", "Paste values, formats or a transposed copy."], ["Rows, columns, sheets", "Insert, hide and group without breaking anything."],
            ["Freeze panes", "Keep the headers in view while you scroll."], ["Case: Shelter intake", "A timed case on a real intake sheet."]]],
        ["Formatting", "Number formats, conditional formatting and tables that stay tidy.", "paintbrush", "#8a5a2e", [
            ["Number formats", "Currency, percent and dates from the keyboard."], ["Custom formats", "Show 1.2M, hide zeros and colour negatives."], ["Alignment and wrap", "Make long labels readable."],
            ["Borders and styles", "Totals rows and input cells that look the part."], ["Conditional formatting", "Highlight the cells that need attention."], ["Colour scales and data bars", "See the pattern in a column of numbers."],
            ["Formula-based rules", "Highlight whole rows with your own rule."], ["Tables", "Turn a range into a table that grows with your data."], ["Structured references", "Read and write formulas like =Sales[Amount]."],
            ["Case: Gym roster", "A timed case on a members list."]]],
        ["Formulas", "Operators, references and errors. Write a formula once and fill it down without it breaking.", "sigma", "#0b3d6e", [
            ["Order of operations", "Why =2+3*4 is 14, and where brackets change it."], ["Joining text", "The & operator and readable labels."], ["Comparing values", "TRUE and FALSE, and how they count."],
            ["Fill down", "Write one formula and copy it down a column."], ["Lock it with $", "Keep one reference fixed while the rest move."], ["Mixed references", "Lock only the row or only the column."],
            ["Reading errors", "What #DIV/0!, #N/A and #REF! are telling you."], ["Named ranges", "Give a cell a name and use it in formulas."], ["Trace a formula", "Follow precedents and dependents."],
            ["Fix the budget", "Find and fix four broken formulas."], ["Other sheets", "Refer to cells on another sheet."], ["Case: Café books", "A timed case on a café's monthly books."]]],
        ["Functions", "The functions most jobs use every day, and how to combine them.", "square-function", "#16706a", [
            ["SUM, AVERAGE, COUNT", "The three you'll use every day."], ["MIN, MAX, LARGE", "Find the top and bottom values."], ["Rounding", "ROUND, ROUNDUP and when rounding hides money."],
            ["IF", "Return one value or another."], ["AND, OR, NOT", "Combine tests in one formula."], ["IFS and SWITCH", "Many outcomes without nesting."],
            ["SUMIFS", "Add the rows that meet several conditions."], ["COUNTIFS", "Count the rows that meet several conditions."], ["AVERAGEIFS", "Average by group."],
            ["Text functions", "LEFT, MID, TEXTBEFORE and friends."], ["Date functions", "EOMONTH, NETWORKDAYS and EDATE."], ["Case: Bakery orders", "A timed case on a bakery's orders."]]],
        ["Lookups", "Find a value in one table and bring it into another.", "search", "#a24b2a", [
            ["VLOOKUP exact match", "The classic, and the FALSE it needs."], ["The approximate-match trap", "Why VLOOKUP returned the wrong price."], ["INDEX and MATCH", "Look up in any direction."],
            ["Look it up", "XLOOKUP from first principles."], ["When nothing is found", "Say what to show when a lookup misses."], ["Two-way lookups", "Find a value by row and column."],
            ["XMATCH", "Find a position, then use it."], ["Lookups across sheets", "Bring prices in from another sheet."], ["Case: Parts catalogue", "A timed case on a parts list."]]],
        ["Dynamic arrays", "One formula, many results. FILTER, SORT, UNIQUE and LET.", "brackets", "#3f6e4a", [
            ["Spilling", "One formula fills many cells."], ["FILTER", "Return only the rows you need."], ["SORT and SORTBY", "Sort with a formula."],
            ["UNIQUE", "A list of distinct values that stays current."], ["SEQUENCE", "Generate numbers, dates and grids."], ["LET", "Name parts of a long formula."],
            ["LAMBDA", "Write your own function."], ["VSTACK and HSTACK", "Combine ranges into one."], ["GROUPBY", "A pivot in one formula."], ["Case: Festival tickets", "A timed case on ticket sales."]]],
        ["Data tools", "Sort, filter, validate and clean data someone else made.", "filter", "#5f7316", [
            ["Sort", "Sort by several columns."], ["Filter", "Show only the rows you need."], ["Remove duplicates", "Keep one of each."], ["Data validation", "Stop bad entries before they happen."],
            ["Dependent dropdowns", "A second list that follows the first."], ["Text to Columns", "Split one column into several."], ["Cleaning text", "Spaces, case and numbers stored as text."], ["Case: Messy CRM export", "A timed case on a real export."]]],
        ["PivotTables", "Summarise thousands of rows in a few clicks.", "table-2", "#8c6a1c", [
            ["Your first PivotTable", "Totals by region in four clicks."], ["Rows, columns, values", "Arrange fields to answer a question."], ["Grouping dates", "Months and quarters from daily data."],
            ["Show Values As", "Percent of total and running totals."], ["Calculated fields", "Add your own measure."], ["Slicers", "Buttons that filter a pivot."], ["Timelines", "Filter by date range."],
            ["GETPIVOTDATA", "Pull one number out of a pivot."], ["Case: Coffee chain", "A timed case on store sales."]]],
        ["Charts", "Pick the right chart and make it say one thing.", "chart-column", "#2c6a86", [
            ["Choosing a chart", "Match the chart to the question."], ["Column and bar", "Compare categories."], ["Line charts", "Show change over time."], ["Combo and secondary axis", "Two measures on one chart."],
            ["Scatter", "Show a relationship."], ["Waterfall", "Explain how a total changed."], ["Sparklines", "Tiny charts in cells."], ["Dynamic charts", "Charts that grow with the data."], ["Case: Board dashboard", "A timed case building a dashboard."]]],
        ["Power Query", "Repeatable cleaning: import, reshape and refresh.", "workflow", "#5a5f8f", [
            ["Importing data", "Bring in a CSV the repeatable way."], ["Cleaning steps", "Steps that run again next month."], ["Unpivot", "Turn a wide table into a long one."], ["Merge queries", "Join two tables."],
            ["Append queries", "Stack monthly files."], ["Refresh", "Update everything with one click."], ["Case: Monthly reports", "A timed case on twelve monthly files."]]],
        ["Modelling", "Build models other people can read, check and change.", "landmark", "#3d4a5c", [
            ["Layout conventions", "Inputs, calculations and outputs."], ["Inputs and assumptions", "One place for every number you might change."], ["Scenarios", "Switch between base, best and worst cases."],
            ["Data tables", "See a result across many inputs at once."], ["Goal Seek", "Find the input that gives the answer you need."], ["Error checks", "Make a model tell you when it's wrong."],
            ["Three statements", "Link income, balance sheet and cash flow."], ["Case: Startup model", "A timed case on a startup's first model."]]],
    ];

    // main exercise format per unit, cycled across its exercises
    const FORMATS = {
        1: ["guided", "drill", "drill", "guided", "predict", "guided", "clean", "guided", "guided", "guided"],
        2: ["format", "format", "format", "format", "format", "format", "guided", "guided", "guided"],
        3: ["predict", "guided", "explore", "guided", "guided", "guided", "fix", "guided", "predict", "fix", "guided"],
        4: ["guided", "guided", "explore", "challenge", "challenge", "assemble", "challenge", "challenge", "challenge", "clean", "guided"],
        5: ["guided", "fix", "assemble", "guided", "guided", "challenge", "guided", "guided"],
        6: ["explore", "challenge", "guided", "guided", "guided", "assemble", "challenge", "guided", "pivot"],
        7: ["guided", "guided", "clean", "choice", "guided", "clean", "clean"],
        8: ["pivot", "pivot", "pivot", "pivot", "pivot", "choice", "choice", "guided"],
        9: ["chart", "chart", "chart", "chart", "chart", "chart", "guided", "chart"],
        10: ["clean", "clean", "clean", "guided", "guided", "choice"],
        11: ["concept", "guided", "explore", "explore", "explore", "fix", "guided"],
    };
    const LESSON = { "w3e5": "lock-it", "w5e4": "xlookup-intro" };
    const EX_ICONS = {"Cells and ranges": "grid-3x3", "Moving around": "move", "Selecting fast": "square-dashed", "Entering data": "keyboard", "Dates are numbers": "calendar-days", "AutoFill and series": "arrow-down-to-line", "Flash Fill": "zap", "Paste Special": "clipboard-paste", "Rows, columns, sheets": "rows-3", "Freeze panes": "snowflake", "Case: Shelter intake": "house", "Number formats": "hash", "Custom formats": "code", "Alignment and wrap": "wrap-text", "Borders and styles": "frame", "Conditional formatting": "highlighter", "Colour scales and data bars": "chart-bar", "Formula-based rules": "square-function", "Tables": "table", "Structured references": "table-properties", "Case: Gym roster": "dumbbell", "Order of operations": "parentheses", "Joining text": "link", "Comparing values": "scale", "Fill down": "chevrons-down", "Lock it with $": "lock", "Mixed references": "crosshair", "Reading errors": "triangle-alert", "Named ranges": "tag", "Trace a formula": "route", "Fix the budget": "wrench", "Other sheets": "layers", "Case: Café books": "coffee", "SUM, AVERAGE, COUNT": "sigma", "MIN, MAX, LARGE": "arrow-up-down", "Rounding": "target", "IF": "split", "AND, OR, NOT": "toggle-left", "IFS and SWITCH": "list-tree", "SUMIFS": "square-sigma", "COUNTIFS": "list-ordered", "AVERAGEIFS": "gauge", "Text functions": "type", "Date functions": "calendar-clock", "Case: Bakery orders": "croissant", "VLOOKUP exact match": "search", "The approximate-match trap": "circle-alert", "INDEX and MATCH": "locate-fixed", "Look it up": "search-check", "When nothing is found": "search-x", "Two-way lookups": "grid-2x2", "XMATCH": "scan-search", "Lookups across sheets": "file-search", "Case: Parts catalogue": "package", "Spilling": "waves", "FILTER": "filter", "SORT and SORTBY": "arrow-down-wide-narrow", "UNIQUE": "fingerprint", "SEQUENCE": "arrow-down-0-1", "LET": "variable", "LAMBDA": "braces", "VSTACK and HSTACK": "rows-2", "GROUPBY": "group", "Case: Festival tickets": "ticket", "Sort": "arrow-down-a-z", "Filter": "list-filter", "Remove duplicates": "copy-x", "Data validation": "shield-check", "Dependent dropdowns": "square-chevron-down", "Text to Columns": "columns-3", "Cleaning text": "eraser", "Case: Messy CRM export": "contact", "Your first PivotTable": "table-2", "Rows, columns, values": "layout-grid", "Grouping dates": "calendar-range", "Show Values As": "percent", "Calculated fields": "calculator", "Slicers": "sliders-horizontal", "Timelines": "history", "GETPIVOTDATA": "pointer", "Case: Coffee chain": "store", "Choosing a chart": "chart-pie", "Column and bar": "chart-column", "Line charts": "chart-line", "Combo and secondary axis": "chart-column-big", "Scatter": "chart-scatter", "Waterfall": "chart-column-decreasing", "Sparklines": "activity", "Dynamic charts": "chart-area", "Case: Board dashboard": "layout-dashboard", "Importing data": "file-down", "Cleaning steps": "list-checks", "Unpivot": "arrow-left-right", "Merge queries": "merge", "Append queries": "list-plus", "Refresh": "refresh-cw", "Case: Monthly reports": "files", "Layout conventions": "layout-panel-left", "Inputs and assumptions": "sliders-vertical", "Scenarios": "git-compare", "Data tables": "table-cells-split", "Goal Seek": "goal", "Error checks": "shield-alert", "Three statements": "book-open-text", "Case: Startup model": "rocket"};
    const r = (() => { let s = 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();

    const units = U.map(([name, blurb, icon, color, ex], ui) => {
        const n = ui + 1;
        const exercises = ex.map(([title, desc], ei) => {
            const isCase = title.startsWith("Case:");
            const id = `w${n}e${ei + 1}`;
            return {
                id, n: ei + 1, unit: n, title, desc, isCase,
                format: isCase ? "checkpoint" : FORMATS[n][ei % FORMATS[n].length],
                lesson: LESSON[id] || null,
                icon: EX_ICONS[title] || (isCase ? "briefcase" : "square"),
                mins: isCase ? 15 : 4 + Math.floor(r() * 5),
                level: isCase ? 3 : ei < ex.length / 3 ? 1 : ei < (2 * ex.length) / 3 ? 2 : 3,
                players: Math.round(4000 + r() * 90000 / (ui + 1)),
            };
        });
        return { n, id: "w" + n, name, blurb, icon, color, exercises };
    });
    const exercises = units.flatMap((u) => u.exercises);
    const byId = Object.fromEntries(exercises.map((e) => [e.id, e]));

    const courses = [
        { id: "starter", name: "Excel starter", desc: "Grid basics and formatting. A good first course.", units: [1, 2], icon: "sprout", free: true },
        { id: "core", name: "Excel foundations", desc: "Grid, formatting, formulas, functions, lookups and data tools.", units: [1, 2, 3, 4, 5, 7], icon: "graduation-cap" },
        { id: "data", name: "Data analysis", desc: "Dynamic arrays, PivotTables, charts and Power Query for people who report on data.", units: [6, 8, 9, 10], icon: "chart-line" },
        { id: "finance", name: "Financial modelling", desc: "Formulas, functions, lookups and modelling, built with analysts in mind.", units: [3, 4, 5, 11], icon: "landmark" },
        { id: "cert", name: "MO-200 practice", desc: "Exercises that cover the Microsoft Office Specialist Excel Associate objectives.", units: [1, 2, 3, 4, 7, 8, 9], icon: "badge-check" },
        { id: "keys", name: "Keyboard only", desc: "The keyboard exercises from every unit, gathered in one place.", units: [1], icon: "keyboard" },
    ];

    // what Jordan has done, deliberately out of order: anything can be done at any time
    const doneList = [
        ...units[0].exercises.map((e) => e.id),
        "w2e1", "w2e2", "w2e3", "w2e5", "w2e6", "w2e8", "w2e9",
        "w3e1", "w3e2", "w3e4", "w3e7",
        "w4e1", "w4e4", "w4e7",
        "w5e1", "w5e4",
        "w9e1", "w8e1",
    ];
    const when = ["Today", "Today", "Yesterday", "Yesterday", "Mon 23 Nov", "Sun 22 Nov", "Fri 20 Nov", "Thu 19 Nov", "Tue 17 Nov", "Sat 14 Nov", "Wed 11 Nov"];
    const done = {};
    const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const stampDate = (daysAgo) => { const d = new Date(2026, 10, 26 - daysAgo); return `${d.getDate()} ${MON[d.getMonth()]}`; };
    const ago = [0, 0, 1, 1, 3, 4, 6, 7, 9, 12, 15];
    doneList.slice().reverse().forEach((id, i) => (done[id] = { when: when[i] || stampDate(ago[ago.length - 1] + (i - ago.length + 1) * 3), date: stampDate(i < ago.length ? ago[i] : ago[ago.length - 1] + (i - ago.length + 1) * 3), hints: i % 4 === 2 ? 1 : 0, order: i }));
    const opened = ["w3e5", "w6e2", "w4e10"]; // started, not finished

    const isDone = (id) => !!done[id];
    const unitDone = (u) => u.exercises.every((e) => isDone(e.id));
    const unitCount = (u) => u.exercises.filter((e) => isDone(e.id)).length;
    const courseUnits = (c) => c.units.map((n) => units[n - 1]);
    const courseDone = (c) => courseUnits(c).every(unitDone);
    const courseCount = (c) => courseUnits(c).reduce((s, u) => s + unitCount(u), 0);
    const courseTotal = (c) => courseUnits(c).reduce((s, u) => s + u.exercises.length, 0);
    const earnedCount = () => Object.keys(done).length + units.filter(unitDone).length + courses.filter(courseDone).length;
    const totalBadges = () => exercises.length + units.length + courses.length;
    const recent = () => Object.entries(done).sort((a, b) => a[1].order - b[1].order).map(([id, d]) => ({ ...byId[id], ...d }));
    function complete(id, hints = 0) {
        if (done[id]) return { fresh: false };
        const u = units[byId[id].unit - 1];
        const hadUnit = unitDone(u);
        const hadCourses = courses.filter(courseDone).map((c) => c.id);
        const top = Math.min(...Object.values(done).map((d) => d.order), 0);
        done[id] = { when: "Just now", date: "26 Nov", hints, order: top - 1 };
        return { fresh: true, unit: !hadUnit && unitDone(u) ? u : null, courses: courses.filter((c) => courseDone(c) && !hadCourses.includes(c.id)) };
    }
    const LEVELS = ["", "Starter", "Core", "Stretch"];

    return { me, units, exercises, byId, courses, done, opened, isDone, unitDone, unitCount, courseUnits, courseDone, courseCount, courseTotal, earnedCount, totalBadges, recent, complete, LEVELS };
})();

/* Badge markup: the postmark direction.
   Exercise: a round postmark in the unit's colour with the icon in the middle. From 40px it gets
   cancellation waves; from 64px the unit name and the date earned run round the ring.
   Unit: a perforated stamp with a frame. Course: the same stamp with a double frame.
   kind: "ex" | "unit" | "course"; opts: { icon, color, earned, size, title, e, u, c } */
let BDG_UID = 0;
const bdgTint = (c, p) => `color-mix(in srgb, ${c} ${p}%, var(--panel))`;
function stampPath(x0, y0, x1, y1, n, r) {
    const pts = (a, b) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / (n + 1));
    let d = `M${x0} ${y0}`;
    for (const p of pts(x0, x1)) d += ` L${p - r} ${y0} A${r} ${r} 0 0 0 ${p + r} ${y0}`;
    d += ` L${x1} ${y0}`;
    for (const p of pts(y0, y1)) d += ` L${x1} ${p - r} A${r} ${r} 0 0 0 ${x1} ${p + r}`;
    d += ` L${x1} ${y1}`;
    for (const p of pts(x0, x1).reverse()) d += ` L${p + r} ${y1} A${r} ${r} 0 0 0 ${p - r} ${y1}`;
    d += ` L${x0} ${y1}`;
    for (const p of pts(y0, y1).reverse()) d += ` L${x0} ${p + r} A${r} ${r} 0 0 0 ${x0} ${p - r}`;
    return d + " Z";
}
function badge(kind, opts) {
    const { icon, color = "var(--primary)", earned = true, size = 44, title = "", e, u, c } = opts;
    const s = size, on = earned, col = on ? color : "var(--ink3)";
    const NS = 'vector-effect="non-scaling-stroke"', dash = on ? "" : 'stroke-dasharray="3 3"';
    let svg = "", ix = 50, iy = 50, frac = 0.3, label = "";
    if (kind === "ex") {
        const waves = on && s >= 40, words = s >= 96;
        const cx = waves ? 41 : 50, r = waves ? 36 : 40, ri = waves ? 23 : 26;
        if (waves) svg += [38, 50, 62].map((y) => `<path d="M66 ${y} q5 -4.5 10 0 t10 0 t10 0" fill="none" style="stroke:${bdgTint(color, 55)}" stroke-width="1.2" ${NS}/>`).join("");
        svg += `<circle cx="${cx}" cy="50" r="${r}" style="fill:${on ? bdgTint(color, 7) : "var(--panel)"};stroke:${col}" stroke-width="${on ? 1.3 : 1}" ${NS} ${dash}/>`;
        if (on || s >= 40) svg += `<circle cx="${cx}" cy="50" r="${ri}" fill="none" style="stroke:${on ? bdgTint(color, 40) : "var(--grid)"}" stroke-width="0.9" ${NS}/>`;
        if (words && e) {
            const id = "pm" + BDG_UID++, d = SP.done[e.id];
            const unit = SP.units[e.unit - 1].name, rt = ri + 3.2, rb = r - 3.6;
            const ts = `style="fill:${col};font:600 6.2px var(--fm);letter-spacing:0.7px" text-anchor="middle"`;
            svg += `<defs><path id="${id}t" d="M${cx - rt} 50 A${rt} ${rt} 0 0 1 ${cx + rt} 50"/><path id="${id}b" d="M${cx - rb} 50 A${rb} ${rb} 0 0 0 ${cx + rb} 50"/></defs>`
                + `<text ${ts}><textPath href="#${id}t" startOffset="50%">${unit}</textPath></text>`
                + `<text ${ts}><textPath href="#${id}b" startOffset="50%">${on && d ? `${d.date} 2026` : "Not yet"}</textPath></text>`;
        }
        ix = cx; frac = waves ? (words ? 0.24 : 0.3) : 0.36;
    } else {
        const n = s < 40 ? 5 : 8, rr = s < 40 ? 4 : 2.6;
        svg += on
            ? `<path d="${stampPath(6, 6, 94, 94, n, rr)}" style="fill:${bdgTint(color, 8)};stroke:${bdgTint(color, 35)}" stroke-width="0.8" ${NS}/>`
            : `<rect x="8" y="8" width="84" height="84" fill="var(--panel)" style="stroke:var(--ink3)" stroke-width="1" ${NS} ${dash}/>`;
        if (on) svg += `<rect x="17" y="17" width="66" height="66" fill="none" style="stroke:${col}" stroke-width="1" ${NS}/>`;
        if (on && kind === "course") svg += `<rect x="21" y="21" width="58" height="58" fill="none" style="stroke:${col}" stroke-width="0.7" ${NS}/>`;
        if (s >= 96) { label = `<span class="bt" style="bottom:${Math.round(s * 0.22)}px;font-size:${Math.max(8, Math.round(s * 0.075))}px;color:${col}">${kind === "unit" && u ? u.name : c ? c.name : ""}</span>`; iy = 43; }
        frac = s >= 96 ? 0.28 : 0.38;
    }
    return `<span class="bdg bdg-${kind} ${on ? "on" : "off"}" style="--bz:${s}px" title="${title}"><svg viewBox="0 0 100 100" aria-hidden="true">${svg}</svg><iconify-icon icon="lucide:${icon}" style="left:${ix}%;top:${iy}%;font-size:${Math.max(9, Math.round(s * frac))}px;color:${col}"></iconify-icon>${label}</span>`;
}
const exBadge = (e, size = 40) => badge("ex", { icon: e.icon, color: SP.units[e.unit - 1].color, earned: SP.isDone(e.id), size, title: `${e.title}${SP.isDone(e.id) ? ", earned" : ""}`, e });
const unitBadge = (u, size = 56) => badge("unit", { icon: u.icon, color: u.color, earned: SP.unitDone(u), size, title: `${u.name} unit badge`, u });
const courseBadge = (c, size = 64) => badge("course", { icon: c.icon, color: "var(--primary)", earned: SP.courseDone(c), size, title: `${c.name} course badge`, c });

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
/* The player only needs a few user fields */
const DATA = { user: { dailyGoal: 0, xpToday: 0, streak: 0 } };
