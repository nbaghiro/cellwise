import { richParts } from "@cellwise/exercises";
import type { Message, Os, RichText } from "@cellwise/exercises";
import { For, Match, Show, Switch } from "solid-js";

/** Exercise copy with its marks: `code`, **bold** and [[shortcut]] chords for the keyboard. */
export function Rich(props: { text: RichText; os: Os }) {
    return (
        <For each={richParts(props.text, props.os)}>
            {(part) => (
                <Switch fallback={part.text}>
                    <Match when={part.kind === "code"}>
                        <code>{part.text}</code>
                    </Match>
                    <Match when={part.kind === "bold"}>
                        <b>{part.text}</b>
                    </Match>
                    <Match when={part.kind === "keys"}>
                        <kbd>{part.text}</kbd>
                    </Match>
                </Switch>
            )}
        </For>
    );
}

/** A feedback or hint message: the lead in bold, then the detail. */
export function MessageView(props: { message: Message; os: Os }) {
    return (
        <div class="msg">
            <b>
                <Rich text={props.message.lead} os={props.os} />
            </b>
            <Show when={props.message.detail}>
                {(detail) => (
                    <>
                        {" "}
                        <span>
                            <Rich text={detail()} os={props.os} />
                        </span>
                    </>
                )}
            </Show>
        </div>
    );
}
