---
id: high-availability-01
title: Redundancy and failure domains
topic: reliability
applies_to: [general]
severity_hint: high
status: draft
---
## Summary
Redundancy reduces reliance on one component or failure domain. Extra instances help only when the system can route around a failure and the replicas do not share the same underlying failure cause.

## When it applies
It matters when a service has explicit availability or recovery goals and when a failure would interrupt important user paths. The relevant boundary can include a process, host, zone, network, credential, or provider.

## Guidance
Identify critical paths and single points of failure. Place redundant components across meaningful independent failure domains where the platform supports it. Document health detection, traffic shift, data consistency, and operator actions. Test recovery instead of treating a second box as proof of availability. Separate backups from live replicas.

## Trade-offs
Redundancy can reduce outage impact but increases cost, coordination, and operational complexity. Shared dependencies can leave duplicated application instances vulnerable to one common outage.

## When not to apply
Do not duplicate every component without considering impact and recovery targets. For a non-critical prototype, a simple design with backups may be a better trade.

## References
Google SRE Book, service reliability; AWS Well-Architected Framework, Reliability Pillar.
