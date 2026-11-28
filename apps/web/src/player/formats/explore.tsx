// Explore: a slider drives one input cell, the sheet recalculates and bars follow the watched
// cells. The question takes an answer once the slider has moved through its range.
import { showValue } from "@cellwise/exercises";
import explore, { applyExplore, judgeExplore } from "@cellwise/exercises/formats/explore";
import type { ExploreStep } from "@cellwise/exercises/formats/explore";
import type { CellValue } from "@cellwise/grid/model";
import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { FMT } from "../../testids";
import type { FormatViewProps } from "../format-view";
import "../learn/learn.css";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";

const asNumber = (v: CellValue) => (typeof v === "number" ? v : 0);

function Explore(props: FormatViewProps & { step: ExploreStep }) {
    const input = () => props.step.input;
    const watch = () => props.step.watch;
    const [version, setVersion] = createSignal(0);
    const [moves, setMoves] = createSignal(0);
    const [pick, setPick] = createSignal<number | null>(null);
    const [wrong, setWrong] = createSignal<ReadonlySet<number>>(new Set());
    const [answered, setAnswered] = createSignal(false);

    const read = (cell: string): CellValue => {
        version();
        return props.sheet?.value(cell) ?? null;
    };
    const current = () => asNumber(read(input().cell));

    onMount(() => {
        const off = props.sheet?.onChange(() => setVersion((v) => v + 1));
        onCleanup(() => off?.());
        props.session.mark(input().cell, "target");
        props.session.bind({
            check: () => {
                const verdict = judgeExplore(props.step, moves(), pick());
                const chosen = pick();
                if (verdict.kind === "right") setAnswered(true);
                if (verdict.kind === "wrong" && chosen !== null)
                    setWrong((w) => new Set([...w, chosen]));
                applyExplore(props.session, verdict);
            },
        });
    });

    const move = (value: number) => {
        const sheet = props.sheet;
        if (!sheet) return;
        const { sheet: on, addrs } = sheet.resolve(input().cell);
        sheet.setInput(on, addrs[0] ?? input().cell, String(value));
        setMoves((m) => m + 1);
    };

    const values = () => watch().cells.map((c) => read(c));
    const top = () => watch().max ?? Math.max(1, ...values().map((v) => Math.abs(asNumber(v))));

    const optionState = (i: number) => {
        if (answered() && i === props.step.answer) return "right";
        if (wrong().has(i) && i !== pick()) return "wrong";
        if (i === pick()) return wrong().has(i) ? "wrong" : "on";
        return undefined;
    };

    return (
        <div class="lf-stage" data-testid={FMT.explore.root}>
            <div class="lf-explore">
                <div class="lf-card lf-slider">
                    <label>
                        <b>{input().label}</b>
                        <output data-testid={FMT.explore.value}>
                            {showValue(current(), input().format)}
                        </output>
                    </label>
                    <input
                        type="range"
                        data-testid={FMT.explore.slider}
                        min={input().min}
                        max={input().max}
                        step={input().step ?? 1}
                        value={current()}
                        aria-label={input().label}
                        // Safari doesn't focus a range input on click, so arrow keys would miss it.
                        onClick={(e) => {
                            e.currentTarget.focus();
                        }}
                        onInput={(e) => {
                            move(Number(e.currentTarget.value));
                        }}
                    />
                    <div class="lf-muted">
                        Drag the slider or use the arrow keys. {input().cell} updates and the sheet
                        recalculates.
                    </div>
                </div>
                <Show when={props.sheet} keyed>
                    {(sheet) => (
                        <SheetView
                            sheet={sheet}
                            os={props.os}
                            marks={props.state.marks}
                            {...(props.step.start ? { start: props.step.start } : {})}
                        />
                    )}
                </Show>
                <div class="lf-card" data-testid={FMT.explore.bars}>
                    <h3>{watch().label}</h3>
                    <div class="lf-barrow">
                        <For each={watch().cells}>
                            {(cell, k) => (
                                <div class="lf-bar">
                                    <i
                                        style={{
                                            height: `${String((Math.abs(asNumber(values()[k()] ?? null)) / top()) * 100)}%`,
                                        }}
                                    />
                                    <span>{showValue(values()[k()] ?? null, watch().format)}</span>
                                    <em>{watch().names?.[k()] ?? cell}</em>
                                </div>
                            )}
                        </For>
                    </div>
                </div>
            </div>
            <div class="lf-card lf-q">
                <h3 data-testid={FMT.explore.question}>
                    <Rich text={props.step.question} os={props.os} />
                </h3>
                <div class="lf-opts" role="group" aria-label="Answers">
                    <For each={props.step.options}>
                        {(option, i) => (
                            <button
                                type="button"
                                class="lf-opt"
                                aria-pressed={pick() === i()}
                                data-testid={FMT.explore.option}
                                data-option={String(i())}
                                data-state={optionState(i())}
                                disabled={answered()}
                                onClick={() => setPick(i())}
                            >
                                <span class="lf-kbd">{i() + 1}</span>
                                <span>{option}</span>
                            </button>
                        )}
                    </For>
                </div>
            </div>
        </div>
    );
}

export default function ExploreView(props: FormatViewProps) {
    return (
        <Show when={explore.is(props.step) ? props.step : null} keyed>
            {(step) => <Explore {...props} step={step} />}
        </Show>
    );
}
