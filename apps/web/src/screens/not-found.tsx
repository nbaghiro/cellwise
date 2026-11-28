import { A } from "@solidjs/router";
import { NOTFOUND } from "../testids";

export function NotFound() {
    return (
        <div class="page" data-testid={NOTFOUND.root}>
            <h1 data-testid={NOTFOUND.heading}>This page doesn't exist</h1>
            <p class="muted">There's nothing at this address. The library has every exercise.</p>
            <p>
                <A href="/" data-testid={NOTFOUND.home}>
                    Go to the library
                </A>
            </p>
        </div>
    );
}
