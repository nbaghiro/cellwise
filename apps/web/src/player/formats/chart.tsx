// Chart it: pick the chart that answers a question, or select a range and insert one. The build
// preview follows the selection until a chart is inserted, then holds it until Escape.
import { iconParts } from "@cellwise/brand";
import type { IconName } from "@cellwise/brand";
import type { ExerciseSheet } from "@cellwise/exercises";
import chart, {
    BUILD_CHARTS,
    judgeChart,
    judgePick,
    PICK_CHARTS,
    rangeText,
    seriesFrom,
} from "@cellwise/exercises/formats/chart";
import type { ChartStep, PickChart } from "@cellwise/exercises/formats/chart";
import type { Grid } from "@cellwise/grid";
import { createMemo, createSignal, For, Index, onCleanup, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { ChartSvg } from "../parts/chart-svg";
import { captureKeys } from "../parts/keys";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";
import "./hands.css";

const ICONS: Readonly<Record<PickChart, IconName>> = {
    column: "chart-column",
    line: "chart-line",
    pie: "chart-pie",
    scatter: "chart-scatter",
    bar: "chart-bar",
};

const labelOf = (type: PickChart) => PICK_CHARTS.find((c) => c.type === type)?.label ?? type;

function PickStage(props: FormatViewProps & { step: ChartStep }) {
    const { step, session } = untrack(() => ({ ...props }));
    const [picked, setPicked] = createSignal<PickChart | null>(null);

    const pick = (type: PickChart) => {
        if (session.state.passed) return;
        setPicked(type);
        session.note({ lead: `${labelOf(type)} selected.`, detail: "Press Check." });
    };
    const onKey = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        const n = Number(e.key);
        const choice = Number.isInteger(n) ? PICK_CHARTS[n - 1] : undefined;
        if (!choice) return;
        e.preventDefault();
        pick(choice.type);
    };
    document.addEventListener("keydown", onKey);
    const unbind = session.bind({
        check: () => {
            const type = picked();
            if (!type) {
                session.note({ lead: "No chart picked yet.", detail: "Choose one of the five." });
                return;
            }
            const verdict = judgePick(step, type);
            if (verdict.ok) session.pass(verdict.message);
            else session.fail(verdict.message);
        },
    });
    onCleanup(() => {
        document.removeEventListener("keydown", onKey);
        unbind();
    });

    return (
        <div class="chart-pick" data-testid={FMT.chart.root}>
            <Show when={step.question}>
                {(q) => (
                    <p class="hands-question">
                        <Rich text={q()} os={props.os} />
                    </p>
                )}
            </Show>
            <Show when={step.preview}>
                {(rows) => (
                    <table class="chart-mini">
                        <thead>
                            <tr>
                                <For each={rows()[0]}>{(cell) => <th>{cell}</th>}</For>
                            </tr>
                        </thead>
                        <tbody>
                            <For each={rows().slice(1)}>
                                {(row) => (
                                    <tr>
                                        <For each={row}>{(cell) => <td>{cell}</td>}</For>
                                    </tr>
                                )}
                            </For>
                        </tbody>
                    </table>
                )}
            </Show>
            <div class="chart-picks" role="radiogroup" aria-label="Charts">
                <Index each={PICK_CHARTS}>
                    {(c, i) => (
                        <button
                            type="button"
                            role="radio"
                            class="chart-card"
                            aria-checked={picked() === c().type}
                            data-testid={FMT.chart.pick}
                            data-value={c().type}
                            data-state={picked() === c().type ? "on" : undefined}
                            disabled={props.state.passed}
                            onClick={() => {
                                pick(c().type);
                            }}
                        >
                            <span class="chart-key">{i + 1}</span>
                            <Svg parts={iconParts(ICONS[c().type])} />
                            <b>{c().label}</b>
                            <span>{c().use}</span>
                        </button>
                    )}
                </Index>
            </div>
        </div>
    );
}

