import { Route, Router } from "@solidjs/router";
import { lazy } from "solid-js";
import { devRoutes } from "./dev/routes";
import type { ScreenId } from "./screens";
import { Course } from "./screens/course";
import { Library } from "./screens/library";
import { NotFound } from "./screens/not-found";
import { Placeholder } from "./screens/placeholder";
import { Reference } from "./screens/reference";
import { Unit } from "./screens/unit";
import { Shell } from "./shell/shell";

const screen = (path: string, id: ScreenId) => (
    <Route path={path} info={{ screen: id }} component={() => <Placeholder screen={id} />} />
);

export function App() {
    return (
        <Router root={Shell}>
            <Route path="/" info={{ screen: "library" }} component={Library} />
            <Route path="/course/:course" info={{ screen: "course" }} component={Course} />
            <Route path="/unit/:unit" info={{ screen: "unit" }} component={Unit} />
            <Route
                path="/exercise/:unit/:exercise"
                info={{ screen: "exercise" }}
                component={lazy(() => import("./player/exercise-page"))}
            />
            {screen("/badges", "badges")}
            <Route path="/reference/:fn?" info={{ screen: "reference" }} component={Reference} />
            {screen("/profile", "profile")}
            {screen("/sign-in", "sign-in")}
            {screen("/billing", "billing")}
            {screen("/u/:handle", "public-profile")}
            {devRoutes()}
            <Route path="*" info={{ screen: "not-found" }} component={NotFound} />
        </Router>
    );
}
