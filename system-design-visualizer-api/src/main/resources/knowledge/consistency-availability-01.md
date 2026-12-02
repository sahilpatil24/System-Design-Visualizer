---
id: consistency-availability-01
title: Consistency and availability trade-offs
topic: distributed-data
applies_to: [database, server]
severity_hint: medium
status: draft
---
## Summary
Distributed data systems make trade-offs among consistency, availability, and behavior during communication failures. The CAP theorem is about choices during a network partition, not a general ranking of database products.

## When it applies
This matters when data is replicated across nodes or regions and clients can observe concurrent updates or temporary partitions. Different features in one system may have different consistency requirements.

## Guidance
Define what users must observe after a write, how stale reads are handled, and which operations may be unavailable during a partition. Choose consistency per data and operation rather than by slogan. Document conflict resolution and the user-visible behavior for delayed replication.

## Trade-offs
Stronger coordination can simplify what clients observe but may reduce availability or add latency under failures. More relaxed consistency can improve responsiveness while shifting conflict and reconciliation work to applications.

## When not to apply
Do not invoke CAP to justify an unspecified choice. A single-node database design may need ordinary transaction isolation and backup decisions rather than a distributed consistency analysis.

## References
Designing Data-Intensive Applications; Gilbert and Lynch, Brewer’s conjecture and the feasibility of consistent, available, partition-tolerant web services.
