// Dates as the screens print them, in the reader's locale order.
import { badgeDate } from "@cellwise/badges";

export { badgeDate };

const DAY_MS = 86_400_000;

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "Today", "Yesterday", or a short date such as "Mon 23 Nov", as the reference lists badges. */
export function whenLabel(iso: string, now: Date = new Date()): string {
    const d = new Date(iso);
    const days = Math.round((dayStart(now) - dayStart(d)) / DAY_MS);
    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";
    return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

/** "2 September 2026", for "Joined <date>.". */
export const longDate = (iso: string): string =>
    new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
