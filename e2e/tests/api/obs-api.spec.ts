import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, OBS-API. Listed journeys that aren't written yet.

surface("OBS-API", () => {
    test("OBS-API-01 an API error reaches the Sentry stand-in with its request id", notWritten);
    test("OBS-API-02 API error events carry no personal data", notWritten);
});
