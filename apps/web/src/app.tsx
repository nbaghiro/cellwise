import { Route, Router } from "@solidjs/router";
import { devRoutes } from "./dev/routes";
import type { ScreenId } from "./screens";
import { Badges } from "./screens/badges";
import { NotFound } from "./screens/not-found";
import { Placeholder } from "./screens/placeholder";
import { Profile } from "./screens/profile";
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
            {screen("/exercise/:unit/:exercise", "exercise")}
            <Route path="/badges" info={{ screen: "badges" }} component={Badges} />
            {screen("/reference/:fn?", "reference")}
            <Route path="/profile" info={{ screen: "profile" }} component={Profile} />
            {screen("/sign-in", "sign-in")}
            {screen("/billing", "billing")}
            {screen("/u/:handle", "public-profile")}
            {devRoutes()}
            <Route path="*" info={{ screen: "not-found" }} component={NotFound} />
        </Router>
    );
}
