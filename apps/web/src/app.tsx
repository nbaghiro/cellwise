import { Route, Router } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { lazy } from "solid-js";
import { SignIn } from "./account/sign-in";
import { BillingPage, UpgradeDialog } from "./billing";
import { devRoutes } from "./dev/routes";
import { Badges } from "./screens/badges";
import { Course } from "./screens/course";
import { ExerciseLoadFailed } from "./screens/load-failed";
import { Library } from "./screens/library";
import { NotFound } from "./screens/not-found";
import { Profile } from "./screens/profile";
import { PublicProfile } from "./screens/public-profile";
import { Reference } from "./screens/reference";
import { Unit } from "./screens/unit";
import { Shell } from "./shell/shell";

// A failed load, or one cut short by moving on, shows its own screen instead of throwing.
const ExercisePage = lazy(() =>
    import("./player/exercise-page").catch(() => ({ default: ExerciseLoadFailed })),
);

/** The shell, with the upgrade dialog every screen can open. */
const Root = (props: RouteSectionProps) => (
    <>
        <Shell {...props} />
        <UpgradeDialog />
    </>
);

export function App() {
    return (
        <Router root={Root}>
            <Route path="/" info={{ screen: "library" }} component={Library} />
            <Route path="/course/:course" info={{ screen: "course" }} component={Course} />
            <Route path="/unit/:unit" info={{ screen: "unit" }} component={Unit} />
            <Route
                path="/exercise/:unit/:exercise"
                info={{ screen: "exercise" }}
                component={ExercisePage}
            />
            <Route path="/badges" info={{ screen: "badges" }} component={Badges} />
            <Route path="/reference/:fn?" info={{ screen: "reference" }} component={Reference} />
            <Route path="/profile" info={{ screen: "profile" }} component={Profile} />
            <Route path="/sign-in" info={{ screen: "sign-in" }} component={SignIn} />
            <Route path="/billing" info={{ screen: "billing" }} component={BillingPage} />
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
