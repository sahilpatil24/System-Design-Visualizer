---
id: cache-stampede-01
title: Preventing cache stampedes
topic: caching
applies_to: [cache, server]
severity_hint: medium
status: draft
---
## Summary
A cache stampede occurs when many requests miss or expire the same entry and simultaneously recompute or reload it. The resulting burst can overwhelm the backing service.

## When it applies
It is a concern for popular keys, expensive computations, synchronized expirations, or a cache restart that empties many entries at once. A small design with low request volume may never experience meaningful contention.

## Guidance
Use request coalescing so concurrent misses share one load. Consider expiry jitter to avoid synchronized expiration, and serve a bounded stale value while refreshing when the product can accept it. Protect the backing store with concurrency limits and monitor miss bursts. Ensure failed refreshes do not extend invalid data indefinitely.

## Trade-offs
Coalescing reduces duplicate work but requires coordination and careful timeout handling. Stale-while-revalidate improves availability but makes freshness less immediate.

## When not to apply
Do not introduce distributed locks for low-cost loads without evidence of a stampede. Avoid serving stale values for authorization, financial, or other data where stale state can create a harmful decision.

## References
AWS Builders’ Library, caching guidance; Redis documentation, client-side caching.
