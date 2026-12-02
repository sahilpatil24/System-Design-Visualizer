---
id: rate-limiting-01
title: Rate limiting and quotas
topic: traffic-management
applies_to: [gateway, server]
severity_hint: medium
status: draft
---
## Summary
Rate limiting constrains request volume over a defined interval or resource budget. It can protect a service from accidental bursts, abuse, or one client consuming a disproportionate share.

## When it applies
Limits are useful for public APIs, expensive operations, and shared systems with fairness or capacity requirements. The limit key might be a user, tenant, credential, IP range, or route, depending on the risk.

## Guidance
Choose a clear policy and return a documented response when the limit is reached. Apply limits at a trusted boundary and consider distributed coordination when instances must share one quota. Provide separate limits for different costs and identify trusted proxy headers. Monitor rejected requests and allow safe operational overrides.

## Trade-offs
Limits can preserve capacity and fairness but may reject legitimate bursts or add shared-state dependencies. Per-instance limits can multiply as the service scales unless the policy accounts for it.

## When not to apply
Avoid arbitrary limits without a service objective or client contract. A local development tool may not need distributed quota machinery.

## References
RFC 6585, Additional HTTP Status Codes; Stripe API documentation, rate limits.
