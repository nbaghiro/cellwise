# Neon Auth

Cellwise keeps accounts in Neon Auth. This file covers how the API talks to it, what to set up in
the Neon console and Google Cloud, how emails are sent, the environment variables for each
environment and how to check a project with the smoke script.

The code is written and unit-tested against a faked Neon server. It hasn't run against a real
Neon project yet, because none exists. Where this file says something about the Neon console that
I couldn't check myself, it says so.

## How it works

The browser only ever talks to the Cellwise API. The API's `NeonAuth` provider in
`apps/api/src/auth.ts` calls Neon Auth server to server through the official SDK
(`@neon/auth/server`, pinned to 0.8.2, the version Tondo uses). Neon's session token comes back as
a cookie on the SDK call, and the API stores it in its own `cellwise_session` cookie. Each later
request sends that token back to Neon to find out who is signed in, and the answer is cached in
memory for 30 seconds.

Every call to Neon carries `Origin: WEB_URL`, so Neon has to list the web app's origin as trusted.

| What the app does    | What the API asks Neon                                              |
| -------------------- | ------------------------------------------------------------------- |
| Sign up              | `sign-up/email`. Neon emails the code                               |
| Enter the code       | `email-otp/verify-email`, which must open a session                 |
| Sign in              | `sign-in/email`                                                     |
| Forgotten password   | `email-otp/send-verification-otp` with type `forget-password`       |
| New password         | `email-otp/reset-password`, then `sign-in/email`                    |
| Session check        | `get-session`                                                       |
| Rename               | `update-user`                                                       |
| Delete account       | `delete-user`, after the account's own rows are deleted            |
| Sign out             | `sign-out`                                                          |
| Continue with Google | `sign-in/social`, then `get-session` with Neon's verifier           |

Signing up again with an address that never entered its code sends a new code when the password
matches, and otherwise sends the person to sign in.

For Google, Neon answers `sign-in/social` with Google's address and a challenge cookie. The API
keeps the challenge in a short-lived `cellwise_google_challenge` cookie of its own, alongside the
state cookie it already used. Google returns to Neon, Neon returns to
`WEB_URL/api/v1/auth/google/callback` with a `neon_auth_session_verifier` parameter, and the API
swaps the verifier and the challenge for a session.

Public profile names come from the `neon_auth."user"` table that Neon Auth keeps in the project's
database. The SDK has no way to read another person's name without an admin session, so this is a
plain query, and it needs `DATABASE_URL` to point at the same Neon branch as the Auth URL.

When Neon is down or can't be reached, the API answers with an error instead of treating the
person as signed out, so a short outage doesn't end anyone's session.

### Without Neon

`CELLWISE_STAND_INS=1` replaces Neon with the in-memory stand-in: any email, the code `000000`, no
mail sent, and a stand-in page in place of Google's. Local work, the unit tests and CI use it.

Without the Neon settings or the stand-in, outside production, the API still runs and every
sign-in form says "Sign-in isn't set up yet." Production refuses to start without
`NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`.

## Set up Neon

Do this once per environment, on that environment's Neon branch. Each branch has its own users and
its own Auth URL.

