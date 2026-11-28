import { toNumber } from "../coerce";
import type { Context } from "../context";
import {
    dayOfWeek,
    daysInMonth,
    isLeapYear,
    MAX_SERIAL,
    parseDateText,
    parseDateTimeText,
    parseTimeText,
    serialFromYmd,
    ymdFromSerial,
} from "../dates";
import { type Arg, eachValue, int, num, scalarOf, text } from "../helpers";
import { CellError, ERR } from "../values";
import { def, type FnTable } from "./registry";

function serial(v: Arg, ctx: Context): number {
    const n = num(v, ctx);
    if (n < 0 || n > MAX_SERIAL + 1) throw ERR.NUM;
    return n;
}

const dateOf = (v: Arg, ctx: Context) => Math.floor(serial(v, ctx));

function checked(s: number): number {
    if (s < 0 || s > MAX_SERIAL) throw ERR.NUM;
    return s;
}

function addMonths(start: number, months: number, endOfMonth: boolean): number {
    const { y, m, d } = ymdFromSerial(start);
    const total = y * 12 + (m - 1) + Math.trunc(months);
    const ny = Math.floor(total / 12);
    const nm = (total % 12) + 1;
    const last = daysInMonth(ny, nm);
    return checked(serialFromYmd(ny, nm, endOfMonth ? last : Math.min(d, last)));
}

const WEEKDAY_START: Record<number, number> = {
    1: 0,
    2: 1,
    11: 1,
    12: 2,
    13: 3,
    14: 4,
    15: 5,
    16: 6,
    17: 0,
};

/** Weekend days as a Monday-first mask of seven flags. */
function weekendMask(v: Arg, ctx: Context): boolean[] {
    if (v === undefined) return [false, false, false, false, false, true, true];
    const s = scalarOf(v, ctx);
    if (typeof s === "string") {
        if (!/^[01]{7}$/.test(s) || s === "1111111") throw ERR.VALUE;
        return s.split("").map((c) => c === "1");
    }
    const code = Math.trunc(toNumber(s));
    const mask = [false, false, false, false, false, false, false];
    if (code >= 1 && code <= 7) {
        mask[(code + 4) % 7] = true;
        mask[(code + 5) % 7] = true;
    } else if (code >= 11 && code <= 17) {
        mask[(code - 11 + 6) % 7] = true;
    } else throw ERR.NUM;
    return mask;
}

function holidays(v: Arg, ctx: Context): Set<number> {
    const out = new Set<number>();
    eachValue(v, ctx, (s) => {
        if (s instanceof CellError) throw s;
        if (s === null) return;
        out.add(Math.floor(toNumber(s)));
    });
    return out;
}

const isWorkday = (d: number, mask: boolean[], hol: Set<number>) =>
    !mask[(dayOfWeek(d) + 6) % 7] && !hol.has(d);

function networkDays(start: number, end: number, mask: boolean[], hol: Set<number>): number {
    const [a, b, sign] = start <= end ? [start, end, 1] : [end, start, -1];
    let n = 0;
    for (let d = a; d <= b; d++) if (isWorkday(d, mask, hol)) n++;
    return n * sign;
}

function workday(start: number, days: number, mask: boolean[], hol: Set<number>): number {
    if (mask.every(Boolean)) throw ERR.VALUE;
    let d = start;
    let left = Math.trunc(days);
    const step = left < 0 ? -1 : 1;
    while (left !== 0) {
        d += step;
        if (isWorkday(d, mask, hol)) left -= step;
    }
    return checked(d);
}

function days360(start: number, end: number, european: boolean): number {
    const a = ymdFromSerial(start);
    const b = ymdFromSerial(end);
    let d1 = a.d;
    let d2 = b.d;
    if (european) {
        if (d1 === 31) d1 = 30;
        if (d2 === 31) d2 = 30;
    } else {
        const lastFeb = (x: typeof a) => x.m === 2 && x.d === daysInMonth(x.y, 2);
        if (lastFeb(a) && lastFeb(b)) d2 = 30;
        if (lastFeb(a)) d1 = 30;
        if (d2 === 31 && d1 >= 30) d2 = 30;
        if (d1 === 31) d1 = 30;
    }
    return (b.y - a.y) * 360 + (b.m - a.m) * 30 + (d2 - d1);
}

