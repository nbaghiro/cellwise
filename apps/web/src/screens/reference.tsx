// The function reference: a searchable list by category, and the chosen function's syntax, a small
// live sheet and the exercises that practise it. On a phone the list and the detail take turns.
import { Grid } from "@cellwise/grid";
import "@cellwise/grid/grid.css";
import { EngineWorkbook } from "@cellwise/grid/model";
import { useNavigate, useParams } from "@solidjs/router";
import {
    createEffect,
    createMemo,
    createSignal,
    For,
    on,
    onCleanup,
    onMount,
    Show,
    untrack,
} from "solid-js";
import { BadgeArt, exerciseBadge } from "../lib/badge";
import { keyboard, library } from "../state";
import { REFERENCE } from "../testids";
import { Icon } from "../ui/icon";
import { CATEGORIES, findFunction, FIRST_FUNCTION, FUNCTIONS } from "./reference-data";
import type { RefFunction } from "./reference-data";
import "./browse.css";
import "./reference.css";

const FIRST = FIRST_FUNCTION;

export function Reference() {
    const params = useParams<{ fn?: string }>();
    const [category, setCategory] = createSignal<string>("All");
    const [query, setQuery] = createSignal("");
    const [current, setCurrent] = createSignal<RefFunction>(findFunction(params.fn) ?? FIRST);
    // A phone shows one side at a time: the detail once a function is chosen or named in the path.
    const [detail, setDetail] = createSignal(Boolean(params.fn));
    let search: HTMLInputElement | undefined;

    createEffect(
        on(
            () => params.fn,
            (name) => {
                setCurrent(findFunction(name) ?? FIRST);
                setDetail(Boolean(name));
            },
            { defer: true },
        ),
    );

    const q = () => query().trim().toLowerCase();
    const shown = createMemo(() =>
        FUNCTIONS.filter(
            (f) =>
                (category() === "All" || f.category === category()) &&
                (!q() || `${f.name} ${f.description}`.toLowerCase().includes(q())),
        ),
    );

    const pick = (f: RefFunction) => setCurrent(f);
    const onSearchKey = (event: KeyboardEvent) => {
        const list = shown();
        if (!list.length) return;
        const i = list.indexOf(current());
        if (event.key === "ArrowDown") {
            event.preventDefault();
            pick(list[Math.min(list.length - 1, i + 1)] ?? FIRST);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            pick(list[Math.max(0, i - 1)] ?? FIRST);
        } else if (event.key === "Enter" && i < 0) {
            pick(list[0] ?? FIRST);
        }
    };

    // Search starts focused. The shell moves focus to the heading after a move between screens,
    // so take it back on the next frame unless the learner has already gone somewhere else.
    onMount(() => {
        search?.focus({ preventScroll: true });
        requestAnimationFrame(() => {
            const active = document.activeElement;
            if (!active || active === document.body || active.tagName === "H1")
                search?.focus({ preventScroll: true });
        });
    });

    return (
        <div
            class="browse ref"
            data-testid={REFERENCE.root}
            data-view={detail() ? "detail" : "list"}
        >
            <aside class="ref-side">
                <h1>Reference</h1>
                <p class="muted small">
                    Every function here runs in a small live sheet. Change the numbers to see what
                    it does.
                </p>
                <label class="ref-search">
                    <Icon name="search" />
                    <input
                        ref={(el) => (search = el)}
                        type="search"
                        placeholder="Search functions"
                        aria-label="Search functions"
                        autocomplete="off"
                        aria-controls="ref-list"
                        value={query()}
                        onInput={(e) => setQuery(e.currentTarget.value)}
                        onKeyDown={onSearchKey}
                        data-testid={REFERENCE.search}
                    />
                </label>
                <div class="ref-cats" role="group" aria-label="Categories">
                    <For each={CATEGORIES}>
                        {(c) => (
                            <button
                                type="button"
                                classList={{ on: category() === c }}
                                aria-pressed={category() === c}
                                data-testid={REFERENCE.category}
                                data-value={c}
                                data-state={category() === c ? "on" : "off"}
                                onClick={() => setCategory(c)}
                            >
                                {c}
                            </button>
                        )}
                    </For>
                </div>
                <div
                    id="ref-list"
                    class="ref-list"
                    role="listbox"
                    aria-label="Functions"
                    data-testid={REFERENCE.list}
                >
                    <For
                        each={shown()}
                        fallback={
                            <p class="muted small" data-testid={REFERENCE.empty}>
                                No function matches "{query().trim()}". Try a shorter search.
                            </p>
                        }
                    >
                        {(f) => (
                            <button
                                type="button"
                                role="option"
                                classList={{ on: f === current() }}
                                aria-selected={f === current()}
                                data-testid={REFERENCE.item}
                                data-fn={f.name}
                                onClick={() => {
                                    pick(f);
                                    setDetail(true);
                                }}
                            >
                                <b class="mono">{f.name}</b>
                                <span>{f.category}</span>
                            </button>
                        )}
                    </For>
                </div>
            </aside>
            <section class="ref-main" data-testid={REFERENCE.detail}>
                <button
                    type="button"
                    class="btn ghost sm ref-back"
                    onClick={() => setDetail(false)}
                >
                    <Icon name="arrow-left" />
                    All functions
                </button>
                <Show when={current()} keyed>
                    {(f) => <FunctionDetail fn={f} />}
                </Show>
            </section>
        </div>
    );
}

