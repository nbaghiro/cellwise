// Tiny spreadsheet engine + grid component for the design explorer.
// Not Excel-complete: enough to make lessons, drills and puzzles feel real.

const Engine = (() => {
    const colName = (c) => {
        let s = "";
        c += 1;
        while (c > 0) {
            const m = (c - 1) % 26;
            s = String.fromCharCode(65 + m) + s;
            c = Math.floor((c - 1) / 26);
        }
        return s;
    };
    const colIndex = (s) => {
        let n = 0;
        for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
        return n - 1;
    };
    const addr = (r, c) => colName(c) + (r + 1);
    const parseAddr = (a) => {
        const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(a);
        return m ? { r: parseInt(m[2], 10) - 1, c: colIndex(m[1]) } : null;
    };

    // ---------- tokenizer ----------
    const REF_RE = /^(\$?[A-Z]{1,3}\$?\d+)(:(\$?[A-Z]{1,3}\$?\d+))?/i;
    function tokenize(src) {
        const t = [];
        let i = 0;
        while (i < src.length) {
            const ch = src[i];
            if (/\s/.test(ch)) { i++; continue; }
            if (ch === '"') {
                let j = i + 1, s = "";
                while (j < src.length) {
                    if (src[j] === '"' && src[j + 1] === '"') { s += '"'; j += 2; continue; }
                    if (src[j] === '"') break;
                    s += src[j++];
                }
                t.push({ type: "str", value: s, start: i, end: j + 1 });
                i = j + 1;
                continue;
            }
            const num = /^\d+(\.\d+)?%?/.exec(src.slice(i));
            if (num && !/^[A-Z]/i.test(src.slice(i + num[0].length))) {
                let v = parseFloat(num[0]);
                if (num[0].endsWith("%")) v /= 100;
                t.push({ type: "num", value: v, start: i, end: i + num[0].length });
                i += num[0].length;
                continue;
            }
            const ref = REF_RE.exec(src.slice(i));
            if (ref && !/^[A-Z(]/i.test(src.slice(i + ref[0].length))) {
                t.push({ type: "ref", value: ref[0].toUpperCase(), start: i, end: i + ref[0].length });
                i += ref[0].length;
                continue;
            }
            const id = /^[A-Z_][A-Z0-9_.]*/i.exec(src.slice(i));
            if (id) {
                const v = id[0].toUpperCase();
                if (v === "TRUE" || v === "FALSE") t.push({ type: "bool", value: v === "TRUE", start: i, end: i + v.length });
                else t.push({ type: "id", value: v, start: i, end: i + v.length });
                i += v.length;
                continue;
            }
            const two = src.slice(i, i + 2);
            if (["<=", ">=", "<>"].includes(two)) { t.push({ type: "op", value: two, start: i, end: i + 2 }); i += 2; continue; }
            if ("+-*/^&=<>(),:".includes(ch)) { t.push({ type: "op", value: ch, start: i, end: i + 1 }); i++; continue; }
            t.push({ type: "bad", value: ch, start: i, end: i + 1 });
            i++;
        }
        return t;
    }

    // ---------- parser (precedence climbing) ----------
    const PREC = { "=": 1, "<>": 1, "<": 1, ">": 1, "<=": 1, ">=": 1, "&": 2, "+": 3, "-": 3, "*": 4, "/": 4, "^": 5 };
    function parse(src) {
        const toks = tokenize(src);
        let p = 0;
        const peek = () => toks[p];
        const eat = (v) => {
            const tk = toks[p];
            if (!tk || (v && tk.value !== v)) throw new Error("parse");
            p++;
            return tk;
        };
        function primary() {
            const tk = peek();
            if (!tk) throw new Error("parse");
            if (tk.type === "op" && (tk.value === "-" || tk.value === "+")) { p++; const e = primary(); return tk.value === "-" ? { k: "neg", e } : e; }
            if (tk.type === "num") { p++; return { k: "lit", v: tk.value }; }
            if (tk.type === "str") { p++; return { k: "lit", v: tk.value }; }
            if (tk.type === "bool") { p++; return { k: "lit", v: tk.value }; }
            if (tk.type === "ref") { p++; return { k: "ref", v: tk.value }; }
            if (tk.type === "id") {
                p++;
                if (peek() && peek().value === "(") {
                    p++;
                    const args = [];
                    if (peek() && peek().value !== ")") {
                        args.push(expr(0));
                        while (peek() && peek().value === ",") { p++; args.push(expr(0)); }
                    }
                    eat(")");
                    return { k: "fn", name: tk.value, args };
                }
                return { k: "name", v: tk.value };
            }
            if (tk.value === "(") { p++; const e = expr(0); eat(")"); return e; }
            throw new Error("parse");
        }
        function expr(min) {
            let left = primary();
            for (;;) {
                const tk = peek();
                if (!tk || tk.type !== "op" || PREC[tk.value] === undefined || PREC[tk.value] < min) break;
                p++;
                const pr = PREC[tk.value];
                const right = expr(tk.value === "^" ? pr : pr + 1);
                left = { k: "bin", op: tk.value, l: left, r: right };
            }
            return left;
        }
        const ast = expr(0);
        if (p < toks.length) throw new Error("parse");
        return ast;
    }

    // ---------- values ----------
    const isErr = (v) => typeof v === "string" && /^#(DIV\/0!|N\/A|NAME\?|REF!|VALUE!|CIRC!|NUM!)$/.test(v);
    const toNum = (v) => {
        if (v === null || v === undefined || v === "") return 0;
        if (typeof v === "number") return v;
        if (typeof v === "boolean") return v ? 1 : 0;
        if (isErr(v)) throw v;
        const n = Number(v);
        if (Number.isNaN(n)) throw "#VALUE!";
        return n;
    };
    const toStr = (v) => (v === null || v === undefined ? "" : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : typeof v === "number" ? String(+v.toFixed(10)) : v);
    const flat = (args) => {
        const out = [];
        for (const a of args) Array.isArray(a) ? a.forEach((row) => (Array.isArray(row) ? row.forEach((x) => out.push(x)) : out.push(row))) : out.push(a);
        return out;
    };
    const nums = (args) => flat(args).filter((x) => typeof x === "number");
    const crit = (c) => {
        const s = toStr(c);
        const m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(s);
        const op = m[1] || "=";
        const rhs = m[2];
        const rn = Number(rhs);
        const isN = rhs !== "" && !Number.isNaN(rn);
        return (v) => {
            if (isN && typeof v === "number") {
                return { "=": v === rn, "<>": v !== rn, "<": v < rn, ">": v > rn, "<=": v <= rn, ">=": v >= rn }[op];
            }
            const a = toStr(v).toLowerCase(), b = rhs.toLowerCase();
            const re = new RegExp("^" + b.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
            return op === "<>" ? !re.test(a) : op === "=" ? re.test(a) : false;
        };
    };
    const col1 = (a) => (Array.isArray(a) ? flat([a]) : [a]);

    const FN = {
        SUM: (...a) => nums(a).reduce((s, x) => s + x, 0),
        AVERAGE: (...a) => { const n = nums(a); if (!n.length) throw "#DIV/0!"; return n.reduce((s, x) => s + x, 0) / n.length; },
        MIN: (...a) => { const n = nums(a); return n.length ? Math.min(...n) : 0; },
        MAX: (...a) => { const n = nums(a); return n.length ? Math.max(...n) : 0; },
        COUNT: (...a) => nums(a).length,
        COUNTA: (...a) => flat(a).filter((x) => x !== null && x !== "").length,
        PRODUCT: (...a) => nums(a).reduce((s, x) => s * x, 1),
        ROUND: (x, d) => { const f = Math.pow(10, toNum(d)); return Math.round(toNum(x) * f) / f; },
        ABS: (x) => Math.abs(toNum(x)),
        INT: (x) => Math.floor(toNum(x)),
        MOD: (a, b) => { const d = toNum(b); if (d === 0) throw "#DIV/0!"; return toNum(a) - d * Math.floor(toNum(a) / d); },
        IF: (c, a, b) => (toNum(c) ? a : b === undefined ? false : b),
        AND: (...a) => flat(a).every((x) => toNum(x)),
        OR: (...a) => flat(a).some((x) => toNum(x)),
        NOT: (x) => !toNum(x),
        IFERROR: (v, alt) => (isErr(v) ? alt : v),
        SUMIF: (rng, c, sr) => { const r = col1(rng), s = col1(sr || rng), f = crit(c); return r.reduce((t, v, i) => (f(v) ? t + (typeof s[i] === "number" ? s[i] : 0) : t), 0); },
        COUNTIF: (rng, c) => { const f = crit(c); return col1(rng).filter((v) => f(v)).length; },
        AVERAGEIF: (rng, c, sr) => { const r = col1(rng), s = col1(sr || rng), f = crit(c); const v = r.map((x, i) => (f(x) ? s[i] : null)).filter((x) => typeof x === "number"); if (!v.length) throw "#DIV/0!"; return v.reduce((a, b) => a + b, 0) / v.length; },
        XLOOKUP: (k, look, ret, nf) => { const l = col1(look), r = col1(ret); const i = l.findIndex((v) => toStr(v).toLowerCase() === toStr(k).toLowerCase()); if (i < 0) { if (nf !== undefined) return nf; throw "#N/A"; } return r[i]; },
        VLOOKUP: (k, tbl, idx, exact) => {
            const rows = tbl;
            const ci = toNum(idx) - 1;
            const approx = exact === undefined ? true : !!toNum(exact);
            if (!approx) { const row = rows.find((rw) => toStr(rw[0]).toLowerCase() === toStr(k).toLowerCase()); if (!row) throw "#N/A"; return row[ci]; }
            let best = null;
            for (const rw of rows) { if (typeof rw[0] === "number" && rw[0] <= toNum(k)) best = rw; }
            if (!best) throw "#N/A";
            return best[ci];
        },
        MATCH: (k, rng) => { const i = col1(rng).findIndex((v) => toStr(v).toLowerCase() === toStr(k).toLowerCase()); if (i < 0) throw "#N/A"; return i + 1; },
        INDEX: (rng, r, c) => { const rows = Array.isArray(rng) ? rng : [[rng]]; const ri = toNum(r) - 1, ci = c === undefined ? 0 : toNum(c) - 1; if (!rows[ri] || rows[ri][ci] === undefined) throw "#REF!"; return rows[ri][ci]; },
        LEN: (s) => toStr(s).length,
        LEFT: (s, n) => toStr(s).slice(0, n === undefined ? 1 : toNum(n)),
        RIGHT: (s, n) => { const t = toStr(s), k = n === undefined ? 1 : toNum(n); return k ? t.slice(-k) : ""; },
        MID: (s, a, n) => toStr(s).substr(toNum(a) - 1, toNum(n)),
        FIND: (needle, s, st) => { const i = toStr(s).indexOf(toStr(needle), (st ? toNum(st) : 1) - 1); if (i < 0) throw "#VALUE!"; return i + 1; },
        SEARCH: (needle, s) => { const i = toStr(s).toLowerCase().indexOf(toStr(needle).toLowerCase()); if (i < 0) throw "#VALUE!"; return i + 1; },
        UPPER: (s) => toStr(s).toUpperCase(),
        LOWER: (s) => toStr(s).toLowerCase(),
        PROPER: (s) => toStr(s).toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase()),
        TRIM: (s) => toStr(s).trim().replace(/\s+/g, " "),
        CONCAT: (...a) => flat(a).map(toStr).join(""),
        TEXTJOIN: (d, ign, ...a) => flat(a).filter((x) => !(toNum(ign) && (x === "" || x === null))).map(toStr).join(toStr(d)),
        TEXTBEFORE: (s, d) => { const t = toStr(s), i = t.indexOf(toStr(d)); if (i < 0) throw "#N/A"; return t.slice(0, i); },
        TEXTAFTER: (s, d) => { const t = toStr(s), i = t.indexOf(toStr(d)); if (i < 0) throw "#N/A"; return t.slice(i + toStr(d).length); },
        SUBSTITUTE: (s, a, b) => toStr(s).split(toStr(a)).join(toStr(b)),
        TODAY: () => 46350,
    };

    // ---------- sheet ----------
    class Sheet {
        constructor(data = {}) {
            this.raw = {};
            this.fmt = {};
            Object.entries(data).forEach(([k, v]) => this.set(k, v));
        }
        set(a, v) {
            if (v === "" || v === null || v === undefined) delete this.raw[a];
            else this.raw[a] = v;
        }
        get(a) { return this.raw[a]; }
        isFormula(a) { return typeof this.raw[a] === "string" && this.raw[a].startsWith("="); }
        value(a, stack = new Set()) {
            const raw = this.raw[a];
            if (raw === undefined) return null;
            if (typeof raw === "number") return raw;
            if (typeof raw !== "string") return raw;
            if (!raw.startsWith("=")) {
                const n = Number(raw);
                return raw.trim() !== "" && !Number.isNaN(n) ? n : raw;
            }
            if (stack.has(a)) return "#CIRC!";
            stack.add(a);
            let out;
            try {
                out = this.evalAst(parse(raw.slice(1)), stack);
                if (Array.isArray(out)) out = out[0] ? out[0][0] : null;
                if (typeof out === "number" && !Number.isFinite(out)) out = "#DIV/0!";
            } catch (e) {
                out = isErr(e) ? e : e && e.message === "parse" ? "#NAME?" : "#VALUE!";
            }
            stack.delete(a);
            return out;
        }
        range(ref, stack) {
            const [a, b] = ref.replace(/\$/g, "").split(":");
            const p = parseAddr(a), q = parseAddr(b);
            const rows = [];
            for (let r = Math.min(p.r, q.r); r <= Math.max(p.r, q.r); r++) {
                const row = [];
                for (let c = Math.min(p.c, q.c); c <= Math.max(p.c, q.c); c++) row.push(this.value(addr(r, c), stack));
                rows.push(row);
            }
            return rows;
        }
        evalAst(n, stack) {
            switch (n.k) {
                case "lit": return n.v;
                case "ref": {
                    if (n.v.includes(":")) return this.range(n.v, stack);
                    const v = this.value(n.v.replace(/\$/g, ""), stack);
                    if (isErr(v)) throw v;
                    return v;
                }
                case "name": throw "#NAME?";
                case "neg": return -toNum(this.evalAst(n.e, stack));
                case "fn": {
                    const f = FN[n.name];
                    if (!f) throw "#NAME?";
                    const lazy = n.name === "IFERROR" || n.name === "IF";
                    if (lazy && n.name === "IFERROR") {
                        let v;
                        try { v = this.evalAst(n.args[0], stack); } catch (e) { v = isErr(e) ? e : "#VALUE!"; }
                        return isErr(v) ? this.evalAst(n.args[1], stack) : v;
                    }
                    if (lazy) {
                        const c = this.evalAst(n.args[0], stack);
                        return toNum(c) ? this.evalAst(n.args[1], stack) : n.args[2] ? this.evalAst(n.args[2], stack) : false;
                    }
                    return f(...n.args.map((a) => this.evalAst(a, stack)));
                }
                case "bin": {
                    const l = this.evalAst(n.l, stack), r = this.evalAst(n.r, stack);
                    if (isErr(l)) throw l;
                    if (isErr(r)) throw r;
                    switch (n.op) {
                        case "+": return toNum(l) + toNum(r);
                        case "-": return toNum(l) - toNum(r);
                        case "*": return toNum(l) * toNum(r);
                        case "/": { const d = toNum(r); if (d === 0) throw "#DIV/0!"; return toNum(l) / d; }
                        case "^": return Math.pow(toNum(l), toNum(r));
                        case "&": return toStr(l) + toStr(r);
                        case "=": return toStr(l).toLowerCase() === toStr(r).toLowerCase();
                        case "<>": return toStr(l).toLowerCase() !== toStr(r).toLowerCase();
                        case "<": return typeof l === "number" ? l < toNum(r) : toStr(l) < toStr(r);
                        case ">": return typeof l === "number" ? l > toNum(r) : toStr(l) > toStr(r);
                        case "<=": return toNum(l) <= toNum(r);
                        case ">=": return toNum(l) >= toNum(r);
                    }
                }
            }
            throw "#VALUE!";
        }
        clone() { const s = new Sheet(); s.raw = { ...this.raw }; s.fmt = JSON.parse(JSON.stringify(this.fmt)); return s; }
    }

    // shift relative refs by (dr, dc), respecting $
    function shiftFormula(f, dr, dc) {
        if (typeof f !== "string" || !f.startsWith("=")) return f;
        const toks = tokenize(f.slice(1));
        let out = f.slice(1);
        for (let i = toks.length - 1; i >= 0; i--) {
            const tk = toks[i];
            if (tk.type !== "ref") continue;
            const moved = tk.value.split(":").map((part) => {
                const m = /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(part);
                const c = m[1] ? m[2] : colName(Math.max(0, colIndex(m[2]) + dc));
                const r = m[3] ? m[4] : String(Math.max(1, parseInt(m[4], 10) + dr));
                return m[1] + c + m[3] + r;
            }).join(":");
            out = out.slice(0, tk.start) + moved + out.slice(tk.end);
        }
        return "=" + out;
    }

    // F4 cycle on the ref nearest the caret
    function cycleRef(text, caret) {
        const body = text.startsWith("=") ? text.slice(1) : text;
        const toks = tokenize(body).filter((t) => t.type === "ref");
        if (!toks.length) return { text, caret };
        const pos = caret - 1;
        const tk = toks.find((t) => pos >= t.start && pos <= t.end) || toks[toks.length - 1];
        const part = tk.value.split(":")[0];
        const m = /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(part);
        const state = (m[1] ? 2 : 0) + (m[3] ? 1 : 0);
        const next = { 0: [1, 1], 3: [0, 1], 1: [1, 0], 2: [0, 0] }[state];
        const fix = (p) => { const q = /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(p); return (next[0] ? "$" : "") + q[2] + (next[1] ? "$" : "") + q[4]; };
        const rep = tk.value.split(":").map(fix).join(":");
        const nb = body.slice(0, tk.start) + rep + body.slice(tk.end);
        return { text: "=" + nb, caret: tk.start + 1 + rep.length };
    }

    return { colName, colIndex, addr, parseAddr, tokenize, parse, Sheet, shiftFormula, cycleRef, isErr, toStr };
})();

// ---------- formatting ----------
function fmtValue(v, f = {}) {
    if (v === null || v === undefined) return "";
    if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
    if (typeof v === "number") {
        if (f.num === "cur") return (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (f.num === "pct") return (v * 100).toLocaleString("en-US", { maximumFractionDigits: 1 }) + "%";
        if (f.num === "int") return Math.round(v).toLocaleString("en-US");
        if (f.num === "date") { const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }); }
        return String(+v.toFixed(6));
    }
    return String(v);
}

