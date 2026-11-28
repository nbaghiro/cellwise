import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, SITE-TRY. Listed journeys that aren't written yet.

surface("SITE-TRY", () => {
    test("SITE-TRY-09 an unfinished formula shows an error and doesn't pass", notWritten);
    test("SITE-TRY-10 a #NAME? formula or plain text is explained", notWritten);
    test("SITE-TRY-11 a reload starts the try-it fresh", notWritten);
});
