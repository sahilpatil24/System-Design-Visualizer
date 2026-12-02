---
id: backpressure-01
title: Backpressure and bounded queues
topic: reliability
applies_to: [queue, server]
severity_hint: medium
status: draft
---
## Summary
Backpressure prevents a fast producer from overwhelming a slower consumer by limiting admission, buffering, or signaling reduced demand. It makes overload visible and bounded instead of allowing unbounded resource growth.

## When it applies
It matters for queues, streaming pipelines, fan-out, and services with variable workloads. A system needs a defined response when demand exceeds sustainable processing capacity.

## Guidance
Set queue and concurrency bounds, define what happens when those bounds are reached, and expose queue age and rejected work. Choose whether to reject, delay, shed low-priority tasks, or reduce upstream demand. Make overload behavior part of the API or job contract. Couple retry policy with admission control so retries do not amplify pressure.

## Trade-offs
Backpressure can protect downstream components but may increase response latency or drop work. Buffering absorbs short bursts, but cannot fix a sustained rate mismatch.

## When not to apply
Do not add buffering without a limit or an overflow policy. A small synchronous operation with bounded demand may not need a streaming backpressure mechanism.

## References
Reactive Streams specification; Google SRE Book, handling overload.
