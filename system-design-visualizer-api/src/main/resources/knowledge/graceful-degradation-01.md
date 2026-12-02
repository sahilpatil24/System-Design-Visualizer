---
id: graceful-degradation-01
title: Graceful degradation under dependency failure
topic: reliability
applies_to: [server, gateway]
severity_hint: medium
status: draft
---
## Summary
Graceful degradation preserves core user actions when optional components or dependencies are unavailable. It requires deciding in advance which features can be reduced and which failures must remain visible.

## When it applies
It matters when a service composes optional recommendations, analytics, previews, or other secondary features with a core request. It is less useful when partial results would be misleading or unsafe.

## Guidance
Classify dependencies by criticality, set deadlines, and define a safe fallback for each optional path. Preserve clear error signals for failed work rather than returning fabricated success. Cache only values whose staleness is acceptable. Test dependency failures and make degraded state observable to operators and users.

## Trade-offs
Fallbacks can maintain useful service during an incident but add code paths and can hide a dependency failure if monitoring is weak. Partial responses need clear semantics.

## When not to apply
Do not degrade security checks, authorization, or correctness-critical writes. If partial output cannot be interpreted safely, fail explicitly instead.

## References
Google SRE Book; AWS Well-Architected Framework, Reliability Pillar.