// ---------- Grid component ----------
const REF_COLORS = ["var(--ref1)", "var(--ref2)", "var(--ref3)", "var(--ref4)", "var(--ref5)", "var(--ref6)"];

class Grid {
    static live = new Set();
    constructor(host, opts) {
        this.host = host;
        this.o = Object.assign({ rows: 12, cols: 6, widths: {}, locked: [], headerRow: false, formulaBar: true, statusBar: true }, opts);
        if (this.o.pad !== false) { this.o.rows = Math.max(this.o.rows, 60); this.o.cols = Math.max(this.o.cols, 26); }
        this.sheet = opts.sheet || new Engine.Sheet(opts.data || {});
        this.sel = { r: opts.start ? opts.start[0] : 0, c: opts.start ? opts.start[1] : 0 };
        this.anchor = { ...this.sel };
        this.editing = null;
        this.marks = {};
        this.undo = [];
        this.listeners = [];
        this.build();
        this.render();
        Grid.live.add(this);
        requestAnimationFrame(() => this.fit());
        setTimeout(() => this.fit(), 80);
    }
    /* Grow the sheet's scroll area into whatever space is free in its scroll container,
       so a sheet takes all the room a screen gives it and scrolls inside itself. */
    fit() {
        if (this.o.fill === false || !this.host.isConnected) return;
        const sc = this.host.querySelector(".gscroll");
        let cont = this.host.parentElement;
        while (cont && cont !== document.body) {
            const oy = getComputedStyle(cont).overflowY;
            if (oy === "auto" || oy === "scroll") break;
            cont = cont.parentElement;
        }
        if (!cont || cont === document.body) return;
        const base = this.o.minHeight || 200;
        sc.style.flex = "none";
        sc.style.height = base + "px";
        // scrollHeight never drops below clientHeight, so measure where the content actually ends
        const cr = cont.getBoundingClientRect(), cs = getComputedStyle(cont);
        let bottom = 0;
        for (const ch of cont.children) { if (getComputedStyle(ch).position !== "absolute") bottom = Math.max(bottom, ch.getBoundingClientRect().bottom); }
        const used = bottom - cr.top - cont.clientTop + cont.scrollTop + parseFloat(cs.paddingBottom || 0);
        const free = cont.clientHeight - used;
        const full = this.table.offsetHeight + 2;
        sc.style.height = Math.min(full, base + Math.max(0, free)) + "px";
        // sheets side by side in the same container end on the same line
        const me = sc.getBoundingClientRect();
        for (const g of Grid.live) {
            if (g === this || !g.host.isConnected || !cont.contains(g.host) || g.o.fill === false) continue;
            const osc = g.host.querySelector(".gscroll"), o = osc.getBoundingClientRect();
            const beside = o.left >= me.right - 2 || o.right <= me.left + 2;
            const overlap = o.top < me.bottom && o.bottom > me.top;
            if (beside && overlap && Math.abs(o.bottom - me.bottom) > 2) {
                const want = osc.clientHeight + (me.bottom - o.bottom);
                if (want > 120) { osc.style.flex = "none"; osc.style.height = Math.min(g.table.offsetHeight + 2, want) + "px"; }
            }
        }
    }
    on(fn) { this.listeners.push(fn); }
    emit(ev) { this.listeners.forEach((f) => f(ev, this)); }
    mod(e) { return e.ctrlKey || e.metaKey; }

