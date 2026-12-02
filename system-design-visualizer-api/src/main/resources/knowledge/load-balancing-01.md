---
id: load-balancing-01
title: Layer 4 and Layer 7 load balancing
topic: traffic-management
applies_to: [loadbalancer, server]
severity_hint: medium
status: draft
---
## Summary
A load balancer distributes traffic across backends. Layer 4 balancing routes using transport-level information such as addresses and ports, while Layer 7 balancing can route using application protocol details such as hostnames or paths.

## When it applies
It is useful when multiple service instances should share incoming work or when a stable service endpoint should hide backend replacement. The right layer depends on routing needs, protocol support, and where TLS terminates.

## Guidance
Show the load balancer on the request path and connect it to the actual backend pool. Define health checks, connection draining, and behavior when no healthy backend remains. Keep routing rules understandable and avoid making the load balancer a place for business logic. Verify that client identity and forwarding headers are trusted only from known proxies.

## Trade-offs
Balancing can improve distribution and simplify failover, but adds a network hop and its own configuration and availability requirements. Layer 7 features provide flexibility while increasing processing and policy complexity.

## When not to apply
It may be unnecessary for a single-instance service or for a platform that already provides an equivalent service endpoint. Do not add a balancer without a clear backend or routing requirement.

## References
RFC 9110, HTTP Semantics; Google Cloud Load Balancing documentation.
