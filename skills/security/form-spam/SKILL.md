---
name: form-spam
description: Keep bots and spam out of public forms (contact, newsletter, sign-up, comments, reviews, checkout) with a honeypot, a time trap, server-side checks, rate limits and, when that isn't enough, Cloudflare Turnstile. Use when adding or reviewing a public form, or when a site gets spam submissions, fake sign-ups or card-testing orders.
---

# Keeping spam out of forms

Spam protection works in layers, cheapest and invisible first. Real people should never notice any of them. Every
check runs on the server: anything in the browser is a hint, never a defence.

## 1. Honeypot (always)

A field people never see, which naive bots fill in.

- Give it a name a bot wants to fill, like `website` or `company_url`, never `honeypot`.
- Hide it with a CSS class that moves it off-screen, not `type="hidden"` or an inline `display:none`. Bots skip both.
- Add `tabindex="-1"` and `autocomplete="off"`, and put `aria-hidden="true"` on its wrapper, so keyboards, screen
  readers and password managers leave it alone.
- On the server, if it has a value, answer exactly as if the submission succeeded and drop it. An error teaches the bot
  which field to skip.

## 2. Time trap (always)

People need a few seconds to fill a form, and bots post at once. Put the time the form was rendered in a hidden field,
signed with an HMAC from a server secret (see `add-setting`), so it can't be forged. Drop a submission that comes back
in under about 3 seconds, or with a missing or bad signature. Accept old ones (a tab left open overnight is normal):
show a "please send it again" message after a day rather than dropping it silently.

## 3. Server-side checks (always)

- Validate every field with a schema: types, lengths, formats, allowed values. Cap the total body size.
- Content rules for free text: too many links, or links in a field that shouldn't have any (a name) is spam.
- Email forms: the recipient is fixed in the code, never taken from the form. The visitor's address goes in
  `Reply-To` only after validation, with newlines rejected (they inject email headers). Don't send the visitor a
  copy of their message: that turns the form into a spam relay.
- Sign-up and password reset answer the same whether or not the account exists.

## 4. Rate limits (always on sign-up, login, reset and anything that sends email)

Limit per IP and per target (the email address, the account). Behind a proxy or Cloudflare, read the client IP from the
header that proxy sets, and trust it only from that proxy. Counters must live in a shared store (Redis, the database,
WordPress transients) once more than one process serves traffic. Answer with `429` and `Retry-After`.

- ASP.NET: `AddRateLimiter` with a partitioned fixed or sliding window, and `UseForwardedHeaders` with
  `KnownProxies` or `KnownNetworks` set.
- Next.js and Astro: in the route handler or server action, before any other work.
- Cloudflare in front: a rate limiting rule on the form's path is the cheapest layer of all.

## 5. Turnstile (when spam gets through the above)

Smarter bots run a real browser and pass the honeypot. Then add Cloudflare Turnstile; the `turnstile-spin` skill sets it
up. Its token is only worth anything once the server checks it with Siteverify. Prefer it to reCAPTCHA: it doesn't track
visitors with Google cookies, which matters for consent under GDPR.

## WordPress and WooCommerce

- Our own forms: a nonce (`wp_nonce_field`, `wp_verify_nonce`), the honeypot and time trap, `sanitize_*` on input,
  transients for the rate limit, and the same "pretend it worked" answer.
- Comments: if the site doesn't need them, turn them off (Settings → Discussion) rather than filtering them.
- WooCommerce card testing (many small failed orders): a rate limit on checkout and on adding payment methods, and the
  payment provider's own fraud rules. Turnstile on checkout as a last resort.
- A form plugin (Contact Form 7, WPForms and so on) has its own honeypot and Turnstile settings: use those rather than
  patching it.

## Checking it

Submit the form normally and make sure it arrives. Then fill the honeypot, submit at once, and repeat it past the rate
limit: each must be dropped without telling the sender why. Log how many submissions each layer drops, never their
content.
