import { Route, Router, useCurrentMatches } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { lazy, Match, Switch } from "solid-js";
import { AccountWatch } from "./account/shell-parts";
import { ForgotPage } from "./auth/forgot";
import { Gate } from "./auth/gate";
import { GoogleReturnPage } from "./auth/google-return";
import { AUTH_PATHS } from "./auth/return";
import { SignInPage } from "./auth/sign-in";
import { SignUpPage } from "./auth/sign-up";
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

/**
 * Where a route sits. auth: the full-screen auth pages. public: the public profile, for anyone.
 * harness: the dev harness, in the shell without an account. Everything else is the app, behind
 * the sign-in gate.
 */
type Area = "auth" | "public" | "harness" | "app";

function Root(props: RouteSectionProps) {
    const matches = useCurrentMatches();
    const area = (): Area => {
        const info: unknown = matches().at(-1)?.route.info;
        return (info as { area?: Area } | undefined)?.area ?? "app";
    };
    return (
        <>
            <AccountWatch />
            <Switch>
                <Match when={area() === "auth" || area() === "public"}>{props.children}</Match>
                <Match when={area() === "harness"}>
                    <Shell {...props} />
                </Match>
                <Match when={area() === "app"}>
                    <Gate>
                        <Shell {...props} />
                        <UpgradeDialog />
                    </Gate>
                </Match>
            </Switch>
        </>
    );
}

const AUTH = { area: "auth" } as const;

export function App() {
    return (
        <Router root={Root}>
            <Route path={AUTH_PATHS.signIn} info={AUTH} component={SignInPage} />
            <Route path={AUTH_PATHS.signUp} info={AUTH} component={SignUpPage} />
            <Route path={AUTH_PATHS.forgot} info={AUTH} component={ForgotPage} />
            <Route path={AUTH_PATHS.google} info={AUTH} component={GoogleReturnPage} />
            <Route path="/u/:handle" info={{ area: "public" }} component={PublicProfile} />
            {devRoutes()}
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
            <Route path="/billing" info={{ screen: "billing" }} component={BillingPage} />
            <Route path="*" info={{ screen: "not-found" }} component={NotFound} />
        </Router>
    );
}
