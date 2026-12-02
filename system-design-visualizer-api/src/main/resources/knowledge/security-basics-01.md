---
id: security-basics-01
title: Transport security, secrets, and least privilege
topic: security
applies_to: [general]
severity_hint: high
status: draft
---
## Summary
Security architecture protects data in transit and at rest, limits the impact of compromised credentials, and ensures each component has only the permissions it needs. Security controls must follow the real trust boundaries.

## When it applies
Every networked application handling accounts, private diagrams, API tokens, or user content needs a threat-aware security baseline. Public links and collaborative access create distinct authorization paths.

## Guidance
Use TLS on network boundaries, store secrets in a secret manager or protected environment, and rotate them when exposed. Apply least privilege to database accounts and service credentials. Validate inputs, enforce authorization server-side, and redact credentials from logs. Keep dependencies and deployment images maintained, and review data retention and backups.

## Trade-offs
Controls add configuration and operational work, but reduce exposure and incident impact. Stronger isolation can add latency or require more complex key management.

## When not to apply
Do not put secrets in browser bundles, source control, diagram text, or error messages. A private network does not remove the need for authentication and authorization.

## References
OWASP Application Security Verification Standard; NIST Cybersecurity Framework.
