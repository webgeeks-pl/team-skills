---
name: privacy-gdpr
description: Build sites and apps that respect GDPR (RODO in Poland) from the code side - cookie consent that blocks trackers until a visitor agrees, analytics, embeds and fonts that don't leak visitor data, forms that collect only what they need with the right notice, data retention and deletion, processors outside the EU, and keeping customer data off laptops and staging. Use when adding analytics, tracking, a cookie banner, embeds, a form, newsletter, account or checkout, a third-party service that receives visitor data, or when copying a production database.
---

# Privacy and GDPR in the code

The client is responsible for their privacy policy and its wording, with their lawyer. Our job is that the site does
what that policy says, and that nothing leaks visitor data behind its back. When something here needs a legal
decision, say so and ask the user; don't invent policy text.

## Cookies and trackers: nothing before consent

In the EU (in Poland, under the Electronic Communications Law and GDPR), anything not strictly necessary for what the
visitor asked for needs consent first: analytics, ad pixels, heatmaps, chat widgets that track, A/B tools.

- The banner blocks those scripts until the visitor agrees. A banner that only informs while Google Analytics already
  runs is the most common violation. Check it: open the site in a private window, look at the Network tab and the
  cookies before clicking anything.
- "Reject" is as easy as "Accept": same level, same prominence. No pre-ticked boxes. Withdrawing consent is as easy as
  giving it (a link in the footer reopens the settings).
- Google tags: use Consent Mode v2 with everything denied by default, and update it from the banner's choice.
- Strictly necessary needs no consent: the session, the cart, CSRF tokens, remembering the consent choice itself.
- WordPress: a consent plugin the client picked, with scripts registered through it, never pasted into the theme.

## Things that leak visitor data without a cookie

Every request to another company's server sends the visitor's IP address, which is personal data.

- Fonts: self-host them (Astro and Next.js font tools do; in WordPress, bundle them in the theme). Loading Google Fonts
  from Google has been ruled a GDPR violation in Germany.
- Embeds (YouTube, Google Maps, social posts): a click-to-load placeholder, so nothing loads until the visitor asks.
- CDNs for scripts and styles: bundle them instead.
- Spam protection: prefer Cloudflare Turnstile to reCAPTCHA (see `form-spam`).

## Forms, accounts and checkout

- Collect only what the purpose needs. A phone number "just in case" is a liability.
- Next to the form, a short notice: who processes the data, why, and a link to the privacy policy.
- Consent for marketing (newsletter, emails with offers) is a separate, unticked checkbox, never a condition of buying
  or contacting. Newsletters use double opt-in, and every email has a working unsubscribe.
- Record what someone consented to and when, so it can be proven.

## Keeping, exporting and deleting

- People can ask for a copy of their data and for its deletion. WordPress has both (Tools → Export Personal Data,
  Erase Personal Data); our own plugins register exporters and erasers for the data they store
  (`wp_privacy_personal_data_exporters`, `wp_privacy_personal_data_erasers`). Apps of our own need the same, as an
  admin action at least.
- Retention: decide how long each kind of data is kept and delete it after. WooCommerce has settings for it
  (Settings → Accounts & Privacy). Orders are kept as long as accounting law requires; the client decides how long.
- Logs: no passwords, tokens, full card numbers or message contents. IP addresses in logs are personal data: keep logs
  for a limited time.

## Other companies that receive the data

Every service that gets visitor or customer data (email sending, analytics, hosting, payment, CRM, error tracking) is
a processor. The client needs a data processing agreement with it (in Polish, "umowa powierzenia") and to list it in
the privacy policy. For services outside the EEA, check they rely on the EU-US Data Privacy Framework or another legal
basis; prefer EU regions where a service offers them. Tell the user whenever new code sends personal data somewhere new.

Error tracking and session replay (Sentry, Hotjar and the like) capture what's on screen: mask form fields and personal
data in their settings.

## Production data stays in production

Never copy a production database with customer data to a laptop or to staging as it is. Anonymize it first (names,
emails, addresses, phone numbers, IPs, order notes), or use generated test data. Access to production data goes to the
people who need it, with their own accounts (in WordPress, a Shop manager rather than an administrator).

## If data leaks

A personal data breach has to be reported to the supervisory authority (UODO in Poland) within 72 hours of finding
out. If you find one (an exposed database, a leaked key with access to customer data, a public backup), tell the user
at once, so the client can decide.
