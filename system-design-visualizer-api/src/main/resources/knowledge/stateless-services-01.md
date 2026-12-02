---
id: stateless-services-01
title: Stateless application services
topic: scaling
applies_to: [server]
severity_hint: low
status: draft
---
## Summary
A stateless service instance does not rely on local memory as the only copy of user or workflow state needed by another request. Shared or durable state is held in an intentional system such as a database, cache, or token.

## When it applies
Stateless request handling is helpful when instances may be replaced, scaled horizontally, or reached through a load balancer. It also makes rolling deployments easier because a request can land on a different instance.

## Guidance
Keep durable business state outside process memory. If sessions are needed, choose a signed client token or shared session store and define expiry and revocation behavior. Store temporary caches locally only when missing the value is safe. Record enough correlation data to trace a request across instances without putting secrets in logs.

## Trade-offs
Stateless services simplify replacement and distribution, but can increase calls to shared stores and make state ownership less obvious. A shared store can become a bottleneck or dependency failure point.

## When not to apply
Local state is reasonable for disposable caches, connection pools, or in-flight work when routing and recovery account for it. Do not move every transient value into a remote store without considering latency and consistency.

## References
The Twelve-Factor App, Processes; Designing Data-Intensive Applications.
