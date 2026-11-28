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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A postmark date such as "26 Nov 2026", counted back from the given day. */
export function stampDate(today: Date, ago: number): string {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
    return `${String(d.getDate())} ${MONTHS[d.getMonth()] ?? ""} ${String(d.getFullYear())}`;
}
