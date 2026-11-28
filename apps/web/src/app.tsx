import { Route, Router } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { BillingPage, UpgradeDialog } from "./billing";
import { devRoutes } from "./dev/routes";
import type { ScreenId } from "./screens";
import { NotFound } from "./screens/not-found";
import { Placeholder } from "./screens/placeholder";
import { Shell } from "./shell/shell";

const screen = (path: string, id: ScreenId) => (
    <Route path={path} info={{ screen: id }} component={() => <Placeholder screen={id} />} />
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
            {screen("/", "library")}
            {screen("/course/:course", "course")}
            {screen("/unit/:unit", "unit")}
            {screen("/exercise/:unit/:exercise", "exercise")}
            {screen("/badges", "badges")}
            {screen("/reference/:fn?", "reference")}
            {screen("/profile", "profile")}
            {screen("/sign-in", "sign-in")}
            <Route path="/billing" info={{ screen: "billing" }} component={BillingPage} />
            {screen("/u/:handle", "public-profile")}
            {devRoutes()}
            <Route path="*" info={{ screen: "not-found" }} component={NotFound} />
        </Router>
    );
}
