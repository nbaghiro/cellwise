import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, ACCT-SIGNIN. Listed journeys that aren't written yet.

surface("ACCT-SIGNIN", () => {
    test("ACCT-SIGNIN-05 the signed-in menu header shows the name and initials", notWritten);
});
