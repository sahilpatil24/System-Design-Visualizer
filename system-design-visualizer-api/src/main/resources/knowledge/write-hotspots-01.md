---
id: write-hotspots-01
title: Hot keys and write concentration
topic: data-storage
applies_to: [database, cache]
severity_hint: medium
status: draft
---
## Summary
A hot key or partition receives a disproportionate share of reads or writes. Adding more nodes does not help if traffic continues to concentrate on the same key or serialized update path.

## When it applies
It can occur in counters, popular records, tenant-based partitioning, and cache keys with broad sharing. Symptoms include uneven utilization or contention despite spare aggregate capacity.

## Guidance
Measure traffic by key and partition, then identify whether the bottleneck is a lock, storage shard, cache entry, or routing decision. Consider splitting counters, salting keys, batching updates, or caching reads only when semantics permit. Plan how partial values are recombined and how resharding affects existing data.

## Trade-offs
Distributing writes can improve throughput but complicates reads, ordering, and reconciliation. Batching reduces overhead but may increase visibility delay.

## When not to apply
Do not redesign around a hypothetical hotspot. If a single key needs strict serial ordering, sharding that key may not improve correctness or throughput.

## References
Designing Data-Intensive Applications; Dynamo: Amazon’s Highly Available Key-value Store.
