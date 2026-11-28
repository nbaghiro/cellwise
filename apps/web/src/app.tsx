import { Route, Router } from "@solidjs/router";
import { lazy } from "solid-js";

import { SignIn } from "./account/sign-in";
import { devRoutes } from "./dev/routes";
import type { ScreenId } from "./screens";
import { Badges } from "./screens/badges";
import { Course } from "./screens/course";
import { Library } from "./screens/library";
import { NotFound } from "./screens/not-found";
import { Placeholder } from "./screens/placeholder";
import { Profile } from "./screens/profile";
import { PublicProfile } from "./screens/public-profile";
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
            <Route path="/badges" info={{ screen: "badges" }} component={Badges} />
            <Route path="/reference/:fn?" info={{ screen: "reference" }} component={Reference} />
            <Route path="/profile" info={{ screen: "profile" }} component={Profile} />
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
