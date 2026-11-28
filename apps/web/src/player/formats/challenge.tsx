// Formula challenge: how it's checked, the sheet, and after a pass the other solutions the author
// wrote. Nothing is judged until Check.
import { iconParts } from "@cellwise/brand";
import type { ExerciseSheet } from "@cellwise/exercises";
import challenge, { otherSolutions } from "@cellwise/exercises/formats/challenge";
import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import { For, Show } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { SheetView } from "../sheet-view";
import "./hands.css";

function ChallengeStage(props: FormatViewProps & { step: ChallengeStep; sheet: ExerciseSheet }) {
    const first = () => props.step.cells?.[0] ?? props.step.start ?? "A1";
    const mine = () => props.sheet.getInput(props.sheet.firstSheet, first());

    return (
        <div class="challenge" data-testid={FMT.challenge.root}>
            <div class="challenge-rules" data-testid={FMT.challenge.rules}>
                <b>How it's checked</b>
                <ul>
                    <li>Any formula that gets the right answer passes.</li>
                    <li>
                        Your formula is re-run with changed inputs, so typed numbers and hand-picked
                        cells don't pass.
                    </li>
                </ul>
            </div>
            <SheetView
                sheet={props.sheet}
                os={props.os}
                marks={props.state.marks}
                {...(props.step.start ? { start: props.step.start } : {})}
            />
            <Show when={props.state.passed && props.step.solutions?.length}>
                <section class="challenge-solutions" data-testid={FMT.challenge.solutions}>
                    <h3>
                        <Svg parts={iconParts("list-checks")} />
                        Other solutions
                    </h3>
                    <table>
                        <thead>
                            <tr>
                                <th>Formula</th>
                                <th>Length</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr class="challenge-mine">
                                <td>
                                    <code>{mine()}</code> <span>Yours</span>
                                </td>
                                <td>{Math.max(0, mine().length - 1)}</td>
                            </tr>
                            <For each={otherSolutions(props.step, mine())}>
                                {(formula) => (
                                    <tr>
                                        <td>
                                            <code>{formula}</code>
                                        </td>
                                        <td>{formula.length - 1}</td>
                                    </tr>
                                )}
                            </For>
                        </tbody>
                    </table>
                </section>
            </Show>
        </div>
    );
}

export default function ChallengeView(props: FormatViewProps) {
    const target = (): { step: ChallengeStep; sheet: ExerciseSheet } | null => {
        const { step, sheet } = props;
        return challenge.is(step) && sheet ? { step, sheet } : null;
    };
    return (
        <Show when={target()} keyed>
            {(t) => <ChallengeStage {...props} step={t.step} sheet={t.sheet} />}
        </Show>
    );
}
