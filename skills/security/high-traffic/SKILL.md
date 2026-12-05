---
name: high-traffic
description: Write code that stays up when traffic spikes or someone floods it, and that never floods anything itself. Covers bounded work per request, timeouts and retries, caching and stampedes, slow queries, background work, rate limits, and frontends that don't hammer their API. Use when building or reviewing an endpoint, a page that reads data, a call to another service, a search, an export or a list, before a launch or sale, or when a site gets slow or falls over under load.
---

# Staying up under heavy traffic

Most outages under load aren't clever attacks. One request does unbounded work, or a slow dependency ties up every
worker, or the cache expires and everything hits the database at once. Check each of these.

## Every request does bounded work

- Every list is paginated, with a maximum page size enforced on the server. No endpoint returns "all" of anything.
- Cap request body and upload sizes, the length of search terms, and anything that multiplies work (the number of IDs in
  one request, the depth of a filter, a date range).
- Exports, reports and imports run in the background (see below) and are rate limited.
- Search: a minimum length, a debounced frontend, and an index, never `LIKE '%term%'` on a big table.

## The database

- No queries in a loop (N+1): load related data in one query. EF Core: `Include` or a projection with `Select`, and
  `AsNoTracking` for reads.
- An index on every column a public page filters or sorts by. Look at the query plan of anything new on a big table.
- WordPress: no `meta_query` or `posts_per_page => -1` on public pages without a cache; use `no_found_rows` when nothing
  is paginated.
- One connection pool per process. On serverless, mind the database's connection limit, or put a pooler in front.

## Calls to other services

- A timeout on every outgoing call. Without one, a slow dependency holds every worker until the site stops answering.
  `fetch(url, { signal: AbortSignal.timeout(5000) })`; .NET: `IHttpClientFactory`, never `new HttpClient()` per request.
- Retries: a few, with exponential backoff and jitter, only on timeouts, 5xx and 429 (honouring `Retry-After`), never
  on other 4xx. Retrying instantly multiplies an outage.
- For a dependency that fails often, a circuit breaker serves a fallback (a cached copy, a "try later") instead of
  waiting. .NET: `AddStandardResilienceHandler()` gives timeouts, retries and a breaker together.

## Caching

- Whatever can be static is static: prerendered Astro pages, static or revalidated Next.js pages, CDN caching with
  `Cache-Control: public, s-maxage=…, stale-while-revalidate=…`. Personal or logged-in responses are `private` or
  `no-store`, never cached for everyone.
- Stampedes: when a popular entry expires, many requests rebuild it at once. Serve the stale copy while one request
  refreshes it, add jitter to expiry times, and cache "not found" too, briefly.
- Query strings bust CDN caches: don't let random ones reach expensive pages uncached.
- WordPress: a page cache for visitors and a persistent object cache (Redis) for the rest. Cart, checkout and my-account
  are never page-cached, so keep them light.

## Work that can wait

Emails, image processing, webhooks to others and exports go to a queue or background worker, not the request. .NET:
a `BackgroundService` reading a bounded `Channel` (bounded, so a flood fills it and gets refused rather than eating
memory). WordPress: Action Scheduler (it ships with WooCommerce).

## Limits at the front door

Rate limit what's expensive or abusable: login, sign-up, forms, search, exports, anything that sends email (see
`form-spam`). Answer `429` with `Retry-After`. Counters live in a shared store once there's more than one process.
Cloudflare or the hosting's own limits in front are the cheapest layer, but the code must not depend on them alone.

## Frontends must not cause a flood

A bug in a popular page is a denial of service on our own API.

- No fetch in a `useEffect` without the right dependencies, no polling faster than needed, and polling stops when the
  tab is hidden.
- Debounce typing, cancel the previous request (`AbortController`), deduplicate identical requests (TanStack Query, SWR).
- On errors, back off. Never retry in a tight loop.

## Checking it

Before a launch or a sale, load test staging, never production without the client agreeing (k6 or autocannon), and
watch the slowest queries and the error rate. Then try the worst cases by hand: the biggest page size, the longest
search, a dependency that never answers.
