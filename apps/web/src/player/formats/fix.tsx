// Fix the sheet: the reported problems beside the grid. Each one ticks off with the reason it broke
// as soon as its cell is right, and the step passes once all of them are.
import { iconParts } from "@cellwise/brand";
import fix, { fixHint, fixOutcome } from "@cellwise/exercises/formats/fix";
import type { FixStep } from "@cellwise/exercises/formats/fix";
import type { ExerciseSheet } from "@cellwise/exercises";
import { createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";
import "./hands.css";

function FixStage(props: FormatViewProps & { step: FixStep; sheet: ExerciseSheet }) {
    const { step, sheet, session } = untrack(() => ({ ...props }));
    const [fixed, setFixed] = createSignal<readonly boolean[]>(step.issues.map(() => false));
    let outlined = false;

    const paint = () => {
        const outcome = fixOutcome(step, sheet);
        setFixed(outcome.fixed);
        step.issues.forEach((issue, i) => {
            const mark = outcome.fixed[i] ? "ok" : outlined ? "suspect" : null;
            if ((session.state.marks[issue.cell] ?? null) !== mark) session.mark(issue.cell, mark);
        });
        return outcome;
    };

    paint();
    let queued = false;
    const off = sheet.onChange(() => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
            queued = false;
            const outcome = paint();
            if (outcome.ok) session.pass(outcome.message);
        });
    });
    const unbind = session.bind({
        check: () => {
            const outcome = paint();
            if (outcome.ok) session.pass(outcome.message);
            else {
                session.fail(outcome.message);
                paint();
            }
        },
        hint: (level) => {
            if (level === 1) {
                outlined = true;
                paint();
            }
            return { level, message: fixHint(step, level, fixed()), cells: [] };
        },
    });
    onCleanup(() => {
        off();
        unbind();
    });

    const count = () => fixed().filter(Boolean).length;

    return (
        <div class="fix" data-testid={FMT.fix.root}>
            <section class="fix-issues" data-testid={FMT.fix.issues}>
                <header>
                    <b>Reported problems</b>
                    <span data-testid={FMT.fix.count}>
                        {count()} of {step.issues.length} fixed
                    </span>
                </header>
                <ol>
                    <For each={step.issues}>
                        {(issue, i) => (
                            <li
                                data-testid={FMT.fix.issue}
                                data-step={String(i())}
                                data-state={fixed()[i()] ? "done" : "todo"}
                            >
                                <Svg parts={iconParts(fixed()[i()] ? "circle-check" : "circle")} />
                                <span class="fix-symptom">
                                    <Rich text={issue.symptom} os={props.os} />
                                </span>
                                <Show when={fixed()[i()]}>
                                    <span class="fix-why">
                                        <Rich text={issue.why} os={props.os} />
                                    </span>
                                </Show>
                            </li>
                        )}
                    </For>
                </ol>
            </section>
            <div class="fix-sheet">
                <SheetView
                    sheet={sheet}
                    os={props.os}
                    marks={props.state.marks}
                    {...(step.start ? { start: step.start } : {})}
                />
                <p class="hands-tip">
                    <Rich
                        text="Select a cell to see its formula. [[edit]] edits it, [[cycleRef]] cycles $ while editing."
                        os={props.os}
                    />
                </p>
            </div>
        </div>
    );
}

export default function FixView(props: FormatViewProps) {
    const target = (): { step: FixStep; sheet: ExerciseSheet } | null => {
        const { step, sheet } = props;
        return fix.is(step) && sheet ? { step, sheet } : null;
    };
    return (
        <Show when={target()} keyed>
            {(t) => <FixStage {...props} step={t.step} sheet={t.sheet} />}
        </Show>
    );
}
