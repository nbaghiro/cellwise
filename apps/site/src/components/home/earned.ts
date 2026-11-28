import type { IconName } from "@cellwise/brand";

/** An exercise someone has finished, for the decorative badges on the page. */
export interface Earned {
    title: string;
    icon: IconName;
    unit: string;
    /** Days before today it was earned. */
    ago: number;
}

export const EARNED: readonly Earned[] = [
    { title: "Your first PivotTable", icon: "table-2", unit: "pivottables", ago: 0 },
    { title: "Choosing a chart", icon: "chart-pie", unit: "charts", ago: 0 },
    { title: "Look it up", icon: "search-check", unit: "lookups", ago: 1 },
    { title: "VLOOKUP exact match", icon: "search", unit: "lookups", ago: 1 },
    { title: "SUMIFS", icon: "square-sigma", unit: "everyday-functions", ago: 3 },
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A postmark date such as "26 Nov 2026", counted back from the given day. */
export function stampDate(today: Date, ago: number): string {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
    return `${String(d.getDate())} ${MONTHS[d.getMonth()] ?? ""} ${String(d.getFullYear())}`;
}

/** A short date such as "Fri 20 Nov". */
export function shortDate(today: Date, ago: number): string {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
    return `${DAYS[d.getDay()] ?? ""} ${String(d.getDate())} ${MONTHS[d.getMonth()] ?? ""}`;
}

/**
 * Writes dates in the visitor's browser, so a static page never shows the day it was built.
 * Elements carry data-ago (days back), and data-date="short" for the short form.
 */
export function fillDates(root: ParentNode = document): void {
    const today = new Date();
    for (const el of root.querySelectorAll<HTMLElement | SVGElement>("[data-ago]")) {
        const ago = Number(el.dataset["ago"]);
        el.textContent =
            el.dataset["date"] === "short" ? shortDate(today, ago) : stampDate(today, ago);
    }
}
