// The intro card of a case: where it sits, its title and text, the rules and the mix of formats.
// The tasks after it play in their own formats.
import { iconParts, isIconName } from "@cellwise/brand";
import kase from "@cellwise/exercises/formats/case";
import { For, Show } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import "../learn/learn.css";

export default function CaseView(props: FormatViewProps) {
    return (
        <Show when={kase.is(props.step) ? props.step : null} keyed>
            {(step) => (
                <div class="lf-card lf-case" data-testid={FMT.case.root}>
                    <div data-testid={FMT.case.intro} class="lf-case-intro">
                        <div class="lf-case-h">
                            <Svg parts={iconParts("castle")} />
                            <div>
                                <div class="lf-muted lf-mono">{step.where}</div>
                                <h2>{step.title}</h2>
                            </div>
                        </div>
                        <p>{step.text}</p>
                        <div class="lf-case-grid" data-testid={FMT.case.rules}>
                            <For each={step.rules}>
                                {([title, detail]) => (
                                    <div>
                                        <b>{title}</b>
                                        <span class="lf-muted">{detail}</span>
                                    </div>
                                )}
                            </For>
                        </div>
                        <div class="lf-case-mix" data-testid={FMT.case.mix}>
                            <For each={step.mix}>
                                {([label, icon]) => (
                                    <span>
                                        <Show when={isIconName(icon) ? icon : null}>
                                            {(name) => <Svg parts={iconParts(name())} />}
                                        </Show>
                                        {label}
                                    </span>
                                )}
                            </For>
                        </div>
                    </div>
                </div>
            )}
        </Show>
    );
}
