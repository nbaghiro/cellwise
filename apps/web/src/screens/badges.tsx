import { A } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import { BadgeArt, courseBadge, exerciseBadge, unitBadge } from "../lib/badge";
import { whenLabel } from "../lib/dates";
import { library } from "../state";
import type { ExerciseView } from "../state";
import { BADGES } from "../testids";
import { Segments } from "./segments";
import "./me.css";

type WallView = "all" | "earned" | "missing";

const WALL_VIEWS: readonly { value: WallView; label: string }[] = [
    { value: "all", label: "All" },
    { value: "earned", label: "Earned" },
    { value: "missing", label: "Not yet" },
];

const exerciseHref = (e: ExerciseView) => `/exercise/${e.id}`;

function Tally(props: { testid: string; earned: number; total: number; label: string }) {
    return (
        <div data-testid={props.testid}>
            <b class="mono">
                {props.earned}
                <span>/{props.total}</span>
            </b>
            <span>{props.label}</span>
        </div>
    );
}

export function Badges() {
    const view = library;
    const [wall, setWall] = createSignal<WallView>("all");
    const recent = createMemo(() => view().recent.slice(0, 8));
    const shows = (e: ExerciseView) =>
        wall() === "all" || (wall() === "earned" ? e.earned : !e.earned);
    const wallUnits = createMemo(() =>
        view()
            .units.map((u) => ({ unit: u, list: u.exercises.filter(shows) }))
            .filter((g) => wall() === "all" || g.list.length > 0),
    );

    return (
        <div class="me-page" data-testid={BADGES.root}>
            <div class="me-head">
                <div>
                    <h1>Badges</h1>
                    <p class="muted">
                        One badge for every exercise you finish. Finish a whole unit for its unit
                        badge, and every unit in a course for the course badge. Nothing expires.
                    </p>
                </div>
                <div class="me-tally">
                    <Tally
                        testid={BADGES.tallyExercise}
                        earned={view().badges.exercise.earned}
                        total={view().badges.exercise.total}
                        label="Exercise badges"
                    />
                    <Tally
                        testid={BADGES.tallyUnit}
                        earned={view().badges.unit.earned}
                        total={view().badges.unit.total}
                        label="Unit badges"
                    />
                    <Tally
                        testid={BADGES.tallyCourse}
                        earned={view().badges.course.earned}
                        total={view().badges.course.total}
                        label="Course badges"
                    />
                </div>
            </div>

            <section data-testid={BADGES.recent}>
                <h2>Recently earned</h2>
                <Show
                    when={recent().length > 0}
                    fallback={
                        <p class="muted" data-testid={BADGES.recentEmpty}>
                            No badges yet. Finish any exercise in the <A href="/">library</A> to
                            earn its badge.
                        </p>
                    }
                >
                    <div class="me-recentlist">
                        <For each={recent()}>
                            {(e) => (
                                <A
                                    class="me-tile"
                                    href={exerciseHref(e)}
                                    data-testid={BADGES.recentItem}
                                    data-exercise={e.id}
                                >
                                    <BadgeArt subject={exerciseBadge(e)} size={52} />
                                    <b>{e.title}</b>
                                    <span class="muted small">
                                        {e.finishedAt ? whenLabel(e.finishedAt) : ""}
                                    </span>
                                </A>
                            )}
                        </For>
                    </div>
                </Show>
            </section>

            <section data-testid={BADGES.courses}>
                <h2>Course badges</h2>
                <div class="me-bigrow">
                    <For each={view().courses}>
                        {(c) => (
                            <A
                                class="me-tile me-big"
                                href={`/course/${c.slug}`}
                                data-testid={BADGES.courseItem}
                                data-course={c.slug}
                            >
                                <BadgeArt subject={courseBadge(c)} size={72} />
                                <b>{c.title}</b>
                                <span class="muted small mono">
                                    {c.done}/{c.total}
                                </span>
                            </A>
                        )}
                    </For>
                </div>
            </section>

            <section data-testid={BADGES.units}>
                <h2>Unit badges</h2>
                <div class="me-bigrow">
                    <For each={view().units}>
                        {(u) => (
                            <A
                                class="me-tile me-big"
                                href={`/unit/${u.slug}`}
                                data-testid={BADGES.unitItem}
                                data-unit={u.slug}
                            >
                                <BadgeArt subject={unitBadge(u)} size={64} />
                                <b>{u.title}</b>
                                <span class="muted small mono">
                                    {u.done}/{u.total}
                                </span>
                            </A>
                        )}
                    </For>
                </div>
            </section>

            <section>
                <div class="me-sechead">
                    <h2>Every exercise badge</h2>
                    <Segments
                        label="Show badges"
                        testid={BADGES.wallFilter}
                        optionTestid={BADGES.wallFilterOption}
                        options={WALL_VIEWS}
                        value={wall()}
                        onChange={setWall}
                    />
                </div>
                <div data-testid={BADGES.wall}>
                    <For
                        each={wallUnits()}
                        fallback={
                            <p class="muted">
                                {wall() === "missing"
                                    ? "You've earned every badge. Any exercise is still open to do again."
                                    : "No badges yet. Finish any exercise to earn its badge."}
                            </p>
                        }
                    >
                        {(g) => (
                            <div
                                class="me-wallunit"
                                data-testid={BADGES.wallUnit}
                                data-unit={g.unit.slug}
                            >
                                <div class="me-wallh">
                                    <BadgeArt subject={unitBadge(g.unit)} size={26} />
                                    <b>{g.unit.title}</b>
                                    <span class="muted small mono">
                                        {g.unit.done}/{g.unit.total}
                                    </span>
                                </div>
                                <div class="me-wallgrid">
                                    <For each={g.list}>
                                        {(e) => (
                                            <A
                                                class="me-tile me-wb"
                                                classList={{ off: !e.earned }}
                                                href={exerciseHref(e)}
                                                data-testid={BADGES.wallItem}
                                                data-exercise={e.id}
                                                data-state={e.earned ? "earned" : "not-yet"}
                                            >
                                                <BadgeArt subject={exerciseBadge(e)} size={44} />
                                                <span>{e.title}</span>
                                            </A>
                                        )}
                                    </For>
                                </div>
                            </div>
                        )}
                    </For>
                </div>
            </section>
        </div>
    );
}
