import { plan } from "../state/plan";

// Product analytics, sent to PostHog only when VITE_POSTHOG_KEY is set, never under unit tests and
// never when the browser asks not to be tracked. Each event carries the exercise id, where there is
// one, and the plan; nothing about who the learner is. The id PostHog needs lives in memory for this
// page load only, so nothing is stored and no cookie is set.

type ExerciseEvent = "exercise_started" | "exercise_finished" | "unit_badge_earned";
type PlanEvent = "trial_started" | "checkout_started";

const env = import.meta.env;
const key = env.MODE === "test" ? undefined : (env["VITE_POSTHOG_KEY"] as string | undefined);
const host = (env["VITE_POSTHOG_HOST"] as string | undefined) ?? "https://us.i.posthog.com";
const visit = crypto.randomUUID();

function doNotTrack(): boolean {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    return nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

export function track(name: ExerciseEvent, exercise: string): void;
export function track(name: PlanEvent): void;
export function track(name: ExerciseEvent | PlanEvent, exercise?: string): void {
    if (!key || doNotTrack()) return;
    const properties = {
        ...(exercise ? { exercise } : {}),
        plan: plan() === "free" ? "free" : "pro",
        $process_person_profile: false,
    };
    // keepalive lets the event outlive a move to Checkout; text/plain avoids a preflight.
    fetch(`${host}/i/v0/e/`, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ api_key: key, event: name, distinct_id: visit, properties }),
    }).catch(() => undefined);
}
