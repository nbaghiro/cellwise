import { createSheet } from "@cellwise/exercises";
import type { Os } from "@cellwise/exercises";
import { Grid } from "@cellwise/grid";
import type { GridEvent, KeyboardOs } from "@cellwise/grid";
import "@cellwise/grid/grid.css";
import { useSearchParams } from "@solidjs/router";
import { createEffect, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { Ribbon } from "../player/parts/ribbon";
import { SheetView } from "../player/sheet-view";
import { createWorkbook, FIXTURE_NAMES, FIXTURES } from "./fixtures";
import type { Fixture } from "./fixtures";
import { HARNESS } from "./testids";
import "./harness.css";

const EVENT_LIMIT = 200;

/** The keyboard setting the app saves, so drills can run as Mac or Windows. */
function keyboardSetting(): KeyboardOs | undefined {
    try {
        const raw = localStorage.getItem("cellwise.settings.v1");
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        if (typeof parsed === "object" && parsed !== null && "keyboard" in parsed) {
            const keyboard = parsed.keyboard;
            if (keyboard === "mac" || keyboard === "win") return keyboard;
        }
    } catch {
        return undefined;
    }
    return undefined;
}

function describe(event: GridEvent): string | null {
    switch (event.type) {
        case "cmd":
            return `cmd ${event.cmd}${event.keys ? ` ${event.keys}` : ""}`;
        case "change":
            return `change ${event.sheet}!${event.cells.join(",")}`;
        case "locked":
            return `locked ${event.addr}`;
        case "point":
            return `point ${event.ref}`;
        case "sheet":
            return `sheet ${event.sheet}`;
        case "edit-start":
            return `edit ${event.addr}`;
        case "edit-cancel":
            return `cancel ${event.addr}`;
        case "select":
            return null;
    }
}

/** A blank exercise sheet under the small ribbon, so rules can be added the way a learner does. */
function RibbonSheet(props: { fixture: Fixture; os: Os; onEvent: (event: GridEvent) => void }) {
    const { workbook, widths, headers } = untrack(() => props.fixture);
    const sheet = createSheet({
        rows: 40,
        cols: 12,
        sheets: workbook.sheets,
        ...(workbook.names ? { names: workbook.names } : {}),
        ...(widths ? { widths } : {}),
        ...(headers ? { headers } : {}),
    });
    const [grid, setGrid] = createSignal<Grid | null>(null);
    return (
        <>
            <Ribbon grid={grid()} sheet={sheet} os={props.os} />
            <SheetView
                sheet={sheet}
                os={props.os}
                pad
                fill
                onReady={setGrid}
                onEvent={(event) => {
                    props.onEvent(event);
                }}
            />
        </>
    );
}

/** Mounts one grid on a named fixture and logs its events, for the e2e journeys. */
export default function GridHarness() {
    const [params] = useSearchParams<{ fixture?: string; fill?: string }>();
    const [events, setEvents] = createSignal<string[]>([]);
    const name = () => (params.fixture && FIXTURES[params.fixture] ? params.fixture : "blank");
    let host: HTMLDivElement | undefined;

    const log = (event: GridEvent) => {
        const line = describe(event);
        if (line) setEvents((list) => [...list.slice(-(EVENT_LIMIT - 1)), line]);
    };

    createEffect(() => {
        const fixture = FIXTURES[name()];
        if (!host || !fixture || fixture.ribbon) return;
        const compact = params.fill === "false";
        setEvents([]);
        const os = keyboardSetting();
        const grid = new Grid(host, {
            workbook: createWorkbook(fixture),
            pad: !compact,
            fill: !compact,
            ...(fixture.locked ? { locked: fixture.locked } : {}),
            ...(fixture.headers ? { headers: fixture.headers } : {}),
            ...(fixture.widths ? { widths: fixture.widths } : {}),
            ...(os ? { os } : {}),
        });
        grid.on(log);
        onCleanup(() => {
            grid.destroy();
        });
    });

    return (
        <div class="harness" data-testid={HARNESS.grid}>
            <header class="harness-head">
                <h1>Grid harness</h1>
                <nav class="harness-fixtures" aria-label="Fixtures">
                    <For each={FIXTURE_NAMES}>
                        {(fixture) => (
                            <a
                                href={`/dev/grid?fixture=${fixture}`}
                                data-testid={HARNESS.fixture}
                                data-value={fixture}
                                aria-current={fixture === name() ? "page" : undefined}
                            >
                                {fixture}
                            </a>
                        )}
                    </For>
                </nav>
            </header>
            <div class="harness-main">
                <div class="harness-sheet">
                    <Show
                        when={FIXTURES[name()]?.ribbon ? FIXTURES[name()] : undefined}
                        keyed
                        fallback={<div ref={(el) => (host = el)} />}
                    >
                        {(fixture) => (
                            <RibbonSheet
                                fixture={fixture}
                                os={keyboardSetting() ?? "win"}
                                onEvent={log}
                            />
                        )}
                    </Show>
                </div>
                <aside class="harness-log" aria-label="Grid events">
                    <ol data-testid={HARNESS.events}>
                        <For each={events()}>{(line) => <li>{line}</li>}</For>
                    </ol>
                </aside>
            </div>
        </div>
    );
}
