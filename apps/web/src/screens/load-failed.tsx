import { A, useParams } from "@solidjs/router";
import { findUnitView } from "../state";
import { ERROR } from "../testids";

/** The exercise page's code didn't arrive, usually because the connection dropped. */
export function ExerciseLoadFailed() {
    const params = useParams<{ unit: string }>();
    const unit = () => findUnitView(params.unit);
    return (
        <div class="page" data-testid={ERROR.root}>
            <h1>This exercise couldn't be loaded</h1>
            <p class="muted">Check your connection, then reload the page to try again.</p>
            <p>
                <A href={unit() ? `/unit/${params.unit}` : "/"} data-testid={ERROR.home}>
                    {unit() ? `Back to ${unit()?.title ?? ""}` : "Go to the library"}
                </A>
            </p>
        </div>
    );
}
