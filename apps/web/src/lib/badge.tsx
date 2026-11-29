// Badge art for the screens: the postmark builders from @cellwise/badges with the test ids, states
// and accessible names the e2e contract reads.
import { badgeDate, badgeHtml, badgeLabel } from "@cellwise/badges";
import type { BadgeArt, BadgeKind } from "@cellwise/badges";
import type { JSX } from "solid-js";
import { createMemo } from "solid-js";
import type { CourseView, ExerciseView, UnitView } from "../state/catalog-view";
import { ATTR, BADGE } from "../testids";

export type BadgeSubject =
    | { readonly kind: "exercise"; readonly item: ExerciseView }
    | { readonly kind: "unit"; readonly item: UnitView }
    | { readonly kind: "course"; readonly item: CourseView };

function art(subject: BadgeSubject, size: number): BadgeArt {
    switch (subject.kind) {
        case "exercise": {
            const e = subject.item;
            return {
                kind: "exercise",
                icon: e.icon,
                color: e.color,
                earned: e.earned,
                size,
                unitName: e.unitTitle,
                ...(e.finishedAt ? { date: badgeDate(e.finishedAt) } : {}),
            };
        }
        case "unit": {
            const u = subject.item;
            return {
                kind: "unit",
                icon: u.icon,
                color: u.color,
                earned: u.earned,
                size,
                name: u.title,
            };
        }
        case "course": {
            const c = subject.item;
            return { kind: "course", icon: c.icon, earned: c.earned, size, name: c.title };
        }
    }
}

const earnedAt = (subject: BadgeSubject): string | null =>
    subject.kind === "exercise" ? subject.item.finishedAt : subject.item.earnedAt;

/**
 * The badge's markup with BADGE.art, ATTR.badge, ATTR.state ("earned" or "not-yet"), ATTR.size and
 * the accessible name "<Title> badge, earned 12 Nov 2026" or "<Title> badge, not yet earned".
 */
export function badgeMarkup(
    subject: BadgeSubject,
    size: number,
    attrs: Record<string, string> = {},
): string {
    const a = art(subject, size);
    const kind: BadgeKind = subject.kind;
    return badgeHtml(a, {
        label: badgeLabel(subject.item.title, earnedAt(subject)),
        attrs: {
            "data-testid": BADGE.art,
            [ATTR.badge]: kind,
            [ATTR.state]: a.earned ? "earned" : "not-yet",
            [ATTR.size]: String(size),
            ...attrs,
        },
    });
}

const toNode = (html: string): Node => {
    const t = document.createElement("template");
    t.innerHTML = html;
    return t.content.firstChild ?? document.createTextNode("");
};

export interface BadgeArtProps {
    readonly subject: BadgeSubject;
    readonly size: number;
    /** Extra attributes on the badge, such as ATTR.exercise on a row item. */
    readonly attrs?: Record<string, string>;
}

/** The badge as one element, redrawn when its subject or size changes. */
export function BadgeArt(props: BadgeArtProps): JSX.Element {
    const node = createMemo(() => toNode(badgeMarkup(props.subject, props.size, props.attrs)));
    return <>{node()}</>;
}

/**
 * The badge a retired exercise earned: the catalogue no longer knows its icon or title, so it
 * takes its unit's icon and colour.
 */
export function RetiredBadge(props: { unit: UnitView; finishedAt: string; size: number }) {
    const node = createMemo(() =>
        toNode(
            badgeHtml(
                {
                    kind: "exercise",
                    icon: props.unit.icon,
                    color: props.unit.color,
                    earned: true,
                    size: props.size,
                    unitName: props.unit.title,
                    date: badgeDate(props.finishedAt),
                },
                {
                    label: badgeLabel(`A retired ${props.unit.title} exercise`, props.finishedAt),
                    attrs: {
                        "data-testid": BADGE.art,
                        [ATTR.badge]: "exercise",
                        [ATTR.state]: "earned",
                        [ATTR.size]: String(props.size),
                    },
                },
            ),
        ),
    );
    return <>{node()}</>;
}

export const exerciseBadge = (item: ExerciseView): BadgeSubject => ({ kind: "exercise", item });
export const unitBadge = (item: UnitView): BadgeSubject => ({ kind: "unit", item });
export const courseBadge = (item: CourseView): BadgeSubject => ({ kind: "course", item });
