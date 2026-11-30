// The library home: courses, every unit with a filter, and a side column with search, Continue and
// the badges card. Typing in search swaps the courses and units for matching exercises.
import { A } from "@solidjs/router";
import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { BadgeArt, courseBadge, exerciseBadge, unitBadge } from "../lib/badge";
import { whenLabel } from "../lib/dates";
import { isLocked, library, progressLoaded } from "../state";
import type { ExerciseView, UnitView } from "../state";
import { LIBRARY, SEARCH } from "../testids";
import { BadgeRow } from "../ui/badge-row";
import { Icon } from "../ui/icon";
import { ExTable } from "./ex-table";
import "./browse.css";

type Filter = "all" | "started" | "new" | "complete";

const FILTERS: readonly (readonly [Filter, string])[] = [
    ["all", "All"],
    ["started", "Started"],
    ["new", "Not started"],
    ["complete", "Complete"],
];

const plural = (n: number, word: string) => `${String(n)} ${word}${n === 1 ? "" : "s"}`;

const matches = (filter: Filter, u: UnitView) =>
    filter === "all" || (filter === "started" ? u.state === "started" : u.state === filter);

/** "yesterday" reads inside a sentence; a date such as "Mon 23 Nov" keeps its capitals. */
const latestWhen = (iso: string) => {
    const when = whenLabel(iso);
    return when === "Today" || when === "Yesterday" ? when.toLowerCase() : when;
};

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function Library() {
    const view = library;
    const [filter, setFilter] = createSignal<Filter>("all");
    const [query, setQuery] = createSignal("");
    let input: HTMLInputElement | undefined;

    const q = () => query().trim();
    const units = createMemo(() => view().units.filter((u) => matches(filter(), u)));
    const hits = createMemo(() => {
        const needle = q().toLowerCase();
        if (!needle) return [];
        return view().exercises.filter((e) =>
            `${e.title} ${e.description} ${e.unitTitle}`.toLowerCase().includes(needle),
        );
    });
    // Pro exercises the plan doesn't open leave Continue and aren't suggested.
    const started = () => view().continueList.filter((e) => !isLocked(e.access));
    const continueList = (): readonly ExerciseView[] => {
        if (started().length) return started();
        // The first exercise not done yet, or the very first once everything is.
        const first =
            view().exercises.find((e) => !e.earned && !isLocked(e.access)) ?? view().firstPick;
        return first ? [first] : [];
    };
    const recent = () => view().recent.slice(0, 6);

    onMount(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!input) return;
            if (event.key === "/" && document.activeElement !== input && !isTyping(event.target)) {
                event.preventDefault();
                input.focus();
            } else if (event.key === "Escape" && document.activeElement === input) {
                setQuery("");
                input.blur();
            }
        };
        document.addEventListener("keydown", onKey);
        onCleanup(() => {
            document.removeEventListener("keydown", onKey);
        });
    });

    return (
        <div class="browse lib-page" data-testid={LIBRARY.root}>
            <div class="lib-head">
                <h1 data-testid={LIBRARY.heading}>Library</h1>
                <p class="muted" data-testid={LIBRARY.summary}>
                    {view().courses.length} courses, {view().units.length} units and{" "}
                    {view().exercises.length} exercises. Everything is open, so start wherever you
                    like. Each exercise you finish earns its badge.
                </p>
            </div>

            <aside class="lib-side" aria-label="Search, continue and badges">
                <label class="lib-search">
                    <Icon name="search" />
                    <input
                        ref={(el) => (input = el)}
                        type="search"
                        placeholder="Search exercises"
                        aria-label="Search exercises"
                        autocomplete="off"
                        value={query()}
                        onInput={(e) => setQuery(e.currentTarget.value)}
                        data-testid={SEARCH.input}
                    />
                    <span class="kbd" aria-hidden="true" data-testid={SEARCH.shortcutHint}>
                        /
                    </span>
                </label>

                <div class="card side-card" data-testid={LIBRARY.continueCard}>
                    <h2>
                        {started().length || !progressLoaded() ? "Continue" : "A good first one"}
                    </h2>
                    <For each={progressLoaded() ? continueList() : []}>
                        {(e) => (
                            <A
                                class="cont"
                                href={`/exercise/${e.id}`}
                                data-testid={LIBRARY.continueItem}
                                data-exercise={e.id}
                            >
                                <BadgeArt subject={exerciseBadge(e)} size={30} />
                                <span class="cont-t">
                                    <b>{e.title}</b>
                                    <span class="muted small">
                                        {e.unitTitle}, {e.minutes} min
                                    </span>
                                </span>
                                <Icon name="play" />
                            </A>
                        )}
                    </For>
                </div>

                <A
                    class="card side-card badge-card"
                    href="/badges"
                    data-testid={LIBRARY.badgesCard}
                >
                    <h2>Your badges</h2>
                    <div data-testid={LIBRARY.badgesCount}>
                        <b class="mono">{view().badges.earned}</b>
                        <span class="muted small"> of {view().badges.total}</span>
                    </div>
                    <Show when={recent().length}>
                        <div class="recent">
                            <For each={recent()}>
                                {(e) => <BadgeArt subject={exerciseBadge(e)} size={30} />}
                            </For>
                        </div>
                    </Show>
                    <Show
                        when={recent()[0]}
                        fallback={
                            <span class="muted small">
                                None yet. Finish any exercise to earn its badge.
                            </span>
                        }
                    >
                        {(latest) => (
                            <span class="muted small" data-testid={LIBRARY.badgesLatest}>
                                Latest: {latest().title}, {latestWhen(latest().finishedAt ?? "")}
                            </span>
                        )}
                    </Show>
                </A>
            </aside>

            <div class="lib-main">
                <Show when={q()}>
                    <div class="results" data-testid={SEARCH.results}>
                        <div class="muted small" data-testid={SEARCH.summary}>
                            {hits().length === 1
                                ? `1 exercise matches "${q()}"`
                                : `${String(hits().length)} exercises match "${q()}"`}
                        </div>
                        <Show
                            when={hits().length}
                            fallback={
                                <div class="card" data-testid={SEARCH.empty}>
                                    Nothing matches. Try a function name like SUMIFS, or a topic
                                    like charts.
                                </div>
                            }
                        >
                            <ExTable exercises={hits()} showUnit />
                        </Show>
                    </div>
                </Show>

                <div class="lib-sections" hidden={Boolean(q())}>
                    <section aria-labelledby="lib-courses">
                        <h2 id="lib-courses">Courses</h2>
                        <p class="muted small sub">
                            Suggested groupings of units. Finish every exercise in a course's units,
                            in any order, to earn the course badge.
                        </p>
                        <div class="courses" data-testid={LIBRARY.courses}>
                            <For each={view().courses}>
                                {(c) => (
                                    <A
                                        class="course-card"
                                        href={`/course/${c.slug}`}
                                        data-testid={LIBRARY.courseCard}
                                        data-course={c.slug}
                                    >
                                        <div class="card-h">
                                            <BadgeArt subject={courseBadge(c)} size={46} />
                                            <Show when={c.free}>
                                                <span
                                                    class="chip good"
                                                    data-testid={LIBRARY.courseFree}
                                                >
                                                    Free
                                                </span>
                                            </Show>
                                        </div>
                                        <h3>{c.title}</h3>
                                        <p>{c.description}</p>
                                        <div class="course-units">
                                            <For each={c.units}>
                                                {(u) => (
                                                    <BadgeArt subject={unitBadge(u)} size={22} />
                                                )}
                                            </For>
                                        </div>
                                        <div class="card-f">
                                            <span class="mono" data-testid={LIBRARY.courseCount}>
                                                {c.done}/{c.total}
                                            </span>
                                            <span class="muted small">
                                                {c.earned
                                                    ? "Course badge earned"
                                                    : plural(c.units.length, "unit")}
                                            </span>
                                        </div>
                                    </A>
                                )}
                            </For>
                        </div>
                    </section>

                    <section aria-labelledby="lib-units">
                        <div class="units-head">
                            <h2 id="lib-units">All units</h2>
                            <div
                                class="seg"
                                role="group"
                                aria-label="Show units"
                                data-testid={LIBRARY.filter}
                            >
                                <For each={FILTERS}>
                                    {([value, label]) => (
                                        <button
                                            type="button"
                                            classList={{ on: filter() === value }}
                                            aria-pressed={filter() === value}
                                            data-testid={LIBRARY.filterOption}
                                            data-value={value}
                                            data-state={filter() === value ? "on" : "off"}
                                            onClick={() => setFilter(value)}
                                        >
                                            {label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>
                        <div class="units" data-testid={LIBRARY.units}>
                            <For
                                each={units()}
                                fallback={
                                    <div class="card muted" data-testid={LIBRARY.unitsEmpty}>
                                        No units match this filter.
                                    </div>
                                }
                            >
                                {(u) => (
                                    <A
                                        class="unit-card"
                                        href={`/unit/${u.slug}`}
                                        data-testid={LIBRARY.unitCard}
                                        data-unit={u.slug}
                                        data-state={u.state}
                                    >
                                        <div class="card-h">
                                            <BadgeArt subject={unitBadge(u)} size={40} />
                                            <span class="mono muted small grow">Unit {u.n}</span>
                                            <Show when={u.earned}>
                                                <span
                                                    class="chip good"
                                                    data-testid={LIBRARY.unitBadgeChip}
                                                >
                                                    <Icon name="check" />
                                                    Unit badge
                                                </span>
                                            </Show>
                                        </div>
                                        <h3>{u.title}</h3>
                                        <p>{u.blurb}</p>
                                        <BadgeRow exercises={u.exercises} />
                                        <div class="card-f">
                                            <span class="mono" data-testid={LIBRARY.unitCount}>
                                                {u.done}/{u.total} badges
                                            </span>
                                            <span class="muted small">{u.minutes} min</span>
                                        </div>
                                    </A>
                                )}
                            </For>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
