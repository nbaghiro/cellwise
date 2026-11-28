/* Demo data shared by every screen. Deterministic so screenshots are stable.
   Screens read from DATA; nothing here touches the DOM. */
const rnd = (seed) => {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};

const DATA = (() => {
    const user = {
        name: "Jordan Lee", first: "Jordan", initials: "JL", handle: "jordanlee",
        role: "Operations analyst", goal: "Get faster at work", platform: "mac",
        streak: 23, longestStreak: 41, xpWeek: 1240, xpTotal: 12480, dailyGoal: 50, xpToday: 30,
        joined: "2 September 2026", league: "currency", leagueRank: 3, minutesWeek: 96,
        plan: "Pro trial", trialDaysLeft: 9, lessonsDone: 38, accuracy: 91, mouseFreeRuns: 12,
        shortcutPB: 41.2, dailySolved: 31, casesEntered: 6, certReady: 64,
    };

    const W = [
        ["Grid basics", "Moving, selecting and entering data without fighting the grid.", "layout-grid",
            ["Cells and ranges", "Moving around", "Selecting fast", "Entering data", "Dates are numbers", "AutoFill and series", "Flash Fill", "Paste Special", "Rows, columns, sheets", "Freeze panes", "Case: Shelter intake"]],
        ["Formatting", "Number formats, conditional formatting and tables that stay tidy.", "paintbrush",
            ["Number formats", "Custom formats", "Alignment and wrap", "Borders and styles", "Conditional formatting", "Colour scales and data bars", "Formula-based rules", "Tables", "Structured references", "Case: Gym roster"]],
        ["Formulas", "Operators, references and errors. By the end you can write a formula once and fill it down without it breaking.", "sigma",
            ["Order of operations", "Joining text", "Comparing values", "Fill down", "Lock it with $", "Mixed references", "Reading errors", "Named ranges", "Trace a formula", "Fix the budget", "Other sheets", "Case: Café books"]],
        ["Functions", "The functions most jobs use every day, and how to combine them.", "function-square",
            ["SUM, AVERAGE, COUNT", "MIN, MAX, LARGE", "Rounding", "IF", "AND, OR, NOT", "IFS and SWITCH", "SUMIFS", "COUNTIFS", "AVERAGEIFS", "Text functions", "Date functions", "Case: Bakery orders"]],
        ["Lookups", "Find a value in one table and bring it into another.", "search",
            ["VLOOKUP exact match", "The approximate-match trap", "INDEX and MATCH", "XLOOKUP", "When nothing is found", "Two-way lookups", "XMATCH", "Lookups across sheets", "Case: Parts catalogue"]],
        ["Dynamic arrays", "One formula, many results. FILTER, SORT, UNIQUE and LET.", "brackets",
            ["Spilling", "FILTER", "SORT and SORTBY", "UNIQUE", "SEQUENCE", "LET", "LAMBDA", "VSTACK and HSTACK", "GROUPBY", "Case: Festival tickets"]],
        ["Data tools", "Sort, filter, validate and clean data someone else made.", "filter",
            ["Sort", "Filter", "Remove duplicates", "Data validation", "Dependent dropdowns", "Text to Columns", "Cleaning text", "Case: Messy CRM export"]],
        ["PivotTables", "Summarise thousands of rows in a few clicks.", "table-2",
            ["Your first PivotTable", "Rows, columns, values", "Grouping dates", "Show Values As", "Calculated fields", "Slicers", "Timelines", "GETPIVOTDATA", "Case: Coffee chain"]],
        ["Charts", "Pick the right chart and make it say one thing.", "bar-chart-3",
            ["Choosing a chart", "Column and bar", "Line charts", "Combo and secondary axis", "Scatter", "Waterfall", "Sparklines", "Dynamic charts", "Case: Board dashboard"]],
        ["Power Query", "Repeatable cleaning: import, reshape and refresh.", "workflow",
            ["Importing data", "Cleaning steps", "Unpivot", "Merge queries", "Append queries", "Refresh", "Case: Monthly reports"]],
        ["Modelling", "Build models other people can read, check and change.", "landmark",
            ["Layout conventions", "Inputs and assumptions", "Scenarios", "Data tables", "Goal Seek", "Error checks", "Three statements", "Case: Startup model"]],
    ];
    const lessonIcons = ["grid-3x3", "move", "mouse-pointer-square-dashed", "keyboard", "calendar", "arrow-down-to-line", "sparkles", "clipboard", "rows-3", "snowflake", "lock", "triangle-alert", "tag", "git-fork", "wrench", "layers", "function-square", "percent", "filter", "list-ordered"];
    const worlds = W.map(([name, blurb, icon, lessons], wi) => {
        const r = rnd(wi + 7);
        const ls = lessons.map((t, li) => {
            const boss = t.startsWith("Case:");
            const review = /^Fix /.test(t);
            let state = "locked";
            if (wi < 2) state = "done";
            if (wi === 2) state = li < 4 ? "done" : li === 4 ? "now" : "locked";
            return {
                id: `w${wi + 1}l${li + 1}`, t, boss, review, state,
                icon: boss ? "swords" : review ? "wrench" : lessonIcons[(wi * 3 + li) % lessonIcons.length],
                mins: boss ? 15 : review ? 10 : 5 + Math.floor(r() * 4),
                xp: boss ? 120 : review ? 60 : 20 + 5 * Math.floor(r() * 5),
                score: state === "done" ? 80 + Math.floor(r() * 21) : null,
                desc: boss ? `Boss case. Three timed questions on a realistic workbook.` : `Lesson ${li + 1} of ${name}.`,
            };
        });
        const done = ls.filter((l) => l.state === "done").length;
        return { n: wi + 1, id: "w" + (wi + 1), name, blurb, icon, lessons: ls, pct: Math.round((done / ls.length) * 100) };
    });
    // hand-written descriptions for the current world
    const w3 = worlds[2].lessons;
    ["Why =2+3*4 is 14, and where brackets change it.", "The & operator, and turning numbers into readable labels.", "TRUE and FALSE from =, <, >, and how they count as 1 and 0.", "Write one formula and copy it down a column.", "Keep one reference fixed while the rest move. Learn F4 and absolute references.", "Lock only the row or only the column to build a multiplication table.", "#DIV/0!, #N/A, #REF! and #VALUE!: what each means and how to fix it.", "Give a cell a name so formulas read like sentences.", "Follow precedents and dependents to see what feeds a number.", "Review: a household budget with five mistakes to find.", "Reference cells on another sheet and across several sheets.", "A café's month of sales with three timed questions."].forEach((d, i) => (w3[i].desc = d));

    const tracks = [
        { id: "core", name: "Excel foundations", desc: "The path most people start with. Grid, formatting, formulas, functions, lookups and data tools.", worlds: [1, 2, 3, 4, 5, 7], hours: 14, learners: "182k", icon: "graduation-cap", pct: 31 },
        { id: "data", name: "Data analysis", desc: "Dynamic arrays, PivotTables, charts and Power Query for people who report on data.", worlds: [6, 8, 9, 10], hours: 11, learners: "64k", icon: "chart-line", pct: 0 },
        { id: "finance", name: "Financial modelling", desc: "Keyboard-only modelling, scenarios and a three-statement capstone. Built with analysts in mind.", worlds: [3, 4, 5, 11], hours: 16, learners: "38k", icon: "landmark", pct: 18 },
        { id: "cert", name: "MO-200 practice", desc: "Practice mapped to the Microsoft Office Specialist Excel Associate objectives, with timed mock exams.", worlds: [1, 2, 3, 4, 7, 8, 9], hours: 12, learners: "21k", icon: "badge-check", pct: 64 },
        { id: "keys", name: "Keyboard only", desc: "Shortcut runs and drills until you stop reaching for the mouse.", worlds: [1], hours: 4, learners: "97k", icon: "keyboard", pct: 52 },
    ];

    // id, action, group, win, mac, mastery 0-100, note
    const shortcuts = [
        ["Jump to data edge", "Move", "Ctrl+Arrow", "Cmd+Arrow", 96], ["First cell", "Move", "Ctrl+Home", "Fn+Ctrl+Left", 88], ["Last used cell", "Move", "Ctrl+End", "Fn+Ctrl+Right", 74],
        ["Next sheet", "Move", "Ctrl+PgDn", "Option+Right", 41], ["Previous sheet", "Move", "Ctrl+PgUp", "Option+Left", 38], ["Go To", "Move", "F5", "F5", 22],
        ["Extend to data edge", "Select", "Ctrl+Shift+Arrow", "Cmd+Shift+Arrow", 92], ["Select row", "Select", "Shift+Space", "Shift+Space", 85], ["Select column", "Select", "Ctrl+Space", "Ctrl+Space", 80],
        ["Current region", "Select", "Ctrl+A", "Cmd+A", 90], ["Visible cells only", "Select", "Alt+;", "Cmd+Shift+Z", 12],
        ["Edit cell", "Edit", "F2", "Ctrl+U", 94], ["Fill down", "Edit", "Ctrl+D", "Cmd+D", 70], ["Fill right", "Edit", "Ctrl+R", "Cmd+R", 55], ["Fill selection", "Edit", "Ctrl+Enter", "Ctrl+Return", 48],
        ["Line break in cell", "Edit", "Alt+Enter", "Option+Return", 61], ["Today's date", "Edit", "Ctrl+;", "Ctrl+;", 66], ["Undo", "Edit", "Ctrl+Z", "Cmd+Z", 100], ["Insert cells", "Edit", "Ctrl++", "Ctrl+Shift+=", 30], ["Delete cells", "Edit", "Ctrl+-", "Cmd+-", 34],
        ["AutoSum", "Formula", "Alt+=", "Cmd+Shift+T", 58], ["Cycle $ references", "Formula", "F4", "Cmd+T", 62], ["Show formulas", "Formula", "Ctrl+`", "Ctrl+`", 20], ["Insert function arguments", "Formula", "Ctrl+Shift+A", "Ctrl+Shift+A", 8], ["Recalculate", "Formula", "F9", "F9", 15],
        ["Currency format", "Format", "Ctrl+Shift+$", "Ctrl+Shift+$", 44], ["Percent format", "Format", "Ctrl+Shift+%", "Ctrl+Shift+%", 46], ["Number format", "Format", "Ctrl+Shift+!", "Ctrl+Shift+!", 28], ["Format Cells", "Format", "Ctrl+1", "Cmd+1", 77], ["Bold", "Format", "Ctrl+B", "Cmd+B", 100],
        ["Create table", "Data", "Ctrl+T", "Cmd+T", 52], ["Toggle filter", "Data", "Ctrl+Shift+L", "Cmd+Shift+F", 39], ["Flash Fill", "Data", "Ctrl+E", "Ctrl+E", 25],
        ["Close workbook", "Browser", "Ctrl+W", "Cmd+W", null, "Reserved by the browser. Practise in the desktop app."], ["New workbook", "Browser", "Ctrl+N", "Cmd+N", null, "Reserved by the browser. Practise in the desktop app."],
        ["AutoFit column (KeyTips)", "Ribbon", "Alt H O I", "n/a", 18, "Windows only. Press Alt, then the letters shown on the ribbon."],
    ].map(([action, group, win, mac, mastery, note], i) => ({ id: "k" + i, action, group, win, mac, mastery, note }));

    // name, category, syntax, description, example {data, formula}, since, mastery
    const functions = [
        ["SUM", "Math", "SUM(number1, [number2], ...)", "Adds numbers, cell references and ranges.", { A1: 4, A2: 8, A3: 15 }, "=SUM(A1:A3)", "All", 96],
        ["AVERAGE", "Statistics", "AVERAGE(number1, [number2], ...)", "Returns the arithmetic mean, ignoring text and empty cells.", { A1: 4, A2: 8, A3: 15 }, "=AVERAGE(A1:A3)", "All", 90],
        ["COUNT", "Statistics", "COUNT(value1, [value2], ...)", "Counts cells that contain numbers.", { A1: 4, A2: "n/a", A3: 15 }, "=COUNT(A1:A3)", "All", 88],
        ["COUNTA", "Statistics", "COUNTA(value1, [value2], ...)", "Counts cells that are not empty.", { A1: 4, A2: "n/a", A3: 15 }, "=COUNTA(A1:A3)", "All", 80],
        ["MIN", "Statistics", "MIN(number1, [number2], ...)", "Returns the smallest number.", { A1: 4, A2: 8, A3: 15 }, "=MIN(A1:A3)", "All", 85],
        ["MAX", "Statistics", "MAX(number1, [number2], ...)", "Returns the largest number.", { A1: 4, A2: 8, A3: 15 }, "=MAX(A1:A3)", "All", 85],
        ["ROUND", "Math", "ROUND(number, num_digits)", "Rounds to a number of digits. Negative digits round to tens, hundreds and so on.", { A1: 3.14159 }, "=ROUND(A1,2)", "All", 70],
        ["MOD", "Math", "MOD(number, divisor)", "Returns the remainder after division. Useful for every-nth-row patterns.", { A1: 17 }, "=MOD(A1,5)", "All", 40],
        ["IF", "Logical", "IF(logical_test, value_if_true, [value_if_false])", "Returns one value when a test is TRUE and another when it is FALSE.", { A1: 72 }, '=IF(A1>=50,"Pass","Retry")', "All", 41],
        ["AND", "Logical", "AND(logical1, [logical2], ...)", "TRUE only when every test is TRUE.", { A1: 72, B1: 9 }, "=AND(A1>50,B1<10)", "All", 38],
        ["OR", "Logical", "OR(logical1, [logical2], ...)", "TRUE when any test is TRUE.", { A1: 30, B1: 9 }, "=OR(A1>50,B1<10)", "All", 36],
        ["IFERROR", "Logical", "IFERROR(value, value_if_error)", "Replaces any error with a value you choose. Use it sparingly, it hides real mistakes too.", { A1: 10, B1: 0 }, '=IFERROR(A1/B1,"-")', "All", 55],
        ["SUMIF", "Math", "SUMIF(range, criteria, [sum_range])", "Adds the cells that meet one condition.", { A1: "North", A2: "South", A3: "North", B1: 120, B2: 80, B3: 45 }, '=SUMIF(A1:A3,"North",B1:B3)', "All", 50],
        ["COUNTIF", "Statistics", "COUNTIF(range, criteria)", "Counts the cells that meet one condition. Supports wildcards and comparisons.", { A1: 120, A2: 80, A3: 45 }, '=COUNTIF(A1:A3,">50")', "All", 52],
        ["SUMIFS", "Math", "SUMIFS(sum_range, criteria_range1, criteria1, ...)", "Adds the cells that meet several conditions. Note that the sum range comes first.", null, '=SUMIFS(C:C,A:A,"North",B:B,">=2026-01-01")', "2007", 0],
        ["VLOOKUP", "Lookup", "VLOOKUP(lookup_value, table, col_index, [range_lookup])", "Looks down the first column of a table. Without FALSE it does an approximate match, the most common lookup mistake.", { A1: "Pen", B1: 1.2, A2: "Tape", B2: 3.1 }, '=VLOOKUP("Tape",A1:B2,2,FALSE)', "All", 0],
        ["INDEX", "Lookup", "INDEX(array, row_num, [column_num])", "Returns the value at a position in a range.", { A1: "Pen", A2: "Tape", A3: "Clip" }, "=INDEX(A1:A3,2)", "All", 0],
        ["MATCH", "Lookup", "MATCH(lookup_value, lookup_array, [match_type])", "Returns the position of a value in a range.", { A1: "Pen", A2: "Tape", A3: "Clip" }, '=MATCH("Clip",A1:A3)', "All", 0],
        ["XLOOKUP", "Lookup", "XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], ...)", "Finds a value and returns the matching item from another range. Exact match by default, and it can look left.", { A1: "Pen", A2: "Tape", B1: 1.2, B2: 3.1 }, '=XLOOKUP("Tape",A1:A2,B1:B2)', "2021", 0],
        ["LEFT", "Text", "LEFT(text, [num_chars])", "Returns characters from the start of text.", { A1: "INV-2041" }, "=LEFT(A1,3)", "All", 64],
        ["RIGHT", "Text", "RIGHT(text, [num_chars])", "Returns characters from the end of text.", { A1: "INV-2041" }, "=RIGHT(A1,4)", "All", 60],
        ["MID", "Text", "MID(text, start_num, num_chars)", "Returns characters from the middle of text.", { A1: "INV-2041" }, "=MID(A1,5,2)", "All", 44],
        ["LEN", "Text", "LEN(text)", "Counts characters, including spaces.", { A1: "INV-2041" }, "=LEN(A1)", "All", 70],
        ["TRIM", "Text", "TRIM(text)", "Removes extra spaces, leaving single spaces between words.", { A1: "  ada   lovelace " }, "=TRIM(A1)", "All", 58],
        ["PROPER", "Text", "PROPER(text)", "Capitalises the first letter of each word.", { A1: "ada lovelace" }, "=PROPER(A1)", "All", 62],
        ["SUBSTITUTE", "Text", "SUBSTITUTE(text, old_text, new_text, [instance])", "Replaces specific text.", { A1: "2026/11/24" }, '=SUBSTITUTE(A1,"/","-")', "All", 35],
        ["TEXTBEFORE", "Text", "TEXTBEFORE(text, delimiter, ...)", "Returns the text before a delimiter.", { A1: "jordan@example.com" }, '=TEXTBEFORE(A1,"@")', "2024", 20],
        ["TEXTAFTER", "Text", "TEXTAFTER(text, delimiter, ...)", "Returns the text after a delimiter.", { A1: "jordan@example.com" }, '=TEXTAFTER(A1,"@")', "2024", 20],
        ["TEXTJOIN", "Text", "TEXTJOIN(delimiter, ignore_empty, text1, ...)", "Joins text with a delimiter, optionally skipping blanks.", { A1: "Pen", A2: "", A3: "Clip" }, '=TEXTJOIN(", ",TRUE,A1:A3)', "2019", 10],
        ["TODAY", "Date", "TODAY()", "Returns today's date. Recalculates every time the workbook changes.", {}, "=TODAY()", "All", 66],
        ["EOMONTH", "Date", "EOMONTH(start_date, months)", "Returns the last day of a month, some months before or after a date.", null, "=EOMONTH(A1,0)", "All", 0],
        ["NETWORKDAYS", "Date", "NETWORKDAYS(start, end, [holidays])", "Counts working days between two dates.", null, "=NETWORKDAYS(A1,B1)", "All", 0],
        ["FILTER", "Dynamic array", "FILTER(array, include, [if_empty])", "Returns the rows that meet a condition. The result spills into the cells below.", null, '=FILTER(A2:C40,B2:B40="North")', "2021", 0],
        ["SORT", "Dynamic array", "SORT(array, [sort_index], [sort_order], [by_col])", "Returns a sorted copy of a range.", null, "=SORT(A2:C40,3,-1)", "2021", 0],
        ["UNIQUE", "Dynamic array", "UNIQUE(array, [by_col], [exactly_once])", "Returns the distinct values in a range.", null, "=UNIQUE(B2:B40)", "2021", 0],
        ["LET", "Logical", "LET(name1, value1, [name2, value2, ...], calculation)", "Names intermediate results inside a formula so it reads clearly and calculates once.", null, "=LET(rate,$G$1,D2*rate)", "2021", 0],
        ["LAMBDA", "Logical", "LAMBDA([parameter1, ...], calculation)", "Creates your own reusable function from a formula.", null, "=LAMBDA(x,x*1.08)", "2021", 0],
        ["PMT", "Financial", "PMT(rate, nper, pv, [fv], [type])", "Returns the payment for a loan with constant payments and interest.", null, "=PMT(5%/12,60,-25000)", "All", 0],
        ["XNPV", "Financial", "XNPV(rate, values, dates)", "Net present value for cash flows on irregular dates.", null, "=XNPV(10%,B2:B8,A2:A8)", "All", 0],
    ].map(([name, cat, syntax, desc, data, formula, since, mastery]) => ({ name, cat, syntax, desc, data, formula, since, mastery }));

    const skillGroups = [
        ["Grid basics", [["Navigation and selection", 96, 98, 1.8, [70, 80, 88, 92, 96], "2 days ago", "In 9 days"], ["Entering and editing", 92, 95, 2.4, [60, 75, 85, 90, 92], "4 days ago", "In 6 days"], ["AutoFill and Flash Fill", 81, 88, 3.1, [40, 55, 70, 78, 81], "1 week ago", "Tomorrow"]]],
        ["Formatting", [["Number formats", 88, 90, 3.4, [50, 62, 75, 84, 88], "5 days ago", "In 4 days"], ["Conditional formatting", 74, 83, 4.9, [20, 40, 55, 70, 74], "1 week ago", "Today"], ["Tables and structured references", 69, 80, 5.2, [10, 30, 52, 64, 69], "2 weeks ago", "Today"]]],
        ["Formulas", [["Operators and precedence", 94, 97, 2.2, [70, 85, 90, 94, 94], "Today", "In 12 days"], ["Fill down and relative references", 90, 93, 2.6, [55, 70, 82, 88, 90], "Yesterday", "In 7 days"], ["Absolute and mixed references", 62, 71, 6.8, [0, 0, 20, 48, 62], "Today", "Tomorrow"], ["Reading errors", null, null, null, null, "Not started", ""]]],
        ["Functions", [["SUM, AVERAGE, COUNT", 85, 92, 3.0, [30, 50, 70, 80, 85], "3 days ago", "In 5 days"], ["IF and logical tests", 41, 60, 9.4, [0, 10, 25, 35, 41], "4 days ago", "Today"], ["SUMIFS and COUNTIFS", null, null, null, null, "Not started", ""]]],
    ];

    const leagueTiers = [
        { id: "general", name: "General", icon: "circle" }, { id: "number", name: "Number", icon: "hash" }, { id: "currency", name: "Currency", icon: "dollar-sign" },
        { id: "accounting", name: "Accounting", icon: "scale" }, { id: "scientific", name: "Scientific", icon: "atom" }, { id: "custom", name: "Custom", icon: "crown" },
    ];
    const firstNames = ["Priya", "Tom", "Lena", "Marco", "Aiko", "Sven", "Grace", "Ola", "Dmitri", "Rosa", "Kenji", "Fatima", "Noah", "Ines", "Kwame", "Hana", "Leo", "Mira", "Ravi", "Elif", "Pablo", "Sara", "Yuto", "Nadia", "Omar", "Chloe", "Ivan", "Zoe", "Amir"];
    const lr = rnd(99);
    const league = firstNames.map((n, i) => ({ name: `${n} ${String.fromCharCode(65 + Math.floor(lr() * 26))}.`, xp: i < 2 ? [1880, 1610][i] : Math.round(1200 - (i - 2) * 38 - lr() * 20), streak: Math.floor(lr() * 60) }));
    league.splice(2, 0, { name: "You", xp: user.xpWeek, streak: user.streak, me: true });
    league.sort((a, b) => b.xp - a.xp);

    const dailyTitles = ["Name tags", "Invoice numbers", "Weekday of a date", "Initials", "Domain names", "Tidy phone numbers", "Quarter labels", "Rounded prices", "Grade bands", "Shipping zones", "Leap years", "Hashtags", "Pay periods", "Seat codes"];
    const dr = rnd(318);
    const daily = dailyTitles.map((t, i) => {
        const solved = i === 0 ? false : dr() > 0.2;
        return { n: 318 - i, title: t, day: i, solved, len: solved ? 30 + Math.floor(dr() * 40) : null, tries: solved ? 1 + Math.floor(dr() * 3) : null, median: 45 + Math.floor(dr() * 25), players: 9000 + Math.floor(dr() * 5000) };
    });

    const cases = [
        { n: 14, title: "Harbour freight", status: "live", closes: "Sunday 29 November", players: 3410, levels: 5, topic: "SUMIF, COUNTIF, averages by group", myScore: null },
        { n: 13, title: "Café books", status: "closed", players: 4120, levels: 5, topic: "Absolute references, SUMIFS", myScore: 450, myRank: 812, top: 800 },
        { n: 12, title: "Marathon splits", status: "closed", players: 3880, levels: 5, topic: "Time arithmetic, RANK, conditional formats", myScore: 300, myRank: 1640, top: 800 },
        { n: 11, title: "Seed bank", status: "closed", players: 3510, levels: 4, topic: "XLOOKUP, text cleaning", myScore: 500, myRank: 210, top: 500 },
        { n: 10, title: "Ferry timetable", status: "closed", players: 3302, levels: 5, topic: "Dates, NETWORKDAYS, lookups", myScore: null, top: 800 },
        { n: 9, title: "Pixel art", status: "closed", players: 2994, levels: 5, topic: "Conditional formatting as a canvas", myScore: 150, myRank: 2201, top: 800 },
        { n: 8, title: "Board game night", status: "closed", players: 2870, levels: 4, topic: "Probability with COUNTIFS", myScore: 400, myRank: 690, top: 500 },
    ];

    const achievements = [
        ["First formula", "Wrote a formula that recalculated when its inputs changed.", "equal", "2 Sep"], ["Fill-down", "Filled a formula down 100 rows.", "arrow-down-to-line", "4 Sep"],
        ["Mouse-free", "Finished a shortcut run without clicking.", "mouse-pointer-2", "9 Sep"], ["Week one", "Practised seven days in a row.", "flame", "9 Sep"],
        ["Lock smith", "Fixed a sliding reference with F4 on the first try.", "lock", "Today"], ["Puzzle regular", "Solved 30 daily formulas.", "calendar-check", "18 Nov"],
        ["Under a minute", "Shortcut run under 60 seconds.", "timer", "2 Oct"], ["Top 1,000", "Finished a case in the top 1,000.", "trophy", "8 Nov"],
        ["Short and sweet", "Daily formula shorter than 90% of players.", "scissors", "12 Nov"],
        ["Month of practice", "Practise 30 days in a row.", "flame", null, 23, 30], ["Lookup ready", "Finish the Lookups world.", "search", null, 0, 9],
        ["Sub 40", "Shortcut run under 40 seconds.", "zap", null, 41.2, 40], ["Case podium", "Finish a case in the top 100.", "medal", null, 210, 100],
        ["Certified practice", "Pass an MO-200 mock exam.", "badge-check", null, 64, 100], ["Night owl", "Finish a lesson after midnight.", "moon", null, 0, 1], ["Teacher's pet", "Complete every assignment before the due date.", "apple", null, 4, 5],
    ].map(([name, desc, icon, earned, prog, target]) => ({ name, desc, icon, earned, prog, target }));

    // 26 weeks x 7 days of XP, for the activity heatmap
    const ar = rnd(26);
    const activity = Array.from({ length: 26 * 7 }, (_, i) => {
        if (i < 84) return 0; // joined in September
        const v = ar();
        return i > 26 * 7 - 24 ? 20 + Math.floor(v * 90) : v < 0.25 ? 0 : Math.floor(v * 120);
    });

    const reviews = [
        { kind: "shortcut", q: "Fill down", a: { win: "Ctrl+D", mac: "Cmd+D" }, due: "Today" },
        { kind: "function", q: "Which function adds cells that meet several conditions, with the sum range first?", a: "SUMIFS", due: "Today" },
        { kind: "concept", q: "You fill =D2*G1 down from E2. What does E4 contain?", a: "=D4*G3", due: "Today" },
        { kind: "shortcut", q: "Cycle $ on a reference while editing", a: { win: "F4", mac: "Cmd+T" }, due: "Today" },
        { kind: "function", q: "VLOOKUP returns the wrong row for a product code. What is the likely missing argument?", a: "FALSE, for an exact match", due: "Tomorrow" },
        { kind: "concept", q: "What does #N/A usually mean in a lookup?", a: "The value was not found", due: "Tomorrow" },
    ];

    const colors = ["#2563c9", "#d2402b", "#7b47c9", "#13894f", "#d9831a", "#c33c86"];
    const learnerNames = ["Amara Okafor", "Ben Hall", "Chloé Durand", "Dev Patel", "Erin Moss", "Farid Nasser", "Gus Teller", "Hana Yamada", "Ivan Kovač", "Jo Wright", "Kemi Adeyemi", "Liam Byrne", "Mei Lin", "Nils Berg", "Olivia Grant", "Pedro Alves", "Quinn Foster", "Rania Haddad", "Sam Ortiz", "Tara Singh", "Uma Rao", "Victor Lund", "Wen Zhao", "Yara Costa"];
    const classSkills = ["Navigation", "Fill down", "Absolute refs", "Errors", "SUM/COUNT", "IF", "SUMIFS", "XLOOKUP"];
    const cr = rnd(210);
    const learners = learnerNames.map((name, i) => {
        const strength = 0.45 + cr() * 0.55;
        const skills = classSkills.map((_, j) => (j > 5 && cr() > 0.4 ? null : Math.round(Math.min(100, (35 + cr() * 65) * strength + (j < 2 ? 25 : 0)))));
        const missedDollar = i % 3 === 1;
        if (missedDollar) skills[2] = Math.round(20 + cr() * 25);
        return {
            id: "s" + i, name, short: name.split(" ")[0] + " " + name.split(" ")[1][0] + ".", initials: name.split(" ").map((p) => p[0]).join(""), color: colors[i % colors.length],
            progress: Math.round(40 + strength * 60), skills, lastActive: ["Today", "Today", "Yesterday", "2 days ago", "Today", "5 days ago", "Yesterday", "1 week ago"][i % 8],
            streak: Math.floor(cr() * 30), minutes: Math.round(40 + cr() * 200), accuracy: Math.round(60 + strength * 38), missedDollar, hints: +(cr() * 3).toFixed(1),
        };
    });
    const assignments = [
        { id: "a1", title: "Lock it with $", kind: "Lesson", world: "Formulas", due: "Friday 27 November", assigned: "18 Nov", done: 15, avg: 84, status: "open" },
        { id: "a2", title: "Reading errors", kind: "Lesson", world: "Formulas", due: "Wednesday 2 December", assigned: "23 Nov", done: 4, avg: 79, status: "open" },
        { id: "a3", title: "Case: Café books", kind: "Case", world: "Formulas", due: "Sunday 6 December", assigned: "23 Nov", done: 0, avg: null, status: "scheduled" },
        { id: "a4", title: "Shortcut run: Move like a pro", kind: "Run", world: "Grid basics", due: "Friday 20 November", assigned: "13 Nov", done: 22, avg: 91, status: "closed" },
        { id: "a5", title: "Tables and structured references", kind: "Lesson", world: "Formatting", due: "Friday 13 November", assigned: "6 Nov", done: 24, avg: 88, status: "closed" },
        { id: "a6", title: "Conditional formatting", kind: "Lesson", world: "Formatting", due: "Friday 6 November", assigned: "30 Oct", done: 23, avg: 86, status: "closed" },
    ];
    const cls = { name: "Business Analytics 210", section: "Section B", code: "7KQ-42M", term: "Fall 2026", teacher: "Dr. Alana Reyes", learners, skills: classSkills, assignments, weekLessons: 142, medianMinutes: "7m 40s", hintsPerLesson: 1.3, inactive: 3 };

    const notifications = [
        { icon: "flame", text: "Your streak is safe for today.", time: "2h" },
        { icon: "trophy", text: "Case 14 closes Sunday. You haven't entered yet.", time: "5h" },
        { icon: "clipboard-list", text: "Dr. Reyes assigned Reading errors, due 2 December.", time: "1d" },
        { icon: "arrow-up", text: "You moved up to 3rd in Currency league.", time: "1d" },
    ];

    const plans = [
        { id: "free", name: "Free", price: "$0", per: "", desc: "The first two worlds, the daily formula and weekly cases.", features: ["Grid basics and Formatting", "Daily formula", "Weekly cases", "Leagues"] },
        { id: "pro", name: "Pro", price: "$9", per: "per month, billed yearly", desc: "Every world, every track and unlimited practice.", features: ["All 11 worlds and 5 tracks", "Shortcut runs and review deck", "MO-200 mock exams", "Solution reveals for past cases", "Certificates of completion"], highlight: true },
        { id: "teams", name: "Teams", price: "$12", per: "per seat per month", desc: "For companies training analysts and operations staff.", features: ["Everything in Pro", "Team dashboard and reports", "Assign lessons and runs", "SSO and admin controls"] },
        { id: "class", name: "Classroom", price: "Free", per: "for verified teachers", desc: "Classes, assignments and misconception reports for schools.", features: ["Up to 200 learners", "Lesson builder", "Gradebook export", "Google Classroom and LTI"] },
    ];

    return { user, worlds, tracks, shortcuts, functions, skillGroups, leagueTiers, league, daily, cases, achievements, activity, reviews, class: cls, notifications, plans };
})();
