// The parts of the Sentry SDK the app uses, loaded as one chunk only when error tracking is on.
// Importing them by name keeps Replay, Feedback and tracing out of that chunk.
export { captureException, init, withScope } from "@sentry/browser";
