// A small chart drawn as SVG from a range's series: column, bar, line, scatter or pie. Used by the
// chart format's preview; colours are the reference colours, so a chart reads like the sheet.
import type { ChartSeries } from "@cellwise/exercises/formats/chart";
import { For, Index, Show } from "solid-js";
import "./chart-svg.css";

export type SvgChartType = "column" | "bar" | "line" | "pie" | "scatter";

export interface ChartSvgProps {
    readonly type: SvgChartType;
    readonly labels: readonly string[];
    readonly series: readonly ChartSeries[];
    readonly width?: number;
    readonly height?: number;
}

const COLOURS = [
    "var(--primary)",
    "var(--ref2)",
    "var(--ref4)",
    "var(--ref3)",
    "var(--ref5)",
    "var(--ref6)",
];
const colour = (i: number) => COLOURS[i % COLOURS.length] ?? "var(--primary)";
const PAD = { l: 46, r: 14, t: 16, b: 30 };
const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);

function Pie(props: {
    values: readonly number[];
    labels: readonly string[];
    w: number;
    h: number;
}) {
    const total = () => props.values.reduce((a, b) => a + b, 0) || 1;
    const r = () => Math.min(props.h - PAD.t - PAD.b, props.w - PAD.l - PAD.r) / 2;
    const cx = () => props.w / 2 - 70;
    const cy = () => props.h / 2;
    const slices = () => {
        let a0 = -Math.PI / 2;
        return props.values.map((v) => {
            const a1 = a0 + (v / total()) * Math.PI * 2;
            const large = a1 - a0 > Math.PI ? 1 : 0;
            const R = r();
            const d = `M${String(cx())},${String(cy())} L${String(cx() + R * Math.cos(a0))},${String(cy() + R * Math.sin(a0))} A${String(R)},${String(R)} 0 ${String(large)} 1 ${String(cx() + R * Math.cos(a1))},${String(cy() + R * Math.sin(a1))} Z`;
            a0 = a1;
            return d;
        });
    };
    return (
        <Index each={slices()}>
            {(d, i) => (
                <>
                    <path d={d()} fill={colour(i)} stroke="var(--panel)" stroke-width="1.5" />
                    <rect
                        x={cx() + r() + 30}
                        y={20 + i * 18}
                        width="10"
                        height="10"
                        fill={colour(i)}
                    />
                    <text x={cx() + r() + 46} y={29 + i * 18} class="chart-svg-t">
                        {props.labels[i] ?? ""}
                    </text>
                </>
            )}
        </Index>
    );
}

/** The chart, or a prompt when the range holds no numbers. */
export function ChartSvg(props: ChartSvgProps) {
    const w = () => props.width ?? 520;
    const h = () => props.height ?? 240;
    const all = () =>
        props.series.flatMap((s) => s.values).filter((v): v is number => typeof v === "number");
    const max = () => Math.max(0, ...all());
    const min = () => Math.min(0, ...all());
    const plotW = () => w() - PAD.l - PAD.r;
    const plotH = () => h() - PAD.t - PAD.b;
    const y = (v: number) => PAD.t + plotH() - ((v - min()) / (max() - min() || 1)) * plotH();
    const n = () => props.labels.length || 1;
    const step = () => plotW() / n();
    const x = (i: number) => PAD.l + step() * i + step() / 2;
    const ticks = () => [0, 1, 2, 3, 4].map((k) => min() + ((max() - min()) * k) / 4);
    const barW = () => (step() * 0.7) / (props.series.length || 1);

    return (
        <svg viewBox={`0 0 ${String(w())} ${String(h())}`} class="chart-svg" role="img">
            <Show
                when={all().length}
                fallback={
                    <text x={w() / 2} y={h() / 2} text-anchor="middle" class="chart-svg-m">
                        Select numbers to chart
                    </text>
                }
            >
                <Show
                    when={props.type !== "pie"}
                    fallback={
                        <Pie
                            values={(props.series[0]?.values ?? []).map((v) => Math.max(0, num(v)))}
                            labels={props.labels}
                            w={w()}
                            h={h()}
                        />
                    }
                >
                    <For each={ticks()}>
                        {(v) => (
                            <>
                                <line
                                    x1={PAD.l}
                                    x2={w() - PAD.r}
                                    y1={y(v)}
                                    y2={y(v)}
                                    class="chart-svg-g"
                                />
                                <text
                                    x={PAD.l - 6}
                                    y={y(v) + 4}
                                    text-anchor="end"
                                    class="chart-svg-m"
                                >
                                    {Math.round(v).toLocaleString("en-US")}
                                </text>
                            </>
                        )}
                    </For>
                    <Index each={props.labels}>
                        {(label, i) => (
                            <Show when={n() <= 12 || i % 2 === 0}>
                                <text
                                    x={x(i)}
                                    y={h() - 10}
                                    text-anchor="middle"
                                    class="chart-svg-m"
                                >
                                    {label().slice(0, 6)}
                                </text>
                            </Show>
                        )}
                    </Index>
                    <Index each={props.series}>
                        {(s, si) => (
                            <Show
                                when={props.type === "line" || props.type === "scatter"}
                                fallback={
                                    <Index each={s().values}>
                                        {(v, i) => (
                                            <rect
                                                x={PAD.l + step() * i + step() * 0.15 + barW() * si}
                                                y={Math.min(y(num(v())), y(0))}
                                                width={Math.max(0, barW() - 1)}
                                                height={Math.abs(y(num(v())) - y(0))}
                                                fill={colour(si)}
                                            />
                                        )}
                                    </Index>
                                }
                            >
                                <Show when={props.type === "line"}>
                                    <polyline
                                        points={s()
                                            .values.map(
                                                (v, i) => `${String(x(i))},${String(y(num(v)))}`,
                                            )
                                            .join(" ")}
                                        fill="none"
                                        stroke={colour(si)}
                                        stroke-width="2.5"
                                    />
                                </Show>
                                <Index each={s().values}>
                                    {(v, i) => (
                                        <circle
                                            cx={x(i)}
                                            cy={y(num(v()))}
                                            r="3"
                                            fill={colour(si)}
                                        />
                                    )}
                                </Index>
                            </Show>
                        )}
                    </Index>
                    <Show when={props.series.length > 1}>
                        <Index each={props.series}>
                            {(s, si) => (
                                <>
                                    <rect
                                        x={PAD.l + si * 110}
                                        y="2"
                                        width="10"
                                        height="10"
                                        fill={colour(si)}
                                    />
                                    <text x={PAD.l + 14 + si * 110} y="11" class="chart-svg-t">
                                        {s().name}
                                    </text>
                                </>
                            )}
                        </Index>
                    </Show>
                </Show>
            </Show>
        </svg>
    );
}