    build() {
        const h = this.host;
        h.classList.add("grid-wrap");
        h.innerHTML = `
          ${this.o.formulaBar ? `<div class="fbar"><div class="namebox"></div><div class="fx">fx</div><div class="fin" contenteditable="false" spellcheck="false"></div></div>` : ""}
          <div class="gscroll"><div class="gbody" tabindex="0"><table class="gt"></table><div class="g-overlay"></div></div></div>
          ${this.o.statusBar ? `<div class="gstatus"><span class="gs-mode">Ready</span><span class="gs-agg"></span></div>` : ""}`;
        this.table = h.querySelector(".gt");
        this.body = h.querySelector(".gbody");
        this.overlay = h.querySelector(".g-overlay");
        this.namebox = h.querySelector(".namebox");
        this.fin = h.querySelector(".fin");
        let html = "<thead><tr><th class='corner'></th>";
        for (let c = 0; c < this.o.cols; c++) html += `<th class="ch" data-c="${c}" style="width:${this.o.widths[c] || 92}px">${Engine.colName(c)}</th>`;
        html += "</tr></thead><tbody>";
        for (let r = 0; r < this.o.rows; r++) {
            html += `<tr><th class="rh" data-r="${r}">${r + 1}</th>`;
            for (let c = 0; c < this.o.cols; c++) html += `<td data-r="${r}" data-c="${c}"></td>`;
            html += "</tr>";
        }
        this.table.innerHTML = html + "</tbody>";
        this.cells = {};
        this.table.querySelectorAll("td").forEach((td) => (this.cells[td.dataset.r + "," + td.dataset.c] = td));

        this.body.addEventListener("keydown", (e) => this.onKey(e));
        let dragging = false;
        this.table.addEventListener("mousedown", (e) => {
            const td = e.target.closest("td");
            const rh = e.target.closest("th.rh"), ch = e.target.closest("th.ch");
            if (this.editing && this.editing.text.startsWith("=") && td) {
                e.preventDefault();
                this.pointRef(+td.dataset.r, +td.dataset.c, e.shiftKey);
                dragging = "point";
                return;
            }
            if (this.editing) this.commit(0, 0);
            if (rh) { this.selectRow(+rh.dataset.r); return; }
            if (ch) { this.selectCol(+ch.dataset.c); return; }
            if (!td) return;
            e.preventDefault();
            this.body.focus();
            const r = +td.dataset.r, c = +td.dataset.c;
            if (e.shiftKey) this.sel = { r, c };
            else { this.sel = { r, c }; this.anchor = { r, c }; }
            dragging = "sel";
            this.render();
            this.emit({ type: "select", via: "mouse" });
        });
        this.table.addEventListener("mouseover", (e) => {
            const td = e.target.closest("td");
            if (!dragging || !td || !(e.buttons & 1)) return;
            if (dragging === "point") { this.pointRef(+td.dataset.r, +td.dataset.c, true); return; }
            this.sel = { r: +td.dataset.r, c: +td.dataset.c };
            this.render();
        });
        window.addEventListener("mouseup", () => (dragging = false));
        this.table.addEventListener("dblclick", (e) => { const td = e.target.closest("td"); if (td) this.startEdit(null); });
    }

