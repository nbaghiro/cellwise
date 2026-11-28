import { iconParts, isIconName } from "@cellwise/brand";
import caseFormat from "@cellwise/exercises/formats/case";
import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import { For, Show } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { Rich } from "../rich";
import "./case.css";

/** The case's intro card. The clock runs in the player's header; the steps after use their own formats. */
export default function CaseView(props: FormatViewProps) {
    const step = (): CaseIntroStep | null => (caseFormat.is(props.step) ? props.step : null);
    return (
        <div class="fmt-case" data-testid={FMT.case.root}>
            <Show when={step()} keyed>
                {(intro) => (
                    <section class="case-intro" data-testid={FMT.case.intro}>
                        <div class="case-head">
                            <Svg parts={iconParts("castle")} />
                            <div>
                                <div class="case-where">{intro.where}</div>
                                <h2>{intro.title}</h2>
                            </div>
                        </div>
                        <p>
                            <Rich text={intro.text} os={props.os} />
                        </p>
                        <div class="case-rules" data-testid={FMT.case.rules}>
                            <For each={intro.rules}>
                                {([title, detail]) => (
                                    <div>
                                        <b>{title}</b>
                                        <span>{detail}</span>
                                    </div>
                                )}
                            </For>
                        </div>
                        <div class="case-mix" data-testid={FMT.case.mix}>
                            <For each={intro.mix}>
                                {([label, icon]) => (
                                    <span class="case-chip">
                                        <Show when={isIconName(icon) ? icon : null}>
                                            {(name) => <Svg parts={iconParts(name())} />}
                                        </Show>
                                        {label}
                                    </span>
                                )}
                            </For>
                        </div>
                    </section>
                )}
            </Show>
        </div>
    );
}
