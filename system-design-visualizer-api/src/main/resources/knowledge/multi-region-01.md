---
id: multi-region-01
title: Multi-region availability and data
topic: reliability
applies_to: [general]
severity_hint: high
status: draft
---
## Summary
A multi-region design operates components in more than one geographic region. It can reduce dependence on one region, but data placement, routing, and recovery behavior must work across the added network boundary.

## When it applies
It may be needed for regional availability objectives, user proximity, or regulatory placement. The requirements should identify which requests and data need regional behavior.

## Guidance
Choose active-passive or active-active behavior per service and data set. Define replication direction, conflict resolution, failover authority, DNS or routing changes, and recovery testing. Keep secrets, configuration, and observability available during a regional outage. Estimate cross-region latency and transfer costs.

## Trade-offs
Multiple regions can reduce one regional failure’s impact but add replication lag, write coordination, duplicated capacity, and operational complexity. “Deployed twice” does not guarantee automatic failover.

## When not to apply
Do not add a second region without an availability or latency requirement and a tested operating model. A single region with backups and recovery exercises may meet a prototype’s needs.

## References
AWS Well-Architected Framework, Reliability Pillar; Google Cloud Architecture Framework, reliability.
