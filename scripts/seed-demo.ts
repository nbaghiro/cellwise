// pnpm demo:seed: creates the accounts in scripts/demo-accounts.ts through the API's ordinary
// sign-up, then writes each one's history into its row and progress in Postgres. Running it again
// puts those accounts back to their history and touches no other account. See .docs/demo-accounts.md.
//
//   pnpm demo:seed                     every account
//   pnpm demo:seed trial pro           only these stages
//
// CELLWISE_API_URL is the API to sign up through (the local one by default) and DATABASE_URL the
// database behind it. With CELLWISE_STAND_INS=1 the code is the stand-in's 000000; with
// NEON_AUTH_BASE_URL set, Neon emails a code to each new address and the script asks for it.
// Progress goes straight into the database because the API rightly refuses times more than 30 days
// back.

import { createInterface } from "node:readline/promises";
import { createDb, handleHolder, replaceAccount } from "../packages/db/src/index";
import { DEMO_ACCOUNTS, demoHistory, pickerList, STAND_IN_PASSWORD } from "./demo-accounts";
import type { DemoAccount } from "./demo-accounts";

const say = (line: string) => process.stdout.write(`${line}\n`);

function fail(line: string): never {
    process.stderr.write(`${line}\n`);
    process.exit(1);
}

const env = (key: string) => {
    const value = process.env[key]?.trim();
    return value === "" ? undefined : value;
};

const standIns = env("CELLWISE_STAND_INS") === "1";
const neon = env("NEON_AUTH_BASE_URL") !== undefined;
if (!standIns && !neon)
    fail("Set CELLWISE_STAND_INS=1 for the local stand-in, or NEON_AUTH_BASE_URL for Neon Auth.");
const password = env("DEMO_ACCOUNT_PASSWORD") ?? (standIns && !neon ? STAND_IN_PASSWORD : null);
if (!password) fail("Set DEMO_ACCOUNT_PASSWORD. Only the local stand-in has a default.");
if (password.length < 8) fail("DEMO_ACCOUNT_PASSWORD needs at least 8 characters.");

const api = (env("CELLWISE_API_URL") ?? `http://127.0.0.1:${env("PORT") ?? "8143"}`).replace(
    /\/+$/,
    "",
);

const stages = process.argv.slice(2);
const unknown = stages.filter((s) => !DEMO_ACCOUNTS.some((a) => a.stage === s));
if (unknown.length > 0)
    fail(`No stage ${unknown.join(", ")}. Stages: ${DEMO_ACCOUNTS.map((a) => a.stage).join(", ")}`);
const chosen = DEMO_ACCOUNTS.filter((a) => stages.length === 0 || stages.includes(a.stage));

interface Answer {
    status: number;
    body: Record<string, unknown>;
    cookie: string | null;
}

async function post(path: string, body: unknown, cookie?: string): Promise<Answer> {
    let res: Response;
    try {
        res = await fetch(`${api}/api/v1${path}`, {
            method: path === "/me" ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
            body: JSON.stringify(body),
        });
    } catch {
        return fail(`Couldn't reach the API at ${api}. Start it, or set CELLWISE_API_URL.`);
    }
    const text = await res.text();
    const parsed: unknown = text ? JSON.parse(text) : {};
    const session = res.headers.getSetCookie().find((c) => c.startsWith("cellwise_session="));
    return {
        status: res.status,
        body: typeof parsed === "object" && parsed !== null ? (parsed as Answer["body"]) : {},
        cookie: session ? (session.split(";")[0] ?? null) : null,
    };
}

const prompt = neon ? createInterface({ input: process.stdin, output: process.stdout }) : null;

async function codeFor(email: string): Promise<string | null> {
    if (!prompt) return "000000";
    const code = (await prompt.question(`Code emailed to ${email} (empty skips it): `)).trim();
    return code || null;
}

const userOf = (answer: Answer) => {
    const user = answer.body["user"];
    if (typeof user !== "object" || user === null) return null;
    const { id, name } = user as Record<string, unknown>;
    return typeof id === "string" ? { id, name: typeof name === "string" ? name : "" } : null;
};

/** Signs the account up, or in when it already exists, and returns its id and session. */
async function signUp(account: DemoAccount): Promise<{ id: string; cookie: string } | null> {
    const { email, name } = account;
    const started = await post("/auth/sign-up", { email, password, name });
    if (started.status !== 202) {
        say(`  ${email}: sign-up answered ${String(started.status)}, skipped`);
        return null;
    }
    let signed: Answer;
    if (started.body["next"] === "sign-in") {
        signed = await post("/auth/sign-in", { email, password });
        if (signed.status === 401) {
            say(`  ${email}: exists with another password, skipped`);
            return null;
        }
    } else {
        const code = await codeFor(email);
        if (!code) {
            say(`  ${email}: no code, skipped`);
            return null;
        }
        signed = await post("/auth/verify", { email, code });
    }
    const user = userOf(signed);
    if (signed.status !== 200 || !user || !signed.cookie) {
        say(`  ${email}: signing in answered ${String(signed.status)}, skipped`);
        return null;
    }
    if (user.name !== name) await post("/me", { name }, signed.cookie);
    return { id: user.id, cookie: signed.cookie };
}

const { db, close } = createDb();
const now = new Date();
const seeded: DemoAccount[] = [];
try {
    say(`Seeding through ${api}${neon ? " (Neon Auth)" : " (stand-in auth)"}`);
    for (const account of chosen) {
        const signed = await signUp(account);
        if (!signed) continue;
        let handle = account.handle;
        if (handle && (await handleHolder(db, handle, signed.id))) {
            say(`  ${account.email}: another account has the handle ${handle}, so it has none`);
            handle = null;
        }
        const history = demoHistory(account, now);
        await replaceAccount(db, signed.id, {
            handle,
            keyboard: account.keyboard,
            trialStartedAt: history.trialStartedAt,
            proUntil: history.proUntil,
            stripeCustomerId: null,
            createdAt: history.createdAt,
            progress: history.progress,
        });
        const finished = history.progress.filter((p) => p.finishedAt).length;
        say(`  ${account.label}: ${account.email}, ${String(finished)} done`);
        seeded.push(account);
    }
} finally {
    prompt?.close();
    await close();
}

const given = env("DEMO_ACCOUNT_PASSWORD") ? "the one in DEMO_ACCOUNT_PASSWORD" : STAND_IN_PASSWORD;
say(`\nSeeded ${String(seeded.length)} of ${String(chosen.length)}. The password is ${given}.`);
say(
    "\nFor the sign-in picker (Cmd+Shift+D), set this in .env, or in the web app's build settings:",
);
say(`VITE_DEMO_ACCOUNTS='${pickerList(password)}'`);
