import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, API-DB. Listed journeys that aren't written yet.

surface("API-DB", () => {
    test("API-DB-01 the API connects and every migration is applied", notWritten);
});
