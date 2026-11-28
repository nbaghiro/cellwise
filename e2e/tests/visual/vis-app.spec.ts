import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, VIS-APP. Listed journeys that aren't written yet.

surface("VIS-APP", () => {
    test("VIS-APP-01 the main screens match their baselines", notWritten);
    test("VIS-APP-02 an exercise in layout B matches its baseline", notWritten);
    test("VIS-APP-03 the completion moment matches its baseline", notWritten);
    test("VIS-APP-04 the fresh library and badges match their baselines", notWritten);
});
