// Runs one account through a real Neon Auth project: sign-up, the emailed code, sign-in, the
// session and delete, through the same provider the API uses. Not part of CI. See .docs/neon-auth.md.
//
//   NEON_AUTH_BASE_URL=https://... NEON_AUTH_COOKIE_SECRET=... \
//       pnpm exec tsx scripts/neon-smoke.ts you+smoke@example.com
//
// NEON_SMOKE_ORIGIN sets the Origin sent to Neon, which must be a trusted origin there; it defaults
// to the local web app. The account is deleted at the end, so use a throwaway address.

import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { NeonAuth } from "../apps/api/src/auth";
import type { Signed } from "../apps/api/src/auth";
import type { LogEntry } from "../apps/api/src/log";

const say = (line: string) => process.stdout.write(`${line}\n`);

function fail(line: string): never {
    process.stderr.write(`${line}\n`);
    process.exit(1);
}

const baseUrl = process.env["NEON_AUTH_BASE_URL"]?.replace(/\/+$/, "");
const cookieSecret = process.env["NEON_AUTH_COOKIE_SECRET"] ?? randomBytes(32).toString("base64");
const origin = process.env["NEON_SMOKE_ORIGIN"] ?? "http://localhost:8142";
const email = process.argv[2];

if (!baseUrl) fail("Set NEON_AUTH_BASE_URL to the Auth URL from the Neon console.");
if (!email?.includes("@"))
    fail("Pass a throwaway email address: tsx scripts/neon-smoke.ts <email>");

const auth = new NeonAuth({
    baseUrl,
    cookieSecret,
    origin,
    secure: origin.startsWith("https:"),
    names: () => Promise.resolve(null),
    // Leaves Neon's own delete-user as the only way out, so the delete step tests it alone.
    forget: () => Promise.reject(new Error("The smoke test doesn't delete from neon_auth.")),
    log: (entry: LogEntry) => {
        process.stderr.write(`${JSON.stringify(entry)}\n`);
    },
});

const password = `smoke-${randomBytes(9).toString("base64url")}`;
const name = "Cellwise smoke test";

const step = async <T>(label: string, run: () => Promise<T>): Promise<T> => {
    process.stdout.write(`${label}... `);
    try {
        const result = await run();
        say("ok");
        return result;
    } catch (err) {
        say("failed");
        return fail(err instanceof Error ? err.message : String(err));
    }
};

const expectSigned = (signed: Signed | null, what: string): Signed => {
    if (!signed) throw new Error(`${what} gave no session.`);
    if (signed.identity.email !== email.toLowerCase())
        throw new Error(`${what} signed in ${signed.identity.email}, not ${email}.`);
    return signed;
};

const next = await step(`Sign up ${email}`, () => auth.signUp({ email, password, name }));
if (next !== "code") fail("That email already has an account. Use a new throwaway address.");

const prompt = createInterface({ input: process.stdin, output: process.stdout });
const code = (await prompt.question("Code from the email: ")).trim();
prompt.close();

const verified = await step("Check the code", async () =>
    expectSigned(await auth.verify(email, code), "The code"),
);
say(`  Neon user ${verified.identity.id}, name "${verified.identity.name}"`);

const signed = await step("Sign in with the password", async () =>
    expectSigned(await auth.signIn(email, password), "Sign-in"),
);

await step("Read the session back", async () => {
    const identity = await auth.session(signed.token);
    if (identity?.id !== verified.identity.id) throw new Error("The session didn't match.");
});

await step("Rename", () => auth.rename(signed, `${name} (renamed)`));

await step("Delete the account", async () => {
    if (!(await auth.remove(signed)))
        throw new Error("Neon refused delete-user. See step 10 in .docs/neon-auth.md.");
    const again = await auth.signIn(email, password);
    if (again) throw new Error("The account still signs in. Turn on user deletion in Neon.");
});

say("Neon Auth works end to end.");
