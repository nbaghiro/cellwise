import { iconParts } from "@cellwise/brand";
import drill, {
    chordLabel,
    drillOrder,
    drillQueue,
    drillStats,
    isReservedItem,
    itemKeys,
    itemLabel,
    masteryOf,
    matchesShortcut,
    nextHistory,
    otherKeyboardOnly,
    pressedChord,
    sequenceStep,
} from "@cellwise/exercises/formats/drill";
import type { DrillItem, DrillTally } from "@cellwise/exercises/formats/drill";
import { createSignal, For, Index, onCleanup, onMount, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { drillStore } from "../local-store";
import "./drill.css";

interface Tally {
    times: number[];
    misses: number;
    seen: number;
}

function Combo(props: { keys: readonly string[]; sequence?: boolean }) {
    return (
        <span class="combo">
            <Index each={props.keys}>
                {(key, i) => (
                    <>
                        {i > 0 ? (props.sequence ? " " : "+") : ""}
                        <kbd>{key()}</kbd>
                    </>
                )}
            </Index>
        </span>
    );
}

/** Keys that answer a card even without a modifier, such as PageDown. */
const NAMED_KEYS = /^(F\d+|PageUp|PageDown|Home|End)$/;

const seconds = (s: number) => `${s.toFixed(2)}s`;

export default function DrillView(props: FormatViewProps) {
    // A step mounts its renderer afresh, so its props are read once.
    const { step, os } = untrack(() => ({
        step: drill.is(props.step) ? props.step : { ...props.step, format: "drill" },
        os: props.os,
    }));
    const history = drillStore.load().keys;
    const start = drillQueue(step, os, history);
    // Shortcuts the browser keeps stay in the list for reference, never as a card.
    const items = drillOrder(step, history).filter(
        (x) => start.includes(x) || isReservedItem(x, os),
    );
    const reserved = (x: DrillItem) => isReservedItem(x, os);
    const tallies = new Map<string, Tally>(
        items.map((x) => [x.id, { times: [], misses: 0, seen: 0 }]),
    );
    const mastery = new Map(items.map((x) => [x.id, masteryOf(x, history)]));

    const [queue, setQueue] = createSignal<DrillItem[]>(start);
    const [done, setDone] = createSignal(0);
    const [last, setLast] = createSignal<string | null>(null);
    const [flash, setFlash] = createSignal(false);
    const [wrongHere, setWrongHere] = createSignal(0);
    const [version, setVersion] = createSignal(0);
    let shownAt = performance.now();
    let finished = false;
    const requeued = new Set<string>();

    const current = () => queue()[0];
    const total = () => done() + queue().length;
    const tallyOf = (id: string) => tallies.get(id) ?? { times: [], misses: 0, seen: 0 };
    const showKeys = (x: DrillItem) => {
        const t = tallyOf(x.id);
        return t.seen === 0 || t.misses > 0 || (mastery.get(x.id) ?? 0) < 30;
    };
    const keysShown = (x: DrillItem) => {
        version();
        return showKeys(x);
    };
    const comboOf = (x: DrillItem) => itemKeys(x, os);
    const labelOf = (x: DrillItem) => itemLabel(x, os);
    /** Keys of the current KeyTips sequence pressed so far. */
    let sequenceAt = 0;

    const advance = (next: DrillItem[]) => {
        setQueue(next);
        setVersion((v) => v + 1);
        shownAt = performance.now();
    };

    const finish = () => {
        finished = true;
        const list: DrillTally[] = items
            .filter((x) => !reserved(x))
            .map((x) => ({ id: x.id, name: x.name, ...tallyOf(x.id) }));
        const stats = drillStats(list);
        const missed = list.some((t) => t.misses > 0);
        props.session.pass({
            lead: `Drill done: ${String(stats.reps)} reps, ${seconds(stats.average)} average.`,
            detail: missed
                ? "Missed shortcuts move up the queue next time."
                : "No misses. These come round less often now.",
        });
    };

    // History is written on every answer, so leaving a drill partway still counts what was asked.
    const record = (item: DrillItem, missed: boolean) => {
        if (reserved(item)) return;
        const tally = { times: missed ? [] : [0], misses: missed ? 1 : 0, seen: 1 };
        drillStore.update((r) => ({
            keys: nextHistory(r.keys, [{ id: item.id, name: item.name, ...tally }], new Date()),
        }));
    };

    const right = (item: DrillItem) => {
        const t = tallyOf(item.id);
        t.times.push((performance.now() - shownAt) / 1000);
        t.seen++;
        record(item, false);
        setWrongHere(0);
        setDone((d) => d + 1);
        setFlash(true);
        setTimeout(() => setFlash(false), 250);
        const rest = queue().slice(1);
        advance(rest);
        props.session.note(null);
        if (!rest.length) finish();
    };

    const wrong = (item: DrillItem, pressed: string) => {
        const t = tallyOf(item.id);
        t.misses++;
        t.seen++;
        record(item, true);
        setWrongHere((w) => w + 1);
        const q = queue();
        if (!requeued.has(item.id)) {
            requeued.add(item.id);
            const next = [...q];
            next.splice(Math.min(3, next.length), 0, item);
            setQueue(next);
        }
        setVersion((v) => v + 1);
        props.session.note({
            lead: `You pressed ${pressed}.`,
            detail: `${item.name} is ${labelOf(item)}. Try it now.`,
        });
    };

    /** A KeyTips card: Alt, then each letter in turn, with no key held down. */
    const onSequenceKey = (e: KeyboardEvent, item: DrillItem & { sequence: readonly string[] }) => {
        if (e.repeat || (e.key !== "Alt" && (e.ctrlKey || e.metaKey))) return;
        const key = e.key === "Alt" ? "Alt" : e.key;
        if (key.length !== 1 && key !== "Alt") return;
        e.preventDefault();
        e.stopPropagation();
        const result = sequenceStep(item.sequence, sequenceAt, key);
        const pressed = [...item.sequence.slice(0, sequenceAt), key]
            .map((k) => (k.length === 1 ? k.toUpperCase() : k))
            .join(", ");
        setLast(pressed);
        if (result === "next") {
            sequenceAt++;
            return;
        }
        sequenceAt = 0;
        if (result === "done") right(item);
        else wrong(item, pressed);
    };

    const onKey = (e: KeyboardEvent) => {
        if (finished || !current()) return;
        const item = current();
        if (!item) return;
        if (item.sequence !== undefined) {
            onSequenceKey(e, item);
            return;
        }
        const chord = pressedChord(e);
        if (!chord) return;
        const modified = e.ctrlKey || e.metaKey || e.altKey;
        if (!modified && !e.shiftKey && !NAMED_KEYS.test(e.code)) return;
        e.preventDefault();
        e.stopPropagation();
        setLast(chordLabel(chord, os));
        if (matchesShortcut(chord, item.shortcut, os)) right(item);
        else wrong(item, chordLabel(chord, os));
    };

    // Alt on its own lets the browser open its menu on release, which a KeyTips card must stop.
    const onKeyUp = (e: KeyboardEvent) => {
        if (e.key === "Alt" && current()?.sequence !== undefined) e.preventDefault();
    };

    onMount(() => {
        if (!start.length && otherKeyboardOnly(step, os)) {
            finished = true;
            props.session.pass({
                lead: "These are Windows keys.",
                detail: "There's nothing to press on a Mac. Try them in Excel for Windows.",
            });
            return;
        }
        document.addEventListener("keydown", onKey, true);
        document.addEventListener("keyup", onKeyUp, true);
        props.session.setPrimary("Skip");
        const unbind = props.session.bind({
            check: () => {
                const q = queue();
                if (q.length < 2 || finished) return;
                const [first, ...rest] = q;
                if (first) advance([...rest, first]);
                setWrongHere(0);
            },
        });
        onCleanup(() => {
            document.removeEventListener("keydown", onKey, true);
            document.removeEventListener("keyup", onKeyUp, true);
            unbind();
        });
    });

    const left = (x: DrillItem) => queue().filter((q) => q === x).length;
    const rows = () => {
        version();
        return items.filter(
            (x) => reserved(x) || tallyOf(x.id).times.length || tallyOf(x.id).misses,
        );
    };

    return (
        <div class="fmt-drill" data-testid={FMT.drill.root}>
            <div class="drill-main">
                <div class="drill-bar">
                    <div
                        class="drill-progress"
                        data-testid={FMT.drill.progress}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={total()}
                        aria-valuenow={done()}
                        aria-label="Drill progress"
                    >
                        <i
                            style={{ width: `${String(total() ? (done() / total()) * 100 : 0)}%` }}
                        />
                    </div>
                    <span class="drill-count" data-testid={FMT.drill.count}>
                        {done()} / {total()}
                    </span>
                </div>
                <Show
                    when={current()}
                    fallback={
                        <div class="drill-card done" data-testid={FMT.drill.card}>
                            <div class="drill-name">All done</div>
                        </div>
                    }
                    keyed
                >
                    {(item) => (
                        <div class="drill-card" data-testid={FMT.drill.card} aria-live="polite">
                            <span class="drill-n">{done() + 1}</span>
                            <div class="drill-name">{item.name}</div>
                            <div class="drill-keys" data-testid={FMT.drill.keys}>
                                {keysShown(item) ? (
                                    <Combo keys={comboOf(item)} sequence={!!item.sequence} />
                                ) : (
                                    <span class="drill-memory">Press the shortcut from memory</span>
                                )}
                            </div>
                            <Show when={wrongHere() > 0}>
                                <div class="drill-again">
                                    <Svg parts={iconParts("rotate-ccw")} />
                                    This one comes back later in the queue.
                                </div>
                            </Show>
                        </div>
                    )}
                </Show>
                <div class="drill-last" classList={{ ok: flash() }} data-testid={FMT.drill.last}>
                    <Show when={last()} keyed fallback="Keys you press appear here.">
                        {(pressed) => (
                            <>
                                <span>You pressed</span>{" "}
                                <Combo
                                    keys={
                                        pressed.includes(", ")
                                            ? pressed.split(", ")
                                            : pressed.split("+")
                                    }
                                    sequence={pressed.includes(", ")}
                                />
                            </>
                        )}
                    </Show>
                </div>
                <table class="drill-stats" data-testid={FMT.drill.stats}>
                    <thead>
                        <tr>
                            <th scope="col">Shortcut</th>
                            <th scope="col">Reps</th>
                            <th scope="col">Misses</th>
                            <th scope="col">Best</th>
                            <th scope="col">Average</th>
                        </tr>
                    </thead>
                    <tbody>
                        <For
                            each={rows()}
                            fallback={
                                <tr>
                                    <td colSpan={5} class="drill-empty">
                                        Timings appear after your first answer.
                                    </td>
                                </tr>
                            }
                        >
                            {(x) => {
                                const t = () => {
                                    version();
                                    return tallyOf(x.id);
                                };
                                const avg = () => {
                                    const times = t().times;
                                    return times.length
                                        ? times.reduce((a, b) => a + b, 0) / times.length
                                        : 0;
                                };
                                return (
                                    <Show
                                        when={!reserved(x)}
                                        fallback={
                                            <tr>
                                                <td>{x.name}</td>
                                                <td colSpan={4} class="drill-empty">
                                                    Practise this one in Excel
                                                </td>
                                            </tr>
                                        }
                                    >
                                        <tr>
                                            <td>{x.name}</td>
                                            <td class="num">{t().times.length}</td>
                                            <td class="num">{t().misses}</td>
                                            <td class="num">
                                                {t().times.length
                                                    ? seconds(Math.min(...t().times))
                                                    : ""}
                                            </td>
                                            <td>
                                                <span
                                                    class="drill-tbar"
                                                    classList={{ slow: avg() > 2.5 }}
                                                    aria-hidden="true"
                                                >
                                                    <i
                                                        style={{
                                                            width: `${String(Math.min(100, avg() * 25))}%`,
                                                        }}
                                                    />
                                                </span>
                                                <span class="num">
                                                    {avg() ? seconds(avg()) : ""}
                                                </span>
                                            </td>
                                        </tr>
                                    </Show>
                                );
                            }}
                        </For>
                    </tbody>
                </table>
            </div>
            <aside class="drill-queue" aria-label="Queue">
                <div class="drill-cap">Queue, weakest first</div>
                <p class="drill-os">
                    {os === "mac" ? "Mac" : "Windows"} keys are shown. Change this in Settings.
                </p>
                <For each={items}>
                    {(x) => (
                        <div
                            class="drill-item"
                            data-testid={FMT.drill.queueItem}
                            data-shortcut={x.id}
                            data-state={
                                reserved(x)
                                    ? "off"
                                    : current() === x
                                      ? "now"
                                      : left(x)
                                        ? "todo"
                                        : "done"
                            }
                        >
                            <span>{x.name}</span>
                            <span class="drill-mbar" title={`Mastery ${String(mastery.get(x.id))}`}>
                                <i style={{ width: `${String(mastery.get(x.id) ?? 0)}%` }} />
                            </span>
                            <span class="drill-left">
                                <Show
                                    when={!reserved(x)}
                                    fallback={
                                        <span title={labelOf(x)}>
                                            {x.sequence !== undefined && os === "mac"
                                                ? "Not on Mac"
                                                : "In Excel"}
                                        </span>
                                    }
                                >
                                    <Show
                                        when={left(x)}
                                        fallback={<Svg parts={iconParts("check")} />}
                                    >
                                        {left(x)} left
                                    </Show>
                                </Show>
                            </span>
                        </div>
                    )}
                </For>
                <For each={items.filter((x) => reserved(x) && x.sequence === undefined)}>
                    {(x) => (
                        <p class="drill-reserved">
                            The browser keeps {labelOf(x)} for itself, so {x.name} isn't drilled
                            here. Practise it in Excel.
                        </p>
                    )}
                </For>
                <Show when={items.some((x) => reserved(x) && x.sequence !== undefined)}>
                    <p class="drill-reserved">
                        KeyTips are a Windows feature, so these sequences are shown for reference.
                    </p>
                </Show>
            </aside>
        </div>
    );
}
