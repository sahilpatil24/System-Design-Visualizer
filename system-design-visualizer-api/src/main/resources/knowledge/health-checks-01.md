---
id: health-checks-01
title: Health checks and backend rotation
topic: reliability
applies_to: [loadbalancer, server]
severity_hint: medium
status: draft
---
## Summary
Health checks help a routing layer avoid sending new traffic to an unhealthy backend. A check should represent the ability to serve the relevant workload, not merely prove that a process exists.

## When it applies
They matter when a service has interchangeable instances and traffic should move away from failed or overloaded instances. Startup, readiness, and liveness checks answer different operational questions.

## Guidance
Use a lightweight readiness check for traffic admission and a separate liveness check only when restarting a stuck process is useful. Avoid checks that recursively depend on every downstream system, since a dependency outage can remove all instances at once. Set failure and recovery thresholds with enough tolerance for transient delays. Drain connections before planned termination.

## Trade-offs
Checks improve detection but can flap, add load, or amplify a dependency incident when configured too aggressively. A passing check does not prove every request will succeed.

## When not to apply
Health checks do not replace retries, timeouts, monitoring, or capacity management. If there is no routing or orchestration decision based on the result, a check may provide little value.

## References
Kubernetes documentation, probes; Google SRE Book, handling overload and failures.
