// The steps of an exercise as a strip at the top of the task, collapsed to "Step n of N" until
// opened. Steps run in order, so the list only shows where you are. The choice is kept in this
// browser.
import { iconParts } from "@cellwise/brand";
import { For, Show } from "solid-js";
import { setStepStripOpen, stepStripOpen } from "../state";
import { PLAYER, STEPSTRIP } from "../testids";
import { Svg } from "../ui/svg";

export interface StepStripProps {
    readonly titles: readonly string[];
    readonly index: number;
    readonly done: boolean;
}

export function StepStrip(props: StepStripProps) {
    const stateOf = (i: number) =>
        props.done || i < props.index ? "done" : i === props.index ? "now" : "todo";
    return (
        <div
            class="step-strip"
            data-testid={STEPSTRIP.root}
            data-open={stepStripOpen() ? "on" : "off"}
        >
            <button
                type="button"
                class="step-strip-toggle"
                data-testid={STEPSTRIP.toggle}
                aria-expanded={stepStripOpen()}
                aria-controls="step-strip-list"
                onClick={() => {
                    setStepStripOpen(!stepStripOpen());
                }}
            >
                <Svg parts={iconParts("list-checks")} />
                <span class="mono" data-testid={PLAYER.stepLabel}>
                    Step {Math.min(props.index + 1, props.titles.length)} of {props.titles.length}
                </span>
                <span class="step-strip-more">{stepStripOpen() ? "Hide steps" : "All steps"}</span>
                <Svg parts={iconParts("chevron-down")} />
            </button>
            <ol id="step-strip-list" class="step-strip-list" hidden={!stepStripOpen()}>
                <For each={props.titles}>
                    {(title, i) => (
                        <li
                            class="step-strip-item"
                            data-testid={STEPSTRIP.item}
                            data-step={String(i())}
                            data-state={stateOf(i())}
                            aria-current={stateOf(i()) === "now" ? "step" : undefined}
                        >
                            <span class="step-strip-n">
                                <Show when={stateOf(i()) === "done"} fallback={i() + 1}>
                                    <Svg parts={iconParts("check")} />
                                </Show>
                            </span>
                            <span>{title}</span>
                        </li>
                    )}
                </For>
            </ol>
        </div>
    );
}
