---
id: connection-pooling-01
title: Database connection pools
topic: data-storage
applies_to: [server, database]
severity_hint: medium
status: draft
---
## Summary
A connection pool reuses a bounded set of database connections instead of opening a new connection for every operation. It helps control connection setup overhead and total concurrent sessions.

## When it applies
Application services using a relational database commonly rely on a pool. Pool sizing matters when the application has multiple instances or when database connection capacity is constrained.

## Guidance
Set pool limits based on database capacity and the number of application replicas. Configure connection acquisition and query timeouts. Monitor active, idle, pending, and failed acquisitions. Return connections reliably and avoid holding them while waiting on remote services. Align pool lifetime and validation behavior with the database and network environment.

## Trade-offs
Pooling reduces repeated setup and bounds concurrent sessions, but a pool that is too small queues requests and one that is too large can overload the database. Leaked connections can exhaust the pool.

## When not to apply
Do not create an unbounded pool or one pool per request. Serverless or short-lived workloads may need a proxy or different connection strategy rather than large per-instance pools.

## References
PostgreSQL documentation, connection management; HikariCP documentation.
