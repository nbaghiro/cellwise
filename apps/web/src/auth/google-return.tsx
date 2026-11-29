// /auth/google: where the API sends the browser after Google. Once the session check answers it goes
// on to the return path; if nobody is signed in, back to sign-in with a message.
import { useNavigate } from "@solidjs/router";
import { createEffect } from "solid-js";
import { sessionKnown } from "../account/session";
import { account } from "../state";
import { AuthFrame } from "./frame";
import { useAuthPage } from "./page";
import { AUTH_PATHS, authHref } from "./return";

export function GoogleReturnPage() {
    const { returnTo } = useAuthPage();
    const navigate = useNavigate();
    createEffect(() => {
        if (!sessionKnown() || account()) return;
        const back = authHref(AUTH_PATHS.signIn, returnTo());
        navigate(`${back}${back.includes("?") ? "&" : "?"}google=failed`, { replace: true });
    });
    return (
        <AuthFrame screen="google" title="Signing you in">
            <h1>Signing you in</h1>
            <p class="au-lead" role="status" aria-busy="true">
                Finishing your Google sign-in. This takes a moment.
            </p>
            <div class="au-wait" aria-hidden="true">
                <span />
            </div>
        </AuthFrame>
    );
}
