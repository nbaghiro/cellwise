// The exercise table on the unit page and in search results, as exTable() in the reference.
import { LEVEL_LABELS } from "@cellwise/content";
import { useNavigate } from "@solidjs/router";
import { For, Show } from "solid-js";
import { BadgeArt, exerciseBadge } from "../lib/badge";
import { whenLabel } from "../lib/dates";
import { isLocked } from "../state";
import type { ExerciseView } from "../state";
import { EXTABLE } from "../testids";
import { Icon } from "../ui/icon";
import { formatInfo } from "./formats";

export const actionLabel = (e: ExerciseView): string =>
    e.earned ? "Do again" : e.state === "started" ? "Continue" : "Start";

export function ExTable(props: { exercises: readonly ExerciseView[]; showUnit?: boolean }) {
    const navigate = useNavigate();
    return (
        <div class="ex-wrap">
            <table class="ex-table" data-testid={EXTABLE.root}>
                <thead>
                    <tr>
                        <th>
                            <span class="sr-only">Badge art</span>
                        </th>
                        <th>Exercise</th>
                        <Show when={props.showUnit}>
                            <th class="ex-unit">Unit</th>
                        </Show>
                        <th class="ex-format">Format</th>
                        <th class="ex-level">Level</th>
                        <th class="r ex-time">Time</th>
                        <th>Badge</th>
                        <th>
                            <span class="sr-only">Open</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <For each={props.exercises}>
                        {(e) => {
                            const format = formatInfo(e.format);
                            return (
                                <tr
                                    classList={{ done: e.earned }}
                                    data-testid={EXTABLE.row}
                                    data-exercise={e.id}
                                    data-format={e.format}
                                    data-state={e.state}
                                >
                                    <td class="ex-art">
                                        <BadgeArt subject={exerciseBadge(e)} size={32} />
                                    </td>
                                    <td class="ex-main">
                                        <b data-testid={EXTABLE.title}>
                                            <Show when={isLocked(e.access)}>
                                                <span
                                                    class="ex-lock"
                                                    data-testid={EXTABLE.lock}
                                                    title="Pro"
                                                >
                                                    <Icon name="lock" />
                                                </span>
                                            </Show>
                                            {e.title}
                                        </b>
                                        <span class="muted small">{e.description}</span>
                                    </td>
                                    <Show when={props.showUnit}>
                                        <td class="small ex-unit" data-testid={EXTABLE.unit}>
                                            {e.unitTitle}
                                        </td>
                                    </Show>
                                    <td class="small ex-format">
                                        <span
                                            class="ex-fmt"
                                            data-testid={EXTABLE.format}
                                            title={format.label}
                                        >
                                            <Icon name={format.icon} />
                                            <span class="ex-fmt-l">{format.label}</span>
                                        </span>
                                    </td>
                                    <td class="small muted ex-level" data-testid={EXTABLE.level}>
                                        {LEVEL_LABELS[e.level]}
                                    </td>
                                    <td class="r mono small ex-time" data-testid={EXTABLE.time}>
                                        {e.minutes} min
                                    </td>
                                    <td class="small" data-testid={EXTABLE.status}>
                                        <Show
                                            when={e.finishedAt}
                                            fallback={
                                                <span class="muted">
                                                    {e.state === "started" ? "Started" : "Not yet"}
                                                </span>
                                            }
                                        >
                                            {(at) => (
                                                <span class="ex-earned">
                                                    <Icon name="check" />
                                                    {whenLabel(at())}
                                                </span>
                                            )}
                                        </Show>
                                    </td>
                                    <td class="r">
                                        <button
                                            type="button"
                                            class="btn sm"
                                            classList={{ primary: !e.earned }}
                                            data-testid={EXTABLE.action}
                                            aria-label={`${actionLabel(e)}: ${e.title}`}
                                            onClick={() => {
                                                navigate(`/exercise/${e.id}`);
                                            }}
                                        >
                                            <Icon name={e.earned ? "rotate-ccw" : "play"} />
                                            {actionLabel(e)}
                                        </button>
                                    </td>
                                </tr>
                            );
                        }}
                    </For>
                </tbody>
            </table>
        </div>
    );
}
