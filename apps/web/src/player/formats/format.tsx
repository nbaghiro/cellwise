// Format to match: the target beside the learner's sheet, with the ribbon over it. The values are
// part of the setup, so only formatting changes; differences are counted live and can be marked.
import { iconParts } from "@cellwise/brand";
import type { CellMark, ExerciseSheet } from "@cellwise/exercises";
import { runChecks } from "@cellwise/exercises";
import format, {
    decorationsOf,
    describeDiff,
    diffMessage,
    differingCells,
    formatDiffs,
    formatHint,
    targetSheet,
} from "@cellwise/exercises/formats/format";
import type { Decorations, FormatStep } from "@cellwise/exercises/formats/format";
import type { Grid } from "@cellwise/grid";
import { GRID } from "@cellwise/grid";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { captureKeys } from "../parts/keys";
import { onCells, paintCells } from "../parts/paint";
import { Ribbon } from "../parts/ribbon";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";
import "./hands.css";

/** Paints borders and fills onto a grid's cells. Rules are drawn by the grid itself. */
function paintLook(grid: Grid, decorations: Decorations): void {
    const entries = Object.entries(decorations);
    paintCells(grid.root, "data-bb", onCells(entries.filter(([, d]) => d.border).map(([a]) => a)));
    paintCells(grid.root, "data-fill", onCells(entries.filter(([, d]) => d.fill).map(([a]) => a)));
}

/** Keys that would change a value rather than a format. The Name Box only selects. */
function editsValue(e: KeyboardEvent): boolean {
    if (e.target instanceof HTMLElement && e.target.dataset["testid"] === GRID.nameBox)
        return false;
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === "F2" || e.key === "Delete" || e.key === "Backspace") return !mod;
    if (e.altKey && e.code === "Equal") return true;
    if (mod && ["KeyV", "KeyX", "KeyD", "KeyR", "KeyU", "Enter"].includes(e.code)) return true;
    if (mod && e.shiftKey && e.code === "KeyT") return true;
    return e.key.length === 1 && !mod && !e.altKey;
}