function FunctionDetail(props: { fn: RefFunction }) {
    const navigate = useNavigate();
    const practise = () => props.fn.practise.flatMap((id) => library().exercise(id) ?? []);
    const editKey = () => (keyboard() === "mac" ? "Ctrl+U" : "F2");
    return (
        <>
            <div class="ref-fhead">
                <span class="chip">{props.fn.category}</span>
                <h2 class="mono" data-testid={REFERENCE.name}>
                    {props.fn.name}
                </h2>
                <p>{props.fn.description}</p>
                <code class="ref-syntax" data-testid={REFERENCE.syntax}>
                    ={props.fn.syntax}
                </code>
            </div>
            <div class="card ref-try">
                <div class="ref-try-h">
                    <h3>Try it</h3>
                    <span class="muted small">
                        The formula is in <code>{props.fn.cell}</code>. Edit any cell, or select{" "}
                        {props.fn.cell} and press {editKey()} to change the formula.
                    </span>
                </div>
                <RefSheet fn={props.fn} />
            </div>
            <div class="ref-practise" data-testid={REFERENCE.practise}>
                <h3>Practise it</h3>
                <Show
                    when={practise().length}
                    fallback={
                        <p class="muted small">
                            No exercise focuses on {props.fn.name} yet. You can still use it in the
                            sheet of any exercise.
                        </p>
                    }
                >
                    <div class="ref-exlist">
                        <For each={practise()}>
                            {(e) => (
                                <div
                                    class="ref-ex"
                                    data-testid={REFERENCE.practiseItem}
                                    data-exercise={e.id}
                                >
                                    <BadgeArt subject={exerciseBadge(e)} size={36} />
                                    <div>
                                        <b>{e.title}</b>
                                        <span class="muted small">
                                            {e.unitTitle}, {e.minutes} min
                                            {e.earned ? ". Badge earned" : ""}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        class="btn"
                                        aria-label={`${e.earned ? "Do it again" : "Start"}: ${e.title}`}
                                        onClick={() => {
                                            navigate(`/exercise/${e.id}`);
                                        }}
                                    >
                                        <Icon name="play" />
                                        {e.earned ? "Do it again" : "Start"}
                                    </button>
                                </div>
                            )}
                        </For>
                    </div>
                </Show>
            </div>
        </>
    );
}

/** The function's example in a small sheet, with the formula in its result cell. */
function RefSheet(props: { fn: RefFunction }) {
    let host: HTMLDivElement | undefined;
    onMount(() => {
        if (!host) return;
        const f = props.fn;
        const cells: Record<string, string> = { [f.cell]: f.formula };
        for (const [addr, value] of Object.entries(f.cells)) cells[addr] = String(value);
        const grid = new Grid(host, {
            workbook: new EngineWorkbook({ sheets: [{ name: "Sheet1", cells }] }),
            rows: 5,
            cols: 3,
            widths: matchMedia("(max-width: 640px)").matches
                ? { A: 100, B: 130, C: 70 }
                : { A: 150, B: 170, C: 120 },
            start: f.cell,
            pad: false,
            fill: false,
            os: untrack(keyboard),
        });
        onCleanup(() => {
            grid.destroy();
        });
    });
    return (
        <div class="ref-sheet" data-testid={REFERENCE.sheet}>
            <div ref={(el) => (host = el)} />
        </div>
    );
}
