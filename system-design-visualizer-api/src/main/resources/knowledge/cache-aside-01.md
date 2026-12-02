---
id: cache-aside-01
title: Cache-aside for read-heavy paths
topic: caching
applies_to: [cache, database, server]
severity_hint: medium
status: draft
---
## Summary
In cache-aside, an application checks a cache before reading a backing store. A cache miss causes the application to read the store and then place the result in the cache.

## When it applies
This pattern can help when the same data is read repeatedly and the application can tolerate a defined freshness window. It works well when cache entries can be rebuilt from an authoritative database after eviction.

## Guidance
Keep the database as the source of truth. Set a bounded expiry, define behavior for missing values, and avoid caching data that should not be shared across users. Measure hit rate and database load before increasing cache complexity. Choose keys that include every scope that affects the result.

## Trade-offs
Reads can become faster and repeated database work can fall, but the application now handles two stores and can return stale data. Cache outages and cold starts can shift traffic back to the database.

## When not to apply
Avoid it for data that must always be read with strict freshness unless the consistency design explicitly supports it. A cache is unnecessary when the workload is small and direct database reads already meet the service objective.

## References
Designing Data-Intensive Applications; AWS Builders’ Library, caching guidance.