function yearFrac(s: number, e: number, basis: number): number {
    const [start, end] = s <= e ? [s, e] : [e, s];
    switch (basis) {
        case 0: {
            const a = ymdFromSerial(start);
            const b = ymdFromSerial(end);
            let d1 = a.d;
            let d2 = b.d;
            const lastFeb = (x: typeof a) => x.m === 2 && x.d === daysInMonth(x.y, 2);
            if (d1 === 31 && d2 === 31) {
                d1 = 30;
                d2 = 30;
            } else if (d1 === 31) d1 = 30;
            else if (d1 === 30 && d2 === 31) d2 = 30;
            else if (lastFeb(a) && lastFeb(b)) {
                d1 = 30;
                d2 = 30;
            } else if (lastFeb(a)) d1 = 30;
            return ((b.y - a.y) * 360 + (b.m - a.m) * 30 + (d2 - d1)) / 360;
        }
        case 1: {
            const a = ymdFromSerial(start);
            const b = ymdFromSerial(end);
            const oneYear =
                a.y === b.y || (b.y === a.y + 1 && (a.m > b.m || (a.m === b.m && a.d >= b.d)));
            if (oneYear) {
                let leap: boolean;
                if (a.y === b.y) leap = isLeapYear(a.y);
                else {
                    const feb29 = (y: number) => serialFromYmd(y, 2, 29);
                    leap =
                        (isLeapYear(a.y) && start <= feb29(a.y)) ||
                        (isLeapYear(b.y) && end >= feb29(b.y));
                }
                return (end - start) / (leap ? 366 : 365);
            }
            let total = 0;
            for (let y = a.y; y <= b.y; y++) total += isLeapYear(y) ? 366 : 365;
            return (end - start) / (total / (b.y - a.y + 1));
        }
        case 2:
            return (end - start) / 360;
        case 3:
            return (end - start) / 365;
        case 4:
            return days360(start, end, true) / 360;
        default:
            throw ERR.NUM;
    }
}

function timeParts(v: Arg, ctx: Context): { h: number; m: number; s: number } {
    const n = serial(v, ctx);
    const secs = Math.round((n - Math.floor(n)) * 86400) % 86400;
    return { h: Math.floor(secs / 3600), m: Math.floor((secs % 3600) / 60), s: secs % 60 };
}

