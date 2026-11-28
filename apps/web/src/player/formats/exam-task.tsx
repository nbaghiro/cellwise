import { iconParts } from "@cellwise/brand";
import examTask from "@cellwise/exercises/formats/exam-task";
import type { ExamTaskStep } from "@cellwise/exercises/formats/exam-task";
import { seriesFrom } from "@cellwise/exercises/formats/chart";
import type { Grid } from "@cellwise/grid";
import { createSignal, onCleanup, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { ChartSvg } from "../parts/chart-svg";
import type { SvgChartType } from "../parts/chart-svg";
import { Ribbon } from "../parts/ribbon";
import { SheetView } from "../sheet-view";
import "./exam-task.css";

const SVG_TYPES: readonly SvgChartType[] = ["column", "bar", "line", "pie", "scatter"];
const isSvgType = (type: string): type is SvgChartType => SVG_TYPES.some((t) => t === type);
const svgType = (type: string): SvgChartType => (isSvgType(type) ? type : "column");

export default function ExamTaskView(props: FormatViewProps) {
    const step = (): ExamTaskStep | null => (examTask.is(props.step) ? props.step : null);
    const [grid, setGrid] = createSignal<Grid | null>(null);
    const [version, setVersion] = createSignal(0);
    const sheet = untrack(() => props.sheet);
    if (sheet) {
        const off = sheet.onChange(() => setVersion((v) => v + 1));
        onCleanup(off);
    }
    const frozen = () => {
        version();
        if (!sheet) return false;
        const name = grid()?.activeSheet ?? sheet.firstSheet;
        return (sheet.features().freeze[name]?.rows ?? 0) > 0;
    };
    const chart = () => {
        version();
        if (!sheet) return null;
        const name = grid()?.activeSheet ?? sheet.firstSheet;
        return (
            sheet
                .features()
                .charts.filter((c) => c.sheet === name)
                .at(-1) ?? null
        );
    };

    return (
        <div class="fmt-exam-task" data-testid={FMT.examTask.root}>
            <Show when={step()} keyed>
                {(s) => (
                    <div class="exam-objective" data-testid={FMT.examTask.objective}>
                        <Svg parts={iconParts("target")} />
                        <span>{s.objective}</span>
                    </div>
                )}
            </Show>
            <p class="exam-note">
                Any method counts: the ribbon, a shortcut or a formula. Only the result is checked.
            </p>
            <Show when={sheet} keyed>
                {(s) => (
                    <>
                        <Ribbon
                            grid={grid()}
                            sheet={s}
                            os={props.os}
                            tabs={step()?.tabs}
                            threshold={step()?.threshold}
                        />
                        <div class="exam-sheet" classList={{ frozen: frozen() }}>
                            <SheetView
                                sheet={s}
                                os={props.os}
                                marks={props.state.marks}
                                {...(props.step.start ? { start: props.step.start } : {})}
                                onReady={setGrid}
                            />
                        </div>
                        <Show when={chart()} keyed>
                            {(c) => {
                                const data = () => {
                                    version();
                                    return seriesFrom(s, c.range);
                                };
                                return (
                                    <figure class="exam-chart" data-testid={FMT.examTask.chart}>
                                        <figcaption>Chart of {c.range}</figcaption>
                                        <ChartSvg
                                            type={svgType(c.type)}
                                            labels={data().labels}
                                            series={data().series}
                                            width={440}
                                            height={200}
                                        />
                                    </figure>
                                );
                            }}
                        </Show>
                    </>
                )}
            </Show>
        </div>
    );
}