function FormatStage(props: FormatViewProps & { step: FormatStep; sheet: ExerciseSheet }) {
    const { step, sheet, session } = untrack(() => ({ ...props }));
    const target = targetSheet(step, sheet.spec);
    const targetLook = decorationsOf(step.target);
    const [decorations, setDecorations] = createSignal<Decorations>(step.decorations ?? {});
    const [version, setVersion] = createSignal(0);
    const [showDiff, setShowDiff] = createSignal(false);
    const [grid, setGrid] = createSignal<Grid | null>(null);

    const diffs = createMemo(() => {
        version();
        return formatDiffs(step, sheet, decorations(), target);
    });
    const marks = createMemo((): Record<string, CellMark> => {
        if (!showDiff()) return {};
        const bad = new Set(differingCells(diffs()));
        return Object.fromEntries(
            sheet.resolve(step.compare).addrs.map((a) => [a, bad.has(a) ? "wrong" : "ok"]),
        );
    });

    /** The first of the step's own checks that fails, such as a rule of the wrong type. */
    const failing = () => (step.checks?.length ? runChecks(step.checks, sheet) : null);
    const done = () => step.done ?? { lead: "Your sheet matches the target." };
    const refresh = () => {
        setVersion(version() + 1);
        const g = grid();
        if (g) paintLook(g, decorations());
        if (!diffs().length && (failing()?.ok ?? true)) session.pass(done());
    };
    let queued = false;
    const off = sheet.onChange(() => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
            queued = false;
            untrack(refresh);
        });
    });

    const decorate = (kind: "border" | "fill", cells: readonly string[]) => {
        const current = decorations();
        const first = cells[0] ?? "";
        const on = !(current[first]?.[kind] ?? false);
        const next: Record<string, { border?: boolean; fill?: boolean }> = { ...current };
        for (const cell of cells) next[cell] = { ...next[cell], [kind]: on };
        setDecorations(next);
        refresh();
    };

    const unbind = session.bind({
        check: () => {
            const left = diffs();
            const checked = failing();
            if (!left.length && (checked?.ok ?? true)) {
                session.pass(done());
                return;
            }
            if (!left.length && checked?.first) {
                session.fail(checked.first.message);
                return;
            }
            setShowDiff(true);
            session.fail(diffMessage(left));
        },
        hint: (level) => ({ level, message: formatHint(step, diffs(), level), cells: [] }),
    });
    onCleanup(() => {
        off();
        unbind();
    });

    const blockEdits = (e: KeyboardEvent) => {
        if (!editsValue(e)) return;
        e.preventDefault();
        e.stopPropagation();
        session.note({
            lead: "The values are part of the setup.",
            detail: "Change only the formatting.",
        });
    };

    const cellCount = () => differingCells(diffs()).length;

    return (
        <div class="format" data-testid={FMT.format.root}>
            <div class="format-split">
                <section class="format-pane format-target">
                    <div class="hands-cap">Target</div>
                    <div data-testid={FMT.format.target}>
                        <SheetView
                            sheet={target}
                            os={props.os}
                            readOnly
                            pad
                            fill
                            formulaBar={false}
                            statusBar={false}
                            onReady={(g) => {
                                paintLook(g, targetLook);
                            }}
                        />
                    </div>
                </section>
                <section class="format-pane">
                    <div class="hands-cap">
                        Your sheet
                        <label class="format-toggle">
                            <input
                                type="checkbox"
                                data-testid={FMT.format.showDiff}
                                checked={showDiff()}
                                onChange={(e) => {
                                    setShowDiff(e.currentTarget.checked);
                                    grid()?.focus();
                                }}
                            />
                            Show differences
                        </label>
                    </div>
                    <Show when={grid()}>
                        {(g) => (
                            <Ribbon
                                grid={g()}
                                sheet={sheet}
                                os={props.os}
                                tabs={["Home", "Format"]}
                                {...(step.threshold === undefined
                                    ? {}
                                    : { threshold: step.threshold })}
                                decorate={decorate}
                            />
                        )}
                    </Show>
                    <div
                        class="format-yours"
                        data-testid={FMT.format.yours}
                        ref={(el) => {
                            captureKeys(el, blockEdits);
                            el.addEventListener(
                                "dblclick",
                                (e) => {
                                    e.stopPropagation();
                                },
                                true,
                            );
                        }}
                    >
                        <SheetView
                            sheet={sheet}
                            os={props.os}
                            marks={marks()}
                            pad
                            fill
                            {...(step.start ? { start: step.start } : {})}
                            onReady={(g) => {
                                setGrid(g);
                                paintLook(g, decorations());
                            }}
                        />
                    </div>
                </section>
            </div>
            <div class="format-legend">
                <span>
                    <Svg parts={iconParts("circle-check")} />
                    Matches
                </span>
                <span>
                    <Svg parts={iconParts("circle-x")} />
                    Different
                </span>
            </div>
            <div class="format-diff" data-testid={FMT.format.diff}>
                <Show
                    when={diffs().length}
                    fallback={
                        <div class="format-same">
                            <Svg parts={iconParts("circle-check")} />
                            Every cell matches.
                        </div>
                    }
                >
                    <p>
                        {cellCount()}{" "}
                        {cellCount() === 1 ? "cell still differs." : "cells still differ."}
                    </p>
                    <Show when={showDiff()}>
                        <ul>
                            <For each={diffs().slice(0, 5)}>
                                {(d) => (
                                    <li>
                                        <Rich text={describeDiff(d)} os={props.os} />
                                    </li>
                                )}
                            </For>
                            <Show when={diffs().length > 5}>
                                <li class="format-more">and {diffs().length - 5} more</li>
                            </Show>
                        </ul>
                    </Show>
                </Show>
            </div>
        </div>
    );
}

export default function FormatView(props: FormatViewProps) {
    const target = (): { step: FormatStep; sheet: ExerciseSheet } | null => {
        const { step, sheet } = props;
        return format.is(step) && sheet ? { step, sheet } : null;
    };
    return (
        <Show when={target()} keyed>
            {(t) => <FormatStage {...props} step={t.step} sheet={t.sheet} />}
        </Show>
    );
}
