---
id: fan-out-01
title: Fan-out and response aggregation
topic: service-design
applies_to: [server, queue]
severity_hint: medium
status: draft
---
## Summary
Fan-out sends work from one component to several downstream components, while aggregation combines their results. It can provide a composed response but multiplies dependencies and failure paths.

## When it applies
It appears in dashboards, search aggregation, and workflows that need data from independent services. The client-visible deadline and partial-result behavior should be known.

## Guidance
Set one overall deadline and allocate bounded time to each downstream call. Limit concurrency and payload size. Decide whether a missing result fails the request, produces a partial response, or is filled from a cache. For long-running or independent tasks, move work to a queue and return a job or progress reference. Propagate trace identifiers across branches.

## Trade-offs
Parallel fan-out can reduce serial latency but increases simultaneous load and makes tail latency depend on slower dependencies. Aggregation logic can become a central coupling point.

## When not to apply
Do not parallelize calls that depend on one another or have no meaningful concurrency budget. A direct call is simpler when only one downstream service is needed.

## References
Designing Data-Intensive Applications; Google SRE Book, distributed system reliability.
