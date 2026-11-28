import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-404. (build): runs in site-build.

surface("SITE-404", () => {
    test("SITE-404-01 an unknown page answers 404 with the nav, footer and links", notWritten);
});
