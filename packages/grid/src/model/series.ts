// What the fill handle writes past its source cells: Excel continues months, weekdays, numbered
// text, dates and evenly spaced numbers, and copies anything else.

const LISTS: readonly (readonly string[])[] = [
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    [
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
    ],
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
];

/** Writes an item in the case the learner typed it: "JAN", "jan" or "Jan". */
function inCase(item: string, like: string): string {
    if (like === like.toUpperCase()) return item.toUpperCase();
    if (like === like.toLowerCase()) return item.toLowerCase();
    return item;
}

function fromList(source: readonly string[], count: number): string[] | null {
    for (const list of LISTS) {
        const at = source.map((s) => list.findIndex((x) => x.toLowerCase() === s.toLowerCase()));
        if (at.some((i) => i < 0)) continue;
        const first = at[0] ?? 0;
        const step = at.length > 1 ? (at[1] ?? 0) - first : 1;
        if (
            at.some(
                (i, n) => i !== (((first + step * n) % list.length) + list.length) % list.length,
            )
        )
            continue;
        const like = source[source.length - 1] ?? "";
        return Array.from({ length: count }, (_, k) => {
            const i =
                (((first + step * (source.length + k)) % list.length) + list.length) % list.length;
            return inCase(list[i] ?? "", like);
        });
    }
    return null;
}

const NUMBERED = /^(.*?)(\d+)$/;

function numbered(source: readonly string[], count: number): string[] | null {
    const parts = source.map((s) => NUMBERED.exec(s));
    const prefix = parts[0]?.[1];
    if (prefix === undefined || prefix === "" || parts.some((p) => p?.[1] !== prefix)) return null;
    const nums = parts.map((p) => Number(p?.[2]));
    const step = nums.length > 1 ? (nums[1] ?? 0) - (nums[0] ?? 0) : 1;
    const last = nums[nums.length - 1] ?? 0;
    return Array.from({ length: count }, (_, k) => `${prefix}${String(last + step * (k + 1))}`);
}

const isNumber = (s: string) => s.trim() !== "" && Number.isFinite(Number(s));

/**
 * The next `count` inputs after `source`, a run of typed inputs along the fill direction, or null
 * when the fill handle should copy them. `dates` says the source cells show dates, which step by a
 * day from a single cell.
 */
export function continueSeries(
    source: readonly string[],
    count: number,
    dates = false,
): string[] | null {
    if (!source.length || source.some((s) => s === "" || s.startsWith("="))) return null;
    if (source.every(isNumber)) {
        const nums = source.map(Number);
        if (nums.length === 1 && !dates) return null;
        const first = nums[0] ?? 0;
        const last = nums[nums.length - 1] ?? 0;
        const step = nums.length > 1 ? (last - first) / (nums.length - 1) : 1;
        if (nums.some((n, i) => Math.abs(n - (first + step * i)) > 1e-9)) return null;
        return Array.from({ length: count }, (_, k) =>
            String(+(last + step * (k + 1)).toFixed(10)),
        );
    }
    return fromList(source, count) ?? numbered(source, count);
}