1. Create the project at [console.neon.tech](https://console.neon.tech) in an AWS region near the
   Render region the API will run in. Tondo's notes say Neon Auth isn't available on Azure and
   doesn't work with IP Allow or Private Networking, so leave those off.
2. Make a branch for each environment: `production`, `staging` and `dev` (for local work against
   real Neon).
3. On each branch, open **Settings → Auth** and turn on Auth. Copy the **Auth URL**. That's
   `NEON_AUTH_BASE_URL` for the environment that uses this branch.
4. Turn on **email and password** sign-in.
5. Turn on **Verify at sign-up** and choose a **verification code**, not a link. The app's verify
   screen expects a six-digit code. Do this last on production, after email works (see
   [Emails](#emails)), because nobody can finish signing up until the codes arrive.
6. Make sure entering the code signs the person in. The API needs a session from
   `verify-email`; Better Auth only opens one when "sign in after verification" is on. I couldn't
   see whether the console shows this as a setting or always has it on. If it's off, entering a
   correct code fails with "Neon Auth verified the email but opened no session" in the API log,
   and the smoke script stops at that step.
7. Turn on **password reset**. The forgotten-password screen sends a code, so if the console asks
   for a reset method, choose a code.
8. Add the **trusted origins** (Neon may call them trusted domains):
    - `dev`: turn on **Allow Localhost**, which should cover `http://localhost:8142`. If it turns
      out to be port-specific, add `http://localhost:8142` as a trusted origin as well.
    - `staging`: the staging app's address, such as the Render URL of the staging web app.
    - `production`: the production app's address, such as `https://app.<domain>` once the domain
      is chosen. Turn off **Allow Localhost** on this branch before launch.
9. Set the application name to Cellwise. It appears in Neon's emails.
10. If the console has a switch for letting people **delete their own account**, turn it on.
    Tondo found that Neon refused `delete-user` on its project, and Better Auth asks for a fresh
    session to delete without a password, which a 30-day cookie often isn't. When Neon refuses,
    Cellwise still deletes the account's progress and settings, ends the Neon session, and deletes
    the user from `neon_auth."user"` through `DATABASE_URL`. If the database refuses that too, the
    API sends a `SignInKept` error to Sentry with the account id, and the user has to be removed
    by hand with `neonctl neon-auth user delete`. The smoke script tests `delete-user` on its own,
    without the fallback.

## Set up Google

A new Neon project signs in with Google using Neon's shared credentials, so Google works on `dev`
without any of this. The consent screen then shows Neon's name, which is fine for testing and not
for launch.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create or pick a
   project for Cellwise.
2. Set up the **OAuth consent screen**: app name Cellwise, a support email, the app's logo if you
   want one, and the production domain under authorised domains. Scopes: `openid`, `email` and
   `profile`. Publish it. While it's in Testing, only the test users listed there can sign in.
3. Create an **OAuth client ID** of type **Web application**.
4. Add one **authorised redirect URI** per Neon branch that should use these credentials. Neon
   handles Google's answer itself, so the URI is on Neon, not on Cellwise:
   `{NEON_AUTH_BASE_URL}/callback/google`. Neon's console shows the exact value next to the
   Google provider settings, and that value wins if it differs.
5. Leave **authorised JavaScript origins** empty. The browser never calls Google's APIs directly.
6. In Neon, on each branch, open **Settings → Auth → OAuth providers**, add Google and paste the
   client ID and secret.

No Cellwise address needs adding in Google. The callback on Cellwise
(`WEB_URL/api/v1/auth/google/callback`) only has to be under a trusted origin in Neon.

## Emails

Neon Auth sends the sign-up code and the password reset code. Cellwise sends no auth email itself.

- **Neon's sender** is the default. It works with no setup, which is enough for `dev` and
  staging. I couldn't confirm the exact From address, how much of the wording can be changed, or
  the sending limits, because I haven't seen a live project. Check them by signing up on `dev`.
- **A custom sender** is set in the same Auth settings as custom SMTP. Tondo sends through Resend
  this way: host `smtp.resend.com`, port 465, user `resend`, a Resend API key as the password, and
  its own address as From. Cellwise would need its domain verified in Resend first (DKIM, SPF and
  DMARC records), then an address such as `noreply@<domain>`. This is the better choice for
  production, so codes come from Cellwise's own domain.
- Tondo also has Neon post each code to a webhook so it can send its own designed email. Cellwise
  doesn't have that route. It could be added later, and needs nothing from the API code above.

## Environment variables

| Variable                  | Local (stand-in)     | Local (real Neon)      | Staging                 | Production                 |
| ------------------------- | -------------------- | ---------------------- | ----------------------- | -------------------------- |
| `CELLWISE_STAND_INS`      | `1`                  | unset                  | unset                   | unset (refused if `1`)     |
| `NEON_AUTH_BASE_URL`      | unset                | `dev` branch Auth URL  | `staging` Auth URL      | `production` Auth URL      |
| `NEON_AUTH_COOKIE_SECRET` | unset                | any 32+ characters     | generated, 32+          | generated, 32+             |
| `WEB_URL`                 | `localhost:8142`     | `localhost:8142`       | the staging app address | the production app address |
| `DATABASE_URL`            | Docker Postgres      | Docker Postgres        | `staging` branch        | `production` branch        |

- Set `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` together. The API refuses to start with
  only one of them, or with a secret shorter than 32 characters.
- Generate the secret with `openssl rand -base64 32`, or let Render generate it
  (`generateValue: true`, as Tondo's `render.yaml` does). It signs the SDK's session cache, so
  changing it costs nothing more than a few extra calls to Neon.
- With local real Neon, people live in Neon's `dev` branch while progress stays in Docker. Public
  profile names then show as missing, because the `neon_auth` tables are on Neon and not in
  Docker.
- Open the app at `localhost`, not `127.0.0.1`, so the origin Neon sees is the one it allows.

## Smoke test

`scripts/neon-smoke.ts` runs one account through a real Neon project with the same `NeonAuth`
provider the API uses: sign-up, the emailed code, sign-in, reading the session back, rename and
delete. It isn't part of CI, because it needs a real inbox.

```bash
NEON_AUTH_BASE_URL=https://ep-....neonauth....aws.neon.tech/neondb/auth \
    pnpm exec tsx scripts/neon-smoke.ts you+cellwise-smoke-1@example.com
```

It asks for the code from the email, then prints `ok` or `failed` for each step and the reason.
Use a new address each time (a `+` suffix works on most mailboxes), because the account is
deleted at the end, or left behind if a step fails.

- `NEON_AUTH_COOKIE_SECRET` is optional here. Without it the script makes one up.
- `NEON_SMOKE_ORIGIN` sets the origin sent to Neon. It defaults to `http://localhost:8142`, which
  needs Allow Localhost on the branch. Against staging or production, set it to that app's
  address.
- If the delete step says the account still signs in, Neon refused `delete-user`. See step 10 of
  [Set up Neon](#set-up-neon).

Google can't be scripted. Check it by hand once the app is deployed: Continue with Google on the
sign-in page should come back signed in, and cancelling on Google's page should come back to
sign-in with "Google sign-in was cancelled."
