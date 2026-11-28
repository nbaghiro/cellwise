// The profile's badge sections, shared by the learner's own profile and the public page by handle.
import { A } from "@solidjs/router";
import { createMemo, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { BadgeArt, courseBadge, exerciseBadge, unitBadge } from "../lib/badge";
import type { BadgeSubject } from "../lib/badge";
import { whenLabel } from "../lib/dates";
import type { LibraryView } from "../state";
import { PROFILE } from "../testids";

const initialsOf = (name: string): string => {
    const words = name.split(/\s+/).filter(Boolean);
    const first = words[0]?.[0] ?? "";
    const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
    return (first + last).toUpperCase();
};

export function ProfileHead(props: { view: LibraryView; name: string; children?: JSX.Element }) {
    return (
        <header class="me-card me-prof-head">
            <span class="me-av" aria-hidden="true">
                {initialsOf(props.name)}
            </span>
            <div class="me-prof-id">
                <h1 data-testid={PROFILE.name}>{props.name}</h1>
                {props.children}
            </div>
            <div class="me-counts">
                <div data-testid={PROFILE.countExercise}>
                    <b class="mono">{props.view.badges.exercise.earned}</b>
                    <span>Exercise badges</span>
                </div>
                <div data-testid={PROFILE.countUnit}>
                    <b class="mono">{props.view.badges.unit.earned}</b>
                    <span>Unit badges</span>
                </div>
                <div data-testid={PROFILE.countCourse}>
                    <b class="mono">{props.view.badges.course.earned}</b>
                    <span>Course badges</span>
                </div>
            </div>
        </header>
    );
}

interface Pin {
    readonly key: string;
    readonly subject: BadgeSubject;
    readonly size: number;
    readonly title: string;
    readonly sub: string;
}

/** Up to six: finished courses, then finished units, then the latest exercise badges. */
export function Pinned(props: { view: LibraryView; empty: JSX.Element }) {
    const pins = createMemo((): Pin[] => {
        const v = props.view;
        return [
            ...v.courses
                .filter((c) => c.earned)
                .map((c) => ({
                    key: `c:${c.slug}`,
                    subject: courseBadge(c),
                    size: 64,
                    title: c.title,
                    sub: "Course",
                })),
            ...v.units
                .filter((u) => u.earned)
                .map((u) => ({
                    key: `u:${u.slug}`,
                    subject: unitBadge(u),
                    size: 58,
                    title: u.title,
                    sub: "Unit",
                })),
            ...v.recent.slice(0, 4).map((e) => ({
                key: `e:${e.id}`,
                subject: exerciseBadge(e),
                size: 52,
                title: e.title,
                sub: e.unitTitle,
            })),
        ].slice(0, 6);
    });
    return (
        <section data-testid={PROFILE.pinned}>
            <h2>Pinned</h2>
            <Show when={pins().length > 0} fallback={props.empty}>
                <div class="me-pinned">
                    <For each={pins()}>
                        {(p) => (
                            <div class="me-pin" data-testid={PROFILE.pinnedItem}>
                                <BadgeArt subject={p.subject} size={p.size} />
                                <b>{p.title}</b>
                                <span class="muted small">{p.sub}</span>
                            </div>
                        )}
                    </For>
                </div>
            </Show>
        </section>
    );
}

/** Every unit with its badge and count. Links to the unit only in the learner's own profile. */
export function ByUnit(props: { view: LibraryView; links: boolean }) {
    return (
        <section data-testid={PROFILE.byUnit}>
            <h2>By unit</h2>
            <div class="me-units">
                <For each={props.view.units}>
                    {(u) => {
                        const body = () => (
                            <>
                                <BadgeArt subject={unitBadge(u)} size={44} />
                                <b>{u.title}</b>
                                <span class="mono small">
                                    {u.done}/{u.total}
                                </span>
                            </>
                        );
                        return (
                            <Show
                                when={props.links}
                                fallback={
                                    <div
                                        class="me-unit"
                                        data-testid={PROFILE.byUnitItem}
                                        data-unit={u.slug}
                                    >
                                        {body()}
                                    </div>
                                }
                            >
                                <A
                                    class="me-unit"
                                    href={`/unit/${u.slug}`}
                                    title={u.title}
                                    data-testid={PROFILE.byUnitItem}
                                    data-unit={u.slug}
                                >
                                    {body()}
                                </A>
                            </Show>
                        );
                    }}
                </For>
            </div>
        </section>
    );
}

export function RecentBadges(props: { view: LibraryView }) {
    const recent = createMemo(() => props.view.recent.slice(0, 8));
    return (
        <section data-testid={PROFILE.recent}>
            <h2>Recent badges</h2>
            <div class="me-card me-recent">
                <For
                    each={recent()}
                    fallback={<p class="muted small me-recent-empty">Badges you earn show here.</p>}
                >
                    {(e) => (
                        <div class="me-rrow">
                            <BadgeArt subject={exerciseBadge(e)} size={32} />
                            <b>{e.title}</b>
                            <span class="muted small">{e.unitTitle}</span>
                            <span class="me-fill" />
                            <span class="muted small">
                                {e.finishedAt ? whenLabel(e.finishedAt) : ""}
                            </span>
                        </div>
                    )}
                </For>
            </div>
        </section>
    );
}
