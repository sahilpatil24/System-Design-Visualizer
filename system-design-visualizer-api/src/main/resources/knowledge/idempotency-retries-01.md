---
id: idempotency-retries-01
title: Safe retries and idempotent operations
topic: reliability
applies_to: [server, queue, gateway]
severity_hint: high
status: draft
---
## Summary
Retries can recover from transient failures, but a timed-out request may already have completed remotely. Idempotency makes repeated attempts produce one effective operation or a safely repeatable result.

## When it applies
It matters for network calls, queue consumers, payment-like actions, and any operation that may be retried after an ambiguous response. Retries are useful only when the failure is plausibly temporary and the operation has a safe repeat strategy.

## Guidance
Set a bounded attempt count and an overall deadline. Use exponential backoff with jitter to avoid synchronized retry bursts. Use idempotency keys or deduplication records for non-repeatable writes, and persist the outcome associated with a key. Retry only errors that the API defines as transient.

## Trade-offs
Retries improve resilience to short disruptions but increase load and latency. Idempotency storage and retention require design and can become a consistency dependency.

## When not to apply
Do not retry validation failures, authorization failures, or permanent business rejections. Avoid retrying when the call has no deadline or when repeated side effects cannot be controlled.

## References
AWS Builders’ Library, timeouts, retries, and backoff with jitter; RFC 9110, HTTP Semantics.
