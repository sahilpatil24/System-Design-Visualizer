---
id: sharding-partitioning-01
title: Partitioning and sharding choices
topic: data-storage
applies_to: [database]
severity_hint: medium
status: draft
---
## Summary
Partitioning divides a dataset into smaller pieces. A database may manage partitions within one cluster, while sharding distributes partitions across independent nodes or clusters.

## When it applies
Partitioning can help isolate retention ranges, support pruning, or manage large tables. Sharding is considered when one database node cannot meet storage or throughput requirements and the workload has a practical distribution key.

## Guidance
Choose a partition key aligned with common queries and lifecycle operations. Check how queries route to partitions and how cross-partition operations behave. For sharding, define key distribution, resharding, hot-key handling, transactions, and operational ownership before splitting data. Measure the current bottleneck first.

## Trade-offs
Partitioning may improve maintenance and query scope but adds schema and query planning complexity. Sharding can add capacity while making joins, transactions, uniqueness, and rebalancing harder.

## When not to apply
Avoid sharding as an early optimization when a single database still meets service objectives. Do not partition without a maintenance or query benefit, because extra partitions create operational overhead.

## References
PostgreSQL documentation, table partitioning; Designing Data-Intensive Applications.
