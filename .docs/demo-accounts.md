# Demo accounts

Seven accounts with known passwords, one for each stage a learner can be at. They're for testing
the app at a given stage and for showing Cellwise to people. Nothing in the app, the API or the
database knows about them: they're ordinary accounts, created through the normal sign-up, and the
only thing that sets them apart is that we know their passwords.

`scripts/demo-accounts.ts` lists them and builds each one's history from the real catalogue.
`pnpm demo:seed` creates them and writes that history. The sign-in page can list them behind
Cmd+Shift+D (Ctrl+Shift+D on Windows) when the web app is built with `VITE_DEMO_ACCOUNTS`.

## The stages

Every date is counted back from the moment the seed runs, so "trial started 5 days ago" is true on
the day you seed. Running the seed again moves the history to the new day.

| Stage | Email | Name | What signing in shows |
| ----- | ----- | ---- | --------------------- |
| New | `demo+new@cellwise.app` | Noah Bennett | Signed up today on Free with nothing done: no badges, and Continue suggests a first exercise. |
| Getting started | `demo+starter@cellwise.app` | Lena Fischer | Two weeks in on Free: 13 exercises of the Excel starter course done (10 in Grid basics, 3 in Formatting), two in Continue, Pro exercises locked and the trial still on offer. |
| On a trial | `demo+trial@cellwise.app` | Ravi Menon | Trial started 5 days ago, 9 days left: 25 done across Formulas, Everyday functions and Lookups, three in Continue and the trial banner showing. |
| Trial ended | `demo+trial-ended@cellwise.app` | Chloe Martin | Trial started 20 days ago and ended without paying: back on Free, so the Pro exercises it finished open read-only, while all 34 badges stay, including the Grid basics and Tables unit badges. |
| Pro, midway | `demo+pro@cellwise.app` | Amara Osei | Pro for about four months: 90 done, six whole units, the Excel starter course badge and a public profile at `/u/amara-osei`. |
| Pro, nearly everything | `demo+pro-nearly-all@cellwise.app` | Kenji Watanabe | Pro on a yearly plan with the Windows keyboard: 170 done, 13 of 15 unit badges, 4 of 5 course badges and a public profile at `/u/kenji-watanabe`. |
| Lapsed | `demo+lapsed@cellwise.app` | Sofia Lindqvist | Was Pro until 10 days ago and is back on Free: 40 done and kept, the Excel starter course badge, and the two Pro exercises left open now locked, so Continue suggests a free one. |

Finishes are spread over the account's weeks or months in sittings of a few exercises, each about
as long as the exercise's listed minutes. Pro exercises are only ever finished while the trial or
Pro was running. `scripts/demo-accounts.test.ts` checks that every id is in the catalogue, the
counts and badges above, and that the dates are in order.

Pro accounts have `pro_until` set and no Stripe customer, so the billing page shows the plan but
offers no Manage billing. The `@cellwise.app` addresses need to be on a domain we control, because
Neon Auth emails each one a sign-up code when the account is first created.

## Seeding

`pnpm demo:seed` signs each account up through the API's own routes (`/api/v1/auth/sign-up`, then
the code, or sign-in when the account already exists), then writes its row (`trial_started_at`,
`pro_until`, `handle`, `keyboard`, `created_at`) and its progress straight into Postgres with their
real dates. Progress goes in directly because the API refuses times more than 30 days back, as it
should. Running it again puts the accounts back to their history and touches no other account. If
another account already holds a demo handle, the demo account is left without one and the seed
says so.

`pnpm demo:seed trial pro` seeds only those stages. At the end it prints the
`VITE_DEMO_ACCOUNTS` value for the picker.

| Variable | What it does |
| -------- | ------------ |
| `CELLWISE_API_URL` | The API to sign up through. Defaults to `http://127.0.0.1:$PORT`, the local one |
| `DATABASE_URL` | The database behind that API |
| `DEMO_ACCOUNT_PASSWORD` | The accounts' password, at least 8 characters. Never committed |
| `CELLWISE_STAND_INS` | `1`: the API runs the stand-in, so the code is `000000` |
| `NEON_AUTH_BASE_URL` | Set: the API runs Neon Auth, so the seed asks for each emailed code |

### Locally

```bash
pnpm services:up && pnpm db:migrate
pnpm dev                                    # with CELLWISE_STAND_INS=1 in .env
CELLWISE_STAND_INS=1 pnpm demo:seed
```

With stand-ins the password defaults to `cellwise-demo`. The stand-in keeps its users in memory,
so set `CELLWISE_STAND_IN_AUTH_FILE=.cellwise/stand-in-auth.json` in `.env` to keep them across
API restarts; it's relative to `apps/api` and gitignored. Without it, seed again after each restart
(the seed then creates new accounts, and the rows of the old ones stay behind, unreachable). The
e2e suite and CI never set the file, so their users stay in memory.

### Staging and production

Run it from your machine against the deployed API and its Neon branch:

```bash
CELLWISE_API_URL=https://<api address> \
DATABASE_URL=<the branch's connection string> \
NEON_AUTH_BASE_URL=<the branch's Auth URL> \
DEMO_ACCOUNT_PASSWORD=<a password from the password manager> \
    pnpm demo:seed
```

The first run asks for the code Neon emails to each address, so the `demo+` addresses must reach
an inbox you can read. Leave a code empty to skip that account. Later runs find the accounts,
sign in with the password and only reset their history, so no codes are needed. An account that
exists with a different password is skipped.

## The picker

On the auth pages, Cmd+Shift+D (Ctrl+Shift+D on Windows) opens a list of accounts. Choosing one
fills the email and password into the normal sign-in form and moves focus to Sign in; pressing it
runs the regular sign-in. On sign-up or the password reset page, choosing one goes to sign-in with
the form filled.

The list comes from `VITE_DEMO_ACCOUNTS` at build time, a JSON list of
`{ label, email, password }`, read from the environment or the repo's `.env`. When it's unset the
shortcut does nothing, and neither the picker nor any list is in the build. When it's set, the
list and the picker are a separate script that loads on the first press.

## The trade-off

Anything in `VITE_DEMO_ACCOUNTS` is readable in the shipped JavaScript. On a site where it's set,
these accounts are effectively public: anyone could sign in as them, change their name or handle,
start using them as their own, or delete them. That's fine locally and on staging. On production the
recommendation is to leave it unset and share the credentials directly when showing Cellwise,
unless the convenience is judged worth that exposure. Either way, `pnpm demo:seed` puts the
accounts back, and recreates any that were deleted (on Neon, after asking for a new code).
