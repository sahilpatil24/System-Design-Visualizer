---
id: cdn-static-assets-01
title: CDN delivery for static assets
topic: edge-delivery
applies_to: [cdn, client]
severity_hint: low
status: draft
---
## Summary
A content delivery network serves cacheable content from edge locations closer to users, often reducing origin traffic and improving delivery latency. It can also provide a boundary for TLS, caching, and request filtering.

## When it applies
It is useful for static assets or safely cacheable responses accessed across geographic areas. The origin must be reachable by the CDN, and cache rules must match the content’s privacy and freshness requirements.

## Guidance
Separate public static assets from personalized responses. Version immutable assets so clients can cache them for long periods, and define purge or expiry behavior for mutable content. Restrict direct origin access if the architecture requires traffic to pass through the edge. Measure cache hit ratio and origin request volume.

## Trade-offs
An edge cache can reduce repeated origin work, but introduces another configuration plane and can serve stale content. Invalidation and access control require care.

## When not to apply
A CDN may not help a private, low-volume service with little reusable content. Do not cache user-specific content publicly or add an edge solely to make a diagram look scalable.

## References
Cloudflare documentation, caching; AWS CloudFront Developer Guide.
