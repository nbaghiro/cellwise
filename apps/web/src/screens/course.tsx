// A course: its badge and progress, then each of its units with a way in. Unknown courses get the
// not-found screen.
import { A, useNavigate, useParams } from "@solidjs/router";
import { For, Show } from "solid-js";
import { BadgeArt, courseBadge, unitBadge } from "../lib/badge";
import { findCourseView, isLocked } from "../state";
import type { CourseView } from "../state";
import { COURSE } from "../testids";
import { BadgeRow } from "../ui/badge-row";
import { Icon } from "../ui/icon";
import { NotFound } from "./not-found";
import "./browse.css";

export function Course() {
    const params = useParams<{ course: string }>();
    const course = () => findCourseView(params.course);
    return (
        <Show
            when={course()}
            fallback={
                <NotFound
                    detail={`There's no course called "${params.course}".`}
                    parent={{ href: "/", label: "Library" }}
                />
            }
        >
            {(c) => <CoursePage course={c()} />}
        </Show>
    );
}

function CoursePage(props: { course: CourseView }) {
    const navigate = useNavigate();
    const c = () => props.course;
    const share = () => (c().total ? c().done / c().total : 0);
    const needsPro = () => c().units.some((u) => u.exercises.some((e) => isLocked(e.access)));
    return (
        <div class="browse page-body" data-testid={COURSE.root}>
            <div class="crumbs">
                <button
                    type="button"
                    class="btn ghost sm"
                    data-testid={COURSE.back}
                    onClick={() => {
                        navigate("/");
                    }}
                >
                    <Icon name="arrow-left" />
                    Library
                </button>
            </div>
            <div class="hero">
                <div data-testid={COURSE.badge}>
                    <BadgeArt subject={courseBadge(c())} size={88} />
                </div>
                <div class="hero-t">
                    <div class="muted small mono">Course</div>
                    <h1 data-testid={COURSE.heading}>{c().title}</h1>
                    <p class="muted">{c().description}</p>
                    <p class="small" data-testid={COURSE.status}>
                        <Show
                            when={c().earned}
                            fallback={
                                <>
                                    {`Finish all ${String(c().total)} exercises in these ${String(c().units.length)} units to earn the course badge. Do them in any order; you have ${String(c().done)} so far.`}
                                    <Show when={needsPro()}>
                                        {" "}
                                        Some of them are Pro, so the badge is within reach with Pro.
                                    </Show>
                                </>
                            }
                        >
                            <b>Course badge earned.</b> You finished every exercise in these units.
                        </Show>
                    </p>
                </div>
                <div class="hero-n">
                    <b class="mono" data-testid={COURSE.count}>
                        {c().done}/{c().total}
                    </b>
                    <span class="muted small">exercise badges</span>
                    <div
                        class="databar"
                        role="progressbar"
                        aria-label="Exercise badges in this course"
                        aria-valuemin={0}
                        aria-valuemax={Math.max(c().total, 1)}
                        aria-valuenow={c().done}
                        data-testid={COURSE.bar}
                    >
                        <i style={{ width: `${String(Math.round(share() * 100))}%` }} />
                    </div>
                </div>
            </div>
            <div class="cunits">
                <For each={c().units}>
                    {(u) => (
                        <div class="card cunit" data-testid={COURSE.unit} data-unit={u.slug}>
                            <BadgeArt subject={unitBadge(u)} size={52} />
                            <div class="cunit-m">
                                <div class="cunit-t">
                                    <h2>{u.title}</h2>
                                    <span class="mono small muted" data-testid={COURSE.unitCount}>
                                        {u.done}/{u.total}
                                    </span>
                                </div>
                                <p class="muted small">{u.blurb}</p>
                                <BadgeRow exercises={u.exercises} size={18} />
                            </div>
                            <A class="btn" href={`/unit/${u.slug}`} data-testid={COURSE.unitOpen}>
                                Open unit
                            </A>
                        </div>
                    )}
                </For>
            </div>
        </div>
    );
}
