// Choice: the question and its cards as a radiogroup. A wrong pick shows that card's why; the right
// one shows every card's why and locks them.
import choice, { applyChoice, judgeChoice } from "@cellwise/exercises/formats/choice";
import type { ChoiceStep, ChoiceVisual } from "@cellwise/exercises/formats/choice";
import { createSignal, For, onCleanup, Index, Match, onMount, Show, Switch } from "solid-js";
import { FMT } from "../../testids";
import type { FormatViewProps } from "../format-view";
import { listenNumberKeys } from "../learn/keys";
import "../learn/learn.css";
import { Rich } from "../rich";

const W = 150;
const H = 84;
const PIE = [
    "var(--primary)",
    "var(--ref2)",
    "var(--ref4)",
    "var(--ref5)",
    "var(--ref3)",
    "var(--ref6)",
    "var(--ink3)",
    "var(--ref1)",
];

function pieSlices(data: readonly number[]) {
    const total = data.reduce((a, b) => a + b, 0) || 1;
    let a0 = -Math.PI / 2;
    return data.map((v, i) => {
        const a1 = a0 + (v / total) * Math.PI * 2;
        const large = a1 - a0 > Math.PI ? 1 : 0;
        const d = `M75 42 L${String(75 + 36 * Math.cos(a0))} ${String(42 + 36 * Math.sin(a0))} A36 36 0 ${String(large)} 1 ${String(75 + 36 * Math.cos(a1))} ${String(42 + 36 * Math.sin(a1))} Z`;
        a0 = a1;
        return { d, fill: PIE[i % PIE.length] ?? "var(--primary)" };
    });
}

/** A small chart of some numbers, drawn the way the reference draws its choice cards. */
function MiniChart(props: { chart: string; data: readonly number[] }) {
    const max = () => Math.max(1, ...props.data);
    const y = (v: number, span: number, base: number) => H - base - (v / max()) * span;
    const axis = () => <line x1="4" x2={W - 4} y1={H - 6} y2={H - 6} stroke="var(--rule)" />;
    return (
        <svg viewBox={`0 0 ${String(W)} ${String(H)}`} class="lf-svg" aria-hidden="true">
            <Switch>
                <Match when={props.chart === "column"}>
                    <Index each={props.data}>
                        {(v, i) => (
                            <rect
                                x={8 + i * 23}
                                y={y(v(), 68, 6)}
                                width="15"
                                height={(v() / max()) * 68}
                                fill="var(--primary)"
                            />
                        )}
                    </Index>
                    {axis()}
                </Match>
                <Match when={props.chart === "line"}>
                    <polyline
                        fill="none"
                        stroke="var(--primary)"
                        stroke-width="2.5"
                        points={props.data
                            .map((v, i) => `${String(10 + i * 26)},${String(y(v, 66, 8))}`)
                            .join(" ")}
                    />
                    <Index each={props.data}>
                        {(v, i) => (
                            <circle
                                cx={10 + i * 26}
                                cy={y(v(), 66, 8)}
                                r="3"
                                fill="var(--primary)"
                            />
                        )}
                    </Index>
                    {axis()}
                </Match>
                <Match when={props.chart === "pie"}>
                    <For each={pieSlices(props.data)}>
                        {(s) => (
                            <path d={s.d} fill={s.fill} stroke="var(--panel)" stroke-width="1" />
                        )}
                    </For>
                </Match>
                <Match when={props.chart === "scatter"}>
                    <Index each={props.data}>
                        {(v, i) => (
                            <circle
                                cx={14 + ((i * 37) % 124)}
                                cy={y(v(), 62, 10)}
                                r="3.5"
                                fill="var(--primary)"
                                opacity=".8"
                            />
                        )}
                    </Index>
                    <line x1="6" x2={W - 4} y1={H - 6} y2={H - 6} stroke="var(--rule)" />
                    <line x1="6" x2="6" y1="4" y2={H - 6} stroke="var(--rule)" />
                </Match>
            </Switch>
        </svg>
    );
}

