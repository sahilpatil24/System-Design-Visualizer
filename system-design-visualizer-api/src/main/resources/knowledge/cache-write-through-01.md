---
id: cache-write-through-01
title: Write-through cache coordination
topic: caching
applies_to: [cache, database, server]
severity_hint: medium
status: draft
---
## Summary
With write-through, a successful write updates the durable store and the cache as part of one application-level operation. The exact ordering and failure behavior must be explicit; two independent systems do not become one atomic transaction merely because both are written.

## When it applies
It can fit workloads where recently written values are likely to be read soon and the application wants cache entries to be warm after writes. It is useful when cache freshness matters more than minimizing write work.

## Guidance
Define which system commits first and how retries repair a partial failure. Use idempotent writes or an outbox when reliable propagation is required. Do not report success until the authoritative write has committed. Monitor cache and store divergence, and make cache entries disposable so they can be rebuilt.

## Trade-offs
The pattern can reduce stale reads and cache misses after writes, but every write adds work and another failure case. Cache availability can affect write latency if the application waits synchronously.

## When not to apply
Do not use synchronous write-through when cache failure should never delay durable writes. It is unnecessary for rarely read values or caches that are intentionally populated only on demand.

## References
Designing Data-Intensive Applications; AWS Prescriptive Guidance, caching patterns.
