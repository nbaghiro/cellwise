// A guided build: the step's sheet, checked live by the session as the learner works.
import { Show } from "solid-js";
import { FMT } from "../../testids";
import type { FormatViewProps } from "../format-view";
import "../learn/learn.css";
import { SheetView } from "../sheet-view";

export default function GuidedView(props: FormatViewProps) {
    return (
        <div class="lf-guided" data-testid={FMT.guided.root}>
            <Show when={props.sheet} keyed>
                {(sheet) => (
                    <SheetView
                        sheet={sheet}
                        os={props.os}
                        marks={props.state.marks}
                        {...(props.step.start ? { start: props.step.start } : {})}
                        onEvent={(event) => {
                            if (event.type === "locked" && !props.session.state.passed)
                                props.session.note({
                                    lead: `${event.addr} is part of the setup.`,
                                    detail: "Work in the empty cells.",
                                });
                        }}
                        onReady={(grid) => {
                            grid.focus();
                        }}
                    />
                )}
            </Show>
            <p class="lf-point" data-testid={FMT.guided.pointHint}>
                While typing a formula, click a cell to insert its reference. Drag to insert a
                range.
            </p>
        </div>
    );
}