export const DATE_FNS: FnTable = {
    DATE: def(3, 3, ([y, m, d], ctx) => {
        let year = int(y, ctx);
        if (year >= 0 && year < 1900) year += 1900;
        if (year < 0 || year >= 10000) throw ERR.NUM;
        return checked(serialFromYmd(year, int(m, ctx), int(d, ctx)));
    }),
    YEAR: def(1, 1, ([v], ctx) => ymdFromSerial(dateOf(v, ctx)).y),
    MONTH: def(1, 1, ([v], ctx) => ymdFromSerial(dateOf(v, ctx)).m),
    DAY: def(1, 1, ([v], ctx) => ymdFromSerial(dateOf(v, ctx)).d),
    TODAY: def(0, 0, (_a, ctx) => Math.floor(ctx.host.now()), "s", true),
    NOW: def(0, 0, (_a, ctx) => ctx.host.now(), "s", true),
    TIME: def(3, 3, ([h, m, s], ctx) => {
        const secs = int(h, ctx) * 3600 + int(m, ctx) * 60 + int(s, ctx);
        if (secs < 0) throw ERR.NUM;
        return (secs % 86400) / 86400;
    }),
    HOUR: def(1, 1, ([v], ctx) => timeParts(v, ctx).h),
    MINUTE: def(1, 1, ([v], ctx) => timeParts(v, ctx).m),
    SECOND: def(1, 1, ([v], ctx) => timeParts(v, ctx).s),
    EDATE: def(2, 2, ([s, m], ctx) => addMonths(dateOf(s, ctx), num(m, ctx), false)),
    EOMONTH: def(2, 2, ([s, m], ctx) => addMonths(dateOf(s, ctx), num(m, ctx), true)),
    WEEKDAY: def(1, 2, ([v, t], ctx) => {
        const dow = dayOfWeek(dateOf(v, ctx));
        const type = int(t, ctx, 1);
        if (type === 3) return (dow + 6) % 7;
        const first = WEEKDAY_START[type];
        if (first === undefined) throw ERR.NUM;
        return ((dow - first + 7) % 7) + 1;
    }),
    WEEKNUM: def(1, 2, ([v, t], ctx) => {
        const d = dateOf(v, ctx);
        const type = int(t, ctx, 1);
        if (type === 21) return isoWeek(d);
        const first = WEEKDAY_START[type];
        if (first === undefined || type === 3) throw ERR.NUM;
        const jan1 = serialFromYmd(ymdFromSerial(d).y, 1, 1);
        const offset = (dayOfWeek(jan1) - first + 7) % 7;
        return Math.floor((d - jan1 + offset) / 7) + 1;
    }),
    ISOWEEKNUM: def(1, 1, ([v], ctx) => isoWeek(dateOf(v, ctx))),
    NETWORKDAYS: def(
        2,
        3,
        ([s, e, h], ctx) =>
            networkDays(
                dateOf(s, ctx),
                dateOf(e, ctx),
                weekendMask(undefined, ctx),
                holidays(h, ctx),
            ),
        "ssr",
    ),
    "NETWORKDAYS.INTL": def(
        2,
        4,
        ([s, e, w, h], ctx) =>
            networkDays(dateOf(s, ctx), dateOf(e, ctx), weekendMask(w, ctx), holidays(h, ctx)),
        "sssr",
    ),
    WORKDAY: def(
        2,
        3,
        ([s, n, h], ctx) =>
            workday(dateOf(s, ctx), num(n, ctx), weekendMask(undefined, ctx), holidays(h, ctx)),
        "ssr",
    ),
    "WORKDAY.INTL": def(
        2,
        4,
        ([s, n, w, h], ctx) =>
            workday(dateOf(s, ctx), num(n, ctx), weekendMask(w, ctx), holidays(h, ctx)),
        "sssr",
    ),
    DATEDIF: def(3, 3, ([s, e, u], ctx) => {
        const start = dateOf(s, ctx);
        const end = dateOf(e, ctx);
        if (start > end) throw ERR.NUM;
        const a = ymdFromSerial(start);
        const b = ymdFromSerial(end);
        let months = (b.y - a.y) * 12 + (b.m - a.m);
        if (b.d < a.d) months--;
        switch (text(u, ctx).toUpperCase()) {
            case "Y":
                return Math.floor(months / 12);
            case "M":
                return months;
            case "D":
                return end - start;
            case "MD": {
                if (b.d >= a.d) return b.d - a.d;
                const pm = b.m === 1 ? 12 : b.m - 1;
                const py = b.m === 1 ? b.y - 1 : b.y;
                return daysInMonth(py, pm) - a.d + b.d;
            }
            case "YM":
                return months % 12;
            case "YD": {
                let anchor = serialFromYmd(b.y, a.m, Math.min(a.d, daysInMonth(b.y, a.m)));
                if (anchor > end)
                    anchor = serialFromYmd(b.y - 1, a.m, Math.min(a.d, daysInMonth(b.y - 1, a.m)));
                return end - anchor;
            }
            default:
                throw ERR.NUM;
        }
    }),
    YEARFRAC: def(2, 3, ([s, e, b], ctx) =>
        yearFrac(dateOf(s, ctx), dateOf(e, ctx), int(b, ctx, 0)),
    ),
    DAYS: def(2, 2, ([e, s], ctx) => dateOf(e, ctx) - dateOf(s, ctx)),
    DAYS360: def(2, 3, ([s, e, m], ctx) =>
        days360(dateOf(s, ctx), dateOf(e, ctx), num(m, ctx, 0) !== 0),
    ),
    DATEVALUE: def(1, 1, ([v], ctx) => {
        const s = text(v, ctx);
        const d = parseDateText(s) ?? parseDateTimeText(s);
        if (d === null) throw ERR.VALUE;
        return Math.floor(d);
    }),
    TIMEVALUE: def(1, 1, ([v], ctx) => {
        const s = text(v, ctx);
        const t = parseTimeText(s) ?? parseDateTimeText(s);
        if (t === null) throw ERR.VALUE;
        return t - Math.floor(t);
    }),
};

function isoWeek(d: number): number {
    const dow = (dayOfWeek(d) + 6) % 7;
    const thursday = d - dow + 3;
    const { y } = ymdFromSerial(thursday);
    const jan1 = serialFromYmd(y, 1, 1);
    return Math.floor((thursday - jan1) / 7) + 1;
}