    get rect() {
        return { r1: Math.min(this.anchor.r, this.sel.r), r2: Math.max(this.anchor.r, this.sel.r), c1: Math.min(this.anchor.c, this.sel.c), c2: Math.max(this.anchor.c, this.sel.c) };
    }
    get activeAddr() { return Engine.addr(this.anchor.r, this.anchor.c); }
    inBounds(r, c) { return r >= 0 && c >= 0 && r < this.o.rows && c < this.o.cols; }
    filled(r, c) { return this.sheet.get(Engine.addr(r, c)) !== undefined; }
    isLocked(a) { return this.o.locked.includes(a); }

    edge(r, c, dr, dc) {
        // Ctrl+Arrow semantics
        const nr = r + dr, nc = c + dc;
        if (!this.inBounds(nr, nc)) return { r, c };
        if (this.filled(r, c) && this.filled(nr, nc)) {
            let pr = r, pc = c;
            while (this.inBounds(pr + dr, pc + dc) && this.filled(pr + dr, pc + dc)) { pr += dr; pc += dc; }
            return { r: pr, c: pc };
        }
        let pr = nr, pc = nc;
        while (this.inBounds(pr, pc) && !this.filled(pr, pc)) {
            if (!this.inBounds(pr + dr, pc + dc)) return { r: pr, c: pc };
            pr += dr; pc += dc;
        }
        return { r: pr, c: pc };
    }

