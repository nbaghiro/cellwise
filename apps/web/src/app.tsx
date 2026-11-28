import { markParts } from "@cellwise/brand";
import { Svg } from "./ui/svg";

export function App() {
    return (
        <main>
            <h1>
                <Svg parts={markParts()} /> Cellwise
            </h1>
        </main>
    );
}
