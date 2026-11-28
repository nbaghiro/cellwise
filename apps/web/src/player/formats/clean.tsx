// Clean the data: the source column and the clean column, with Flash Fill. Once the first clean
// value is typed, the rest of the column shows in grey; Ctrl+E or Accept writes it.
import { iconParts } from "@cellwise/brand";
import type { ExerciseSheet } from "@cellwise/exercises";
import clean, {
    acceptFlashFill,
    cleanCell,
    cleanHint,
    cleanOutcome,
    flashFillSuggestions,
} from "@cellwise/exercises/formats/clean";
import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { Grid } from "@cellwise/grid";
import { createSignal, onCleanup, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { captureKeys } from "../parts/keys";
import { paintCells } from "../parts/paint";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";
import "./hands.css";

function CleanStage(props: FormatViewProps & { step: CleanStep; sheet: ExerciseSheet }) {
    const { step, sheet, session } = untrack(() => ({ ...props }));
    const [count, setCount] = createSignal(0);
    let grid: Grid | null = null;

    const suggest = () => {
        const ghosts = flashFillSuggestions(step, sheet);
        setCount(ghosts.size);
        if (grid) paintCells(grid.root, "data-ghost", ghosts);
    };
    const judge = () => cleanOutcome(step, sheet);
    const accept = () => {
        acceptFlashFill(step, sheet);
        grid?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
        if (e.ctrlKey && !e.metaKey && !e.altKey && e.code === "KeyE") {
            e.preventDefault();
            e.stopPropagation();
            if (count()) accept();
        }
    };

    let queued = false;
    const off = sheet.onChange(() => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
            queued = false;
            suggest();
            const outcome = judge();
            if (outcome.ok) session.pass(outcome.message);
        });
    });
    const unbind = session.bind({
        check: () => {
            const outcome = judge();
            if (outcome.ok) session.pass(outcome.message);
            else session.fail(outcome.message, outcome.cell ? [outcome.cell] : []);
        },
        hint: (level) => ({ level, message: cleanHint(step, level), cells: [] }),
    });
    onCleanup(() => {
        off();
        unbind();
    });

    return (
        <div class="clean" data-testid={FMT.clean.root}>
            <section class="hands-card clean-ff">
                <h3>
                    <Svg parts={iconParts("sparkles")} />
                    Flash Fill
                </h3>
                <p>
                    <Rich
                        text="Type the first cleaned value yourself. When the pattern is clear, the rest of the column is suggested in grey. Press [[flashFill]] to accept it, or write a formula and fill down."
                        os={props.os}
                    />
                </p>
            </section>
            <div
                class="clean-sheet"
                ref={(el) => {
                    captureKeys(el, onKey);
                }}
            >
                <SheetView
                    sheet={sheet}
                    os={props.os}
                    marks={props.state.marks}
                    {...(step.start ? { start: step.start } : {})}
                    onReady={(g) => {
                        grid = g;
                        suggest();
                    }}
                />
            </div>
            <div class="clean-bar" data-testid={FMT.clean.flashFillBar} hidden={!count()}>
                <Svg parts={iconParts("sparkles")} />
                <span>
                    Flash Fill can fill {count()} more {count() === 1 ? "cell" : "cells"} in column{" "}
                    {step.column} following your example in {cleanCell(step, 0)}.
                </span>
                <button
                    type="button"
                    class="btn primary"
                    data-testid={FMT.clean.accept}
                    onClick={accept}
                >
                    Accept suggestions
                </button>
            </div>
        </div>
    );
}

export default function CleanView(props: FormatViewProps) {
    const target = (): { step: CleanStep; sheet: ExerciseSheet } | null => {
        const { step, sheet } = props;
        return clean.is(step) && sheet ? { step, sheet } : null;
    };
    return (
        <Show when={target()} keyed>
            {(t) => <CleanStage {...props} step={t.step} sheet={t.sheet} />}
        </Show>
    );
}