    selectRow(r) { this.anchor = { r, c: 0 }; this.sel = { r, c: this.o.cols - 1 }; this.render(); this.emit({ type: "cmd", cmd: "selectRow" }); }
    selectCol(c) { this.anchor = { r: 0, c }; this.sel = { r: this.o.rows - 1, c }; this.render(); this.emit({ type: "cmd", cmd: "selectCol" }); }

    pushUndo() { this.undo.push(JSON.stringify(this.sheet.raw)); if (this.undo.length > 50) this.undo.shift(); }

    onKey(e) {
        if (this.editing) return this.onEditKey(e);
        const k = e.key, mod = this.mod(e);
        const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
        const emitCmd = (cmd, extra = {}) => this.emit({ type: "cmd", cmd, keys: this.keyLabel(e), ...extra });
        if (dirs[k]) {
            e.preventDefault();
            const [dr, dc] = dirs[k];
            const from = e.shiftKey ? this.sel : this.anchor;
            let to = mod ? this.edge(from.r, from.c, dr, dc) : { r: from.r + dr, c: from.c + dc };
            if (!this.inBounds(to.r, to.c)) to = { r: from.r, c: from.c };
            if (e.shiftKey) this.sel = to;
            else { this.sel = to; this.anchor = { ...to }; }
            this.render();
            emitCmd((mod ? "jump" : "move") + (e.shiftKey ? "Select" : "") + k.replace("Arrow", ""));
            return;
        }
        if (k === "Home") {
            e.preventDefault();
            const to = mod ? { r: 0, c: 0 } : { r: (e.shiftKey ? this.sel : this.anchor).r, c: 0 };
            if (e.shiftKey) this.sel = to; else { this.sel = { ...to }; this.anchor = { ...to }; }
            this.render(); emitCmd(mod ? "home" : "rowStart"); return;
        }
        if (k === "PageDown" || k === "PageUp") {
            e.preventDefault();
            const sc = this.host.querySelector(".gscroll");
            const rowH = (this.cells["0,0"] || {}).offsetHeight || 26, colW = 92;
            const sign = k === "PageDown" ? 1 : -1;
            const from = e.shiftKey ? this.sel : this.anchor;
            let to;
            if (e.altKey) { const n = Math.max(1, Math.floor((sc.clientWidth - 40) / colW)); to = { r: from.r, c: Math.max(0, Math.min(this.o.cols - 1, from.c + sign * n)) }; sc.scrollLeft += sign * n * colW; }
            else { const n = Math.max(1, Math.floor((sc.clientHeight - 24) / rowH)); to = { r: Math.max(0, Math.min(this.o.rows - 1, from.r + sign * n)), c: from.c }; sc.scrollTop += sign * n * rowH; }
            if (e.shiftKey) this.sel = to; else { this.sel = { ...to }; this.anchor = { ...to }; }
            this.render(); emitCmd(k === "PageDown" ? "pageDown" : "pageUp"); return;
        }
        if (k === "Backspace" && mod) { e.preventDefault(); this.reveal(true); return; }
        if (k === "Escape") { this.render(); return; }
        if (k === "End" && mod) {
            e.preventDefault();
            let mr = 0, mc = 0;
            Object.keys(this.sheet.raw).forEach((a) => { const p = Engine.parseAddr(a); mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); });
            if (e.shiftKey) this.sel = { r: mr, c: mc }; else { this.sel = { r: mr, c: mc }; this.anchor = { ...this.sel }; }
            this.render(); emitCmd("end"); return;
        }
        if (k === " " && e.shiftKey && !mod) { e.preventDefault(); this.selectRow(this.anchor.r); return; }
        if (k === " " && e.ctrlKey) { e.preventDefault(); this.selectCol(this.anchor.c); return; }
        if (mod && k.toLowerCase() === "a") { e.preventDefault(); this.selectRegion(); emitCmd("selectRegion"); return; }
        if (mod && k.toLowerCase() === "d") { e.preventDefault(); this.fill("down"); emitCmd("fillDown"); return; }
        if (mod && k.toLowerCase() === "r") { e.preventDefault(); this.fill("right"); emitCmd("fillRight"); return; }
        if (mod && k.toLowerCase() === "b") { e.preventDefault(); this.formatSel((f) => (f.bold = !f.bold)); emitCmd("bold"); return; }
        if (mod && k.toLowerCase() === "z") { e.preventDefault(); const s = this.undo.pop(); if (s) { this.sheet.raw = JSON.parse(s); this.render(); this.emit({ type: "change" }); } emitCmd("undo"); return; }
        if (mod && e.shiftKey && (e.code === "Digit4")) { e.preventDefault(); this.formatSel((f) => (f.num = "cur")); emitCmd("fmtCurrency"); return; }
        if (mod && e.shiftKey && (e.code === "Digit5")) { e.preventDefault(); this.formatSel((f) => (f.num = "pct")); emitCmd("fmtPercent"); return; }
        if (mod && e.shiftKey && (e.code === "Digit1")) { e.preventDefault(); this.formatSel((f) => (f.num = "int")); emitCmd("fmtNumber"); return; }
        if (e.ctrlKey && e.code === "Semicolon") { e.preventDefault(); this.write(this.activeAddr, 46350, { num: "date" }); emitCmd("today"); return; }
        if ((e.altKey && e.code === "Equal") || (e.metaKey && e.shiftKey && e.code === "KeyT")) { e.preventDefault(); this.autoSum(); emitCmd("autoSum"); return; }
        if (k === "F2" || (e.ctrlKey && k.toLowerCase() === "u")) { e.preventDefault(); this.startEdit(null); emitCmd("edit"); return; }
        if (k === "Enter") { e.preventDefault(); this.move(e.shiftKey ? -1 : 1, 0); return; }
        if (k === "Tab") { e.preventDefault(); this.move(0, e.shiftKey ? -1 : 1); return; }
        if (k === "Delete" || k === "Backspace") {
            e.preventDefault();
            this.pushUndo();
            const R = this.rect;
            for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) { const a = Engine.addr(r, c); if (!this.isLocked(a)) this.sheet.set(a, ""); }
            this.render(); this.emit({ type: "change" }); emitCmd("clear"); return;
        }
        if (k.length === 1 && !mod && !e.altKey) {
            e.preventDefault();
            this.startEdit(k);
        }
    }

    keyLabel(e) {
        const p = [];
        if (e.ctrlKey) p.push("Ctrl");
        if (e.metaKey) p.push("Cmd");
        if (e.altKey) p.push(document.body.dataset.os === "mac" ? "Option" : "Alt");
        if (e.shiftKey) p.push("Shift");
        let k = e.key;
        if (k === " ") k = "Space";
        if (e.code && e.code.startsWith("Digit") && e.shiftKey) k = e.code.slice(5);
        if (e.code === "Equal") k = "=";
        if (e.code === "Semicolon") k = ";";
        if (!["Control", "Meta", "Alt", "Shift"].includes(k)) p.push(k.length === 1 ? k.toUpperCase() : k.replace("Arrow", ""));
        return p;
    }

    move(dr, dc) {
        const to = { r: Math.max(0, Math.min(this.o.rows - 1, this.anchor.r + dr)), c: Math.max(0, Math.min(this.o.cols - 1, this.anchor.c + dc)) };
        this.sel = to; this.anchor = { ...to }; this.render();
    }

    selectRegion() {
        let r1 = this.anchor.r, r2 = this.anchor.r, c1 = this.anchor.c, c2 = this.anchor.c;
        let grew = true;
        while (grew) {
            grew = false;
            const any = (rs, re, cs, ce) => { for (let r = rs; r <= re; r++) for (let c = cs; c <= ce; c++) if (this.inBounds(r, c) && this.filled(r, c)) return true; return false; };
            if (r1 > 0 && any(r1 - 1, r1 - 1, c1 - 1, c2 + 1)) { r1--; grew = true; }
            if (r2 < this.o.rows - 1 && any(r2 + 1, r2 + 1, c1 - 1, c2 + 1)) { r2++; grew = true; }
            if (c1 > 0 && any(r1 - 1, r2 + 1, c1 - 1, c1 - 1)) { c1--; grew = true; }
            if (c2 < this.o.cols - 1 && any(r1 - 1, r2 + 1, c2 + 1, c2 + 1)) { c2++; grew = true; }
        }
        this.anchor = { r: r1, c: c1 }; this.sel = { r: r2, c: c2 }; this.render();
    }

    fill(dir) {
        const R = this.rect;
        this.pushUndo();
        if (dir === "down") {
            for (let c = R.c1; c <= R.c2; c++) {
                const src = Engine.addr(R.r1, c);
                for (let r = R.r1 + 1; r <= R.r2; r++) {
                    const a = Engine.addr(r, c);
                    if (this.isLocked(a)) continue;
                    this.sheet.set(a, Engine.shiftFormula(this.sheet.get(src), r - R.r1, 0));
                    if (this.sheet.fmt[src]) this.sheet.fmt[a] = { ...this.sheet.fmt[src] };
                }
            }
        } else {
            for (let r = R.r1; r <= R.r2; r++) {
                const src = Engine.addr(r, R.c1);
                for (let c = R.c1 + 1; c <= R.c2; c++) {
                    const a = Engine.addr(r, c);
                    if (this.isLocked(a)) continue;
                    this.sheet.set(a, Engine.shiftFormula(this.sheet.get(src), 0, c - R.c1));
                }
            }
        }
        this.flash(R);
        this.render();
        this.emit({ type: "change" });
    }

    autoSum() {
        const { r, c } = this.anchor;
        let top = r - 1;
        while (top >= 0 && typeof this.sheet.value(Engine.addr(top, c)) === "number") top--;
        if (top + 1 <= r - 1) this.startEdit(`=SUM(${Engine.addr(top + 1, c)}:${Engine.addr(r - 1, c)})`);
        else this.startEdit("=SUM()");
    }

    formatSel(fn) {
        const R = this.rect;
        for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) { const a = Engine.addr(r, c); this.sheet.fmt[a] = this.sheet.fmt[a] || {}; fn(this.sheet.fmt[a]); }
        this.render(); this.emit({ type: "change" });
    }

    write(a, v, f) {
        if (this.isLocked(a)) { this.emit({ type: "locked", addr: a }); return; }
        this.pushUndo();
        this.sheet.set(a, v);
        if (f) this.sheet.fmt[a] = { ...(this.sheet.fmt[a] || {}), ...f };
        this.render();
        this.emit({ type: "change", addr: a });
    }

    startEdit(initial) {
        const a = this.activeAddr;
        if (this.isLocked(a)) { this.emit({ type: "locked", addr: a }); this.shake(); return; }
        const cur = this.sheet.get(a);
        const text = initial !== null ? initial : cur === undefined ? "" : String(cur);
        this.editing = { addr: a, text, caret: text.length };
        this.renderEditor();
        this.emit({ type: "editStart" });
    }

    renderEditor() {
        const td = this.cells[this.anchor.r + "," + this.anchor.c];
        let inp = this.body.querySelector(".cell-input");
        if (!inp) {
            inp = document.createElement("input");
            inp.className = "cell-input";
            inp.spellcheck = false;
            inp.addEventListener("keydown", (e) => { e.stopPropagation(); this.onEditKey(e); });
            inp.addEventListener("input", () => { this.editing.text = inp.value; this.editing.caret = inp.selectionStart; this.paintRefs(); });
            inp.addEventListener("blur", () => setTimeout(() => { if (this.editing && document.activeElement !== inp) this.commit(0, 0, true); }, 120));
            this.body.appendChild(inp);
        }
        inp.style.left = td.offsetLeft + "px";
        inp.style.top = td.offsetTop + "px";
        inp.style.minWidth = td.offsetWidth + "px";
        inp.style.height = td.offsetHeight + "px";
        inp.value = this.editing.text;
        inp.focus({ preventScroll: true });
        inp.setSelectionRange(this.editing.caret, this.editing.caret);
        this.input = inp;
        this.paintRefs();
    }

    pointRef(r, c, extend) {
        const ed = this.editing;
        const a = Engine.addr(r, c);
        const t = ed.text;
        if (extend && ed.point) {
            const ref = ed.point.start + ":" + a;
            ed.text = t.slice(0, ed.point.pos) + ref + t.slice(ed.point.pos + ed.point.len);
            ed.point.len = ref.length;
        } else {
            const pos = this.input ? this.input.selectionStart : t.length;
            ed.text = t.slice(0, pos) + a + t.slice(pos);
            ed.point = { start: a, pos, len: a.length };
        }
        ed.caret = ed.point.pos + ed.point.len;
        this.renderEditor();
        this.emit({ type: "point" });
    }

    onEditKey(e) {
        const ed = this.editing;
        if (!ed) return;
        if (e.key === "F4" || (e.metaKey && e.key.toLowerCase() === "t")) {
            e.preventDefault();
            const res = Engine.cycleRef(this.input.value, this.input.selectionStart);
            ed.text = res.text; ed.caret = res.caret;
            this.renderEditor();
            this.emit({ type: "cmd", cmd: "cycleRef", keys: [document.body.dataset.os === "mac" ? "Cmd+T" : "F4"] });
            return;
        }
        if (e.key === "Enter") { e.preventDefault(); if (e.ctrlKey || e.metaKey) return this.commitFillSel(); return this.commit(e.shiftKey ? -1 : 1, 0); }
        if (e.key === "Tab") { e.preventDefault(); return this.commit(0, e.shiftKey ? -1 : 1); }
        if (e.key === "Escape") { e.preventDefault(); this.cancel(); return; }
        ed.point = null;
    }

    commitFillSel() {
        const R = this.rect;
        const text = this.input.value;
        this.pushUndo();
        for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) this.sheet.set(Engine.addr(r, c), Engine.shiftFormula(text, r - R.r1, c - R.c1));
        this.closeEditor();
        this.render();
        this.emit({ type: "change" });
        this.emit({ type: "cmd", cmd: "fillSelection" });
    }

    commit(dr, dc, blur) {
        const ed = this.editing;
        if (!ed) return;
        const v = this.input ? this.input.value : ed.text;
        this.pushUndo();
        let text = v;
        if (text.startsWith("=")) {
            const open = (text.match(/\(/g) || []).length - (text.match(/\)/g) || []).length;
            if (open > 0) text += ")".repeat(open);
            text = "=" + text.slice(1).replace(/\b([a-z]+)(?=\()/gi, (m) => m.toUpperCase()).replace(/\$?[a-z]{1,3}\$?\d+/gi, (m) => m.toUpperCase());
        }
        this.sheet.set(ed.addr, text);
        this.closeEditor(blur);
        if (dr || dc) this.move(dr, dc);
        else this.render();
        this.emit({ type: "change", addr: ed.addr, text });
    }
    cancel() { this.closeEditor(); this.render(); this.emit({ type: "cancel" }); }
    closeEditor(blur) {
        this.editing = null;
        if (this.input) { this.input.remove(); this.input = null; }
        if (!blur) this.body.focus();
        this.paintRefs();
    }

    paintRefs() {
        this.overlay.querySelectorAll(".refbox").forEach((n) => n.remove());
        const ed = this.editing;
        const text = ed ? ed.text : "";
        if (this.fin) this.fin.innerHTML = this.formulaHTML(ed ? text : this.displayRaw());
        const mode = this.host.querySelector(".gs-mode");
        if (mode) mode.textContent = ed ? (ed.point ? "Point" : "Edit") : "Ready";
        if (!ed || !text.startsWith("=")) return;
        const refs = Engine.tokenize(text.slice(1)).filter((t) => t.type === "ref");
        const seen = {};
        refs.forEach((t) => {
            const key = t.value.replace(/\$/g, "");
            if (seen[key] === undefined) seen[key] = Object.keys(seen).length;
            const [a, b] = key.split(":");
            const p = Engine.parseAddr(a), q = Engine.parseAddr(b || a);
            if (!p || !q || !this.inBounds(p.r, p.c)) return;
            const box = this.boxFor(Math.min(p.r, q.r), Math.min(p.c, q.c), Math.min(this.o.rows - 1, Math.max(p.r, q.r)), Math.min(this.o.cols - 1, Math.max(p.c, q.c)));
            const d = document.createElement("div");
            d.className = "refbox";
            d.style.cssText = box + `;--rc:${REF_COLORS[seen[key] % REF_COLORS.length]}`;
            this.overlay.appendChild(d);
        });
    }

    formulaHTML(text) {
        const esc = (s) => s.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));
        if (!text || !text.startsWith("=")) return esc(text || "");
        const toks = Engine.tokenize(text.slice(1));
        const seen = {};
        let out = "=", last = 0;
        const body = text.slice(1);
        toks.forEach((t) => {
            out += esc(body.slice(last, t.start));
            const s = esc(body.slice(t.start, t.end));
            if (t.type === "ref") {
                const key = t.value.replace(/\$/g, "");
                if (seen[key] === undefined) seen[key] = Object.keys(seen).length;
                out += `<span class="tk-ref" style="--rc:${REF_COLORS[seen[key] % REF_COLORS.length]}">${s}</span>`;
            } else if (t.type === "id") out += `<span class="tk-fn">${s}</span>`;
            else if (t.type === "str") out += `<span class="tk-str">${s}</span>`;
            else if (t.type === "num") out += `<span class="tk-num">${s}</span>`;
            else out += s;
            last = t.end;
        });
        return out + esc(body.slice(last));
    }

    displayRaw() { const v = this.sheet.get(this.activeAddr); return v === undefined ? "" : String(v); }

    boxFor(r1, c1, r2, c2) {
        const a = this.cells[r1 + "," + c1], b = this.cells[r2 + "," + c2];
        return `left:${a.offsetLeft}px;top:${a.offsetTop}px;width:${b.offsetLeft + b.offsetWidth - a.offsetLeft}px;height:${b.offsetTop + b.offsetHeight - a.offsetTop}px`;
    }

    flash(R) {
        const d = document.createElement("div");
        d.className = "fillflash";
        d.style.cssText = this.boxFor(R.r1, R.c1, R.r2, R.c2);
        this.overlay.appendChild(d);
        setTimeout(() => d.remove(), 700);
    }
    shake() { this.host.classList.remove("shake"); void this.host.offsetWidth; this.host.classList.add("shake"); }

    mark(a, cls) { this.marks[a] = cls; this.render(); }
    clearMarks() { this.marks = {}; this.render(); }

    render() {
        const R = this.rect;
        for (let r = 0; r < this.o.rows; r++) {
            for (let c = 0; c < this.o.cols; c++) {
                const a = Engine.addr(r, c);
                const td = this.cells[r + "," + c];
                const v = this.sheet.value(a);
                const f = this.sheet.fmt[a] || {};
                td.textContent = this.o.showFormulas && this.sheet.isFormula(a) ? this.sheet.get(a) : fmtValue(v, f);
                td.className = "";
                if (typeof v === "number") td.classList.add("num");
                if (this.sheet.isFormula(a)) td.classList.add("fcell");
                if (Engine.isErr(v)) td.classList.add("err");
                if (f.bold) td.classList.add("b");
                if (f.cls) td.classList.add(...f.cls.split(/\s+/).filter(Boolean));
                if (this.isLocked(a)) td.classList.add("locked");
                if (this.marks[a]) td.classList.add(this.marks[a]);
                if (r >= R.r1 && r <= R.r2 && c >= R.c1 && c <= R.c2 && (R.r1 !== R.r2 || R.c1 !== R.c2)) td.classList.add("insel");
            }
        }
        this.table.querySelectorAll("th.ch").forEach((th) => th.classList.toggle("hl", +th.dataset.c >= R.c1 && +th.dataset.c <= R.c2));
        this.table.querySelectorAll("th.rh").forEach((th) => th.classList.toggle("hl", +th.dataset.r >= R.r1 && +th.dataset.r <= R.r2));
        let cur = this.overlay.querySelector(".gcursor");
        if (!cur) {
            cur = document.createElement("div");
            cur.className = "gcursor";
            cur.innerHTML = '<i class="fillh"></i>';
            this.overlay.appendChild(cur);
        }
        cur.style.cssText = this.boxFor(R.r1, R.c1, R.r2, R.c2);
        if (this.namebox) this.namebox.textContent = R.r1 === R.r2 && R.c1 === R.c2 ? this.activeAddr : `${Engine.addr(R.r1, R.c1)}:${Engine.addr(R.r2, R.c2)}`;
        const agg = this.host.querySelector(".gs-agg");
        if (agg) {
            const vals = [];
            for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) { const v = this.sheet.value(Engine.addr(r, c)); if (typeof v === "number") vals.push(v); }
            const count = (R.r2 - R.r1 + 1) * (R.c2 - R.c1 + 1);
            agg.innerHTML = vals.length > 1 ? `<span>Average <b>${fmtValue(vals.reduce((a, b) => a + b, 0) / vals.length)}</b></span><span>Count <b>${count}</b></span><span>Sum <b>${fmtValue(vals.reduce((a, b) => a + b, 0))}</b></span>` : "";
        }
        this.paintRefs();
        if (this.body === document.activeElement) this.reveal(false);
    }
    reveal(center) {
        const td = this.cells[this.sel.r + "," + this.sel.c];
        const sc = this.host.querySelector(".gscroll");
        if (!td || !sc) return;
        const top = td.offsetTop, left = td.offsetLeft, hh = 25, rw = 41;
        if (center) { sc.scrollTop = top - sc.clientHeight / 2; sc.scrollLeft = left - sc.clientWidth / 2; return; }
        if (top - hh < sc.scrollTop) sc.scrollTop = top - hh;
        else if (top + td.offsetHeight > sc.scrollTop + sc.clientHeight) sc.scrollTop = top + td.offsetHeight - sc.clientHeight;
        if (left - rw < sc.scrollLeft) sc.scrollLeft = left - rw;
        else if (left + td.offsetWidth > sc.scrollLeft + sc.clientWidth) sc.scrollLeft = left + td.offsetWidth - sc.clientWidth;
    }
}

window.addEventListener("resize", () => { for (const g of Grid.live) { if (!g.host.isConnected) Grid.live.delete(g); else g.fit(); } });