function BuildStage(props: FormatViewProps & { step: ChartStep; sheet: ExerciseSheet }) {
    const { step, sheet, session } = untrack(() => ({ ...props }));
    const [type, setType] = createSignal<PickChart>(step.chartType ?? "column");
    const [selection, setSelection] = createSignal(step.start ?? sheet.spec.start ?? "A1");
    const [inserted, setInserted] = createSignal<string | null>(null);
    let grid: Grid | null = null;

    const range = () => inserted() ?? selection();
    const data = createMemo(() => seriesFrom(sheet, range()));

    const record = (at: string | null) => {
        sheet.updateFeatures((f) => ({
            ...f,
            charts: at ? [{ sheet: sheet.firstSheet, type: untrack(type), range: at }] : [],
        }));
    };
    const insert = () => {
        const at = rangeText(grid?.selection ?? selection());
        setInserted(at);
        record(at);
        return at;
    };
    const release = () => {
        setInserted(null);
        record(null);
        if (grid) setSelection(grid.selection);
    };
    // Inserting re-checks quietly, as an edit does: a right chart passes, a wrong one waits.
    const quietCheck = (at: string) => {
        const verdict = judgeChart(step, sheet, type(), at);
        if (verdict.ok) session.pass(verdict.message);
    };
    const onKey = (e: KeyboardEvent) => {
        if (e.altKey && (e.key === "F1" || e.code === "F1")) {
            e.preventDefault();
            e.stopPropagation();
            quietCheck(insert());
        } else if (e.key === "Escape" && inserted()) release();
    };

    session.setPrimary("Insert chart");
    const unbind = session.bind({
        check: () => {
            const at = inserted() ?? insert();
            const verdict = judgeChart(step, sheet, type(), at);
            if (verdict.ok) session.pass(verdict.message);
            else {
                session.fail(verdict.message);
                release();
            }
        },
    });
    onCleanup(unbind);

    const chooseType = (t: PickChart) => {
        setType(t);
        const at = inserted();
        if (at) {
            record(at);
            quietCheck(at);
        }
    };

    return (
        <div class="chart-build" data-testid={FMT.chart.root}>
            <div
                class="chart-grid"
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
                        setSelection(g.selection);
                    }}
                    onEvent={(event, g) => {
                        if (event.type === "select") setSelection(g.selection);
                    }}
                />
            </div>
            <section class="hands-card chart-box">
                <div class="hands-cap">
                    Chart preview
                    <span class="chart-range" data-testid={FMT.chart.range}>
                        {inserted() ? range() : `selection ${range()}`}
                    </span>
                </div>
                <div data-testid={FMT.chart.preview}>
                    <ChartSvg
                        type={type()}
                        labels={data().labels}
                        series={data().series}
                        width={460}
                        height={230}
                    />
                </div>
                <div class="chart-types">
                    <For each={BUILD_CHARTS}>
                        {(t) => (
                            <button
                                type="button"
                                class="btn"
                                classList={{ on: type() === t }}
                                aria-pressed={type() === t}
                                data-testid={FMT.chart.typeButton}
                                data-value={t}
                                onClick={() => {
                                    chooseType(t);
                                }}
                            >
                                <Svg parts={iconParts(ICONS[t])} />
                                {labelOf(t)}
                            </button>
                        )}
                    </For>
                </div>
            </section>
        </div>
    );
}

export default function ChartView(props: FormatViewProps) {
    const target = (): { step: ChartStep; sheet: ExerciseSheet | null } | null => {
        const { step, sheet } = props;
        return chart.is(step) ? { step, sheet } : null;
    };
    return (
        <Show when={target()} keyed>
            {(t) => (
                <Show
                    when={t.step.mode === "build" && t.sheet}
                    keyed
                    fallback={<PickStage {...props} step={t.step} />}
                >
                    {(sheet) => <BuildStage {...props} step={t.step} sheet={sheet} />}
                </Show>
            )}
        </Show>
    );
}
