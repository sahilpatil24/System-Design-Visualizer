---
id: circuit-breakers-01
title: Circuit breakers for failing dependencies
topic: reliability
applies_to: [server, gateway]
severity_hint: medium
status: draft
---
## Summary
A circuit breaker temporarily stops calls to a dependency after a failure threshold, then allows a limited probe to determine whether calls can resume. It is intended to contain repeated failures, not to guarantee recovery.

## When it applies
It can help when a remote dependency is slow or failing and repeated calls would consume threads, connections, or request budgets. It is most useful with clear fallback or error behavior.

## Guidance
Set timeouts before breaker thresholds, define which failures count, and choose a half-open probe policy. Keep breaker state scoped to the dependency and operation where appropriate. Record open and recovery transitions. Return a useful error or safe fallback while open; do not silently report success for work that did not occur.

## Trade-offs
Breakers can stop wasteful calls but may reject traffic during transient problems or oscillate if thresholds are poorly chosen. They add state and tuning requirements.

## When not to apply
They are unnecessary for a local in-process function without an independent failure mode. They do not replace bounded retries, deadlines, or load shedding.

## References
Release It!; Microsoft Azure Architecture Center, circuit breaker pattern.
