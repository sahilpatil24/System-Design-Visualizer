---
id: async-processing-01
title: Queues and asynchronous workers
topic: asynchronous-work
applies_to: [queue, server]
severity_hint: medium
status: draft
---
## Summary
A queue separates a producer from work that can be processed later by one or more consumers. It can absorb bursts and isolate request latency from slow or independent tasks.

## When it applies
Use asynchronous work when the user does not need the result in the same request or when producers and consumers need independent scaling. The task must tolerate delayed completion and have a clear way to report status or failure.

## Guidance
Define delivery semantics, retention, maximum attempts, dead-letter handling, and consumer concurrency. Make handlers idempotent because messages may be retried. Bound queue growth and expose age and depth metrics. Keep payloads compact and store large durable data elsewhere, passing a reference where appropriate.

## Trade-offs
Queues smooth bursts and improve isolation but add eventual consistency, duplicate delivery, ordering, and operational concerns. A growing queue can hide a service that is failing to keep up.

## When not to apply
Do not queue work that must complete synchronously before responding. A direct call is simpler for small, fast, bounded operations when independent buffering is not needed.

## References
Enterprise Integration Patterns; AWS Prescriptive Guidance, messaging patterns.
