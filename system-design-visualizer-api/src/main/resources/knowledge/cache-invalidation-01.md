---
id: cache-invalidation-01
title: Cache expiry and invalidation policy
topic: caching
applies_to: [cache, database]
severity_hint: medium
status: draft
---
## Summary
Cache entries need a policy for how they become fresh again. Time-to-live expiry bounds staleness, while explicit invalidation can remove an entry after a related write.

## When it applies
Any cache containing mutable data needs an understood freshness rule. The appropriate rule depends on how harmful stale data is, how often it changes, and whether all writers pass through one service.

## Guidance
Document the authoritative source, maximum acceptable staleness, expiry, and invalidation events. Prefer short, observable policies over hidden assumptions. If invalidation messages can be lost, use expiry as a backstop. Include tenant or authorization scope in keys, and avoid deleting unrelated entries through overly broad patterns.

## Trade-offs
Short expiry reduces the stale window but increases cache misses and load on the database. Explicit invalidation can improve freshness but introduces ordering, delivery, and multi-writer concerns.

## When not to apply
Do not add distributed invalidation machinery for immutable or disposable values. If stale reads are unacceptable, use a data path with explicit consistency guarantees instead of treating a cache as authoritative.

## References
Designing Data-Intensive Applications; Redis documentation, key expiration and invalidation concepts.
