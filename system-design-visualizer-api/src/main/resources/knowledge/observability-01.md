---
id: observability-01
title: Logs, metrics, and traces
topic: operations
applies_to: [general]
severity_hint: low
status: draft
---
## Summary
Logs record discrete events, metrics summarize measurements over time, and traces connect work across service boundaries. Together they help operators understand system behavior and investigate failures.

## When it applies
Observability is useful once a request crosses components, an asynchronous job can fail later, or service objectives need monitoring. A local prototype can keep the setup lightweight but should still expose actionable errors.

## Guidance
Use structured logs with request or trace identifiers, but omit passwords, tokens, and sensitive payloads. Track latency, error rate, saturation, queue depth, and cache behavior where relevant. Propagate trace context across HTTP and messaging boundaries. Define alerts from user-visible symptoms and link them to runbooks.

## Trade-offs
Instrumentation improves diagnosis but adds storage, processing, and privacy concerns. High-cardinality labels and excessive logs can make telemetry expensive or hard to query.

## When not to apply
Do not collect fields simply because they are available. Avoid logging entire requests or diagrams at normal levels when they may contain personal or proprietary information.

## References
Google SRE Book; OpenTelemetry documentation.
