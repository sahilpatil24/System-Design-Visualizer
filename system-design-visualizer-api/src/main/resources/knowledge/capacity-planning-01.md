---
id: capacity-planning-01
title: Back-of-envelope capacity planning
topic: capacity
applies_to: [general]
severity_hint: medium
status: draft
---
## Summary
Capacity planning estimates whether a design can serve expected demand and identifies likely constraints. A rough calculation is a way to state assumptions, not a performance guarantee.

## When it applies
It helps compare designs, size an initial deployment, and reason about storage, throughput, and network demand. The estimate is more useful when tied to a specific request mix and growth scenario.

## Guidance
Write down average and peak traffic, payload sizes, cache hit assumptions, data retention, and replication overhead. Follow the request path and estimate load at each component. Compare estimates with measured benchmarks from the actual stack before committing to capacity. Include headroom, failure behavior, and scaling limits.

## Trade-offs
Simple estimates expose hidden assumptions quickly but can miss contention, skew, and tail latency. Detailed load testing costs time but is needed for high-risk or expensive decisions.

## When not to apply
Do not treat catalog defaults or generic requests-per-second figures as measured capacity. For a prototype, qualitative limits may be enough until usage or reliability targets become clearer.

## References
Designing Data-Intensive Applications; Google SRE Book, service level objectives.