/** A small static table with one range highlighted. */
function MiniRange(props: { visual: Extract<ChoiceVisual, { kind: "range" }> }) {
    const on = (r: number, c: number) => {
        const [r1, c1, r2, c2] = props.visual.highlight;
        return r >= r1 && r <= r2 && c >= c1 && c <= c2;
    };
    return (
        <table class="lf-mini" style={{ "--c": `var(--ref${String(props.visual.color ?? 1)})` }}>
            <tbody>
                <Index each={props.visual.rows}>
                    {(row, r) => (
                        <tr>
                            <Index each={row()}>
                                {(cell, c) => (
                                    <td classList={{ h: r === 0, on: on(r, c) }}>{cell()}</td>
                                )}
                            </Index>
                        </tr>
                    )}
                </Index>
            </tbody>
        </table>
    );
}

function Visual(props: { visual: ChoiceVisual }) {
    return (
        <div class="lf-vis">
            {props.visual.kind === "chart" ? (
                <MiniChart chart={props.visual.chart} data={props.visual.data} />
            ) : (
                <MiniRange visual={props.visual} />
            )}
        </div>
    );
}

function Choice(props: FormatViewProps & { step: ChoiceStep }) {
    const [pick, setPick] = createSignal<number | null>(null);
    const [shown, setShown] = createSignal<ReadonlySet<number>>(new Set());
    const [wrong, setWrong] = createSignal<ReadonlySet<number>>(new Set());
    const [answered, setAnswered] = createSignal(false);

    const choose = (i: number) => {
        if (answered()) return;
        setPick(i);
    };

    onMount(() => {
        const off = listenNumberKeys(props.step.options.length, (i) => {
            if (!answered()) setPick(i);
        });
        onCleanup(off);
        props.session.bind({
            check: () => {
                const chosen = pick();
                const verdict = judgeChoice(props.step, chosen);
                if (verdict.kind === "right") {
                    setAnswered(true);
                    setShown(new Set(props.step.options.map((_, i) => i)));
                } else if (verdict.kind === "wrong" && chosen !== null) {
                    setWrong((w) => new Set([...w, chosen]));
                    setShown((s) => new Set([...s, chosen]));
                }
                applyChoice(props.session, verdict);
            },
        });
    });

    const cardState = (i: number) => {
        if (answered() && i === props.step.answer) return "right";
        if (wrong().has(i)) return "wrong";
        return i === pick() ? "on" : undefined;
    };

    return (
        <div class="lf-choice" data-testid={FMT.choice.root}>
            <h3 class="lf-choice-q" data-testid={FMT.choice.question}>
                <Rich text={props.step.question} os={props.os} />
            </h3>
            <div
                class="lf-cgrid"
                style={{ "--n": String(props.step.cols ?? 2) }}
                role="radiogroup"
                aria-label="Answers"
            >
                <For each={props.step.options}>
                    {(option, i) => (
                        <button
                            type="button"
                            class="lf-card-opt"
                            role="radio"
                            aria-checked={pick() === i()}
                            data-testid={FMT.choice.card}
                            data-option={String(i())}
                            data-state={cardState(i())}
                            disabled={answered()}
                            onClick={() => {
                                choose(i());
                            }}
                        >
                            <Show when={option.visual}>
                                {(visual) => <Visual visual={visual()} />}
                            </Show>
                            <span class="lf-clabel">
                                <span class="lf-kbd">{i() + 1}</span>
                                <b>{option.label}</b>
                            </span>
                            <span class="lf-cwhy" data-testid={FMT.choice.why}>
                                <Show when={shown().has(i()) && option.why}>
                                    {(why) => <Rich text={why()} os={props.os} />}
                                </Show>
                            </span>
                        </button>
                    )}
                </For>
            </div>
        </div>
    );
}

export default function ChoiceView(props: FormatViewProps) {
    return (
        <Show when={choice.is(props.step) ? props.step : null} keyed>
            {(step) => <Choice {...props} step={step} />}
        </Show>
    );
}
