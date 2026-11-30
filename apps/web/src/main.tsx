import "@cellwise/brand/fonts.css";
import "@cellwise/brand/tokens.css";
import "./styles/base.css";
import { render } from "solid-js/web";
import { App } from "./app";
import { initSentry } from "./lib/sentry";
import { canonicalPath } from "./screens";
import { setPlanGate } from "./state";
import { dropLegacyProgress } from "./state/storage";

initSentry();

// Free covers the starter course and each unit's first exercise; Pro and the trial open the rest.
setPlanGate(true);
dropLegacyProgress();

const canonical = canonicalPath(location.pathname);
if (canonical !== location.pathname)
    history.replaceState(history.state, "", canonical + location.search + location.hash);

const root = document.getElementById("root");
if (root) render(() => <App />, root);
