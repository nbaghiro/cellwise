import { findExercise } from "@cellwise/content";
import type { ExerciseDefinition } from "@cellwise/exercises";
import { A, useParams, useSearchParams } from "@solidjs/router";
import { createResource, For, Show } from "solid-js";
import { Player } from "../../player/player";
import { HARNESS } from "../testids";
import { FORMATS } from "./formats";
import "../harness.css";

interface Sample {
    readonly exercise: ExerciseDefinition;
    readonly title: string;
    readonly where: string;
}

/**
 * Plays a format's sample exercise in the real player, or a catalogue exercise with ?exercise=id.
 * Format workers add a logic file and a renderer; this page finds both by name.
 */
export default function FormatHarness() {
    const params = useParams<{ format?: string }>();
    const [search] = useSearchParams<{ exercise?: string; step?: string }>();
    const startAt = () => Math.max(0, Math.floor(Number(search.step ?? 0)) || 0);
    const id = () => params.format ?? "";

    const [sample] = createResource(
        () => ({ format: id(), exercise: search.exercise ?? "" }),
        async ({ format, exercise }): Promise<Sample | null> => {
            if (exercise) {
                const found = findExercise(exercise);
                return found
                    ? {
                          exercise: found.exercise,
                          title: found.exercise.title,
                          where: found.unit.title,
                      }
                    : null;
            }
            const def = await FORMATS.load(format);
            return def ? { exercise: def.sample, title: def.label, where: "Sample" } : null;
        },
    );

    return (
        <div class="harness harness-formats" data-testid={HARNESS.format} data-format={id()}>
            <header class="harness-head">
                <h1>Format harness</h1>
                <nav class="harness-fixtures" aria-label="Formats">
                    <For each={FORMATS.ids()}>
                        {(format) => (
                            <A
                                href={`/dev/formats/${format}`}
                                data-testid={HARNESS.fixture}
                                data-value={format}
                                aria-current={format === id() ? "page" : undefined}
                            >
                                {format}
                            </A>
                        )}
                    </For>
                </nav>
            </header>
            <Show when={!sample.loading}>
                <Show
                    when={sample()}
                    keyed
                    fallback={
                        <p class="harness-empty">
                            {search.exercise
                                ? `No exercise called ${search.exercise} in the catalogue.`
                                : id()
                                  ? `No format called ${id()} yet.`
                                  : "Pick a format."}
                        </p>
                    }
                >
                    {(s) => (
                        <div class="harness-player">
                            <Player
                                exercise={s.exercise}
                                formats={FORMATS}
                                title={s.title}
                                where={s.where}
                                startAt={startAt()}
                            />
                        </div>
                    )}
                </Show>
            </Show>
        </div>
    );
}
