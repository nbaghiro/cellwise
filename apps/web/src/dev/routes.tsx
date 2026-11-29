import { Route } from "@solidjs/router";
import { lazy } from "solid-js";

/**
 * Harness routes for dev and test builds. Production builds drop them, so the paths fall through
 * to the not-found screen.
 */
export function devRoutes() {
    if (!import.meta.env.DEV && import.meta.env.MODE !== "test") return null;
    return (
        <>
            <Route
                path="/dev/grid"
                info={{ screen: "exercise", area: "harness" }}
                component={lazy(() => import("./grid-harness"))}
            />
            <Route
                path="/dev/formats/:format?"
                info={{ screen: "exercise", area: "harness" }}
                component={lazy(() => import("./formats/format-harness"))}
            />
        </>
    );
}
