import { SCREENS } from "../screens";
import type { ScreenId } from "../screens";

/** Stands in for a screen that isn't built yet: its heading and one line. */
export function Placeholder(props: { screen: ScreenId }) {
    return (
        <div class="page">
            <h1>{SCREENS[props.screen].label}</h1>
            <p class="muted">This screen isn't built yet.</p>
        </div>
    );
}
