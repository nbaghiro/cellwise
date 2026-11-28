import { Route, Router } from "@solidjs/router";
import { lazy } from "solid-js";
import { devRoutes } from "./dev/routes";
import type { ScreenId } from "./screens";
import { NotFound } from "./screens/not-found";
import { Placeholder } from "./screens/placeholder";
import { Shell } from "./shell/shell";

const screen = (path: string, id: ScreenId) => (
    <Route path={path} info={{ screen: id }} component={() => <Placeholder screen={id} />} />
);

export function App() {
    return (
        <Router root={Shell}>
            {screen("/", "library")}
            {screen("/course/:course", "course")}
            {screen("/unit/:unit", "unit")}
            <Route
                path="/exercise/:unit/:exercise"
                info={{ screen: "exercise" }}
                component={lazy(() => import("./player/exercise-page"))}
            />
            {screen("/badges", "badges")}
            {screen("/reference/:fn?", "reference")}
            {screen("/profile", "profile")}
            {screen("/sign-in", "sign-in")}
            {screen("/billing", "billing")}
            {screen("/u/:handle", "public-profile")}
            {devRoutes()}
            <Route path="*" info={{ screen: "not-found" }} component={NotFound} />
        </Router>
    );
}
