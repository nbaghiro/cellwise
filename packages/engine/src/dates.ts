// Date serials in the 1900 date system, including Excel's fictional 29 February 1900 (serial 60).

const DAY_MS = 86400000;
const EPOCH = Date.UTC(1899, 11, 30);
export const MAX_SERIAL = 2958465;

export interface Ymd {
    y: number;
    m: number;
    d: number;
}

/** Serial for a year, month and day; months and days outside their range roll over as in DATE. */
export function serialFromYmd(y: number, m: number, d: number): number {
    const t = new Date(0);
    t.setUTCFullYear(y, m - 1, d);
    t.setUTCHours(0, 0, 0, 0);
    const offset = Math.round((t.getTime() - EPOCH) / DAY_MS);
    if (y === 1900 && m === 2 && d === 29) return 60;
    return offset <= 60 ? offset - 1 : offset;
}

export function ymdFromSerial(serial: number): Ymd {
    const s = Math.floor(serial);
    if (s === 0) return { y: 1900, m: 1, d: 0 };
    if (s === 60) return { y: 1900, m: 2, d: 29 };
    const t = new Date(EPOCH + (s < 60 ? s + 1 : s) * DAY_MS);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

/** 0 for Sunday through 6 for Saturday. */
export function dayOfWeek(serial: number): number {
    return (((Math.floor(serial) - 1) % 7) + 7) % 7;
}

export function isLeapYear(y: number): boolean {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(y: number, m: number): number {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Serial for a JavaScript time, read in UTC. */
export function serialFromTime(ms: number): number {
    const offset = (ms - EPOCH) / DAY_MS;
    return offset < 61 ? offset - 1 : offset;
}

export const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function monthFromName(s: string): number {
    const k = s.toLowerCase();
    if (k.length < 3) return 0;
    const i = MONTHS.findIndex(
        (m) => m.toLowerCase().startsWith(k) || k.startsWith(m.slice(0, 3).toLowerCase()),
    );
    return i + 1;
}

function validYmd(y: number, m: number, d: number): boolean {
    return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) && y >= 1900 && y <= 9999;
}

const fullYear = (y: number, digits: number) => (digits <= 2 ? (y < 30 ? 2000 + y : 1900 + y) : y);

/** Reads a date written the way an en-US Excel accepts it; returns a serial or null. */
export function parseDateText(text: string): number | null {
    const s = text.trim();
    let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
    if (m) {
        const y = Number(m[1]);
        const mo = Number(m[2]);
        const d = Number(m[3]);
        return validYmd(y, mo, d) ? serialFromYmd(y, mo, d) : null;
    }
    m = /^(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?$/.exec(s);
    if (m) {
        const mo = Number(m[1]);
        const d = Number(m[2]);
        const y = m[3] ? fullYear(Number(m[3]), m[3].length) : new Date().getUTCFullYear();
        return validYmd(y, mo, d) ? serialFromYmd(y, mo, d) : null;
    }
    m = /^(\d{1,2})[-\s]([A-Za-z]{3,9})\.?[-\s,]*(\d{2,4})?$/.exec(s);
    if (m?.[2]) {
        const mo = monthFromName(m[2]);
        const d = Number(m[1]);
        const y = m[3] ? fullYear(Number(m[3]), m[3].length) : new Date().getUTCFullYear();
        return mo && validYmd(y, mo, d) ? serialFromYmd(y, mo, d) : null;
    }
    m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:,?\s+(\d{2,4}))?$/.exec(s);
    if (m?.[1]) {
        const mo = monthFromName(m[1]);
        const d = Number(m[2]);
        const y = m[3] ? fullYear(Number(m[3]), m[3].length) : new Date().getUTCFullYear();
        return mo && validYmd(y, mo, d) ? serialFromYmd(y, mo, d) : null;
    }
    return null;
}

/** Reads a time such as "14:30", "2:30 PM" or "9:05:10"; returns a day fraction or null. */
export function parseTimeText(text: string): number | null {
    const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}(?:\.\d+)?))?\s*([AaPp][Mm])?$/.exec(text.trim());
    if (!m) return null;
    let h = Number(m[1]);
    const min = Number(m[2]);
    const sec = m[3] ? Number(m[3]) : 0;
    if (m[4]) {
        if (h < 1 || h > 12) return null;
        const pm = m[4].toLowerCase() === "pm";
        h = (h % 12) + (pm ? 12 : 0);
    }
    if (min > 59 || sec >= 60) return null;
    return (h * 3600 + min * 60 + sec) / 86400;
}

/** A date, a time, or a date followed by a time. */
export function parseDateTimeText(text: string): number | null {
    const s = text.trim();
    const t = parseTimeText(s);
    if (t !== null) return t;
    const d = parseDateText(s);
    if (d !== null) return d;
    const split = /^(.*\S)\s+(\d{1,2}:\d{1,2}(?::\d{1,2})?\s*(?:[AaPp][Mm])?)$/.exec(s);
    if (split?.[1] && split[2]) {
        const dd = parseDateText(split[1]);
        const tt = parseTimeText(split[2]);
        if (dd !== null && tt !== null) return dd + tt;
    }
    return null;
}
