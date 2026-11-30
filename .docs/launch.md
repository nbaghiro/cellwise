# Launch checklist

Everything between today's code and Cellwise being open to the public, in the order it can be
done. How each piece is set up is in [deploy.md](deploy.md); this file is the list to tick. The
product checks themselves are the tickets in [launch-qa.md](launch-qa.md), which reach Done only
once they pass on production.

Steps marked **Naib** need your accounts or a decision. Steps marked **Claude** can run from the
terminal once those exist.

## 1. Decisions (Naib)

- [ ] The domain. The blueprints assume `cellwise.app` for the site, `app.cellwise.app` for the
      app and `api.cellwise.app` for the API (the site's footer already uses
      `hello@cellwise.app`). Another domain means changing both blueprints and this file.
- [ ] The launch date, and whether the launch catalogue is complete for it (`catalog-review.md`).
- [ ] Render plans: the API on Starter is enough to start, and both static sites are free.
      Pre-deploy commands need a paid instance, which Starter is.
- [ ] Neon plan: Launch, for a 7-day restore window and scale to zero off in production.

## 2. Accounts and keys (Naib)

- [ ] **Domain** registered, with DNS somewhere you can add CNAME and A records.
- [ ] **GitHub**: the repository pushed, and Render's GitHub app given access to it.
- [ ] **Render**: a workspace for Cellwise.
- [ ] **Neon**: the `cellwise` project in AWS us-east-2 with the `production`, `staging` and `dev`
      branches, Auth on for each, and each branch's direct connection string and Auth URL.
- [ ] **Google Cloud**: an OAuth client (Web application) with one redirect URI per Neon branch,
      and a published consent screen named Cellwise.
- [ ] **Stripe** (GalleoApp, Inc.), in test mode and then live: the Cellwise Pro product with the
      prices `cellwise_pro_monthly` ($12 a month) and `cellwise_pro_yearly` ($108 a year), the
      customer portal configured, a webhook endpoint per environment, and a restricted key per
      environment.
- [ ] **Sentry**: the projects `cellwise-api` and `cellwise-web`, their DSNs, and an auth token
      for source maps.
- [ ] **PostHog**: a US project with "Discard client IP data" on, and its project key.
- [ ] **Email**: a mailbox that receives `hello@cellwise.app`.

## 3. Staging (Naib, with Claude)

- [ ] Blueprint from `render.staging.yaml`, with the staging secrets entered.
- [ ] Neon trusted domain `https://cellwise-staging-web.onrender.com` on the `staging` branch.
- [ ] Stripe test webhook at `https://cellwise-staging-api.onrender.com/api/v1/billing/webhook`.
- [ ] Every item under "To confirm on staging" in `deploy.md` checked: the `/api/*` rewrite with
      POST bodies and cookies, the visitor's address in the rate limiter, clean URLs and the 404
      page on the site.
- [ ] **Blocks launch:** the two-network check in `deploy.md`. Sign-ins over Wi-Fi and over
      mobile data log two different `counted` addresses, `TRUSTED_PROXY_HOPS` is set to match in
      both blueprints, and `CELLWISE_LOG_CLIENT_IP` is removed from staging.
- [ ] Deleting an account removes its row from `neon_auth."user"`, with no `SignInKept` error in
      Sentry.
- [ ] `/health` through the app answers `{"ok":true,"db":"up"}`.
- [ ] Headers on the app, the site and the API match `deploy.md`, and the browser console shows no
      content security policy reports on the site, the auth pages, the library and an exercise.
- [ ] A test error from the API and from the app arrives in Sentry under `staging`.
- [ ] The e2e suite against the staging addresses.

## 4. A full play-through on staging (Naib, with Claude)

- [ ] On a new account: site → Start for free → sign up with email → verify → library.
- [ ] Sign out and sign in with Google.
- [ ] Every exercise in the launch catalogue finished from the app, with its badge and postmark
      date. Free exercises on a free account; the rest on a trial or Pro account.
- [ ] The try-it exercise on the site, then Keep going through sign-up to the same exercise.
- [ ] Trial from a plan button on the site, then Checkout monthly and yearly with Stripe's test
      cards, the plan turning Pro after the webhook, the portal, and a cancel that ends at the
      period's end.
- [ ] Progress made offline arriving once back online, and on a second device.
- [ ] Settings: keyboard, handle and public profile, and deleting the account (which cancels its
      subscription).
- [ ] The same journeys on a phone and in Safari.

## 5. Legal (Naib)

- [ ] The privacy policy, terms and cookie page reviewed by someone qualified, for the countries
      Cellwise sells in. They need to name the processors in use: Render, Neon, Stripe, Sentry,
      Google (sign-in) and the analytics provider.
- [ ] Before `VITE_POSTHOG_KEY`, `VITE_SENTRY_DSN` or `SENTRY_DSN` is set in production, the privacy
      page names PostHog and Sentry and says error reports carry the account id. It does today;
      check it again if the provider or what's sent changes.
- [ ] Stripe's tax settings decided (Stripe Tax registrations), and the prices shown on the site
      matching what Checkout charges.
- [ ] Refund and cancellation wording in the terms matching the portal's settings.

## 6. Production (Naib, with Claude)

- [ ] Blueprint from `render.yaml`, with the production secrets and the live Stripe keys.
- [ ] Custom domains on the three services and the DNS records Render shows; certificates issued.
- [ ] Neon `production` branch: trusted domain `https://app.cellwise.app`, Allow Localhost off,
      restore window 7 days, scale to zero off.
- [ ] Stripe live webhook at `https://api.cellwise.app/api/v1/billing/webhook`.
- [ ] Google OAuth redirect URI for the `production` branch.
- [ ] Deploy the commit that passed on staging: the API first, then the web app and the site.
- [ ] Staging's checks repeated on production with a throwaway account, including one real
      purchase that you refund afterwards. Delete the account.
- [ ] An uptime check on `https://api.cellwise.app/health` and `https://app.cellwise.app/health`
      every minute, alerting by email.

## 7. Opening it up (Naib)

- [ ] `SITE_INDEXABLE` is `"true"` only in `render.yaml`. After the production site's deploy,
      `https://cellwise.app/robots.txt` allows crawling and lists the sitemap, and pages carry no
      `noindex`. Staging's `robots.txt` still disallows everything.
- [ ] The sitemap submitted in Google Search Console.
- [ ] HSTS preload considered once every subdomain has served HTTPS for a while. It's hard to
      undo, so the header doesn't ask for it yet.
- [ ] The launch QA tickets moved to In production and run there.
