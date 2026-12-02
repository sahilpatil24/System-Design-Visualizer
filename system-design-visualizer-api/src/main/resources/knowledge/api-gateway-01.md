---
id: api-gateway-01
title: API gateway responsibilities
topic: traffic-management
applies_to: [gateway, server]
severity_hint: low
status: draft
---
## Summary
An API gateway provides a controlled entry point for API traffic and can centralize cross-cutting concerns such as routing, authentication integration, request limits, or protocol translation.

## When it applies
It can help when multiple backend services need consistent external routing or when clients should not know internal service locations. A gateway is most useful when its responsibilities and ownership are explicit.

## Guidance
Keep business rules in the service that owns the data. Define routing, timeout, payload, and authentication behavior. Protect the gateway with redundancy and observe its own latency and errors. Preserve trace context and avoid trusting client-supplied identity headers unless a trusted authentication layer sets them.

## Trade-offs
A gateway can simplify clients and policy management but adds a hop, a configuration surface, and a potentially central failure point. Overloading it with application logic makes changes harder to reason about.

## When not to apply
A small application with one backend may not need a separate gateway service. Do not create one solely to rename a direct service call.

## References
Microsoft Azure Architecture Center, gateway routing pattern; RFC 9110, HTTP Semantics.
