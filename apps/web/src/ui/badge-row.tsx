// A unit's exercise badges as a row of small squares, filled in the unit colour once earned, as
// badgeRow() draws them in the design reference.
import { badgeLabel } from "@cellwise/badges";
import { For } from "solid-js";
import type { ExerciseView } from "../state";
import { BADGE } from "../testids";
import "./badge-row.css";

export function BadgeRow(props: { exercises: readonly ExerciseView[]; size?: number }) {
    const size = () => `${String(props.size ?? 16)}px`;
    return (
        <span class="badge-row" data-testid={BADGE.row}>
            <For each={props.exercises}>
                {(e) => (
                    <i
                        class="badge-row-item"
                        classList={{ on: e.earned }}
                        data-testid={BADGE.rowItem}
                        data-exercise={e.id}
                        data-state={e.earned ? "earned" : "not-yet"}
                        role="img"
                        aria-label={badgeLabel(e.title, e.finishedAt)}
                        title={e.title}
                        style={{ "--bc": e.color, width: size(), height: size() }}
                    />
                )}
            </For>
        </span>
    );
}
