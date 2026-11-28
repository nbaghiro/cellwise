import { Route, Router } from "@solidjs/router";
import { PublicProfile } from "./account/public-profile";
import { SignIn } from "./account/sign-in";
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
            {screen("/exercise/:unit/:exercise", "exercise")}
            {screen("/badges", "badges")}
            {screen("/reference/:fn?", "reference")}
            {screen("/profile", "profile")}
            <Route path="/sign-in" info={{ screen: "sign-in" }} component={SignIn} />
            {screen("/billing", "billing")}
            <Route
                path="/u/:handle"
                info={{ screen: "public-profile" }}
                component={PublicProfile}
            />
            {devRoutes()}
            <Route path="*" info={{ screen: "not-found" }} component={NotFound} />
        </Router>
    );
}
