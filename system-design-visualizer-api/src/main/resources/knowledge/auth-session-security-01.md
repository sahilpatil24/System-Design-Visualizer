---
id: auth-session-security-01
title: Authentication and session state
topic: security
applies_to: [gateway, server]
severity_hint: high
status: draft
---
## Summary
Authentication establishes an identity, while authorization decides which actions that identity may perform. Session state can live in a server-side store or be carried in a signed token with carefully chosen expiry and revocation behavior.

## When it applies
Any multi-user API with private data or actions needs both identity verification and per-resource access checks. Collaborative editing also needs authorization on real-time subscriptions and messages, not only on REST routes.

## Guidance
Hash passwords with a dedicated password-hashing algorithm, protect tokens in transit, and keep signing secrets out of source control. Use least-privilege checks close to the data operation. Validate token issuer, audience, signature, and expiry as appropriate to the deployment. Avoid placing confidential data in readable token claims.

## Trade-offs
Stateless tokens can simplify service scaling but revocation and key rotation need a plan. Server-side sessions offer centralized invalidation but require shared state and lifecycle handling.

## When not to apply
Do not treat a valid login as permission to access every diagram. Anonymous access is appropriate only for resources intentionally published for public reading.

## References
OWASP Application Security Verification Standard; NIST Special Publication 800-63B.
