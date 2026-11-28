// A unit: where it sits, its exercises in a table and a side card counting down to the unit badge.
// Unknown units get the not-found screen.
import { A, useNavigate, useParams } from "@solidjs/router";
import { For, Show } from "solid-js";
import { BadgeArt, exerciseBadge, unitBadge } from "../lib/badge";
import { findUnitView, library } from "../state";
import type { UnitView } from "../state";
import { UNIT } from "../testids";
import { BadgeRow } from "../ui/badge-row";
import { Icon } from "../ui/icon";
import { ExTable } from "./ex-table";
import { NotFound } from "./not-found";
import "./browse.css";

export function Unit() {
    const params = useParams<{ unit: string }>();
    const unit = () => findUnitView(params.unit);
    return (
        <Show
            when={unit()}
            fallback={
                <NotFound
                    detail={`There's no unit called "${params.unit}".`}
                    parent={{ href: "/", label: "Library" }}
                />
            }
        >
            {(u) => <UnitPage unit={u()} />}
        </Show>
    );
}

function UnitPage(props: { unit: UnitView }) {
    const navigate = useNavigate();
    const u = () => props.unit;
    const left = () => u().exercises.filter((e) => !e.earned);
    return (
        <div class="browse page-body" data-testid={UNIT.root}>
            <div class="crumbs">
                <button
                    type="button"
                    class="btn ghost sm"
                    data-testid={UNIT.back}
                    onClick={() => {
                        navigate("/");
                    }}
                >
                    <Icon name="arrow-left" />
                    Library
                </button>
                <Show when={u().courses.length}>
                    <span class="muted small">
                        In{" "}
                        <For each={u().courses}>
                            {(c, i) => (
                                <>
                                    {i() > 0 ? ", " : ""}
                                    <A
                                        href={`/course/${c.slug}`}
                                        data-testid={UNIT.courseLink}
                                        data-course={c.slug}
                                    >
                                        {c.title}
                                    </A>
                                </>
                            )}
                        </For>
                    </span>
                </Show>
            </div>
            <div class="unit-grid">
                <div class="unit-main">
                    <div class="hero hero-u">
                        <BadgeArt subject={unitBadge(u())} size={72} />
                        <div class="hero-t">
                            <div class="muted small mono" data-testid={UNIT.position}>
                                Unit {u().n} of {library().units.length}
                            </div>
                            <h1 data-testid={UNIT.heading}>{u().title}</h1>
                            <p class="muted" data-testid={UNIT.blurb}>
                                {u().blurb}
                            </p>
                        </div>
                    </div>
                    <ExTable exercises={u().exercises} />
                </div>
                <aside class="card unit-side" data-testid={UNIT.sideCard} aria-label="Unit badge">
                    <h2>Unit badge</h2>
                    <div class="side-b">
                        <BadgeArt subject={unitBadge(u())} size={64} />
                        <div>
                            <b class="mono" data-testid={UNIT.sideCount}>
                                {u().done} of {u().total}
                            </b>
                            <div class="muted small" data-testid={UNIT.sideStatus}>
                                {left().length
                                    ? `${String(left().length)} ${left().length === 1 ? "exercise" : "exercises"} to go, in any order.`
                                    : "Earned. Every exercise in this unit is done."}
                            </div>
                        </div>
                    </div>
                    <BadgeRow exercises={u().exercises} size={20} />
                    <Show when={left().length}>
                        <div class="left" data-testid={UNIT.stillToDo}>
                            <div class="muted small">Still to do</div>
                            <For each={left()}>
                                {(e) => (
                                    <A
                                        class="left-i"
                                        href={`/exercise/${e.id}`}
                                        data-testid={UNIT.stillToDoItem}
                                        data-exercise={e.id}
                                    >
                                        <BadgeArt subject={exerciseBadge(e)} size={22} />
                                        <span class="left-t">{e.title}</span>
                                        <span class="muted small mono">{e.minutes}m</span>
                                    </A>
                                )}
                            </For>
                        </div>
                    </Show>
                </aside>
            </div>
        </div>
    );
}
