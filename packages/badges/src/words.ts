// The words around a badge: its date and its accessible name.
import type { BadgeKind } from "./art";

const asDate = (value: Date | string) => (typeof value === "string" ? new Date(value) : value);

/**
 * The date on a postmark, in the reader's locale order: "3 Nov 2026" in en-GB. Pass a time zone
 * where the reader's own isn't known, as a server does.
 */
export function badgeDate(value: Date | string, locale?: string, timeZone?: string): string {
    return asDate(value).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(timeZone ? { timeZone } : {}),
    });
}

/** "Lock it with $ badge, earned 12 Nov 2026", or "Formulas badge, not yet earned". */
export function badgeLabel(title: string, earnedAt: Date | string | null, locale?: string): string {
    return earnedAt
        ? `${title} badge, earned ${badgeDate(earnedAt, locale)}`
        : `${title} badge, not yet earned`;
}

/** Kind names as the contract and the test ids write them. */
export const BADGE_KINDS: readonly BadgeKind[] = ["exercise", "unit", "course"];
